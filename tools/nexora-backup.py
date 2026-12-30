#!/usr/bin/env python3
"""Private, read-only logical backup for a linked Supabase project.

Run on an encrypted local volume, never from a web server or public CI runner.
No SQL restore or write to a remote project is implemented here.
"""
import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import subprocess
import tarfile
import tempfile
import uuid

# Use a dedicated S3 configuration injected into this process, not a saved
# rclone remote that might point at a different project.
REMOTE = "nxbackup:"
SCHEMA_FILES = ("roles.sql", "schema.sql", "data.sql")
REQUIRED_BUCKETS = {"nexora-private-media", "nexora-social-media"}
REF_PATTERN = re.compile(r"^[a-z0-9]{20}$")
BUCKET_PATTERN = re.compile(r"^[a-z0-9][a-z0-9._-]{0,62}$")
FINGERPRINT_PATTERN = re.compile(r"^[A-Fa-f0-9]{64}$")


class BackupError(RuntimeError):
    pass


def run(args, label, *, capture=False, env=None):
    """Never print tool stderr, which may include credentials or private paths."""
    try:
        result = subprocess.run(args, stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE if capture else subprocess.DEVNULL,
                                stderr=subprocess.DEVNULL, check=True, env=env)
        return result.stdout if capture else None
    except (OSError, subprocess.CalledProcessError) as exc:
        raise BackupError(f"{label} falhou.") from exc


def digest(stream):
    h = hashlib.sha256()
    while chunk := stream.read(1024 * 1024):
        h.update(chunk)
    return h.hexdigest()


def file_digest(path):
    with path.open("rb") as f:
        return digest(f)


def private_directory(path, worktree=None):
    if path.is_symlink():
        raise BackupError("Destino não pode ser um link simbólico.")
    path = path.resolve(strict=True)
    if not path.is_dir() or stat.S_IMODE(path.stat().st_mode) & 0o077:
        raise BackupError("Destino existente e exclusivo do proprietário (0700) obrigatório.")
    if worktree and path.is_relative_to(worktree.resolve()):
        raise BackupError("O backup não pode ser salvo dentro do repositório/site.")
    return path


def safe_name(name):
    if not isinstance(name, str) or not name or "\\" in name or "\x00" in name:
        raise BackupError("Caminho de objeto inválido.")
    p = PurePosixPath(name)
    if p.is_absolute() or any(x in ("", ".", "..") for x in name.split("/")):
        raise BackupError("Caminho de objeto inválido.")
    return p


def rclone_env(project, source):
    # Remove every ambient rclone setting. Only the dedicated S3 configuration
    # below is allowed. CLI and S3 credentials are kept out of command arguments.
    env = {k: v for k, v in source.items() if not k.startswith("RCLONE_") and
           k not in ("SUPABASE_ACCESS_TOKEN", "SUPABASE_DB_PASSWORD", "NEXORA_BACKUP_KEY_PASSPHRASE")}
    for key in ("NEXORA_BACKUP_S3_ACCESS_KEY", "NEXORA_BACKUP_S3_SECRET_KEY", "NEXORA_BACKUP_S3_REGION"):
        if not source.get(key):
            raise BackupError("Credencial/região S3 dedicada ausente.")
    env.update({
        "RCLONE_CONFIG_NXBACKUP_TYPE": "s3",
        "RCLONE_CONFIG_NXBACKUP_PROVIDER": "Other",
        "RCLONE_CONFIG_NXBACKUP_ENV_AUTH": "false",
        "RCLONE_CONFIG_NXBACKUP_ACCESS_KEY_ID": source["NEXORA_BACKUP_S3_ACCESS_KEY"],
        "RCLONE_CONFIG_NXBACKUP_SECRET_ACCESS_KEY": source["NEXORA_BACKUP_S3_SECRET_KEY"],
        "RCLONE_CONFIG_NXBACKUP_REGION": source["NEXORA_BACKUP_S3_REGION"],
        "RCLONE_CONFIG_NXBACKUP_ENDPOINT": f"https://{project}.storage.supabase.co/storage/v1/s3",
        "RCLONE_CONFIG_NXBACKUP_FORCE_PATH_STYLE": "true",
    })
    return env


def rclone(args, env, capture=False):
    return run(["rclone", "--config", os.devnull, *args], "Operação de leitura S3", capture=capture, env=env)


