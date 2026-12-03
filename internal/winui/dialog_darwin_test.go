//go:build darwin

package winui

import "testing"

func TestEscapeAppleScriptStripsNUL(t *testing.T) {
	got := escapeAppleScript("a\x00b\"c\\d\r\n")
	want := `ab\"c\\d\r\n`
	if got != want {
		t.Fatalf("escapeAppleScript = %q, want %q", got, want)
	}
}
