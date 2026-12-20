package main

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"
)

// preamble is what every unattended run is told before its task. Short on
// purpose: the store, the channel folders and the goals carry the rest, and
// Claude reads only what the task points it at.
func preamble(root string, r *Run, t Task) string {
	var b strings.Builder
	fmt.Fprintf(&b, "You are super-claude, running unattended. Task: %s · run %s · attempt %d · %s.\n",
		r.Task, r.ID, r.Attempt, time.Now().Format("Mon 2006-01-02 15:04 MST"))
	fmt.Fprintf(&b, "Root: %s (read CLAUDE.md there if you have not). Working dir: %s.\n", root, r.Cwd)
	b.WriteString(`Rules for an unattended run:
- No one is watching. Never call AskUserQuestion. If you need the operator, write inbox/<short-id>.md
  (frontmatter: from, goal, kind: question|approval, then the question and the options) and carry on
  with whatever does not depend on the answer; the next run reads inbox answers first.
- Capabilities are skills (.claude/skills) and tools (sc tools, sc gw). Prefer an existing skill; if you
  solve something new and reusable, make it a skill (skill-new).
- Finish with a retro: if a skill or tool fell short, fix its SKILL.md or append to its LEARNINGS.md now.
- Your last message is the run's summary: 1-3 lines, what was done and what is next.
`)
	if t.Goal != "" {
		fmt.Fprintf(&b, "- This task serves goal goals/%s/. Read its GOAL.md and plan.md first; append a dated line to its progress.md before you finish.\n", t.Goal)
	}
	return b.String()
}

func runDir(root, id string) string { return filepath.Join(root, "runs", id) }

// execute runs one claimed run to completion and records the outcome.
func execute(root string, st *Store, r Run) string {
	t, terr := findTask(root, r.Task)
	if terr != nil && r.Prompt == "" {
		st.Finish(r.ID, "failed", terr.Error(), 0, 0)
		return "failed"
	}
	prompt := r.Prompt
	if prompt == "" {
		prompt = t.Prompt
	}
	dir := runDir(root, r.ID)
	_ = os.MkdirAll(dir, 0o755)
	full := preamble(root, &r, t) + "\n---\n\n" + prompt
	_ = os.WriteFile(filepath.Join(dir, "prompt.md"), []byte(full), 0o644)

	ctx, cancel := context.WithTimeout(context.Background(), t.TimeoutDur())
	defer cancel()
	args := []string{"-p", "--output-format", "stream-json", "--verbose"}
	if mode := envOr("SC_PERMISSION_MODE", "acceptEdits"); mode != "" {
		args = append(args, "--permission-mode", mode)
	}
	if t.Model != "" {
		args = append(args, "--model", t.Model)
	}
	cmd := exec.CommandContext(ctx, envOr("SC_CLAUDE", "claude"), args...)
	cmd.Dir = r.Cwd
	cmd.Stdin = strings.NewReader(full)
	cmd.Env = append(os.Environ(), "SC_ROOT="+root, "SC_RUN_ID="+r.ID, "SC_TASK="+r.Task)
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	// Kill the whole process group on timeout: claude starts renderers,
	// browsers and ffmpeg, and an orphaned render holds the CPU for hours.
	cmd.Cancel = func() error { return syscall.Kill(-cmd.Process.Pid, syscall.SIGTERM) }
	cmd.WaitDelay = 30 * time.Second

	logf, _ := os.Create(filepath.Join(dir, "log.jsonl"))
	errf, _ := os.Create(filepath.Join(dir, "stderr.log"))
	defer logf.Close()
	defer errf.Close()
	cmd.Stderr = errf
	out, _ := cmd.StdoutPipe()
	if err := cmd.Start(); err != nil {
		st.Finish(r.ID, "failed", "could not start claude: "+err.Error(), 0, 0)
		return "failed"
	}
	st.SetPID(r.ID, cmd.Process.Pid)

	res := readStream(out, logf)
	werr := cmd.Wait()
	status := "ok"
	summary := res.text
	switch {
	case ctx.Err() == context.DeadlineExceeded:
		status = "timeout"
		summary = "timed out after " + t.TimeoutDur().String() + ". " + summary
	case res.isError || werr != nil:
		status = "failed"
		if summary == "" && werr != nil {
			summary = werr.Error() + " " + tail(filepath.Join(dir, "stderr.log"), 400)
		}
	}
	_ = os.WriteFile(filepath.Join(dir, "summary.md"), []byte(summary+"\n"), 0o644)
	st.Finish(r.ID, status, oneLine(summary, 600), res.cost, res.turns)
	return status
}

type streamResult struct {
	text    string
	cost    float64
	turns   int
	isError bool
}

// readStream copies claude's stream-json to the log and keeps the final
// result event, which carries the summary, cost and turn count.
func readStream(r io.Reader, log io.Writer) streamResult {
	var res streamResult
	sc := bufio.NewScanner(r)
	sc.Buffer(make([]byte, 1<<20), 64<<20)
	for sc.Scan() {
		line := sc.Bytes()
		_, _ = log.Write(append(line, '\n'))
		var ev struct {
			Type    string  `json:"type"`
			Result  string  `json:"result"`
			Cost    float64 `json:"total_cost_usd"`
			Turns   int     `json:"num_turns"`
			IsError bool    `json:"is_error"`
		}
		if json.Unmarshal(line, &ev) == nil && ev.Type == "result" {
			res = streamResult{ev.Result, ev.Cost, ev.Turns, ev.IsError}
		}
	}
	return res
}

