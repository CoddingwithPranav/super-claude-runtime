package main

import (
	"bufio"
	_ "embed"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"
)

//go:embed ui/index.html
var indexHTML []byte

type TaskView struct {
	Task
	NextAt  int64 `json:"nextAt"`
	LastRun *Run  `json:"lastRun,omitempty"`
}

type Channel struct {
	Slug     string           `json:"slug"`
	Title    string           `json:"title"`
	Platform string           `json:"platform"`
	Goal     string           `json:"goal"`
	Next     string           `json:"next"`
	YouTube  string           `json:"youtube,omitempty"`  // channel page, from youtube_url or channel_id
	Facebook string           `json:"facebook,omitempty"` // Page, from facebook_url or page_id
	Videos   []map[string]any `json:"videos"`             // latest snapshot per video, oldest first
}

// safeLink keeps a channel link only if it is https on the platform's own domain: CHANNEL.md is written by runs,
// so a javascript: or look-alike URL must never reach an href.
func safeLink(raw, domain string) string {
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "https" {
		return ""
	}
	h := strings.ToLower(u.Hostname())
	if h != domain && !strings.HasSuffix(h, "."+domain) {
		return ""
	}
	return u.String()
}

func loadChannels(root string) []Channel {
	dirs, _ := os.ReadDir(filepath.Join(root, "channels"))
	var out []Channel
	for _, d := range dirs {
		dir := filepath.Join(root, "channels", d.Name())
		fm, _, err := readFront(filepath.Join(dir, "CHANNEL.md"))
		if err != nil {
			continue
		}
		c := Channel{Slug: d.Name(), Title: str(fm, "title"), Platform: str(fm, "platform"), Goal: str(fm, "goal"),
			Next: firstLine(filepath.Join(dir, "next.md"))}
		if c.YouTube = str(fm, "youtube_url"); c.YouTube == "" && str(fm, "channel_id") != "" {
			c.YouTube = "https://www.youtube.com/channel/" + url.PathEscape(str(fm, "channel_id"))
		}
		if c.Facebook = str(fm, "facebook_url"); c.Facebook == "" && str(fm, "page_id") != "" {
			c.Facebook = "https://www.facebook.com/" + url.PathEscape(str(fm, "page_id"))
		}
		c.YouTube = safeLink(c.YouTube, "youtube.com")
		c.Facebook = safeLink(c.Facebook, "facebook.com")
		latest := map[string]map[string]any{}
		var order []string
		if f, err := os.Open(filepath.Join(dir, "performance.jsonl")); err == nil {
			sc := bufio.NewScanner(f)
			for sc.Scan() {
				var row map[string]any
				if json.Unmarshal(sc.Bytes(), &row) != nil {
					continue
				}
				id := str(row, "video")
				if _, seen := latest[id]; !seen {
					order = append(order, id)
				}
				latest[id] = row
			}
			f.Close()
		}
		for _, id := range order {
			c.Videos = append(c.Videos, latest[id])
		}
		out = append(out, c)
	}
	return out
}

