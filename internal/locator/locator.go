package locator

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"

	"antigravity-zh/internal/minijson"
)

var ErrNotFound = errors.New("Antigravity not found")

type FuseStatus int

const (
	FuseNotFound FuseStatus = iota
	FuseEnabled
	FuseDisabled
)

// Electron fuse sentinel and index for EnableNodeCliInspectArguments.
var fuseSentinel = []byte("dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX")

const fuseIdxInspectArgs = 3

// LoadConfig reads the antigravity_exe field from the unified launcher_config.json.
func LoadConfig(configPath string) (string, error) {
	data, err := os.ReadFile(configPath)
	if err != nil {
		return "", err
	}
	data = bytes.TrimPrefix(data, []byte{0xEF, 0xBB, 0xBF})
	raw, err := minijson.ParseObject(data)
	if err != nil {
		return "", err
	}
	if v, ok := raw.GetString("antigravity_exe"); ok {
		return strings.TrimSpace(v), nil
	}
	return "", nil
}

// SaveConfig atomically updates antigravity_exe in launcher_config.json while preserving
// all other module settings (such as i18n and skin configurations).
func SaveConfig(configPath, exePath string) error {
	if dir := filepath.Dir(configPath); dir != "" && dir != "." {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
	}

	raw := &minijson.Object{}
	if existing, err := os.ReadFile(configPath); err == nil {
		existing = bytes.TrimPrefix(existing, []byte{0xEF, 0xBB, 0xBF})
		if len(bytes.TrimSpace(existing)) > 0 {
			parsed, pErr := minijson.ParseObject(existing)
			if pErr != nil {
				// Never overwrite a hand-edited config that fails to parse; that would wipe i18n/skin/theme settings.
				return fmt.Errorf("%s is not valid JSON, refusing to overwrite it: %w", configPath, pErr)
			}
			raw = parsed
		}
	} else if !errors.Is(err, os.ErrNotExist) {
		return err
	}
	raw.SetDefault("version", 1)
	raw.Set("antigravity_exe", exePath)

	data, err := minijson.MarshalIndent(raw, "  ")
	if err != nil {
		return err
	}

	return writeFileAtomic(configPath, data)
}

func writeFileAtomic(path string, data []byte) error {
	tmp := fmt.Sprintf("%s.%d.tmp", path, os.Getpid())
	if err := os.WriteFile(tmp, data, 0o644); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	if err := os.Rename(tmp, path); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	return nil
}

// LocateAntigravity searches config, platform default installation paths, and platform discovery.
func LocateAntigravity(configPath string) (string, error) {
	if configPath != "" {
		if p, err := LoadConfig(configPath); err == nil {
			resolved := ResolveExecutablePath(p)
			if isFile(resolved) {
				return resolved, nil
			}
		}
	}

	for _, c := range defaultCandidates() {
		if isFile(c) {
			return c, nil
		}
	}

	if platPath := findInPlatform(); isFile(platPath) {
		return platPath, nil
	}

	return "", ErrNotFound
}

// CheckInspectFuse streams the Electron binary in small chunks (low memory)
// to verify whether EnableNodeCliInspectArguments fuse is enabled.
func CheckInspectFuse(exePath string) (FuseStatus, error) {
	f, err := os.Open(exePath)
	if err != nil {
		return FuseNotFound, err
	}
	defer f.Close()

	const chunkSize = 1024 * 1024 // 1 MB buffer
	overlap := len(fuseSentinel) + 32
	buf := make([]byte, chunkSize+overlap)
	carry := 0

	for {
		n, readErr := f.Read(buf[carry : carry+chunkSize])
		total := carry + n
		if total > 0 {
			window := buf[:total]
			searchFrom := 0
			for searchFrom < len(window) {
				rel := bytes.Index(window[searchFrom:], fuseSentinel)
				if rel == -1 {
					break
				}
				idx := searchFrom + rel
				pos := idx + len(fuseSentinel)
				if pos+2+fuseIdxInspectArgs < len(window) {
					wireVer := window[pos]
					count := int(window[pos+1])
					if wireVer == 1 && fuseIdxInspectArgs < count {
						val := window[pos+2+fuseIdxInspectArgs]
						if val == '1' {
							return FuseEnabled, nil
						}
						if val == '0' {
							return FuseDisabled, nil
						}
					}
				}
				searchFrom = idx + 1
			}
		}
		if readErr == io.EOF {
			break
		}
		if readErr != nil {
			return FuseNotFound, readErr
		}
		if total > overlap {
			copy(buf[:overlap], buf[total-overlap:total])
			carry = overlap
		} else {
			carry = total
		}
	}
	return FuseNotFound, nil
}

// CheckInspectFuseCached checks the Electron inspect fuse while caching the result
// keyed by (exePath, fileSize, modTime) to avoid re-scanning the ~180MB binary on every launch.
func CheckInspectFuseCached(exePath, cachePath string) (FuseStatus, error) {
	info, statErr := os.Stat(exePath)
	if statErr == nil && cachePath != "" {
		if raw, err := os.ReadFile(cachePath); err == nil {
			if cached, pErr := minijson.ParseObject(raw); pErr == nil {
				cPath, okPath := cached.GetString("exe_path")
				cSize, okSize := cached.GetInt64("size")
				cMod, okMod := cached.GetInt64("mod_time")
				cStatus, okStatus := cached.GetInt64("status")
				if okPath && okSize && okMod && okStatus &&
					strings.EqualFold(cPath, exePath) &&
					cSize == info.Size() &&
					cMod == info.ModTime().UnixNano() {
					return FuseStatus(cStatus), nil
				}
			}
		}
	}

	status, err := CheckInspectFuse(exePath)
	if err == nil && statErr == nil && cachePath != "" {
		_ = os.MkdirAll(filepath.Dir(cachePath), 0o755)
		entry := &minijson.Object{
			Fields: []minijson.Field{
				{Key: "exe_path", Value: exePath},
				{Key: "size", Value: info.Size()},
				{Key: "mod_time", Value: info.ModTime().UnixNano()},
				{Key: "status", Value: int(status)},
			},
		}
		if data, mErr := minijson.Marshal(entry); mErr == nil {
			_ = writeFileAtomic(cachePath, data)
		}
	}
	return status, err
}

func isFile(p string) bool {
	if p == "" {
		return false
	}
	info, err := os.Stat(p)
	return err == nil && !info.IsDir()
}
