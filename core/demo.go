package main

// `sc demo` — the public, view-only demo .
//
// It serves the dashboard over a dummy workspace (SC_ROOT, see demo/) and
// nothing else: no scheduler, no runner, no gateway, no Claude. Every request
// that is not a GET is refused, the Gemini helper is off, and the gateway
// roster is a fixed fake one, so no real account or email can appear.
//
// Runs are seeded at start from demo-runs.json with times relative to now,
// so the dashboard always looks like a system that has been busy today.

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

var demoMode bool

type demoRun struct {
	ID         string  `json:"id"`
	Task       string  `json:"task"`
	Status     string  `json:"status"`
	Trigger    string  `json:"trigger"`
	Lane       string  `json:"lane"`
	MinutesAgo int     `json:"minutesAgo"`
	DurationS  int     `json:"durationS"`
	CostUSD    float64 `json:"costUsd"`
	Turns      int     `json:"turns"`
	Summary    string  `json:"summary"`
}

func runDemo(root string) error {
	demoMode = true
	st, err := openStore(root)
	if err != nil {
		return err
	}
	seedDemo(root, st)
	log.Printf("super-claude public demo · root %s", root)
	serveUI(root, st, envOr("SC_ADDR", "127.0.0.1:7777"))
	return nil
}

func seedDemo(root string, st *Store) {
	if len(st.Recent(1)) > 0 {
		return
	}
	b, err := os.ReadFile(filepath.Join(root, "demo-runs.json"))
	if err != nil {
		log.Printf("demo: no demo-runs.json: %v", err)
		return
	}
	var runs []demoRun
	if err := json.Unmarshal(b, &runs); err != nil {
		log.Printf("demo: demo-runs.json: %v", err)
		return
	}
	now := time.Now()
	for _, d := range runs {
		started := now.Add(-time.Duration(d.MinutesAgo) * time.Minute)
		r := Run{ID: d.ID, Task: d.Task, Status: "queued", Trigger: d.Trigger, Attempt: 1, Lane: d.Lane,
			Cwd: root, QueuedAt: started.Add(-3 * time.Second).Unix()}
		if r.Lane == "" {
			r.Lane = "light"
		}
		if err := st.Insert(&r); err != nil {
			continue
		}
		if d.Status == "queued" {
			continue
		}
		_, _ = st.db.Exec(`UPDATE runs SET status=?, started_at=?, ended_at=?, summary=?, cost_usd=?, turns=? WHERE id=?`,
			d.Status, started.Unix(), endOf(d, started), d.Summary, d.CostUSD, d.Turns, d.ID)
	}
	for _, t := range loadTasks(root) {
		if t.Cron != "" && t.Error == "" && t.IsEnabled() {
			st.SetNext(t.Name, t.Cron, t.Next(now).Unix())
		}
	}
}

func endOf(d demoRun, started time.Time) int64 {
	if d.Status == "running" {
		return 0
	}
	return started.Add(time.Duration(d.DurationS) * time.Second).Unix()
}

// demoGuard refuses everything a visitor could change, and anything outside
// the dashboard's own read routes.
func demoGuard(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "the public demo is view-only", http.StatusForbidden)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/api/gemini") {
			writeJSON(w, map[string]any{"error": "switched off in the public demo", "accounts": []any{}})
			return
		}
		w.Header().Set("X-Robots-Tag", "noindex")
		next.ServeHTTP(w, r)
	})
}

// demoGateway is the Accounts tab's roster on the demo: one made-up account.
func demoGateway() map[string]any {
	acct := []map[string]any{{"id": "demo-studio", "label": "demo-studio", "ready": true}}
	return map[string]any{
		"up":   true,
		"base": "",
		"providers": map[string]any{
			"youtube": map[string]any{"status": "ok", "accounts": acct},
			"flow":    map[string]any{"status": "ok", "accounts": acct},
			"gemini":  map[string]any{"status": "ok", "accounts": acct},
		},
		"profiles": []map[string]any{{
			"name":   "demo-studio",
			"logins": map[string]bool{"google": true, "youtube": true, "chatgpt": false, "tiktok": false, "facebook": false},
			"open":   false,
		}},
	}
}
