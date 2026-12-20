package main

import "testing"

func TestSafeLink(t *testing.T) {
	for raw, want := range map[string]string{
		"https://www.youtube.com/@MythChannel": "https://www.youtube.com/@MythChannel",
		"https://youtube.com/channel/UCx":           "https://youtube.com/channel/UCx",
		"javascript:alert(1)":                       "",
		"http://www.youtube.com/@x":                 "",
		"https://evilyoutube.com/x":                 "",
		"https://youtube.com.evil.net/x":            "",
	} {
		if got := safeLink(raw, "youtube.com"); got != want {
			t.Errorf("safeLink(%q) = %q, want %q", raw, got, want)
		}
	}
}
