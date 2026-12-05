"""Serves Flukeline on http://127.0.0.1:5530 for local testing, without the backend.

Python's own `python -m http.server` takes file types from the Windows registry, and on
many computers it sends `.mjs` files with the wrong type, so the browser refuses to load
the agent runtime. This server sets the types itself, sends no-cache headers, and adds
`Access-Control-Allow-Origin: *` to the public agent files, so other agent sites can read
them, as the challenge asks.

Usage: python tools/serve.py [port]   (default 5530)
"""
import http.server
import os
import sys

PUBLIC_AGENT_FILES = {
    "/agent-manifest.json",
    "/links.json",
    "/agent-mcp.json",
    "/.well-known/nsdeploy.json",
    "/.well-known/nsdeploy-agent.json",
    "/flukeline_tours.network.json",
}

PRIVATE_TOP = {"backend", "tests", "tools", ".venv", ".git", "__pycache__", ".pytest_cache"}
PRIVATE_NAMES = {".gitignore", "requirements.txt", "start.bat"}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".json": "application/json",
        ".css": "text/css",
        ".html": "text/html",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".woff2": "font/woff2",
    }

    def guess_type(self, path):
        # Decide the type from our own table first: the Windows registry often says
        # text/plain for .mjs, and browsers refuse a module sent as text/plain.
        ext = os.path.splitext(path.split("?", 1)[0])[1].lower()
        if ext in self.extensions_map:
            return self.extensions_map[ext]
        return super().guess_type(path)

    def send_head(self):
        # Never serve the server's own files (backend/.env holds the AI key).
        parts = [x for x in self.path.split("?", 1)[0].split("/") if x]
        if parts and (parts[0] in PRIVATE_TOP or parts[-1] in PRIVATE_NAMES or parts[-1].startswith(".env")):
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        path = self.path.split("?", 1)[0]
        self.send_header("Cache-Control", "no-cache")
        if path in PUBLIC_AGENT_FILES:
            self.send_header("Access-Control-Allow-Origin", "*")
        if path.endswith("/runtime/sandbox-worker.js"):
            self.send_header("Content-Security-Policy",
                             "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # On Windows, address reuse lets a second server share a port that an older one
    # still holds, and the old one keeps answering. Refuse a taken port instead.
    allow_reuse_address = False

    def server_bind(self):
        import socket
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5530
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    try:
        server = Server(("127.0.0.1", port), Handler)
    except OSError:
        print(f"Port {port} is already in use, probably by an older server window.")
        print("Close every other black server window, then double-click start.bat again.")
        input("Press Enter to close this window.")
        return
    print(f"Flukeline is running at http://127.0.0.1:{port}  (close this window to stop)")
    server.serve_forever()


if __name__ == "__main__":
    main()
