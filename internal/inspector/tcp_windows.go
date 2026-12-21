//go:build windows

package inspector

import (
	"context"
	"errors"
	"io"
	"sync"
	"sync/atomic"
	"syscall"
	"time"
	"unsafe"
)

var (
	ws2Once         sync.Once
	ws2InitErr      error
	ws2DLL          = syscall.NewLazyDLL("ws2_32.dll")
	procIoctlsocket = ws2DLL.NewProc("ioctlsocket")
	procSelect      = ws2DLL.NewProc("select")
	procRecv        = ws2DLL.NewProc("recv")
	procSend        = ws2DLL.NewProc("send")
	procGetsockopt  = ws2DLL.NewProc("getsockopt")
	procShutdown    = ws2DLL.NewProc("shutdown")
)

const (
	fionbio         = 0x8004667E
	soError         = 0x1007
	sdBoth          = 2
	wsaEWouldBlock  = syscall.Errno(10035)
	wsaEInProgress  = syscall.Errno(10036)
	wsaETimedOut    = syscall.Errno(10060)
	socketErrorRet  = ^uintptr(0)
	maxPollSlice    = 15 * time.Millisecond
)

type winFDSet struct {
	count uint32
	fd    [1]syscall.Handle
}

type winTimeval struct {
	sec  int32
	usec int32
}

func ensureWSA() error {
	ws2Once.Do(func() {
		var d syscall.WSAData
		ws2InitErr = syscall.WSAStartup(0x0202, &d)
	})
	return ws2InitErr
}

// PickFreePort allocates an available TCP port on 127.0.0.1.
func PickFreePort() (int, error) {
	if err := ensureWSA(); err != nil {
		return 0, err
	}
	fd, err := syscall.Socket(syscall.AF_INET, syscall.SOCK_STREAM, syscall.IPPROTO_TCP)
	if err != nil {
		return 0, err
	}
	defer syscall.Closesocket(fd)

	sa := &syscall.SockaddrInet4{Port: 0, Addr: [4]byte{127, 0, 0, 1}}
	if err := syscall.Bind(fd, sa); err != nil {
		return 0, err
	}
	bound, err := syscall.Getsockname(fd)
	if err != nil {
		return 0, err
	}
	return bound.(*syscall.SockaddrInet4).Port, nil
}

type loopConn struct {
	mu            sync.RWMutex
	fd            syscall.Handle
	closed        atomic.Bool
	readDeadline  atomic.Int64
	writeDeadline atomic.Int64
}

func winCallErr(err error, fallback string) error {
	if e, ok := err.(syscall.Errno); ok && e != 0 {
		return e
	}
	return errors.New(fallback)
}

func setNonblockWin(fd syscall.Handle, nonblock bool) error {
	var mode uint32
	if nonblock {
		mode = 1
	}
	r, _, errno := procIoctlsocket.Call(uintptr(fd), fionbio, uintptr(unsafe.Pointer(&mode)))
	if r != 0 {
		return winCallErr(errno, "ioctlsocket failed")
	}
	return nil
}

func dialLoopback(ctx context.Context, host string, port int, timeout time.Duration) (*loopConn, error) {
	if err := ensureWSA(); err != nil {
		return nil, err
	}
	if ctx != nil {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
	}

	var (
		family int
		sa     syscall.Sockaddr
	)
	if host == "::1" || host == "[::1]" {
		family = syscall.AF_INET6
		sa = &syscall.SockaddrInet6{
			Port: port,
			Addr: [16]byte{0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1},
		}
	} else {
		family = syscall.AF_INET
		sa = &syscall.SockaddrInet4{
			Port: port,
			Addr: [4]byte{127, 0, 0, 1},
		}
	}

	fd, err := syscall.Socket(family, syscall.SOCK_STREAM, syscall.IPPROTO_TCP)
	if err != nil {
		return nil, err
	}
	if err := setNonblockWin(fd, true); err != nil {
		_ = syscall.Closesocket(fd)
		return nil, err
	}

	c := &loopConn{fd: fd}
	err = syscall.Connect(fd, sa)
	if err != nil && err != wsaEWouldBlock && err != wsaEInProgress {
		_ = c.Close()
		return nil, err
	}

	if err != nil {
		deadline := time.Now().Add(timeout)
		if ctx != nil {
			if d, ok := ctx.Deadline(); ok && d.Before(deadline) {
				deadline = d
			}
		}
		if wErr := c.waitConnect(ctx, deadline); wErr != nil {
			_ = c.Close()
			return nil, wErr
		}
	}
	return c, nil
}

func (c *loopConn) waitConnect(ctx context.Context, deadline time.Time) error {
	for {
		if ctx != nil {
			if err := ctx.Err(); err != nil {
				return err
			}
		}
		if c.closed.Load() {
			return errConnClosed
		}
		rem := time.Until(deadline)
		if rem <= 0 {
			return errTimeout
		}
		wait := rem
		if wait > maxPollSlice {
			wait = maxPollSlice
		}

		c.mu.RLock()
		fd := c.fd
		if fd == syscall.InvalidHandle {
			c.mu.RUnlock()
			return errConnClosed
		}
		wset := winFDSet{count: 1, fd: [1]syscall.Handle{fd}}
		eset := winFDSet{count: 1, fd: [1]syscall.Handle{fd}}
		tv := durationToWinTimeval(wait)
		r, _, errno := procSelect.Call(
			0,
			0,
			uintptr(unsafe.Pointer(&wset)),
			uintptr(unsafe.Pointer(&eset)),
			uintptr(unsafe.Pointer(&tv)),
		)
		if r == socketErrorRet {
			c.mu.RUnlock()
			return winCallErr(errno, "select failed")
		}
		if r > 0 {
			var soErr int32
			soLen := int32(unsafe.Sizeof(soErr))
			procGetsockopt.Call(
				uintptr(fd),
				syscall.SOL_SOCKET,
				soError,
				uintptr(unsafe.Pointer(&soErr)),
				uintptr(unsafe.Pointer(&soLen)),
			)
			c.mu.RUnlock()
			if soErr != 0 {
				return syscall.Errno(soErr)
			}
			if eset.count > 0 {
				return errors.New("tcp connect failed")
			}
			return nil
		}
		c.mu.RUnlock()
	}
}

