package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"syscall"
	"time"
)

const gwHelp = `sc gw — the gateway (YouTube Studio, Meta Business Suite, Flow, Gemini, ChatGPT)

  sc gw up | down | status         start/stop the local gateway (gateway/, port 8010), check health
  sc gw routes [filter]            every route, from the gateway's own OpenAPI
  sc gw schema <METHOD> <path>     the request body and parameters a route takes
  sc gw GET <path>                 any route; prints JSON
  sc gw POST <path> '<json>'|@file.json
  sc gw DELETE <path>
  sc gw wait <job-path> [timeout]  poll a job until completed/failed (default 2h)
  sc gw put <local-file>           make a local file usable as a route input -> prints /files/sc/<name>
  sc gw fetch <path> <out-file>    download an asset the gateway produced
  sc gw signin <name>              open Firefox on your desktop for a new/existing account profile
                                   (gateway/var/accounts/<name>); sign in to Google, Facebook, ChatGPT,
                                   close the window — the gateway restarts and uses the session
  sc gw accounts                   every account each provider sees, signed in or not
  sc gw remove <name>              delete one account profile
  sc gw reset                      clean start: stop, delete all gateway data
  sc gw restart                    restart after changing gateway code or adding an account
`

func gwBase() string { return strings.TrimRight(envOr("SC_GATEWAY", "http://127.0.0.1:8010"), "/") }

func gwKey(root string) string {
	if k := os.Getenv("WRAPPER_API_KEY"); k != "" {
		return k
	}
	return dotenv(filepath.Join(root, "gateway", ".env"))["WRAPPER_API_KEY"]
}

func dotenv(path string) map[string]string {
	out := map[string]string{}
	f, err := os.Open(path)
	if err != nil {
		return out
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		l := strings.TrimSpace(sc.Text())
		if l == "" || strings.HasPrefix(l, "#") {
			continue
		}
		if k, v, ok := strings.Cut(l, "="); ok {
			out[strings.TrimSpace(k)] = strings.Trim(strings.TrimSpace(v), `"'`)
		}
	}
	return out
}

func cmdGateway(root string, args []string) error {
	if len(args) == 0 || args[0] == "help" {
		fmt.Print(gwHelp)
		return nil
	}
	verb := strings.ToUpper(args[0])
	if args[0] == "put" { // the file command, not the HTTP verb ("PUT") that ToUpper would turn it into
		verb = ""
	}
	switch verb {
	case "GET", "POST", "PUT", "PATCH", "DELETE":
		var body []byte
		if len(args) > 2 {
			b, err := readArg(args[2])
			if err != nil {
				return err
			}
			body = b
		}
		if len(args) < 2 {
			return fmt.Errorf("usage: sc gw %s <path> [json]", args[0])
		}
		out, code, err := gwDo(root, strings.ToUpper(args[0]), args[1], body)
		if err != nil {
			return err
		}
		printBody(out)
		if code >= 400 {
			return fmt.Errorf("HTTP %d", code)
		}
		return nil
	}
	switch args[0] {
	case "up":
		return gwUp(root)
	case "down":
		return gwDown(root)
	case "status":
		return gwStatus(root)
	case "routes":
		f := ""
		if len(args) > 1 {
			f = args[1]
		}
		return gwRoutes(root, f)
	case "schema":
		if len(args) < 3 {
			return fmt.Errorf("usage: sc gw schema <METHOD> <path>")
		}
		return gwSchema(root, strings.ToLower(args[1]), args[2])
	case "wait":
		if len(args) < 2 {
			return fmt.Errorf("usage: sc gw wait <job-path> [timeout]")
		}
		timeout := 2 * time.Hour
		if len(args) > 2 {
			if d, err := time.ParseDuration(args[2]); err == nil {
				timeout = d
			}
		}
		return gwWait(root, args[1], timeout)
	case "put":
		if len(args) < 2 {
			return fmt.Errorf("usage: sc gw put <file>")
		}
		return gwPut(root, args[1])
	case "fetch":
		if len(args) < 3 {
			return fmt.Errorf("usage: sc gw fetch <path> <out>")
		}
		return gwFetch(root, args[1], args[2])
	case "signin":
		if len(args) < 2 {
			return fmt.Errorf("usage: sc gw signin <name>   (lowercase, e.g. google-main)")
		}
		return gwSignin(root, args[1], true)
	case "restart":
		_ = gwDown(root)
		time.Sleep(2 * time.Second)
		return gwUp(root)
	case "reset":
		return gwReset(root)
	case "remove":
		if len(args) < 2 {
			return fmt.Errorf("usage: sc gw remove <name>")
		}
		return gwRemove(root, args[1])
	case "accounts":
		printJSON(gwAccounts(root))
		return nil
	}
	return fmt.Errorf("unknown: sc gw %s (sc gw help)", args[0])
}

