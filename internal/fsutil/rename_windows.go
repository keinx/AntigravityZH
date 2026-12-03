//go:build windows

package fsutil

import (
	"errors"
	"os"
	"syscall"
	"time"
)

// Win32 ERROR_SHARING_VIOLATION (0x20), not exported by Go stdlib syscall.
const errSharingViolation = syscall.Errno(32)

func isTransientRenameErr(err error) bool {
	return errors.Is(err, errSharingViolation) || errors.Is(err, syscall.ERROR_ACCESS_DENIED)
}

func renameFileWith(src, dst string, renameFn func(string, string) error, sleepFn func(time.Duration)) error {
	backoffs := [...]time.Duration{
		20 * time.Millisecond,
		30 * time.Millisecond,
		40 * time.Millisecond,
		50 * time.Millisecond,
	}
	var err error
	for attempt := 0; ; attempt++ {
		err = renameFn(src, dst)
		if err == nil || !isTransientRenameErr(err) || attempt >= len(backoffs) {
			return err
		}
		sleepFn(backoffs[attempt])
	}
}

func renameFile(src, dst string) error {
	return renameFileWith(src, dst, os.Rename, time.Sleep)
}
