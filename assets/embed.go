package assets

import (
	_ "embed"
	"errors"
	"strconv"
)

//go:generate go run ../tools/packassets -dir . -out runtime_bundle.flate

//go:embed runtime_bundle.flate
var runtimeBundleFlate string

const (
	FileHookJS             = "aglaunch_hook.js"
	FileI18nRendererJS     = "renderer_i18n.js"
	FileSkinRendererJS     = "renderer_skin.js"
	FileThemeRendererJS    = "renderer_theme.js"
	FileSettingsRendererJS = "renderer_settings.js"
	FileDefaultDictJSON    = "dict_zh_cn.json"

	fnvOffset64 uint64 = 14695981039346656037
	fnvPrime64  uint64 = 1099511628211
)

// FNV64a computes the FNV-1a 64-bit hash of data without importing hash/fnv.
func FNV64a(data []byte) uint64 {
	h := fnvOffset64
	for _, b := range data {
		h ^= uint64(b)
		h *= fnvPrime64
	}
	return h
}

// FormatHex64 formats v as a fixed 16-character lowercase hexadecimal string without importing fmt.
func FormatHex64(v uint64) string {
	const hex = "0123456789abcdef"
	var buf [16]byte
	for i := 15; i >= 0; i-- {
		buf[i] = hex[v&0x0F]
		v >>= 4
	}
	return string(buf[:])
}

// BundleFingerprint returns a lightweight content fingerprint of the embedded bundle.
// Computes FNV-1a 64-bit directly over runtimeBundleFlate to avoid a heap copy via []byte(...).
func BundleFingerprint() string {
	h := fnvOffset64
	for i := 0; i < len(runtimeBundleFlate); i++ {
		h ^= uint64(runtimeBundleFlate[i])
		h *= fnvPrime64
	}
	return strconv.Itoa(len(runtimeBundleFlate)) + ":" + FormatHex64(h)
}

// ExtractRuntimeAssets decompresses the embedded runtime bundle into a filename -> content map.
func ExtractRuntimeAssets() (map[string][]byte, error) {
	raw, err := inflateRawString(runtimeBundleFlate)
	if err != nil {
		return nil, errors.New("inflate runtime bundle: " + err.Error())
	}
	if len(raw) < 6 || string(raw[:4]) != "AGB1" {
		return nil, errors.New("invalid runtime bundle header")
	}
	count := int(uint16(raw[4])<<8 | uint16(raw[5]))
	pos := 6
	out := make(map[string][]byte, count)
	for i := 0; i < count; i++ {
		if pos+2 > len(raw) {
			return nil, errors.New("truncated bundle entry name length")
		}
		nameLen := int(uint16(raw[pos])<<8 | uint16(raw[pos+1]))
		pos += 2
		if pos+nameLen+4 > len(raw) {
			return nil, errors.New("truncated bundle entry header")
		}
		name := string(raw[pos : pos+nameLen])
		pos += nameLen
		dataLen := int(uint32(raw[pos])<<24 | uint32(raw[pos+1])<<16 | uint32(raw[pos+2])<<8 | uint32(raw[pos+3]))
		pos += 4
		if dataLen < 0 || dataLen > len(raw)-pos {
			return nil, errors.New("truncated bundle entry payload")
		}
		out[name] = raw[pos : pos+dataLen : pos+dataLen]
		pos += dataLen
	}
	if pos != len(raw) {
		return nil, errors.New("trailing data in runtime bundle")
	}
	return out, nil
}

// DefaultDictBytes returns the embedded built-in Chinese dictionary JSON bytes.
func DefaultDictBytes() ([]byte, error) {
	files, err := ExtractRuntimeAssets()
	if err != nil {
		return nil, err
	}
	data, ok := files[FileDefaultDictJSON]
	if !ok {
		return nil, errors.New("default dictionary missing from runtime bundle")
	}
	return data, nil
}
