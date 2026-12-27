import importlib.util
import pathlib
import json
import http.client
import threading
import time
from http.server import ThreadingHTTPServer

p = pathlib.Path(__file__).resolve().parents[1] / "integrations/eversolo/bridge.py"
spec = importlib.util.spec_from_file_location("bridge", p)
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)

assert b.private_ip("192.168.1.15") == "192.168.1.15"
for bad in ("127.0.0.1", "8.8.8.8", "169.254.169.254", "192.168.1.1:9529", "http://192.168.1.1", "example.com", "::1"):
    try:
        b.private_ip(bad)
    except ValueError:
        pass
    else:
        raise AssertionError(bad)
assert set(b.PATHS) == {"state", "model", "inputs"}
assert all("get" in path and "?" not in path for path in b.PATHS.values())
assert b.NoRedirect().redirect_request(None, None, None, None, None, None) is None
model = {"model": "Synthetic Play CD", "version": "0-test", "mac": "DO_NOT_EXPORT"}
state = {"state": 3, "playType": 5, "playingMusic": {"title": "Track", "artist": "Fixture", "album": "Album"},
         "everSoloPlayInfo": {"everSoloPlayAudioInfo": {"songName": "External stale"}},
         "position": 21000, "duration": 180000, "volumeData": {"currenttVolume": 20, "maxVolume": 100, "isMute": False}}
inputs = {"inputData": [{"name": "CD"}, {"name": "PHONO"}], "inputIndex": 0}
s = b.normalize(model, state, inputs)
assert s["track"] == "Track" and s["duration"] == 180 and s["position"] == 21
assert s["volume"] == 20 and "DO_NOT_EXPORT" not in json.dumps(s)
assert b.normalize(model, state, {**inputs, "inputIndex": 1})["track"] == ""
assert b.normalize(model, {**state, "state": 0}, inputs)["album"] == ""
assert b.normalize(model, {**state, "position": 999999}, inputs)["position"] is None
calls = []
def read(key):
    calls.append(key)
    return {"model": model, "state": state, "inputs": inputs}[key]
device = b.Device(read)
server = ThreadingHTTPServer(("127.0.0.1", 0), b.handler_for(device, "pairing_code", 0))
port = server.server_address[1]
server.RequestHandlerClass = b.handler_for(device, "pairing_code", port)
thread = threading.Thread(target=server.serve_forever, daemon=True); thread.start()
def req(method, headers, path="/v1/status"):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    c.request(method, path, headers=headers)
    r = c.getresponse()
    result = r.status, dict(r.getheaders()), r.read()
    c.close()
    return result
try:
    origin = {"Origin": b.ORIGIN}
    good = {**origin, "Authorization": "Bearer pairing_code"}
    assert req("GET", {})[0] == 403
    assert req("GET", {"Origin": "https://evil.example", "Authorization": good["Authorization"]})[0] == 403
    assert req("GET", {**good, "Host": "evil.example"})[0] == 403
    assert req("GET", origin)[0] == 401
    assert req("GET", good, "/v1/status?x=1")[0] == 403
    assert req("POST", good)[0] == 405
    assert calls == []
    status, headers, body = req("OPTIONS", {**origin,"Access-Control-Request-Method":"GET","Access-Control-Request-Private-Network":"true"})
    assert status == 204 and headers["Access-Control-Allow-Origin"] == b.ORIGIN and headers["Access-Control-Allow-Private-Network"] == "true"
    status, headers, body = req("GET", good)
    assert status == 200 and headers["Cache-Control"] == "no-store" and json.loads(body)["album"] == "Album"
    assert req("GET", good)[0] == 200 and len(calls) == 3
    device.at = time.monotonic() - 4
    device.read = lambda key: (_ for _ in ()).throw(ValueError("unavailable"))
    assert req("GET", good)[0] == 503
    assert req("GET", good)[0] == 503
finally:
    server.shutdown(); server.server_close(); thread.join()
print("F22 bridge: private-IP restriction, fixed read endpoints, no redirects, Origin/Host/token, CORS preflight, read-only, bounded sampling and no stale response PASS")
