#!/usr/bin/env python3
"""Discoteca: experimental read-only LAN bridge. No credentials or collection data."""
import argparse
import hmac
import ipaddress
import json
import secrets
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import build_opener, ProxyHandler, HTTPRedirectHandler, Request

PORT = 8765
ORIGIN = "https://chollomaton.github.io"
PATHS = {
    "state": "/ZidooMusicControl/v2/getState",
    "model": "/ControlCenter/getModel",
    "inputs": "/ZidooMusicControl/v2/getInputAndOutputList",
}
PRIVATE = tuple(ipaddress.ip_network(x) for x in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))

def private_ip(value):
    ip = ipaddress.IPv4Address(value)
    if not any(ip in block for block in PRIVATE) or ip.is_multicast or ip.is_unspecified:
        raise ValueError("Indica una IPv4 privada de tu Eversolo (sin URL ni puerto).")
    return str(ip)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def read_device(ip, key):
    # Fixed endpoint whitelist, no DNS, proxies, redirects, write methods or user URLs.
    host = private_ip(ip)
    req = Request(f"http://{host}:9529{PATHS[key]}", headers={"Accept": "application/json"}, method="GET")
    with build_opener(ProxyHandler({}), NoRedirect()).open(req, timeout=3) as reply:
        if reply.status != 200:
            raise ValueError("Respuesta no válida")
        raw = reply.read(262145)
    if len(raw) > 262144:
        raise ValueError("Respuesta demasiado grande")
    value = json.loads(raw)
    if not isinstance(value, dict) or value.get("status", 200) != 200:
        raise ValueError("Respuesta no válida")
    return value

def obj(value):
    return value if isinstance(value, dict) else {}

def txt(value):
    return value.strip()[:240] if isinstance(value, str) else ""

def bounded(value, limit):
    return value if type(value) in (int, float) and 0 <= value <= limit else None

def normalize(model, state, inputs):
    """Known fields only. Device values are tentative until tested on Play CD."""
    model, state, inputs = obj(model), obj(state), obj(inputs)
    model_name = txt(model.get("model")) or txt(model.get("modelName"))
    firmware = txt(model.get("firmwareVersion")) or txt(model.get("version")) or txt(model.get("softVersion"))
    status = {0: "idle", 3: "playing", 4: "paused"}.get(state.get("state"), "unknown") if type(state.get("state")) is int else "unknown"
    sources = inputs.get("inputData")
    index = inputs.get("inputIndex")
    source = txt(obj(sources[index]).get("name")) if isinstance(sources, list) and type(index) is int and 0 <= index < len(sources) else ""
    analog = any(term in source.lower() for term in ("phono", "line in", "line-in", "analog", "rca", "aux"))
    modern = obj(obj(state.get("everSoloPlayInfo")).get("everSoloPlayAudioInfo"))
    legacy = obj(state.get("playingMusic"))
    # Select one coherent metadata representation. Never combine competing album/track data.
    # Known playType 5: internal player; 4/6: external. For unknown firmware use
    # modern metadata only, not a possibly stale playingMusic record.
    ptype = state.get("playType")
    if ptype == 5:
        track, artist, album = (txt(legacy.get(k)) for k in ("title", "artist", "album"))
    else:
        track, artist, album = (txt(modern.get(k)) for k in ("songName", "artistName", "albumName"))
    if analog or status not in ("playing", "paused"):
        track = artist = album = ""
    duration = bounded(state.get("duration"), 86400000)
    position = bounded(state.get("position"), 86400000)
    if duration is None or position is None or position > duration or analog or status not in ("playing", "paused"):
        position = None
    if not duration or analog or status not in ("playing", "paused"):
        duration = None
    vol = obj(state.get("volumeData"))
    current, maximum = bounded(vol.get("currenttVolume"), 200), bounded(vol.get("maxVolume"), 200)
    volume = round(100 * current / maximum) if current is not None and maximum and current <= maximum else None
    return {"schema": 1, "model": model_name, "firmware": firmware, "source": source,
            "state": status, "track": track, "artist": artist, "album": album,
            "position": position / 1000 if position is not None else None,
            "duration": duration / 1000 if duration is not None else None, "volume": volume,
            "muted": vol.get("isMute") if type(vol.get("isMute")) is bool else None,
            "observed": int(time.time() * 1000)}

