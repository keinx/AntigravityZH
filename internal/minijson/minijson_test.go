package minijson

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestParseAndMarshalRoundTrip(t *testing.T) {
	input := `{
		"str": "hello \"world\" \\ / \b \f \n \r \t \u4e2d\u6587 \uD83D\uDE80",
		"int": 1234567890123456789,
		"neg": -42.5e+2,
		"yes": true,
		"no": false,
		"empty": null,
		"arr": [1, "two", {"nested": []}, true],
		"dup": "first",
		"dup": "second"
	}`

	obj, err := ParseObject([]byte(input))
	if err != nil {
		t.Fatalf("ParseObject failed: %v", err)
	}
	s, ok := obj.GetString("str")
	if !ok || s != "hello \"world\" \\ / \b \f \n \r \t 中文 🚀" {
		t.Fatalf("unexpected decoded string: %q (ok=%v)", s, ok)
	}
	n, ok := obj.GetInt64("int")
	if !ok || n != 1234567890123456789 {
		t.Fatalf("unexpected int64: %d (ok=%v)", n, ok)
	}
	dup, _ := obj.GetString("dup")
	if dup != "second" {
		t.Fatalf("expected last duplicate key to win, got %q", dup)
	}

	out, err := Marshal(obj)
	if err != nil {
		t.Fatalf("Marshal failed: %v", err)
	}
	var stdCheck map[string]any
	if err := json.Unmarshal(out, &stdCheck); err != nil {
		t.Fatalf("stdlib json rejected minijson output: %v\n%s", err, string(out))
	}
	if stdCheck["dup"] != "second" || stdCheck["str"] != s {
		t.Fatalf("round-trip mismatch: %#v", stdCheck)
	}
}

func TestParseRejectsMalformed(t *testing.T) {
	cases := []string{
		``,
		`{`,
		`{"a": 1,}`,
		`[1, 2,]`,
		`{"a": 01}`,
		`{"a": 1.}`,
		`{"a": 1e}`,
		`"unterminated`,
		"\"bad\ncontrol\"",
		`{"a": true} trailing`,
		`tru`,
	}
	for _, tc := range cases {
		if _, err := Parse([]byte(tc)); err == nil {
			t.Errorf("expected error for malformed json %q, got nil", tc)
		}
	}
}

func TestRealDictionaryRoundTripMatchesStdlib(t *testing.T) {
	raw, err := os.ReadFile(filepath.Join("..", "..", "assets", "dict_zh_cn.json"))
	if err != nil {
		t.Fatalf("read dict_zh_cn.json: %v", err)
	}
	parsed, err := Parse(raw)
	if err != nil {
		t.Fatalf("minijson.Parse(dict_zh_cn.json) failed: %v", err)
	}
	compact, err := Marshal(parsed)
	if err != nil {
		t.Fatalf("minijson.Marshal(dict_zh_cn.json) failed: %v", err)
	}
	indented, err := Indent(compact, "  ")
	if err != nil {
		t.Fatalf("minijson.Indent failed: %v", err)
	}

	var stdA, stdB any
	if err := json.Unmarshal(raw, &stdA); err != nil {
		t.Fatalf("stdlib unmarshal raw: %v", err)
	}
	if err := json.Unmarshal(indented, &stdB); err != nil {
		t.Fatalf("stdlib unmarshal indented: %v", err)
	}
	canonA, _ := json.Marshal(stdA)
	canonB, _ := json.Marshal(stdB)
	if !bytes.Equal(canonA, canonB) {
		t.Fatalf("minijson round-trip diverged from stdlib on real dictionary")
	}
}

func TestObjectPreservesKeyOrderAndSet(t *testing.T) {
	obj, err := ParseObject([]byte(`{"z":1,"a":{"k":"v"},"m":[1,2]}`))
	if err != nil {
		t.Fatalf("ParseObject: %v", err)
	}
	obj.Set("a", &Object{Fields: []Field{{Key: "k", Value: "v2"}}})
	obj.SetDefault("version", 1)
	obj.Set("antigravity_exe", `C:\App\Antigravity.exe`)

	out, err := Marshal(obj)
	if err != nil {
		t.Fatalf("Marshal: %v", err)
	}
	want := `{"z":1,"a":{"k":"v2"},"m":[1,2],"version":1,"antigravity_exe":"C:\\App\\Antigravity.exe"}`
	if string(out) != want {
		t.Fatalf("got  %s\nwant %s", string(out), want)
	}
}
