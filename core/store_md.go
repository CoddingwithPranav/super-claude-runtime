package main

import (
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"

	"gopkg.in/yaml.v3"
)

// Everything here reads and writes markdown with YAML frontmatter: skills,
// goals and inbox items are files Claude edits directly, and sc only indexes
// them for the UI.

func readFront(path string) (map[string]any, string, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, "", err
	}
	front, body := splitFrontmatter(raw)
	m := map[string]any{}
	if len(front) > 0 {
		if err := yaml.Unmarshal(front, &m); err != nil {
			return m, string(body), err
		}
	}
	return m, string(body), nil
}

func writeFront(path string, m map[string]any, body string) error {
	y, err := yaml.Marshal(m)
	if err != nil {
		return err
	}
	return os.WriteFile(path, []byte("---\n"+string(y)+"---\n"+body), 0o644)
}

func str(m map[string]any, k string) string {
	if v, ok := m[k]; ok && v != nil {
		return fmt.Sprint(v)
	}
	return ""
}

// ── skills ─────────────────────────────────────────────────────────────

type Skill struct {
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Learnings   int       `json:"learnings"`
	Examples    int       `json:"examples"`
	Thumb       string    `json:"thumb,omitempty"`  // path relative to root
	Result      string    `json:"result,omitempty"` // latest example's main file
	Score       float64   `json:"score,omitempty"`
	Updated     int64     `json:"updated"`
	Origin      string    `json:"origin,omitempty"` // copied | made | improved
	List        []Example `json:"list,omitempty"`   // every example, newest first
	Cover       string    `json:"cover,omitempty"`  // code-drawn cover, shown until a real result exists
}

// An Example is one proven result: the folder under examples/ and what is in it.
type Example struct {
	Dir    string  `json:"dir"`
	Thumb  string  `json:"thumb,omitempty"`
	Result string  `json:"result,omitempty"`
	Notes  string  `json:"notes,omitempty"`
	Score  float64 `json:"score,omitempty"`
}

var mediaExt = map[string]bool{".png": true, ".jpg": true, ".jpeg": true, ".webp": true, ".gif": true}
var resultExt = map[string]bool{".mp4": true, ".webm": true, ".mp3": true, ".wav": true, ".html": true, ".pdf": true}
var learningEntry = regexp.MustCompile(`(?m)^(##+ |- )\d{4}-\d{2}-\d{2}`)

func indexSkills(root string) []Skill {
	base := filepath.Join(root, ".claude", "skills")
	entries, _ := os.ReadDir(base)
	var out []Skill
	for _, e := range entries {
		dir := filepath.Join(base, e.Name())
		md := filepath.Join(dir, "SKILL.md")
		st, err := os.Stat(md)
		if err != nil {
			continue
		}
		fm, _, _ := readFront(md)
		s := Skill{Name: e.Name(), Description: str(fm, "description"), Updated: st.ModTime().Unix(), Origin: str(fm, "origin")}
		if b, err := os.ReadFile(filepath.Join(dir, "LEARNINGS.md")); err == nil {
			s.Learnings = len(learningEntry.FindAll(b, -1))
		}
		exs, _ := os.ReadDir(filepath.Join(dir, "examples"))
		var names []string
		for _, x := range exs {
			if x.IsDir() {
				names = append(names, x.Name())
			}
		}
		s.Examples = len(names)
		sort.Strings(names)
		for i := len(names) - 1; i >= 0; i-- {
			s.List = append(s.List, readExample(root, filepath.Join(dir, "examples", names[i])))
		}
		if _, err := os.Stat(filepath.Join(dir, "cover.svg")); err == nil {
			s.Cover, _ = filepath.Rel(root, filepath.Join(dir, "cover.svg"))
		}
		if len(s.List) > 0 {
			l := s.List[0]
			s.Thumb, s.Result, s.Score = l.Thumb, l.Result, l.Score
		}
		out = append(out, s)
	}
	return out
}

func readExample(root, dir string) Example {
	rel, _ := filepath.Rel(root, dir)
	ex := Example{Dir: rel}
	files, _ := os.ReadDir(dir)
	for _, f := range files {
		ext := strings.ToLower(filepath.Ext(f.Name()))
		p := filepath.Join(rel, f.Name())
		if mediaExt[ext] && (ex.Thumb == "" || strings.Contains(f.Name(), "contact") || strings.Contains(f.Name(), "thumb")) {
			ex.Thumb = p
		}
		if resultExt[ext] && ex.Result == "" {
			ex.Result = p
		}
	}
	if b, err := os.ReadFile(filepath.Join(dir, "notes.md")); err == nil {
		ex.Notes = strings.TrimSpace(string(b))
	}
	var sc struct {
		Score float64 `json:"score"`
	}
	if b, err := os.ReadFile(filepath.Join(dir, "score.json")); err == nil && json.Unmarshal(b, &sc) == nil {
		ex.Score = sc.Score
	}
	return ex
}

