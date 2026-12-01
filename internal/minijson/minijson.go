package minijson

import (
	"bytes"
	"errors"
	"fmt"
	"math"
	"slices"
	"strconv"
	"unicode/utf16"
	"unicode/utf8"
)

// Field represents one key-value pair in an ordered JSON object.
type Field struct {
	Key   string
	Value any
}

// Object represents a JSON object while preserving original key order.
type Object struct {
	Fields []Field
}

// Number preserves an exact JSON numeric lexeme without float64 precision loss.
type Number string

func (o *Object) Get(key string) (any, bool) {
	if o == nil {
		return nil, false
	}
	for i := range o.Fields {
		if o.Fields[i].Key == key {
			return o.Fields[i].Value, true
		}
	}
	return nil, false
}

func (o *Object) Has(key string) bool {
	_, ok := o.Get(key)
	return ok
}

func (o *Object) GetString(key string) (string, bool) {
	v, ok := o.Get(key)
	if !ok {
		return "", false
	}
	s, ok := v.(string)
	return s, ok
}

func (o *Object) GetBool(key string) (bool, bool) {
	v, ok := o.Get(key)
	if !ok {
		return false, false
	}
	b, ok := v.(bool)
	return b, ok
}

func (o *Object) GetInt64(key string) (int64, bool) {
	v, ok := o.Get(key)
	if !ok {
		return 0, false
	}
	switch n := v.(type) {
	case Number:
		i, err := strconv.ParseInt(string(n), 10, 64)
		if err != nil {
			return 0, false
		}
		return i, true
	case int:
		return int64(n), true
	case int64:
		return n, true
	default:
		return 0, false
	}
}

func (o *Object) GetObject(key string) (*Object, bool) {
	v, ok := o.Get(key)
	if !ok {
		return nil, false
	}
	sub, ok := v.(*Object)
	return sub, ok
}

func (o *Object) GetArray(key string) ([]any, bool) {
	v, ok := o.Get(key)
	if !ok {
		return nil, false
	}
	arr, ok := v.([]any)
	return arr, ok
}

func (o *Object) Set(key string, val any) {
	for i := range o.Fields {
		if o.Fields[i].Key == key {
			o.Fields[i].Value = val
			return
		}
	}
	o.Fields = append(o.Fields, Field{Key: key, Value: val})
}

func (o *Object) SetDefault(key string, val any) {
	if !o.Has(key) {
		o.Fields = append(o.Fields, Field{Key: key, Value: val})
	}
}

const maxParseDepth = 512

type parser struct {
	src []byte
	pos int
}

// Parse parses a strict RFC 8259 JSON document into nil, bool, Number, string, []any, or *Object.
func Parse(data []byte) (any, error) {
	p := parser{src: data}
	p.skipWS()
	val, err := p.parseValue(0)
	if err != nil {
		return nil, err
	}
	p.skipWS()
	if p.pos != len(p.src) {
		return nil, fmt.Errorf("unexpected trailing token at offset %d", p.pos)
	}
	return val, nil
}

// ParseObject parses a JSON document and requires the root value to be a JSON object.
func ParseObject(data []byte) (*Object, error) {
	v, err := Parse(data)
	if err != nil {
		return nil, err
	}
	obj, ok := v.(*Object)
	if !ok {
		return nil, errors.New("json root is not an object")
	}
	return obj, nil
}

func (p *parser) skipWS() {
	for p.pos < len(p.src) {
		switch p.src[p.pos] {
		case ' ', '\t', '\r', '\n':
			p.pos++
		default:
			return
		}
	}
}

func (p *parser) parseValue(depth int) (any, error) {
	if depth > maxParseDepth {
		return nil, errors.New("json nesting depth exceeded")
	}
	p.skipWS()
	if p.pos >= len(p.src) {
		return nil, errors.New("unexpected end of json input")
	}
	switch p.src[p.pos] {
	case '{':
		return p.parseObject(depth + 1)
	case '[':
		return p.parseArray(depth + 1)
	case '"':
		return p.parseString()
	case 't':
		if p.pos+4 <= len(p.src) && string(p.src[p.pos:p.pos+4]) == "true" {
			p.pos += 4
			return true, nil
		}
		return nil, fmt.Errorf("invalid literal at offset %d", p.pos)
	case 'f':
		if p.pos+5 <= len(p.src) && string(p.src[p.pos:p.pos+5]) == "false" {
			p.pos += 5
			return false, nil
		}
		return nil, fmt.Errorf("invalid literal at offset %d", p.pos)
	case 'n':
		if p.pos+4 <= len(p.src) && string(p.src[p.pos:p.pos+4]) == "null" {
			p.pos += 4
			return nil, nil
		}
		return nil, fmt.Errorf("invalid literal at offset %d", p.pos)
	default:
		if p.src[p.pos] == '-' || (p.src[p.pos] >= '0' && p.src[p.pos] <= '9') {
			return p.parseNumber()
		}
		return nil, fmt.Errorf("unexpected byte %q at offset %d", p.src[p.pos], p.pos)
	}
}