def bucket_names(env):
    result = rclone(["lsjson", REMOTE, "--dirs-only"], env, capture=True)
    names = sorted(x["Name"] for x in json.loads(result))
    if (len(names) != len(set(names)) or not REQUIRED_BUCKETS.issubset(names)
            or any(not BUCKET_PATTERN.fullmatch(x) or x in (".", "..") for x in names)):
        raise BackupError("Inventário S3 ausente ou inválido (incluindo buckets NEXORA).")
    return names


def bucket_inventory(bucket, env):
    raw = rclone(["lsjson", REMOTE + bucket, "--recursive", "--files-only", "--hash"], env, capture=True)
    items = {}
    for item in json.loads(raw):
        name = str(safe_name(item["Path"]))
        size = item.get("Size")
        if name in items or not isinstance(size, int) or size < 0:
            raise BackupError("Inventário S3 inválido.")
        items[name] = {"size": size, "modified": item.get("ModTime"), "hashes": item.get("Hashes", {})}
    return items


def local_inventory(root):
    items = {}
    for p in root.rglob("*"):
        if p.is_symlink() or not (p.is_file() or p.is_dir()):
            raise BackupError("Tipo de arquivo inesperado na cópia.")
        if p.is_file():
            name = p.relative_to(root).as_posix()
            items[name] = p.stat().st_size
    return items


def copy_storage(root, env, before):
    for bucket, inventory in before.items():
        destination = root / bucket
        destination.mkdir(mode=0o700)
        rclone(["copy", REMOTE + bucket, str(destination), "--transfers", "2", "--checkers", "2"], env)
        if local_inventory(destination) != {k: v["size"] for k, v in inventory.items()}:
            raise BackupError("Inventário local diferente do remoto.")
        # Read and compare actual object bytes even when S3 hash is not provided.
        rclone(["check", REMOTE + bucket, str(destination), "--download", "--checkers", "2"], env)


def manifest_for(root, project, before, start):
    files = {}
    for name, size in sorted(local_inventory(root).items()):
        files[name] = {"size": size, "sha256": file_digest(root / name)}
    return {"format": 1, "project": project, "started_utc": start,
            "finished_utc": dt.datetime.now(dt.timezone.utc).isoformat(),
            "consistency": "logical-non-atomic; storage verified against two inventories",
            "buckets": {b: len(v) for b, v in before.items()}, "files": files}


def validated_crypto(certificate, private_key, fingerprint, env):
    if not FINGERPRINT_PATTERN.fullmatch(fingerprint):
        raise BackupError("Impressão digital SHA-256 do certificado obrigatória.")
    if not env.get("NEXORA_BACKUP_KEY_PASSPHRASE"):
        raise BackupError("Senha da chave privada ausente.")
    if private_key.is_symlink() or stat.S_IMODE(private_key.stat().st_mode) & 0o077:
        raise BackupError("Chave privada deve ser exclusiva do proprietário.")
    if not private_key.read_bytes().startswith(b"-----BEGIN ENCRYPTED PRIVATE KEY-----"):
        raise BackupError("Chave privada deve estar criptografada (PKCS#8).")
    pem = run(["openssl", "x509", "-in", str(certificate), "-outform", "DER"],
              "Certificado de backup", capture=True, env=env)
    if hashlib.sha256(pem).hexdigest() != fingerprint.lower():
        raise BackupError("Certificado de backup não corresponde à impressão digital autorizada.")
    run(["openssl", "x509", "-checkend", "0", "-noout", "-in", str(certificate)],
        "Validade do certificado", env=env)
    # Validate the passphrase and certificate/key pairing before any remote
    # operation. Only the public part of the private key is returned.
    cert_pub = run(["openssl", "x509", "-in", str(certificate), "-pubkey", "-noout"],
                   "Chave pública do certificado", capture=True, env=env)
    key_pub = run(["openssl", "pkey", "-in", str(private_key), "-passin",
                   "env:NEXORA_BACKUP_KEY_PASSPHRASE", "-pubout"],
                  "Acesso à chave de recuperação", capture=True, env=env)
    if cert_pub.strip() != key_pub.strip():
        raise BackupError("A chave de recuperação e o certificado não correspondem.")


