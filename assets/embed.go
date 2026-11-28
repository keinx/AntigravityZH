package assets

import (
	"compress/flate"
	_ "embed"
	"errors"
	"fmt"
	"io"
	"strings"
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
)

// ExtractRuntimeAssets decompresses the embedded runtime bundle into a filename -> content map.
func ExtractRuntimeAssets() (map[string][]byte, error) {
	zr := flate.NewReader(strings.NewReader(runtimeBundleFlate))
	defer zr.Close()

	raw, err := io.ReadAll(zr)
	if err != nil {
		return nil, fmt.Errorf("inflate runtime bundle: %w", err)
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
		if pos+dataLen > len(raw) {
			return nil, errors.New("truncated bundle entry payload")
		}
		data := make([]byte, dataLen)
		copy(data, raw[pos:pos+dataLen])
		pos += dataLen
		out[name] = data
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
