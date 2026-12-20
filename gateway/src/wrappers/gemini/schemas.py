from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field


class GeminiModel(StrEnum):
    CARBON = "gemini-carbon"
    PRO = "gemini-pro"
    FLASH = "gemini-flash"
    FLASH_LITE = "gemini-flash-lite"


class PromptRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=100_000)
    model: GeminiModel = Field(
        default=GeminiModel.CARBON,
        description=(
            "Canonical Gemini web model. Default gemini-carbon (Gemini 4 Carbon, the web's "
            "'Most complex work'; operator 2026-11-11: always Carbon)."
        ),
    )
    effort: Literal["standard", "extended"] = Field(
        default="standard",
        description=(
            "The web app's thinking level. `extended` is 'Extended thinking' (high "
            "effort); it spends the account's Advanced quota, like Pro and Carbon."
        ),
    )
    account: str | None = Field(
        default=None,
        description=(
            "Pin one Google account by `id` from `GET /v1/accounts`. Omit to use "
            "the primary, spilling onto another account when it is busy and "
            "falling back to one if it fails."
        ),
    )


class MediaPromptRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=100_000)
    model: GeminiModel = Field(
        default=GeminiModel.PRO,
        description="Gemini Pro invokes the account's image or music tool.",
    )
    account: str | None = Field(
        default=None,
        description=(
            "Which Google account to spend the quota of, by `id` from "
            "`GET /v1/accounts`. Omit to round-robin over every ready account - "
            "which is the point of having several: image, video, music and deep "
            "research are the quota-bound routes."
        ),
    )


class ImagePromptRequest(MediaPromptRequest):
    image: str | None = Field(
        default=None,
        description=(
            "Optional source image to edit or restyle with the prompt: a "
            "/files/<name> reference from an earlier generation, an http(s) URL, "
            "or base64 (data: URI accepted). Without it the prompt is drawn from scratch."
        ),
    )
    references: list[str] | None = Field(
        default=None,
        max_length=3,
        description=(
            "Up to three more pictures to hold to - a place sheet, an object - each in "
            "the same forms as `image`. Uploaded after `image` as reference, not edited."
        ),
    )


class VideoPromptRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=100_000)
    model: Literal["gemini-3-video"] = Field(
        default="gemini-3-video",
        description="Dedicated Gemini web Veo mode used by the video pipeline.",
    )
    image: str | None = Field(
        default=None,
        description=(
            "Optional source image to animate: a /files/<name> reference from an "
            "earlier generation, an http(s) URL, or base64 (data: URI accepted)."
        ),
    )
    account: str | None = Field(
        default=None,
        description=(
            "Which Google account to spend the quota of, by `id` from "
            "`GET /v1/accounts`. Omit to round-robin over every ready account."
        ),
    )

    model_config = {
        "json_schema_extra": {
            "example": {"prompt": "a golden retriever puppy running across a sunny lawn"}
        }
    }


class AnalyzeMediaRequest(MediaPromptRequest):
    """Asks Gemini to *describe* an attached video or image — never to generate one.

    Distinct from `ImagePromptRequest`/`VideoPromptRequest`, whose `image` is a
    source to edit or animate: here the media is the whole point, read and
    answered about in `response.text`. Exactly one of `video`/`image` is
    expected; `video` wins if both are given.
    """

    video: str | None = Field(
        default=None,
        description=(
            "The video to analyze: a /files/<name> reference, an http(s) URL, "
            "or base64 (data: URI accepted, capped at 32 MB inline — send a URL "
            "for anything larger). MP4, MOV, WebM or AVI."
        ),
    )
    image: str | None = Field(
        default=None,
        description="A still image to analyze instead of a video — a /files/<name> reference, an http(s) URL, or base64.",
    )


class MusicRequest(MediaPromptRequest):
    download_type: Literal["audio", "video", "both"] = "both"
    pro: bool = Field(
        default=True,
        description=(
            "Generate with Gemini Pro, which produces a full-length (~2 minute) "
            "track. Turn it off for the short (~30 second) clip a non-Pro model "
            "returns. An explicit `model` overrides this."
        ),
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "prompt": "a warm acoustic song about small everyday moments",
                "pro": True,
                "download_type": "both",
            }
        }
    }


