//go:build windows

package proc

import (
	"os"
	"strings"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

var (
	enumCloseMu     sync.Mutex
	enumCloseOnce   sync.Once
	enumCloseCB     uintptr
	enumCloseTarget map[uint32]struct{}
	enumClosePosted int
)

func getEnumCloseCallback() uintptr {
	enumCloseOnce.Do(func() {
		enumCloseCB = syscall.NewCallback(func(hwnd uintptr, lparam uintptr) uintptr {
			var wpid uint32
			procGetWindowThreadPID.Call(hwnd, uintptr(unsafe.Pointer(&wpid)))
			if _, ok := enumCloseTarget[wpid]; ok {
				if r, _, _ := procPostMessageW.Call(hwnd, wmClose, 0, 0); r != 0 {
					enumClosePosted++
				}
			}
			return 1
		})
	})
	return enumCloseCB
}

var (
	kernel32                 = syscall.NewLazyDLL("kernel32.dll")
	user32                   = syscall.NewLazyDLL("user32.dll")
	procCreateToolhelp32Snap = kernel32.NewProc("CreateToolhelp32Snapshot")
	procProcess32FirstW      = kernel32.NewProc("Process32FirstW")
	procProcess32NextW       = kernel32.NewProc("Process32NextW")
	procEnumWindows          = user32.NewProc("EnumWindows")
	procGetWindowThreadPID   = user32.NewProc("GetWindowThreadProcessId")
	procPostMessageW         = user32.NewProc("PostMessageW")
)

const (
	th32csSnapProcess = 0x00000002
	wmClose           = 0x0010
	processTerminate  = 0x0001
)

type processEntry32W struct {
	Size            uint32
	CntUsage        uint32
	ProcessID       uint32
	DefaultHeapID   uintptr
	ModuleID        uint32
	CntThreads      uint32
	ParentProcessID uint32
	PriClassBase    int32
	Flags           uint32
	ExeFile         [260]uint16
}

// FindPIDsByName returns all running process IDs whose executable name matches exeName (case-insensitive).
func FindPIDsByName(exeName string) ([]uint32, error) {
	snap, _, err := procCreateToolhelp32Snap.Call(th32csSnapProcess, 0)
	if syscall.Handle(snap) == syscall.InvalidHandle {
		return nil, err
	}
	defer syscall.CloseHandle(syscall.Handle(snap))

	var entry processEntry32W
	entry.Size = uint32(unsafe.Sizeof(entry))

	ret, _, err := procProcess32FirstW.Call(snap, uintptr(unsafe.Pointer(&entry)))
	if ret == 0 {
		return nil, err
	}

	target := strings.ToLower(exeName)
	selfPID := uint32(os.Getpid())
	var pids []uint32
	for {
		if entry.ProcessID != selfPID {
			name := strings.ToLower(syscall.UTF16ToString(entry.ExeFile[:]))
			if name == target {
				pids = append(pids, entry.ProcessID)
			}
		}
		ret, _, _ = procProcess32NextW.Call(snap, uintptr(unsafe.Pointer(&entry)))
		if ret == 0 {
			break
		}
	}
	return pids, nil
}

// CloseAndWait gracefully closes top-level windows for the given PIDs, waits up to timeout,
// and force-terminates any remaining processes.
func CloseAndWait(exeName string, timeout time.Duration) error {
	pids, err := FindPIDsByName(exeName)
	if err != nil || len(pids) == 0 {
		return err
	}

	pidSet := make(map[uint32]struct{}, len(pids))
	for _, pid := range pids {
		pidSet[pid] = struct{}{}
	}

	// Send WM_CLOSE to all top-level windows owned by target PIDs using a single reusable callback.
	enumCloseMu.Lock()
	enumCloseTarget = pidSet
	enumClosePosted = 0
	procEnumWindows.Call(getEnumCloseCallback(), 0)
	posted := enumClosePosted
	enumCloseTarget = nil
	enumCloseMu.Unlock()

	if posted > 0 {
		deadline := time.Now().Add(timeout)
		for wait := pollStart; time.Now().Before(deadline); wait = nextPoll(wait) {
			remaining, findErr := FindPIDsByName(exeName)
			if findErr == nil && len(remaining) == 0 {
				return nil
			}
			time.Sleep(wait)
		}
	}

	// Force terminate any lingering processes concurrently, then reap in a shared loop.
	remaining, findErr := FindPIDsByName(exeName)
	if findErr != nil {
		return findErr
	}
	terminated := 0
	for _, pid := range remaining {
		h, openErr := syscall.OpenProcess(processTerminate, false, pid)
		if openErr != nil {
			continue
		}
		if termErr := syscall.TerminateProcess(h, 0); termErr == nil {
			terminated++
		}
		_ = syscall.CloseHandle(h)
	}
	if terminated > 0 {
		reapDeadline := time.Now().Add(2 * time.Second)
		for time.Now().Before(reapDeadline) {
			if left, err := FindPIDsByName(exeName); err == nil && len(left) == 0 {
				break
			}
			time.Sleep(50 * time.Millisecond)
		}
	}
	return nil
}
