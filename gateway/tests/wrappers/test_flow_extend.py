"""Flow Extend through the video queue: routing, validation, account pinning, job states.

No browser: the route and the queue are driven with the wrapper suite's FakeBrowser,
and the client's result reading with a fake page and RPC watch.
"""

import asyncio
from pathlib import Path
from typing import Any

import pytest
from test_flow_wrapper import FakeBrowser, build, poll_until_done

from wrappers.flow.client import FlowClient, GenerationFailedError, mp4_seconds

BASE = {"url": "/files/base.mp4", "revised_prompt": None, "media_id": "m-base", "duration_seconds": 15.04}
LONGER = {"url": "/files/long.mp4", "revised_prompt": None, "media_id": "m-long", "duration_seconds": 25.04}


class ExtendingBrowser(FakeBrowser):
    """Returns the base clip for a plain render and the longer one for an Extend."""

    async def generate_video(self, prompt: str, image: Path | None = None, mode: str = "agent", **settings: Any):
        result = await super().generate_video(prompt, image, mode, **settings)
        if settings.get("extend") and result.get("videos"):
            return {"text": "", "videos": [LONGER], "extended_from": settings["extend"]["media_id"]}
        return result


def base_job(client, account: str | None = None) -> dict:
    body = {"prompt": "she lights the lantern", **({"account": account} if account else {})}
    job = poll_until_done(client, client.post("/v1/video", json=body).json()["id"])
    assert job["status"] == "completed", job
    return job


def test_extend_runs_on_the_base_clips_account_with_its_media_id(tmp_path: Path) -> None:
    a = ExtendingBrowser(id="a", videos=[BASE])
    b = ExtendingBrowser(id="b", videos=[BASE])
    with build(tmp_path, a, b) as client:
        base = base_job(client, "a")
        assert base["media_id"] == "m-base"
        assert base["duration_seconds"] == pytest.approx(15.04)
        created = client.post(
            "/v1/video",
            json={"prompt": "she turns to the door", "extend": {"from_job_id": base["id"], "length_seconds": 8}},
        )
        assert created.status_code == 202
        # Pinned at once: the 202 already names the base's account.
        assert created.json()["account"] == "a"
        done = poll_until_done(client, created.json()["id"])

    assert done["status"] == "completed", done
    assert done["account"] == "a"
    assert done["extended_from"] == "m-base"
    assert done["media_id"] == "m-long"
    assert done["duration_seconds"] == pytest.approx(25.04)
    assert done["assets"] == [{"url": "/files/long.mp4", "revised_prompt": None}]
    assert b.calls == []
    extend = a.calls[-1]["extend"]
    assert extend == {"media_id": "m-base", "length_seconds": 8, "base_seconds": pytest.approx(15.04)}


def test_extensions_chain_from_an_extension(tmp_path: Path) -> None:
    a = ExtendingBrowser(id="a", videos=[BASE])
    with build(tmp_path, a) as client:
        base = base_job(client)
        first = poll_until_done(
            client, client.post("/v1/video", json={"prompt": "x", "extend": {"from_job_id": base["id"]}}).json()["id"]
        )
        second = poll_until_done(
            client, client.post("/v1/video", json={"prompt": "y", "extend": {"from_job_id": first["id"]}}).json()["id"]
        )
    assert second["status"] == "completed"
    assert a.calls[-1]["extend"]["media_id"] == "m-long"
    assert a.calls[-1]["extend"]["length_seconds"] == 10  # the default


def test_extend_by_media_id_needs_the_account(tmp_path: Path) -> None:
    a = ExtendingBrowser(id="a", videos=[BASE])
    with build(tmp_path, a) as client:
        missing = client.post("/v1/video", json={"prompt": "x", "extend": {"media_id": "m-old"}})
        named = client.post("/v1/video", json={"prompt": "x", "account": "a", "extend": {"media_id": "m-old"}})
        done = poll_until_done(client, named.json()["id"])
        unknown = client.post("/v1/video", json={"prompt": "x", "account": "zz", "extend": {"media_id": "m-old"}})
    assert missing.status_code == 422
    assert "needs `account`" in missing.json()["detail"]
    assert done["status"] == "completed"
    assert a.calls[-1]["extend"] == {"media_id": "m-old", "length_seconds": 10, "base_seconds": None}
    assert unknown.status_code == 404


