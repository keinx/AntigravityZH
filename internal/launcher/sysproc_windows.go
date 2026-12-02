//go:build windows

package launcher

import (
	"errors"
	"os/exec"
	"syscall"
)

const (
	createNewProcessGroup  = 0x00000200
	detachedProcess        = 0x00000008
	createBreakawayFromJob = 0x01000000
)

func applyDetachedSysProcAttr(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{
		CreationFlags: createNewProcessGroup | detachedProcess,
		HideWindow:    false,
	}
}

// startDetached starts cmd outside the launcher's Job Object so terminals or debuggers using
// JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE do not take Antigravity down when the launcher exits.
// Jobs that forbid breakaway reject the flag with ERROR_ACCESS_DENIED, so it falls back to a plain detached start.
func startDetached(cmd *exec.Cmd) (*exec.Cmd, error) {
	applyDetachedSysProcAttr(cmd)
	cmd.SysProcAttr.CreationFlags |= createBreakawayFromJob
	err := cmd.Start()
	if err == nil || !errors.Is(err, syscall.ERROR_ACCESS_DENIED) {
		return cmd, err
	}
	fallback := exec.Command(cmd.Path, cmd.Args[1:]...)
	fallback.Dir = cmd.Dir
	fallback.Env = cmd.Env
	applyDetachedSysProcAttr(fallback)
	if fbErr := fallback.Start(); fbErr != nil {
		return fallback, fbErr
	}
	return fallback, nil
}
