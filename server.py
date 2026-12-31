#!/usr/bin/env python3
"""우리집 놀이터 로컬 서버.
  python3 server.py          이 컴퓨터에서만 접속
  python3 server.py --lan    같은 와이파이의 태블릿/폰에서도 접속
"""
import argparse, functools, posixpath, urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PUBLIC = ("games", "family")  # 이 폴더들과 index.html만 공개


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def send_head(self):
        path = posixpath.normpath(urllib.parse.unquote(urllib.parse.urlsplit(self.path).path))
        parts = [p for p in path.split("/") if p]
        hidden = any(p.startswith(".") for p in parts)
        if hidden or (parts and parts != ["index.html"] and parts[0] not in PUBLIC):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--lan", action="store_true", help="같은 네트워크의 기기에 공개")
    a = ap.parse_args()
    srv = ThreadingHTTPServer(("0.0.0.0" if a.lan else "127.0.0.1", a.port),
                              functools.partial(Handler, directory=str(ROOT)))
    print(f"http://localhost:{a.port}", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
