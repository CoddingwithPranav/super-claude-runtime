package main

import (
	"fmt"
	"log"
	"os"
	"os/signal"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

var laneSize = map[string]int{"render": 1, "light": 3}

func pidFile(root string) string { return filepath.Join(root, ".sc", "daemon.pid") }

func processAlive(pid int) bool {
	return pid > 0 && syscall.Kill(pid, 0) == nil
}

func daemonAlive(root string) bool {
	b, err := os.ReadFile(pidFile(root))
	if err != nil {
		return false
	}
	pid, _ := strconv.Atoi(strings.TrimSpace(string(b)))
	return processAlive(pid)
}

func runDaemon(root string) error {
	if daemonAlive(root) {
		return fmt.Errorf("a daemon is already running for %s", root)
	}
	st, err := openStore(root)
	if err != nil {
		return err
	}
	_ = os.WriteFile(pidFile(root), []byte(strconv.Itoa(os.Getpid())), 0o644)
	defer os.Remove(pidFile(root))
	log.SetFlags(log.LstdFlags)
	log.Printf("super-claude daemon · root %s", root)

	recoverOrphans(root, st)
	adoptSignins(root)
	// The gateway belongs to super-claude: start it with the daemon so a
	// reboot brings everything back without anyone typing a command.
	if envOr("SC_GATEWAY_AUTOSTART", "1") == "1" && !gatewayUp(root) {
		go func() {
			if err := gwUp(root); err != nil {
				log.Printf("gateway: %v", err)
			}
		}()
	}
	d := &dispatcher{root: root, st: st, busy: map[string]int{}}
	activeRuns = d.total
	go serveUI(root, st, envOr("SC_ADDR", "127.0.0.1:7777"))

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	tick := time.NewTicker(2 * time.Second)
	defer tick.Stop()
	lastSchedule := time.Time{}
	for {
		select {
		case <-stop:
			log.Printf("stopping; %d run(s) still going will be recovered on the next start", d.total())
			return nil
		case <-tick.C:
			if time.Since(lastSchedule) >= 20*time.Second {
				schedule(root, st)
				lastSchedule = time.Now()
			}
			d.dispatch()
		}
	}
}

// recoverOrphans handles runs a previous daemon left running: the process is
// gone (or is not ours to wait on), so the run is marked interrupted and,
// within the task's retry budget, queued again. Losing the daemon is the
// textbook transient failure — the work was never shown to be wrong.
func recoverOrphans(root string, st *Store) {
	for _, r := range st.ByStatus("running") {
		if processAlive(r.PID) {
			_ = syscall.Kill(-r.PID, syscall.SIGTERM)
		}
		st.Finish(r.ID, "interrupted", "the daemon stopped while this ran", r.CostUSD, r.Turns)
		retry(root, st, r, "recovered")
	}
}

func retry(root string, st *Store, r Run, why string) {
	if r.Task == "ask" {
		return
	}
	t, err := findTask(root, r.Task)
	if err != nil || r.Attempt > t.Retries || st.Active(t.Name) {
		return
	}
	delay := 10 * time.Minute
	if why == "recovered" {
		delay = 0
	}
	if nr, err := enqueue(root, st, t, why, r.Attempt+1, time.Now().Add(delay)); err == nil {
		log.Printf("retry %s as %s in %s", r.ID, nr.ID, delay)
	}
}

// schedule fires due cron slots. A slot is consumed by a compare-and-swap on
// next_at, so it fires once however many daemons race; a slot missed while
// the laptop slept fires once on wake, never once per missed slot.
func schedule(root string, st *Store) {
	now := time.Now()
	for _, t := range loadTasks(root) {
		if t.Error != "" || t.Cron == "" || !t.IsEnabled() {
			continue
		}
		next, cronSeen, ok := st.NextAt(t.Name)
		if !ok || cronSeen != t.Cron {
			st.SetNext(t.Name, t.Cron, t.Next(now).Unix())
			continue
		}
		if now.Unix() < next {
			continue
		}
		if !st.AdvanceIfDue(t.Name, next, t.Next(now).Unix()) {
			continue
		}
		if st.Active(t.Name) {
			log.Printf("%s: slot skipped, previous run still going", t.Name)
			continue
		}
		if r, err := enqueue(root, st, t, "cron", 1, now); err == nil {
			log.Printf("cron fired %s → %s", t.Name, r.ID)
		}
	}
}

type dispatcher struct {
	root string
	st   *Store
	mu   sync.Mutex
	busy map[string]int
}

func (d *dispatcher) total() int {
	d.mu.Lock()
	defer d.mu.Unlock()
	n := 0
	for _, v := range d.busy {
		n += v
	}
	return n
}

func (d *dispatcher) dispatch() {
	now := time.Now().Unix()
	for _, r := range d.st.ByStatus("queued") {
		if r.QueuedAt > now {
			continue
		}
		d.mu.Lock()
		free := d.busy[r.Lane] < laneSize[r.Lane]
		if free {
			d.busy[r.Lane]++
		}
		d.mu.Unlock()
		if !free {
			continue
		}
		if !d.st.Claim(r.ID, os.Getpid()) {
			d.release(r.Lane)
			continue
		}
		go func(r Run) {
			defer d.release(r.Lane)
			log.Printf("start %s (%s lane)", r.ID, r.Lane)
			status := execute(d.root, d.st, r)
			log.Printf("end %s: %s", r.ID, status)
			switch status {
			case "ok":
				d.triggerAfter(r.Task)
			case "failed", "timeout":
				retry(d.root, d.st, r, "retry")
			}
		}(r)
	}
}

func (d *dispatcher) release(lane string) {
	d.mu.Lock()
	d.busy[lane]--
	d.mu.Unlock()
}

// triggerAfter queues every enabled task whose `after:` names the task that
// just succeeded — a chain without a pipeline engine.
func (d *dispatcher) triggerAfter(done string) {
	for _, t := range loadTasks(d.root) {
		if t.Error != "" || !t.IsEnabled() || d.st.Active(t.Name) {
			continue
		}
		for _, a := range t.After {
			if a == done {
				if r, err := enqueue(d.root, d.st, t, "after:"+done, 1, time.Now()); err == nil {
					log.Printf("%s finished → %s", done, r.ID)
				}
			}
		}
	}
}

func cmdTasks(root string) error {
	st, err := openStore(root)
	if err != nil {
		return err
	}
	for _, t := range loadTasks(root) {
		when := t.Cron
		if len(t.After) > 0 {
			when = strings.TrimSpace(when + " after " + strings.Join(t.After, ","))
		}
		if when == "" {
			when = "manual"
		}
		next := ""
		if at, _, ok := st.NextAt(t.Name); ok && t.Cron != "" {
			next = time.Unix(at, 0).Format("Mon 15:04")
		}
		state := "on"
		if !t.IsEnabled() {
			state = "off"
		}
		if t.Error != "" {
			state = "ERR " + t.Error
		}
		fmt.Printf("%-32s %-4s %-26s %-10s %s\n", t.Name, state, when, next, t.Description)
	}
	return nil
}
