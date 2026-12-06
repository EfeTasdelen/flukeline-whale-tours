"""Flukeline backend (FastAPI): serves the tour booking site and its assistant's model from one address.

Flukeline is a separate company from Deepwatch, so it runs its own server with its own AI key.
Run from the repository root:
    .venv\\Scripts\\python -m uvicorn backend.app:app --host 127.0.0.1 --port 5530     (start.bat does this)
Then open http://127.0.0.1:5530

  /api/llm/...           LLM proxy to Groq with Flukeline's key from backend/.env (llm_proxy.py)
  /api/catalog, /api/places, /api/reservations...   tours and reservations in SQLite (data_api.py, db.py)
  /agent-manifest.json   the manifest, pointing the runtime at /api/llm when a key is set, so visitors need no key
  everything else        the static site, with the same file types and headers as tools/serve.py

When Deepwatch's guide asks Flukeline, Flukeline's agent runs in the visitor's browser on Deepwatch's model (the
calling site pays, as the challenge's runtime does it). This server's key pays for chats on Flukeline's own page.
"""
from __future__ import annotations

import json
import mimetypes
from pathlib import Path

from dotenv import load_dotenv

BACKEND = Path(__file__).resolve().parent
ROOT = BACKEND.parent   # the repository root
load_dotenv(BACKEND / ".env")   # GROQ_API_KEY and the optional limits; must run before llm_proxy reads them

from fastapi import FastAPI, HTTPException, Request                     # noqa: E402
from fastapi.responses import FileResponse, JSONResponse                # noqa: E402

from . import data_api, llm_proxy                                       # noqa: E402

TYPES = {".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css",
         ".html": "text/html", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2",
         ".txt": "text/plain", ".md": "text/markdown"}

# Read by other agent sites, such as Deepwatch, so they get Access-Control-Allow-Origin: *
PUBLIC_AGENT_FILES = {"agent-manifest.json", "flukeline_tours.network.json", "links.json", "agent-mcp.json",
                      ".well-known/nsdeploy.json", ".well-known/nsdeploy-agent.json"}

# Never served: the server's code and key, and the tests
PRIVATE_TOP = {"backend", "tests", "tools", ".venv", ".git", "__pycache__", ".pytest_cache"}
PRIVATE_NAMES = {".env", ".env.example", ".gitignore", "requirements.txt", "start.bat"}

app = FastAPI(title="Flukeline API", version="1.0", docs_url="/api/docs", redoc_url=None, openapi_url="/api/openapi.json")
app.include_router(llm_proxy.router)
app.include_router(data_api.router)   # before the static catch-all below


def site_headers(rel: str) -> dict:
    headers = {"Cache-Control": "no-cache"}
    if rel in PUBLIC_AGENT_FILES:
        headers["Access-Control-Allow-Origin"] = "*"
    if rel == "runtime/sandbox-worker.js":
        headers["Content-Security-Policy"] = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'"
    return headers


@app.get("/agent-manifest.json")
def manifest(request: Request):
    """The manifest on disk, plus this server's LLM proxy as the site-paid default when a key is set."""
    data = json.loads((ROOT / "agent-manifest.json").read_text(encoding="utf-8"))
    if llm_proxy.enabled():
        origin = str(request.base_url).rstrip("/")
        data["llm_router"] = {**data.get("llm_router", {}), "base_url": f"{origin}/api/llm",
                              "publisher_funded": True, "mock": False}
        data.setdefault("deployment", {}).update(mode="server", publisher_funded_proxy=True)
    return JSONResponse(data, headers=site_headers("agent-manifest.json"))


@app.get("/{path:path}")
def static(path: str):
    rel = path.strip("/")
    parts = Path(rel).parts
    if any(p.startswith("..") for p in parts) or (parts and (parts[0] in PRIVATE_TOP or parts[-1] in PRIVATE_NAMES)) \
            or rel.endswith((".py", ".env")):
        raise HTTPException(404)
    file = (ROOT / rel).resolve()
    if ROOT not in file.parents and file != ROOT:
        raise HTTPException(404)
    if file.is_dir():
        file = file / "index.html"
        rel = (rel + "/index.html").lstrip("/")
    if not file.is_file():
        raise HTTPException(404)
    media = TYPES.get(file.suffix.lower()) or mimetypes.guess_type(file.name)[0] or "application/octet-stream"
    return FileResponse(file, media_type=media, headers=site_headers(rel))
