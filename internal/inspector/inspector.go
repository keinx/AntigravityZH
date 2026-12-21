package inspector

import (
	"bufio"
	"context"
	"errors"
	"io"
	"math/bits"
	"os"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	"antigravity-zh/internal/minijson"
)

var (
	errTimeout    = errors.New("i/o timeout")
	errConnClosed = errors.New("connection closed")
)

type wrappedErr struct {
	msg string
	err error
}

func (e *wrappedErr) Error() string { return e.msg + ": " + e.err.Error() }
func (e *wrappedErr) Unwrap() error { return e.err }

func wrapErr(msg string, err error) error {
	return &wrappedErr{msg: msg, err: err}
}

func uint16BE(b []byte) uint16 {
	return uint16(b[0])<<8 | uint16(b[1])
}

func uint32BE(b []byte) uint32 {
	return uint32(b[0])<<24 | uint32(b[1])<<16 | uint32(b[2])<<8 | uint32(b[3])
}

func uint64BE(b []byte) uint64 {
	return uint64(b[0])<<56 | uint64(b[1])<<48 | uint64(b[2])<<40 | uint64(b[3])<<32 |
		uint64(b[4])<<24 | uint64(b[5])<<16 | uint64(b[6])<<8 | uint64(b[7])
}

func putUint32BE(b []byte, v uint32) {
	b[0] = byte(v >> 24)
	b[1] = byte(v >> 16)
	b[2] = byte(v >> 8)
	b[3] = byte(v)
}

func putUint64BE(b []byte, v uint64) {
	b[0] = byte(v >> 56)
	b[1] = byte(v >> 48)
	b[2] = byte(v >> 40)
	b[3] = byte(v >> 32)
	b[4] = byte(v >> 24)
	b[5] = byte(v >> 16)
	b[6] = byte(v >> 8)
	b[7] = byte(v)
}

// base64Encode encodes src using standard RFC 4648 base64 without importing encoding/base64.
func base64Encode(src []byte) string {
	const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
	n := len(src)
	if n == 0 {
		return ""
	}
	dst := make([]byte, ((n+2)/3)*4)
	di := 0
	si := 0
	for si+3 <= n {
		v := uint32(src[si])<<16 | uint32(src[si+1])<<8 | uint32(src[si+2])
		dst[di] = alpha[(v>>18)&0x3F]
		dst[di+1] = alpha[(v>>12)&0x3F]
		dst[di+2] = alpha[(v>>6)&0x3F]
		dst[di+3] = alpha[v&0x3F]
		si += 3
		di += 4
	}
	rem := n - si
	if rem == 1 {
		v := uint32(src[si]) << 16
		dst[di] = alpha[(v>>18)&0x3F]
		dst[di+1] = alpha[(v>>12)&0x3F]
		dst[di+2] = '='
		dst[di+3] = '='
	} else if rem == 2 {
		v := uint32(src[si])<<16 | uint32(src[si+1])<<8
		dst[di] = alpha[(v>>18)&0x3F]
		dst[di+1] = alpha[(v>>12)&0x3F]
		dst[di+2] = alpha[(v>>6)&0x3F]
		dst[di+3] = '='
	}
	return string(dst)
}

var localRngState atomic.Uint64

func nextLocalRand64() uint64 {
	for {
		cur := localRngState.Load()
		s := cur
		if s == 0 {
			s = uint64(time.Now().UnixNano()) ^ (uint64(os.Getpid()) << 32) ^ 0x9E3779B97F4A7C15
			if s == 0 {
				s = 0x2545F4914F6CDD1D
			}
		}
		// xorshift64* for local loopback RFC 6455 WebSocket nonce & masking (non-cryptographic).
		s ^= s >> 12
		s ^= s << 25
		s ^= s >> 27
		if localRngState.CompareAndSwap(cur, s) {
			return s * 0x2545F4914F6CDD1D
		}
	}
}

func fillLocalRandom(dst []byte) {
	for i := 0; i < len(dst); {
		v := nextLocalRand64()
		for j := 0; j < 8 && i < len(dst); j++ {
			dst[i] = byte(v >> (j * 8))
			i++
		}
	}
}

