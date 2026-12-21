//go:build darwin

package launcher

import (
	"os"
	"syscall"
)

func startDetached(exePath string, argv []string, dir string, env []string) (*os.Process, error) {
	devNull, err := os.OpenFile(os.DevNull, os.O_RDWR, 0)
	if err != nil {
		return nil, err
	}
	defer devNull.Close()

	return os.StartProcess(exePath, argv, &os.ProcAttr{
		Dir:   dir,
		Env:   env,
		Files: []*os.File{devNull, devNull, devNull},
		Sys: &syscall.SysProcAttr{
			Setsid: true,
		},
	})
}