func cmdSkills(root string) error {
	skills := indexSkills(root)
	b, _ := json.MarshalIndent(skills, "", "  ")
	_ = os.WriteFile(filepath.Join(root, "skills.json"), b, 0o644)
	missing := 0
	for _, s := range skills {
		flag := ""
		if s.Examples == 0 {
			flag = "  (no example yet)"
			missing++
		}
		fmt.Printf("%-30s ex:%d learn:%d%s\n", s.Name, s.Examples, s.Learnings, flag)
	}
	fmt.Printf("%d skills, %d without an example → skills.json\n", len(skills), missing)
	return nil
}

// ── inbox ──────────────────────────────────────────────────────────────

// An InboxItem is a question to the operator. `questions` (a list of
// {q, options?}) makes it a form; `on_answer` is a prompt the daemon runs
// once it is answered — how an interview turns into a plan with no code.
type InboxItem struct {
	ID        string           `json:"id"`
	Title     string           `json:"title"`
	Kind      string           `json:"kind"`
	From      string           `json:"from"`
	Goal      string           `json:"goal"`
	Status    string           `json:"status"`
	Body      string           `json:"body"`
	Questions []map[string]any `json:"questions,omitempty"`
	Answers   any              `json:"answers,omitempty"`
	Created   int64            `json:"created"`
}

func inboxDir(root string) string { return filepath.Join(root, "inbox") }

func loadInbox(root string) []InboxItem {
	files, _ := filepath.Glob(filepath.Join(inboxDir(root), "*.md"))
	var out []InboxItem
	for _, f := range files {
		fm, body, _ := readFront(f)
		st, _ := os.Stat(f)
		it := InboxItem{ID: strings.TrimSuffix(filepath.Base(f), ".md"), Title: str(fm, "title"), Kind: str(fm, "kind"),
			From: str(fm, "from"), Goal: str(fm, "goal"), Status: str(fm, "status"), Body: strings.TrimSpace(body),
			Answers: fm["answers"], Created: st.ModTime().Unix()}
		if it.Status == "" {
			it.Status = "open"
		}
		if it.Title == "" {
			for _, l := range strings.Split(it.Body, "\n") { // the report's own first heading/line, not its frontmatter
				if l = strings.TrimSpace(strings.TrimLeft(strings.TrimSpace(l), "#")); l != "" {
					it.Title = l
					break
				}
			}
		}
		if it.Title == "" {
			it.Title = firstLine(f)
		}
		if qs, ok := fm["questions"].([]any); ok {
			for _, q := range qs {
				switch v := q.(type) {
				case map[string]any:
					it.Questions = append(it.Questions, v)
				case string:
					it.Questions = append(it.Questions, map[string]any{"q": v})
				}
			}
		}
		out = append(out, it)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Created > out[j].Created })
	return out
}

// answerInbox records the answer and, when the item asks for it, queues the
// follow-up run with the answers in hand.
func answerInbox(root string, st *Store, id string, answers any) error {
	path := filepath.Join(inboxDir(root), filepath.Base(id)+".md")
	fm, body, err := readFront(path)
	if err != nil {
		return err
	}
	fm["answers"] = answers
	fm["status"] = "answered"
	fm["answered_at"] = time.Now().Format(time.RFC3339)
	if err := writeFront(path, fm, body); err != nil {
		return err
	}
	if follow := str(fm, "on_answer"); follow != "" && st != nil {
		prompt := follow + "\n\nThe operator answered inbox/" + filepath.Base(path) + " — read it first."
		r := Run{ID: newRunID("inbox-" + id), Task: "ask", Status: "queued", Trigger: "inbox:" + id, Attempt: 1,
			Lane: "light", Cwd: root, Prompt: prompt, QueuedAt: time.Now().Unix()}
		return st.Insert(&r)
	}
	return nil
}

func cmdInbox(root string, args []string) error {
	if len(args) >= 3 && args[0] == "answer" {
		st, _ := openStore(root)
		if err := answerInbox(root, st, args[1], strings.Join(args[2:], " ")); err != nil {
			return err
		}
		fmt.Println("answered", args[1])
		return nil
	}
	for _, it := range loadInbox(root) {
		if it.Status == "open" {
			fmt.Printf("%-36s %-10s %s\n", it.ID, it.Kind, it.Title)
		}
	}
	return nil
}

