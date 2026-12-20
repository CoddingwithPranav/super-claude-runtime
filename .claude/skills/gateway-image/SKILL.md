---
name: gateway-image
description: Make and edit images on the operator's signed-in accounts — Gemini (generate, edit a source image, hold up to 3 references; best for character sheets and consistent cast), Flow images (fast, no input image), ChatGPT images (best typography — designed YouTube thumbnails), Qwen images. Use for character sheets, location maps, scene stills, thumbnails, covers.
origin: made
---

# Images via the gateway

| Job | Route | Body |
|---|---|---|
| Character sheet / consistent cast | `POST /gemini/v1/image` | `prompt`, `model: "gemini-pro"`, optional `image` (source to keep), `references` (≤3) |
| Edit / restyle a picture | `POST /gemini/v1/image` | `image` = the source, prompt = the change ("keep the character exactly; change the scene to …") |
| Quick stills | `POST /flow/v1/images/generations` | `prompt`, `aspect_ratio`, `output_count` (keep 1) |
| **Thumbnail with words** | `POST /chatgpt/v1/images/generations` | `prompt` = design brief, `image` = a frame of the video |
| Alternate | `POST /qwen/v1/images/generations` | `prompt` |

```bash
sc gw POST /gemini/v1/image "{\"prompt\":\"…\",\"model\":\"gemini-pro\",\"image\":\"$(sc media b64 ref.png)\"}" > r.json
# the reply lists asset paths like /gemini/files/…  → sc gw fetch <path> out/sheet.png
```

## Briefs that work
- **Character sheet:** front, 3/4 and side views plus 4 expressions on plain white, with named colours, proportions and
  clothing. **Adults read as adults**: the filter reads a cluster of youth cues (bob + fringe + puffed sleeves + Mary Janes),
  not the word "adult".
- **Location map:** a wide view plus a top-down plan with every object in its spot. It keeps scenes consistent.
- **Thumbnail:** one expressive face, one curiosity hook, 2–5 huge words spelled exactly, high contrast, no small text.
  Then `sc media thumb in.png` → 1280×720.
- Never ask for a named studio's style or an existing character (originality).
- Image replies sometimes carry several files (an image plus its thumbnail). Take the full-size one and never a `*_thumbnail`.
