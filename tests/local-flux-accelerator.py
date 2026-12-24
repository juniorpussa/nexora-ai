"""All responses are simulated; no Hugging Face traffic."""
import unittest, io, pathlib, tempfile, importlib.util, hashlib, threading
from unittest.mock import patch
P=pathlib.Path(__file__).resolve().parents[1]/"local-background"/"flux_accelerator.py"
spec=importlib.util.spec_from_file_location("accelerator",P)
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
DATA=bytes(range(251))*100
URL="https://fixture.invalid/model"
HASH=hashlib.sha256(DATA).hexdigest()
class Response(io.BytesIO):
    def __init__(self,data,start,end,total,status=206,bad=False):
        super().__init__(data);self.url=URL;self.status=status
        self.headers={"Content-Range":f"bytes {start+int(bad)}-{end}/{total}","Content-Length":str(end-start+1)}
class Mock:
    def __init__(self,short=False,wrong=False,ignore=False,alter=False):
        self.calls=[]; self.lock=threading.Lock()
        self.short=short; self.wrong=wrong; self.ignore=ignore; self.alter=alter;self.shortened=False
    def __call__(self,request,timeout):
        r=request.get_header("Range")
        start,end=map(int,r.removeprefix("bytes=").split("-"))
        with self.lock:
            self.calls.append((start,end))
            raw=DATA[start:end+1]
            if end>0 and self.short and not self.shortened:
                raw=raw[:len(raw)//2];self.shortened=True
            if end>0 and self.alter: raw=bytes([raw[0]^1])+raw[1:]
        return Response(raw,start,end,len(DATA),200 if self.ignore else 206,bad=self.wrong and end>0)
class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.model=pathlib.Path(self.tmp.name)/"fixture.safetensors"
        self.part=self.model.with_suffix(self.model.suffix+".part")
        self.offset=1000;self.part.write_bytes(DATA[:self.offset])
    def tearDown(self):self.tmp.cleanup()
    def run_acc(self,m):
        with patch.object(a.time,"sleep",lambda s:None),patch.object(a.threading.Event,"wait",return_value=False),patch("builtins.print"):
            a.accelerate(self.model,URL,HASH,0,4,m)
    def test_four_ranges_preserve_original(self):
        m=Mock();self.run_acc(m)
        self.assertEqual(self.model.read_bytes(),DATA)
        self.assertEqual(self.part.read_bytes(),DATA[:self.offset])
        self.assertEqual(sorted(m.calls[1:]),a.plan_ranges(self.offset,len(DATA),4))
    def test_resume_existing_piece(self):
        folder=self.model.parent/f".nx-flux-parts-{self.offset}-{len(DATA)}-4";folder.mkdir()
        r=a.plan_ranges(self.offset,len(DATA),4)[0]
        (folder/"piece-00.part").write_bytes(DATA[r[0]:r[0]+400])
        m=Mock();self.run_acc(m)
        self.assertIn((r[0]+400,r[1]),m.calls);self.assertEqual(self.model.read_bytes(),DATA)
    def test_truncated_response_resumes(self):
        m=Mock(short=True);self.run_acc(m)
        self.assertGreater(len(m.calls),5);self.assertEqual(self.model.read_bytes(),DATA)
    def test_inconsistent_range(self):
        with self.assertRaises(RuntimeError): self.run_acc(Mock(wrong=True))
        self.assertFalse(self.model.exists());self.assertEqual(self.part.read_bytes(),DATA[:self.offset])
    def test_server_ignores_range(self):
        with self.assertRaises(RuntimeError): self.run_acc(Mock(ignore=True))
        self.assertFalse(self.model.exists());self.assertEqual(self.part.read_bytes(),DATA[:self.offset])
    def test_corrupt_data_never_promoted(self):
        with self.assertRaisesRegex(RuntimeError,"SHA-256 divergente"): self.run_acc(Mock(alter=True))
        self.assertFalse(self.model.exists());self.assertEqual(self.part.read_bytes(),DATA[:self.offset])
        self.assertEqual(len(list(self.model.parent.glob(".nx-flux-parts-*/piece*.part"))),4)
    def test_final_exists_not_overwritten(self):
        self.model.write_bytes(b"wrong")
        with self.assertRaises(RuntimeError): self.run_acc(Mock())
        self.assertEqual(self.model.read_bytes(),b"wrong")
    def test_success_already_verified(self):
        self.model.write_bytes(DATA)
        m=Mock();self.run_acc(m);self.assertEqual(m.calls,[])
    def test_wrong_source_missing_partial(self):
        self.part.unlink()
        with self.assertRaisesRegex(RuntimeError,"parcial original"):self.run_acc(Mock())
        self.assertFalse(self.model.exists())
if __name__=="__main__": unittest.main(verbosity=2)
