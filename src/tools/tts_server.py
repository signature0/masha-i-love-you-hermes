#!/usr/bin/env python3
# MISHIMA-STEAL-7 (list #7): local Piper TTS for Padezh verb forms.
#   python3 src/tools/tts_server.py [--port 8128] [--voices-dir ~/.local/share/piper-voices]
# GET /audio?text=читала&voice=ru_RU-irina-medium.onnx
#   -> synthesized WAV (22050 Hz mono PCM). In-process LRU cache, per-text.
# GET /health -> voice files present.
import argparse, hashlib, os, subprocess, threading, wave
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

VOICES = {}  # filled at startup
LOCK = threading.Lock()

def synth(text, voice):
    key = (voice, text)
    with LOCK:
        if key in VOICES:
            return VOICES[key]
    path = os.path.expanduser(os.path.join(VOICES["dir"], voice))
    if not os.path.exists(path):
        return None
    stem = "/tmp/padezh-tts-" + hashlib.md5((voice + "|" + text).encode()).hexdigest()[:16]
    tmp, txt = stem + ".wav", stem + ".txt"
    try:
        with open(txt, "w", encoding="utf-8") as f:
            f.write(text)
        p = subprocess.run(
            [VOICES["piper"], "-m", path, "-f", tmp, "-i", txt],
            capture_output=True, timeout=60,
        )
        if p.returncode != 0:
            return None
        with open(tmp, "rb") as f:
            data = f.read()
        with LOCK:
            VOICES[key] = data
            if len(VOICES) > 500:  # bound the cache
                for k in list(VOICES)[:100]:
                    del VOICES[k]
        return data
    except Exception:
        return None
    finally:
        for f in (tmp, txt):
            try: os.remove(f)
            except OSError: pass

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _cors(self):
        # MISHIMA-STEAL-7: the game page (127.0.0.1:8127) fetches audio cross-origin
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Private-Network", "true")
    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Max-Age", "86400")
        self.end_headers()

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/health":
            body = b"{" + b"".join((('"%s": "%s"' % (v, os.path.join(VOICES['dir'], v))).encode()) for v in sorted(VOICES['voices'])) + b"}"
            self.send_response(200); self.send_header("Content-Type", "application/json")
            self._cors()
            self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
            return
        if u.path == "/audio":
            q = parse_qs(u.query)
            text = q.get("text", [""])[0]
            voice = q.get("voice", [VOICES["default"]])[0]
            if not text or len(text) > 80 or voice not in VOICES["voices"]:
                self.send_response(400); self.end_headers(); return
            data = synth(text, voice)
            if data is None:
                self.send_response(404); self.end_headers(); return
            self.send_response(200)
            self.send_header("Content-Type", "audio/wav")
            self._cors()
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "public, max-age=86400")
            self.end_headers(); self.wfile.write(data)
            return
        self.send_response(404); self.end_headers()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8128)
    # MISHIMA-PLAY: bind host so the game is reachable from other devices (Tailscale/LAN).
    # Default stays 127.0.0.1 — nothing changes unless --host is passed.
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--voices-dir", default="~/.local/share/piper-voices")
    ap.add_argument("--piper", default=os.path.expanduser("~/.config/piper/venv/bin/piper"))
    ap.add_argument("--default-voice", default="ru_RU-irina-medium.onnx")
    a = ap.parse_args()
    vdir = os.path.expanduser(a.voices_dir)
    VOICES["dir"] = vdir
    VOICES["piper"] = a.piper
    VOICES["default"] = a.default_voice
    VOICES["voices"] = {f for f in os.listdir(vdir) if f.endswith(".onnx")}
    if a.default_voice not in VOICES["voices"]:
        raise SystemExit("default voice %s missing in %s" % (a.default_voice, vdir))
    srv = ThreadingHTTPServer((a.host, a.port), H)
    print("padezh tts on %s:%d, voices: %s" % (a.host, a.port, sorted(VOICES["voices"])))
    srv.serve_forever()

if __name__ == "__main__":
    main()
