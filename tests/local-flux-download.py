"""Download recovery against mocked HTTPS responses; no network, GPU or model."""
import hashlib, importlib.util, pathlib, tempfile, unittest
from unittest.mock import patch
from urllib.error import HTTPError

p=pathlib.Path(__file__).resolve().parents[1]/"local-background"/"flux_local.py"
spec=importlib.util.spec_from_file_location("flux",p)
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
URL="https://example.invalid/release.7z"
DATA=b"verified payload: 1234567890"
HASH=hashlib.sha256(DATA).hexdigest()

class Response:
    url=URL
    def __init__(self, status, body, headers):
        self.status=status;self.body=body;self.headers=headers;self.pos=0
    def __enter__(self):return self
    def __exit__(self,*exc):pass
    def read(self,n):
        value=self.body[self.pos:self.pos+n];self.pos+=len(value);return value

def whole(body=DATA):
    return Response(200,body,{"Content-Length":str(len(DATA))})
def rest(offset,body=None):
    return Response(206,DATA[offset:] if body is None else body,{"Content-Range":f"bytes {offset}-{len(DATA)-1}/{len(DATA)}","Content-Length":str(len(DATA)-offset)})

class Recovery(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.path=pathlib.Path(self.tmp.name)/"package.7z"
        self.part=self.path.with_suffix(".7z.part")
    def download(self, *responses):
        with patch.object(m.urllib.request,"urlopen",side_effect=responses) as mock,patch.object(m.time,"sleep"):
            m.download(URL,self.path,HASH,1000)
            return [call.args[0].get_header("Range") for call in mock.call_args_list]
    def test_resumes_existing_good_prefix(self):
        self.part.write_bytes(DATA[:10])
        self.assertEqual(self.download(rest(10)),["bytes=10-"])
        self.assertEqual(self.path.read_bytes(),DATA)
    def test_retries_truncated_transfer(self):
        self.assertEqual(self.download(whole(DATA[:7]),rest(7)),[None,"bytes=7-"])
        self.assertEqual(self.path.read_bytes(),DATA)
    def test_retries_second_truncation(self):
        self.part.write_bytes(DATA[:7])
        self.assertEqual(self.download(rest(7, DATA[7:12]),rest(12)),["bytes=7-","bytes=12-"])
        self.assertEqual(self.path.read_bytes(),DATA)
    def test_ignored_range_keeps_prefix(self):
        self.part.write_bytes(DATA[:7])
        with self.assertRaisesRegex(RuntimeError,"parcial preservado"):
            self.download(whole())
        self.assertEqual(self.part.read_bytes(),DATA[:7]);self.assertFalse(self.path.exists())
    def test_bad_range_rejected(self):
        self.part.write_bytes(DATA[:7])
        with self.assertRaisesRegex(RuntimeError,"Faixa"):
            self.download(rest(8))
        self.assertEqual(self.part.read_bytes(),DATA[:7]);self.assertFalse(self.path.exists())
    def test_corrupt_complete_is_never_used(self):
        self.part.write_bytes(b"X"+DATA[1:7])
        with self.assertRaisesRegex(RuntimeError,"SHA-256"):
            self.download(rest(7))
        self.assertFalse(self.part.exists());self.assertFalse(self.path.exists())
        self.assertEqual(len(list(self.path.parent.glob("*.invalid-*"))),1)
    def test_valid_cached_file_no_network(self):
        self.path.write_bytes(DATA)
        self.assertEqual(self.download(),[])
    def test_repeated_partial_preserved(self):
        self.part.write_bytes(DATA[:7])
        with self.assertRaisesRegex(RuntimeError,"4 tentativas"):
            self.download(*[rest(7,b"") for _ in range(4)])
        self.assertEqual(self.part.read_bytes(),DATA[:7]);self.assertFalse(self.path.exists())
    def test_416_keeps_partial(self):
        self.part.write_bytes(DATA[:7])
        with self.assertRaisesRegex(RuntimeError,"faixa"):
            self.download(HTTPError(URL,416,"range",{},None))
        self.assertEqual(self.part.read_bytes(),DATA[:7]);self.assertFalse(self.path.exists())

if __name__=="__main__":unittest.main()
