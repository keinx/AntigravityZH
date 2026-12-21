package assets

import (
	"bytes"
	"compress/flate"
	"encoding/json"
	"fmt"
	"hash/fnv"
	"io"
	"os"
	"path/filepath"
	"testing"

	"antigravity-zh/internal/jscompact"
)

func TestFNV64aAndFormatHex64(t *testing.T) {
	samples := [][]byte{
		nil,
		[]byte(""),
		[]byte("antigravity-zh"),
		bytes.Repeat([]byte("0123456789abcdef"), 128),
	}
	for _, s := range samples {
		h := fnv.New64a()
		_, _ = h.Write(s)
		want := h.Sum64()
		if got := FNV64a(s); got != want {
			t.Fatalf("FNV64a(%d bytes) = %x, want %x", len(s), got, want)
		}
		if gotHex, wantHex := FormatHex64(want), fmt.Sprintf("%016x", want); gotHex != wantHex {
			t.Fatalf("FormatHex64(%x) = %q, want %q", want, gotHex, wantHex)
		}
	}
	if got := FormatHex64(0); got != "0000000000000000" {
		t.Fatalf("FormatHex64(0) = %q", got)
	}
	if got := FormatHex64(0xab); got != "00000000000000ab" {
		t.Fatalf("FormatHex64(0xab) = %q", got)
	}
}

func TestInflateRawStringMatchesStdlib(t *testing.T) {
	deflateWith := func(data []byte, level int) string {
		var buf bytes.Buffer
		w, err := flate.NewWriter(&buf, level)
		if err != nil {
			t.Fatalf("flate.NewWriter(%d): %v", level, err)
		}
		if _, err := w.Write(data); err != nil {
			t.Fatalf("flate write: %v", err)
		}
		if err := w.Close(); err != nil {
			t.Fatalf("flate close: %v", err)
		}
		return buf.String()
	}

	cases := []struct {
		name  string
		data  []byte
		level int
	}{
		{"empty-stored", []byte{}, flate.NoCompression},
		{"empty-best", []byte{}, flate.BestCompression},
		{"stored-block", []byte("stored uncompressed payload 1234567890"), flate.NoCompression},
		{"short-fixed-huffman", []byte("hello world"), flate.DefaultCompression},
		{"overlapping-lz77-run", bytes.Repeat([]byte("abc"), 5000), flate.BestCompression},
		{"mixed-utf8-json", bytes.Repeat([]byte("{\"测试\":\"Antigravity\",\"n\":12345},"), 300), flate.BestCompression},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			compressed := deflateWith(tc.data, tc.level)
			got, err := inflateRawString(compressed)
			if err != nil {
				t.Fatalf("inflateRawString failed: %v", err)
			}
			if !bytes.Equal(got, tc.data) {
				t.Fatalf("round-trip mismatch: got %d bytes, want %d bytes", len(got), len(tc.data))
			}
		})
	}

	// Multi-block stream mixing flushed blocks.
	var multi bytes.Buffer
	mw, _ := flate.NewWriter(&multi, flate.DefaultCompression)
	wantMulti := append(bytes.Repeat([]byte("first block "), 200), bytes.Repeat([]byte("second block! "), 250)...)
	_, _ = mw.Write(wantMulti[:2400])
	_ = mw.Flush()
	_, _ = mw.Write(wantMulti[2400:])
	_ = mw.Close()
	gotMulti, err := inflateRawString(multi.String())
	if err != nil || !bytes.Equal(gotMulti, wantMulti) {
		t.Fatalf("multi-block inflate failed: err=%v len=%d want=%d", err, len(gotMulti), len(wantMulti))
	}

	// Real embedded runtime bundle must match stdlib compress/flate byte-for-byte.
	stdReader := flate.NewReader(bytes.NewReader([]byte(runtimeBundleFlate)))
	stdOut, err := io.ReadAll(stdReader)
	_ = stdReader.Close()
	if err != nil {
		t.Fatalf("stdlib flate.NewReader failed: %v", err)
	}
	gotBundle, err := inflateRawString(runtimeBundleFlate)
	if err != nil {
		t.Fatalf("inflateRawString(runtimeBundleFlate) failed: %v", err)
	}
	if !bytes.Equal(gotBundle, stdOut) {
		t.Fatalf("inflateRawString bundle mismatch: got %d bytes, want %d bytes", len(gotBundle), len(stdOut))
	}
}

func TestInflateRawStringRejectsCorruptStreams(t *testing.T) {
	badInputs := []struct {
		name string
		src  string
	}{
		{"empty-eof", ""},
		{"invalid-btype-3", string([]byte{0x07})},
		{"corrupt-stored-nlen", string([]byte{0x01, 0x04, 0x00, 0x00, 0x00, 'a', 'b', 'c', 'd'})},
		{"truncated-stored", string([]byte{0x01, 0x05, 0x00, 0xfa, 0xff, 'a', 'b'})},
		{"truncated-fixed", string([]byte{0x03})},
	}
	for _, tc := range badInputs {
		if _, err := inflateRawString(tc.src); err == nil {
			t.Errorf("case %q: expected error for corrupt deflate stream, got nil", tc.name)
		}
	}
}

func TestBundleFingerprintMatchesFNV64a(t *testing.T) {
	h := fnv.New64a()
	_, _ = h.Write([]byte(runtimeBundleFlate))
	want := fmt.Sprintf("%d:%016x", len(runtimeBundleFlate), h.Sum64())
	if got := BundleFingerprint(); got != want {
		t.Fatalf("BundleFingerprint() = %q, want %q", got, want)
	}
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
