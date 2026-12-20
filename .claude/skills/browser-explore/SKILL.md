---
name: browser-explore
description: Explore any website as one of the gateway's signed-in accounts, and use what you find to fix or extend the gateway — open a headless page as an account, read it as text with [ref=eN] handles, click/fill/scroll, screenshot, watch its network calls and JSON, then turn the finding into a gateway route or a fix in gateway-dev. Use for "explore YouTube Studio / Flow / TikTok Ads", "find how X works on the site", "the gateway broke because the page changed", "add a feature the gateway lacks", or any task that needs eyes on a signed-in web page.
origin: made
---

# Exploring a site in the gateway's browser

Everything runs in the gateway's Nova Browser: the stock Firefox, signed in, headless. **Nothing opens on the
operator's screen.** Never run `sc gw signin` yourself, because that opens a window. Accounts come from the operator
(Accounts tab).

## 1. Open a page as an account
```bash
sc gw GET /admin/nova                                   # live browsers, accounts, pages (start here)
sc gw POST /admin/nova/explore '{"account":"main","url":"https://studio.youtube.com"}'
#  → {"page":"<id>", ...}  — reuse this page id below; the same call again navigates the same page
```
The explore page has its own runtime profile, holding the account's cookies, so exploring never touches the jar the
wrappers use.

## 2. Read it as text, then act by ref
```bash
sc gw GET "/admin/nova/pages/<id>/snapshot?text=1&limit=3000"   # one control per line, interactive ones [ref=eN]
sc gw POST /admin/nova/pages/<id>/act '{"do":"click","ref":"e42"}'
sc gw POST /admin/nova/pages/<id>/act '{"do":"fill","ref":"e17","value":"my title"}'
sc gw POST /admin/nova/pages/<id>/act '{"do":"press","key":"Enter"}'
sc gw POST /admin/nova/pages/<id>/act '{"do":"goto","url":"https://..."}'
sc gw POST /admin/nova/pages/<id>/act '{"do":"eval","js":"() => document.title"}'
sc gw POST /admin/nova/pages/<id>/act '{"do":"wait","selector":"ytcp-uploads-dialog","state":"visible"}'
sc gw fetch /admin/nova/pages/<id>/screenshot shot.png  # then Read shot.png to see it
```
`do` takes: click, fill, type, press, hover, files (local paths, newline-separated), goto, back, reload, scroll, wait,
eval, text.

## 3. Read the site's own data
A site's JSON beats scraping its HTML: Studio, Business Suite and Flow all load their state over XHR.
```bash
sc gw POST /admin/nova/accounts/<label>/watch         # capture network + console (label from GET /admin/nova)
# … act on the page …
sc gw GET "/admin/nova/accounts/<label>/network?match=youtubei&limit=50"   # compact request lines
sc gw GET /admin/nova/accounts/<label>/console
sc gw fetch /admin/nova/accounts/<label>/har out.har    # full bodies for a parser test
```

## 4. Turn a finding into the gateway (`gateway-dev`)
- **The rule:** act through the UI, read through the site's own JSON, and read every write back.
- **Selectors:** prefer stable attributes (ids, `aria-label`, custom element names such as `ytcp-*`) over text or position.
- **Tests:** save the captured response under `gateway/tests/.../fixtures/` and test the parser against **that**, never
  against what the docs say.
- **After changing code:** `sc gw restart`, re-run the real call, and add a dated line to the gateway skill's
  LEARNINGS.md (`gateway-youtube`, `gateway-video`, …) saying what changed on the site.

## 5. Close
Run `sc gw DELETE /admin/nova/explore/<account>` when done, because each open page holds memory.

## Rules
- **Explore, don't post.** Do not publish, delete or spend credits while exploring unless the task says so. When a step
  would do it, stop one click before and note the control's ref.
- **Never print or save** cookies or session tokens, and never put them in LEARNINGS.
- **Signed out?** Write an inbox item asking the operator to sign that account in again (Accounts → Sign in again).
- **For public pages that need no login**, Claude's own WebFetch is faster.
