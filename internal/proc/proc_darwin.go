//go:build darwin

package proc

import (
	"os"
	"os/exec"
	"strconv"
	"strings"
	"syscall"
	"time"
)

// FindPIDsByName returns running process IDs on macOS whose process name matches exeName.
func FindPIDsByName(exeName string) ([]uint32, error) {
	out, err := exec.Command("pgrep", "-u", strconv.Itoa(os.Getuid()), "-x", exeName).Output()
	if err != nil {
		// pgrep exits with code 1 when no process matches.
		if exitErr, ok := err.(*exec.ExitError); ok && exitErr.ExitCode() == 1 {
			return nil, nil
		}
		return nil, err
	}

	selfPID := os.Getpid()
	var pids []uint32
	for _, line := range strings.Fields(string(out)) {
		pid, convErr := strconv.Atoi(strings.TrimSpace(line))
		if convErr == nil && pid > 0 && pid != selfPID {
			pids = append(pids, uint32(pid))
		}
	}
	return pids, nil
}

// CloseAndWait gracefully quits the target macOS application, waits up to timeout,
// and force-kills any remaining processes.
func CloseAndWait(exeName string, timeout time.Duration) error {
	pids, err := FindPIDsByName(exeName)
	if err != nil || len(pids) == 0 {
		return err
	}

	// Send SIGTERM directly so Electron exits gracefully without triggering macOS TCC Automation prompts.
	signaled := 0
	for _, pid := range pids {
		if syscall.Kill(int(pid), syscall.SIGTERM) == nil {
			signaled++
		}
	}

	if signaled > 0 {
		deadline := time.Now().Add(timeout)
		for wait := pollStart; time.Now().Before(deadline); wait = nextPoll(wait) {
			remaining, findErr := FindPIDsByName(exeName)
			if findErr == nil && len(remaining) == 0 {
				return nil
			}
			time.Sleep(wait)
		}
	}

	remaining, findErr := FindPIDsByName(exeName)
	if findErr != nil {
		return findErr
	}
	killed := 0
	for _, pid := range remaining {
		if kErr := syscall.Kill(int(pid), syscall.SIGKILL); kErr == nil {
			killed++
		}
	}
	if killed > 0 {
		reapDeadline := time.Now().Add(1 * time.Second)
		for time.Now().Before(reapDeadline) {
			if left, err := FindPIDsByName(exeName); err == nil && len(left) == 0 {
				break
			}
			time.Sleep(50 * time.Millisecond)
		}
	}
	return nil
}