// sha1Sum computes a standard RFC 3174 SHA-1 digest without importing crypto/sha1
// (avoiding Go's FIPS-140 dependency tree and 32 MB DRBG BSS reservation).
func sha1Sum(data []byte) [20]byte {
	var h0 uint32 = 0x67452301
	var h1 uint32 = 0xEFCDAB89
	var h2 uint32 = 0x98BADCFE
	var h3 uint32 = 0x10325476
	var h4 uint32 = 0xC3D2E1F0

	origLen := len(data)
	padLen := (56 - (origLen+1)%64 + 64) % 64
	buf := make([]byte, origLen+1+padLen+8)
	copy(buf, data)
	buf[origLen] = 0x80
	putUint64BE(buf[len(buf)-8:], uint64(origLen)*8)

	var w [80]uint32
	for off := 0; off < len(buf); off += 64 {
		block := buf[off : off+64]
		for i := 0; i < 16; i++ {
			w[i] = uint32BE(block[i*4 : i*4+4])
		}
		for i := 16; i < 80; i++ {
			w[i] = bits.RotateLeft32(w[i-3]^w[i-8]^w[i-14]^w[i-16], 1)
		}
		a, b, c, d, e := h0, h1, h2, h3, h4
		for i := 0; i < 80; i++ {
			var f, k uint32
			switch {
			case i < 20:
				f = (b & c) | (^b & d)
				k = 0x5A827999
			case i < 40:
				f = b ^ c ^ d
				k = 0x6ED9EBA1
			case i < 60:
				f = (b & c) | (b & d) | (c & d)
				k = 0x8F1BBCDC
			default:
				f = b ^ c ^ d
				k = 0xCA62C1D6
			}
			temp := bits.RotateLeft32(a, 5) + f + e + k + w[i]
			e, d, c, b, a = d, c, bits.RotateLeft32(b, 30), a, temp
		}
		h0 += a
		h1 += b
		h2 += c
		h3 += d
		h4 += e
	}

	var sum [20]byte
	putUint32BE(sum[0:4], h0)
	putUint32BE(sum[4:8], h1)
	putUint32BE(sum[8:12], h2)
	putUint32BE(sum[12:16], h3)
	putUint32BE(sum[16:20], h4)
	return sum
}

