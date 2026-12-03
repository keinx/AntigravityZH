package launcher

import (
	"bytes"
	"encoding/json"
	"fmt"
	"hash/fnv"
	"os"
	"path/filepath"
	"runtime"
	"testing"

	"antigravity-zh/assets"
)

type PatternRule struct {
	Regex         string `json:"regex"`
	Flags         string `json:"flags,omitempty"`
	Replace       string `json:"replace"`
	AllowMixedCJK bool   `json:"allowMixedCJK,omitempty"`
}

type Dictionary struct {
	Version       string            `json:"version"`
	Menus         map[string]string `json:"menus"`
	Exact         map[string]string `json:"exact"`
	Attributes    map[string]string `json:"attributes"`
	Patterns      []PatternRule     `json:"patterns"`
	SkipSelectors []string          `json:"skipSelectors"`
}

func TestSyncRuntimeFilesAndExternalOverride(t *testing.T) {
	dir := t.TempDir()
	rtDir := filepath.Join(dir, "runtime")
	extDict := filepath.Join(dir, "dict_zh_cn.json")

	override := "\xEF\xBB\xBF" + `{"exact":{"Settings":"自定义设置","Custom Key":"自定义项"},"menus":{"File":"自定义文件"}}`
	if err := os.WriteFile(extDict, []byte(override), 0o644); err != nil {
		t.Fatal(err)
	}

	paths, err := SyncRuntimeFiles(rtDir, extDict)
	if err != nil {
		t.Fatalf("SyncRuntimeFiles failed: %v", err)
	}

	dictBytes, err := os.ReadFile(paths.DictPath)
	if err != nil {
		t.Fatalf("read merged dict: %v", err)
	}
	var merged Dictionary
	if err := json.Unmarshal(dictBytes, &merged); err != nil {
		t.Fatalf("unmarshal merged dict: %v", err)
	}

	if merged.Exact["Settings"] != "自定义设置" {
		t.Fatalf("expected override for Settings, got %q", merged.Exact["Settings"])
	}
	if merged.Exact["Custom Key"] != "自定义项" {
		t.Fatalf("expected new key Custom Key, got %q", merged.Exact["Custom Key"])
	}
	if merged.Exact["New Conversation"] != "新建对话" {
		t.Fatalf("expected built-in key preserved, got %q", merged.Exact["New Conversation"])
	}
	if merged.Menus["File"] != "自定义文件" {
		t.Fatalf("expected menu override for File, got %q", merged.Menus["File"])
	}

	for _, p := range []string{paths.HookPath, paths.I18nRendererPath, paths.SkinRendererPath, paths.ThemeRendererPath, paths.SettingsRendererPath} {
		if _, err := os.Stat(p); err != nil {
			t.Fatalf("expected runtime asset synced at %s: %v", p, err)
		}
	}

	// Second call should hit cache cleanly without modifying timestamps.
	info1, _ := os.Stat(paths.HookPath)
	settingsInfo1, _ := os.Stat(paths.SettingsRendererPath)
	if _, err := SyncRuntimeFiles(rtDir, extDict); err != nil {
		t.Fatalf("second SyncRuntimeFiles failed: %v", err)
	}
	info2, _ := os.Stat(paths.HookPath)
	settingsInfo2, _ := os.Stat(paths.SettingsRendererPath)
	if !info1.ModTime().Equal(info2.ModTime()) || !settingsInfo1.ModTime().Equal(settingsInfo2.ModTime()) {
		t.Fatalf("expected cached file not to be rewritten")
	}
}

func TestSyncRuntimeFilesExportedDictDedup(t *testing.T) {
	dir := t.TempDir()
	rtDir := filepath.Join(dir, "runtime")
	extDict := filepath.Join(dir, "dict_zh_cn.json")

	defaultDict, err := assets.DefaultDictBytes()
	if err != nil {
		t.Fatalf("DefaultDictBytes failed: %v", err)
	}
	if err := os.WriteFile(extDict, defaultDict, 0o644); err != nil {
		t.Fatal(err)
	}

	var base Dictionary
	if err := json.Unmarshal(defaultDict, &base); err != nil {
		t.Fatal(err)
	}

	paths, err := SyncRuntimeFiles(rtDir, extDict)
	if err != nil {
		t.Fatalf("SyncRuntimeFiles failed: %v", err)
	}
	mergedBytes, err := os.ReadFile(paths.DictPath)
	if err != nil {
		t.Fatal(err)
	}
	var merged Dictionary
	if err := json.Unmarshal(mergedBytes, &merged); err != nil {
		t.Fatal(err)
	}

	if len(merged.Patterns) != len(base.Patterns) {
		t.Fatalf("expected patterns to be deduplicated (%d), got %d", len(base.Patterns), len(merged.Patterns))
	}
	if len(merged.SkipSelectors) != len(base.SkipSelectors) {
		t.Fatalf("expected skipSelectors to be deduplicated (%d), got %d", len(base.SkipSelectors), len(merged.SkipSelectors))
	}
}

