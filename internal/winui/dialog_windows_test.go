//go:build windows

package winui

import (
	"testing"
	"unsafe"
)

func TestUTF16PtrSafeStripsNUL(t *testing.T) {
	p := utf16PtrSafe("hello\x00world\x00!")
	if p == nil {
		t.Fatal("utf16PtrSafe returned nil for string containing NUL bytes")
	}
	// Read back UTF-16 string up to terminating NUL.
	var got []uint16
	for i := uintptr(0); i < 32; i++ {
		ch := *(*uint16)(unsafe.Add(unsafe.Pointer(p), i*2))
		if ch == 0 {
			break
		}
		got = append(got, ch)
	}
	want := "helloworld!"
	if len(got) != len(want) {
		t.Fatalf("got len %d, want %d", len(got), len(want))
	}
	for i := range want {
		if got[i] != uint16(want[i]) {
			t.Fatalf("char %d = %q, want %q", i, rune(got[i]), rune(want[i]))
		}
	}
}
