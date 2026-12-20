package main

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
	"time"

	_ "modernc.org/sqlite"
)

// The store keeps only what must outlive a process: run history and each
// task's next fire time. Task definitions live in markdown, never here.
type Store struct{ db *sql.DB }

type Run struct {
	ID        string  `json:"id"`
	Task      string  `json:"task"`
	Status    string  `json:"status"` // queued running ok failed interrupted timeout cancelled
	Trigger   string  `json:"trigger"`
	Attempt   int     `json:"attempt"`
	Lane      string  `json:"lane"`
	Cwd       string  `json:"cwd"`
	Prompt    string  `json:"prompt,omitempty"`
	QueuedAt  int64   `json:"queuedAt"`
	StartedAt int64   `json:"startedAt"`
	EndedAt   int64   `json:"endedAt"`
	CostUSD   float64 `json:"costUsd"`
	Turns     int     `json:"turns"`
	Summary   string  `json:"summary"`
	PID       int     `json:"pid"`
}

const schema = `
PRAGMA journal_mode=WAL;
PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY, task TEXT NOT NULL, status TEXT NOT NULL, trigger TEXT NOT NULL,
  attempt INTEGER NOT NULL DEFAULT 1, lane TEXT NOT NULL, cwd TEXT NOT NULL, prompt TEXT NOT NULL DEFAULT '',
  queued_at INTEGER NOT NULL, started_at INTEGER NOT NULL DEFAULT 0, ended_at INTEGER NOT NULL DEFAULT 0,
  cost_usd REAL NOT NULL DEFAULT 0, turns INTEGER NOT NULL DEFAULT 0, summary TEXT NOT NULL DEFAULT '',
  pid INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS runs_task ON runs(task, queued_at);
CREATE INDEX IF NOT EXISTS runs_status ON runs(status);
CREATE TABLE IF NOT EXISTS schedule (task TEXT PRIMARY KEY, next_at INTEGER NOT NULL, cron TEXT NOT NULL);
`

func openStore(root string) (*Store, error) {
	dir := filepath.Join(root, ".sc")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, err
	}
	db, err := sql.Open("sqlite", filepath.Join(dir, "state.db"))
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(schema); err != nil {
		return nil, err
	}
	return &Store{db}, nil
}

func newRunID(task string) string {
	return fmt.Sprintf("%s-%s", time.Now().Format("20060102-150405"), sanitize(task))
}

func sanitize(s string) string {
	b := []byte(s)
	for i, c := range b {
		if !(c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9' || c == '-' || c == '_') {
			b[i] = '-'
		}
	}
	if len(b) > 40 {
		b = b[:40]
	}
	return string(b)
}

func (s *Store) Insert(r *Run) error {
	_, err := s.db.Exec(`INSERT INTO runs(id,task,status,trigger,attempt,lane,cwd,prompt,queued_at) VALUES(?,?,?,?,?,?,?,?,?)`,
		r.ID, r.Task, r.Status, r.Trigger, r.Attempt, r.Lane, r.Cwd, r.Prompt, r.QueuedAt)
	return err
}

// Claim moves a queued run to running; false if someone else got it first.
func (s *Store) Claim(id string, pid int) bool {
	res, err := s.db.Exec(`UPDATE runs SET status='running', started_at=?, pid=? WHERE id=? AND status='queued'`, time.Now().Unix(), pid, id)
	if err != nil {
		return false
	}
	n, _ := res.RowsAffected()
	return n == 1
}

func (s *Store) SetPID(id string, pid int) {
	_, _ = s.db.Exec(`UPDATE runs SET pid=? WHERE id=?`, pid, id)
}

func (s *Store) Finish(id, status, summary string, cost float64, turns int) {
	_, _ = s.db.Exec(`UPDATE runs SET status=?, ended_at=?, summary=?, cost_usd=?, turns=? WHERE id=?`,
		status, time.Now().Unix(), summary, cost, turns, id)
}

const runCols = `id,task,status,trigger,attempt,lane,cwd,prompt,queued_at,started_at,ended_at,cost_usd,turns,summary,pid`

func scanRuns(rows *sql.Rows) []Run {
	defer rows.Close()
	var out []Run
	for rows.Next() {
		var r Run
		_ = rows.Scan(&r.ID, &r.Task, &r.Status, &r.Trigger, &r.Attempt, &r.Lane, &r.Cwd, &r.Prompt,
			&r.QueuedAt, &r.StartedAt, &r.EndedAt, &r.CostUSD, &r.Turns, &r.Summary, &r.PID)
		out = append(out, r)
	}
	return out
}

func (s *Store) Recent(n int) []Run {
	rows, err := s.db.Query(`SELECT `+runCols+` FROM runs ORDER BY queued_at DESC, id DESC LIMIT ?`, n)
	if err != nil {
		return nil
	}
	return scanRuns(rows)
}

func (s *Store) ByStatus(status string) []Run {
	rows, err := s.db.Query(`SELECT `+runCols+` FROM runs WHERE status=? ORDER BY queued_at`, status)
	if err != nil {
		return nil
	}
	return scanRuns(rows)
}

func (s *Store) Get(id string) (Run, bool) {
	rows, err := s.db.Query(`SELECT `+runCols+` FROM runs WHERE id=?`, id)
	if err != nil {
		return Run{}, false
	}
	rs := scanRuns(rows)
	if len(rs) == 0 {
		return Run{}, false
	}
	return rs[0], true
}

// Active reports whether a task already has a queued or running run, so a
// slow task never stacks copies of itself.
func (s *Store) Active(task string) bool {
	var n int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM runs WHERE task=? AND status IN ('queued','running')`, task).Scan(&n)
	return n > 0
}

func (s *Store) LastRun(task string) (Run, bool) {
	rows, err := s.db.Query(`SELECT `+runCols+` FROM runs WHERE task=? ORDER BY queued_at DESC LIMIT 1`, task)
	if err != nil {
		return Run{}, false
	}
	rs := scanRuns(rows)
	if len(rs) == 0 {
		return Run{}, false
	}
	return rs[0], true
}

func (s *Store) NextAt(task string) (int64, string, bool) {
	var at int64
	var c string
	err := s.db.QueryRow(`SELECT next_at, cron FROM schedule WHERE task=?`, task).Scan(&at, &c)
	return at, c, err == nil
}

func (s *Store) SetNext(task, cronExpr string, at int64) {
	_, _ = s.db.Exec(`INSERT INTO schedule(task,next_at,cron) VALUES(?,?,?) ON CONFLICT(task) DO UPDATE SET next_at=excluded.next_at, cron=excluded.cron`, task, at, cronExpr)
}

// AdvanceIfDue is the compare-and-swap that makes a slot fire exactly once:
// only the caller that moves next_at off the value it read gets to run it.
func (s *Store) AdvanceIfDue(task string, seen, next int64) bool {
	res, err := s.db.Exec(`UPDATE schedule SET next_at=? WHERE task=? AND next_at=?`, next, task, seen)
	if err != nil {
		return false
	}
	n, _ := res.RowsAffected()
	return n == 1
}
