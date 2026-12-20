package main

import (
	"database/sql"
	"io"
	"os"
	"path/filepath"
	"strings"
)

// A provider counts as signed in when its own login cookie is in the profile's
// jar. Firefox holds cookies.sqlite open in WAL mode, so the jar is copied with
// its -wal file and read from the copy — reading never disturbs the browser.
var loginCookies = []struct{ Provider, Host, Name string }{
	{"google", "google.com", "__Secure-1PSID"},
	{"google", "google.com", "SID"},
	{"youtube", "youtube.com", "LOGIN_INFO"},
	{"chatgpt", "chatgpt.com", "__Secure-next-auth.session-token"},
	{"tiktok", "tiktok.com", "sessionid_ads"},
	{"tiktok", "tiktok.com", "sid_guard_ads"},
	{"facebook", "facebook.com", "c_user"},
}

func detectLogins(profile string) map[string]bool {
	out := map[string]bool{"google": false, "youtube": false, "chatgpt": false, "tiktok": false, "facebook": false}
	src := filepath.Join(profile, "cookies.sqlite")
	if _, err := os.Stat(src); err != nil {
		return out
	}
	tmp, err := os.MkdirTemp("", "sc-jar")
	if err != nil {
		return out
	}
	defer os.RemoveAll(tmp)
	for _, suf := range []string{"", "-wal"} {
		copyFile(src+suf, filepath.Join(tmp, "c.sqlite"+suf))
	}
	db, err := sql.Open("sqlite", "file:"+filepath.Join(tmp, "c.sqlite"))
	if err != nil {
		return out
	}
	defer db.Close()
	rows, err := db.Query(`SELECT host, name FROM moz_cookies WHERE expiry > strftime('%s','now') OR expiry > 1e12`)
	if err != nil {
		return out
	}
	defer rows.Close()
	for rows.Next() {
		var host, name string
		if rows.Scan(&host, &name) != nil {
			continue
		}
		for _, c := range loginCookies {
			if cookieMatches(name, c.Name) && strings.HasSuffix(strings.TrimPrefix(host, "."), c.Host) {
				out[c.Provider] = true
			}
		}
	}
	return out
}

func copyFile(src, dst string) {
	in, err := os.Open(src)
	if err != nil {
		return
	}
	defer in.Close()
	o, err := os.Create(dst)
	if err != nil {
		return
	}
	defer o.Close()
	_, _ = io.Copy(o, in)
}

// cookieMatches also accepts a chunked cookie: ChatGPT splits its large session
// token into "<name>.0", "<name>.1" (captured 2026-11-08), and an exact match
// reported a signed-in account as signed out.
func cookieMatches(have, want string) bool {
	if have == want {
		return true
	}
	rest, ok := strings.CutPrefix(have, want+".")
	return ok && rest != "" && strings.Trim(rest, "0123456789") == ""
}
