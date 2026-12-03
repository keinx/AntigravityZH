package fsutil

import (
	"os"
	"path/filepath"
	"runtime"
)

// AtomicWriteFile writes data to a temporary file in path's directory and atomically renames it into place.
func AtomicWriteFile(path string, data []byte, perm os.FileMode) error {
	dir := filepath.Dir(path)
	f, err := os.CreateTemp(dir, ".tmp-*")
	if err != nil {
		return err
	}
	tmpName := f.Name()
	cleanup := true
	defer func() {
		if cleanup {
			_ = os.Remove(tmpName)
		}
	}()

	if _, err := f.Write(data); err != nil {
		_ = f.Close()
		return err
	}
	if err := f.Close(); err != nil {
		return err
	}
	if runtime.GOOS != "windows" {
		if err := os.Chmod(tmpName, perm); err != nil {
			return err
		}
	}
	if err := renameFile(tmpName, path); err != nil {
		return err
	}
	cleanup = false
	return nil
}