func (p *parser) parseObject(depth int) (*Object, error) {
	p.pos++ // skip '{'
	obj := &Object{}
	p.skipWS()
	if p.pos < len(p.src) && p.src[p.pos] == '}' {
		p.pos++
		return obj, nil
	}
	var keyIdx map[string]int
	for {
		p.skipWS()
		if p.pos >= len(p.src) || p.src[p.pos] != '"' {
			return nil, fmt.Errorf("expected object key string at offset %d", p.pos)
		}
		key, err := p.parseString()
		if err != nil {
			return nil, err
		}
		p.skipWS()
		if p.pos >= len(p.src) || p.src[p.pos] != ':' {
			return nil, fmt.Errorf("expected ':' after key at offset %d", p.pos)
		}
		p.pos++
		val, err := p.parseValue(depth)
		if err != nil {
			return nil, err
		}
		if len(obj.Fields) >= 8 && keyIdx == nil {
			keyIdx = make(map[string]int, len(obj.Fields)*2)
			for i := range obj.Fields {
				keyIdx[obj.Fields[i].Key] = i
			}
		}
		if keyIdx != nil {
			if idx, dup := keyIdx[key]; dup {
				obj.Fields[idx].Value = val
			} else {
				keyIdx[key] = len(obj.Fields)
				obj.Fields = append(obj.Fields, Field{Key: key, Value: val})
			}
		} else {
			obj.Set(key, val)
		}
		p.skipWS()
		if p.pos >= len(p.src) {
			return nil, errors.New("unterminated json object")
		}
		if p.src[p.pos] == '}' {
			p.pos++
			return obj, nil
		}
		if p.src[p.pos] != ',' {
			return nil, fmt.Errorf("expected ',' or '}' at offset %d", p.pos)
		}
		p.pos++
	}
}

func (p *parser) parseArray(depth int) ([]any, error) {
	p.pos++ // skip '['
	var arr []any
	p.skipWS()
	if p.pos < len(p.src) && p.src[p.pos] == ']' {
		p.pos++
		return []any{}, nil
	}
	for {
		val, err := p.parseValue(depth)
		if err != nil {
			return nil, err
		}
		arr = append(arr, val)
		p.skipWS()
		if p.pos >= len(p.src) {
			return nil, errors.New("unterminated json array")
		}
		if p.src[p.pos] == ']' {
			p.pos++
			return arr, nil
		}
		if p.src[p.pos] != ',' {
			return nil, fmt.Errorf("expected ',' or ']' at offset %d", p.pos)
		}
		p.pos++
	}
}

func (p *parser) parseString() (string, error) {
	p.pos++ // skip '"'
	start := p.pos
	// Fast path: unescaped ASCII/UTF-8 string.
	for p.pos < len(p.src) {
		c := p.src[p.pos]
		if c == '"' {
			s := string(p.src[start:p.pos])
			p.pos++
			return s, nil
		}
		if c == '\\' {
			break
		}
		if c < 0x20 {
			return "", fmt.Errorf("unescaped control character in string at offset %d", p.pos)
		}
		p.pos++
	}
	if p.pos >= len(p.src) {
		return "", errors.New("unterminated json string")
	}

	var buf bytes.Buffer
	buf.Write(p.src[start:p.pos])
	for p.pos < len(p.src) {
		c := p.src[p.pos]
		if c == '"' {
			p.pos++
			return buf.String(), nil
		}
		if c < 0x20 {
			return "", fmt.Errorf("unescaped control character in string at offset %d", p.pos)
		}
		if c != '\\' {
			buf.WriteByte(c)
			p.pos++
			continue
		}
		p.pos++ // skip '\'
		if p.pos >= len(p.src) {
			return "", errors.New("unterminated escape sequence")
		}
		esc := p.src[p.pos]
		p.pos++
		switch esc {
		case '"', '\\', '/':
			buf.WriteByte(esc)
		case 'b':
			buf.WriteByte('\b')
		case 'f':
			buf.WriteByte('\f')
		case 'n':
			buf.WriteByte('\n')
		case 'r':
			buf.WriteByte('\r')
		case 't':
			buf.WriteByte('\t')
		case 'u':
			r1, err := p.parseHex4()
			if err != nil {
				return "", err
			}
			if utf16.IsSurrogate(r1) {
				if p.pos+6 <= len(p.src) && p.src[p.pos] == '\\' && p.src[p.pos+1] == 'u' {
					saved := p.pos
					p.pos += 2
					r2, err2 := p.parseHex4()
					if err2 == nil {
						dec := utf16.DecodeRune(r1, r2)
						if dec != utf8.RuneError {
							buf.WriteRune(dec)
							continue
						}
					}
					p.pos = saved
				}
				buf.WriteRune(utf8.RuneError)
			} else {
				buf.WriteRune(r1)
			}
		default:
			return "", fmt.Errorf("invalid escape \\%c at offset %d", esc, p.pos-1)
		}
	}
	return "", errors.New("unterminated json string")
}

