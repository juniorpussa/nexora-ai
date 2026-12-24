"""Baixa os dois modelos da versão fixada e confere SHA-256."""
import hashlib, urllib.request
from pathlib import Path
base="https://www.modelscope.cn/models/RapidAI/RapidOCR/resolve/v3.10.0/onnx/PP-OCRv5/"
items={
 "det/ch_PP-OCRv5_det_mobile.onnx":"4d97c44a20d30a81aad087d6a396b08f786c4635742afc391f6621f5c6ae78ae",
 "rec/latin_PP-OCRv5_rec_mobile.onnx":"b20bd37c168a570f583afbc8cd7925603890efbcdc000a59e22c269d160b5f5a",
}
folder=Path(__file__).resolve().parent/"models"
folder.mkdir(exist_ok=True)
for path,sha in items.items():
    target=folder/Path(path).name
    if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest()==sha:
        print("Já verificado:",target.name)
        continue
    with urllib.request.urlopen(base+path,timeout=120) as f: data=f.read()
    if hashlib.sha256(data).hexdigest()!=sha:
        raise RuntimeError("SHA-256 incorreto: "+path)
    target.write_bytes(data)
    print("Verificado:",target.name)
