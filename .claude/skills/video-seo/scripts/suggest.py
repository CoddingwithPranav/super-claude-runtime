#!/usr/bin/env python3
"""What people really type into YouTube search, for a topic: YouTube's own autocomplete (free, no key).

  python3 suggest.py "vampire romance" ["vampire king" ...] [--lang en|hi] [--deep]
    -> ranked phrases (how many seed variants surfaced each one), one per line, as JSON lines

--deep also asks "<seed> a", "<seed> b", ... "<seed> z" and "<seed> part", "how", "why" (more long-tail, ~30 requests per
seed). Pauses 0.4-0.9 s between requests; never more than ~200 requests a run.
"""
import json, random, sys, time, urllib.parse, urllib.request
from collections import Counter

args = [a for a in sys.argv[1:] if not a.startswith("--")]
lang = next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == "--lang" and i + 1 < len(sys.argv)), "en")
args = [a for a in args if a != lang] if "--lang" in sys.argv else args
deep = "--deep" in sys.argv
if not args:
    sys.exit(__doc__)


def complete(q):
    url = ("https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&hl=" + lang + "&q="
           + urllib.parse.quote(q))
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return json.loads(r.read().decode("utf-8", "replace"))[1]
    except Exception as exc:  # network hiccup: skip this variant
        print(f"# skip {q!r}: {exc}", file=sys.stderr)
        return []


seen, sent = Counter(), 0
for seed in args:
    variants = [seed, seed + " story", seed + " part"]
    if deep:
        variants += [f"{seed} {c}" for c in "abcdefghijklmnopqrstuvwxyz"] + [f"how {seed}", f"why {seed}", f"what if {seed}"]
    for q in variants:
        if sent >= 200:
            break
        for phrase in complete(q):
            seen[phrase.strip().lower()] += 1
        sent += 1
        time.sleep(random.uniform(0.4, 0.9))
for phrase, n in seen.most_common(60):
    print(json.dumps({"phrase": phrase, "hits": n}, ensure_ascii=False))
