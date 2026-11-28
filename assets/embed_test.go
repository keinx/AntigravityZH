package assets

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func safeCompactJSForTest(src []byte) []byte {
	normalized := strings.ReplaceAll(string(src), "\r\n", "\n")
	lines := strings.Split(normalized, "\n")
	var out strings.Builder
	out.Grow(len(src))
	first := true
	inBlockComment := false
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
			if c == '/' && i+1 < len(s) && s[i+1] == '/' {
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

func TestRuntimeBundleMatchesSourceFiles(t *testing.T) {
	extracted, err := ExtractRuntimeAssets()
	if err != nil {
		t.Fatalf("ExtractRuntimeAssets failed: %v", err)
	}

	expectedFiles := []string{
		FileHookJS,
		FileI18nRendererJS,
		FileSkinRendererJS,
		FileThemeRendererJS,
		FileSettingsRendererJS,
		FileDefaultDictJSON,
	}

	if len(extracted) != len(expectedFiles) {
		t.Fatalf("bundle entry count = %d, want %d", len(extracted), len(expectedFiles))
	}

	for _, name := range expectedFiles {
		got, ok := extracted[name]
		if !ok {
			t.Fatalf("missing %s in runtime bundle", name)
		}
		src, err := os.ReadFile(name)
		if err != nil {
			t.Fatalf("read source %s: %v", name, err)
		}
		switch filepath.Ext(name) {
		case ".json":
			var compact bytes.Buffer
			if err := json.Compact(&compact, src); err != nil {
				t.Fatalf("compact source %s: %v", name, err)
			}
			src = compact.Bytes()
		case ".js":
			src = safeCompactJSForTest(src)
		}
		if !bytes.Equal(got, src) {
			t.Fatalf("runtime_bundle.flate is out of sync with %s; run `go generate ./assets`", name)
		}
	}
}
