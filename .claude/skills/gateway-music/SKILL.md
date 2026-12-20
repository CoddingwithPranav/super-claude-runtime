---
name: gateway-music
description: Generate original music tracks with Gemini on the operator's Google account through the gateway — a mood/genre/tempo brief to a track (~30 s, or ~2 min with pro). Use for a video's score or a song when code-synthesised music is not enough.
origin: made
---

# Music via the gateway

```bash
sc gw POST /gemini/v1/music '{"prompt":"warm lo-fi hip hop, 78 bpm, felt piano, vinyl crackle, no vocals","pro":true}' > m.json
# synchronous: can block up to 15 min. The reply carries the assets → sc gw fetch <path> out/music.mp3
```
- The brief names genre, tempo (bpm), instruments, mood, vocals (yes/no) and the structure if it matters.
- Never ask for "a song like <artist/title>", and never real lyrics: Content ID matches them. Write themes, not words.
- An account that answers "something went wrong, try again" may not make music at all. The gateway tries the next
  account. If every account refuses, the brief is the problem.
- For a score that must hit picture cuts exactly, the code skills' synthesised sound (`claude-motion-sound-design`)
  usually beats a generated track. Use this for beds and songs.
- Mix the track under the voice (−18 to −22 LUFS bed), ducked, then the master to −14 LUFS (`sc media loud`).