func TestSyncRuntimeFilesWarmStampFastPathAndInvalidation(t *testing.T) {
	dir := t.TempDir()
	rtDir := filepath.Join(dir, "runtime")
	extDict := filepath.Join(dir, "dict_zh_cn.json")

	paths1, err := SyncRuntimeFiles(rtDir, extDict)
	if err != nil {
		t.Fatalf("first SyncRuntimeFiles failed: %v", err)
	}
	stampPath := filepath.Join(rtDir, "runtime_stamp.json")
	if _, err := os.Stat(stampPath); err != nil {
		t.Fatalf("expected runtime_stamp.json to be created: %v", err)
	}

	// Second warm launch should hit the stamp fast path without modifying any file.
	infoBefore, _ := os.Stat(paths1.HookPath)
	paths2, err := SyncRuntimeFiles(rtDir, extDict)
	if err != nil {
		t.Fatalf("second SyncRuntimeFiles failed: %v", err)
	}
	if paths2.HookPath != paths1.HookPath {
		t.Fatalf("unexpected path change: %s vs %s", paths2.HookPath, paths1.HookPath)
	}
	infoAfter, _ := os.Stat(paths2.HookPath)
	if !infoBefore.ModTime().Equal(infoAfter.ModTime()) {
		t.Fatalf("expected warm stamp fast path not to touch files")
	}

	// Deleting one runtime file must invalidate the stamp and restore it.
	if err := os.Remove(paths1.SkinRendererPath); err != nil {
		t.Fatal(err)
	}
	if _, err := SyncRuntimeFiles(rtDir, extDict); err != nil {
		t.Fatalf("recovery SyncRuntimeFiles failed: %v", err)
	}
	if _, err := os.Stat(paths1.SkinRendererPath); err != nil {
		t.Fatalf("expected deleted runtime file to be restored: %v", err)
	}
}

func TestSyncRuntimeFilesRejectsNonStringDictValues(t *testing.T) {
	dir := t.TempDir()
	extDict := filepath.Join(dir, "dict_zh_cn.json")
	if err := os.WriteFile(extDict, []byte(`{"exact":{"Settings":123}}`), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := SyncRuntimeFiles(filepath.Join(dir, "runtime"), extDict); err == nil {
		t.Fatal("expected a non-string dictionary value to be reported")
	}
}

func TestSyncRuntimeFilesDetectsSameSizeSameMtimeEdit(t *testing.T) {
	dir := t.TempDir()
	rtDir := filepath.Join(dir, "runtime")
	extDict := filepath.Join(dir, "dict_zh_cn.json")
	if err := os.WriteFile(extDict, []byte(`{"exact":{"Settings":"设置甲"}}`), 0o644); err != nil {
		t.Fatal(err)
	}
	info, err := os.Stat(extDict)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := SyncRuntimeFiles(rtDir, extDict); err != nil {
		t.Fatal(err)
	}

	// Same byte length, mtime restored: only the content hash can tell the files apart.
	if err := os.WriteFile(extDict, []byte(`{"exact":{"Settings":"设置乙"}}`), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.Chtimes(extDict, info.ModTime(), info.ModTime()); err != nil {
		t.Fatal(err)
	}
	paths, err := SyncRuntimeFiles(rtDir, extDict)
	if err != nil {
		t.Fatal(err)
	}
	dictBytes, err := os.ReadFile(paths.DictPath)
	if err != nil {
		t.Fatal(err)
	}
	var merged Dictionary
	if err := json.Unmarshal(dictBytes, &merged); err != nil {
		t.Fatal(err)
	}
	if merged.Exact["Settings"] != "设置乙" {
		t.Fatalf("expected re-merge after content change, got %q", merged.Exact["Settings"])
	}
}

func TestReadExternalDict(t *testing.T) {
	dir := t.TempDir()

	// Empty path is ignored cleanly.
	if data, sig, err := readExternalDict(""); err != nil || data != nil || sig != "" {
		t.Fatalf("empty path: got data=%v sig=%q err=%v, want nil, \"\", nil", data, sig, err)
	}

	// Missing file is ignored cleanly.
	missing := filepath.Join(dir, "missing.json")
	if data, sig, err := readExternalDict(missing); err != nil || data != nil || sig != "" {
		t.Fatalf("missing file: got data=%v sig=%q err=%v, want nil, \"\", nil", data, sig, err)
	}

	// Directory path is ignored cleanly.
	if data, sig, err := readExternalDict(dir); err != nil || data != nil || sig != "" {
		t.Fatalf("directory path: got data=%v sig=%q err=%v, want nil, \"\", nil", data, sig, err)
	}

	// Valid JSON file returns exact bytes and a consistent size:mtime:fnv64a signature.
	extPath := filepath.Join(dir, "dict_zh_cn.json")
	raw := []byte(`{"exact":{"Settings":"自定义设置"}}`)
	if err := os.WriteFile(extPath, raw, 0o644); err != nil {
		t.Fatal(err)
	}
	info, err := os.Stat(extPath)
	if err != nil {
		t.Fatal(err)
	}

	data, sig, err := readExternalDict(extPath)
	if err != nil {
		t.Fatalf("readExternalDict valid file failed: %v", err)
	}
	if !bytes.Equal(data, raw) {
		t.Fatalf("bytes mismatch: got %q, want %q", data, raw)
	}
	h := fnv.New64a()
	_, _ = h.Write(raw)
	wantSig := fmt.Sprintf("%d:%d:%016x", len(raw), info.ModTime().UnixNano(), h.Sum64())
	if sig != wantSig {
		t.Fatalf("sig mismatch: got %q, want %q", sig, wantSig)
	}
}

func TestSyncRuntimeFilesTightensPreexistingDirPerm(t *testing.T) {
	dir := t.TempDir()
	rtDir := filepath.Join(dir, "runtime")
	if err := os.MkdirAll(rtDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if runtime.GOOS != "windows" {
		if err := os.Chmod(rtDir, 0o755); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := SyncRuntimeFiles(rtDir, ""); err != nil {
		t.Fatalf("SyncRuntimeFiles failed: %v", err)
	}
	if runtime.GOOS != "windows" {
		info, err := os.Stat(rtDir)
		if err != nil {
			t.Fatal(err)
		}
		if info.Mode().Perm() != 0o700 {
			t.Fatalf("runtimeDir perm = %o, want 700", info.Mode().Perm())
		}
	}
}
