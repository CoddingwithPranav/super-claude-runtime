package main

import (
	"archive/zip"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

// Extensions for the sign-in windows live in gateway/var/extensions/*.xpi
// (signed builds from addons.mozilla.org). Each is installed into an account's
// profile and starts OFF every time: its stored state is wiped before the
// window opens and again after it closes, so a VPN the operator switched on
// never stays on — not in the next window, and never in the gateway, which
// runs no extensions at all.

func extensionsDir(root string) string { return filepath.Join(root, "gateway", "extensions") }

// The extensions every sign-in window gets, fetched once from addons.mozilla.org
// (signed builds only). None today: the Browsec VPN was removed on the operator's
// word (2026-11-09, "we don't need it"); installExtensions also takes it out of
// every profile that still has it.
var wantedExtensions = map[string]string{}

func fetchExtensions(root string) {
	_ = os.MkdirAll(extensionsDir(root), 0o755)
	for name, url := range wantedExtensions {
		dst := filepath.Join(extensionsDir(root), name)
		if _, err := os.Stat(dst); err == nil {
			continue
		}
		resp, err := http.Get(url)
		if err != nil || resp.StatusCode != 200 {
			continue
		}
		f, err := os.Create(dst + ".part")
		if err == nil {
			_, err = io.Copy(f, resp.Body)
			f.Close()
			if err == nil && xpiID(dst+".part") != "" {
				_ = os.Rename(dst+".part", dst)
			}
			_ = os.Remove(dst + ".part")
		}
		resp.Body.Close()
	}
}

type xpi struct{ path, id string }

func availableExtensions(root string) []xpi {
	files, _ := filepath.Glob(filepath.Join(extensionsDir(root), "*.xpi"))
	var out []xpi
	for _, f := range files {
		if id := xpiID(f); id != "" {
			out = append(out, xpi{f, id})
		}
	}
	return out
}

func xpiID(path string) string {
	z, err := zip.OpenReader(path)
	if err != nil {
		return ""
	}
	defer z.Close()
	for _, f := range z.File {
		if f.Name != "manifest.json" {
			continue
		}
		r, err := f.Open()
		if err != nil {
			return ""
		}
		defer r.Close()
		var m struct {
			BSS  struct{ Gecko struct{ ID string } } `json:"browser_specific_settings"`
			Apps struct{ Gecko struct{ ID string } } `json:"applications"`
		}
		b, _ := io.ReadAll(r)
		if json.Unmarshal(b, &m) != nil {
			return ""
		}
		if m.BSS.Gecko.ID != "" {
			return m.BSS.Gecko.ID
		}
		return m.Apps.Gecko.ID
	}
	return ""
}

// installExtensions places every available extension in the profile, where
// Firefox loads it (autoDisableScopes=0 in user.js lets it enable itself).
func installExtensions(root, profile string) []string {
	fetchExtensions(root)
	var ids []string
	dst := filepath.Join(profile, "extensions")
	_ = os.MkdirAll(dst, 0o700)
	keep := map[string]bool{}
	for _, x := range availableExtensions(root) {
		copyFile(x.path, filepath.Join(dst, x.id+".xpi"))
		ids = append(ids, x.id)
		keep[x.id+".xpi"] = true
	}
	// An extension no longer offered leaves the profile too, with its state.
	old, _ := filepath.Glob(filepath.Join(dst, "*.xpi"))
	for _, f := range old {
		if !keep[filepath.Base(f)] {
			id := strings.TrimSuffix(filepath.Base(f), ".xpi")
			resetExtensionState(profile, []string{id})
			_ = os.Remove(f)
		}
	}
	return ids
}

var uuidsPref = regexp.MustCompile(`user_pref\("extensions\.webextensions\.uuids",\s*"((?:[^"\\]|\\.)*)"\);`)

// resetExtensionState wipes what an extension remembers (its on/off switch,
// chosen server, and any proxy setting it registered), leaving it installed
// and off.
func resetExtensionState(profile string, ids []string) {
	uuids := map[string]string{}
	if b, err := os.ReadFile(filepath.Join(profile, "prefs.js")); err == nil {
		if m := uuidsPref.FindSubmatch(b); m != nil {
			raw := strings.ReplaceAll(string(m[1]), `\"`, `"`)
			_ = json.Unmarshal([]byte(raw), &uuids)
		}
	}
	for _, id := range ids {
		_ = os.RemoveAll(filepath.Join(profile, "browser-extension-data", id))
		if u := uuids[id]; u != "" {
			dirs, _ := filepath.Glob(filepath.Join(profile, "storage", "default", "moz-extension+++"+u+"*"))
			for _, d := range dirs {
				_ = os.RemoveAll(d)
			}
		}
	}
	// Settings an extension took over (proxy, privacy) persist here across restarts.
	sp := filepath.Join(profile, "extension-settings.json")
	if b, err := os.ReadFile(sp); err == nil {
		var s map[string]any
		if json.Unmarshal(b, &s) == nil {
			for _, v := range s {
				if group, ok := v.(map[string]any); ok {
					for _, id := range ids {
						delete(group, id)
						if pc, ok := group["proxy.config"].(map[string]any); ok {
							delete(pc, id)
						}
					}
				}
			}
			if nb, err := json.Marshal(s); err == nil {
				_ = os.WriteFile(sp, nb, 0o600)
			}
		}
	}
}

var nonWord = regexp.MustCompile(`[^A-Za-z0-9_-]`)

// toolbarPrefs pins each extension's button next to the address bar. Firefox
// otherwise hides a new extension inside the puzzle-piece menu, where nobody
// finds it. Written to user.js, so every sign-in window opens with it in place.
func toolbarPrefs(ids []string) string {
	var widgets []string
	for _, id := range ids {
		widgets = append(widgets, nonWord.ReplaceAllString(id, "_")+"-browser-action")
	}
	nav := []string{"back-button", "forward-button", "stop-reload-button", "customizableui-special-spring1", "urlbar-container", "customizableui-special-spring2"}
	nav = append(nav, widgets...)
	nav = append(nav, "downloads-button", "unified-extensions-button")
	state := map[string]any{
		"placements": map[string]any{
			"widget-overflow-fixed-list": []string{}, "unified-extensions-area": []string{}, "nav-bar": nav,
			"toolbar-menubar": []string{"menubar-items"}, "TabsToolbar": []string{"tabbrowser-tabs", "new-tab-button", "alltabs-button"},
			"vertical-tabs": []string{}, "PersonalToolbar": []string{"personal-bookmarks"},
		},
		"seen": widgets, "dirtyAreaCache": []string{"nav-bar"}, "currentVersion": 25, "newElementCount": 0,
	}
	b, _ := json.Marshal(state)
	q, _ := json.Marshal(string(b)) // a JS string literal of the JSON
	return "user_pref(\"browser.uiCustomization.state\", " + string(q) + ");\n"
}
