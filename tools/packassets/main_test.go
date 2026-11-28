package main

import (
	"strings"
	"testing"
)

func TestSafeCompactJSPreservesTemplateLiteralsAndStripsComments(t *testing.T) {
	src := strings.Join([]string{
		"  // top-level comment",
		"  /* single-line block comment */",
		"  const url = 'https://example.com'; // inline comment with `backtick`",
		"  const tpl = `",
		"    /* CSS block comment",
		"       spanning two lines */",
		"    // keep slash line inside template literal",
		"    .box { color: ${ok ? `red` : 'blue'}; }",
		"  `;",
		"  // trailing comment after template",
		"  const re = /https:\\/\\/foo/;",
	}, "\r\n")

	got := string(safeCompactJS([]byte(src)))
	if strings.Contains(got, "top-level comment") {
		t.Fatalf("expected top-level // comment to be stripped, got:\n%s", got)
	}
	if strings.Contains(got, "single-line block comment") || strings.Contains(got, "CSS block comment") {
		t.Fatalf("expected block comments to be stripped, got:\n%s", got)
	}
	if !strings.Contains(got, "// keep slash line inside template literal") {
		t.Fatalf("expected // line inside template literal to be preserved, got:\n%s", got)
	}
	if strings.Contains(got, "trailing comment after template") {
		t.Fatalf("expected // comment after template literal to be stripped, got:\n%s", got)
	}
	if !strings.Contains(got, "const re = /https:\\/\\/foo/;") {
		t.Fatalf("expected regex literal to be preserved, got:\n%s", got)
	}
}
