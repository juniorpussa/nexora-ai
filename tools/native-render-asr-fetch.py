"""Build-time only. Retrieve public MIT multilingual model at immutable revision.
No user assets, credentials, inference call or paid provider.
"""
import hashlib
import shutil
import tempfile
from pathlib import Path
from huggingface_hub import snapshot_download

REV = "536b0662742c02347bc0e980a01041f333bce120"
SHA = "3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671"
NAMES = ["config.json", "model.bin", "tokenizer.json", "vocabulary.txt"]
dest = Path("/opt/nexora/models/whisper-small")
dest.mkdir(parents=True, exist_ok=False)
with tempfile.TemporaryDirectory(prefix="nx-model-") as tmp:
    source = Path(snapshot_download(repo_id="Systran/faster-whisper-small", revision=REV,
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
