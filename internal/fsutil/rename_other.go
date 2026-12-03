//go:build !windows

package fsutil

import "os"

func renameFile(src, dst string) error {
	return os.Rename(src, dst)
}