def encrypt(root, target, certificate, env):
    # Stream directly into authenticated CMS (AES 256 GCM), no plaintext archive.
    # The private-key passphrase is not necessary for encryption.
    cmd = ["openssl", "cms", "-encrypt", "-binary", "-stream", "-aes-256-gcm",
           "-outform", "DER", "-out", str(target), str(certificate)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                          stderr=subprocess.DEVNULL, env=env) as proc:
        try:
            with tarfile.open(fileobj=proc.stdin, mode="w|gz") as tar:
                for p in sorted(root.rglob("*")):
                    if p.is_symlink():
                        raise BackupError("Link inesperado na cópia.")
                    tar.add(p, arcname=p.relative_to(root).as_posix(), recursive=False)
            proc.stdin.close()
        except BaseException:
            proc.kill()
            raise
        if proc.wait() != 0 or not target.is_file() or target.stat().st_size == 0:
            raise BackupError("Criptografia falhou.")


def verify_archive(path, certificate, private_key, env=None, *, expected_project=None):
    # Does not extract or execute SQL. Verify all bytes after authenticated
    # decryption and require every file to occur exactly once.
    seen = {}
    manifest = None
    cmd = ["openssl", "cms", "-decrypt", "-binary", "-inform", "DER", "-in", str(path),
           "-recip", str(certificate), "-inkey", str(private_key),
           "-passin", "env:NEXORA_BACKUP_KEY_PASSPHRASE"]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env=env) as proc:
        try:
            with tarfile.open(fileobj=proc.stdout, mode="r|gz") as tar:
                for member in tar:
                    name = str(safe_name(member.name))
                    if member.isdir():
                        continue
                    if not member.isfile() or name in seen or (name == "manifest.json" and manifest is not None):
                        raise BackupError("Arquivo inválido ou repetido no backup.")
                    with tar.extractfile(member) as f:
                        if name == "manifest.json":
                            if member.size > 64 * 1024 * 1024:
                                raise BackupError("Manifesto excede limite.")
                            manifest = json.load(f)
                        else:
                            seen[name] = {"size": member.size, "sha256": digest(f)}
            # Drain any remaining decrypted bytes so OpenSSL can verify integrity.
            while proc.stdout.read(1024 * 1024):
                pass
        except BaseException:
            proc.kill()
            raise
        if proc.wait() != 0:
            raise BackupError("Falha de autenticação/descriptografia.")
    if (not isinstance(manifest, dict) or manifest.get("format") != 1 or
            manifest.get("files") != seen or not all(x in seen for x in SCHEMA_FILES)):
        raise BackupError("Manifesto não confere com todos os arquivos criptografados.")
    project = manifest.get("project")
    if not isinstance(project, str) or not REF_PATTERN.fullmatch(project):
        raise BackupError("Identificação do projeto inválida no manifesto.")
    if expected_project is not None and project != expected_project:
        raise BackupError("O backup pertence a outro projeto. Restauração não autorizada.")
    return {"project": project, "files": len(seen), "buckets": manifest["buckets"]}


def preflight(project, output, certificate, private_key, fingerprint, repo, source=None):
    """Validate local inputs only. No database dump, S3, or paid service calls."""
    source = dict(os.environ if source is None else source)
    if not REF_PATTERN.fullmatch(project) or not FINGERPRINT_PATTERN.fullmatch(fingerprint):
        raise BackupError("Project ref e impressão digital SHA-256 completa obrigatórios.")
    if not source.get("SUPABASE_ACCESS_TOKEN") or not source.get("SUPABASE_DB_PASSWORD"):
        raise BackupError("Acesso autenticado Supabase e senha do banco ausentes.")
    for cmd in ("supabase", "rclone", "openssl"):
        if not shutil.which(cmd):
            raise BackupError(f"Dependência ausente: {cmd}.")
    output = private_directory(output, repo)
    s3env = rclone_env(project, source)
    # Do not send S3 credentials to Supabase or any other tool.
    database_env = {k: v for k, v in source.items() if not k.startswith(("NEXORA_BACKUP_S3_", "RCLONE_"))
                    and k != "NEXORA_BACKUP_KEY_PASSPHRASE"}
    crypto_env = {k: v for k, v in database_env.items() if k not in ("SUPABASE_ACCESS_TOKEN", "SUPABASE_DB_PASSWORD")}
    crypto_env["NEXORA_BACKUP_KEY_PASSPHRASE"] = source.get("NEXORA_BACKUP_KEY_PASSPHRASE", "")
    validated_crypto(certificate, private_key, fingerprint, crypto_env)
    return output, s3env, database_env, crypto_env


