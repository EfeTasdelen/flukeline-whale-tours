"""Tests for Flukeline's server. No key or internet needed.
Run from the repository root: .venv\\Scripts\\python -m pytest backend -q
"""
import importlib

from fastapi.testclient import TestClient


def client(monkeypatch, key):
    monkeypatch.setenv("GROQ_API_KEY", key)
    from backend import app as app_module
    importlib.reload(app_module)
    return TestClient(app_module.app)


def test_manifest_uses_this_server_when_a_key_is_set(monkeypatch):
    data = client(monkeypatch, "test-key").get("/agent-manifest.json").json()
    assert data["llm_router"]["publisher_funded"] is True
    assert data["llm_router"]["base_url"].endswith("/api/llm")
    assert data["networks"][0]["name"] == "flukeline_tours"


def test_manifest_without_key_keeps_the_file(monkeypatch):
    data = client(monkeypatch, "").get("/agent-manifest.json").json()
    assert "publisher_funded" not in data["llm_router"]


def test_chat_without_key_says_so_in_plain_text(monkeypatch):
    r = client(monkeypatch, "").post("/api/llm/chat/completions", json={"messages": [{"role": "user", "content": "hi"}]})
    assert r.status_code == 503
    assert "backend/.env" in r.text


def test_site_and_public_files(monkeypatch):
    c = client(monkeypatch, "")
    assert "Flukeline" in c.get("/").text
    assert c.get("/flukeline_tours.network.json").headers["access-control-allow-origin"] == "*"
    assert c.get("/bridge/action-bridge.html").status_code == 200
    assert c.get("/js/app.js").headers["content-type"].startswith("text/javascript")


def test_private_files_are_not_served(monkeypatch):
    c = client(monkeypatch, "")
    for private in ["/backend/app.py", "/backend/.env", "/backend/.env.example", "/tests/site_harness.mjs"]:
        assert c.get(private).status_code == 404, private
