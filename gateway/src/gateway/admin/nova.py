"""`/admin/nova/*`: Nova Browser's dev tool - an API an agent drives, and a page a person can open.

Built for an agent first (Claude, Nova): every answer is compact JSON, and the
page itself reads as text - `snapshot` lists the page's controls one per line,
interactive ones tagged `[ref=eN]`, and `act` takes that ref. Refs live in
Nova's sandbox, never in the DOM, so a site cannot tell it was inspected.

    GET  /admin/nova                       browsers, accounts, pages, memory (start here)
    GET  /admin/nova/pages/{page}/snapshot ?text=1&limit=  the page as text, with refs
    POST /admin/nova/pages/{page}/act      {"do": "click|fill|press|goto|eval|wait|scroll|back|reload", ...}
    GET  /admin/nova/pages/{page}/screenshot  ?full=1  image/png
    GET  /admin/nova/accounts/{label}/network ?since=&match=&errors=1  compact request lines
    POST /admin/nova/accounts/{label}/watch   turn network + console capture on
    GET  /admin/nova/accounts/{label}/console
    GET  /admin/nova/accounts/{label}/har
    GET  /admin/nova/changes               what providers changed (netwatch)
    POST /admin/nova/trim                  minimise memory in every browser
    GET  /admin/nova/ui                    the same, as a page (no data without the key)

`{page}` may be a page id or an account label (its first page).
"""

from __future__ import annotations

import time
from importlib import resources
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse, JSONResponse, Response
from pydantic import BaseModel

from core.nova_browser import netwatch
from core.nova_browser.browser import live_browsers
from core.nova_browser.context import NovaContext
from core.nova_browser.errors import NovaError
from core.nova_browser.page import Page

from ..openai.routes import authenticate

router = APIRouter(prefix="/admin/nova", tags=["nova"], dependencies=[Depends(authenticate)])
page_router = APIRouter(prefix="/admin/nova", tags=["nova"])

ACT_TIMEOUT_MS = 15_000


def _accounts() -> list[NovaContext]:
    return [c for b in live_browsers() for c in b.contexts.values() if not c.is_closed()]


def _account(label: str) -> NovaContext:
    for context in _accounts():
        if context.label == label or context.user_context == label:
            return context
    raise HTTPException(404, f"No open Nova account {label!r}. GET /admin/nova lists them.")


def _page(ref: str) -> Page:
    for context in _accounts():
        for page in context.pages:
            if page._id == ref:
                return page
    context = _account(ref)
    if not context.pages:
        raise HTTPException(409, f"Account {ref!r} has no open page.")
    return context.pages[0]


@router.get("")
async def index() -> dict[str, Any]:
    now = time.time()
    out = []
    for browser in live_browsers():
        memory = browser.memory()
        out.append({
            "platform": browser.platform, "pid": browser.pid, "up_s": round(now - browser.started_at),
            "rss_mb": round(memory["rss"] / 1048576), "processes": memory["processes"],
            "accounts": [{
                "label": c.label, "platform": c.platform, "busy": c.busy, "watching": bool(c._watched),
                "pages": [{"id": p._id, "url": p.url} for p in c.pages],
                "requests_logged": len(c.log.entries), "console_lines": len(c.log.console),
            } for c in browser.contexts.values() if not c.is_closed()],
        })
    return {"browsers": out, "changes": len(netwatch.changes()),
            "hint": "GET pages/{id}/snapshot, then POST pages/{id}/act with a ref"}


@router.get("/pages/{page}/snapshot")
async def snapshot(page: str, text: bool = False, limit: int = Query(1500, le=8000)) -> Response:
    target = _page(page)
    try:
        tree = await target.aria_snapshot(text=text, limit=limit)
        title = await target.title()
    except NovaError as exc:
        raise HTTPException(502, str(exc)) from exc
    body = f"url: {target.url}\ntitle: {title}\npage: {target._id}\n{tree}\n"
    return Response(body, media_type="text/plain; charset=utf-8")