func envOr(k, def string) string {
	if v, ok := os.LookupEnv(k); ok {
		return v
	}
	return def
}

func oneLine(s string, n int) string {
	s = strings.Join(strings.Fields(s), " ")
	if len(s) > n {
		return s[:n] + "…"
	}
	return s
}

func tail(path string, n int) string {
	b, _ := os.ReadFile(path)
	if len(b) > n {
		b = b[len(b)-n:]
	}
	return string(b)
}

// enqueue writes a queued run; the daemon's dispatcher picks it up.
func enqueue(root string, st *Store, t Task, trigger string, attempt int, notBefore time.Time) (Run, error) {
	cwd := root
	if t.Cwd != "" {
		cwd = filepath.Join(root, t.Cwd)
	}
	r := Run{ID: newRunID(t.Name), Task: t.Name, Status: "queued", Trigger: trigger, Attempt: attempt,
		Lane: t.LaneName(), Cwd: cwd, QueuedAt: notBefore.Unix()}
	if attempt > 1 {
		r.ID += fmt.Sprintf("-a%d", attempt)
	}
	return r, st.Insert(&r)
}

func cmdRun(root string, args []string) error {
	if len(args) == 0 {
		return fmt.Errorf("usage: sc run <task> [--wait]")
	}
	t, err := findTask(root, args[0])
	if err != nil {
		return err
	}
	st, err := openStore(root)
	if err != nil {
		return err
	}
	r, err := enqueue(root, st, t, "manual", 1, time.Now())
	if err != nil {
		return err
	}
	wait := len(args) > 1 && args[1] == "--wait"
	if daemonAlive(root) && !wait {
		fmt.Println("queued", r.ID)
		return nil
	}
	if !st.Claim(r.ID, os.Getpid()) {
		return fmt.Errorf("run %s was taken by the daemon", r.ID)
	}
	fmt.Println("running", r.ID, "(log: runs/"+r.ID+"/log.jsonl)")
	status := execute(root, st, r)
	got, _ := st.Get(r.ID)
	fmt.Printf("%s: %s\n", status, got.Summary)
	return nil
}

// cmdAsk is a one-off prompt recorded like a task, so even ad-hoc work shows
// in the UI and its history.
func cmdAsk(root string, args []string) error {
	cwd := root
	var parts []string
	for i := 0; i < len(args); i++ {
		if args[i] == "--cwd" && i+1 < len(args) {
			cwd, _ = filepath.Abs(args[i+1])
			i++
			continue
		}
		parts = append(parts, args[i])
	}
	prompt := strings.Join(parts, " ")
	if prompt == "" {
		return fmt.Errorf(`usage: sc ask "<prompt>"`)
	}
	st, err := openStore(root)
	if err != nil {
		return err
	}
	r := Run{ID: newRunID("ask"), Task: "ask", Status: "queued", Trigger: "manual", Attempt: 1,
		Lane: "light", Cwd: cwd, Prompt: prompt, QueuedAt: time.Now().Unix()}
	if err := st.Insert(&r); err != nil {
		return err
	}
	if daemonAlive(root) {
		fmt.Println("queued", r.ID)
		return nil
	}
	st.Claim(r.ID, os.Getpid())
	status := execute(root, st, r)
	got, _ := st.Get(r.ID)
	fmt.Printf("%s: %s\n", status, got.Summary)
	return nil
}

func cmdRuns(root string, args []string) error {
	st, err := openStore(root)
	if err != nil {
		return err
	}
	n := 20
	if len(args) > 0 {
		fmt.Sscan(args[0], &n)
	}
	for _, r := range st.Recent(n) {
		dur := ""
		if r.EndedAt > 0 && r.StartedAt > 0 {
			dur = (time.Duration(r.EndedAt-r.StartedAt) * time.Second).String()
		}
		fmt.Printf("%-44s %-11s %-8s $%.2f  %s\n", r.ID, r.Status, dur, r.CostUSD, oneLine(r.Summary, 80))
	}
	return nil
}

// cmdLog renders a run's stream as readable text: assistant prose and the
// tools it called, which is what a person wants when a run went wrong.
func cmdLog(root string, args []string) error {
	if len(args) == 0 {
		return fmt.Errorf("usage: sc log <run-id>")
	}
	f, err := os.Open(filepath.Join(runDir(root, args[0]), "log.jsonl"))
	if err != nil {
		return err
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	sc.Buffer(make([]byte, 1<<20), 64<<20)
	for sc.Scan() {
		if s := renderEvent(sc.Bytes()); s != "" {
			fmt.Println(s)
		}
	}
	return nil
}

func renderEvent(line []byte) string {
	var ev struct {
		Type    string `json:"type"`
		Result  string `json:"result"`
		Message struct {
			Content []struct {
				Type  string          `json:"type"`
				Text  string          `json:"text"`
				Name  string          `json:"name"`
				Input json.RawMessage `json:"input"`
			} `json:"content"`
		} `json:"message"`
	}
	if json.Unmarshal(line, &ev) != nil {
		return ""
	}
	switch ev.Type {
	case "assistant":
		var parts []string
		for _, c := range ev.Message.Content {
			switch c.Type {
			case "text":
				parts = append(parts, c.Text)
			case "tool_use":
				parts = append(parts, "→ "+c.Name+" "+oneLine(string(c.Input), 200))
			}
		}
		return strings.Join(parts, "\n")
	case "result":
		return "■ " + ev.Result
	}
	return ""
}
