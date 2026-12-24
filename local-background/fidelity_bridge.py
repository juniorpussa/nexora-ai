"""Contrato CPU local para triagem de fidelidade; apenas compara, nunca aprova Hero."""
import base64
import hashlib
import io
import json
import math
from pathlib import Path
import re
import subprocess
import tempfile

from PIL import Image, UnidentifiedImageError

HERE = Path(__file__).resolve().parent
MAX_IMAGE = 5 * 1024 * 1024
MAX_RESULT = 12 * 1024 * 1024
MAX_BODY = 24 * 1024 * 1024
MAX_PIXELS = 12_000_000
MODELS = {
    "ch_PP-OCRv5_det_mobile.onnx": "4d97c44a20d30a81aad087d6a396b08f786c4635742afc391f6621f5c6ae78ae",
    "latin_PP-OCRv5_rec_mobile.onnx": "b20bd37c168a570f583afbc8cd7925603890efbcdc000a59e22c269d160b5f5a",
}
TYPES = {"image/png": ("PNG", ".png"), "image/jpeg": ("JPEG", ".jpg"), "image/webp": ("WEBP", ".webp")}

class InvalidRequest(ValueError):
    pass

class Unavailable(RuntimeError):
    pass

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def validate_image(item, limit):
    if not isinstance(item, dict) or set(item) != {"mime", "base64"}:
        raise InvalidRequest("Imagem inválida.")
    mime, encoded = item["mime"], item["base64"]
    if not isinstance(mime,str) or mime not in TYPES or not isinstance(encoded, str) or len(encoded) > 4 * ((limit+2)//3):
        raise InvalidRequest("Formato ou tamanho inválido.")
    try:
        raw = base64.b64decode(encoded, validate=True)
        if not 0 < len(raw) <= limit: raise InvalidRequest("Imagem acima do limite.")
        fmt, ext = TYPES[mime]
        with Image.open(io.BytesIO(raw)) as im:
            if im.format != fmt or not 0 < im.width * im.height <= MAX_PIXELS or getattr(im, "n_frames", 1) != 1:
                raise InvalidRequest("Formato, dimensões ou quantidade de quadros inválidos.")
            im.verify()
        # Decode once to prevent malformed/truncated image reaching OpenCV.
        with Image.open(io.BytesIO(raw)) as im: im.load()
        return raw, ext
    except (ValueError, OSError, UnidentifiedImageError, Image.DecompressionBombError) as e:
        raise InvalidRequest("Imagem inválida ou danificada.") from e

def parse(raw):
    try: data=json.loads(raw)
    except (UnicodeError, ValueError, RecursionError) as e: raise InvalidRequest("JSON inválido.") from e
    if not isinstance(data, dict) or set(data) != {"reference","candidate","comparable","brand","grams"}:
        raise InvalidRequest("Campos inválidos.")
    if type(data["comparable"]) is not bool: raise InvalidRequest("Comparabilidade inválida.")
    brand=data["brand"]
    if not isinstance(brand,str) or len(brand)>80 or any(ord(x)<32 or ord(x)==127 for x in brand):
        raise InvalidRequest("Marca inválida.")
    grams=data["grams"]
    if grams is not None and (type(grams) not in (int,float) or not 0 < grams <= 1000000 or not math.isfinite(grams)):
        raise InvalidRequest("Peso inválido.")
    ref, refExt=validate_image(data["reference"], MAX_IMAGE)
    candidate, candExt=validate_image(data["candidate"], MAX_RESULT)
    if sha(ref)==sha(candidate): raise InvalidRequest("Selecione duas imagens diferentes.")
    return ref,refExt,candidate,candExt,data["comparable"],brand.strip(),grams

def ready(folder, python):
    return Path(python).is_file() and all((Path(folder)/"models"/name).is_file() for name in MODELS)

def run(raw, folder, python):
    ref,refExt,cand,candExt,comparable,brand,grams=parse(raw)
    folder=Path(folder)
    if not ready(folder,python): raise Unavailable("OCR local ainda não preparado.")
    for name, digest in MODELS.items():
        with (folder/"models"/name).open("rb") as f:
            if hashlib.file_digest(f,"sha256").hexdigest()!=digest:
                raise Unavailable("Pesos OCR locais não correspondem à versão homologada.")
    with tempfile.TemporaryDirectory(prefix="nx-fidelity-") as tmp:
        a=Path(tmp)/("ref"+refExt); b=Path(tmp)/("candidate"+candExt); out=Path(tmp)/"result.json"
        a.write_bytes(ref); b.write_bytes(cand)
        cmd=[str(python),str(folder/"fidelity.py"),"--reference",str(a),"--candidate",str(b),"--output",str(out)]
        if comparable: cmd.append("--comparable")
        if brand: cmd.append("--brand="+brand)
        if grams is not None: cmd.append("--grams="+str(grams))
        result=subprocess.run(cmd,capture_output=True,timeout=120)
        if result.returncode or not out.is_file() or out.stat().st_size>64*1024:
            raise Unavailable("Não foi possível concluir a triagem local.")
        doc=json.loads(out.read_text(encoding="utf-8"))
    if not isinstance(doc,dict) or not isinstance(doc.get("alerts"),list) or not isinstance(doc.get("review"),list):
        raise Unavailable("Resultado local inválido.")
    # Alertas prevalecem sobre revisão. A resposta nunca tem semântica de aprovação.
    verdict="alert" if doc["alerts"] else ("review" if doc["review"] else "no-alert")
    return {"version":1,"referenceSha256":sha(ref),"candidateSha256":sha(cand),"verdict":verdict,
            "alerts":doc["alerts"],"review":doc["review"],"metrics":doc["metrics"],"externalProviderCalls":0}