func (p *parser) parseHex4() (rune, error) {
	if p.pos+4 > len(p.src) {
		return 0, errors.New("truncated \\uXXXX escape")
	}
	var r rune
	for i := 0; i < 4; i++ {
		c := p.src[p.pos+i]
		r <<= 4
		switch {
		case c >= '0' && c <= '9':
			r |= rune(c - '0')
		case c >= 'a' && c <= 'f':
			r |= rune(c-'a') + 10
		case c >= 'A' && c <= 'F':
			r |= rune(c-'A') + 10
		default:
			return 0, fmt.Errorf("invalid hex digit %q in \\u escape", c)
		}
	}
	p.pos += 4
	return r, nil
}

func (p *parser) parseNumber() (Number, error) {
	start := p.pos
	if p.pos < len(p.src) && p.src[p.pos] == '-' {
		p.pos++
	}
	if p.pos >= len(p.src) {
		return "", errors.New("invalid number")
	}
	if p.src[p.pos] == '0' {
		p.pos++
	} else if p.src[p.pos] >= '1' && p.src[p.pos] <= '9' {
		for p.pos < len(p.src) && p.src[p.pos] >= '0' && p.src[p.pos] <= '9' {
			p.pos++
		}
	} else {
		return "", fmt.Errorf("invalid number at offset %d", start)
	}
	if p.pos < len(p.src) && p.src[p.pos] == '.' {
		p.pos++
		fracStart := p.pos
		for p.pos < len(p.src) && p.src[p.pos] >= '0' && p.src[p.pos] <= '9' {
			p.pos++
		}
		if p.pos == fracStart {
			return "", fmt.Errorf("invalid number fraction at offset %d", start)
		}
	}
	if p.pos < len(p.src) && (p.src[p.pos] == 'e' || p.src[p.pos] == 'E') {
		p.pos++
		if p.pos < len(p.src) && (p.src[p.pos] == '+' || p.src[p.pos] == '-') {
			p.pos++
		}
		expStart := p.pos
		for p.pos < len(p.src) && p.src[p.pos] >= '0' && p.src[p.pos] <= '9' {
			p.pos++
		}
		if p.pos == expStart {
			return "", fmt.Errorf("invalid number exponent at offset %d", start)
		}
	}
	return Number(p.src[start:p.pos]), nil
}

// QuoteString returns s encoded as a valid RFC 8259 JSON string literal.
func QuoteString(s string) string {
	var b bytes.Buffer
	b.Grow(len(s) + 2)
	writeQuotedString(&b, s)
	return b.String()
}

func writeQuotedString(b *bytes.Buffer, s string) {
	const hex = "0123456789abcdef"
	b.WriteByte('"')
	start := 0
	for i := 0; i < len(s); {
		c := s[i]
		if c < utf8.RuneSelf {
			if c >= 0x20 && c != '"' && c != '\\' {
				i++
				continue
			}
			if start < i {
				b.WriteString(s[start:i])
			}
			switch c {
			case '"':
				b.WriteString(`\"`)
			case '\\':
				b.WriteString(`\\`)
			case '\b':
				b.WriteString(`\b`)
			case '\f':
				b.WriteString(`\f`)
			case '\n':
				b.WriteString(`\n`)
			case '\r':
				b.WriteString(`\r`)
			case '\t':
				b.WriteString(`\t`)
			default:
				b.WriteString(`\u00`)
				b.WriteByte(hex[c>>4])
				b.WriteByte(hex[c&0x0F])
			}
			i++
			start = i
			continue
		}
		r, size := utf8.DecodeRuneInString(s[i:])
		if r == utf8.RuneError && size == 1 {
			if start < i {
				b.WriteString(s[start:i])
			}
			b.WriteString(`\ufffd`)
			i += size
			start = i
			continue
		}
		if r == '\u2028' || r == '\u2029' {
			if start < i {
				b.WriteString(s[start:i])
			}
			if r == '\u2028' {
				b.WriteString(`\u2028`)
			} else {
				b.WriteString(`\u2029`)
			}
			i += size
			start = i
			continue
		}
		i += size
	}
	if start < len(s) {
		b.WriteString(s[start:])
	}
	b.WriteByte('"')
}

// Marshal serializes a JSON value compactly without reflection.
func Marshal(v any) ([]byte, error) {
	return MarshalHint(v, 0)
}