func serveUI(root string, st *Store, addr string) {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		// The file on disk wins, so a UI edit shows on reload without a rebuild and a daemon restart.
		if b, err := os.ReadFile(filepath.Join(root, "core", "ui", "index.html")); err == nil {
			w.Write(b)
			return
		}
		w.Write(indexHTML)
	})
	mux.HandleFunc("GET /api/state", func(w http.ResponseWriter, r *http.Request) {
		var tasks []TaskView
		for _, t := range loadTasks(root) {
			tv := TaskView{Task: t}
			if at, _, ok := st.NextAt(t.Name); ok && t.Cron != "" {
				tv.NextAt = at
			}
			if lr, ok := st.LastRun(t.Name); ok {
				tv.LastRun = &lr
			}
			tasks = append(tasks, tv)
		}
		writeJSON(w, map[string]any{
			"root": root, "now": time.Now().Unix(), "tasks": tasks, "runs": st.Recent(60),
			"goals": loadGoals(root), "inbox": loadInbox(root), "skills": indexSkills(root),
			"channels": loadChannels(root), "gateway": demoMode || gatewayUp(root),
		})
	})
	mux.HandleFunc("GET /api/assets", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, loadAssets(root))
	})
	mux.HandleFunc("GET /api/runs/{id}/stream", func(w http.ResponseWriter, r *http.Request) {
		streamRun(root, st, w, r, r.PathValue("id"))
	})

	// Read-only files for thumbnails, examples and results — only from the
	// folders that hold them, never the gateway's sessions or .sc state.
	mux.HandleFunc("GET /files/{path...}", func(w http.ResponseWriter, r *http.Request) {
		rel := filepath.Clean(r.PathValue("path"))
		ok := false
		for _, p := range []string{".claude/skills/", "channels/", "goals/", "runs/"} {
			if strings.HasPrefix(rel, p) {
				ok = true
			}
		}
		full := filepath.Join(root, rel)
		if !ok || strings.Contains(rel, "..") || !strings.HasPrefix(full, root) {
			http.Error(w, "forbidden", 403)
			return
		}
		http.ServeFile(w, r, full)
	})
	mux.HandleFunc("GET /api/gateway", func(w http.ResponseWriter, r *http.Request) {
		if demoMode {
			writeJSON(w, demoGateway())
			return
		}
		profiles := []map[string]any{}
		base := filepath.Join(root, "gateway", "var", "accounts")
		if es, err := os.ReadDir(base); err == nil {
			for _, e := range es {
				if e.IsDir() {
					profiles = append(profiles, map[string]any{"name": e.Name(), "logins": detectLogins(filepath.Join(base, e.Name())), "open": signinOpen(e.Name())})
				}
			}
		}
		writeJSON(w, map[string]any{"up": gatewayUp(root), "base": gwBase(), "providers": gwAccounts(root), "profiles": profiles})
	})
	mux.HandleFunc("POST /api/gateway/remove", func(w http.ResponseWriter, r *http.Request) {
		var body struct{ Name string }
		_ = json.NewDecoder(r.Body).Decode(&body)
		if err := gwRemove(root, strings.TrimSpace(body.Name)); err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		writeJSON(w, map[string]any{"ok": true})
	})
	mux.HandleFunc("POST /api/gateway/signin", func(w http.ResponseWriter, r *http.Request) {
		var body struct{ Name string }
		_ = json.NewDecoder(r.Body).Decode(&body)
		if err := gwSignin(root, strings.TrimSpace(body.Name), false); err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		writeJSON(w, map[string]any{"ok": true})
	})
	var handler http.Handler = sameOrigin(addr, mux)
	if demoMode {
		handler = demoGuard(mux)
	} else {
		geminiRoutes(mux)
	}

	log.Printf("UI on http://%s", addr)
	if err := http.ListenAndServe(addr, handler); err != nil {
		log.Printf("UI: %v", err)
	}
}

func gatewayUp(root string) bool {
	c := &http.Client{Timeout: 800 * time.Millisecond}
	resp, err := c.Get(gwBase() + "/youtube/health")
	if err != nil {
		return false
	}
	resp.Body.Close()
	return resp.StatusCode < 500
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(v)
}

// streamRun sends a run's transcript as server-sent events and keeps
// following the log while the run is still going.
func streamRun(root string, st *Store, w http.ResponseWriter, r *http.Request, id string) {
	fl, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "no streaming", 500)
		return
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	path := filepath.Join(runDir(root, filepath.Base(id)), "log.jsonl")
	var offset int64
	var partial []byte
	for {
		if f, err := os.Open(path); err == nil {
			f.Seek(offset, 0)
			buf := make([]byte, 1<<20)
			for {
				n, _ := f.Read(buf)
				if n == 0 {
					break
				}
				offset += int64(n)
				partial = append(partial, buf[:n]...)
			}
			f.Close()
			for {
				i := strings.IndexByte(string(partial), '\n')
				if i < 0 {
					break
				}
				line := partial[:i]
				partial = partial[i+1:]
				if s := renderEvent(line); s != "" {
					b, _ := json.Marshal(s)
					fmt.Fprintf(w, "data: %s\n\n", b)
				}
			}
			fl.Flush()
		}
		run, _ := st.Get(id)
		if run.Status != "running" && run.Status != "queued" {
			fmt.Fprintf(w, "event: end\ndata: %q\n\n", run.Status)
			fl.Flush()
			return
		}
		select {
		case <-r.Context().Done():
			return
		case <-time.After(time.Second):
		}
	}
}

// sameOrigin refuses state-changing requests another site could forge from the
// operator's browser: a POST must be JSON (a cross-site page cannot send that
// without a preflight this server never answers) and, when the browser names an
// origin, it must be this UI's own.
func sameOrigin(addr string, next http.Handler) http.Handler {
	_, port, _ := strings.Cut(addr, ":")
	ok := map[string]bool{"http://" + addr: true, "http://localhost:" + port: true, "http://127.0.0.1:" + port: true}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			if o := r.Header.Get("Origin"); o != "" && !ok[o] {
				http.Error(w, "cross-origin request refused", http.StatusForbidden)
				return
			}
			if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
				http.Error(w, "JSON required", http.StatusUnsupportedMediaType)
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}
