"""Flukeline's LLM proxy: lets visitors use Flukeline's assistant without an AI key of their own.

Adapted from Deepwatch's backend/llm_proxy.py. Flukeline is a separate company from Deepwatch, so it runs its own
server with its own key (backend/.env), and keeps its cache in memory instead of SQLite.

The agent runtime (runtime/) calls an OpenAI-compatible POST {base_url}/chat/completions. app.py publishes
this server's /api/llm as that base_url, marked publisher_funded, so the runtime sends no visitor key here.
This module forwards each call to Groq with the site's own key, which never leaves the server.

  POST /api/llm/chat/completions   the model call (streamed back as server-sent events, as Groq sends them)
  GET  /api/llm/models             the models this proxy may use
  GET  /api/llm/status             whether the proxy is on, and how much of today's allowance is used

What it adds on the way:
  - The model is chosen here, never by the caller (GROQ_MODELS, or the best free text models Groq lists).
  - A busy model (HTTP 429/5xx) is retried after the wait Groq asks for, then the next model is tried.
  - Limits: calls per visitor per 10 minutes, and calls per day for the whole site. Refusals are plain text,
    which the runtime shows to the visitor as they are.
  - Cache: an identical conversation (the same messages and tools) is answered from memory, replaying the
    stream that was recorded the first time. The sample questions cost one Groq call each, once.
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import os
import re
import time
from collections import defaultdict, deque

import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse, PlainTextResponse, StreamingResponse

_cache: dict[str, tuple[float, str, str]] = {}   # key -> (time, recorded stream, model)


def cache_get(_table: str, key: str, max_age_s: int):
    hit = _cache.get(key)
    if hit and time.time() - hit[0] <= max_age_s:
        return {"body": hit[1]}
    return None


def cache_put(_table: str, key: str, body: str, model: str | None = None) -> None:
    if len(_cache) > 500:   # keep memory small: drop the oldest entries
        for old in sorted(_cache, key=lambda k: _cache[k][0])[:100]:
            _cache.pop(old, None)
    _cache[key] = (time.time(), body, model or "")

router = APIRouter(prefix="/api/llm", tags=["llm"])

UPSTREAM = os.environ.get("LLM_UPSTREAM", "https://api.groq.com/openai/v1").rstrip("/")
PER_VISITOR = int(os.environ.get("LLM_CALLS_PER_VISITOR", "60"))      # per 10 minutes; one question is ~3-6 calls
PER_DAY = int(os.environ.get("LLM_CALLS_PER_DAY", "1500"))
CACHE_AGE = int(os.environ.get("LLM_CACHE_SECONDS", str(7 * 24 * 3600)))
MAX_BODY = 400_000          # bytes; a whole conversation with tool schemas is far below this
MAX_WAIT = 15.0             # longest pause for a busy model before trying another one
PASS_KEYS = {"messages", "tools", "tool_choice", "temperature", "max_tokens", "top_p"}
SKIP = re.compile(r"guard|whisper|tts|audio|speech|embed|vision|image|compound|prompt", re.I)

_visitor_calls: dict[str, deque] = defaultdict(deque)
_day = {"date": "", "calls": 0}
_models = {"list": [], "at": 0.0}


def api_key() -> str:
    return os.environ.get("GROQ_API_KEY", "").strip()


def enabled() -> bool:
    return bool(api_key())


def refuse(status: int, text: str) -> PlainTextResponse:
    """Plain text, so the runtime shows the sentence itself to the visitor (runtime/llm.js)."""
    return PlainTextResponse(text, status_code=status)


def visitor_of(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    return (forwarded.split(",")[0].strip() if forwarded else "") or (request.client.host if request.client else "?")


def take_allowance(visitor: str) -> str | None:
    """Count one call. Returns a refusal sentence when a limit is reached, else None."""
    now = time.time()
    today = time.strftime("%Y-%m-%d", time.gmtime(now))
    if _day["date"] != today:
        _day.update(date=today, calls=0)
    if _day["calls"] >= PER_DAY:
        return "Flukeline's assistant has used today's allowance. Please try again tomorrow, or use the page directly."
    calls = _visitor_calls[visitor]
    while calls and calls[0] < now - 600:
        calls.popleft()
    if len(calls) >= PER_VISITOR:
        return "You are asking very fast. Please wait a few minutes and ask again."
    calls.append(now)
    _day["calls"] += 1
    return None


async def model_list(client: httpx.AsyncClient) -> list[str]:
    """GROQ_MODELS from the environment, or the best free text models Groq lists (refreshed hourly)."""
    configured = [m.strip() for m in os.environ.get("GROQ_MODELS", "").split(",") if m.strip()]
    if configured:
        return configured
    if _models["list"] and time.time() - _models["at"] < 3600:
        return _models["list"]
    try:
        r = await client.get(f"{UPSTREAM}/models", headers={"Authorization": f"Bearer {api_key()}"})
        ids = [m["id"] for m in r.json().get("data", [])] if r.status_code == 200 else []
    except (httpx.HTTPError, ValueError):
        ids = []
    picked = [i for i in ids if re.search(r"gpt-oss|llama|qwen|kimi", i, re.I) and not SKIP.search(i)]
    size = lambda i: max([int(n) for n in re.findall(r"(\d+)b", i.lower())] or [0])  # noqa: E731  bigger models first
    picked.sort(key=lambda i: (-size(i), i))
    _models.update(list=picked or ["llama-3.3-70b-versatile"], at=time.time())
    return _models["list"]


def retry_after(response: httpx.Response) -> float:
    try:
        return float(response.headers.get("retry-after", "2"))
    except ValueError:
        return 2.0


def cache_key(body: dict) -> str:
    stable = json.dumps({"messages": body.get("messages"), "tools": body.get("tools")}, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(stable.encode("utf-8")).hexdigest()


async def replay(text: str):
    """Send a recorded stream again, in small pieces, so it still types out like a live answer."""
    for line in text.splitlines(keepends=True):
        yield line.encode("utf-8")
        if line.startswith("data:"):
            await asyncio.sleep(0.01)


@router.get("/status")
async def status():
    return {"enabled": enabled(), "upstream": UPSTREAM, "callsToday": _day["calls"], "callsPerDay": PER_DAY,
            "callsPerVisitorPer10Min": PER_VISITOR, "models": _models["list"] or None}


@router.get("/models")
async def models():
    if not enabled():
        raise HTTPException(503, "Flukeline's assistant is not set up on this server")
    async with httpx.AsyncClient(timeout=15) as client:
        ids = await model_list(client)
    return {"object": "list", "data": [{"id": i, "object": "model", "owned_by": "flukeline-proxy"} for i in ids]}


@router.post("/chat/completions")
async def chat(request: Request):
    if not enabled():
        return refuse(503, "Flukeline's assistant is not set up on this server yet (no GROQ_API_KEY in backend/.env). You can still use the page directly.")
    raw = await request.body()
    if len(raw) > MAX_BODY:
        return refuse(413, "This conversation is too long. Select New chat and ask again.")
    try:
        incoming = json.loads(raw)
        assert isinstance(incoming.get("messages"), list) and incoming["messages"]
    except (ValueError, AssertionError):
        return refuse(400, "The request was not understood.")
    body = {k: v for k, v in incoming.items() if k in PASS_KEYS}
    body["stream"] = True          # the runtime always reads a stream

    key = cache_key(body)
    hit = cache_get("llm_cache", key, CACHE_AGE)
    if hit:
        return StreamingResponse(replay(hit["body"]), media_type="text/event-stream", headers={"X-Cache": "HIT"})

    refusal = take_allowance(visitor_of(request))
    if refusal:
        return refuse(429, refusal)

    client = httpx.AsyncClient(timeout=httpx.Timeout(90, connect=10))
    headers = {"Authorization": f"Bearer {api_key()}", "Content-Type": "application/json"}
    last: httpx.Response | None = None
    try:
        candidates = await model_list(client)
        attempts = [m for m in candidates for _ in range(2)]   # each model gets a second try after a pause
        for i, model in enumerate(attempts):
            req = client.build_request("POST", f"{UPSTREAM}/chat/completions", json={**body, "model": model}, headers=headers)
            upstream = await client.send(req, stream=True)
            if upstream.status_code == 200:
                return StreamingResponse(relay(upstream, client, key, model), media_type="text/event-stream",
                                         headers={"X-Cache": "MISS", "X-Model": model})
            await upstream.aread()
            last = upstream
            await upstream.aclose()
            if upstream.status_code not in (429, 500, 502, 503, 504):
                # a real error in the request (bad tool schema, say): pass it on, it will not get better
                await client.aclose()
                return JSONResponse(safe_json(upstream), status_code=upstream.status_code)
            pause = min(retry_after(upstream), MAX_WAIT) if upstream.status_code == 429 else 1.0
            same_model_next = i + 1 < len(attempts) and attempts[i + 1] == model
            if same_model_next and pause <= MAX_WAIT:
                await asyncio.sleep(pause)
    except httpx.HTTPError:
        await client.aclose()
        return refuse(502, "The AI provider could not be reached. Please try again in a moment.")
    await client.aclose()
    if last is not None and last.status_code == 429:
        return refuse(429, "The free AI models are busy right now. Please wait about a minute and ask again.")
    return refuse(503, "The AI provider is not answering right now. Please try again in a moment.")


def safe_json(response: httpx.Response):
    try:
        return response.json()
    except ValueError:
        return {"error": {"message": response.text[:500]}}


async def relay(upstream: httpx.Response, client: httpx.AsyncClient, key: str, model: str):
    """Pass Groq's stream through unchanged, and keep a copy for the cache if it ends cleanly."""
    recorded: list[str] = []
    finished = False
    try:
        async for chunk in upstream.aiter_bytes():   # decoded: if Groq gzips, the browser still gets plain text
            recorded.append(chunk.decode("utf-8", errors="replace"))
            yield chunk
        text = "".join(recorded)
        finished = "data: [DONE]" in text
    finally:
        await upstream.aclose()
        await client.aclose()
        if finished:
            cache_put("llm_cache", key, "".join(recorded), model)
