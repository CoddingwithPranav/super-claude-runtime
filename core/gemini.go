package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// Google accounts for gemini-helper (~/Documents/Learning/gemini-helper): the
// MCP server Claude Code hands simple tasks to. The helper owns the accounts
// file and the OAuth flow; this only drives its CLI, so the UI and a terminal
// `gemini-helper login` can never disagree about what is connected.

func geminiHelper() string {
	home, _ := os.UserHomeDir()
	return envOr("SC_GEMINI_HELPER", filepath.Join(home, "Documents", "Learning", "gemini-helper"))
}

func geminiCLI(args ...string) *exec.Cmd {
	cmd := exec.Command("node", append([]string{filepath.Join(geminiHelper(), "dist", "cli.js")}, args...)...)
	cmd.Env = os.Environ()
	return cmd
}

// One login at a time: Google's redirect is fixed to port 51121.
var gemLogin struct {
	sync.Mutex
	cmd     *exec.Cmd
	url     string
	started time.Time
	result  string // last finished login: "Added x" or the error
}

// The last account check: one at a time, run in the background because it
// asks every account a question in turn (a few seconds each).
var gemCheck struct {
	sync.Mutex
	running bool
	results json.RawMessage
	err     string
	at      int64
}

func geminiCheck() {
	gemCheck.Lock()
	if gemCheck.running {
		gemCheck.Unlock()
		return
	}
	gemCheck.running = true
	gemCheck.Unlock()
	go func() {
		cmd := geminiCLI("check", "--json")
		var stderr strings.Builder
		cmd.Stderr = &stderr
		timer := time.AfterFunc(5*time.Minute, func() { _ = cmd.Process.Kill() })
		out, err := cmd.Output() // exit 1 just means an account failed; the JSON says which
		timer.Stop()
		gemCheck.Lock()
		defer gemCheck.Unlock()
		gemCheck.running, gemCheck.at = false, time.Now().Unix()
		trimmed := strings.TrimSpace(string(out))
		if json.Valid([]byte(trimmed)) && trimmed != "" {
			gemCheck.results, gemCheck.err = json.RawMessage(trimmed), ""
		} else {
			gemCheck.results = nil
			gemCheck.err = strings.TrimSpace(stderr.String())
			if gemCheck.err == "" && err != nil {
				gemCheck.err = err.Error()
			}
		}
	}()
}

func geminiAccounts() (json.RawMessage, error) {
	out, err := geminiCLI("accounts", "--json").Output()
	if err != nil {
		if ee, ok := err.(*exec.ExitError); ok {
			return nil, fmt.Errorf("%s", strings.TrimSpace(string(ee.Stderr)))
		}
		return nil, err
	}
	return json.RawMessage(strings.TrimSpace(string(out))), nil
}

// geminiLogin starts `gemini-helper login --print-url` and returns the Google
// URL for the browser to open. The process stays up to catch the redirect and
// write the account; a second click while it waits returns the same URL.
func geminiLogin() (string, error) {
	gemLogin.Lock()
	defer gemLogin.Unlock()
	if gemLogin.cmd != nil {
		return gemLogin.url, nil
	}
	cmd := geminiCLI("login", "--print-url")
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		return "", err
	}
	var stderr strings.Builder
	cmd.Stderr = &stderr
	if err := cmd.Start(); err != nil {
		return "", fmt.Errorf("could not start gemini-helper (is it built? %s): %v", geminiHelper(), err)
	}
	lines := bufio.NewScanner(stdout)
	if !lines.Scan() || !strings.HasPrefix(lines.Text(), "URL ") {
		_ = cmd.Process.Kill()
		_ = cmd.Wait()
		return "", fmt.Errorf("gemini-helper login did not give a URL: %s", strings.TrimSpace(stderr.String()))
	}
	url := strings.TrimPrefix(lines.Text(), "URL ")
	gemLogin.cmd, gemLogin.url, gemLogin.started, gemLogin.result = cmd, url, time.Now(), ""
	go func() {
		var rest []string
		for lines.Scan() {
			rest = append(rest, lines.Text())
		}
		err := cmd.Wait()
		gemLogin.Lock()
		defer gemLogin.Unlock()
		gemLogin.cmd, gemLogin.url = nil, ""
		if err != nil {
			gemLogin.result = "Sign-in failed: " + strings.TrimSpace(stderr.String())
		} else {
			gemLogin.result = strings.Join(rest, " ")
		}
	}()
	return url, nil
}

func geminiCancel() {
	gemLogin.Lock()
	defer gemLogin.Unlock()
	if gemLogin.cmd != nil {
		_ = gemLogin.cmd.Process.Kill()
	}
}

func geminiRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/gemini", func(w http.ResponseWriter, r *http.Request) {
		accounts, err := geminiAccounts()
		gemLogin.Lock()
		state := map[string]any{"helper": geminiHelper(), "pending": gemLogin.cmd != nil, "url": gemLogin.url, "result": gemLogin.result}
		gemLogin.Unlock()
		gemCheck.Lock()
		state["check"] = map[string]any{"running": gemCheck.running, "results": gemCheck.results, "error": gemCheck.err, "at": gemCheck.at}
		gemCheck.Unlock()
		if err != nil {
			state["error"] = err.Error()
		} else {
			state["accounts"] = accounts
		}
		writeJSON(w, state)
	})
	mux.HandleFunc("POST /api/gemini/login", func(w http.ResponseWriter, r *http.Request) {
		url, err := geminiLogin()
		if err != nil {
			http.Error(w, err.Error(), 500)
			return
		}
		writeJSON(w, map[string]any{"url": url})
	})
	mux.HandleFunc("POST /api/gemini/check", func(w http.ResponseWriter, r *http.Request) {
		geminiCheck()
		writeJSON(w, map[string]any{"ok": true})
	})
	mux.HandleFunc("POST /api/gemini/cancel", func(w http.ResponseWriter, r *http.Request) {
		geminiCancel()
		writeJSON(w, map[string]any{"ok": true})
	})
	// use / remove take the account's id, which the CLI also accepts.
	for _, verb := range []string{"use", "remove"} {
		mux.HandleFunc("POST /api/gemini/"+verb, func(w http.ResponseWriter, r *http.Request) {
			var body struct{ ID string }
			_ = json.NewDecoder(r.Body).Decode(&body)
			id := strings.TrimSpace(body.ID)
			if id == "" || strings.HasPrefix(id, "-") {
				http.Error(w, "account id required", 400)
				return
			}
			if out, err := geminiCLI(verb, id, "--json").CombinedOutput(); err != nil {
				http.Error(w, strings.TrimSpace(string(out)), 400)
				return
			}
			writeJSON(w, map[string]any{"ok": true})
		})
	}
}
