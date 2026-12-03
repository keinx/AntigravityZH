package inspector

import (
	"bufio"
	"bytes"
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestSHA1AndWSAccept(t *testing.T) {
	// RFC 6455 Section 1.3 official test vector.
	const key = "dGhlIHNhbXBsZSBub25jZQ=="
	const want = "s3pPLMBiTxaQ9kYGzzhZRbK+xOo="
	if got := computeWSAccept(key); got != want {
		t.Fatalf("computeWSAccept(%q) = %q, want %q", key, got, want)
	}
	// Multi-block input (>64 bytes) to exercise SHA-1 padding & block chaining.
	long := strings.Repeat("abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmno", 2)
	sum := sha1Sum([]byte(long))
	if sum == ([20]byte{}) {
		t.Fatal("sha1Sum returned zero digest")
	}
}

func TestParseWSURL(t *testing.T) {
	host, uri, err := parseWSURL("ws://127.0.0.1:9229/1234-abcd?foo=1", 9229)
	if err != nil || host != "127.0.0.1:9229" || uri != "/1234-abcd?foo=1" {
		t.Fatalf("parseWSURL unexpected: host=%q uri=%q err=%v", host, uri, err)
	}
	host2, uri2, err2 := parseWSURL("ws://127.0.0.1:9229", 9229)
	if err2 != nil || host2 != "127.0.0.1:9229" || uri2 != "/" {
		t.Fatalf("parseWSURL no-path unexpected: host=%q uri=%q err=%v", host2, uri2, err2)
	}
	if _, _, err := parseWSURL("ws://localhost:9229/id", 9229); err != nil {
		t.Fatalf("expected localhost on expected port to succeed, got %v", err)
	}
	if _, _, err := parseWSURL("ws://[::1]:9229/id", 9229); err != nil {
		t.Fatalf("expected [::1] on expected port to succeed, got %v", err)
	}

	rejectCases := []struct {
		name string
		url  string
		port int
	}{
		{"non-ws scheme", "http://127.0.0.1:9229/", 9229},
		{"empty host", "ws:///path", 9229},
		{"non-loopback ip", "ws://192.168.1.10:9229/id", 9229},
		{"non-loopback domain", "ws://example.com:9229/id", 9229},
		{"wrong port", "ws://127.0.0.1:9230/id", 9229},
		{"missing port", "ws://127.0.0.1/id", 9229},
		{"crlf in path", "ws://127.0.0.1:9229/id\r\nX-Injected: 1", 9229},
		{"lf in path", "ws://127.0.0.1:9229/id\nX-Injected: 1", 9229},
		{"crlf in host", "ws://127.0.0.1:9229\r\nEvil: 1", 9229},
		{"space in path", "ws://127.0.0.1:9229/id HTTP/1.1", 9229},
		{"space in host", "ws://127.0.0.1:9229 /id", 9229},
		{"tab in path", "ws://127.0.0.1:9229/id\tbad", 9229},
		{"tab in host", "ws://127.0.0.1:9229\t/id", 9229},
		{"nul in path", "ws://127.0.0.1:9229/id\x00bad", 9229},
		{"nul in host", "ws://127.0.0.1:9229\x00/id", 9229},
		{"ctrl 0x01 in path", "ws://127.0.0.1:9229/id\x01bad", 9229},
		{"ctrl 0x1f in host", "ws://127.0.0.1:9229\x1f/id", 9229},
		{"del 0x7f in path", "ws://127.0.0.1:9229/id\x7fbad", 9229},
		{"del 0x7f in host", "ws://127.0.0.1:9229\x7f/id", 9229},
	}
	for _, tc := range rejectCases {
		if _, _, err := parseWSURL(tc.url, tc.port); err == nil {
			t.Errorf("case %q: expected error for %q, got nil", tc.name, tc.url)
		}
	}
}

func TestWSReadTextFragmented(t *testing.T) {
	var buf bytes.Buffer
	// Frame 1: FIN=0, opcode=0x1 (text), payload="Hello "
	p1 := []byte("Hello ")
	buf.Write([]byte{0x01, byte(len(p1))})
	buf.Write(p1)
	// Frame 2: FIN=1, opcode=0x0 (continuation), payload="World"
	p2 := []byte("World")
	buf.Write([]byte{0x80, byte(len(p2))})
	buf.Write(p2)

	ws := &wsConn{r: bufio.NewReader(&buf)}
	got, err := ws.ReadText()
	if err != nil {
		t.Fatalf("ReadText fragmented failed: %v", err)
	}
	if string(got) != "Hello World" {
		t.Fatalf("got %q, want %q", string(got), "Hello World")
	}
}

func TestInjectAndResumeWithNode(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not found in PATH")
	}

	dir := t.TempDir()
	marker := filepath.Join(dir, "injected.txt")
	hookFile := filepath.Join(dir, "hook.js")
	appFile := filepath.Join(dir, "app.js")

	hookCode := fmt.Sprintf("require('fs').writeFileSync(%q, 'INJECTED_OK');\n", filepath.ToSlash(marker))
	if err := os.WriteFile(hookFile, []byte(hookCode), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(appFile, []byte("console.log('APP_DONE');\nsetTimeout(() => {}, 100);\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	port, err := PickFreePort()
	if err != nil {
		t.Fatal(err)
	}

	cmd := exec.Command("node", fmt.Sprintf("--inspect-brk=127.0.0.1:%d", port), appFile)
	var stderr strings.Builder
	cmd.Stderr = &stderr
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	defer func() { _ = cmd.Process.Kill() }()

	if resumed, err := InjectAndResume(port, filepath.ToSlash(hookFile), 15*time.Second); err != nil {
		t.Fatalf("InjectAndResume failed (resumed=%v): %v (node stderr: %s)", resumed, err, stderr.String())
	}

	if err := cmd.Wait(); err != nil {
		t.Fatalf("node process exited with error: %v", err)
	}

	got, err := os.ReadFile(marker)
	if err != nil {
		t.Fatalf("marker file not created: %v", err)
	}
	if strings.TrimSpace(string(got)) != "INJECTED_OK" {
		t.Fatalf("unexpected marker content: %q", string(got))
	}
}

func TestInjectAndResumeReportsHookError(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not found in PATH")
	}

	dir := t.TempDir()
	hookFile := filepath.Join(dir, "hook.js")
	appFile := filepath.Join(dir, "app.js")
	if err := os.WriteFile(hookFile, []byte("throw new Error('HOOK_BOOM');\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(appFile, []byte("setTimeout(() => {}, 3000);\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	port, err := PickFreePort()
	if err != nil {
		t.Fatal(err)
	}
	cmd := exec.Command("node", fmt.Sprintf("--inspect-brk=127.0.0.1:%d", port), appFile)
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	defer func() {
		_ = cmd.Process.Kill()
		_ = cmd.Wait()
	}()

	resumed, err := InjectAndResume(port, filepath.ToSlash(hookFile), 15*time.Second)
	if !resumed {
		t.Fatalf("expected the process to be resumed, err=%v", err)
	}
	if err == nil || !strings.Contains(err.Error(), "HOOK_BOOM") {
		t.Fatalf("expected hook load error to be reported, got %v", err)
	}
}

func TestInjectAndResumeReportsMissingHook(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not found in PATH")
	}

	dir := t.TempDir()
	appFile := filepath.Join(dir, "app.js")
	if err := os.WriteFile(appFile, []byte("setTimeout(() => {}, 3000);\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	port, err := PickFreePort()
	if err != nil {
		t.Fatal(err)
	}
	cmd := exec.Command("node", fmt.Sprintf("--inspect-brk=127.0.0.1:%d", port), appFile)
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	defer func() {
		_ = cmd.Process.Kill()
		_ = cmd.Wait()
	}()

	_, err = InjectAndResume(port, filepath.ToSlash(filepath.Join(dir, "missing.js")), 15*time.Second)
	if err == nil || !strings.Contains(err.Error(), "Cannot find module") {
		t.Fatalf("expected a missing hook to be reported, got %v", err)
	}
}

func TestInjectAndResumeContextCancelsPromptly(t *testing.T) {
	port, err := PickFreePort()
	if err != nil {
		t.Fatal(err)
	}

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	go func() {
		time.Sleep(80 * time.Millisecond)
		cancel()
	}()

	start := time.Now()
	resumed, err := InjectAndResumeContext(ctx, port, "hook.js", 30*time.Second)
	elapsed := time.Since(start)

	if resumed {
		t.Fatal("expected resumed=false when context is canceled")
	}
	if !errors.Is(err, context.Canceled) {
		t.Fatalf("expected context.Canceled, got %v", err)
	}
	if elapsed >= time.Second {
		t.Fatalf("expected prompt cancellation (<1s), took %v", elapsed)
	}
}
