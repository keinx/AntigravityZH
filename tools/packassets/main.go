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
	"strings"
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

// safeCompactJS strips CRLF, leading/trailing line indentation, blank lines,
// standalone /* ... */ block comments (single or multi-line, including CSS blocks),
// and pure // comment lines outside template literals without altering strings,
// regexes, identifiers, or template-literal content.
func safeCompactJS(src []byte) []byte {
	normalized := strings.ReplaceAll(string(src), "\r\n", "\n")
	lines := strings.Split(normalized, "\n")
	var out strings.Builder
	out.Grow(len(src))
	first := true
	inBlockComment := false
	// Stack of template literal nesting: -1 means inside template literal text;
	// >= 0 means inside a ${...} expression at that brace depth.
	var tplStack []int

	inTemplateText := func() bool {
		return len(tplStack) > 0 && tplStack[len(tplStack)-1] == -1
	}

	advanceState := func(s string) {
		inSingle := false
		inDouble := false
		for i := 0; i < len(s); i++ {
			c := s[i]
			if inTemplateText() {
				if c == '\\' {
					i++
					continue
				}
				if c == '`' {
					tplStack = tplStack[:len(tplStack)-1]
					continue
				}
				if c == '$' && i+1 < len(s) && s[i+1] == '{' {
					tplStack[len(tplStack)-1] = 0
					i++
					continue
				}
				continue
			}
			if inSingle {
				if c == '\\' {
					i++
				} else if c == '\'' {
					inSingle = false
				}
				continue
			}
			if inDouble {
				if c == '\\' {
					i++
				} else if c == '"' {
					inDouble = false
				}
				continue
			}
			// Outside quotes and template text:
			if c == '/' && i+1 < len(s) && s[i+1] == '/' {
				// Rest of line is a JS line comment.
				return
			}
			switch c {
			case '\'':
				inSingle = true
			case '"':
				inDouble = true
			case '`':
				tplStack = append(tplStack, -1)
			case '{':
				if len(tplStack) > 0 && tplStack[len(tplStack)-1] >= 0 {
					tplStack[len(tplStack)-1]++
				}
			case '}':
				if len(tplStack) > 0 && tplStack[len(tplStack)-1] >= 0 {
					if tplStack[len(tplStack)-1] == 0 {
						tplStack[len(tplStack)-1] = -1
					} else {
						tplStack[len(tplStack)-1]--
					}
				}
			}
		}
	}

	for _, line := range lines {
		trimmed := strings.TrimSpace(line)
		if inBlockComment {
			endIdx := strings.Index(trimmed, "*/")
			if endIdx < 0 {
				continue
			}
			inBlockComment = false
			trimmed = strings.TrimSpace(trimmed[endIdx+2:])
			if trimmed == "" {
				continue
			}
		}
		if trimmed == "" {
			continue
		}
		if !inTemplateText() && strings.HasPrefix(trimmed, "//") {
			continue
		}
		for strings.HasPrefix(trimmed, "/*") {
			endIdx := strings.Index(trimmed[2:], "*/")
			if endIdx < 0 {
				inBlockComment = true
				trimmed = ""
				break
			}
			trimmed = strings.TrimSpace(trimmed[2+endIdx+2:])
		}
		if trimmed == "" {
			continue
		}
		if !first {
			out.WriteByte('\n')
		}
		out.WriteString(trimmed)
		first = false
		advanceState(trimmed)
	}
	return []byte(out.String())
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
			data = safeCompactJS(data)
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
