//go:build darwin

package winui

import (
	"errors"
	"io"
	"os"
	"strconv"
	"strings"
)

func escapeAppleScript(s string) string {
	s = strings.ReplaceAll(s, "\x00", "")
	s = strings.ReplaceAll(s, `\`, `\\`)
	s = strings.ReplaceAll(s, `"`, `\"`)
	s = strings.ReplaceAll(s, "\r", `\r`)
	s = strings.ReplaceAll(s, "\n", `\n`)
	return s
}

func runAppleScript(script string) (string, error) {
	const bin = "/usr/bin/osascript"
	r, w, err := os.Pipe()
	if err != nil {
		return "", err
	}
	devNull, err := os.OpenFile(os.DevNull, os.O_RDWR, 0)
	if err != nil {
		_ = r.Close()
		_ = w.Close()
		return "", err
	}
	p, err := os.StartProcess(bin, []string{bin, "-e", "activate", "-e", script}, &os.ProcAttr{
		Files: []*os.File{devNull, w, devNull},
	})
	_ = w.Close()
	_ = devNull.Close()
	if err != nil {
		_ = r.Close()
		return "", err
	}
	out, readErr := io.ReadAll(r)
	_ = r.Close()
	ps, waitErr := p.Wait()
	if waitErr != nil {
		return "", waitErr
	}
	if readErr != nil {
		return "", readErr
	}
	if !ps.Success() {
		return "", errors.New("osascript exited with status " + strconv.Itoa(ps.ExitCode()))
	}
	return strings.TrimSpace(string(out)), nil
}

func MessageBoxInfo(title, text string) {
	script := `display dialog "` + escapeAppleScript(text) + `" with title "` + escapeAppleScript(title) + `" buttons {"确定"} default button "确定" with icon note`
	_, _ = runAppleScript(script)
}

func MessageBoxError(title, text string) {
	script := `display dialog "` + escapeAppleScript(text) + `" with title "` + escapeAppleScript(title) + `" buttons {"确定"} default button "确定" with icon stop`
	_, _ = runAppleScript(script)
}

func MessageBoxConfirm(title, text string) bool {
	script := `button returned of (display dialog "` + escapeAppleScript(text) + `" with title "` + escapeAppleScript(title) + `" buttons {"取消", "确定"} default button "确定" with icon caution)`
	out, err := runAppleScript(script)
	return err == nil && out == "确定"
}

// BrowseForExe opens a native macOS file picker to select Antigravity.app or its executable.
func BrowseForExe(title string) (string, bool) {
	script := `POSIX path of (choose file with prompt "` + escapeAppleScript(title) + `" of type {"com.apple.application-bundle", "public.unix-executable"})`
	out, err := runAppleScript(script)
	if err != nil || out == "" {
		return "", false
	}
	return out, true
}