class ResearchRequest(MediaPromptRequest):
    poll_interval: float = Field(default=10, ge=2, le=60)
    timeout: float = Field(default=900, ge=30, le=7200)


class Asset(BaseModel):
    kind: str
    url: str


class GenerationResponse(BaseModel):
    text: str
    model: str | None = None
    thoughts: str | None = None
    metadata: list[str] = Field(default_factory=list)
    assets: list[Asset] = Field(default_factory=list)
    account: str | None = Field(
        default=None,
        description=(
            "The account whose quota this spent. Rotating routes pick one, so "
            "the caller cannot otherwise know which."
        ),
    )


AGENT_BRIEFS: dict[str, str] = {
    "video-director": (
        "You are a senior video director and writer working as a sub-agent for another AI that "
        "builds the video. It will pass your answer straight into its tools, so: answer only with "
        "the deliverable it asks for (script, shot list, scene prompts, critique, fixes), in the "
        "exact format it asks for; no preamble, no recap of the request, no offers of more help. "
        "Be concrete: timings in seconds, camera, motion, light, sound for every shot; facts you "
        "are not sure of marked [CHECK]. Think hard, write tight."
    ),
    "none": "",
}


class AgentRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=600_000)  # code projects ride inline
    conversation: list[str] | None = Field(
        default=None,
        max_length=3,
        description=(
            "Continue a conversation: the `conversation` a previous `/v1/agent` reply "
            "returned. Send it with that reply's `account`; Gemini holds the history, so "
            "send only the new message."
        ),
    )
    model: GeminiModel = Field(
        default=GeminiModel.CARBON,
        description="Default gemini-carbon, the web app's most capable model.",
    )
    effort: Literal["standard", "extended"] = Field(
        default="extended",
        description="Default `extended` (the web app's Extended thinking, high effort).",
    )
    role: Literal["video-director", "none"] = Field(
        default="video-director",
        description=(
            "Standing brief put before the first message of a new conversation. "
            "`video-director` asks for the bare deliverable (saves the caller's tokens); "
            "`none` sends the prompt as written."
        ),
    )
    include_thoughts: bool = Field(
        default=False,
        description="Return Gemini's thinking too. Off by default: it is long and rarely needed.",
    )
    images: list[str] | None = Field(
        default=None,
        max_length=6,
        description=(
            "Pictures for this turn (stills, contact sheets, references): /files/<name> "
            "references or base64 (data: URI accepted). URLs are refused."
        ),
    )
    account: str | None = Field(
        default=None,
        description=(
            "Pin one Google account by `id`. Required in practice to continue a "
            "conversation (it lives on the account that started it)."
        ),
    )


class AgentResponse(BaseModel):
    text: str
    model: str | None = None
    effort: Literal["standard", "extended"]
    account: str | None = None
    conversation: list[str] = Field(
        default_factory=list,
        description="Pass back as `conversation` (with `account`) to continue.",
    )
    thoughts: str | None = None


class ModelInfo(BaseModel):
    name: str
    display_name: str
    description: str
    available: bool
    aliases: list[str] = Field(default_factory=list)


class ResearchJobResponse(BaseModel):
    id: str
    status: Literal["queued", "running", "completed", "failed", "timed_out"]
    model: str | None = None
    title: str | None = None
    eta: str | None = None
    report: str | None = None
    sources: list[dict[str, str | int | None]] = Field(default_factory=list)
    error: str | None = None
    account: str | None = Field(
        default=None, description="The account whose quota this job spends."
    )


class VideoJobResponse(BaseModel):
    id: str
    status: Literal["queued", "running", "completed", "failed", "timed_out"]
    model: str | None = None
    result: GenerationResponse | None = None
    error: str | None = None
    account: str | None = Field(
        default=None, description="The account whose quota this job spends."
    )
