#!/usr/bin/env python3
"""Internal offline word timing. No customer data leaves this process.
The expected script is deliberately not an argument or a prompt to the model.
"""
import hashlib
import json
import math
import os
import re
import stat
import subprocess
import sys
from pathlib import Path

MODEL_DIR = Path("/opt/nexora/models/whisper-small")
MODEL_REVISION = "536b0662742c02347bc0e980a01041f333bce120"
MODEL_SHA256 = "3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671"
MODEL_ID = "systran-whisper-small-" + MODEL_REVISION + "-cpu-int8-v1"
LANGUAGES = {"pt", "en", "es"}
MAX_VOICE = 2 * 1024 * 1024
FILES = {"config.json", "model.bin", "tokenizer.json", "vocabulary.txt"}
FORMATS = "mov,wav,mp3,flac,ogg,matroska,webm,aac"


def require(condition):
    if not condition:
        raise ValueError("ASR_VALIDATION_FAILED")


def hash_file(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def check_model():
    require(MODEL_DIR.resolve() == MODEL_DIR and MODEL_DIR.is_dir())
    require({p.name for p in MODEL_DIR.iterdir()} == FILES)
    for name in FILES:
        p = MODEL_DIR / name
        s = p.lstat()
        require(stat.S_ISREG(s.st_mode) and not p.is_symlink() and s.st_size > 0)
        require(s.st_uid == 0 and not (s.st_mode & 0o222))
    require(hash_file(MODEL_DIR / "model.bin") == MODEL_SHA256)


def decode_voice(p):
    info = json.loads(subprocess.run(
        ["/usr/bin/ffprobe", "-v", "error", "-protocol_whitelist", "file,pipe",
         "-format_whitelist", FORMATS, "-show_streams", "-show_format", "-of", "json", str(p)],
        capture_output=True, timeout=15, check=True).stdout)
    streams = info["streams"]
    require(len(streams) == 1 and streams[0]["codec_type"] == "audio")
    duration = float(streams[0].get("duration") or info["format"]["duration"])
    require(math.isfinite(duration) and 0 < duration <= 10.01)
    raw = subprocess.run(
        ["/usr/bin/ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-xerror",
         "-protocol_whitelist", "file,pipe", "-format_whitelist", FORMATS, "-threads", "2",
         "-i", str(p), "-map", "0:a:0", "-vn", "-t", "10.04", "-ac", "1", "-ar", "16000",
         "-f", "f32le", "pipe:1"], capture_output=True, timeout=20, check=True).stdout
    require(0 < len(raw) <= 160000 * 4 and len(raw) % 4 == 0)
    import numpy as np
    samples = np.frombuffer(raw, dtype="<f4").copy()
    require(bool(np.isfinite(samples).all()) and float(np.max(np.abs(samples))) >= 0.01)
    require(float(np.sqrt(np.mean(samples * samples))) >= 0.001)
    return samples


def collect_words(segments, duration):
    chunks, confidence, previous = [], [], 0.0
    for segment in segments:
        require(segment.words is not None)
        for word in segment.words:
            text = word.word.strip()
            start, end, probability = float(word.start), float(word.end), float(word.probability)
            require(bool(text) and len(text) <= 100 and not any(c.isspace() for c in text))
            require(any(c.isalnum() for c in text))
            require(all(math.isfinite(x) for x in (start, end, probability)))
            require(0 <= previous <= start < end <= duration and 0.18 <= probability <= 1)
            require(len(chunks) < 100)
            chunks.append({"text": text, "timestamp": [start, end]})
            confidence.append(probability)
            previous = end
    require(len(chunks) >= 2 and sum(confidence) / len(confidence) >= 0.55)
    return chunks


def run(p, language):
    require(language in LANGUAGES and p.resolve() == p and p.name == "voice.audio")
    s = p.lstat()
    require(stat.S_ISREG(s.st_mode) and s.st_nlink == 1 and s.st_uid == os.getuid()
            and not (s.st_mode & 0o077) and 0 < s.st_size <= MAX_VOICE)
    voice_hash = hash_file(p)
    check_model()
    samples = decode_voice(p)
    duration = len(samples) / 16000
    # Loading from a checked local directory with tokenizer included avoids
    # model/tokenizer downloads at execution. No script-based prompting.
    from faster_whisper import WhisperModel
    model = WhisperModel(str(MODEL_DIR), device="cpu", compute_type="int8",
                         cpu_threads=2, num_workers=1, local_files_only=True)
    segments, info = model.transcribe(samples, task="transcribe", beam_size=5,
                                      temperature=0.0, word_timestamps=True,
                                      condition_on_previous_text=False,
                                      vad_filter=False)
    require(info.language == language and math.isfinite(info.language_probability)
            and info.language_probability >= 0.50)
    chunks = collect_words(segments, duration)
    require(hash_file(p) == voice_hash)
    return {"model": MODEL_ID, "voiceSha256": voice_hash, "language": language,
            "duration": duration, "chunks": chunks}


if __name__ == "__main__":
    # The worker also supplies a clean environment, no provider keys.
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1",
                      HF_HUB_DISABLE_TELEMETRY="1", OMP_NUM_THREADS="2",
                      OPENBLAS_NUM_THREADS="2", MKL_NUM_THREADS="2")
    try:
        require(len(sys.argv) == 3)
        print(json.dumps(run(Path(sys.argv[1]), sys.argv[2]), ensure_ascii=True, allow_nan=False))
    except Exception:
        # No audio, recognized words, paths, tokens or stack traces in logs.
        print("NATIVE_ASR_FAILED", file=sys.stderr)
        sys.exit(1)
