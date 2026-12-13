"""Stream private objects to tar without using user-controlled filesystem paths."""
import hashlib
import io
import json
import os
import sys
import tarfile
from urllib.parse import quote
from urllib.request import HTTPRedirectHandler, Request, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def archive(rows, output, fetch):
    with tarfile.open(fileobj=output, mode="w|") as tar:
        for i, row in enumerate(rows):
            bucket, name, metadata = json.loads(row)
            parts = [bucket, *name.split("/")]
            if any(p in ("", ".", "..") for p in parts) or "/" in bucket:
                raise ValueError("Caminho inesperado")
            path = "/".join(quote(p, safe="") for p in parts)
            item = tarfile.TarInfo(f"{i}.bin")
            item.size = int(metadata["size"])
            if item.size < 0:
                raise ValueError("Tamanho inválido")
            with fetch(path) as response:
                if response.status != 200:
                    raise ValueError("Download incompleto")
                digest = hashlib.sha256()

                class Reader:
                    def read(self, size):
                        data = response.read(size)
                        digest.update(data)
                        return data

                tar.addfile(item, Reader())
                if response.read(1):
                    raise ValueError("Objeto alterado")
            info = json.dumps([bucket, name, metadata, digest.hexdigest()]).encode()
            entry = tarfile.TarInfo(f"{i}.json")
            entry.size = len(info)
            tar.addfile(entry, io.BytesIO(info))


if __name__ == "__main__":
    ref = os.environ["NX_PROD_REF"]
    key = os.environ["NX_STORAGE_KEY"]
    base = f"https://{ref}.supabase.co/storage/v1/object/authenticated/"
    client = build_opener(NoRedirect())

    def download(path):
        headers = {"apikey": key, "Authorization": "Bearer " + key}
        return client.open(Request(base + path, headers=headers), timeout=90)

    archive(sys.stdin, sys.stdout.buffer, download)
