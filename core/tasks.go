package main

import (
	"bufio"
	"bytes"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/robfig/cron/v3"
	"gopkg.in/yaml.v3"
)

// A Task is a markdown file in tasks/: YAML frontmatter says when and how it
// runs, the body is the prompt. Claude schedules work by writing one.
type Task struct {
	Name        string   `yaml:"-" json:"name"`
	Description string   `yaml:"description" json:"description"`
	Cron        string   `yaml:"cron" json:"cron"`         // "0 6 * * *", "@every 2h"; empty = manual/after only
	After       []string `yaml:"after" json:"after"`       // run when one of these tasks succeeds
	Lane        string   `yaml:"lane" json:"lane"`         // light (default) | render
	Timeout     string   `yaml:"timeout" json:"timeout"`   // Go duration, default 2h
	Cwd         string   `yaml:"cwd" json:"cwd"`           // relative to root
	Model       string   `yaml:"model" json:"model"`       // optional claude --model
	Enabled     *bool    `yaml:"enabled" json:"enabled"`   // default true
	Retries     int      `yaml:"retries" json:"retries"`   // extra attempts after a failure, default 1
	Goal        string   `yaml:"goal" json:"goal"`         // the goal this task serves, if any
	Prompt      string   `yaml:"-" json:"prompt"`
	Path        string   `yaml:"-" json:"path"`
	Error       string   `yaml:"-" json:"error,omitempty"`
}

var cronParser = cron.NewParser(cron.Minute | cron.Hour | cron.Dom | cron.Month | cron.Dow | cron.Descriptor)

func (t Task) IsEnabled() bool { return t.Enabled == nil || *t.Enabled }

func (t Task) LaneName() string {
	if t.Lane == "render" {
		return "render"
	}
	return "light"
}

func (t Task) TimeoutDur() time.Duration {
	if d, err := time.ParseDuration(t.Timeout); err == nil && d > 0 {
		return d
	}
	return 2 * time.Hour
}

// Next is the first fire time strictly after from, or zero for no cron.
func (t Task) Next(from time.Time) time.Time {
	if t.Cron == "" {
		return time.Time{}
	}
	s, err := cronParser.Parse(t.Cron)
	if err != nil {
		return time.Time{}
	}
	return s.Next(from)
}

func parseTask(path string) Task {
	t := Task{Name: strings.TrimSuffix(filepath.Base(path), ".md"), Path: path}
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Error = err.Error()
		return t
	}
	front, body := splitFrontmatter(raw)
	if len(front) > 0 {
		if err := yaml.Unmarshal(front, &t); err != nil {
			t.Error = "frontmatter: " + err.Error()
		}
	}
	t.Prompt = strings.TrimSpace(string(body))
	if t.Cron != "" {
		if _, err := cronParser.Parse(t.Cron); err != nil {
			t.Error = "cron: " + err.Error()
		}
	}
	if t.Retries == 0 {
		t.Retries = 1
	}
	return t
}

func splitFrontmatter(raw []byte) (front, body []byte) {
	if !bytes.HasPrefix(raw, []byte("---")) {
		return nil, raw
	}
	rest := raw[3:]
	end := bytes.Index(rest, []byte("\n---"))
	if end < 0 {
		return nil, raw
	}
	front = rest[:end]
	body = rest[end+4:]
	if i := bytes.IndexByte(body, '\n'); i >= 0 {
		body = body[i+1:]
	} else {
		body = nil
	}
	return front, body
}

// loadTasks reads tasks/*.md and tasks/<sub>/*.md (channels keep their own
// task files and link them, but a nested folder is fine too).
func loadTasks(root string) []Task {
	var out []Task
	_ = filepath.WalkDir(filepath.Join(root, "tasks"), func(p string, d os.DirEntry, err error) error {
		if err == nil && !d.IsDir() && strings.HasSuffix(p, ".md") && !strings.HasPrefix(d.Name(), "_") {
			t := parseTask(p)
			rel, _ := filepath.Rel(filepath.Join(root, "tasks"), p)
			t.Name = strings.TrimSuffix(rel, ".md")
			out = append(out, t)
		}
		return nil
	})
	sort.Slice(out, func(i, j int) bool { return out[i].Name < out[j].Name })
	return out
}

func findTask(root, name string) (Task, error) {
	name = strings.TrimSuffix(strings.TrimPrefix(name, "tasks/"), ".md")
	for _, t := range loadTasks(root) {
		if t.Name == name {
			if t.Error != "" {
				return t, fmt.Errorf("%s: %s", t.Name, t.Error)
			}
			return t, nil
		}
	}
	return Task{}, fmt.Errorf("no task %q in tasks/", name)
}

func firstLine(path string) string {
	f, err := os.Open(path)
	if err != nil {
		return ""
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		l := strings.TrimSpace(strings.TrimLeft(sc.Text(), "# "))
		if l != "" && l != "---" {
			return l
		}
	}
	return ""
}
