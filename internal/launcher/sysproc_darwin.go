//go:build darwin

package launcher

import (
	"os/exec"
	"syscall"
)

func applyDetachedSysProcAttr(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{
		Setsid: true,
	}
}

func startDetached(cmd *exec.Cmd) (*exec.Cmd, error) {
	applyDetachedSysProcAttr(cmd)
	if err := cmd.Start(); err != nil {
		return cmd, err
	}
	return cmd, nil
}
