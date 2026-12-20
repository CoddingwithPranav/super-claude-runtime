package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
)

// Drives the real gemini-helper CLI against a throwaway accounts file.
func TestGeminiRoutes(t *testing.T) {
	t.Setenv("GEMINI_HELPER_STORE", filepath.Join(t.TempDir(), "accounts.json"))
	mux := http.NewServeMux()
	geminiRoutes(mux)
	call := func(method, path, body string) (int, map[string]any) {
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		var out map[string]any
		_ = json.Unmarshal(rec.Body.Bytes(), &out)
		return rec.Code, out
	}

	code, state := call("GET", "/api/gemini", "")
	if code != 200 || state["error"] != nil {
		t.Fatalf("state: %d %v", code, state)
	}
	if accounts, _ := state["accounts"].([]any); len(accounts) != 0 {
		t.Fatalf("want no accounts, got %v", accounts)
	}

	code, login := call("POST", "/api/gemini/login", "")
	url, _ := login["url"].(string)
	if code != 200 || !strings.HasPrefix(url, "https://accounts.google.com/") {
		t.Fatalf("login: %d %v", code, login)
	}
	if _, again := call("POST", "/api/gemini/login", ""); again["url"] != url {
		t.Fatalf("a second click must reuse the pending login")
	}
	if _, state = call("GET", "/api/gemini", ""); state["pending"] != true {
		t.Fatalf("want pending, got %v", state)
	}
	call("POST", "/api/gemini/cancel", "")

	if code, _ = call("POST", "/api/gemini/use", `{"id":"nope"}`); code != 400 {
		t.Fatalf("unknown account must be refused, got %d", code)
	}
	if code, _ = call("POST", "/api/gemini/remove", `{"id":"--json"}`); code != 400 {
		t.Fatalf("a flag as id must be refused, got %d", code)
	}
}
