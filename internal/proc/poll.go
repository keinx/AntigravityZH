package proc

import "time"

const (
	pollStart = 20 * time.Millisecond
	pollMax   = 150 * time.Millisecond
)

// nextPoll backs off from pollStart to pollMax so quick exits are noticed within a frame or two
// while long shutdowns (unsaved-changes prompts) do not spin on process snapshots.
func nextPoll(cur time.Duration) time.Duration {
	next := cur * 3 / 2
	if next > pollMax {
		return pollMax
	}
	return next
}
