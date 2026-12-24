"""Protocol-only regression; does not install, download, or run a model."""
import importlib.util, http.client, threading, json
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'local-background'/'flux_local.py'
spec=importlib.util.spec_from_file_location('flux',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
g=m.graph('studio',123);assert g['5']['inputs']['steps']==4 and g['4']['inputs']['height']==1024
try:m.graph('x',True);raise AssertionError()
except ValueError:pass
m.generate=lambda prompt,seed:b'fake-protocol-only'
s=m.http.server.HTTPServer(('127.0.0.1',0),m.Handler);m.HOST=f'127.0.0.1:{s.server_port}';m.ORIGIN='http://'+m.HOST
threading.Thread(target=s.serve_forever,daemon=True).start()
def req(method,path,body=None,headers=None):
 c=http.client.HTTPConnection('127.0.0.1',s.server_port,timeout=2);c.request(method,path,body,headers or {});r=c.getresponse();b=r.read();c.close();return r.status,b
try:
 assert req('GET','/health')[0]==200
 assert req('GET','/health',headers={'Host':'foreign'})[0]==403
 j=json.dumps({'prompt':'studio','seed':123});headers={'Origin':m.ORIGIN,'X-Nexora-Token':m.TOKEN,'Content-Type':'application/json'}
 assert req('POST','/generate',j,headers)[0]==200
 assert req('POST','/generate',j,dict(headers,Origin='https://evil.example'))[0]==403
 assert req('POST','/generate',j,dict(headers,**{'X-Nexora-Token':'wrong'}))[0]==403
 assert req('POST','/generate',json.dumps({'prompt':'x','seed':1,'graph':{}}),headers)[0]==400
finally:s.shutdown();s.server_close()
print('OK: 6 verificacoes HTTP com inferencia simulada e grafo fixo.')
