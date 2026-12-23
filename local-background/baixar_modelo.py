"""Explicit one-time download, authenticated by known SHA-256."""
import hashlib
import os
from pathlib import Path
import urllib.request

URL = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx"
SHA = "5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333"
SIZE = 224005088
target = Path(__file__).resolve().parent / "models" / "birefnet-general-lite.onnx"
def valid(path):
    if not path.is_file() or path.stat().st_size != SIZE:
        return False
    with path.open("rb") as f:
        return hashlib.file_digest(f,"sha256").hexdigest()==SHA
if valid(target):
    print("Modelo já verificado.")
else:
    target.parent.mkdir(exist_ok=True)
    pending = target.with_suffix(".download")
    print("Baixando o modelo BiRefNet (214 MiB) uma única vez...")
    try:
        total = 0
        with urllib.request.urlopen(URL, timeout=90) as response, pending.open("wb") as out:
            while chunk:=response.read(1024*1024):
                total += len(chunk)
                if total>SIZE:
                    raise RuntimeError("Arquivo excede o tamanho esperado.")
                out.write(chunk)
                if total%(20*1024*1024)==0: print(f"{total//1024//1024} MiB...",flush=True)
        if not valid(pending): raise RuntimeError("Modelo inválido: SHA-256/tamanho incorretos.")
        os.replace(pending,target)
    finally:
        pending.unlink(missing_ok=True)
    print("Modelo verificado.")
