//go:build windows

package locator

import (
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

var (
	advapi32            = syscall.NewLazyDLL("advapi32.dll")
	procRegEnumKeyExW   = advapi32.NewProc("RegEnumKeyExW")
	procRegQueryValueEx = advapi32.NewProc("RegQueryValueExW")
)

const (
	uninstallKey      = `Software\Microsoft\Windows\CurrentVersion\Uninstall`
	uninstallKeyWow64 = `Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall`
)

func TargetProcessName() string {
	return "Antigravity.exe"
}

func defaultCandidates() []string {
	var candidates []string
	if localAppData := os.Getenv("LOCALAPPDATA"); localAppData != "" {
		candidates = append(candidates,
			filepath.Join(localAppData, "Programs", "Antigravity", "Antigravity.exe"),
			filepath.Join(localAppData, "Antigravity", "Antigravity.exe"),
		)
	}
	if progFiles := os.Getenv("ProgramFiles"); progFiles != "" {
		candidates = append(candidates, filepath.Join(progFiles, "Antigravity", "Antigravity.exe"))
	}
	candidates = append(candidates, `D:\Program Files\Antigravity\Antigravity.exe`)
	return candidates
}

func ResolveExecutablePath(p string) string {
	return strings.TrimSpace(p)
}

func FuseTargetPath(exePath string) string {
	return exePath
}

func findInPlatform() string {
	return findInRegistry()
}

func findInRegistry() string {
	targets := []struct {
		root   syscall.Handle
		subKey string
	}{
		{syscall.HKEY_CURRENT_USER, uninstallKey},
		{syscall.HKEY_LOCAL_MACHINE, uninstallKey},
		{syscall.HKEY_LOCAL_MACHINE, uninstallKeyWow64},
	}
	for _, t := range targets {
		if p := searchUninstallRoot(t.root, t.subKey); p != "" {
			return p
		}
	}
	return ""
}

func searchUninstallRoot(root syscall.Handle, keyPath string) string {
	subKey, err := syscall.UTF16PtrFromString(keyPath)
	if err != nil {
		return ""
	}
	var hKey syscall.Handle
	if err := syscall.RegOpenKeyEx(root, subKey, 0, syscall.KEY_READ, &hKey); err != nil {
		return ""
	}
	defer syscall.RegCloseKey(hKey)

	nameBuf := make([]uint16, 256)
	for i := uint32(0); ; i++ {
		nameLen := uint32(len(nameBuf))
		ret, _, _ := procRegEnumKeyExW.Call(
			uintptr(hKey),
			uintptr(i),
			uintptr(unsafe.Pointer(&nameBuf[0])),
			uintptr(unsafe.Pointer(&nameLen)),
			0, 0, 0, 0,
		)
		if ret != 0 {
			break
		}
		childName := syscall.UTF16ToString(nameBuf[:nameLen])
		if p := checkUninstallEntry(hKey, childName); p != "" {
			return p
		}
	}
	return ""
}

func checkUninstallEntry(parent syscall.Handle, name string) string {
	namePtr, err := syscall.UTF16PtrFromString(name)
	if err != nil {
		return ""
	}
	var hChild syscall.Handle
	if err := syscall.RegOpenKeyEx(parent, namePtr, 0, syscall.KEY_READ, &hChild); err != nil {
		return ""
	}
	defer syscall.RegCloseKey(hChild)

	displayName := regGetString(hChild, "DisplayName")
	if !strings.Contains(strings.ToLower(displayName), "antigravity") {
		return ""
	}

	if loc := regGetString(hChild, "InstallLocation"); loc != "" {
		cand := filepath.Join(strings.Trim(strings.TrimSpace(loc), `"`), "Antigravity.exe")
		if isFile(cand) {
			return cand
		}
	}
	if icon := regGetString(hChild, "DisplayIcon"); icon != "" {
		cleaned := strings.TrimSpace(icon)
		if idx := strings.LastIndex(cleaned, ","); idx > 0 {
			suffix := strings.TrimSpace(cleaned[idx+1:])
			isNumeric := len(suffix) > 0
			for j := 0; j < len(suffix); j++ {
				c := suffix[j]
				if (c < '0' || c > '9') && !(j == 0 && c == '-') {
					isNumeric = false
					break
				}
			}
			if isNumeric {
				cleaned = cleaned[:idx]
			}
		}
		cleaned = strings.Trim(strings.TrimSpace(cleaned), `"`)
		if strings.HasSuffix(strings.ToLower(cleaned), "antigravity.exe") && isFile(cleaned) {
			return cleaned
		}
	}
	return ""
}

func regGetString(hKey syscall.Handle, valueName string) string {
	valPtr, err := syscall.UTF16PtrFromString(valueName)
	if err != nil {
		return ""
	}
	var typ uint32
	var stackBuf [256]uint16
	size := uint32(len(stackBuf) * 2)
	ret, _, _ := procRegQueryValueEx.Call(
		uintptr(hKey),
		uintptr(unsafe.Pointer(valPtr)),
		0,
		uintptr(unsafe.Pointer(&typ)),
		uintptr(unsafe.Pointer(&stackBuf[0])),
		uintptr(unsafe.Pointer(&size)),
	)
	var val string
	const errorMoreData = 234
	switch ret {
	case 0:
		if size == 0 || (typ != syscall.REG_SZ && typ != syscall.REG_EXPAND_SZ) {
			return ""
		}
		used := int(size / 2)
		if used > len(stackBuf) {
			used = len(stackBuf)
		}
		val = syscall.UTF16ToString(stackBuf[:used])
	case errorMoreData:
		if size == 0 || (typ != syscall.REG_SZ && typ != syscall.REG_EXPAND_SZ) {
			return ""
		}
		buf := make([]uint16, (size+1)/2+1)
		size = uint32(len(buf) * 2)
		ret, _, _ = procRegQueryValueEx.Call(
			uintptr(hKey),
			uintptr(unsafe.Pointer(valPtr)),
			0,
			uintptr(unsafe.Pointer(&typ)),
			uintptr(unsafe.Pointer(&buf[0])),
			uintptr(unsafe.Pointer(&size)),
		)
		if ret != 0 || size == 0 {
			return ""
		}
		used := int(size / 2)
		if used > len(buf) {
			used = len(buf)
		}
		val = syscall.UTF16ToString(buf[:used])
	default:
		return ""
	}
	if typ == syscall.REG_EXPAND_SZ {
		return expandWinEnv(val)
	}
	return val
}

func expandWinEnv(s string) string {
	if !strings.Contains(s, "%") {
		return s
	}
	var out strings.Builder
	for i := 0; i < len(s); {
		if s[i] == '%' {
			end := strings.IndexByte(s[i+1:], '%')
			if end > 0 {
				name := s[i+1 : i+1+end]
				if val, ok := os.LookupEnv(name); ok {
					out.WriteString(val)
					i += end + 2
					continue
				}
			}
		}
		out.WriteByte(s[i])
		i++
	}
	return out.String()
}
