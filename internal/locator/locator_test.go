package locator

import (
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"testing"
)

func TestCheckInspectFuse(t *testing.T) {
	dir := t.TempDir()

	// Enabled fuse (index 3 = '1')
	enabledFile := filepath.Join(dir, "enabled.exe")
	payload := append([]byte("PREFIX_DATA"), fuseSentinel...)
	payload = append(payload, 1, 9, '1', '0', '1', '1', '0', '0', '0', '1', '1')
	if err := os.WriteFile(enabledFile, payload, 0o644); err != nil {
		t.Fatal(err)
	}
	status, err := CheckInspectFuse(enabledFile)
	if err != nil || status != FuseEnabled {
		t.Fatalf("expected FuseEnabled, got status=%v err=%v", status, err)
	}

	// Disabled fuse (index 3 = '0')
	disabledFile := filepath.Join(dir, "disabled.exe")
	payload2 := append([]byte("PREFIX_DATA"), fuseSentinel...)
	payload2 = append(payload2, 1, 9, '1', '0', '1', '0', '0', '0', '0', '1', '1')
	if err := os.WriteFile(disabledFile, payload2, 0o644); err != nil {
		t.Fatal(err)
	}
	status, err = CheckInspectFuse(disabledFile)
	if err != nil || status != FuseDisabled {
		t.Fatalf("expected FuseDisabled, got status=%v err=%v", status, err)
	}
}

func TestConfigRoundTripPreservesModuleSettings(t *testing.T) {
	dir := t.TempDir()
	cfg := filepath.Join(dir, "launcher_config.json")

	// Pre-populate module configs to verify SaveConfig preserves them cleanly.
	initial := `{"version":1,"i18n":{"enabled":false,"autoTranslate":true},"skin":{"enabled":true,"mode":"overlay"}}`
	if err := os.WriteFile(cfg, []byte(initial), 0o644); err != nil {
		t.Fatal(err)
	}

	want := `C:\Programs\Antigravity\Antigravity.exe`
	if err := SaveConfig(cfg, want); err != nil {
		t.Fatal(err)
	}
	got, err := LoadConfig(cfg)
	if err != nil || got != want {
		t.Fatalf("got %q (err=%v), want %q", got, err, want)
	}

	rawBytes, err := os.ReadFile(cfg)
	if err != nil {
		t.Fatal(err)
	}
	var parsed map[string]any
	if err := json.Unmarshal(rawBytes, &parsed); err != nil {
		t.Fatal(err)
	}
	i18nMap, ok := parsed["i18n"].(map[string]any)
	if !ok || i18nMap["enabled"] != false {
		t.Fatalf("expected i18n settings to be preserved, got %#v", parsed["i18n"])
	}
	skinMap, ok := parsed["skin"].(map[string]any)
	if !ok || skinMap["mode"] != "overlay" {
		t.Fatalf("expected skin settings to be preserved, got %#v", parsed["skin"])
	}
}

func TestSaveConfigRefusesToOverwriteInvalidJSON(t *testing.T) {
	dir := t.TempDir()
	cfg := filepath.Join(dir, "launcher_config.json")
	broken := `{"version":1,"skin":{"enabled":true,}`
	if err := os.WriteFile(cfg, []byte(broken), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := SaveConfig(cfg, `C:\A\Antigravity.exe`); err == nil {
		t.Fatal("expected SaveConfig to fail on an unparsable config")
	}
	got, err := os.ReadFile(cfg)
	if err != nil || string(got) != broken {
		t.Fatalf("config was modified: %q (err=%v)", got, err)
	}
}

func TestCheckInspectFuseCached(t *testing.T) {
	dir := t.TempDir()
	exe := filepath.Join(dir, "app.exe")
	cacheDir := filepath.Join(dir, "runtime")
	cache := filepath.Join(cacheDir, "fuse_cache.json")

	payload := append([]byte("PREFIX_DATA"), fuseSentinel...)
	payload = append(payload, 1, 9, '1', '0', '1', '1', '0', '0', '0', '1', '1')
	if err := os.WriteFile(exe, payload, 0o644); err != nil {
		t.Fatal(err)
	}

	// First call populates cache.
	status, err := CheckInspectFuseCached(exe, cache)
	if err != nil || status != FuseEnabled {
		t.Fatalf("first call: expected FuseEnabled, got status=%v err=%v", status, err)
	}
	info, err := os.Stat(cache)
	if err != nil {
		t.Fatalf("expected cache file to exist: %v", err)
	}
	if runtime.GOOS != "windows" {
		if info.Mode().Perm() != 0o600 {
			t.Fatalf("cache file perm = %o, want 600", info.Mode().Perm())
		}
		if dirInfo, err := os.Stat(cacheDir); err != nil {
			t.Fatal(err)
		} else if dirInfo.Mode().Perm() != 0o700 {
			t.Fatalf("cache dir perm = %o, want 700", dirInfo.Mode().Perm())
		}
	}

	// Second call hits cache.
	status, err = CheckInspectFuseCached(exe, cache)
	if err != nil || status != FuseEnabled {
		t.Fatalf("cached call: expected FuseEnabled, got status=%v err=%v", status, err)
	}

	// Modifying exe invalidates cache and detects FuseDisabled.
	payload2 := append([]byte("PREFIX_DATA_UPDATED"), fuseSentinel...)
	payload2 = append(payload2, 1, 9, '1', '0', '1', '0', '0', '0', '0', '1', '1')
	if err := os.WriteFile(exe, payload2, 0o644); err != nil {
		t.Fatal(err)
	}
	status, err = CheckInspectFuseCached(exe, cache)
	if err != nil || status != FuseDisabled {
		t.Fatalf("after update: expected FuseDisabled, got status=%v err=%v", status, err)
	}
}
