package jscompact

import (
	"fmt"
	"strings"
)

// Compact strips CRLF, leading/trailing line indentation, blank lines,
// standalone /* ... */ block comments (single or multi-line), and pure // comment
// lines outside template literals without altering strings, regexes, identifiers,
// or template-literal content.
func Compact(src []byte) ([]byte, error) {
	normalized := strings.ReplaceAll(string(src), "\r\n", "\n")
	lines := strings.Split(normalized, "\n")
	var out strings.Builder
	out.Grow(len(src))
	first := true
	inBlockComment := false
	strippingBlockComment := false
	regexAllowed := true
	// Stack of template literal nesting: -1 means inside template literal text;
	// >= 0 means inside a ${...} expression at that brace depth.
	var tplStack []int

	inTemplateText := func() bool {
		return len(tplStack) > 0 && tplStack[len(tplStack)-1] == -1
	}

	isIdentStart := func(c byte) bool {
		return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '_' || c == '$'
	}
	isIdentPart := func(c byte) bool {
		return isIdentStart(c) || (c >= '0' && c <= '9')
	}
	isRegexKeyword := func(word string) bool {
		switch word {
		case "return", "case", "throw", "in", "of", "typeof", "void",
			"delete", "new", "else", "do", "yield", "await", "instanceof", "default":
			return true
		default:
			return false
		}
	}

	// Quote state survives line breaks so a backslash line continuation inside '...' or "..."
	// keeps the next line verbatim (trimming it would change the string's value).
	inSingle := false
	inDouble := false
	// verbatimNext is set when a line ends in a state we cannot be sure about (open string or
	// regex); the following line is then emitted untouched instead of trimmed/comment-stripped.
	verbatimNext := false

	advanceState := func(s string) {
		inRegex := false
		inRegexClass := false
		defer func() {
			if inSingle || inDouble {
				verbatimNext = true
				if !strings.HasSuffix(s, "\\") {
					// Not a continuation: unterminated literal (or a misparse). Don't let it leak further.
					inSingle, inDouble = false, false
				}
			}
			if inRegex {
				// Regex literals cannot span lines, so this was a division we misread as a regex.
				verbatimNext = true
				regexAllowed = false
			}
		}()
		for i := 0; i < len(s); i++ {
			c := s[i]
			if inBlockComment {
				if c == '*' && i+1 < len(s) && s[i+1] == '/' {
					inBlockComment = false
					i++
				}
				continue
			}
			if inTemplateText() {
				if c == '\\' {
					i++
					continue
				}
				if c == '`' {
					tplStack = tplStack[:len(tplStack)-1]
					regexAllowed = false
					continue
				}
				if c == '$' && i+1 < len(s) && s[i+1] == '{' {
					tplStack[len(tplStack)-1] = 0
					regexAllowed = true
					i++
					continue
				}
				continue
			}
			if inSingle {
				if c == '\\' {
					i++
				} else if c == '\'' {
					inSingle = false
					regexAllowed = false
				}
				continue
			}
			if inDouble {
				if c == '\\' {
					i++
				} else if c == '"' {
					inDouble = false
					regexAllowed = false
				}
				continue
			}
			if inRegex {
				if c == '\\' {
					i++
				} else if inRegexClass {
					if c == ']' {
						inRegexClass = false
					}
				} else if c == '[' {
					inRegexClass = true
				} else if c == '/' {
					inRegex = false
					regexAllowed = false
				}
				continue
			}
			// Outside comments, quotes, regexes, and template text:
			if c == ' ' || c == '\t' || c == '\r' || c == '\n' {
				continue
			}
			if c == '/' && i+1 < len(s) {
				if s[i+1] == '/' {
					// Rest of line is a JS line comment.
					return
				}
				if s[i+1] == '*' {
					inBlockComment = true
					i++
					continue
				}
			}
			if c == '/' {
				if regexAllowed {
					inRegex = true
					inRegexClass = false
				} else {
					regexAllowed = true
				}
				continue
			}
			if isIdentStart(c) {
				start := i
				for i+1 < len(s) && isIdentPart(s[i+1]) {
					i++
				}
				regexAllowed = isRegexKeyword(s[start : i+1])
				continue
			}
			if c >= '0' && c <= '9' {
				regexAllowed = false
				continue
			}
			if (c == '+' || c == '-') && i+1 < len(s) && s[i+1] == c {
				// Postfix ++ / -- followed by '/' is division (e.g. a++ / b).
				regexAllowed = false
				i++
				continue
			}
			switch c {
			case '\'':
				inSingle = true
			case '"':
				inDouble = true
			case '`':
				tplStack = append(tplStack, -1)
			case '{':
				if len(tplStack) > 0 && tplStack[len(tplStack)-1] >= 0 {
					tplStack[len(tplStack)-1]++
				}
				regexAllowed = true
			case '}':
				if len(tplStack) > 0 && tplStack[len(tplStack)-1] >= 0 {
					if tplStack[len(tplStack)-1] == 0 {
						tplStack[len(tplStack)-1] = -1
					} else {
						tplStack[len(tplStack)-1]--
						regexAllowed = true
					}
				} else {
					regexAllowed = true
				}
			case '(', '[', ',', ';', ':', '=', '!', '&', '|', '?', '+', '-', '*', '%', '^', '~', '<', '>':
				regexAllowed = true
			case ')', ']', '.':
				regexAllowed = false
			}
		}
	}

	for _, line := range lines {
		if verbatimNext || inSingle || inDouble {
			verbatimNext = false
			if !first {
				out.WriteByte('\n')
			}
			out.WriteString(line)
			first = false
			advanceState(line)
			continue
		}
		if inTemplateText() {
			if !first {
				out.WriteByte('\n')
			}
			out.WriteString(line)
			first = false
			advanceState(line)
			continue
		}
		trimmed := strings.TrimSpace(line)
		if strippingBlockComment {
			endIdx := strings.Index(trimmed, "*/")
			if endIdx < 0 {
				continue
			}
			strippingBlockComment = false
			trimmed = strings.TrimSpace(trimmed[endIdx+2:])
			if trimmed == "" {
				continue
			}
		}
		if inBlockComment {
			if trimmed == "" {
				continue
			}
			if !first {
				out.WriteByte('\n')
			}
			out.WriteString(trimmed)
			first = false
			advanceState(trimmed)
			continue
		}
		if trimmed == "" {
			continue
		}
		if strings.HasPrefix(trimmed, "//") {
			continue
		}
		for strings.HasPrefix(trimmed, "/*") {
			endIdx := strings.Index(trimmed[2:], "*/")
			if endIdx < 0 {
				strippingBlockComment = true
				trimmed = ""
				break
			}
			trimmed = strings.TrimSpace(trimmed[2+endIdx+2:])
		}
		if trimmed == "" || strings.HasPrefix(trimmed, "//") {
			continue
		}
		if !first {
			out.WriteByte('\n')
		}
		out.WriteString(trimmed)
		first = false
		advanceState(trimmed)
	}
	if len(tplStack) != 0 || inBlockComment || strippingBlockComment || inSingle || inDouble {
		return nil, fmt.Errorf("unbalanced JS state after compaction (tplDepth=%d, inBlockComment=%v, strippingBlockComment=%v, inString=%v)",
			len(tplStack), inBlockComment, strippingBlockComment, inSingle || inDouble)
	}
	return []byte(out.String()), nil
}
