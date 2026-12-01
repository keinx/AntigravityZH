package jscompact

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

func TestCompactedRuntimeAssetsStayValidJS(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node not found in PATH")
	}
	files, err := filepath.Glob(filepath.Join("..", "..", "assets", "*.js"))
	if err != nil {
		t.Fatal(err)
	}
	dir := t.TempDir()
	checked := 0
	for _, f := range files {
		if strings.HasSuffix(f, "_test.js") {
			continue
		}
		src, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		out, err := Compact(src)
		if err != nil {
			t.Fatalf("Compact(%s): %v", filepath.Base(f), err)
		}
		dst := filepath.Join(dir, filepath.Base(f))
		if err := os.WriteFile(dst, out, 0o644); err != nil {
			t.Fatal(err)
		}
		if msg, err := exec.Command("node", "--check", dst).CombinedOutput(); err != nil {
			t.Fatalf("compacted %s is not valid JS: %v\n%s", filepath.Base(f), err, msg)
		}
		checked++
	}
	if checked == 0 {
		t.Fatal("no runtime assets found to check")
	}
}

func compact(t *testing.T, src string) string {
	t.Helper()
	out, err := Compact([]byte(src))
	if err != nil {
		t.Fatalf("Compact(%q) failed: %v", src, err)
	}
	return string(out)
}

func TestCompactStripsCommentsAndIndentation(t *testing.T) {
	src := "  // header\n  /* block\n   * comment */\n  var a = 1;\r\n\n    /* x */ var b = 2;\n"
	if got, want := compact(t, src), "var a = 1;\nvar b = 2;"; got != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}

func TestCompactKeepsTemplateLiteralText(t *testing.T) {
	src := "const s = `\n    // not a comment\n  indented`;\n"
	if got, want := compact(t, src), "const s = `\n    // not a comment\n  indented`;"; got != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}

func TestCompactKeepsStringLineContinuationVerbatim(t *testing.T) {
	src := "var s = 'abc\\\n    def';\n  var t = 1;\n"
	if got, want := compact(t, src), "var s = 'abc\\\n    def';\nvar t = 1;"; got != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}

func TestCompactRegexAfterKeywords(t *testing.T) {
	// Without treating `instanceof`/`default` as regex-allowing, the `/` would be read as division
	// and the quote inside the regex would open a bogus string.
	src := "x = a instanceof /'/.constructor;\n  // gone\nexport default /\"/;\n  // gone too\n"
	if got, want := compact(t, src), "x = a instanceof /'/.constructor;\nexport default /\"/;"; got != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}

func TestCompactBlockCommentEndingMidLine(t *testing.T) {
	src := "a(); /* start\n   still comment */ b();\n  c();\n"
	if got, want := compact(t, src), "a(); /* start\nstill comment */ b();\nc();"; got != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}

func TestCompactRejectsUnbalancedTemplate(t *testing.T) {
	if _, err := Compact([]byte("var s = `open\n")); err == nil {
		t.Fatal("expected an error for an unterminated template literal")
	}
}