def create_backup(project, output, certificate, private_key, fingerprint, repo, source=None):
    output, s3env, database_env, crypto_env = preflight(
        project, output, certificate, private_key, fingerprint, repo, source)
    start = dt.datetime.now(dt.timezone.utc).isoformat()
    tag = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ") + "-" + uuid.uuid4().hex[:8]
    final = output / f"nexora-{tag}.tar.gz.cms"
    # Temporary directory permissions are 0700. The host's underlying encrypted
    # volume is required; ordinary deletion is not secure erasure on SSDs.
    with tempfile.TemporaryDirectory(prefix=".nexora-work-", dir=output) as tmp:
        root = Path(tmp) / "payload"
        root.mkdir(mode=0o700)
        storage = root / "storage"
        storage.mkdir(mode=0o700)
        before = {b: bucket_inventory(b, s3env) for b in bucket_names(s3env)}
        for file, flags in (
            ("roles.sql", ["--role-only"]),
            ("schema.sql", []),
            ("data.sql", ["--use-copy", "--data-only", "-x", "storage.buckets_vectors", "-x", "storage.vector_indexes"]),
        ):
            run(["supabase", "db", "dump", "--remote=" + project, "-f", str(root / file), *flags],
                "Dump Supabase " + file, env=database_env)
            if not (root / file).is_file() or (root / file).stat().st_size == 0:
                raise BackupError("Dump ausente ou vazio.")
        copy_storage(storage, s3env, before)
        after = {b: bucket_inventory(b, s3env) for b in bucket_names(s3env)}
        if after != before:
            raise BackupError("Storage alterado durante a cópia. Repetir em janela consistente.")
        (root / "manifest.json").write_text(json.dumps(manifest_for(root, project, before, start),
                                                        sort_keys=True), encoding="utf-8")
        encrypted = Path(tmp) / "archive.cms"
        encrypt(root, encrypted, certificate, {k: v for k, v in crypto_env.items() if k != "NEXORA_BACKUP_KEY_PASSPHRASE"})
        # Verify by decrypting on this trusted host; an encryption-only host
        # intentionally cannot report completion of a recoverability check.
        report = verify_archive(encrypted, certificate, private_key, crypto_env, expected_project=project)
        checksum = file_digest(encrypted)
        os.chmod(encrypted, 0o600)
        os.replace(encrypted, final)
        sidecar = final.with_suffix(final.suffix + ".sha256")
        sidecar.write_text(f"{checksum}  {final.name}\n", encoding="utf-8")
        os.chmod(sidecar, 0o600)
    print(json.dumps({"archive": final.name, "sha256": checksum, **report,
                      "restore_database_tested": False}, ensure_ascii=False))
    return final


def main():
    os.umask(0o077)
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="command", required=True)
    for command in ("create", "preflight"):
        c = sub.add_parser(command)
        c.add_argument("--project", required=True)
        c.add_argument("--output", type=Path, required=True)
        c.add_argument("--certificate", type=Path, required=True)
        c.add_argument("--private-key", type=Path, required=True)
        c.add_argument("--fingerprint", required=True)
    v = sub.add_parser("verify")
    v.add_argument("archive", type=Path)
    v.add_argument("--project", required=True)
    v.add_argument("--certificate", type=Path, required=True)
    v.add_argument("--private-key", type=Path, required=True)
    v.add_argument("--fingerprint", required=True)
    args = p.parse_args()
    try:
        repo = Path(__file__).resolve().parents[1]
        if args.command == "create":
            create_backup(args.project, args.output, args.certificate, args.private_key, args.fingerprint, repo)
        elif args.command == "preflight":
            preflight(args.project, args.output, args.certificate, args.private_key, args.fingerprint, repo)
            print(json.dumps({"project": args.project, "local_preflight": "passed",
                              "remote_connectivity_tested": False, "backup_created": False,
                              "restore_database_tested": False}))
        else:
            if not REF_PATTERN.fullmatch(args.project):
                raise BackupError("Project ref obrigatório.")
            validated_crypto(args.certificate, args.private_key, args.fingerprint, os.environ)
            print(json.dumps(verify_archive(args.archive, args.certificate, args.private_key,
                                            expected_project=args.project), ensure_ascii=False))
    except (BackupError, OSError, ValueError, KeyError, EOFError, tarfile.TarError):
        # Do not expose secret-bearing command lines or private file contents.
        raise SystemExit("Backup não concluído: verifique dependências, acesso, integridade e destino privado.")


if __name__ == "__main__":
    main()