class Act(BaseModel):
    do: str
    ref: str | None = None
    selector: str | None = None
    value: str | None = None
    key: str | None = None
    url: str | None = None
    js: str | None = None
    state: str = "visible"
    timeout_ms: int = ACT_TIMEOUT_MS


@router.post("/pages/{page}/act")
async def act(page: str, body: Act) -> dict[str, Any]:
    target = _page(page)
    locator = None
    if body.ref:
        locator = target.locator(f"ref={body.ref}")
    elif body.selector:
        locator = target.locator(body.selector).first
    started = time.monotonic()
    result: Any = None
    try:
        async with target.context.acting():
            match body.do:
                case "click":
                    _need(locator, "click")
                    await locator.click(timeout=body.timeout_ms)
                case "fill":
                    _need(locator, "fill")
                    await locator.fill(body.value or "", timeout=body.timeout_ms)
                case "type":
                    if locator is not None:
                        await locator.type(body.value or "", timeout=body.timeout_ms)
                    else:
                        await target.keyboard.type(body.value or "")
                case "press":
                    if locator is not None:
                        await locator.press(body.key or "Enter", timeout=body.timeout_ms)
                    else:
                        await target.keyboard.press(body.key or "Enter")
                case "hover":
                    _need(locator, "hover")
                    await locator.hover(timeout=body.timeout_ms)
                case "files":
                    _need(locator, "files")
                    await locator.set_input_files([p for p in (body.value or "").split("\n") if p])
                case "goto":
                    await target.goto(body.url or "about:blank", wait_until="domcontentloaded", timeout=body.timeout_ms)
                case "back":
                    await target.go_back(timeout=body.timeout_ms)
                case "reload":
                    await target.reload(timeout=body.timeout_ms)
                case "scroll":
                    await target.mouse.wheel(0, int(body.value or 600))
                case "wait":
                    _need(locator, "wait")
                    await locator.wait_for(state=body.state, timeout=body.timeout_ms)
                case "eval":
                    result = await target.evaluate(body.js or "() => null")
                case "text":
                    _need(locator, "text")
                    result = (await locator.inner_text(timeout=body.timeout_ms))[:4000]
                case _:
                    raise HTTPException(400, f"Unknown action {body.do!r}")
    except NovaError as exc:
        return {"ok": False, "error": str(exc)[:600], "url": target.url, "ms": _ms(started)}
    return {"ok": True, "url": target.url, "ms": _ms(started), **({"result": result} if result is not None else {})}


def _need(locator: Any, action: str) -> None:
    if locator is None:
        raise HTTPException(400, f"{action} needs a ref (from snapshot) or a selector")


def _ms(started: float) -> int:
    return round((time.monotonic() - started) * 1000)


@router.get("/pages/{page}/screenshot")
async def screenshot(page: str, full: bool = False) -> Response:
    try:
        png = await _page(page).screenshot(full_page=full)
    except NovaError as exc:
        raise HTTPException(502, str(exc)) from exc
    return Response(png, media_type="image/png")


@router.post("/accounts/{label}/watch")
async def watch(label: str) -> dict[str, Any]:
    context = _account(label)
    await context._watch_all()
    await context.watch_console()
    return {"ok": True, "watching": label}


@router.get("/accounts/{label}/network")
async def network(label: str, since: int = 0, match: str = "", errors: bool = False,
                  limit: int = Query(200, le=500)) -> dict[str, Any]:
    log = _account(label).log
    rows = []
    for e in log.since(since):
        if match and match not in e["url"]:
            continue
        if errors and not (e["error"] or (e["status"] or 0) >= 400):
            continue
        rows.append(f'{e["seq"]} {e["method"]} {e["status"] or e["error"] or "…"} {e["duration"] or "-"}ms '
                    f'{e["mime"] or e["type"]} {e["url"][:300]}')
    return {"seq": log.seq, "lines": rows[-limit:],
            "watching": bool(_account(label)._watched), "hint": "POST accounts/{label}/watch if empty"}


@router.get("/accounts/{label}/console")
async def console(label: str) -> dict[str, Any]:
    return {"lines": [f'{e["level"]} {e["text"][:500]}' for e in _account(label).log.console]}


