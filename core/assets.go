package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

// Assets are the FINAL versions only: a file counts when it sits in a final/ folder —
// channels/<slug>/final/ (avatar, banner, cast) or channels/<slug>/content/<item>/final/
// (the film, its thumbnails, its music). Drafts, retries and per-scene clips live beside
// final/ and never show. A producer copies the chosen file into final/ when it is chosen.

type AssetFile struct {
	Path  string `json:"path"` // relative to root, servable at /files/<path>
	Name  string `json:"name"`
	Kind  string `json:"kind"` // video | image | audio | other
	Size  int64  `json:"size"`
	MTime int64  `json:"mtime"`
}

type AssetGroup struct {
	Channel      string      `json:"channel"`
	ChannelTitle string      `json:"channelTitle"`
	Item         string      `json:"item"` // content folder name, or "" for the channel's own assets
	Title        string      `json:"title"`
	State        string      `json:"state,omitempty"` // from meta.json: private / public / scheduled …
	Updated      int64       `json:"updated"`
	Files        []AssetFile `json:"files"`
}

func assetKind(name string) string {
	switch strings.ToLower(filepath.Ext(name)) {
	case ".mp4", ".webm", ".mov":
		return "video"
	case ".png", ".jpg", ".jpeg", ".webp", ".gif":
		return "image"
	case ".mp3", ".wav", ".m4a", ".ogg", ".flac":
		return "audio"
	}
	return "other"
}

func finalFiles(root, dir string) ([]AssetFile, int64) {
	es, err := os.ReadDir(dir)
	if err != nil {
		return nil, 0
	}
	var out []AssetFile
	var newest int64
	for _, e := range es {
		if e.IsDir() || strings.HasPrefix(e.Name(), ".") {
			continue
		}
		info, err := e.Info()
		if err != nil {
			continue
		}
		rel, _ := filepath.Rel(root, filepath.Join(dir, e.Name()))
		f := AssetFile{Path: filepath.ToSlash(rel), Name: e.Name(), Kind: assetKind(e.Name()), Size: info.Size(), MTime: info.ModTime().Unix()}
		if f.MTime > newest {
			newest = f.MTime
		}
		out = append(out, f)
	}
	order := map[string]int{"video": 0, "image": 1, "audio": 2, "other": 3}
	sort.SliceStable(out, func(i, j int) bool {
		if order[out[i].Kind] != order[out[j].Kind] {
			return order[out[i].Kind] < order[out[j].Kind]
		}
		return out[i].Name < out[j].Name
	})
	return out, newest
}

func loadAssets(root string) []AssetGroup {
	var out []AssetGroup
	chans, _ := os.ReadDir(filepath.Join(root, "channels"))
	for _, c := range chans {
		if !c.IsDir() {
			continue
		}
		cdir := filepath.Join(root, "channels", c.Name())
		ctitle := c.Name()
		if fm, _, err := readFront(filepath.Join(cdir, "CHANNEL.md")); err == nil && str(fm, "title") != "" {
			ctitle = str(fm, "title")
		}
		if files, at := finalFiles(root, filepath.Join(cdir, "final")); len(files) > 0 {
			out = append(out, AssetGroup{Channel: c.Name(), ChannelTitle: ctitle, Title: "Channel identity", Updated: at, Files: files})
		}
		items, _ := os.ReadDir(filepath.Join(cdir, "content"))
		for _, it := range items {
			if !it.IsDir() {
				continue
			}
			idir := filepath.Join(cdir, "content", it.Name())
			files, at := finalFiles(root, filepath.Join(idir, "final"))
			if len(files) == 0 {
				continue
			}
			g := AssetGroup{Channel: c.Name(), ChannelTitle: ctitle, Item: it.Name(), Title: it.Name(), Updated: at, Files: files}
			if b, err := os.ReadFile(filepath.Join(idir, "meta.json")); err == nil {
				var m map[string]any
				if json.Unmarshal(b, &m) == nil {
					if t := str(m, "title"); t != "" {
						g.Title = t
					}
					g.State = str(m, "state")
				}
			}
			out = append(out, g)
		}
	}
	sort.SliceStable(out, func(i, j int) bool { return out[i].Updated > out[j].Updated })
	return out
}
