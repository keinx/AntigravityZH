package assets

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"antigravity-zh/internal/jscompact"
)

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
			src, err = jscompact.Compact(src)
			if err != nil {
				t.Fatalf("compact source %s: %v", name, err)
			}
		}
		if !bytes.Equal(got, src) {
			t.Fatalf("runtime_bundle.flate is out of sync with %s; run `go generate ./assets`", name)
		}
	}
}
