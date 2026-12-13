import hashlib
import io
import json
import tarfile
import unittest
from storage import archive


class Backup(unittest.TestCase):
    def fetch(self, path):
        self.assertEqual(path, "assets/a%20b/%23.png")
        data = io.BytesIO(b"abc")
        data.status = 200
        return data

    def test_stream(self):
        out = io.BytesIO()
        archive(['["assets","a b/#.png",{"size":3}]'], out, self.fetch)
        out.seek(0)
        with tarfile.open(fileobj=out) as tar:
            self.assertEqual(tar.extractfile("0.bin").read(), b"abc")
            self.assertEqual(json.load(tar.extractfile("0.json"))[-1],
                             hashlib.sha256(b"abc").hexdigest())

    def test_invalid(self):
        for name, size in [("../a", 3), ("a b/#.png", 2), ("a b/#.png", 4)]:
            with self.assertRaises((ValueError, OSError)):
                archive([json.dumps(["assets", name, {"size": size}])],
                        io.BytesIO(), self.fetch)


if __name__ == "__main__":
    unittest.main()
