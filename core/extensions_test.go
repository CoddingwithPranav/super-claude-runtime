package main

import (
	"os"
	"path/filepath"
	"testing"
)

// The profile layout Firefox 154 writes for an installed extension (captured
// from a headless run with Browsec 4.1.0): prefs.js maps the id to a uuid and
// the extension's storage lives in storage/default/moz-extension+++<uuid>….
func TestResetExtensionStateClearsStoredSwitch(t *testing.T) {
	p := t.TempDir()
	prefs := `user_pref("extensions.webextensions.uuids", "{\"browsec@browsec.com\":\"b5ecb9e9-a284-4de4-9c70-a25831895544\",\"other@x\":\"1111\"}");` + "\n"
	os.WriteFile(filepath.Join(p, "prefs.js"), []byte(prefs), 0o600)
	keep := filepath.Join(p, "storage", "default", "moz-extension+++1111^userContextId=4294967295")
	gone := filepath.Join(p, "storage", "default", "moz-extension+++b5ecb9e9-a284-4de4-9c70-a25831895544^userContextId=4294967295")
	os.MkdirAll(keep, 0o700)
	os.MkdirAll(gone, 0o700)
	os.MkdirAll(filepath.Join(p, "browser-extension-data", "browsec@browsec.com"), 0o700)
	os.WriteFile(filepath.Join(p, "extension-settings.json"),
		[]byte(`{"version":3,"prefs":{"proxy.config":{"browsec@browsec.com":{"enabled":true}}}}`), 0o600)

	resetExtensionState(p, []string{"browsec@browsec.com"})

	if _, err := os.Stat(gone); !os.IsNotExist(err) {
		t.Fatal("Browsec's stored state survived the reset")
	}
	if _, err := os.Stat(keep); err != nil {
		t.Fatal("another extension's storage was removed")
	}
	if _, err := os.Stat(filepath.Join(p, "browser-extension-data", "browsec@browsec.com")); !os.IsNotExist(err) {
		t.Fatal("browser-extension-data survived")
	}
	b, _ := os.ReadFile(filepath.Join(p, "extension-settings.json"))
	if string(b) != `{"prefs":{"proxy.config":{}},"version":3}` {
		t.Fatalf("proxy setting not removed: %s", b)
	}
}

// Cookie names captured from a real ChatGPT sign-in, 2026-11-08.
func TestChunkedSessionCookieCountsAsSignedIn(t *testing.T) {
	want := "__Secure-next-auth.session-token"
	for _, have := range []string{"__Secure-next-auth.session-token", "__Secure-next-auth.session-token.0", "__Secure-next-auth.session-token.1"} {
		if !cookieMatches(have, want) {
			t.Fatalf("%s not recognised", have)
		}
	}
	for _, have := range []string{"__Secure-next-auth.session-token.x", "__Secure-next-auth.callback-url", "SIDCC"} {
		if cookieMatches(have, want) {
			t.Fatalf("%s wrongly matched", have)
		}
	}
	if cookieMatches("SIDCC", "SID") {
		t.Fatal("SIDCC must not count as SID")
	}
}
