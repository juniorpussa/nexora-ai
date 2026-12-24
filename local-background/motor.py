"""NEXORA V6: reference-preserving local background removal (CPU)."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile
import shutil
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps, UnidentifiedImageError
import fidelity_bridge
from cut_finish import finish_cut, VERSION as CUT_VERSION

HERE = Path(__file__).resolve().parent
MODEL = HERE / "models" / "birefnet-general-lite.onnx"
SHA256 = "5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333"
MAX_BYTES = 5 * 1024 * 1024
MAX_AUDIO_BYTES = 20 * 1024 * 1024
AUDIO_MEDIA = {"audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/mp4", "audio/webm", "audio/ogg", "audio/flac", "application/octet-stream"}
MAX_PIXELS = 12_000_000
Image.MAX_IMAGE_PIXELS = MAX_PIXELS
MEDIA = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}

class BadImage(ValueError):
    pass

def model_hash(path):
    with open(path, "rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()

class Engine:
    def __init__(self, path, threads):
        if model_hash(path) != SHA256:
            raise RuntimeError("Modelo incorreto ou corrompido. Confira o SHA-256.")
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = threads
        opts.inter_op_num_threads = 1
        opts.enable_cpu_mem_arena = False
        opts.enable_mem_pattern = False
        self.session = ort.InferenceSession(str(path), sess_options=opts, providers=["CPUExecutionProvider"])
        self.input = self.session.get_inputs()[0].name

    def cut(self, raw, media):
        try:
            with Image.open(io.BytesIO(raw)) as source:
                if source.format != MEDIA[media] or source.width * source.height > MAX_PIXELS or getattr(source, "n_frames", 1) != 1:
                    raise BadImage("Formato, dimensões ou número de quadros incompatíveis.")
                im = ImageOps.exif_transpose(source).convert("RGBA")
                im.load()
                profile = source.info.get("icc_profile")
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError, SyntaxError) as err:
            raise BadImage("Arquivo de imagem inválido.") from err
        rgb = np.asarray(im.convert("RGB").resize((1024, 1024), Image.Resampling.LANCZOS))
        scale = max(float(rgb.max()), 1e-6)
        levels = np.arange(256, dtype=np.float64) / scale
        tensor = np.empty((1, 3, 1024, 1024), dtype=np.float32)
        for c, (mean, std) in enumerate(zip((.485,.456,.406), (.229,.224,.225))):
            tensor[0,c] = ((levels-mean)/std).astype(np.float32)[rgb[:,:,c]]
        logits = self.session.run(None, {self.input: tensor})[0][:,0,:,:]
        with np.errstate(over="ignore"):
            pred = 1 / (1 + np.exp(-logits))
        low, high = float(pred.min()), float(pred.max())
        if not np.isfinite(pred).all() or high-low < 1e-6:
            raise BadImage("Não foi possível separar o produto com confiança.")
        mask = Image.fromarray((np.squeeze((pred-low)/(high-low))*255).astype(np.uint8)).resize(im.size, Image.Resampling.LANCZOS)
        # Correct actual backdrop contamination before saving the transparent PNG.
        # The original opaque product core remains unchanged, and alpha cannot grow.
        im = finish_cut(im, mask)
        out = io.BytesIO()
        im.save(out, "PNG", **({"icc_profile": profile} if profile else {}))
        return out.getvalue()

class LocalHandler(BaseHTTPRequestHandler):
    # HTTP/1.0 + fixed bounds, and only one inference runs at a time.
    def setup(self):
        super().setup()
        self.connection.settimeout(20)

    def log_message(self, *_):
        pass

    def reply(self, status, body, media="text/plain; charset=utf-8", headers=None):
        self.send_response(status)
        self.send_header("Content-Type", media)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def host_ok(self):
        return self.headers.get_all("Host") == [self.server.host]

    def do_GET(self):
        if not self.host_ok():
            return self.reply(403, b"Forbidden")
        if self.path == "/":
            page = (HERE/"local.html").read_text(encoding="utf-8").replace("__TOKEN__", self.server.token)
            return self.reply(200, page.encode(), "text/html; charset=utf-8")
        if self.path == "/local.js":
            return self.reply(200, (HERE/"local.js").read_bytes(), "application/javascript; charset=utf-8")
        if self.path == "/health":
            return self.reply(200, json.dumps({"ready": True, "engine": "BiRefNet-General-Lite", "mode": "CPU-local", "cutVersion": CUT_VERSION}).encode(), "application/json")
        return self.reply(404, b"Not found")

    def do_POST(self):
        if not self.host_ok() or self.headers.get_all("Origin") != [self.server.origin] or not secrets.compare_digest(self.headers.get("X-Nexora-Token", ""), self.server.token):
            return self.reply(403, b"Forbidden")
        if self.path not in {"/remove-background", "/transcribe", "/fidelity"}:
            return self.reply(404, b"Not found")
        caption = self.path == "/transcribe"
        fidelity = self.path == "/fidelity"
        lengths = self.headers.get_all("Content-Length")
        if self.headers.get("Transfer-Encoding") or not lengths or len(lengths) != 1 or not lengths[0].isascii() or not lengths[0].isdigit() or len(lengths[0]) > 8:
            return self.reply(400, b"Invalid length")
        amount = int(lengths[0])
        if not 0 < amount <= (fidelity_bridge.MAX_BODY if fidelity else (MAX_AUDIO_BYTES if caption else MAX_BYTES)):
            return self.reply(413, b"Limite de tamanho.")
        media = self.headers.get("Content-Type")
        if media not in ({"application/json"} if fidelity else (AUDIO_MEDIA if caption else MEDIA)):
            return self.reply(415, b"Formato nao suportado.")
        if caption:
            lang = self.headers.get("X-Nexora-Language", "pt")
            if lang not in {"pt", "en", "es"}:
                return self.reply(400, b"Idioma invalido.")
            if not (self.server.caption_model / "model.bin").is_file() or not shutil.which("ffmpeg"):
                return self.reply(503, "Faster-Whisper/FFmpeg locais ainda nao preparados. Nenhuma API paga foi utilizada.".encode())

        try:
            raw = self.rfile.read(amount)
            if len(raw) != amount:
                return self.reply(400, b"Truncated file")
            started = time.monotonic()
            if fidelity:
                try:
                    report=fidelity_bridge.run(raw, self.server.fidelity_folder, self.server.fidelity_python)
                    data=json.dumps(report,ensure_ascii=False,allow_nan=False).encode("utf-8")
                    return self.reply(200,data,"application/json",{"X-Nexora-Elapsed-Ms":str(round((time.monotonic()-started)*1000))})
                except fidelity_bridge.InvalidRequest as err:
                    return self.reply(400,str(err).encode("utf-8"))
                except fidelity_bridge.Unavailable as err:
                    return self.reply(503,str(err).encode("utf-8"))
            if caption:
                with tempfile.TemporaryDirectory(prefix="nx-caption-") as tmp:
                    audio = Path(tmp)/"voice.bin"
                    output = Path(tmp)/"caption.json"
                    audio.write_bytes(raw)
                    proc = subprocess.run([str(self.server.caption_python), str(HERE/"caption_local.py"), str(audio), "--model", str(self.server.caption_model), "--output", str(output), "--language", lang], capture_output=True, timeout=120)
                    if proc.returncode != 0 or not output.is_file():
                        return self.reply(422, "A transcricao nao foi concluida. Confira a fala e o modelo local; nenhuma legenda estimada foi criada.".encode())
                    data = output.read_bytes()
                    if len(data)>1024*1024:
                        return self.reply(422, b"Legendas acima do limite.")
                    return self.reply(200, data, "application/json", {"X-Nexora-Elapsed-Ms": str(round((time.monotonic()-started)*1000))})
            out = self.server.engine.cut(raw, media)
            return self.reply(200, out, "image/png", {"X-Nexora-Elapsed-Ms": str(round((time.monotonic()-started)*1000))})
        except BadImage as err:
            return self.reply(422, str(err).encode())
        except subprocess.TimeoutExpired:
            return self.reply(504, b"Tempo excedido no motor local.")
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            return
        except Exception:
            print("Falha durante o recorte.", flush=True)
            return self.reply(500, b"Falha no processamento local.")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", type=Path, default=MODEL)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--threads", type=int, default=min(6, os.cpu_count() or 1))
    parser.add_argument("--open", action="store_true")
    parser.add_argument("--caption-model", type=Path, default=HERE/"models"/"faster-whisper-small")
    parser.add_argument("--caption-python", type=Path, default=Path(sys.executable))
    parser.add_argument("--fidelity-python", type=Path, default=HERE/".venv-fidelity"/"Scripts"/"python.exe")
    args = parser.parse_args()
    if not 1 <= args.threads <= 16:
        parser.error("threads: 1 a 16")
    with HTTPServer(("127.0.0.1", args.port), LocalHandler) as server:
        server.host = f"127.0.0.1:{server.server_port}"
        server.origin = f"http://{server.host}"
        server.token = secrets.token_hex(32)
        server.caption_model = args.caption_model.resolve()
        server.caption_python = args.caption_python.absolute()
        server.fidelity_folder = HERE/"fidelity"
        server.fidelity_python = args.fidelity_python.absolute()
        print(f"Carregando BiRefNet (CPU) - Recorte Premium V{CUT_VERSION}...", flush=True)
        server.engine = Engine(args.model, args.threads)
        print(f"Pronto: {server.origin}", flush=True)
        if args.open:
            webbrowser.open(server.origin)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
