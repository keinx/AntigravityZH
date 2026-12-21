//go:build darwin

package inspector

import (
	"context"
	"errors"
	"io"
	"sync"
	"sync/atomic"
	"syscall"
	"time"
)

const maxPollSlice = 15 * time.Millisecond

// PickFreePort allocates an available TCP port on 127.0.0.1.
func PickFreePort() (int, error) {
	fd, err := syscall.Socket(syscall.AF_INET, syscall.SOCK_STREAM, syscall.IPPROTO_TCP)
	if err != nil {
		return 0, err
	}
	syscall.CloseOnExec(fd)
	defer syscall.Close(fd)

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
	fd            int
	kq            int
	closed        atomic.Bool
	readDeadline  atomic.Int64
	writeDeadline atomic.Int64
}

func dialLoopback(ctx context.Context, host string, port int, timeout time.Duration) (*loopConn, error) {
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
	syscall.CloseOnExec(fd)
	_ = syscall.SetsockoptInt(fd, syscall.SOL_SOCKET, syscall.SO_NOSIGPIPE, 1)
	if err := syscall.SetNonblock(fd, true); err != nil {
		_ = syscall.Close(fd)
		return nil, err
	}

	kq, err := syscall.Kqueue()
	if err != nil {
		_ = syscall.Close(fd)
		return nil, err
	}
	syscall.CloseOnExec(kq)

	c := &loopConn{fd: fd, kq: kq}
	err = syscall.Connect(fd, sa)
	if err != nil && err != syscall.EINPROGRESS && err != syscall.EALREADY {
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

		ready, err := c.keventWait(syscall.EVFILT_WRITE, wait)
		if err != nil {
			return err
		}
		if !ready {
			continue
		}

		c.mu.RLock()
		fd := c.fd
		if fd < 0 {
			c.mu.RUnlock()
			return errConnClosed
		}
		soErr, gErr := syscall.GetsockoptInt(fd, syscall.SOL_SOCKET, syscall.SO_ERROR)
		c.mu.RUnlock()
		if gErr != nil {
			return gErr
		}
		if soErr != 0 {
			return syscall.Errno(soErr)
		}
		return nil
	}
}

func (c *loopConn) keventWait(filter int16, wait time.Duration) (bool, error) {
	c.mu.RLock()
	fd := c.fd
	kq := c.kq
	if fd < 0 || kq < 0 {
		c.mu.RUnlock()
		return false, errConnClosed
	}
	changes := [1]syscall.Kevent_t{{
		Ident:  uint64(fd),
		Filter: filter,
		Flags:  syscall.EV_ADD | syscall.EV_ONESHOT,
	}}
	var events [1]syscall.Kevent_t
	ts := syscall.NsecToTimespec(wait.Nanoseconds())
	n, err := syscall.Kevent(kq, changes[:], events[:], &ts)
	c.mu.RUnlock()

	if err != nil {
		if err == syscall.EINTR {
			return false, nil
		}
		if c.closed.Load() {
			return false, errConnClosed
		}
		return false, err
	}
	return n > 0, nil
}

func (c *loopConn) waitReady(forWrite bool, deadlineNano int64) error {
	filter := int16(syscall.EVFILT_READ)
	if forWrite {
		filter = syscall.EVFILT_WRITE
	}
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
		ready, err := c.keventWait(filter, wait)
		if err != nil {
			return err
		}
		if ready {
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
		if fd < 0 {
			c.mu.RUnlock()
			return 0, errConnClosed
		}
		n, err := syscall.Read(fd, p)
		c.mu.RUnlock()

		if n > 0 {
			return n, nil
		}
		if err == nil {
			return 0, io.EOF
		}
		if err == syscall.EINTR {
			continue
		}
		if err == syscall.EAGAIN || err == syscall.EWOULDBLOCK {
			if wErr := c.waitReady(false, dl); wErr != nil {
				return 0, wErr
			}
			continue
		}
		if c.closed.Load() {
			return 0, errConnClosed
		}
		return 0, err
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
		if fd < 0 {
			c.mu.RUnlock()
			return total, errConnClosed
		}
		n, err := syscall.Write(fd, p[total:])
		c.mu.RUnlock()

		if n > 0 {
			total += n
			continue
		}
		if err == syscall.EINTR {
			continue
		}
		if err == syscall.EAGAIN || err == syscall.EWOULDBLOCK {
			if wErr := c.waitReady(true, dl); wErr != nil {
				return total, wErr
			}
			continue
		}
		if c.closed.Load() {
			return total, errConnClosed
		}
		if err != nil {
			return total, err
		}
		return total, errors.New("short write")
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
	if c.fd >= 0 {
		_ = syscall.Shutdown(c.fd, syscall.SHUT_RDWR)
	}
	c.mu.RUnlock()

	c.mu.Lock()
	fd := c.fd
	kq := c.kq
	c.fd = -1
	c.kq = -1
	c.mu.Unlock()

	if kq >= 0 {
		_ = syscall.Close(kq)
	}
	if fd >= 0 {
		return syscall.Close(fd)
	}
	return nil
}
