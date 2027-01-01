"""Build-time only. Retrieve public MIT multilingual model at immutable revision.
No user assets, credentials, inference call or paid provider.
"""
import hashlib
import shutil
import tempfile
from pathlib import Path
from huggingface_hub import snapshot_download

REV = "ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66"
SHA = "d01c3014881c9c6f3133c182f3d2887eb6ca1c789a7538c5c007196857a0a6a9"
NAMES = ["config.json", "model.bin", "tokenizer.json", "vocabulary.txt"]
dest = Path("/opt/nexora/models/whisper-base")
dest.mkdir(parents=True, exist_ok=False)
with tempfile.TemporaryDirectory(prefix="nx-model-") as tmp:
    source = Path(snapshot_download(repo_id="Systran/faster-whisper-base", revision=REV,
                                   allow_patterns=NAMES, cache_dir=tmp, token=False))
    for name in NAMES:
        src = source / name
        if not src.is_file():
            raise RuntimeError("incomplete pinned ASR model")
        shutil.copyfile(src, dest / name)
    with (dest / "model.bin").open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != SHA:
            raise RuntimeError("ASR model hash mismatch")
    for name in NAMES:
        (dest / name).chmod(0o444)
    dest.chmod(0o555)
print("NEXORA_OFFLINE_MODEL_OK")