// MarshalHint serializes a JSON value compactly with an initial buffer capacity hint.
func MarshalHint(v any, capHint int) ([]byte, error) {
	var b bytes.Buffer
	if capHint > 0 {
		b.Grow(capHint)
	}
	if err := writeValue(&b, v, "", 0); err != nil {
		return nil, err
	}
	return b.Bytes(), nil
}

// MarshalIndent serializes a JSON value with the given per-level indentation string.
func MarshalIndent(v any, indent string) ([]byte, error) {
	var b bytes.Buffer
	if err := writeValue(&b, v, indent, 0); err != nil {
		return nil, err
	}
	return b.Bytes(), nil
}

// Indent parses a JSON byte slice and formats it with the given indentation string.
func Indent(src []byte, indent string) ([]byte, error) {
	v, err := Parse(src)
	if err != nil {
		return nil, err
	}
	var b bytes.Buffer
	b.Grow(len(src) + len(src)/4)
	if err := writeValue(&b, v, indent, 0); err != nil {
		return nil, err
	}
	return b.Bytes(), nil
}

func writeIndent(b *bytes.Buffer, indent string, depth int) {
	b.WriteByte('\n')
	for i := 0; i < depth; i++ {
		b.WriteString(indent)
	}
}

func writeValue(b *bytes.Buffer, v any, indent string, depth int) error {
	switch x := v.(type) {
	case nil:
		b.WriteString("null")
	case bool:
		if x {
			b.WriteString("true")
		} else {
			b.WriteString("false")
		}
	case string:
		writeQuotedString(b, x)
	case Number:
		if x == "" {
			b.WriteByte('0')
		} else {
			b.WriteString(string(x))
		}
	case int:
		b.WriteString(strconv.Itoa(x))
	case int64:
		b.WriteString(strconv.FormatInt(x, 10))
	case uint64:
		b.WriteString(strconv.FormatUint(x, 10))
	case float64:
		if math.IsNaN(x) || math.IsInf(x, 0) {
			return errors.New("cannot marshal NaN or Inf")
		}
		b.WriteString(strconv.FormatFloat(x, 'g', -1, 64))
	case []string:
		if len(x) == 0 {
			b.WriteString("[]")
			return nil
		}
		b.WriteByte('[')
		for i, s := range x {
			if i > 0 {
				b.WriteByte(',')
			}
			if indent != "" {
				writeIndent(b, indent, depth+1)
			}
			writeQuotedString(b, s)
		}
		if indent != "" {
			writeIndent(b, indent, depth)
		}
		b.WriteByte(']')
	case []any:
		if len(x) == 0 {
			b.WriteString("[]")
			return nil
		}
		b.WriteByte('[')
		for i, elem := range x {
			if i > 0 {
				b.WriteByte(',')
			}
			if indent != "" {
				writeIndent(b, indent, depth+1)
			}
			if err := writeValue(b, elem, indent, depth+1); err != nil {
				return err
			}
		}
		if indent != "" {
			writeIndent(b, indent, depth)
		}
		b.WriteByte(']')
	case *Object:
		if x == nil {
			b.WriteString("null")
			return nil
		}
		return writeObject(b, x.Fields, indent, depth)
	case Object:
		return writeObject(b, x.Fields, indent, depth)
	case map[string]string:
		if len(x) == 0 {
			b.WriteString("{}")
			return nil
		}
		keys := make([]string, 0, len(x))
		for k := range x {
			keys = append(keys, k)
		}
		slices.Sort(keys)
		b.WriteByte('{')
		for i, k := range keys {
			if i > 0 {
				b.WriteByte(',')
			}
			if indent != "" {
				writeIndent(b, indent, depth+1)
			}
			writeQuotedString(b, k)
			if indent != "" {
				b.WriteString(": ")
			} else {
				b.WriteByte(':')
			}
			writeQuotedString(b, x[k])
		}
		if indent != "" {
			writeIndent(b, indent, depth)
		}
		b.WriteByte('}')
		return nil
	default:
		return fmt.Errorf("unsupported json value type %T", v)
	}
	return nil
}

func writeObject(b *bytes.Buffer, fields []Field, indent string, depth int) error {
	if len(fields) == 0 {
		b.WriteString("{}")
		return nil
	}
	b.WriteByte('{')
	for i, f := range fields {
		if i > 0 {
			b.WriteByte(',')
		}
		if indent != "" {
			writeIndent(b, indent, depth+1)
		}
		writeQuotedString(b, f.Key)
		if indent != "" {
			b.WriteString(": ")
		} else {
			b.WriteByte(':')
		}
		if err := writeValue(b, f.Value, indent, depth+1); err != nil {
			return err
		}
	}
	if indent != "" {
		writeIndent(b, indent, depth)
	}
	b.WriteByte('}')
	return nil
}