func computeWSAccept(secKey string) string {
	sum := sha1Sum([]byte(secKey + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"))
	return base64Encode(sum[:])
}

// InjectAndResume waits for the V8 inspector on 127.0.0.1:port, injects require(hookPath)
// into the paused main process, resumes execution, and disconnects immediately.
// It returns resumed=true once execution has been resumed so callers know whether a failed
// process is still frozen at --inspect-brk and needs termination.
func InjectAndResume(port int, hookPath string, timeout time.Duration) (resumed bool, err error) {
	return InjectAndResumeContext(context.Background(), port, hookPath, timeout)
}

// InjectAndResumeContext behaves like InjectAndResume while honoring ctx cancellation
// during inspector discovery, WebSocket dial, and post-resume polling.
func InjectAndResumeContext(ctx context.Context, port int, hookPath string, timeout time.Duration) (resumed bool, err error) {
	if ctx == nil {
		ctx = context.Background()
	}
	if err := ctx.Err(); err != nil {
		return false, err
	}

	overallDeadline := time.Now().Add(timeout)
	if d, ok := ctx.Deadline(); ok && d.Before(overallDeadline) {
		overallDeadline = d
	}

	wsURL, err := waitForInspectorWS(ctx, port, overallDeadline, timeout)
	if err != nil {
		return false, wrapErr("wait for inspector", err)
	}

	if err := ctx.Err(); err != nil {
		return false, err
	}

	dialTimeout := time.Until(overallDeadline)
	if dialTimeout <= 0 {
		return false, errors.New("timed out before dialing inspector ws")
	}
	if dialTimeout > 3*time.Second {
		dialTimeout = 3 * time.Second
	}
	ws, err := dialWS(ctx, wsURL, port, dialTimeout)
	if err != nil {
		return false, wrapErr("dial inspector ws", err)
	}
	defer ws.Close()

	stop := context.AfterFunc(ctx, func() {
		_ = ws.conn.Close()
	})
	defer stop()

	if err := ctx.Err(); err != nil {
		return false, err
	}
	_ = ws.conn.SetDeadline(overallDeadline)

	nextID := 1
	send := func(method string, params *minijson.Object) (int, error) {
		id := nextID
		nextID++
		reqObj := &minijson.Object{
			Fields: []minijson.Field{
				{Key: "id", Value: id},
				{Key: "method", Value: method},
			},
		}
		if params != nil {
			reqObj.Fields = append(reqObj.Fields, minijson.Field{Key: "params", Value: params})
		}
		data, err := minijson.Marshal(reqObj)
		if err != nil {
			return 0, err
		}
		return id, ws.WriteText(data)
	}

	if _, err := send("Runtime.enable", nil); err != nil {
		return false, err
	}
	if _, err := send("Debugger.enable", nil); err != nil {
		return false, err
	}
	// CRITICAL for --inspect-brk: V8 stays frozen until Runtime.runIfWaitingForDebugger is sent!
	if _, err := send("Runtime.runIfWaitingForDebugger", nil); err != nil {
		return false, err
	}

	// Safety net: always attempt to resume so Electron never stays frozen on any error.
	defer func() {
		if !resumed && ctx.Err() == nil {
			_ = ws.conn.SetWriteDeadline(time.Now().Add(500 * time.Millisecond))
			if resumeID, rErr := send("Debugger.resume", nil); rErr == nil {
				if ackErr := waitForAck(ws, resumeID, 300*time.Millisecond); ackErr == nil || errors.Is(ackErr, io.EOF) {
					resumed = true
				}
			}
		}
		if !resumed && err == nil {
			if ctxErr := ctx.Err(); ctxErr != nil {
				err = ctxErr
			} else {
				err = errors.New("failed to confirm Debugger.resume")
			}
		}
	}()

	// Wait for Debugger.paused so we get the top call frame (where `require` is in scope).
	var pausedFrameID string
	pauseDeadline := time.Now().Add(4 * time.Second)
	if pauseDeadline.After(overallDeadline) {
		pauseDeadline = overallDeadline
	}
	_ = ws.conn.SetReadDeadline(pauseDeadline)
	for time.Now().Before(pauseDeadline) {
		frame, err := ws.ReadText()
		if err != nil {
			if ctxErr := ctx.Err(); ctxErr != nil {
				return false, ctxErr
			}
			if errors.Is(err, errTimeout) {
				break
			}
			return false, err
		}
		msg, err := minijson.ParseObject(frame)
		if err != nil {
			continue
		}
		if method, _ := msg.GetString("method"); method == "Debugger.paused" {
			if params, ok := msg.GetObject("params"); ok {
				if frames, ok := params.GetArray("callFrames"); ok && len(frames) > 0 {
					if topFrame, ok := frames[0].(*minijson.Object); ok {
						pausedFrameID, _ = topFrame.GetString("callFrameId")
					}
				}
			}
			break
		}
	}

	if err := ctx.Err(); err != nil {
		return false, err
	}
	_ = ws.conn.SetDeadline(overallDeadline)

	quotedPath := minijson.QuoteString(hookPath)
	// Schedule require(hookPath) via process.nextTick so it executes outside the paused
	// V8 debugger frame (avoiding Node internals conflicts) yet before app.whenReady().
	expr := `(function(){
		try {
			var p = ` + quotedPath + `;
			var req = (typeof require === 'function' && require)
				|| (typeof process !== 'undefined' && process.mainModule && process.mainModule.require)
				|| (typeof globalThis !== 'undefined' && globalThis.require);
			if (!req && typeof process !== 'undefined' && typeof process.getBuiltinModule === 'function') {
				var mod = process.getBuiltinModule('module');
				if (mod && typeof mod.createRequire === 'function') req = mod.createRequire(p);
			}
			if (!req) return 'NO_REQUIRE';
			if (typeof req.resolve === 'function') req.resolve(p);
			var run = function() {
				try { req(p); } catch (err) {
					try { globalThis.__AGL_HOOK_ERR__ = String((err && (err.stack || err.message)) || err).slice(0, 600); } catch (_) {}
				}
				try { globalThis.__AGL_HOOK_DONE__ = true; } catch (_) {}
			};
			if (typeof process !== 'undefined' && typeof process.nextTick === 'function') {
				process.nextTick(run);
			} else {
				run();
			}
			return 'OK';
		} catch (e) {
			return 'ERR:' + (e && e.message ? e.message : String(e));
		}
	})()`

	var evalID int
	if pausedFrameID != "" {
		evalID, err = send("Debugger.evaluateOnCallFrame", &minijson.Object{
			Fields: []minijson.Field{
				{Key: "callFrameId", Value: pausedFrameID},
				{Key: "expression", Value: expr},
				{Key: "returnByValue", Value: true},
			},
		})
	} else {
		evalID, err = send("Runtime.evaluate", &minijson.Object{
			Fields: []minijson.Field{
				{Key: "expression", Value: expr},
				{Key: "returnByValue", Value: true},
			},
		})
	}
	if err != nil {
		return false, err
	}

	// Wait for evaluate response.
	evalErr := waitForEvalResponse(ws, evalID)

	// Always resume debugger so Electron never stays frozen!
	_ = ws.conn.SetWriteDeadline(time.Now().Add(500 * time.Millisecond))
	if resumeID, rErr := send("Debugger.resume", nil); rErr == nil {
		ackTimeout := time.Until(overallDeadline)
		if ackTimeout > time.Second {
			ackTimeout = time.Second
		}
		if ackTimeout < 200*time.Millisecond {
			ackTimeout = 200 * time.Millisecond
		}
		if ackErr := waitForAck(ws, resumeID, ackTimeout); ackErr == nil || errors.Is(ackErr, io.EOF) {
			resumed = true
		}
	}

	if evalErr == nil && resumed {
		evalErr = checkHookLoaded(ctx, ws, send, overallDeadline)
	}
	return resumed, evalErr
}

// hookStatusExpr reports the outcome of the deferred require() scheduled via process.nextTick.
const hookStatusExpr = `(function(){
	try {
		if (globalThis.__AGL_HOOK_ERR__) return 'ERR:' + globalThis.__AGL_HOOK_ERR__;
		return globalThis.__AGL_HOOK_DONE__ ? 'OK' : 'PENDING';
	} catch (e) { return 'PENDING'; }
})()`

// checkHookLoaded polls the resumed main process briefly so a hook that throws while loading is
// reported instead of silently launching an un-localized app. A hook still pending when the
// budget runs out (slow startup) is treated as success; only definite failures are returned.
func checkHookLoaded(ctx context.Context, ws *wsConn, send func(string, *minijson.Object) (int, error), overallDeadline time.Time) error {
	budget := time.Now().Add(1200 * time.Millisecond)
	if budget.After(overallDeadline) {
		budget = overallDeadline
	}
	for time.Now().Before(budget) {
		if err := ctx.Err(); err != nil {
			return nil
		}
		_ = ws.conn.SetDeadline(budget)
		id, err := send("Runtime.evaluate", &minijson.Object{
			Fields: []minijson.Field{
				{Key: "expression", Value: hookStatusExpr},
				{Key: "returnByValue", Value: true},
			},
		})
		if err != nil {
			return nil
		}
		status, err := readEvalString(ws, id)
		if err != nil {
			return nil
		}
		switch {
		case status == "OK":
			return nil
		case strings.HasPrefix(status, "ERR:"):
			return errors.New("launcher hook failed to load: " + strings.TrimPrefix(status, "ERR:"))
		}
		timer := time.NewTimer(60 * time.Millisecond)
		select {
		case <-ctx.Done():
			timer.Stop()
			return nil
		case <-timer.C:
		}
	}
	return nil
}

func readEvalString(ws *wsConn, targetID int) (string, error) {
	for i := 0; i < 4096; i++ {
		frame, err := ws.ReadText()
		if err != nil {
			return "", err
		}
		msg, err := minijson.ParseObject(frame)
		if err != nil {
			continue
		}
		if id, ok := msg.GetInt64("id"); !ok || int(id) != targetID {
			continue
		}
		if resObj, ok := msg.GetObject("result"); ok {
			if inner, ok := resObj.GetObject("result"); ok {
				val, _ := inner.GetString("value")
				return val, nil
			}
		}
		return "", errors.New("unexpected inspector eval response")
	}
	return "", errors.New("timed out waiting for eval response")
}

func waitForEvalResponse(ws *wsConn, targetID int) error {
	for i := 0; i < 4096; i++ {
		frame, err := ws.ReadText()
		if err != nil {
			return err
		}
		msg, err := minijson.ParseObject(frame)
		if err != nil {
			continue
		}
		id, ok := msg.GetInt64("id")
		if !ok || int(id) != targetID {
			continue
		}
		if errObj, ok := msg.GetObject("error"); ok {
			errMsg, _ := errObj.GetString("message")
			return errors.New("inspector eval error: " + errMsg)
		}
		if resObj, ok := msg.GetObject("result"); ok {
			if excObj, hasExc := resObj.GetObject("exceptionDetails"); hasExc {
				excText, _ := excObj.GetString("text")
				if excText == "" {
					excText = "uncaught exception"
				}
				return errors.New("inspector eval exception: " + excText)
			}
			if inner, ok := resObj.GetObject("result"); ok {
				if val, ok := inner.GetString("value"); ok {
					if val == "OK" {
						return nil
					}
					if val != "" {
						return errors.New("hook returned " + val)
					}
				}
			}
		}
		return errors.New("unexpected inspector eval response")
	}
	return errors.New("timed out waiting for eval response")
}

func waitForAck(ws *wsConn, targetID int, timeout time.Duration) error {
	_ = ws.conn.SetReadDeadline(time.Now().Add(timeout))
	for i := 0; i < 512; i++ {
		frame, err := ws.ReadText()
		if err != nil {
			return err
		}
		if msg, err := minijson.ParseObject(frame); err == nil {
			if id, ok := msg.GetInt64("id"); ok && int(id) == targetID {
				return nil
			}
		}
	}
	return errors.New("no acknowledgement received from inspector")
}

func waitForInspectorWS(ctx context.Context, port int, deadline time.Time, totalTimeout time.Duration) (string, error) {
	addr := "127.0.0.1:" + strconv.Itoa(port)
	pollInterval := 10 * time.Millisecond

	var lastErr error
	for time.Now().Before(deadline) {
		if err := ctx.Err(); err != nil {
			return "", err
		}
		reqTimeout := 300 * time.Millisecond
		if rem := time.Until(deadline); rem < reqTimeout {
			if rem <= 0 {
				break
			}
			reqTimeout = rem
		}
		body, err := rawHTTPGet(ctx, port, addr, "/json/list", reqTimeout)
		if err != nil {
			if ctxErr := ctx.Err(); ctxErr != nil {
				return "", ctxErr
			}
			lastErr = err
		} else {
			parsed, pErr := minijson.Parse(body)
			if pErr != nil {
				lastErr = wrapErr("json decode ("+string(body)+")", pErr)
			} else if targets, ok := parsed.([]any); !ok {
				lastErr = errors.New("json decode (" + string(body) + "): expected array")
			} else {
				for _, item := range targets {
					if obj, ok := item.(*minijson.Object); ok {
						if wsURL, _ := obj.GetString("webSocketDebuggerUrl"); wsURL != "" {
							return wsURL, nil
						}
					}
				}
				lastErr = errors.New("no ws target in " + string(body))
			}
		}
		timer := time.NewTimer(pollInterval)
		select {
		case <-ctx.Done():
			timer.Stop()
			return "", ctx.Err()
		case <-timer.C:
		}
		if pollInterval < 25*time.Millisecond {
			pollInterval += 5 * time.Millisecond
		}
	}
	if err := ctx.Err(); err != nil {
		return "", err
	}
	errMsg := "inspector endpoint http://" + addr + "/json/list did not respond within " + totalTimeout.String()
	if lastErr != nil {
		errMsg += " (lastErr: " + lastErr.Error() + ")"
	}
	return "", errors.New(errMsg)
}

const (
	maxHTTPHeaderLines = 128
	maxHTTPHeaderLine  = 8 * 1024
)

func readBoundedHTTPLine(br *bufio.Reader) (string, error) {
	var line []byte
	for {
		frag, isPrefix, err := br.ReadLine()
		if err != nil {
			return "", err
		}
		if len(line)+len(frag) > maxHTTPHeaderLine {
			return "", errors.New("http header line too long")
		}
		line = append(line, frag...)
		if !isPrefix {
			return string(line), nil
		}
	}
}

func rawHTTPGet(ctx context.Context, port int, addr, path string, timeout time.Duration) ([]byte, error) {
	conn, err := dialLoopback(ctx, "127.0.0.1", port, timeout)
	if err != nil {
		return nil, err
	}
	defer conn.Close()

	stop := context.AfterFunc(ctx, func() {
		_ = conn.Close()
	})
	defer stop()

	if err := ctx.Err(); err != nil {
		return nil, err
	}
	_ = conn.SetDeadline(time.Now().Add(timeout))

	req := "GET " + path + " HTTP/1.0\r\nHost: " + addr + "\r\nConnection: close\r\n\r\n"
	if _, err := conn.Write([]byte(req)); err != nil {
		return nil, err
	}

	const maxHTTPBodyBytes = 4 * 1024 * 1024
	br := bufio.NewReader(conn)
	statusLine, err := readBoundedHTTPLine(br)
	fields := strings.Fields(statusLine)
	if err != nil || len(fields) < 2 || !strings.HasPrefix(fields[0], "HTTP/1.") || fields[1] != "200" {
		msg := "http status: " + strings.TrimSpace(statusLine)
		if err != nil {
			msg += " (" + err.Error() + ")"
		}
		return nil, errors.New(msg)
	}

	contentLen := -1
	for i := 0; i < maxHTTPHeaderLines; i++ {
		line, err := readBoundedHTTPLine(br)
		if err != nil {
			return nil, err
		}
		trimmed := strings.TrimSpace(line)
		if trimmed == "" {
			break
		}
		if i == maxHTTPHeaderLines-1 {
			return nil, errors.New("too many http response headers")
		}
		if strings.HasPrefix(strings.ToLower(trimmed), "content-length:") {
			val := strings.TrimSpace(trimmed[len("content-length:"):])
			if n, pErr := strconv.Atoi(val); pErr == nil && n >= 0 {
				if n > maxHTTPBodyBytes {
					return nil, errors.New("http response too large: " + strconv.Itoa(n) + " bytes")
				}
				contentLen = n
			}
		}
	}

	if contentLen >= 0 {
		body := make([]byte, contentLen)
		if _, err := io.ReadFull(br, body); err != nil {
			return nil, err
		}
		return body, nil
	}
	return io.ReadAll(io.LimitReader(br, maxHTTPBodyBytes))
}

// Minimal RFC 6455 WebSocket client using native loopback sockets only.
type wsConn struct {
	conn *loopConn
	r    *bufio.Reader
}

func hasWSControlOrSpace(s string) bool {
	for i := 0; i < len(s); i++ {
		if c := s[i]; c <= 0x20 || c == 0x7f {
			return true
		}
	}
	return false
}

// splitHostPort splits host:port (including [::1]:port) without importing net.
func splitHostPort(hostport string) (host, port string, err error) {
	if hostport == "" {
		return "", "", errors.New("missing host:port")
	}
	if hostport[0] == '[' {
		end := strings.IndexByte(hostport, ']')
		if end < 0 {
			return "", "", errors.New("missing ']' in host")
		}
		host = hostport[1:end]
		rest := hostport[end+1:]
		if len(rest) < 2 || rest[0] != ':' {
			return "", "", errors.New("missing port in address")
		}
		port = rest[1:]
	} else {
		colon := strings.LastIndexByte(hostport, ':')
		if colon < 0 {
			return "", "", errors.New("missing port in address")
		}
		host = hostport[:colon]
		port = hostport[colon+1:]
		if strings.IndexByte(host, ':') >= 0 {
			return "", "", errors.New("too many colons in address")
		}
	}
	if port == "" {
		return "", "", errors.New("empty port")
	}
	return host, port, nil
}

func parseWSURL(rawURL string, expectedPort int) (host, reqURI string, err error) {
	if !strings.HasPrefix(rawURL, "ws://") {
		return "", "", errors.New("unsupported ws scheme: " + rawURL)
	}
	rest := rawURL[len("ws://"):]
	if slash := strings.IndexByte(rest, '/'); slash >= 0 {
		host = rest[:slash]
		reqURI = rest[slash:]
	} else {
		host = rest
		reqURI = "/"
	}
	if host == "" {
		return "", "", errors.New("empty ws host: " + rawURL)
	}
	if hasWSControlOrSpace(host) || hasWSControlOrSpace(reqURI) {
		return "", "", errors.New("invalid control or whitespace character in ws url")
	}
	h, p, splitErr := splitHostPort(host)
	if splitErr != nil {
		return "", "", wrapErr("invalid ws host "+host, splitErr)
	}
	if h != "127.0.0.1" && h != "localhost" && h != "::1" {
		return "", "", errors.New("non-loopback ws host rejected: " + host)
	}
	portNum, pErr := strconv.Atoi(p)
	if pErr != nil || portNum <= 0 || portNum > 65535 {
		return "", "", errors.New("invalid ws port: " + p)
	}
	if expectedPort > 0 && portNum != expectedPort {
		return "", "", errors.New("unexpected ws port " + p + " (want " + strconv.Itoa(expectedPort) + ")")
	}
	return host, reqURI, nil
}

func dialWS(ctx context.Context, rawURL string, expectedPort int, timeout time.Duration) (*wsConn, error) {
	host, path, err := parseWSURL(rawURL, expectedPort)
	if err != nil {
		return nil, err
	}
	h, pStr, err := splitHostPort(host)
	if err != nil {
		return nil, err
	}
	portNum, err := strconv.Atoi(pStr)
	if err != nil {
		return nil, err
	}

	conn, err := dialLoopback(ctx, h, portNum, timeout)
	if err != nil {
		return nil, err
	}

	stop := context.AfterFunc(ctx, func() {
		_ = conn.Close()
	})
	defer stop()

	if err := ctx.Err(); err != nil {
		_ = conn.Close()
		return nil, err
	}
	_ = conn.SetDeadline(time.Now().Add(timeout))

	var keyBytes [16]byte
	fillLocalRandom(keyBytes[:])
	secKey := base64Encode(keyBytes[:])

	req := "GET " + path + " HTTP/1.1\r\n" +
		"Host: " + host + "\r\n" +
		"Upgrade: websocket\r\n" +
		"Connection: Upgrade\r\n" +
		"Sec-WebSocket-Key: " + secKey + "\r\n" +
		"Sec-WebSocket-Version: 13\r\n\r\n"
	if _, err := conn.Write([]byte(req)); err != nil {
		_ = conn.Close()
		return nil, err
	}

	br := bufio.NewReader(conn)
	statusLine, err := readBoundedHTTPLine(br)
	statusFields := strings.Fields(statusLine)
	if err != nil || len(statusFields) < 2 || !strings.HasPrefix(statusFields[0], "HTTP/1.") || statusFields[1] != "101" {
		_ = conn.Close()
		msg := "ws handshake failed: " + strings.TrimSpace(statusLine)
		if err != nil {
			msg += " (" + err.Error() + ")"
		}
		return nil, errors.New(msg)
	}

	expectedAccept := computeWSAccept(secKey)
	gotAccept := ""

	for i := 0; i < maxHTTPHeaderLines; i++ {
		line, err := readBoundedHTTPLine(br)
		if err != nil {
			_ = conn.Close()
			return nil, err
		}
		line = strings.TrimSpace(line)
		if line == "" {
			break
		}
		if i == maxHTTPHeaderLines-1 {
			_ = conn.Close()
			return nil, errors.New("too many ws handshake headers")
		}
		if strings.HasPrefix(strings.ToLower(line), "sec-websocket-accept:") {
			gotAccept = strings.TrimSpace(line[len("sec-websocket-accept:"):])
		}
	}
	if gotAccept != expectedAccept {
		_ = conn.Close()
		return nil, errors.New("ws handshake accept mismatch")
	}
	_ = conn.SetDeadline(time.Time{})
	return &wsConn{conn: conn, r: br}, nil
}

func (w *wsConn) Close() error {
	// Send a polite RFC 6455 masked Close frame before closing the TCP socket
	// to avoid inspector teardown races on fast-exiting Node.js processes.
	var mask [4]byte
	fillLocalRandom(mask[:])
	closeFrame := [6]byte{0x88, 0x80, mask[0], mask[1], mask[2], mask[3]}
	_ = w.conn.SetWriteDeadline(time.Now().Add(200 * time.Millisecond))
	_, _ = w.conn.Write(closeFrame[:])
	return w.conn.Close()
}

func (w *wsConn) writeFrame(opcode byte, payload []byte) error {
	var mask [4]byte
	fillLocalRandom(mask[:])

	n := len(payload)
	frame := make([]byte, 0, 14+n)
	frame = append(frame, 0x80|opcode)
	switch {
	case n < 126:
		frame = append(frame, 0x80|byte(n))
	case n < 65536:
		frame = append(frame, 0x80|126, byte(n>>8), byte(n))
	default:
		var b [8]byte
		putUint64BE(b[:], uint64(n))
		frame = append(frame, 0x80|127)
		frame = append(frame, b[:]...)
	}
	frame = append(frame, mask[:]...)
	offset := len(frame)
	frame = frame[:offset+n]
	for i := 0; i < n; i++ {
		frame[offset+i] = payload[i] ^ mask[i%4]
	}
	_, err := w.conn.Write(frame)
	return err
}

func (w *wsConn) WriteText(payload []byte) error {
	return w.writeFrame(0x1, payload)
}

func (w *wsConn) ReadText() ([]byte, error) {
	const maxMessageSize = 8 * 1024 * 1024 // 8 MB safety cap
	var assembled []byte
	inFragment := false

	for {
		var hdr [2]byte
		if _, err := io.ReadFull(w.r, hdr[:]); err != nil {
			return nil, err
		}
		fin := (hdr[0] & 0x80) != 0
		opcode := hdr[0] & 0x0F
		masked := (hdr[1] & 0x80) != 0
		length := uint64(hdr[1] & 0x7F)
		switch length {
		case 126:
			var ext [2]byte
			if _, err := io.ReadFull(w.r, ext[:]); err != nil {
				return nil, err
			}
			length = uint64(uint16BE(ext[:]))
		case 127:
			var ext [8]byte
			if _, err := io.ReadFull(w.r, ext[:]); err != nil {
				return nil, err
			}
			length = uint64BE(ext[:])
		}
		if length > maxMessageSize || uint64(len(assembled))+length > maxMessageSize {
			return nil, errors.New("ws message exceeds maximum allowed size")
		}
		var mask [4]byte
		if masked {
			if _, err := io.ReadFull(w.r, mask[:]); err != nil {
				return nil, err
			}
		}
		payload := make([]byte, length)
		if _, err := io.ReadFull(w.r, payload); err != nil {
			return nil, err
		}
		if masked {
			for i := uint64(0); i < length; i++ {
				payload[i] ^= mask[i%4]
			}
		}
		switch opcode {
		case 0x1: // text frame
			if fin {
				return payload, nil
			}
			assembled = append(assembled[:0], payload...)
			inFragment = true
		case 0x0: // continuation frame
			if !inFragment {
				continue
			}
			assembled = append(assembled, payload...)
			if fin {
				return assembled, nil
			}
		case 0x8: // close
			return nil, io.EOF
		case 0x9: // ping -> reply pong per RFC 6455
			if w.conn != nil && len(payload) <= 125 {
				_ = w.writeFrame(0xA, payload)
			}
			continue
		case 0xA: // pong
			continue
		default:
			continue
		}
	}
}
