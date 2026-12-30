import contextlib
import importlib.util
import io
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location("nxbackup", Path(__file__).parents[1] / "tools/nexora-backup.py")
nx = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(nx)
PROJECT = "abcdefghijklmnopqrst"
BUCKETS = sorted(nx.REQUIRED_BUCKETS)


class BackupTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.out = self.root / "backup"
        self.out.mkdir(mode=0o700)
        self.repo = self.root / "repository"
        self.repo.mkdir(mode=0o700)
        self.cert = self.root / "cert.pem"
        self.key = self.root / "key.pem"
        self.env = {"SUPABASE_ACCESS_TOKEN": "fixture-token",
                    "SUPABASE_DB_PASSWORD": "fixture-password",
                    "NEXORA_BACKUP_S3_ACCESS_KEY": "fixture-s3",
                    "NEXORA_BACKUP_S3_SECRET_KEY": "fixture-secret",
                    "NEXORA_BACKUP_S3_REGION": "fixture-region"}

    def tearDown(self):
        self.tmp.cleanup()

    def test_unsafe_names(self):
        for name in ("", "/abc", "../a", "a/../b", "a/./b", "a\\b", "a//b"):
            with self.subTest(name=name), self.assertRaises(nx.BackupError):
                nx.safe_name(name)

    def test_private_dir(self):
        with self.assertRaises(nx.BackupError):
            nx.private_directory(self.repo, self.repo)
        self.out.chmod(0o755)
        with self.assertRaises(nx.BackupError):
            nx.private_directory(self.out, self.repo)

    def test_remote_is_exact_project(self):
        env = nx.rclone_env(PROJECT, self.env | {"RCLONE_CONFIG_NXBACKUP_ENDPOINT": "https://wrong.test"})
        self.assertEqual(env["RCLONE_CONFIG_NXBACKUP_ENDPOINT"],
                         f"https://{PROJECT}.storage.supabase.co/storage/v1/s3")
        self.assertNotIn("SUPABASE_ACCESS_TOKEN", env)
        self.assertNotIn("SUPABASE_DB_PASSWORD", env)

    def test_missing_credentials_fail_before_tools(self):
        with patch.object(nx, "run") as run:
            with self.assertRaises(nx.BackupError):
                nx.create_backup(PROJECT, self.out, self.cert, self.key, "A" * 64, self.repo, {})
            run.assert_not_called()
        self.assertEqual(list(self.out.iterdir()), [])

    def fixture_run(self, args, label, capture=False, env=None):
        if args[0] == "supabase":
            self.assertIn("--remote=" + PROJECT, args)
            self.assertNotIn("NEXORA_BACKUP_S3_SECRET_KEY", env)
            Path(args[args.index("-f") + 1]).write_text("-- synthetic SQL\nSELECT 1;\n")
            return
        if args[0] != "rclone":
            raise AssertionError(args[0])
        self.assertEqual(args[1:3], ["--config", os.devnull])
        action, remote = args[3:5]
        self.assertNotIn("SUPABASE_DB_PASSWORD", env)
        if action == "lsjson" and remote == nx.REMOTE:
            return json.dumps([{"Name": b} for b in BUCKETS]).encode()
        if action == "lsjson":
            return json.dumps([{"Path": "videos/demo.mp4", "Size": 4, "ModTime": "fixed"}]).encode()
        if action == "copy":
            dest = Path(args[5])
            (dest / "videos").mkdir()
            (dest / "videos/demo.mp4").write_bytes(b"demo")
            return
        if action == "check":
            self.assertIn("--download", args)
            self.assertEqual((Path(args[5]) / "videos/demo.mp4").read_bytes(), b"demo")
            return
        raise AssertionError("unapproved remote operation")

    def test_changing_storage_no_archive(self):
        original = nx.bucket_inventory
        calls = 0
        def changed(bucket, env):
            nonlocal calls
            calls += 1
            v = original(bucket, env)
            if calls > len(BUCKETS):
                v["videos/demo.mp4"]["modified"] = "changed"
            return v
        with patch.object(nx.shutil, "which", return_value="/fixture"),              patch.object(nx, "run", side_effect=self.fixture_run),              patch.object(nx, "bucket_inventory", side_effect=changed), patch.object(nx, "validated_crypto"):
            with self.assertRaisesRegex(nx.BackupError, "alterado"):
                nx.create_backup(PROJECT, self.out, self.cert, self.key, "A" * 64, self.repo, self.env)
        self.assertEqual(list(self.out.iterdir()), [])

    def generate_key(self, cert, key, env):
        subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048",
                        "-keyout", str(key), "-out", str(cert), "-days", "1",
                        "-subj", "/CN=NEXORA fixture", "-passout",
                        "env:NEXORA_BACKUP_KEY_PASSPHRASE"], env=env,
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        key.chmod(0o600)
        return hashlib.sha256(subprocess.check_output([
            "openssl", "x509", "-in", str(cert), "-outform", "DER"])).hexdigest()

    def test_preflight_validates_key_before_any_remote_access(self):
        env = dict(os.environ, NEXORA_BACKUP_KEY_PASSPHRASE="fixture-only") | self.env
        fingerprint = self.generate_key(self.cert, self.key, env)
        otherkey = self.root / "other.pem"
        self.generate_key(self.root / "other-cert.pem", otherkey, env)
        calls = []
        real_run = nx.run
        def local_only(args, label, capture=False, env=None):
            calls.append(args[0])
            self.assertEqual(args[0], "openssl")
            self.assertNotIn("SUPABASE_DB_PASSWORD", env)
            self.assertNotIn("NEXORA_BACKUP_S3_SECRET_KEY", env)
            return real_run(args, label, capture=capture, env=env)
        with patch.object(nx.shutil, "which", return_value="/fixture"), \
             patch.object(nx, "run", side_effect=local_only):
            nx.preflight(PROJECT, self.out, self.cert, self.key, fingerprint, self.repo, env)
            self.assertTrue(calls)
            for wrong_key, wrong_env in ((otherkey, env),
                                        (self.key, env | {"NEXORA_BACKUP_KEY_PASSPHRASE": "wrong"})):
                with self.assertRaises(nx.BackupError):
                    nx.create_backup(PROJECT, self.out, self.cert, wrong_key,
                                     fingerprint, self.repo, wrong_env)
        self.assertEqual(list(self.out.iterdir()), [])

    def test_encryption_and_full_verification_with_fixtures(self):
        # Real OpenSSL crypto; all SQL and S3 operations synthetic.
        env = dict(os.environ, NEXORA_BACKUP_KEY_PASSPHRASE="fixture-only")
        subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-keyout", str(self.key),
                        "-out", str(self.cert), "-days", "1", "-subj", "/CN=NEXORA fixture",
                        "-passout", "env:NEXORA_BACKUP_KEY_PASSPHRASE"], env=env, check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.key.chmod(0o600)
        der = subprocess.check_output(["openssl", "x509", "-in", str(self.cert), "-outform", "DER"])
        fingerprint = hashlib.sha256(der).hexdigest()
        real_run = nx.run
        def run_fixture(args, label, capture=False, env=None):
            if args[0] == "openssl":
                return real_run(args, label, capture=capture, env=env)
            return self.fixture_run(args, label, capture, env)
        with patch.object(nx.shutil, "which", return_value="/fixture"), \
             patch.object(nx, "run", side_effect=run_fixture), \
             contextlib.redirect_stdout(io.StringIO()):
            archive = nx.create_backup(PROJECT, self.out, self.cert, self.key, fingerprint, self.repo, env | self.env)
        report = nx.verify_archive(archive, self.cert, self.key, env, expected_project=PROJECT)
        with self.assertRaisesRegex(nx.BackupError, "outro projeto"):
            nx.verify_archive(archive, self.cert, self.key, env,
                              expected_project="z" * 20)
        self.assertEqual(report["files"], 5)
        self.assertEqual(report["buckets"], dict.fromkeys(BUCKETS, 1))
        self.assertEqual(report["project"], PROJECT)
        self.assertEqual(len(list(self.out.iterdir())), 2)
        self.assertEqual(archive.with_suffix(".cms.sha256").read_text().split()[0], nx.file_digest(archive))
        self.assertNotIn(b"synthetic SQL", archive.read_bytes())
        corrupted = self.root / "corrupt.cms"
        raw = archive.read_bytes()
        corrupted.write_bytes(raw[:len(raw)//2])
        with self.assertRaises((nx.BackupError, EOFError, OSError, nx.tarfile.TarError)):
            nx.verify_archive(corrupted, self.cert, self.key, env)
        corrupted.write_bytes(raw[:len(raw)//2] + bytes([raw[len(raw)//2] ^ 1]) + raw[len(raw)//2+1:])
        with self.assertRaises((nx.BackupError, EOFError, OSError, nx.tarfile.TarError)):
            nx.verify_archive(corrupted, self.cert, self.key, env)


if __name__ == "__main__":
    unittest.main()
