//go:build darwin

package proc

import (
	"errors"
	"io"
	"os"
	"strconv"
	"strings"
	"syscall"
	"time"
)

func runPgrep(args []string) ([]byte, int, error) {
	bin := "/usr/bin/pgrep"
	if _, err := os.Stat(bin); err != nil {
		bin = "/bin/pgrep"
	}
	r, w, err := os.Pipe()
	if err != nil {
		return nil, -1, err
	}
	devNull, err := os.OpenFile(os.DevNull, os.O_RDWR, 0)
	if err != nil {
		_ = r.Close()
		_ = w.Close()
		return nil, -1, err
	}
	argv := make([]string, 0, len(args)+1)
	argv = append(argv, bin)
	argv = append(argv, args...)
	p, err := os.StartProcess(bin, argv, &os.ProcAttr{
		Files: []*os.File{devNull, w, devNull},
	})
	_ = w.Close()
	_ = devNull.Close()
	if err != nil {
		_ = r.Close()
		return nil, -1, err
	}
	out, readErr := io.ReadAll(r)
	_ = r.Close()
	ps, waitErr := p.Wait()
	if waitErr != nil {
		return out, -1, waitErr
	}
	if readErr != nil {
		return out, ps.ExitCode(), readErr
	}
	return out, ps.ExitCode(), nil
}

// FindPIDsByName returns running process IDs on macOS whose process name matches exeName.
func FindPIDsByName(exeName string) ([]uint32, error) {
	out, code, err := runPgrep([]string{"-u", strconv.Itoa(os.Getuid()), "-x", exeName})
	if err != nil {
		return nil, err
	}
	if code == 1 {
		// pgrep exits with code 1 when no process matches.
		return nil, nil
	}
	if code != 0 {
		return nil, errors.New("pgrep exited with status " + strconv.Itoa(code))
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
