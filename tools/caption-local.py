"""Transcreve a voz atual já salva, usando os pesos Faster-Whisper homologados.
Não sintetiza voz, não baixa pesos, não envia dados a APIs.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import time

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio", type=Path)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--language", choices=["pt", "en", "es"], default="pt")
    args = parser.parse_args()
    audio = args.audio.resolve(strict=True)
    model = args.model.resolve(strict=True)
    if audio == args.output.resolve():
        parser.error("A saída não pode sobrescrever a narração.")
    if not 0 < audio.stat().st_size <= 20 * 1024 * 1024 or not (model / "model.bin").is_file():
        parser.error("Áudio ou diretório do modelo local inválido.")
    import numpy as np
    from faster_whisper import WhisperModel
    pcm = subprocess.check_output(["ffmpeg", "-nostdin", "-v", "error", "-i", str(audio), "-vn", "-t", "61", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], timeout=60)
    samples = np.frombuffer(pcm, dtype="<f4").copy()
    duration = len(samples) / 16000
    if not 0 < duration <= 60:
        parser.error("Narração deve ter duração de até 60 segundos.")
    start = time.perf_counter()
    engine = WhisperModel(str(model), device="cpu", compute_type="int8", cpu_threads=min(os.cpu_count() or 1, 6), num_workers=1, local_files_only=True)
    segments, _ = engine.transcribe(samples, language=args.language, task="transcribe", word_timestamps=True, beam_size=5, vad_filter=True, condition_on_previous_text=False)
    chunks = []
    for seg in segments:
        for word in seg.words or []:
            a, b = round(max(0, min(word.start, duration)), 3), round(max(0, min(word.end, duration)), 3)
            if b > a and word.word.strip():
                chunks.append({"text": word.word.strip(), "timestamp": [a,b], "probability": round(word.probability, 4)})
    if not chunks:
        parser.error("Nenhuma fala reconhecida; nenhuma legenda exportada.")
    doc = {"version": 1, "audioSha256": hashlib.sha256(audio.read_bytes()).hexdigest(), "duration": duration, "chunks": chunks, "externalProviderCalls": 0, "elapsedSeconds": round(time.perf_counter()-start, 3)}
    with args.output.open("x", encoding="utf8") as out:
        json.dump(doc, out, ensure_ascii=False, indent=2)
    print(f"{len(chunks)} palavras, {doc['elapsedSeconds']}s, nenhuma chamada externa.")
if __name__ == "__main__":
    main()
