---
name: gateway-video
description: Generate video clips on the operator's signed-in accounts — Google Flow (Omni 1.2, 15 s, text-to-video, image-to-video, first+last frame, up to 3 character/place reference images, 16:9 or 9:16), plus Gemini's Veo route, Qwen and TikTok Ads Creative Studio (ad videos) as alternates. Use when a video needs generated footage rather than code-drawn animation.
origin: made
---

# Video clips via the gateway

## Flow (the main route)
```bash
sc gw GET /flow/v1/limits                        # which accounts can take a clip now, and their credits
cat > /tmp/clip.json <<J
{"prompt":"…","duration":15,"model":"Omni 1.2","aspect_ratio":"16:9","output_count":1,"mode":"direct",
 "image":"$(sc media b64 frame0.png)"}
J
sc gw POST /flow/v1/video @/tmp/clip.json        # → {"id":…,"status":"queued"}
sc gw wait /flow/v1/video/<id> 70m               # the queue can be long; a render itself takes ~3–5 min
sc gw fetch /flow/files/<name> out/clip01.mp4    # the name is in the job result
```
- **Operator rule: Omni 1.2, `duration: 15`, nothing else.** No Veo and no 1.1 fallback. One 15 s clip at 720p costs 60 credits.
- `image` animates a still (the first frame). `last_frame` pins the end. `images` (≤3) are references (character sheet,
  place) in Ingredients mode. Images go in as base64 (`sc media b64`).
- **Continuity across scenes:** take the last frame of clip N (`ffmpeg -sseof -0.1 -i clipN.mp4 -frames:v 1 last.png`) as the
  `image` of clip N+1. Draw a character sheet once (gateway-image) and pass it in `images` on every scene.
- A render still "running" more than 5 min after submit is stuck. `DELETE /flow/v1/video/<id>` and submit again.
- A refusal ("edit your prompt") is the prompt's fault, on every account. Rewrite it with the cue named (youth cues,
  real people, brands, a studio's style) and never resubmit the same words. A run of `OutOfCredits` means the account
  is spent and the next one is used automatically.
- For prompt craft read `omni-drama` / `omni-storybook-director` / `claymation-explainer-director`.

## Alternates
- `POST /gemini/v1/video` (Veo in the Gemini app, 8 s, optional `image`), then poll `/gemini/v1/video/<id>`.
- `POST /qwen/v1/video`, then poll `/qwen/v1/video/<id>` (needs a Qwen sign-in).
- **TikTok Ads Creative Studio** (operator wants this): `POST /tiktok-ads/v1/video` (Text to Video, Image to Video, or
  Showcase Products), then poll `/tiktok-ads/v1/video/<id>`. `POST /tiktok-ads/v1/inspiration/capture` saves a template from
  the inspiration tab. It needs a TikTok Ads sign-in in a gateway profile (`sc gw signin <name>`, then ads.tiktok.com).
  The laptop is in India, where TikTok is blocked: if the site will not load, say so in the inbox. Do not debug the code
  for it. Read `sc gw schema POST /tiktok-ads/v1/video` before the first call.

Save each good result to `examples/` with its prompt. Prompts that worked are this skill's best learnings.