@router.get("/accounts/{label}/har")
async def har(label: str) -> JSONResponse:
    return JSONResponse(_account(label).log.har(), headers={"Content-Disposition": f'attachment; filename="{label}.har"'})


@router.get("/changes")
async def changes() -> dict[str, Any]:
    return {"changes": netwatch.changes()}


@router.post("/trim")
async def trim() -> dict[str, Any]:
    before = {b.platform: b.memory()["rss"] for b in live_browsers()}
    for browser in live_browsers():
        await browser.minimize_memory()
    return {b.platform: {"before_mb": round(before.get(b.platform, 0) / 1048576),
                         "after_mb": round(b.memory()["rss"] / 1048576)} for b in live_browsers()}


@page_router.get("/ui", response_class=HTMLResponse)
async def ui() -> HTMLResponse:
    # The page carries no data: it asks the API above, with the key a person pastes.
    return HTMLResponse(resources.files("gateway.admin").joinpath("nova.html").read_text(encoding="utf-8"))


# ── explore: open any gateway account on any URL, for an agent to study a site ──
# A wrapper opens only the pages it automates. Exploring (finding a new control,
# learning how a page behaves before writing a wrapper) needs a page of its own,
# signed in as a chosen account, that the snapshot/act/screenshot tools above
# can then drive by its account label `explore:<account>`.

import os as _os
from pathlib import Path as _Path

from core.nova_browser.launcher import open_context as _open_context

_EXPLORE: dict[str, Any] = {}
_EXPLORE_DOMAINS = ("google.com", "youtube.com", "labs.google", "gemini.google.com", "chatgpt.com",
                    "openai.com", "facebook.com", "tiktok.com", "qwen.ai", "kaggle.com")


class _Explorer:
    launch_priority = 0  # a person's or an agent's look comes after production work

    def running(self) -> bool:
        return False


class Explore(BaseModel):
    account: str
    url: str = "about:blank"


_ACCOUNT_NAME = __import__("re").compile(r"^[a-z0-9][a-z0-9-]{0,40}$")


def _profile(account: str) -> _Path:
    if not _ACCOUNT_NAME.match(account):
        raise HTTPException(400, "account must be lowercase letters, digits and dashes")
    for root in (r for r in _os.getenv("FIREFOX_PROFILE_ROOTS", "").split(":") if r.strip()):
        base = _Path(root).expanduser().resolve()
        p = (base / account).resolve()
        if p.parent != base:
            continue
        if (p / "cookies.sqlite").is_file():
            return p
    raise HTTPException(404, f"No gateway account {account!r} with a cookie jar (sc gw signin {account}).")


@router.post("/explore")
async def explore(body: Explore) -> dict[str, Any]:
    """Open (or reuse) a headless page signed in as `account` and go to `url`."""
    from core.accounts import cookies_for

    if not _ACCOUNT_NAME.match(body.account):
        raise HTTPException(400, "account must be lowercase letters, digits and dashes")
    context = _EXPLORE.get(body.account)
    if context is None or context.is_closed():
        profile = _profile(body.account)
        # Its own runtime profile: never the jar the sign-in window writes.
        runtime = profile.parent.parent / "explore" / body.account
        runtime.mkdir(parents=True, exist_ok=True)
        context = await _open_context(_Explorer(), "explore", runtime, viewport={"width": 1440, "height": 960},
                                      block_media=False)
        cookies = cookies_for(profile / "cookies.sqlite", _EXPLORE_DOMAINS)
        if cookies:
            await context.add_cookies(cookies)
        _EXPLORE[body.account] = context
    page = context.pages[0] if context.pages else await context.new_page()
    if body.url and body.url != "about:blank":
        await page.goto(body.url, wait_until="domcontentloaded", timeout=60_000)
    return {"page": page._id, "label": getattr(context, "label", ""), "url": page.url,
            "next": f"GET /admin/nova/pages/{page._id}/snapshot?text=1"}


@router.delete("/explore/{account}")
async def explore_close(account: str) -> dict[str, Any]:
    context = _EXPLORE.pop(account, None)
    if context is not None:
        await context.close()
    return {"closed": context is not None}
