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

func TestCompactPreservesTemplateTrailingWhitespace(t *testing.T) {
	cases := []struct {
		name string
		src  string
		want string
	}{
		{
			name: "template start line trailing spaces",
			src:  "  const s = `a  \nb`;\n",
			want: "const s = `a  \nb`;",
		},
		{
			name: "template inline expr trailing spaces",
			src:  "  const s = `${x}  \nb`;\n",
			want: "const s = `${x}  \nb`;",
		},
		{
			name: "template closing brace resuming template text",
			src:  "  const s = `${\n    x  \n  }  \nnext`;\n",
			want: "const s = `${\nx\n}  \nnext`;",
		},
		{
			name: "trailing spaces outside template still trimmed",
			src:  "  var a = 1;   \n   \n  var b = 2;\t \n",
			want: "var a = 1;\nvar b = 2;",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := compact(t, tc.src); got != tc.want {
				t.Fatalf("got %q, want %q", got, tc.want)
			}
		})
	}
}

func TestCompactRegexAfterStatementParen(t *testing.T) {
	src := strings.Join([]string{
		"if (ok) /'/.test(s);",
		"  // stripped after if",
		"while (a && b) /foo'bar/.test(c);",
		"  // stripped after while",
		"for (let i = 0; i < 1; i++) /\"/.test(s);",
		"  // stripped after for",
		"with (obj) /'/.test(s);",
		"  // stripped after with",
		"if ((a + b) / 2 > 0) /'/.test(s);",
		"  // stripped after nested",
		"var d = (a + b) / 2;",
		"  // stripped after division",
		"var p = obj.if(x) / 2;",
		"  // stripped after prop call",
		"",
	}, "\n")
	want := strings.Join([]string{
		"if (ok) /'/.test(s);",
		"while (a && b) /foo'bar/.test(c);",
		"for (let i = 0; i < 1; i++) /\"/.test(s);",
		"with (obj) /'/.test(s);",
		"if ((a + b) / 2 > 0) /'/.test(s);",
		"var d = (a + b) / 2;",
		"var p = obj.if(x) / 2;",
	}, "\n")
	if got := compact(t, src); got != want {
		t.Fatalf("got:\n%s\nwant:\n%s", got, want)
	}
}

func TestCompactTrailingBackslashesOddVsEven(t *testing.T) {
	// Odd trailing backslashes (3 = escaped backslash + line continuation) must continue the string verbatim.
	oddSrc := "var s = 'abc\\\\\\\n    def';\n  // strip me\n  var x = 1;\n"
	oddWant := "var s = 'abc\\\\\\\n    def';\nvar x = 1;"
	if got := compact(t, oddSrc); got != oddWant {
		t.Fatalf("odd backslashes:\ngot:  %q\nwant: %q", got, oddWant)
	}

	// Even trailing backslashes (2 = escaped backslash, NOT a line continuation):
	// string state must reset instead of leaking into subsequent lines and corrupting compaction.
	evenSrc := "var broken = 'abc\\\\\n  var next = 1;\n  // strip me\n  var ok = 2;\n"
	out, err := Compact([]byte(evenSrc))
	if err != nil {
		t.Fatalf("even backslashes returned unexpected error: %v", err)
	}
	got := string(out)
	if strings.Contains(got, "strip me") {
		t.Fatalf("even trailing backslashes leaked string state across lines:\n%s", got)
	}
	if !strings.Contains(got, "var ok = 2;") {
		t.Fatalf("expected trailing statement preserved, got:\n%s", got)
	}
}

