---
name: gateway-facebook
description: Facebook Pages through Meta Business Suite via the gateway — list Pages, post Reels (now, scheduled, or draft), list/delete posts, Page insights, create a Page. Use for any Facebook read or write.
origin: made
---

# Facebook via `sc gw`

```bash
sc gw GET  /facebook/v1/pages                                     # Pages each profile manages
sc gw GET "/facebook/v1/pages/<page_id>/insights?days=28"
sc gw GET "/facebook/v1/posts?page_id=<id>&state=published"       # or scheduled / drafts
F=$(sc gw put out/reel.mp4)
sc gw POST /facebook/v1/reels '{"page_id":"…","video":"'$F'","description":"… #tags","schedule_at":"2026-11-10T19:00:00+05:30"}'
sc gw wait /facebook/v1/reels/<job-id>
```
sc gw PATCH /facebook/v1/posts/<post_id> '{"page_id":"…","description":"…"}'   # replace a live post's caption (job; read back whole)
```
- Edit-caption route (2026-11-11): types into Edit post's Draft.js box, compares the WHOLE caption before Publish and
  reads it back after; fails without publishing when the box differs. Keep the URL on the LAST line and start a
  Hindi caption with an emoji (see LEARNINGS 2026-11-11). Some hashtags get garbled by the suggestion list
  (#DivyaKatha, #हरहरमहादेव in edit); drop the tag if the job reports a hashtag diff.
```
- `draft: true` saves a draft. A Reel is either a draft or scheduled, never both.
- `dedupe` (default on): the same caption on this Page within 2 h returns the existing Reel.
- Reels are vertical. A 16:9 long video needs a vertical cut (a 30–60 s highlight) before it goes here.
- Never post the same clip to many places in the same second. Space platforms by at least 10 minutes (Meta restricted
  the lab's API app for exactly that).
- A Page's *name* change goes to Meta's review and is refused here.