// ── goals ──────────────────────────────────────────────────────────────

type Goal struct {
	Slug     string `json:"slug"`
	Title    string `json:"title"`
	Status   string `json:"status"` // intake planning active paused done
	Metric   string `json:"metric"`
	Deadline string `json:"deadline"`
	Progress string `json:"progress"` // last line of progress.md
	Tasks    int    `json:"tasks"`
	Created  string `json:"created"`
}

func loadGoals(root string) []Goal {
	dirs, _ := os.ReadDir(filepath.Join(root, "goals"))
	tasks := loadTasks(root)
	var out []Goal
	for _, d := range dirs {
		if !d.IsDir() {
			continue
		}
		fm, _, err := readFront(filepath.Join(root, "goals", d.Name(), "GOAL.md"))
		if err != nil {
			continue
		}
		g := Goal{Slug: d.Name(), Title: str(fm, "title"), Status: str(fm, "status"), Metric: str(fm, "metric"),
			Deadline: str(fm, "deadline"), Created: str(fm, "created")}
		if b, err := os.ReadFile(filepath.Join(root, "goals", d.Name(), "progress.md")); err == nil {
			lines := strings.Split(strings.TrimSpace(string(b)), "\n")
			g.Progress = strings.TrimLeft(lines[len(lines)-1], "- ")
		}
		for _, t := range tasks {
			if t.Goal == g.Slug {
				g.Tasks++
			}
		}
		out = append(out, g)
	}
	return out
}

var slugRe = regexp.MustCompile(`[^a-z0-9]+`)

func slugify(s string) string {
	s = strings.Trim(slugRe.ReplaceAllString(strings.ToLower(s), "-"), "-")
	if len(s) > 48 {
		s = strings.TrimRight(s[:48], "-")
	}
	if s == "" {
		s = "goal"
	}
	return s
}

func createGoal(root, text string) (string, error) {
	slug := slugify(text)
	dir := filepath.Join(root, "goals", slug)
	if _, err := os.Stat(dir); err == nil {
		slug += time.Now().Format("-0102")
		dir = filepath.Join(root, "goals", slug)
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	fm := map[string]any{"title": text, "status": "intake", "created": time.Now().Format("2006-01-02")}
	body := "\n# " + text + "\n\n_The operator's words, verbatim:_ " + text + "\n\n(Intake not done yet — the goal-intake skill fills this in.)\n"
	return slug, writeFront(filepath.Join(dir, "GOAL.md"), fm, body)
}

// cmdGoal starts a goal. In a terminal it opens Claude interactively on the
// goal-intake skill so the interview happens right there; --ui (or no TTY)
// runs the intake headless, which writes its questions to the inbox instead.
func cmdGoal(root string, args []string) error {
	if len(args) == 0 {
		for _, g := range loadGoals(root) {
			fmt.Printf("%-40s %-9s tasks:%d  %s\n", g.Slug, g.Status, g.Tasks, oneLine(g.Progress, 70))
		}
		return nil
	}
	headless := false
	var words []string
	for _, a := range args {
		if a == "--ui" {
			headless = true
			continue
		}
		words = append(words, a)
	}
	text := strings.Join(words, " ")
	slug := text
	if _, err := os.Stat(filepath.Join(root, "goals", text, "GOAL.md")); err != nil {
		var err error
		if slug, err = createGoal(root, text); err != nil {
			return err
		}
		fmt.Println("goal:", "goals/"+slug)
	}
	prompt := "Use the goal-intake skill for goals/" + slug + "/ (read its GOAL.md). Interview me, then plan and set it running."
	if headless {
		st, err := openStore(root)
		if err != nil {
			return err
		}
		r := Run{ID: newRunID("goal-" + slug), Task: "ask", Status: "queued", Trigger: "goal", Attempt: 1, Lane: "light",
			Cwd: root, Prompt: prompt + " Headless: put the interview in the inbox as one form.", QueuedAt: time.Now().Unix()}
		if err := st.Insert(&r); err != nil {
			return err
		}
		fmt.Println("intake queued:", r.ID, "— answer it in the UI inbox")
		return nil
	}
	claude, err := exec.LookPath(envOr("SC_CLAUDE", "claude"))
	if err != nil {
		return err
	}
	cmd := exec.Command(claude, prompt)
	cmd.Dir = root
	cmd.Stdin, cmd.Stdout, cmd.Stderr = os.Stdin, os.Stdout, os.Stderr
	cmd.Env = append(os.Environ(), "SC_ROOT="+root)
	return cmd.Run()
}
