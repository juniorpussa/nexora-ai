"""Resume the existing NEXORA FLUX download using four verified HTTPS ranges.
Stop the original preparer before use. No credentials, installations or AI calls.
"""
import concurrent.futures as cf
import hashlib
import http.client
import os
import pathlib
import re
import shutil
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from contextlib import contextmanager

MIB = 1024 * 1024
MODEL_URL = "https://huggingface.co/Comfy-Org/Flux-1-Schnell/resolve/main/flux1-schnell-fp8.safetensors"
MODEL_HASH = "ead426278b49030e9da5df862994f25ce94ab2ee4df38b556ddddb3db093bf72"
MODEL_NAME = "flux1-schnell-fp8.safetensors"
MODEL = pathlib.Path(os.environ.get("LOCALAPPDATA", str(pathlib.Path.home()))) / "NEXORA" / "flux-v0.49.0" / "ComfyUI_windows_portable" / "ComfyUI" / "models" / "checkpoints" / MODEL_NAME
EXPECTED_MIB = 16437
THREADS = 4
RETRYABLE = {408, 429, 500, 502, 503, 504}


def size(path):
    return path.stat().st_size if path.is_file() else 0


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


@contextmanager
def single_instance(path):
    """OS lock is released even if this process is interrupted."""
    with path.open("a+b") as f:
        if size(path) == 0:
            f.write(b"0")
            f.flush()
        f.seek(0)
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(f.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            yield
        finally:
            f.seek(0)
            if os.name == "nt":
                msvcrt.locking(f.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(f.fileno(), fcntl.LOCK_UN)


def request_range(url, start, end, total=None, opener=urllib.request.urlopen):
    if urllib.parse.urlsplit(url).scheme != "https":
        raise RuntimeError("Origem HTTPS obrigatoria.")
    req = urllib.request.Request(url, headers={
        "User-Agent": "NEXORA-local/2",
        "Accept-Encoding": "identity",
        "Range": f"bytes={start}-{end}",
    })
    response = opener(req, timeout=60)
    try:
        if urllib.parse.urlsplit(response.url).scheme != "https":
            raise RuntimeError("Redirecionamento inseguro.")
        if response.status != 206 or response.headers.get("Content-Encoding", "identity").lower() != "identity":
            raise RuntimeError("Servidor nao aceitou download por partes; parcial preservado.")
        match = re.fullmatch(r"bytes (\d+)-(\d+)/(\d+)", response.headers.get("Content-Range", ""))
        if not match:
            raise RuntimeError("Content-Range ausente ou invalido.")
        a, b, declared = map(int, match.groups())
        length = response.headers.get("Content-Length")
        if (a, b) != (start, end) or not 0 <= a <= b < declared or (total is not None and declared != total):
            raise RuntimeError("Faixa ou tamanho divergente; parcial preservado.")
        if length is not None and (not length.isdecimal() or int(length) != b-a+1):
            raise RuntimeError("Tamanho da resposta divergente.")
        return response, declared
    except BaseException:
        response.close()
        raise


def fetch_piece(url, path, start, end, total, stop, progress, opener):
    required = end - start + 1
    for attempt in range(4):
        if stop.is_set():
            raise InterruptedError("Interrompido; partes preservadas.")
        existing = size(path)
        if existing > required:
            raise RuntimeError("Parte local maior que o esperado: " + path.name)
        if existing == required:
            return
        try:
            res, _ = request_range(url, start+existing, end, total, opener)
            with res, path.open("ab") as f:
                remaining = required-existing
                while remaining and not stop.is_set():
                    block = res.read(min(MIB, remaining))
                    if not block:
                        break
                    f.write(block)
                    remaining -= len(block)
                    progress(len(block))
            if size(path) == required:
                return
        except urllib.error.HTTPError as exc:
            if exc.code not in RETRYABLE:
                raise
        except (OSError, http.client.HTTPException):
            if stop.is_set():
                raise InterruptedError("Interrompido; partes preservadas.")
        if attempt < 3 and not stop.wait(2*(attempt+1)):
            continue
    raise RuntimeError("Parte incompleta; reabra o acelerador para retomar.")


def plan_ranges(offset, total, count):
    remaining = total-offset
    if remaining <= 0:
        return []
    count = min(count, remaining)
    return [(offset + remaining*i//count, offset + remaining*(i+1)//count - 1) for i in range(count)]


def accelerate(model=MODEL, url=MODEL_URL, expected=MODEL_HASH, expected_mib=EXPECTED_MIB,
               workers=THREADS, opener=urllib.request.urlopen):
    partial = model.with_suffix(model.suffix + ".part")
    if not model.parent.is_dir():
        raise RuntimeError("Pasta do motor NEXORA nao encontrada. Nada foi alterado.")
    with single_instance(model.parent / ".nexora-flux-accelerator.lock"):
        if model.exists():
            if digest(model) != expected:
                raise RuntimeError("Arquivo final existente com SHA-256 divergente; nao sobrescrevi.")
            print("VERIFICADO: FLUX ja esta completo.", flush=True)
            return
        if not partial.is_file():
            raise RuntimeError("Arquivo parcial original nao encontrado. Volte ao preparador original.")
        offset = size(partial)
        # Do not touch the old partial. If it is already complete, finish atomically.
        if offset//MIB == expected_mib and digest(partial) == expected:
            os.link(partial, model)
            print("VERIFICADO: FLUX completo.", flush=True)
            return
        res, total = request_range(url, 0, 0, opener=opener)
        with res:
            if len(res.read(1)) != 1:
                raise RuntimeError("Sondagem de tamanho incompleta.")
        if total//MIB != expected_mib or not 0 < offset < total <= 19*1024**3:
            raise RuntimeError("Tamanho original nao corresponde ao modelo aprovado; nada foi substituido.")
        before = partial.stat()
        # An additional early check helps catch a still-running original downloader.
        time.sleep(2)
        if size(partial) != offset or partial.stat().st_mtime_ns != before.st_mtime_ns or model.exists():
            raise RuntimeError("O preparador original ainda esta escrevendo. Pare-o antes de continuar.")
        folder = model.parent / f".nx-flux-parts-{offset}-{total}-{workers}"
        folder.mkdir(exist_ok=True)
        ranges = plan_ranges(offset, total, workers)
        files = [folder / f"piece-{i:02d}.part" for i in range(len(ranges))]
        for (a,b), f in zip(ranges,files):
            if size(f)>b-a+1:
                raise RuntimeError("Parte anterior invalida: " + f.name)
        already = sum(size(f) for f in files)
        # Keep enough space for remaining pieces AND assembly without changing prefix.
        if shutil.disk_usage(model.parent).free < (total-offset-already)+total+64*MIB:
            raise RuntimeError("Espaco livre insuficiente para partes e verificacao. Parcial preservado.")
        print(f"Prefixo preservado: {offset//MIB} MiB; partes recuperadas: {already//MIB} MiB.", flush=True)
        print(f"Baixando restante com {len(ranges)} conexoes; velocidade depende do provedor.", flush=True)
        stop, lock = threading.Event(), threading.Lock()
        downloaded = 0
        last = 0
        begun = time.monotonic()
        def progress(n):
            nonlocal downloaded, last
            with lock:
                downloaded += n
                done = offset+already+downloaded
                if downloaded-last >= 25*MIB or done == total:
                    rate = downloaded/max(0.1,time.monotonic()-begun)/MIB
                    print(f"{done//MIB} / {total//MIB} MiB ({100*done/total:.1f}%) | {rate:.2f} MiB/s", flush=True)
                    last = downloaded
        with cf.ThreadPoolExecutor(max_workers=len(ranges)) as pool:
            jobs = [pool.submit(fetch_piece,url,f,a,b,total,stop,progress,opener) for (a,b),f in zip(ranges,files)]
            try:
                for job in cf.as_completed(jobs):
                    job.result()
            except BaseException:
                stop.set()
                for job in jobs:
                    job.cancel()
                raise
        if model.exists() or size(partial)!=offset or partial.stat().st_mtime_ns != before.st_mtime_ns:
            raise RuntimeError("Arquivo original mudou durante o download. Nao montei o modelo.")
        for (a,b), f in zip(ranges,files):
            if size(f)!=b-a+1:
                raise RuntimeError("Uma parte nao foi concluida.")
        assembly = folder / "assembly.tmp"
        print("Unindo as partes e verificando SHA-256; nao feche a janela.", flush=True)
        h=hashlib.sha256()
        try:
            with assembly.open("wb") as out:
                for f in [partial, *files]:
                    with f.open("rb") as inp:
                        while True:
                            chunk=inp.read(8*MIB)
                            if not chunk:
                                break
                            h.update(chunk)
                            out.write(chunk)
                out.flush()
                os.fsync(out.fileno())
            if size(assembly)!=total or h.hexdigest()!=expected:
                raise RuntimeError("SHA-256 divergente. Parcial original e partes preservadas; modelo nao instalado.")
            if model.exists() or size(partial)!=offset or partial.stat().st_mtime_ns != before.st_mtime_ns:
                raise RuntimeError("Arquivo original mudou. Nao sobrescrevi.")
            os.link(assembly,model)
        finally:
            # Remove only the assembly produced here, never original or range parts on failure.
            if assembly.exists():
                assembly.unlink()
        for f in files:
            try: f.unlink()
            except OSError: pass
        try: folder.rmdir()
        except OSError: pass
        print("VERIFICADO: FLUX completo e SHA-256 identico ao preparador original.", flush=True)
        print("O prefixo original ficou como backup. Reabra o preparador original para iniciar o Studio.", flush=True)


if __name__ == "__main__":
    print("NEXORA - Acelerador FLUX (4 conexoes)", flush=True)
    print("ATENCAO: pare o preparador original antes de iniciar. Nao execute os dois juntos.", flush=True)
    if input("Ja parou o preparador original? Digite S e Enter: ").strip().upper() != "S":
        sys.exit("Cancelado. Nenhum arquivo alterado.")
    try:
        accelerate()
    except KeyboardInterrupt:
        sys.exit("Interrompido. Prefixo e partes ja baixadas preservados.")
    except Exception as exc:
        sys.exit("NEXORA - " + str(exc) + "\nO prefixo original foi preservado. Voce pode reabrir o preparador original.")
