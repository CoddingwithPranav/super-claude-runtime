---
name: "channel-ops"
description: "Run a publishing channel as a folder that learns \u2014 create channels/<slug>/ (identity, memory, ideas, next, content, performance), and the daily loop: read analytics, learn, pick the next idea, produce with the channel's production skill, review, upload scheduled. Use to set up a channel for a goal, or inside any task that produces or publishes for a channel."
origin: "made"
---

# A channel is a folder

```
channels/<slug>/
  CHANNEL.md        frontmatter: title, platform, goal, account (gateway profile), channel_id, page_id,
                    production_skill, format, voice, post_times, approve (true = upload private + inbox), max_per_day
                    body: audience, promise, tone, what it never does
  memory.md         RANKED what works / what doesn't, each line with evidence (video ids, numbers). Rewritten, not appended.
  ideas.md          backlog: `- [new|used|dropped] idea — why it should work (evidence)`
  next.md           the next episode fully specified: facts with sources, hook, chapter beats, thumbnail idea
  series/           cast, world, recurring gags — reused by every episode
  content/<YYYY-MM-DD-slug>/   facts.md script.md voice/ out/ thumb.png review.md meta.json
  performance.jsonl {"platform": "youtube"|"facebook"|"channel" (ALWAYS set; the UI shows the two platforms apart),"video","title","published","at","age_h","views","avg_view_pct","avg_view_s","ctr","impressions","likes","comments","subs"}
```

## Setting up (from a goal)
Fill CHANNEL.md from the goal's interview. Find the channel id with `sc gw GET /youtube/v1/channels`. Seed ideas.md
with 15 researched ideas (WebSearch: what is surprising, true and visual, and what similar channels' outliers were)
and write next.md for the best of them.

## The loop (normally two tasks: `plan` in the day, `produce` at night in the render lane)
**plan** (light):
1. **Measure.** For every video under 30 days old, `GET /youtube/v1/videos/<id>/analytics`; append one row to
   performance.jsonl. Snapshot ages 1 d / 3 d / 7 d / 28 d; skip an age that is already recorded.
2. **Learn** with the `analytics-review` skill: compare against the channel's own median, update memory.md, and send
   method lessons to the production skill via `skill-improve`.
3. **Decide.** Choose the next idea using memory.md and write next.md, then script.md for it (the production skill's
   script rules). Never repeat a used idea or title.

**produce** (render lane, `after:` plan, or at night):
4. Produce with `production_skill`, then review it (score ≥ 7, or fix).
5. **Publish** (`gateway-youtube`). Before uploading, list the channel's recent videos and make sure this title is not
   there. Upload `scheduled` at the next `post_times` slot (`private` + inbox approval when `approve: true`). Read it back
   and write meta.json `{video_id, title, publish_at, state, file, thumb, idea, skill, score}`.
6. Mark the idea used in ideas.md and append a line to the goal's progress.md.

Never more than `max_per_day` uploads. A failed render never publishes a partial video.