class Device:
    def __init__(self, read):
        self.read = read
        self.lock = threading.Lock()
        self.snapshot = None
        self.at = 0

    def status(self):
        # A maximum of one probe per 3 s even with concurrent tabs. No stale
        # cached state is returned after a failed device request.
        with self.lock:
            now = time.monotonic()
            if now - self.at < 3 and self.at:
                if self.snapshot is None:
                    raise ValueError("Equipo no disponible")
                return self.snapshot
            self.snapshot = None
            try:
                state = self.read("state")
                if not isinstance(state, dict) or "state" not in state:
                    raise ValueError("Estado no reconocido")
                try:
                    model = self.read("model")
                except Exception:
                    model = {}
                try:
                    inputs = self.read("inputs")
                except Exception:
                    inputs = {}
                self.snapshot = normalize(model, state, inputs)
                return self.snapshot
            finally:
                self.at = time.monotonic()

def handler_for(device, token, port=PORT):
    allowed_host = f"127.0.0.1:{port}"
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass  # never log headers, pairing codes, or listening data

        def common(self, status, content=b"", cors=False):
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Length", str(len(content)))
            if cors:
                self.send_header("Access-Control-Allow-Origin", ORIGIN)
                self.send_header("Vary", "Origin")
                self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
                self.send_header("Access-Control-Allow-Headers", "Authorization")
                if self.headers.get("Access-Control-Request-Private-Network") == "true":
                    self.send_header("Access-Control-Allow-Private-Network", "true")
            self.end_headers()
            if content:
                self.wfile.write(content)

        def valid_request(self):
            return self.path == "/v1/status" and self.headers.get("Host") == allowed_host and self.headers.get("Origin") == ORIGIN

        def do_OPTIONS(self):
            if not self.valid_request() or self.headers.get("Access-Control-Request-Method") != "GET":
                self.common(403)
                return
            self.common(204, cors=True)

        def do_GET(self):
            if not self.valid_request():
                self.common(403)
                return
            supplied = self.headers.get("Authorization", "")
            if not hmac.compare_digest(supplied.encode(), ("Bearer " + token).encode()):
                self.common(401, b'{"error":"pairing"}', True)
                return
            try:
                data = json.dumps(device.status(), ensure_ascii=False, allow_nan=False).encode()
                self.common(200, data, True)
            except Exception:
                self.common(503, b'{"error":"device_unavailable"}', True)

        def do_POST(self):
            self.common(405)
    return Handler

def main():
    parser = argparse.ArgumentParser(description="Puente experimental de solo lectura para Discoteca y Eversolo")
    parser.add_argument("--ip", required=True, help="Dirección IPv4 privada del equipo")
    parser.add_argument("--snapshot", action="store_true", help="Imprime una lectura JSON para importar manualmente; no inicia servidor")
    args = parser.parse_args()
    try:
        ip = private_ip(args.ip)
    except ValueError as exc:
        parser.error(str(exc))
    device = Device(lambda key: read_device(ip, key))
    if args.snapshot:
        try:
            print(json.dumps(device.status(), ensure_ascii=False, allow_nan=False))
        except Exception:
            parser.exit(1, "No se pudo leer el equipo. No se ha generado ninguna escucha.\n")
        return
    token = secrets.token_urlsafe(24)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), handler_for(device, token))
    print("Discoteca · puente local experimental (solo lectura).", flush=True)
    print("Código de sesión (no es una clave de GitHub ni Discogs):", token, flush=True)
    print("Abre Discoteca → Escucha Hi-Fi → Eversolo. Ctrl+C para cerrar.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
