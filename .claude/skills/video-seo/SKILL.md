---
name: video-seo
description: Titles, descriptions, tags and hashtags that get a video found - pulls what people really type into YouTube search (YouTube autocomplete, free) for the video's topic, then writes the metadata by platform rules (YouTube long-form, YouTube Shorts, Facebook Reels) in English or Hindi. Use before EVERY upload on any channel, and whenever someone asks for trending hashtags, keywords, SEO, "title and tags", or "how do people find this video".
origin: made
---

# Video SEO (every upload, every channel)

## 1. Find the words people search (2 min)
```bash
python3 .claude/skills/video-seo/scripts/suggest.py "<topic seed>" "<second seed>" [--lang hi] [--deep]
```
Seeds = the story's core nouns ("vampire king", "what if all animals", "समुद्र मंथन"). Output = real autocomplete
phrases ranked by how many seed variants surfaced them. Keep the 3-6 that honestly describe the video.
Add a WebSearch for "<topic> trending" only for timely topics (news, anniversaries, festivals).

## 2. Title (the first 40 characters carry it)
- The main search phrase early, then the hook. Long-form: `<hook statement> | <search phrase>` (<= 70 chars shown).
- Shorts: a curiosity hook + the phrase; series: `<Series Name> | Part N`. Hindi channels: Hindi title, an English
  phrase after `|` only if people search it in English.
- Honest: the title must be what happens in the video (misleading titles break the channels' Never lists and YouTube
  policy).

## 3. Description
- Line 1-2: the hook sentence containing the main phrase (shows in search). Then the link to the full episode / Part 1.
- Chapters for long-form. Sources. The AI disclosure line.
- Hashtags at the END: 3-5 total. The first 3 show above the title. **More than 15 hashtags = YouTube ignores them all**;
  never add trending tags that are unrelated to the video (spam policy).

## 4. Tags field (YouTube)
8-15 tags: the search phrases from step 1, the series name, the channel name, 1-2 common misspellings or the other
language's spelling (Hindi + Latin). Tags weigh little; titles and descriptions weigh most.

## 5. Facebook Reels
Caption = hook line + 1 sentence of story + a question for comments + 3-5 hashtags (topic, genre, series). No link-only
captions. Read the caption back after posting (gateway-facebook).

## Per channel
| Channel | Seeds come from | Always-on tags |
|---|---|---|
| Myth Channel | series genre + trope ("vampire king", "bl fantasy romance", "dragon rider", "reborn revenge") | #fantasy #animestory #Shorts + series tag |
| Night Channel | the premise ("what if all animals", "zombie supermarket", "how to survive <x>") | #whatif #survival #Shorts |
| Divya Katha | the deity + story (Hindi seeds, --lang hi) | #महादेव (or the deity) #पौराणिककथा #DivyaKatha |

Write the chosen phrases into the video's meta.json (`seo: {phrases, title, hashtags}`) so analytics-review can later
tell which phrases brought search traffic.