func readArg(a string) ([]byte, error) {
	if a == "-" {
		return io.ReadAll(os.Stdin)
	}
	if strings.HasPrefix(a, "@") {
		return os.ReadFile(a[1:])
	}
	return []byte(a), nil
}

func gwDo(root, method, path string, body []byte) ([]byte, int, error) {
	if !strings.HasPrefix(path, "/") {
		path = "/" + path
	}
	var rd io.Reader
	if body != nil {
		rd = bytes.NewReader(body)
	}
	req, err := http.NewRequest(method, gwBase()+path, rd)
	if err != nil {
		return nil, 0, err
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if k := gwKey(root); k != "" {
		req.Header.Set("x-api-key", k)
	}
	// Studio and Flow reads drive a browser; minutes are normal.
	client := &http.Client{Timeout: 20 * time.Minute}
	resp, err := client.Do(req)
	if err != nil {
		return nil, 0, fmt.Errorf("gateway unreachable at %s (sc gw up?): %w", gwBase(), err)
	}
	defer resp.Body.Close()
	out, err := io.ReadAll(resp.Body)
	return out, resp.StatusCode, err
}

func printBody(b []byte) {
	var v any
	if json.Unmarshal(b, &v) == nil {
		printJSON(v)
		return
	}
	os.Stdout.Write(b)
	fmt.Println()
}

// gwWait polls a job until it reaches a terminal state. The gateway's jobs
// say queued/running, then completed, failed, timed_out or cancelled.
func gwWait(root, path string, timeout time.Duration) error {
	deadline := time.Now().Add(timeout)
	last := ""
	for {
		out, code, err := gwDo(root, "GET", path, nil)
		if err != nil {
			return err
		}
		if code == 404 {
			return fmt.Errorf("job %s is gone (the gateway restarted?) — submit again", path)
		}
		var j map[string]any
		_ = json.Unmarshal(out, &j)
		status, _ := j["status"].(string)
		if status != last {
			fmt.Fprintf(os.Stderr, "%s %s\n", time.Now().Format("15:04:05"), status)
			last = status
		}
		switch status {
		case "completed", "succeeded", "done", "published", "scheduled":
			printBody(out)
			return nil
		case "failed", "timed_out", "cancelled", "error":
			printBody(out)
			return fmt.Errorf("job ended %s", status)
		}
		if time.Now().After(deadline) {
			printBody(out)
			return fmt.Errorf("still %s after %s", status, timeout)
		}
		time.Sleep(10 * time.Second)
	}
}

func gwOutputDir(root string) string {
	dir := dotenv(filepath.Join(root, "gateway", ".env"))["OUTPUT_DIR"]
	if dir == "" {
		dir = "./var/output"
	}
	if !filepath.IsAbs(dir) {
		dir = filepath.Join(root, "gateway", dir)
	}
	return dir
}

// gwPut copies a local file under the gateway's output directory: routes take
// `/files/<name>` there, which has no size cap (base64 is capped at 32 MB and
// a long video is far larger).
func gwPut(root, file string) error {
	src, err := os.Open(file)
	if err != nil {
		return err
	}
	defer src.Close()
	dir := filepath.Join(gwOutputDir(root), "sc")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	name := time.Now().Format("20060102-150405-") + sanitizeFile(filepath.Base(file))
	dst, err := os.Create(filepath.Join(dir, name))
	if err != nil {
		return err
	}
	defer dst.Close()
	if _, err := io.Copy(dst, src); err != nil {
		return err
	}
	fmt.Println("/files/sc/" + name)
	return nil
}

func sanitizeFile(s string) string {
	ext := filepath.Ext(s)
	return sanitize(strings.TrimSuffix(s, ext)) + ext
}

func gwFetch(root, path, out string) error {
	if strings.HasPrefix(path, "http") {
		path = strings.TrimPrefix(path, gwBase())
	}
	b, code, err := gwDo(root, "GET", path, nil)
	if err != nil {
		return err
	}
	if code >= 400 {
		return fmt.Errorf("HTTP %d: %s", code, oneLine(string(b), 300))
	}
	if err := os.WriteFile(out, b, 0o644); err != nil {
		return err
	}
	fmt.Printf("%s (%d bytes)\n", out, len(b))
	return nil
}

func gwStatus(root string) error {
	for _, w := range []string{"youtube", "facebook", "flow", "gemini", "chatgpt"} {
		b, code, err := gwDo(root, "GET", "/"+w+"/health", nil)
		if err != nil {
			return err
		}
		fmt.Printf("%-9s %d  %s\n", w, code, oneLine(string(b), 160))
	}
	return nil
}

func gwPidFile(root string) string { return filepath.Join(root, ".sc", "gateway.pid") }

// gwPidIsGateway reports whether pid's command line is the gateway (run.sh, or
// `uv run homelab-gateway` after it execs). Without /proc it keeps the old answer.
func gwPidIsGateway(pid int) bool {
	b, err := os.ReadFile(fmt.Sprintf("/proc/%d/cmdline", pid))
	if err != nil {
		return true
	}
	return strings.Contains(string(b), "gateway")
}

func gwUp(root string) error {
	if b, err := os.ReadFile(gwPidFile(root)); err == nil {
		var pid int
		fmt.Sscan(string(b), &pid)
		// A pid file from before a reboot can name a pid now reused by another process,
		// so trust it only if that process is really the gateway (seen 2026-12-17).
		if processAlive(pid) && gwPidIsGateway(pid) {
			fmt.Println("gateway already running, pid", pid)
			return nil
		}
		os.Remove(gwPidFile(root))
	}
	gw := filepath.Join(root, "gateway")
	if _, err := os.Stat(filepath.Join(gw, ".env")); err != nil {
		return fmt.Errorf("gateway/.env missing — copy gateway/.env.example and set WRAPPER_API_KEY")
	}
	_ = os.MkdirAll(filepath.Join(root, ".sc"), 0o755)
	logf, err := os.OpenFile(filepath.Join(root, ".sc", "gateway.log"), os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o644)
	if err != nil {
		return err
	}
	port := strings.TrimPrefix(gwBase()[strings.LastIndex(gwBase(), ":")+1:], "/")
	cmd := exec.Command(filepath.Join(gw, "run.sh"), "--port", port)
	cmd.Dir = gw
	// The gateway's code reads several settings straight from the environment
	// (FIREFOX_PROFILE_ROOTS, FIREFOX_DESKTOP_PROFILES), not from .env, so export it.
	cmd.Env = os.Environ()
	for k, v := range dotenv(filepath.Join(gw, ".env")) {
		cmd.Env = append(cmd.Env, k+"="+v)
	}
	cmd.Stdout, cmd.Stderr = logf, logf
	cmd.SysProcAttr = &syscall.SysProcAttr{Setsid: true}
	if err := cmd.Start(); err != nil {
		return err
	}
	_ = os.WriteFile(gwPidFile(root), []byte(fmt.Sprint(cmd.Process.Pid)), 0o644)
	fmt.Printf("gateway starting, pid %d, %s (log .sc/gateway.log)\n", cmd.Process.Pid, gwBase())
	for i := 0; i < 60; i++ {
		time.Sleep(2 * time.Second)
		if _, code, err := gwDo(root, "GET", "/youtube/health", nil); err == nil && code < 500 {
			fmt.Println("up")
			return nil
		}
	}
	return fmt.Errorf("not answering after 2 min — see .sc/gateway.log")
}

func gwDown(root string) error {
	b, err := os.ReadFile(gwPidFile(root))
	if err != nil {
		return fmt.Errorf("no gateway pid file")
	}
	var pid int
	fmt.Sscan(string(b), &pid)
	_ = syscall.Kill(-pid, syscall.SIGTERM)
	os.Remove(gwPidFile(root))
	time.Sleep(2 * time.Second)
	n := closeGatewayBrowsers()
	fmt.Println("stopped", pid, "and", n, "gateway browsers")
	return nil
}

// closeGatewayBrowsers ends the headless Firefoxes the gateway started. They run
// on throwaway profiles under /dev/shm/nova-* and are reparented when the
// gateway exits, so stopping the gateway alone leaves them holding memory.
func closeGatewayBrowsers() int {
	procs, _ := filepath.Glob("/proc/[0-9]*/cmdline")
	n := 0
	for _, c := range procs {
		b, err := os.ReadFile(c)
		if err != nil || !strings.Contains(string(b), "/dev/shm/nova-") || !strings.Contains(string(b), "firefox") {
			continue
		}
		var pid int
		fmt.Sscan(filepath.Base(filepath.Dir(c)), &pid)
		if syscall.Kill(pid, syscall.SIGTERM) == nil {
			n++
		}
	}
	return n
}

// gwReset is the clean start: gateway stopped, every account, session, output
// and state file under gateway/var deleted, an empty accounts folder left.
func gwReset(root string) error {
	if gatewayUp(root) {
		_ = gwDown(root)
	}
	closeGatewayBrowsers()
	v := filepath.Join(root, "gateway", "var")
	if err := os.RemoveAll(v); err != nil {
		return err
	}
	fmt.Println("gateway data removed:", v)
	return os.MkdirAll(filepath.Join(v, "accounts"), 0o700)
}

type openapiDoc struct {
	Paths      map[string]map[string]json.RawMessage `json:"paths"`
	Components struct {
		Schemas map[string]json.RawMessage `json:"schemas"`
	} `json:"components"`
}

func loadOpenAPI(root string) (*openapiDoc, error) {
	// Prefer the live document; fall back to the copy run.sh refreshes.
	b, code, err := gwDo(root, "GET", "/openapi.json", nil)
	if err != nil || code != 200 {
		b, err = os.ReadFile(filepath.Join(root, "gateway", "openapi.json"))
		if err != nil {
			return nil, err
		}
	}
	var d openapiDoc
	return &d, json.Unmarshal(b, &d)
}

func gwRoutes(root, filter string) error {
	d, err := loadOpenAPI(root)
	if err != nil {
		return err
	}
	var lines []string
	for p, ops := range d.Paths {
		if strings.Contains(p, "/admin/") && !strings.Contains(filter, "admin") {
			continue
		}
		for m, raw := range ops {
			var op struct {
				Summary string `json:"summary"`
			}
			_ = json.Unmarshal(raw, &op)
			l := fmt.Sprintf("%-6s %-58s %s", strings.ToUpper(m), p, op.Summary)
			if filter == "" || strings.Contains(strings.ToLower(l), strings.ToLower(filter)) {
				lines = append(lines, l)
			}
		}
	}
	sort.Strings(lines)
	fmt.Println(strings.Join(lines, "\n"))
	return nil
}

// gwSchema prints a route's parameters and body with every $ref inlined, so
// Claude learns a request's shape from the gateway itself rather than from a
// stale note.
func gwSchema(root, method, path string) error {
	d, err := loadOpenAPI(root)
	if err != nil {
		return err
	}
	ops, ok := d.Paths[path]
	if !ok {
		return fmt.Errorf("no route %s (sc gw routes)", path)
	}
	raw, ok := ops[method]
	if !ok {
		return fmt.Errorf("%s has no %s", path, strings.ToUpper(method))
	}
	var op any
	_ = json.Unmarshal(raw, &op)
	printJSON(inline(op, d, 0))
	return nil
}

func inline(v any, d *openapiDoc, depth int) any {
	if depth > 12 {
		return v
	}
	switch x := v.(type) {
	case map[string]any:
		if ref, ok := x["$ref"].(string); ok {
			name := ref[strings.LastIndex(ref, "/")+1:]
			var s any
			_ = json.Unmarshal(d.Components.Schemas[name], &s)
			return inline(s, d, depth+1)
		}
		out := map[string]any{}
		for k, val := range x {
			if k == "responses" {
				continue
			}
			out[k] = inline(val, d, depth+1)
		}
		return out
	case []any:
		for i := range x {
			x[i] = inline(x[i], d, depth+1)
		}
	}
	return v
}

// Sign-in pages opened in a new account's Firefox: one Google login serves
// Flow, Gemini and YouTube Studio; Facebook and ChatGPT are separate.
var signinPages = []string{
	"https://accounts.google.com/ServiceLogin?continue=https://studio.youtube.com",
	"https://studio.youtube.com/",
	"https://labs.google/fx/tools/flow",
	"https://gemini.google.com/app",
	"https://business.facebook.com/",
	"https://chatgpt.com/",
	"https://ads.tiktok.com/creative/creativestudio/",
}

const firstRunPrefs = `user_pref("browser.shell.checkDefaultBrowser", false);
user_pref("browser.startup.homepage_override.mstone", "ignore");
user_pref("browser.aboutwelcome.enabled", false);
user_pref("datareporting.policy.dataSubmissionPolicyBypassNotification", true);
user_pref("browser.sessionstore.resume_from_crash", false);
user_pref("app.update.enabled", false);
user_pref("signon.rememberSignons", false);
user_pref("privacy.sanitize.sanitizeOnShutdown", false);
user_pref("privacy.clearOnShutdown.cookies", false);
user_pref("privacy.clearOnShutdown_v2.cookiesAndStorage", false);
user_pref("network.cookie.lifetimePolicy", 0);
user_pref("browser.privatebrowsing.autostart", false);
user_pref("network.cookie.cookieBehavior", 5);
user_pref("extensions.autoDisableScopes", 0);
user_pref("extensions.enabledScopes", 15);
user_pref("extensions.update.enabled", true);
`

var (
	signinMu      sync.Mutex
	signinOpenSet = map[string]bool{}
)

func signinOpen(name string) bool {
	signinMu.Lock()
	defer signinMu.Unlock()
	return signinOpenSet[name]
}

var accountName = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,40}$`)

// gwSignin opens the machine's own Firefox (stock: Google refuses automated
// builds) on a profile under gateway/var/accounts, which FIREFOX_PROFILE_ROOTS
// names, so the gateway discovers it. When the window closes the cookies are
// flushed, and a restart loads a new account (wait=false returns at once and
// restarts in the background — the UI's path).
func gwSignin(root, name string, wait bool) error {
	if !accountName.MatchString(name) {
		return fmt.Errorf("account name must be lowercase letters, digits and dashes")
	}
	ff, err := exec.LookPath("firefox")
	if err != nil {
		return fmt.Errorf("firefox is not installed")
	}
	dir := filepath.Join(root, "gateway", "var", "accounts", name)
	fresh := !isDir(dir)
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	// Always (re)write the prefs: they are what keeps a login across restarts.
	_ = fresh
	// Extensions (none today; Browsec was removed 2026-11-09): installed, pinned to the toolbar, and switched
	// off before every open.
	exts := installExtensions(root, dir)
	_ = os.WriteFile(filepath.Join(dir, "user.js"), []byte(firstRunPrefs+toolbarPrefs(exts)), 0o600)
	resetExtensionState(dir, exts)
	cmd := exec.Command(ff, append([]string{"--no-remote", "--new-instance", "--profile", dir}, signinPages...)...)
	cmd.Env = os.Environ()
	if err := cmd.Start(); err != nil {
		return err
	}
	signinMu.Lock()
	signinOpenSet[name] = true
	signinMu.Unlock()
	fmt.Printf("Firefox is open on account %q. Sign in to every site you want this account to serve, then close the window.\n", name)
	done := func() {
		_ = cmd.Wait()
		signinMu.Lock()
		delete(signinOpenSet, name)
		signinMu.Unlock()
		resetExtensionState(dir, exts) // off again the moment the window closes
		fmt.Printf("detected sign-ins: %v\n", detectLogins(dir))
		fmt.Println("window closed — the gateway restarts to load the session once no job is running")
		gwRestartWhenIdle(root, "sign-in closed for "+name)
	}
	if wait {
		done()
	} else {
		go done()
	}
	return nil
}

// activeRuns reports how many super-claude runs are going (set by the daemon).
// A run may be between two gateway calls - an image just made, the next not yet
// asked - which the gateway's own snapshot cannot see.
var activeRuns = func() int { return 0 }

// gwRestartWhenIdle restarts the gateway so it loads a changed account roster,
// but only once nothing is in flight: a restart drops every queued or running
// job (Flow renders still bill their credits, YouTube writes are lost). It needs
// no super-claude run going AND /admin/idle idle (memory pressure aside, which a
// restart relieves) three checks in a row, 30 s apart - one snapshot passed in
// the gap between two image requests and killed a run (2026-11-09 00:25). After
// 3 h it settles for the gateway alone; it never restarts over a busy gateway
// unless that has lasted 6 h.
func gwRestartWhenIdle(root, why string) {
	start, calm := time.Now(), 0
	for calm < 3 && time.Since(start) < 6*time.Hour {
		busy := []string{}
		if n := activeRuns(); n > 0 && time.Since(start) < 3*time.Hour {
			busy = append(busy, fmt.Sprintf("%d super-claude run(s) going", n))
		}
		b, code, err := gwDo(root, "GET", "/admin/idle", nil)
		if err != nil || code != 200 {
			if len(busy) == 0 {
				break // gateway down or old, and no run to protect
			}
		} else {
			var v struct {
				Reasons []string `json:"reasons"`
			}
			_ = json.Unmarshal(b, &v)
			for _, r := range v.Reasons {
				if !strings.HasPrefix(r, "memory at") {
					busy = append(busy, r)
				}
			}
		}
		if len(busy) == 0 {
			calm++
		} else {
			calm = 0
			log.Printf("gateway restart (%s) waits: %s", why, strings.Join(busy, "; "))
		}
		if calm < 3 {
			time.Sleep(30 * time.Second)
		}
	}
	log.Printf("restarting the gateway: %s", why)
	_ = gwDown(root)
	time.Sleep(2 * time.Second)
	_ = gwUp(root)
}

// gwAccounts collects each provider's own view of its accounts from /health.
func gwAccounts(root string) map[string]any {
	out := map[string]any{}
	for _, w := range []string{"youtube", "facebook", "flow", "gemini", "chatgpt", "qwen", "tiktok-ads"} {
		b, code, err := gwDo(root, "GET", "/"+w+"/health", nil)
		if err != nil {
			out[w] = map[string]any{"status": "down", "error": err.Error()}
			continue
		}
		var v map[string]any
		if json.Unmarshal(b, &v) != nil {
			v = map[string]any{"raw": oneLine(string(b), 300)}
		}
		v["http"] = code
		out[w] = v
	}
	return out
}

// gwRemove deletes one gateway account profile and restarts the gateway so no
// wrapper keeps serving it.
func gwRemove(root, name string) error {
	if !accountName.MatchString(name) {
		return fmt.Errorf("bad account name")
	}
	if signinOpen(name) {
		return fmt.Errorf("close its sign-in window first")
	}
	dir := filepath.Join(root, "gateway", "var", "accounts", name)
	if !isDir(dir) {
		return fmt.Errorf("no account %q", name)
	}
	if err := os.RemoveAll(dir); err != nil {
		return err
	}
	go gwRestartWhenIdle(root, "account "+name+" removed")
	return nil
}

// adoptSignins re-attaches to sign-in windows that were opened before this
// daemon started (a restart, an upgrade): it marks them open and, when each
// closes, does what the original launcher would have — reset the extensions
// and restart the gateway so it loads the session.
func adoptSignins(root string) {
	base := filepath.Join(root, "gateway", "var", "accounts") + "/"
	procs, _ := filepath.Glob("/proc/[0-9]*/cmdline")
	for _, c := range procs {
		b, err := os.ReadFile(c)
		if err != nil {
			continue
		}
		args := strings.Split(string(b), "\x00")
		if len(args) == 0 || !strings.Contains(args[0], "firefox") {
			continue
		}
		for i, a := range args {
			if a != "--profile" || i+1 >= len(args) || !strings.HasPrefix(args[i+1], base) {
				continue
			}
			name := strings.Trim(strings.TrimPrefix(args[i+1], base), "/")
			if !accountName.MatchString(name) || !isDir(filepath.Join(base, name)) || signinOpen(name) {
				continue
			}
			var pid int
			fmt.Sscan(filepath.Base(filepath.Dir(c)), &pid)
			if !ownFirefox(pid) {
				continue
			}
			signinMu.Lock()
			signinOpenSet[name] = true
			signinMu.Unlock()
			log.Printf("re-attached to the open sign-in window for %q (pid %d)", name, pid)
			go func(name string, pid int) {
				for processAlive(pid) {
					time.Sleep(3 * time.Second)
				}
				signinMu.Lock()
				delete(signinOpenSet, name)
				signinMu.Unlock()
				dir := filepath.Join(root, "gateway", "var", "accounts", name)
				resetExtensionState(dir, installExtensions(root, dir))
				log.Printf("sign-in window for %q closed: %v", name, detectLogins(dir))
				gwRestartWhenIdle(root, "sign-in closed for "+name)
			}(name, pid)
		}
	}
}

// ownFirefox: the process runs as this user and its executable really is
// Firefox (argv[0] is just text any process can set).
func ownFirefox(pid int) bool {
	var st syscall.Stat_t
	if syscall.Stat(fmt.Sprintf("/proc/%d", pid), &st) != nil || int(st.Uid) != os.Getuid() {
		return false
	}
	exe, err := os.Readlink(fmt.Sprintf("/proc/%d/exe", pid))
	if err != nil {
		return false
	}
	b := filepath.Base(strings.TrimSuffix(exe, " (deleted)"))
	return b == "firefox" || b == "firefox-bin" || b == "firefox-esr"
}
