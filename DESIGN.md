---
name: super-claude
description: A concourse sign for an agent that runs itself — now, next, and what got made.
colors:
  sign-yellow: "#ffd200"
  sign-ink: "#111111"
  band: "#111111"
  band-ink: "#ffffff"
  band-dim: "#b8b8b2"
  ground: "#e9e9e5"
  module: "#ffffff"
  ink: "#151515"
  ink-2: "#55554f"
  rule: "#dcdcd6"
  rule-2: "#efefea"
  ok: "#1d7a42"
  bad: "#c42a20"
  warn: "#8a5f00"
typography:
  gate:
    fontFamily: "Hind, Segoe UI, system-ui, sans-serif"
    fontSize: "84px"
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: "-0.03em"
  sign:
    fontFamily: "Hind, Segoe UI, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  page-title:
    fontFamily: "Hind, Segoe UI, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
  module-title:
    fontFamily: "Hind, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
  body:
    fontFamily: "Hind, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  meta:
    fontFamily: "Hind, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
rounded:
  none: "0px"
spacing:
  xs: "8px"
  sm: "14px"
  md: "20px"
  lg: "28px"
  gutter: "32px"
components:
  now-band:
    backgroundColor: "{colors.sign-yellow}"
    textColor: "{colors.sign-ink}"
    padding: "26px 32px"
  now-band-quiet:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
  next-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    padding: "14px 32px"
  pictogram:
    backgroundColor: "{colors.sign-ink}"
    textColor: "{colors.sign-yellow}"
    size: "96px"
  tab-active:
    backgroundColor: "{colors.sign-yellow}"
    textColor: "{colors.sign-ink}"
  module:
    backgroundColor: "{colors.module}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  button-primary:
    backgroundColor: "{colors.sign-yellow}"
    textColor: "{colors.sign-ink}"
    padding: "10px 18px"
---

## Overview
**The Concourse Sign.** The dashboard reads like airport wayfinding: one saturated yellow band says what Claude is
doing now, a black band says what comes next and when, and everything else is quiet grey ground with white modules.
It is a window, not a control panel — the only action is signing an account in. Anti-reference: the stat-card SaaS
overview grid.

## Colors
### Primary
- **Sign Yellow `#ffd200`** — wayfinding only: the now band while something runs, the active tab, the sign-in button,
  the yellow times on the black band. Never decoration, never a background for content.
### Neutral
- **Band Black `#111`** carries the next band, the nav, the quiet state, the transcript header and "waiting for you" blocks.
- **Concrete Ground `#e9e9e5`**, **Module White**, hairline rules `#dcdcd6` / `#efefea`.
### Named Rules
- *Yellow means "now".* When nothing runs the band turns black (quiet state); yellow returns only with live work.
- State colours (ok green, bad red, warn amber) appear only on status words and dots.

## Typography
One humanist sans, Hind, in sentence case. Rank by size and weight: the gate time (84px/700, tabular, tight) is the
monument; the now sentence 40px/700; page titles 28px; module titles 17px/600; body 16px; meta 13px. All numerals tabular.

## Layout
Full-width bands, then a 32px gutter. Now screen: three modules (1.05fr / 1fr / 1.15fr) — waiting, goals, last runs.
Other tabs compress the sign to one 60px strip so the tab's content leads. Desktop only (≥1100px).

## Elevation & Depth
Flat. Depth comes from bands and rules, not shadows. The one shadow is the transcript/skill drawer (-12px 0 32px, soft).

## Shapes
Square corners everywhere — signage panels. The only round shapes are status dots and the inbox count pill.

## Components
- **Now band** with pictogram square (authored SVG on black), sentence, monumental elapsed time; split-flap character
  flip when the sentence changes (instant under reduced motion).
- **Next band**: yellow NEXT/THEN label, task name, yellow time, one outlined arrow button to the tab with the detail.
- **Modules**: white, 1px rule border, title row with icon and count.
- **Skill grid**: hairline-ruled tiles with the latest contact sheet; a tile opens the drawer — what it can do,
  the result playing in place, every example, and SKILL.md.

## Do's and Don'ts
- Do keep yellow for what is happening now. Don't spread it to cards, charts or emphasis.
- Do show results as media (video, contact sheet). Don't describe a result in words where the file exists.
- Don't add buttons that operate Claude; the page only shows. Sign-in is the one exception.