def test_a_base_on_another_account_fails_fast(tmp_path: Path) -> None:
    a = ExtendingBrowser(id="a", videos=[BASE])
    b = ExtendingBrowser(id="b", videos=[BASE])
    with build(tmp_path, a, b) as client:
        base = base_job(client, "a")
        calls = len(a.calls) + len(b.calls)
        wrong = client.post(
            "/v1/video", json={"prompt": "x", "account": "b", "extend": {"from_job_id": base["id"]}}
        )
        assert len(a.calls) + len(b.calls) == calls
    assert wrong.status_code == 409
    assert "'a'" in wrong.json()["detail"] and "project that holds the base clip" in wrong.json()["detail"]


def test_only_a_completed_job_with_a_media_id_can_be_extended(tmp_path: Path) -> None:
    failing = ExtendingBrowser(id="a", error="Flow failed the generation: Failed")
    with build(tmp_path, failing) as client:
        bad = poll_until_done(client, client.post("/v1/video", json={"prompt": "x"}).json()["id"])
        refused = client.post("/v1/video", json={"prompt": "y", "extend": {"from_job_id": bad["id"]}})
        forgotten = client.post("/v1/video", json={"prompt": "y", "extend": {"from_job_id": "nope"}})
    assert refused.status_code == 409
    assert "failed" in refused.json()["detail"]
    assert forgotten.status_code == 404
    assert "media_id" in forgotten.json()["detail"]

    no_id = ExtendingBrowser(id="a", videos=[{"url": "/files/c.mp4", "revised_prompt": None}])
    with build(tmp_path, no_id) as client:
        base = base_job(client)
        refused = client.post("/v1/video", json={"prompt": "y", "extend": {"from_job_id": base["id"]}})
    assert refused.status_code == 409
    assert "no Flow media id" in refused.json()["detail"]


@pytest.mark.parametrize(
    "extend, extra",
    [
        ({"from_job_id": "j", "media_id": "m"}, {}),
        ({}, {}),
        ({"from_job_id": "j", "length_seconds": 11}, {}),
        ({"from_job_id": "j", "length_seconds": 2}, {}),
        ({"from_job_id": "j"}, {"duration": 15}),
        ({"from_job_id": "j"}, {"image": "/files/a.png"}),
        ({"from_job_id": "j"}, {"aspect_ratio": "9:16"}),
        ({"from_job_id": "j"}, {"images": ["/files/a.png"] * 4}),
    ],
)
def test_extend_requests_are_validated(tmp_path: Path, extend: dict, extra: dict) -> None:
    browser = ExtendingBrowser(id="a", videos=[BASE])
    with build(tmp_path, browser) as client:
        response = client.post("/v1/video", json={"prompt": "x", "extend": extend, **extra})
    assert response.status_code == 422, response.json()
    assert browser.calls == []


def test_extension_references_reach_the_browser(tmp_path: Path) -> None:
    for name in ("sheet", "place"):
        (tmp_path / f"{name}.png").write_bytes(b"\x89PNG\r\n\x1a\n" + name.encode())
    a = ExtendingBrowser(id="a", videos=[BASE])
    with build(tmp_path, a) as client:
        base = base_job(client)
        done = poll_until_done(
            client,
            client.post(
                "/v1/video",
                json={"prompt": "x", "images": ["/files/sheet.png", "/files/place.png"],
                      "extend": {"from_job_id": base["id"], "length_seconds": 6}},
            ).json()["id"],
        )
    assert done["status"] == "completed"
    assert [Path(p).read_bytes()[8:] for p in a.calls[-1]["images"]] == [b"sheet", b"place"]


