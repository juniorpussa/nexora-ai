"""HTTP contract against the real loopback handler; OCR subprocess is a fixture, not inference."""
import base64
import hashlib
import io
import json
from pathlib import Path
import sys
import tempfile
import threading
from types import SimpleNamespace
from unittest.mock import patch
import http.client
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"local-background"))
try:
    import onnxruntime
except ImportError:
    sys.modules["onnxruntime"] = SimpleNamespace()
import motor
import fidelity_bridge as bridge

# Tiny transport-only fixtures, not product media.
def fixture(color):
    b=io.BytesIO()
    Image.new("RGB",(2,2),color).save(b,"PNG")
    return b.getvalue()
a,b=fixture("red"),fixture("blue")
def entry(raw):
    return {"mime":"image/png","base64":base64.b64encode(raw).decode()}
pair={"reference":entry(a),"candidate":entry(b),"comparable":True,"brand":"example","grams":100}
def encode(d): return json.dumps(d).encode()
temp_paths=[]
def inference_fixture(cmd,**kwargs):
    assert kwargs["timeout"]==120
    ref=Path(cmd[cmd.index("--reference")+1]);cand=Path(cmd[cmd.index("--candidate")+1])
    out=Path(cmd[cmd.index("--output")+1])
    assert ref.read_bytes()==a and cand.read_bytes()==b
    assert "--brand=example" in cmd and "--grams=100" in cmd and "--comparable" in cmd
    temp_paths.append(out.parent)
    out.write_text(json.dumps({"alerts":["RÓTULO"],"review":["cor inconclusiva"],"metrics":{"aspect_delta":0.01}}))
    return SimpleNamespace(returncode=0)

with tempfile.TemporaryDirectory() as folder, motor.HTTPServer(("127.0.0.1",0),motor.LocalHandler) as srv:
    srv.host=f"127.0.0.1:{srv.server_port}";srv.origin="http://"+srv.host;srv.token="test-local-token"
    srv.fidelity_folder=Path(folder);srv.fidelity_python=Path(sys.executable)
    t=threading.Thread(target=srv.serve_forever,daemon=True);t.start()
    def post(body,**extra):
        h={"Host":srv.host,"Origin":srv.origin,"X-Nexora-Token":srv.token,"Content-Type":"application/json"}
        h.update(extra)
        conn=http.client.HTTPConnection("127.0.0.1",srv.server_port,timeout=8)
        try:
            conn.request("POST","/fidelity",body=body,headers=h)
            r=conn.getresponse();return r.status,r.read()
        finally:conn.close()
    try:
        assert post(encode(pair),Origin="https://example.invalid")[0]==403
        assert post(encode(pair),Host="example.invalid")[0]==403
        assert post(encode(pair),**{"X-Nexora-Token":"wrong"})[0]==403
        assert post(encode(pair),**{"Content-Type":"image/png"})[0]==415
        assert post(b"x",**{"Content-Length":str(bridge.MAX_BODY+1)})[0]==413
        assert post(b"invalid")[0]==400
        assert post(encode({**pair,"grams":False}))[0]==400
        assert post(encode({**pair,"candidate":entry(a)}))[0]==400
        assert post(encode({**pair,"candidate":{**entry(b),"mime":"image/jpeg"}}))[0]==400
        assert post(encode(pair))[0]==503
        models=Path(folder)/"models";models.mkdir()
        fake=b"test-only"
        name="test-only.onnx";(models/name).write_bytes(fake)
        with patch.object(bridge,"MODELS",{name:hashlib.sha256(fake).hexdigest()}), patch.object(bridge.subprocess,"run",side_effect=inference_fixture):
            status,raw=post(encode(pair))
            assert status==200
            msg=json.loads(raw)
            assert msg["verdict"]=="alert" and msg["externalProviderCalls"]==0
            assert msg["referenceSha256"]==bridge.sha(a) and msg["candidateSha256"]==bridge.sha(b)
            assert temp_paths and all(not p.exists() for p in temp_paths)
            (models/name).write_bytes(b"corrupt")
            assert post(encode(pair))[0]==503
    finally:srv.shutdown();t.join()
print("OK: 12 HTTP requests; real handler, strict input/model hashes and cleanup; OCR simulated, no external requests.")
