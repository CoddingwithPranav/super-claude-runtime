---
name: gateway-research
description: Research and understanding through the operator's accounts — Gemini Deep Research (a long sourced report on a topic), Gemini analyze (watch a video or look at an image and answer questions about it — e.g. review our own render or study a reference reel), ChatGPT and Qwen web search. Use for topic research for ideas/scripts, competitor or reference analysis, and an outside opinion on a finished video.
origin: made
---

# Research and analysis via the gateway

Claude's own WebSearch/WebFetch is usually enough for quick facts. Use these when you need depth, or eyes on media.

| Need | Route |
|---|---|
| Deep, sourced report (10–20 min) | `POST /gemini/v1/research {"prompt":…}`, then poll `GET /gemini/v1/research/<id>`; the report is in `report` |
| Watch a video / look at an image | `POST /gemini/v1/analyze {"prompt":"…","video":"/files/sc/…"}` (`sc gw put` first) or `"image": "<b64>"` |
| Web search, second opinion | `POST /chatgpt/v1/search {"query":…}` · `POST /qwen/v1/search` |

## Uses that pay off
- **Idea research:** "find 15 true, surprising, visual stories about <niche> with sources; for each, the single most absurd
  moment". Then save it to the channel's ideas.md with the sources.
- **Reference reel:** analyze it for motion beats (the movement is the joke), genre (funny / satisfying / scary / cute /
  meaningful) and the point. Make something new that delivers the same feeling; never copy it.
- **Self-review:** analyze our own final video: "where would a viewer stop watching, and why? Is anything confusing?" Put the
  answer into review.md next to your own score.
- A research job that times out is permanent: do not restart it blindly, because each attempt spends quota.