def test_a_pinned_extension_never_moves_to_another_account(tmp_path: Path) -> None:
    a = ExtendingBrowser(id="a", videos=[BASE])
    b = ExtendingBrowser(id="b", videos=[BASE])
    with build(tmp_path, a, b) as client:
        base = base_job(client, "a")
        a.broke = True  # out of credits before the composer
        done = poll_until_done(
            client, client.post("/v1/video", json={"prompt": "x", "extend": {"from_job_id": base["id"]}}).json()["id"]
        )
    assert done["status"] == "failed"
    assert "'a'" in done["error"]
    assert b.calls == []


def test_the_one_shot_route_extends_too(tmp_path: Path) -> None:
    a = ExtendingBrowser(id="a", videos=[BASE])
    with build(tmp_path, a) as client:
        base = base_job(client)
        done = client.post("/v1/video/generate", json={"prompt": "x", "extend": {"from_job_id": base["id"]}})
    assert done.status_code == 200
    assert done.json()["media_id"] == "m-long"


# -- the client: the mp4's length, and reading the result from the page's traffic --


def mvhd_mp4(seconds: float, *, version: int = 0, scale: int = 1000) -> bytes:
    def box(kind: bytes, body: bytes) -> bytes:
        return (8 + len(body)).to_bytes(4, "big") + kind + body

    length = int(seconds * scale)
    if version == 1:
        body = bytes([1, 0, 0, 0]) + b"\0" * 16 + scale.to_bytes(4, "big") + length.to_bytes(8, "big")
    else:
        body = bytes(4) + b"\0" * 8 + scale.to_bytes(4, "big") + length.to_bytes(4, "big")
    return box(b"ftyp", b"isom\0\0\0\0") + box(b"mdat", b"\0" * 32) + box(b"moov", box(b"mvhd", body + b"\0" * 80))


def test_mp4_seconds_reads_the_movie_header() -> None:
    assert mp4_seconds(mvhd_mp4(25.04)) == pytest.approx(25.04)
    assert mp4_seconds(mvhd_mp4(15.0, version=1, scale=90000)) == pytest.approx(15.0)
    assert mp4_seconds(b"\0\0\0\x10ftypisom\0\0\0\0") is None
    assert mp4_seconds(b"") is None


class FakeWatch:
    def __init__(self) -> None:
        self.urls: dict[str, dict[str, str]] = {}
        self.ids: list[str] = []

    def url_for(self, kind: str):
        for media_id in self.ids:
            if self.urls.get(media_id, {}).get(kind):
                return media_id, self.urls[media_id][kind]
        return None


class FakePage:
    def __init__(self, refusal: str = "") -> None:
        self.refusal = refusal

    async def evaluate(self, _js: str, *_args: Any) -> str:
        return self.refusal


def bare_client() -> FlowClient:
    client = FlowClient.__new__(FlowClient)
    client.video_timeout_ms = 30_000
    client._asked = "she turns"
    return client


async def test_the_extension_is_the_first_new_video_not_the_base(monkeypatch: pytest.MonkeyPatch) -> None:
    sleeps = 0

    async def fast_sleep(_s: float) -> None:
        nonlocal sleeps
        sleeps += 1
        if sleeps == 2:
            seen["m-new"] = "https://flow-content.google/video/m-new?Expires=1"

    monkeypatch.setattr(asyncio, "sleep", fast_sleep)
    seen = {"m-base": "https://flow-content.google/video/m-base?Expires=1"}
    url = await bare_client()._await_extension(FakePage(), FakeWatch(), seen, {"m-base"})
    assert url.endswith("m-new?Expires=1")


async def test_the_submit_reply_names_the_extension_first() -> None:
    watch = FakeWatch()
    watch.ids = ["m-new"]
    watch.urls = {"m-new": {"video": "https://flow-content.google/video/m-new?x"}}
    seen = {"m-other": "https://flow-content.google/video/m-other?x"}
    url = await bare_client()._await_extension(FakePage(), watch, seen, {"m-base"})
    assert "m-new" in url


async def test_a_refusal_on_the_edit_page_fails_without_retrying() -> None:
    page = FakePage("We noticed some unusual activity. You have not been charged.")
    with pytest.raises(GenerationFailedError, match="unusual activity"):
        await bare_client()._await_extension(page, FakeWatch(), {}, {"m-base"})
