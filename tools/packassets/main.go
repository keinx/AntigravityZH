package main

import (
	"bytes"
	"compress/flate"
	"encoding/binary"
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"path/filepath"

	"antigravity-zh/internal/jscompact"
)

var runtimeFiles = []string{
	"aglaunch_hook.js",
	"renderer_i18n.js",
	"renderer_skin.js",
	"renderer_theme.js",
	"renderer_settings.js",
	"dict_zh_cn.json",
}

func main() {
	dir := flag.String("dir", "assets", "Directory containing source runtime assets")
	outPath := flag.String("out", "assets/runtime_bundle.flate", "Output raw-deflate bundle file")
	flag.Parse()

	if err := pack(*dir, *outPath); err != nil {
		fmt.Fprintf(os.Stderr, "packassets error: %v\n", err)
		os.Exit(1)
	}
}

func safeCompactJS(src []byte) ([]byte, error) {
	return jscompact.Compact(src)
}

func pack(dir, outPath string) error {
	var raw bytes.Buffer
	raw.WriteString("AGB1")
	_ = binary.Write(&raw, binary.BigEndian, uint16(len(runtimeFiles)))

	origTotal := 0
	packedRawTotal := 0
	for _, name := range runtimeFiles {
		srcPath := filepath.Join(dir, name)
		data, err := os.ReadFile(srcPath)
		if err != nil {
			return fmt.Errorf("read %s: %w", srcPath, err)
		}
		origTotal += len(data)
		switch filepath.Ext(name) {
		case ".json":
			var compact bytes.Buffer
			if err := json.Compact(&compact, data); err != nil {
				return fmt.Errorf("compact json %s: %w", srcPath, err)
			}
			data = compact.Bytes()
		case ".js":
			compacted, err := safeCompactJS(data)
			if err != nil {
				return fmt.Errorf("compact js %s: %w", srcPath, err)
			}
			data = compacted
		}
		packedRawTotal += len(data)
		_ = binary.Write(&raw, binary.BigEndian, uint16(len(name)))
		raw.WriteString(name)
		_ = binary.Write(&raw, binary.BigEndian, uint32(len(data)))
		raw.Write(data)
	}

	var compressed bytes.Buffer
	zw, err := flate.NewWriter(&compressed, flate.BestCompression)
	if err != nil {
		return err
	}
	if _, err := zw.Write(raw.Bytes()); err != nil {
		_ = zw.Close()
		return err
	}
	if err := zw.Close(); err != nil {
		return err
	}

	tmp := fmt.Sprintf("%s.%d.tmp", outPath, os.Getpid())
	if err := os.WriteFile(tmp, compressed.Bytes(), 0o644); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	if err := os.Rename(tmp, outPath); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	fmt.Printf("Packed %d runtime assets (src %d B -> compact %d B -> flate %d B, saved %d B)\n",
		len(runtimeFiles), origTotal, packedRawTotal, compressed.Len(), origTotal-compressed.Len())
	return nil
}