func durationToWinTimeval(d time.Duration) winTimeval {
	if d <= 0 {
		return winTimeval{}
	}
	us := d.Microseconds()
	if us <= 0 {
		us = 1
	}
	return winTimeval{
		sec:  int32(us / 1_000_000),
		usec: int32(us % 1_000_000),
	}
}

func (c *loopConn) waitReady(forWrite bool, deadlineNano int64) error {
	for {
		if c.closed.Load() {
			return errConnClosed
		}
		wait := maxPollSlice
		if deadlineNano > 0 {
			rem := time.Duration(deadlineNano - time.Now().UnixNano())
			if rem <= 0 {
				return errTimeout
			}
			if rem < wait {
				wait = rem
			}
		}

		c.mu.RLock()
		fd := c.fd
		if fd == syscall.InvalidHandle {
			c.mu.RUnlock()
			return errConnClosed
		}
		fset := winFDSet{count: 1, fd: [1]syscall.Handle{fd}}
		eset := winFDSet{count: 1, fd: [1]syscall.Handle{fd}}
		tv := durationToWinTimeval(wait)
		var rPtr, wPtr uintptr
		if forWrite {
			wPtr = uintptr(unsafe.Pointer(&fset))
		} else {
			rPtr = uintptr(unsafe.Pointer(&fset))
		}
		r, _, errno := procSelect.Call(0, rPtr, wPtr, uintptr(unsafe.Pointer(&eset)), uintptr(unsafe.Pointer(&tv)))
		c.mu.RUnlock()

		if r == socketErrorRet {
			if c.closed.Load() {
				return errConnClosed
			}
			return winCallErr(errno, "select failed")
		}
		if r > 0 {
			return nil
		}
	}
}

func (c *loopConn) Read(p []byte) (int, error) {
	if len(p) == 0 {
		return 0, nil
	}
	for {
		if c.closed.Load() {
			return 0, errConnClosed
		}
		dl := c.readDeadline.Load()
		if dl > 0 && time.Now().UnixNano() >= dl {
			return 0, errTimeout
		}

		c.mu.RLock()
		fd := c.fd
		if fd == syscall.InvalidHandle {
			c.mu.RUnlock()
			return 0, errConnClosed
		}
		r, _, errno := procRecv.Call(uintptr(fd), uintptr(unsafe.Pointer(&p[0])), uintptr(len(p)), 0)
		c.mu.RUnlock()

		n := int(int32(r))
		if n > 0 {
			return n, nil
		}
		if n == 0 {
			return 0, io.EOF
		}
		if errno == wsaEWouldBlock {
			if err := c.waitReady(false, dl); err != nil {
				return 0, err
			}
			continue
		}
		if c.closed.Load() {
			return 0, errConnClosed
		}
		if errno == wsaETimedOut {
			return 0, errTimeout
		}
		return 0, winCallErr(errno, "recv failed")
	}
}

func (c *loopConn) Write(p []byte) (int, error) {
	total := 0
	for total < len(p) {
		if c.closed.Load() {
			return total, errConnClosed
		}
		dl := c.writeDeadline.Load()
		if dl > 0 && time.Now().UnixNano() >= dl {
			return total, errTimeout
		}

		c.mu.RLock()
		fd := c.fd
		if fd == syscall.InvalidHandle {
			c.mu.RUnlock()
			return total, errConnClosed
		}
		chunk := p[total:]
		r, _, errno := procSend.Call(uintptr(fd), uintptr(unsafe.Pointer(&chunk[0])), uintptr(len(chunk)), 0)
		c.mu.RUnlock()

		n := int(int32(r))
		if n > 0 {
			total += n
			continue
		}
		if errno == wsaEWouldBlock {
			if err := c.waitReady(true, dl); err != nil {
				return total, err
			}
			continue
		}
		if c.closed.Load() {
			return total, errConnClosed
		}
		if errno == wsaETimedOut {
			return total, errTimeout
		}
		return total, winCallErr(errno, "send failed")
	}
	return total, nil
}

func (c *loopConn) SetDeadline(t time.Time) error {
	var v int64
	if !t.IsZero() {
		v = t.UnixNano()
	}
	c.readDeadline.Store(v)
	c.writeDeadline.Store(v)
	return nil
}

func (c *loopConn) SetReadDeadline(t time.Time) error {
	var v int64
	if !t.IsZero() {
		v = t.UnixNano()
	}
	c.readDeadline.Store(v)
	return nil
}

func (c *loopConn) SetWriteDeadline(t time.Time) error {
	var v int64
	if !t.IsZero() {
		v = t.UnixNano()
	}
	c.writeDeadline.Store(v)
	return nil
}

func (c *loopConn) Close() error {
	if !c.closed.CompareAndSwap(false, true) {
		return nil
	}
	c.mu.RLock()
	if c.fd != syscall.InvalidHandle {
		_, _, _ = procShutdown.Call(uintptr(c.fd), sdBoth)
	}
	c.mu.RUnlock()

	c.mu.Lock()
	fd := c.fd
	c.fd = syscall.InvalidHandle
	c.mu.Unlock()
	if fd != syscall.InvalidHandle {
		return syscall.Closesocket(fd)
	}
	return nil
}