func TestCompactPreservesTemplateLiteralsAndStripsComments(t *testing.T) {
	src := strings.Join([]string{
		"  // top-level comment",
		"  /* single-line block comment */",
		"  /* multi-line",
		"     standalone block comment */",
		"  const url = 'https://example.com'; // inline comment with `backtick`",
		"  const tpl = `",
		"    /* CSS block comment",
		"       spanning two lines */",
		"",
		"    // keep slash line inside template literal",
		"    .box { color: ${ok ? `red` : 'blue'}; }",
		"  `;",
		"  // trailing comment after template",
		"  const re = /https:\\/\\/foo/;",
	}, "\r\n")

	out, err := Compact([]byte(src))
	if err != nil {
		t.Fatalf("Compact returned unexpected error: %v", err)
	}
	got := string(out)
	if strings.Contains(got, "top-level comment") {
		t.Fatalf("expected top-level // comment to be stripped, got:\n%s", got)
	}
	if strings.Contains(got, "single-line block comment") || strings.Contains(got, "standalone block comment") {
		t.Fatalf("expected standalone block comments to be stripped, got:\n%s", got)
	}
	if !strings.Contains(got, "    /* CSS block comment\n       spanning two lines */\n\n    // keep slash line inside template literal") {
		t.Fatalf("expected template literal whitespace, blank lines, and /* lines to be preserved verbatim, got:\n%s", got)
	}
	if strings.Contains(got, "trailing comment after template") {
		t.Fatalf("expected // comment after template literal to be stripped, got:\n%s", got)
	}
	if !strings.Contains(got, "const re = /https:\\/\\/foo/;") {
		t.Fatalf("expected regex literal to be preserved, got:\n%s", got)
	}
}

func TestCompactRegexWithQuotesInsideTemplateExpr(t *testing.T) {
	src := strings.Join([]string{
		"const css = `background: url(\"${s.replace(/\"/g, '\\\\\"')}\");`;",
		"// comment after template must still be stripped",
		"const ok = 1;",
	}, "\n")

	out, err := Compact([]byte(src))
	if err != nil {
		t.Fatalf("Compact failed on regex with quote inside ${...}: %v", err)
	}
	got := string(out)
	if strings.Contains(got, "comment after template") {
		t.Fatalf("expected comment after template to be stripped (state not corrupted by regex quote), got:\n%s", got)
	}
	if !strings.Contains(got, "const ok = 1;") {
		t.Fatalf("expected trailing statement to be preserved, got:\n%s", got)
	}
}

func TestCompactInlineBlockCommentsAndCharClassRegex(t *testing.T) {
	src := strings.Join([]string{
		"const a = 1; /* inline 'quote' \"dbl\" `tick` { */ const b = 2;",
		"const c = 3; /* multi-line inline 'quote'",
		"   with `backtick` */ const d = 4;",
		"const rx = /[/'\"`]/g;",
		"const div = a / b / c;",
		"// comment after should be stripped",
		"return /foo\"bar/i;",
	}, "\n")

	out, err := Compact([]byte(src))
	if err != nil {
		t.Fatalf("Compact failed: %v", err)
	}
	got := string(out)
	if strings.Contains(got, "comment after should be stripped") {
		t.Fatalf("expected // comment to be stripped, got:\n%s", got)
	}
	if !strings.Contains(got, "return /foo\"bar/i;") {
		t.Fatalf("expected regex after return keyword to be preserved, got:\n%s", got)
	}
}

func TestCompactPostfixIncrementBeforeDivision(t *testing.T) {
	src := strings.Join([]string{
		"const ratio = a++ / b; const s = `ok`;",
		"// trailing comment must be stripped",
		"const ratio2 = x-- / y;",
	}, "\n")
	out, err := Compact([]byte(src))
	if err != nil {
		t.Fatalf("Compact failed on postfix ++/-- before division: %v", err)
	}
	if strings.Contains(string(out), "trailing comment") {
		t.Fatalf("expected trailing comment to be stripped, got:\n%s", string(out))
	}
}

func TestCompactUnbalancedStateReturnsError(t *testing.T) {
	if _, err := Compact([]byte("const s = `unterminated")); err == nil {
		t.Fatal("expected error for unterminated template literal")
	}
	if _, err := Compact([]byte("/* unterminated comment")); err == nil {
		t.Fatal("expected error for unterminated block comment")
	}
}

func TestCompactStripsTrailingLineComments(t *testing.T) {
	src := strings.Join([]string{
		"const url = 'https://example.com'; // strip trailing comment",
		"const re = /https:\\/\\/foo/g; // strip after regex",
		"const ratio = a / b; // strip after division",
		"const tpl = `keep // inside template ${x /* keep */}`; // strip after template",
		"const keep = 'a // b';",
	}, "\n")
	want := strings.Join([]string{
		"const url = 'https://example.com';",
		"const re = /https:\\/\\/foo/g;",
		"const ratio = a / b;",
		"const tpl = `keep // inside template ${x /* keep */}`;",
		"const keep = 'a // b';",
	}, "\n")
	if got := compact(t, src); got != want {
		t.Fatalf("got:\n%s\nwant:\n%s", got, want)
	}
}
