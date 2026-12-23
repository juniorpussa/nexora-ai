"""Instala somente os pesos já homologados. Não executa síntese nem API paga."""
from pathlib import Path
from huggingface_hub import snapshot_download

model = Path(__file__).resolve().parent / "models" / "faster-whisper-small"
snapshot_download(repo_id="Systran/faster-whisper-small",
                  revision="536b0662742c02347bc0e980a01041f333bce120f",
                  local_dir=model,
                  allow_patterns=["model.bin", "config.json", "tokenizer.json", "vocabulary.json", "preprocessor_config.json"])
for name in ("model.bin", "config.json", "tokenizer.json"):
    if not (model / name).is_file():
        raise RuntimeError("Modelo de legendas incompleto: " + name)
print("Pesos homologados presentes. Nenhuma voz foi gerada.")
