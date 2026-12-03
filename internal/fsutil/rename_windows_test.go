//go:build windows

package fsutil

import (
	"errors"
	"os"
	"syscall"
	"testing"
	"time"
)

func TestRenameFileRetriesTransientErrorsAndSucceeds(t *testing.T) {
	calls := 0
	var sleeps []time.Duration
	err := renameFileWith("src", "dst", func(src, dst string) error {
		calls++
		switch calls {
		case 1:
			return &os.LinkError{Op: "rename", Old: src, New: dst, Err: errSharingViolation}
		case 2:
			return &os.LinkError{Op: "rename", Old: src, New: dst, Err: syscall.ERROR_ACCESS_DENIED}
		default:
			return nil
		}
	}, func(d time.Duration) {
		sleeps = append(sleeps, d)
	})
	if err != nil {
		t.Fatalf("expected nil error after transient retries, got %v", err)
	}
	if calls != 3 {
		t.Fatalf("expected 3 attempts, got %d", calls)
	}
	if len(sleeps) != 2 {
		t.Fatalf("expected 2 backoff sleeps, got %d", len(sleeps))
	}
	for i, d := range sleeps {
		if d < 20*time.Millisecond || d > 50*time.Millisecond {
			t.Fatalf("backoff[%d] = %v, want within 20ms..50ms", i, d)
		}
	}
}

func TestRenameFileCapsTransientRetries(t *testing.T) {
	calls := 0
	sleeps := 0
	err := renameFileWith("src", "dst", func(src, dst string) error {
		calls++
		return &os.LinkError{Op: "rename", Old: src, New: dst, Err: errSharingViolation}
	}, func(d time.Duration) {
		sleeps++
	})
	if !errors.Is(err, errSharingViolation) {
		t.Fatalf("expected sharing violation error, got %v", err)
	}
	if calls != 5 || sleeps != 4 {
		t.Fatalf("expected 5 total calls (1 initial + 4 retries) and 4 sleeps, got calls=%d sleeps=%d", calls, sleeps)
	}
}

func TestRenameFileDoesNotRetryPermanentError(t *testing.T) {
	calls := 0
	sleeps := 0
	err := renameFileWith("src", "dst", func(src, dst string) error {
		calls++
		return os.ErrNotExist
	}, func(d time.Duration) {
		sleeps++
	})
	if !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("expected os.ErrNotExist, got %v", err)
	}
	if calls != 1 || sleeps != 0 {
		t.Fatalf("expected no retries for permanent error, got calls=%d sleeps=%d", calls, sleeps)
	}
}
