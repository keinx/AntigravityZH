package main

import (
	"strings"
	"testing"
)

func TestSafeCompactJSPreservesTemplateLiteralsAndStripsComments(t *testing.T) {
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

	out, err := safeCompactJS([]byte(src))
	if err != nil {
		t.Fatalf("safeCompactJS returned unexpected error: %v", err)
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

func TestSafeCompactJSRegexWithQuotesInsideTemplateExpr(t *testing.T) {
	src := strings.Join([]string{
		"const css = `background: url(\"${s.replace(/\"/g, '\\\\\"')}\");`;",
		"// comment after template must still be stripped",
		"const ok = 1;",
	}, "\n")

	out, err := safeCompactJS([]byte(src))
	if err != nil {
		t.Fatalf("safeCompactJS failed on regex with quote inside ${...}: %v", err)
	}
	got := string(out)
	if strings.Contains(got, "comment after template") {
		t.Fatalf("expected comment after template to be stripped (state not corrupted by regex quote), got:\n%s", got)
	}
	if !strings.Contains(got, "const ok = 1;") {
		t.Fatalf("expected trailing statement to be preserved, got:\n%s", got)
	}
}

func TestSafeCompactJSInlineBlockCommentsAndCharClassRegex(t *testing.T) {
	src := strings.Join([]string{
		"const a = 1; /* inline 'quote' \"dbl\" `tick` { */ const b = 2;",
		"const c = 3; /* multi-line inline 'quote'",
		"   with `backtick` */ const d = 4;",
		"const rx = /[/'\"`]/g;",
		"const div = a / b / c;",
		"// comment after should be stripped",
		"return /foo\"bar/i;",
	}, "\n")

	out, err := safeCompactJS([]byte(src))
	if err != nil {
		t.Fatalf("safeCompactJS failed: %v", err)
	}
	got := string(out)
	if strings.Contains(got, "comment after should be stripped") {
		t.Fatalf("expected // comment to be stripped, got:\n%s", got)
	}
	if !strings.Contains(got, "return /foo\"bar/i;") {
		t.Fatalf("expected regex after return keyword to be preserved, got:\n%s", got)
	}
}

func TestSafeCompactJSPostfixIncrementBeforeDivision(t *testing.T) {
	src := strings.Join([]string{
		"const ratio = a++ / b; const s = `ok`;",
		"// trailing comment must be stripped",
		"const ratio2 = x-- / y;",
	}, "\n")
	out, err := safeCompactJS([]byte(src))
	if err != nil {
		t.Fatalf("safeCompactJS failed on postfix ++/-- before division: %v", err)
	}
	if strings.Contains(string(out), "trailing comment") {
		t.Fatalf("expected trailing comment to be stripped, got:\n%s", string(out))
	}
}

func TestSafeCompactJSUnbalancedStateReturnsError(t *testing.T) {
	if _, err := safeCompactJS([]byte("const s = `unterminated")); err == nil {
		t.Fatal("expected error for unterminated template literal")
	}
	if _, err := safeCompactJS([]byte("/* unterminated comment")); err == nil {
		t.Fatal("expected error for unterminated block comment")
	}
}
