//go:build windows

package launcher

import (
	"errors"
	"os"
	"syscall"
)

const (
	createNewProcessGroup  = 0x00000200
	detachedProcess        = 0x00000008
	createBreakawayFromJob = 0x01000000
)

// startDetached starts exePath outside the launcher's Job Object so terminals or debuggers using
// JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE do not take Antigravity down when the launcher exits.
// Jobs that forbid breakaway reject the flag with ERROR_ACCESS_DENIED, so it falls back to a plain detached start.
func startDetached(exePath string, argv []string, dir string, env []string) (*os.Process, error) {
	attr := &os.ProcAttr{
		Dir:   dir,
		Env:   env,
		Files: []*os.File{nil, nil, nil},
		Sys: &syscall.SysProcAttr{
			CreationFlags: createNewProcessGroup | detachedProcess | createBreakawayFromJob,
			HideWindow:    false,
		},
	}
	proc, err := os.StartProcess(exePath, argv, attr)
	if err == nil || !errors.Is(err, syscall.ERROR_ACCESS_DENIED) {
		return proc, err
	}
	attr.Sys.CreationFlags = createNewProcessGroup | detachedProcess
	return os.StartProcess(exePath, argv, attr)
}
