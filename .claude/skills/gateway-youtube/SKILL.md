---
name: gateway-youtube
description: Everything on a YouTube channel through YouTube Studio via the gateway — list channels and videos, per-video and per-channel analytics, upload (private, scheduled, premiere, draft), edit, delete, comments (reply/pin/heart), thumbnail A/B tests, create a channel. Use for any YouTube read or write.
origin: made
---

# YouTube via `sc gw`

Every call can take `account=<profile id>`; you can leave it out when only one profile is signed in. Channel ids look
like `UC` + 22 characters.

```bash
sc gw GET  /youtube/v1/channels                                   # channels per signed-in profile
sc gw GET "/youtube/v1/videos?channel_id=UC…&limit=20"            # recent videos (ids, titles, state)
sc gw GET "/youtube/v1/videos/<vid>/analytics?channel_id=UC…&days=28"
sc gw GET "/youtube/v1/channels/UC…/analytics?days=28"
```

## Upload (a long video is too big for base64, so put the file first)
```bash
F=$(sc gw put channels/x/content/2026-11-09-bridge/out/video.mp4)       # → /files/sc/…
T=$(sc gw put channels/x/content/2026-11-09-bridge/thumb.png)
sc gw POST /youtube/v1/uploads @upload.json     # returns a job: {"id": …, "status": "queued"}
sc gw wait /youtube/v1/uploads/<job-id> 2h      # completed → the result carries the video id
```
`upload.json` holds `channel_id`, `video: "$F"`, `thumbnail: "$T"`, `title` (≤ 100 characters), `description`, `tags`,
`category`, `made_for_kids: false`, `visibility: "private" | "unlisted" | "public" | "scheduled"`, and `publish_at`
(ISO with offset, e.g. `2026-11-10T18:00:00+05:30`; this implies scheduled). `dedupe: true` is the default: the same
title within 2 h returns the existing video instead of posting twice.
Check `sc gw schema POST /youtube/v1/uploads` for the full list (playlists, language, comments, license …).

**After every write, read it back** (`GET /youtube/v1/videos?ids=<vid>`) and record the id and the real state in the
channel's `content/<…>/meta.json`. A video counts as published only when the readback says so.

## Scheduling and visibility (fixed 2026-11-13, commit ae960b3, proven live)
- Upload at a set time: `visibility: "scheduled"` + `publish_at` (ISO with offset). Read back the scheduled time.
- Change a posted video: `PATCH /youtube/v1/videos/<id>` with `{"channel_id", "account", "visibility": "private"|"public"}`
  or `{"publish_at": ...}`. Read it back (`GET /youtube/v1/videos?ids=<id>`).
- No systemd re-upload timers needed any more.

## Comments: post + pin (built 2026-11-13, proven live on fdjAUdiAYTQ)
```bash
sc gw POST /youtube/v1/videos/<vid>/comments '{"channel_id":"UC…","account":"<acct>","text":"Want Part 2? Comment PART 2 below","pin":true}'
sc gw wait /youtube/v1/jobs/<job_id> 10m   # result: comment_id, listed, pinned, pin_refused, deduplicated, warnings
```
- Runs on the video's watch page as the channel (only on the channel's OWN video: it refuses with `wrong_channel`
  unless the page shows the owner's "Edit video"). No upload cap; per-account gap applies. ~1.5 min.
- Same text already posted by the channel → returned with `deduplicated: true`, never posted twice. Re-running is safe
  (and pins it if it was not pinned yet).
- `pinned: false, pin_refused: "needs_verification"` = YouTube wants the channel's one-time "advanced features"
  verification (phone, in Studio) before it may pin. The comment is still out. A person does that once; never script it.
  A new channel (account-c) was in this state on 2026-11-13.
- Pin an existing comment: `POST /youtube/v1/videos/<vid>/comments/<cid>/pin?channel_id=UC…&account=…` (job).
  Reply / heart: `.../comments/<cid>/reply` {channel_id, text} and `.../heart` (Comments Inbox, unresponded only).

## Delete, edit and other writes are jobs
```bash
sc gw DELETE "/youtube/v1/videos/<vid>?channel_id=UC…&account=<acct>"   # 202 → {"job_id": …}
sc gw GET /youtube/v1/jobs/<job_id>                                    # poll until status completed|failed
```
- A delete takes **~3-8 min** in Studio (measured 2026-11-09, 57 videos). Run bulk deletes in the background, one
  account at a time, and re-list the channel at the end; never trust the job alone.
- **Jobs live in gateway memory.** A gateway restart drops them: polling then returns 404 "Not Found". Treat a 404 as
  "unknown", re-list the channel, and redo what is still there. Never poll a job forever.
- `sc` now restarts the gateway after a sign-in only when `/admin/idle` says no browser or Flow job is busy
  (core/gw.go gwRestartWhenIdle, 2026-11-09). Check `sc gw GET /admin/idle` before restarting it by hand.
- Category: Studio's category picker is broken in the gateway (upload and PATCH time out, 2026-11-08); leave
  `category` out until it is fixed, and set it by hand in Studio if it matters.

## Rules of the platform (learned the hard way)
- A 9:16 video under 3 minutes is a Short, whatever its length. Long-form must be 16:9.
- Custom thumbnails need a phone-verified channel. Without one, the thumbnail is refused as a warning.
- YouTube terminates channels for "spam, deceptive practices": mass-produced near-duplicates, misleading titles,
  reused content. Keep every video original and distinct, and never upload the same thing to two channels. Never
  make a new channel on an account whose channel was terminated.
- Studio's own daily upload limit shows as an error naming it. Wait a day; never retry in a loop.
