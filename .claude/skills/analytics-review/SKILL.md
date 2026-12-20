---
name: analytics-review
description: Turn a channel's performance.jsonl into decisions — score each video against the channel's own median, find what separates winners from losers (topic, hook, length, thumbnail, title, posting time), and update the channel's memory and the production skill. Use in a channel's plan task, in a goal's weekly review, or when asked "how is the channel doing".
origin: made
---

# Reading the numbers

1. **Compare like with like.** Use the same snapshot age (e.g. every video at 7 d), on the same platform and format.
   Under 5 videos everything is "too early": record observations, decide nothing.
2. **Score each video** against the channel median at that age: views ×, avg view % (retention) Δ, CTR Δ.
   Winner ≥ 1.5× median views **or** retention +10 pts. Loser ≤ 0.5×.
3. **Explain** winners and losers by what was different: idea, first 5 s, title shape, thumbnail, length, chapter count,
   publish hour. One variable per claim. Say how sure you are (n videos).
4. **Write.**
   - memory.md: a ranked rule with its evidence, e.g. `+ disasters caused by small things: 3/3 winners (v1 2.1×, v4 1.8×, v9 1.6×)`.
   - A method problem (retention cliff at the same second, weak CTR on every thumbnail) goes to `skill-improve` on the
     production or thumbnail skill.
   - A topic lesson goes to ideas.md (re-rank the backlog).
5. **One experiment per episode.** next.md names it ("this episode tests a question-title"), so the next review can read
   the result.
6. Revenue and subscribers come from `GET /youtube/v1/channels/<id>/analytics`. YouTube lags about 2 days, so never read
   yesterday as zero.
