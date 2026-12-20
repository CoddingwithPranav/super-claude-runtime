// sc is super-claude's only compiled program. It holds the primitives that
// cannot be prose: running Claude headless, the scheduler, the run history,
// the gateway client and the UI. Everything else — what a task does, how a
// channel grows, how a video is made — is markdown under the root that Claude
// reads and rewrites.
package main

import (
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
)

const usage = `sc — super-claude

  sc goal "<what you want>"       start a goal: Claude interviews you, plans it, schedules its own tasks
  sc goals                        goals and their progress
  sc daemon                       scheduler + runner + UI (http://127.0.0.1:7777)
  sc run <task> [--wait]          run a task now (tasks/<task>.md)
  sc ask "<prompt>" [--cwd dir]   one-off headless Claude run, recorded like a task
  sc tasks                        list tasks, their schedule and next fire time
  sc runs [n]                     recent runs;  sc log <run-id>  prints a run's transcript
  sc skills                       index the skill store (writes skills.json)
  sc inbox [answer <id> <text>]   questions waiting for the operator
  sc gw ...                       the gateway (sc gw help)
  sc <tool> ...                   any folder in tools/ (sc tools lists them)
`

func main() {
	if len(os.Args) < 2 {
		fmt.Print(usage)
		return
	}
	root := findRoot()
	cmd, args := os.Args[1], os.Args[2:]
	var err error
	switch cmd {
	case "help", "-h", "--help":
		fmt.Print(usage)
	case "daemon":
		err = runDaemon(root)
	case "demo":
		err = runDemo(root)
	case "run":
		err = cmdRun(root, args)
	case "ask":
		err = cmdAsk(root, args)
	case "tasks":
		err = cmdTasks(root)
	case "runs":
		err = cmdRuns(root, args)
	case "log":
		err = cmdLog(root, args)
	case "skills":
		err = cmdSkills(root)
	case "inbox":
		err = cmdInbox(root, args)
	case "goal", "goals":
		err = cmdGoal(root, args)
	case "gw":
		err = cmdGateway(root, args)
	case "tools":
		err = cmdTools(root)
	default:
		err = runTool(root, cmd, args)
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "sc:", err)
		os.Exit(1)
	}
}

// findRoot walks up from the working directory to the folder holding tasks/
// and tools/, so `sc` works from inside a channel folder; SC_ROOT overrides.
func findRoot() string {
	if r := os.Getenv("SC_ROOT"); r != "" {
		return r
	}
	dir, _ := os.Getwd()
	for d := dir; ; d = filepath.Dir(d) {
		if isDir(filepath.Join(d, "tasks")) && isDir(filepath.Join(d, "tools")) {
			return d
		}
		if filepath.Dir(d) == d {
			break
		}
	}
	home, _ := os.UserHomeDir()
	return filepath.Join(home, "Documents", "Learning", "supre-claude")
}

func isDir(p string) bool {
	st, err := os.Stat(p)
	return err == nil && st.IsDir()
}

// runTool executes tools/<name>/run with the remaining arguments, replacing
// this process so exit codes, stdin and signals pass straight through. A tool
// is any executable: adding a capability never needs a rebuild of sc.
func runTool(root, name string, args []string) error {
	bin := filepath.Join(root, "tools", name, "run")
	if _, err := os.Stat(bin); err != nil {
		return fmt.Errorf("unknown command or tool %q (sc tools lists them)", name)
	}
	env := append(os.Environ(), "SC_ROOT="+root, "SC_TOOL_DIR="+filepath.Dir(bin))
	return syscall.Exec(bin, append([]string{bin}, args...), env)
}

func cmdTools(root string) error {
	entries, _ := os.ReadDir(filepath.Join(root, "tools"))
	for _, e := range entries {
		if !e.IsDir() {
			continue
		}
		desc := firstLine(filepath.Join(root, "tools", e.Name(), "TOOL.md"))
		fmt.Printf("%-14s %s\n", e.Name(), desc)
	}
	fmt.Printf("%-14s %s\n", "gw", "the gateway: YouTube, Facebook, Flow, Gemini, ChatGPT (built in)")
	return nil
}

func printJSON(v any) {
	enc := json.NewEncoder(os.Stdout)
	enc.SetIndent("", "  ")
	_ = enc.Encode(v)
}

// lookPath reports whether a program exists, for friendly errors.
func lookPath(name string) bool {
	_, err := exec.LookPath(name)
	return err == nil
}
