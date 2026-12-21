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
	isStmtParenKeyword := func(word string) bool {
		switch word {
		case "if", "while", "for", "with":
			return true
		default:
			return false
		}
	}

	// Track parenthesized statement headers (if/while/for/with, including `for await (...)`)
	// so the closing ')' allows a following regex literal (e.g. `if (cond) /'/.test(s)`).
	var parenStack []bool
	stmtParenPending := false
	prevWasFor := false
	afterDot := false

	// Quote state survives line breaks so a backslash line continuation inside '...' or "..."
	// keeps the next line verbatim (trimming it would change the string's value).
	inSingle := false
	inDouble := false
	// verbatimNext is set when a line ends in a state we cannot be sure about (open string or
	// regex); the following line is then emitted untouched instead of trimmed/comment-stripped.
	verbatimNext := false

	advanceState := func(s string) int {
		inRegex := false
		inRegexClass := false
		lineCommentStart := -1
		defer func() {
			if inSingle || inDouble {
				verbatimNext = true
				bs := 0
				for j := len(s) - 1; j >= 0 && s[j] == '\\'; j-- {
					bs++
				}
				if bs%2 == 0 {
					// Not a continuation (even number of trailing backslashes): unterminated literal or misparse. Don't let it leak further.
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
					stmtParenPending = false
					prevWasFor = false
					afterDot = false
					continue
				}
				if c == '$' && i+1 < len(s) && s[i+1] == '{' {
					tplStack[len(tplStack)-1] = 0
					regexAllowed = true
					stmtParenPending = false
					prevWasFor = false
					afterDot = false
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
					lineCommentStart = i
					return lineCommentStart
				}
				if s[i+1] == '*' {
					inBlockComment = true
					i++
					continue
				}
			}
			if c == '/' {
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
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
				word := s[start : i+1]
				isProp := afterDot
				afterDot = false
				if isProp {
					regexAllowed = false
					stmtParenPending = false
					prevWasFor = false
				} else {
					regexAllowed = isRegexKeyword(word)
					if isStmtParenKeyword(word) {
						stmtParenPending = true
						prevWasFor = (word == "for")
					} else if word == "await" && prevWasFor {
						stmtParenPending = true
						prevWasFor = false
					} else {
						stmtParenPending = false
						prevWasFor = false
					}
				}
				continue
			}
			if c >= '0' && c <= '9' {
				regexAllowed = false
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
				continue
			}
			if (c == '+' || c == '-') && i+1 < len(s) && s[i+1] == c {
				// Postfix ++ / -- followed by '/' is division (e.g. a++ / b).
				regexAllowed = false
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
				i++
				continue
			}
			switch c {
			case '\'':
				inSingle = true
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
			case '"':
				inDouble = true
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
			case '`':
				tplStack = append(tplStack, -1)
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
			case '{':
				if len(tplStack) > 0 && tplStack[len(tplStack)-1] >= 0 {
					tplStack[len(tplStack)-1]++
				}
				regexAllowed = true
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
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
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
			case '(':
				parenStack = append(parenStack, stmtParenPending)
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
				regexAllowed = true
			case ')':
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
				if len(parenStack) > 0 {
					isStmtParen := parenStack[len(parenStack)-1]
					parenStack = parenStack[:len(parenStack)-1]
					regexAllowed = isStmtParen
				} else {
					regexAllowed = false
				}
			case '.':
				stmtParenPending = false
				prevWasFor = false
				if i+2 < len(s) && s[i+1] == '.' && s[i+2] == '.' {
					afterDot = false
					regexAllowed = true
					i += 2
				} else {
					afterDot = true
					regexAllowed = false
				}
			case '[', ',', ';', ':', '=', '!', '&', '|', '?', '+', '-', '*', '%', '^', '~', '<', '>':
				regexAllowed = true
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
			case ']':
				regexAllowed = false
				stmtParenPending = false
				prevWasFor = false
				afterDot = false
			}
		}
		return lineCommentStart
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
		trimmed := strings.TrimLeft(line, " \t\r")
		if strippingBlockComment {
			endIdx := strings.Index(trimmed, "*/")
			if endIdx < 0 {
				continue
			}
			strippingBlockComment = false
			trimmed = strings.TrimLeft(trimmed[endIdx+2:], " \t\r")
			if trimmed == "" {
				continue
			}
		}
		if inBlockComment {
			if trimmed == "" {
				continue
			}
			if commentIdx := advanceState(trimmed); commentIdx >= 0 {
				trimmed = trimmed[:commentIdx]
			}
			if !inTemplateText() {
				trimmed = strings.TrimRight(trimmed, " \t\r")
			}
			if !first {
				out.WriteByte('\n')
			}
			out.WriteString(trimmed)
			first = false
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
			trimmed = strings.TrimLeft(trimmed[2+endIdx+2:], " \t\r")
		}
		if trimmed == "" || strings.HasPrefix(trimmed, "//") {
			continue
		}
		if commentIdx := advanceState(trimmed); commentIdx >= 0 {
			trimmed = trimmed[:commentIdx]
		}
		if !inTemplateText() {
			trimmed = strings.TrimRight(trimmed, " \t\r")
		}
		if trimmed == "" {
			continue
		}
		if !first {
			out.WriteByte('\n')
		}
		out.WriteString(trimmed)
		first = false
	}
	if len(tplStack) != 0 || inBlockComment || strippingBlockComment || inSingle || inDouble {
		return nil, fmt.Errorf("unbalanced JS state after compaction (tplDepth=%d, inBlockComment=%v, strippingBlockComment=%v, inString=%v)",
			len(tplStack), inBlockComment, strippingBlockComment, inSingle || inDouble)
	}
	return []byte(out.String()), nil
}
