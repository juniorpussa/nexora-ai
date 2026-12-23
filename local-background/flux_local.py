"""Single-user NEXORA image worker. No provider API or product-image upload."""
import hashlib, http.client, http.server, json, os, pathlib, re, secrets, shutil, socket, subprocess, sys, tempfile, time, urllib.request, urllib.error, urllib.parse
from contextlib import contextmanager

STUDIO = "https://nexora-release-candidate-202.nexora-ai-czd.pages.dev"
HOST = "127.0.0.1:8766"
ORIGIN = "http://" + HOST
ROOT = pathlib.Path(os.environ.get("LOCALAPPDATA", str(pathlib.Path.home()))) / "NEXORA" / "flux-v0.49.0"
RUNTIME_URL = "https://github.com/Comfy-Org/ComfyUI/releases/download/v0.49.0/ComfyUI_windows_portable_nvidia.7z"
RUNTIME_HASH = "e9b0c0ca2cb171082f814489e106e377aaa20034aa3a9acb3ffd32667e95405d"
MODEL_URL = "https://huggingface.co/Comfy-Org/Flux-1-Schnell/resolve/main/flux1-schnell-fp8.safetensors"
MODEL_HASH = "ead426278b49030e9da5df862994f25ce94ab2ee4df38b556ddddb3db093bf72"
MODEL_NAME = "flux1-schnell-fp8.safetensors"
PORTABLE = ROOT / "ComfyUI_windows_portable"
MAX_IMAGE = 12 * 1024 * 1024
MAX_SECONDS = 900
TOKEN = secrets.token_hex(32)
# Disable system proxy for loopback API. Downloads use the usual HTTPS proxy.
LOCAL = urllib.request.build_opener(urllib.request.ProxyHandler({}))

def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def download(url, path, expected, limit):
    """Resume a verified HTTPS artifact without discarding a valid prefix."""
    if urllib.parse.urlsplit(url).scheme != "https":
        raise RuntimeError("URL invalida.")
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_file():
        if digest(path) == expected:
            print("Verificado:", path.name, flush=True)
            return
        raise RuntimeError("Arquivo final incorreto: " + str(path))
    partial = path.with_suffix(path.suffix + ".part")
    total = None
    for attempt in range(4):
        offset = partial.stat().st_size if partial.exists() else 0
        if offset and digest(partial) == expected:
            partial.replace(path)
            print("Verificado:", path.name, flush=True)
            return
        if offset > limit:
            raise RuntimeError("Arquivo parcial alem do limite.")
        req = urllib.request.Request(url, headers={
            "User-Agent": "NEXORA-local/2", "Accept-Encoding": "identity",
            **({"Range": f"bytes={offset}-"} if offset else {})})
        try:
            with urllib.request.urlopen(req, timeout=90) as response:
                if urllib.parse.urlsplit(response.url).scheme != "https":
                    raise RuntimeError("Redirecionamento inseguro.")
                if response.headers.get("Content-Encoding", "identity").lower() != "identity":
                    raise RuntimeError("Codificacao de download inesperada.")
                length = response.headers.get("Content-Length")
                length = int(length) if length and length.isdecimal() else None
                if offset:
                    if response.status != 206:
                        raise RuntimeError("Servidor nao aceitou a retomada. Arquivo parcial preservado; nao foi reiniciado.")
                    match = re.fullmatch(r"bytes (\d+)-(\d+)/(\d+)", response.headers.get("Content-Range", ""))
                    if not match:
                        raise RuntimeError("Resposta de retomada inesperada.")
                    start, end, declared = map(int, match.groups())
                    if start != offset or not start <= end < declared or (length is not None and length != end-start+1):
                        raise RuntimeError("Faixa de retomada invalida. Arquivo parcial preservado.")
                    end_offset = end+1
                else:
                    if response.status != 200 or length is None:
                        raise RuntimeError("Tamanho do pacote nao confirmado pelo servidor.")
                    declared = end_offset = length
                if not 0 < declared <= limit or (total is not None and total != declared):
                    raise RuntimeError("Tamanho do pacote inconsistente. Arquivo parcial preservado.")
                total = declared
                print(f"Baixando {path.name}: {offset//(1024*1024)} / {total//(1024*1024)} MiB", flush=True)
                last = offset
                with partial.open("ab" if offset else "wb") as out:
                    while offset < end_offset:
                        chunk = response.read(min(1024*1024, end_offset-offset))
                        if not chunk:
                            break
                        out.write(chunk)
                        offset += len(chunk)
                        if offset-last >= 50*1024*1024:
                            print(f"{offset//(1024*1024)} / {total//(1024*1024)} MiB", flush=True)
                            last=offset
        except urllib.error.HTTPError as exc:
            if exc.code == 416:
                raise RuntimeError("Servidor recusou a faixa. Arquivo parcial preservado e nao executado.") from exc
            if exc.code not in (408, 429, 500, 502, 503, 504):
                raise
        except (OSError, http.client.HTTPException):
            # Interrupted transfers retain the prefix for the next attempt.
            pass
        if total is not None and partial.exists() and partial.stat().st_size == total:
            if digest(partial) != expected:
                # A complete but corrupt file must never be reused as a prefix.
                quarantine = partial.with_name(partial.name + ".invalid-" + secrets.token_hex(4))
                partial.replace(quarantine)
                raise RuntimeError("SHA-256 divergente no pacote completo; arquivo isolado: " + str(quarantine))
            partial.replace(path)
            print("Verificado:", path.name, flush=True)
            return
        if attempt < 3:
            print("Transferencia incompleta. Retomando sem apagar o arquivo parcial...", flush=True)
            time.sleep(2*(attempt+1))
    raise RuntimeError("Download ainda incompleto apos 4 tentativas. Arquivo parcial preservado; reabra este preparador para continuar.")


def runtime_paths(portable=PORTABLE):
    return portable/"python_embeded"/"python.exe", portable/"ComfyUI"/"main.py", portable/"ComfyUI"/"models"/"checkpoints"/MODEL_NAME

def prepare():
    if os.name != "nt": raise RuntimeError("Este preparador e para Windows.")
    ROOT.mkdir(parents=True,exist_ok=True)
    python, main, model = runtime_paths()
    if not (python.is_file() and main.is_file()):
        if PORTABLE.exists(): raise RuntimeError("Instalacao parcial existente. Nao sobrescrevi arquivos.")
        if shutil.disk_usage(ROOT).free < 40*1024**3: raise RuntimeError("Espaco livre insuficiente: reserve 40 GiB.")
        archive=ROOT/"ComfyUI_windows_portable_nvidia.7z"
        download(RUNTIME_URL, archive, RUNTIME_HASH, 3*1024**3)
        tar = pathlib.Path(os.environ.get("SystemRoot","C:/Windows")) / "System32" / "tar.exe"
        # Extract only the verified archive into an isolated staging folder.
        with tempfile.TemporaryDirectory(prefix="nx-extract-",dir=ROOT) as tmp:
            subprocess.run([str(tar),"-xf",str(archive),"-C",tmp], check=True)
            root=pathlib.Path(tmp)/PORTABLE.name
            p,m,_=runtime_paths(root)
            if not(p.is_file() and m.is_file()): raise RuntimeError("Estrutura do runtime inesperada.")
            root.rename(PORTABLE)
        archive.unlink()
    # Preflight CUDA before downloading the 17 GB checkpoint.
    subprocess.run([str(python),"-s","-c","import torch; assert torch.cuda.is_available(), 'CUDA indisponivel'; p=torch.cuda.get_device_properties(0); print(p.name, round(p.total_memory/1024**3,1), 'GiB VRAM'); assert p.total_memory >= 5*1024**3; x=torch.ones(1,device='cuda'); print('CUDA OK:',x.item())"],check=True,timeout=180)
    if not model.is_file() and shutil.disk_usage(ROOT).free < 20*1024**3:
        raise RuntimeError("Espaco insuficiente para o checkpoint.")
    download(MODEL_URL, model, MODEL_HASH, 19*1024**3)
    print("FLUX pronto. Volte ao Studio candidato; mantenha este terminal aberto.", flush=True)

def graph(prompt, seed):
    if not isinstance(prompt,str) or not 1<=len(prompt.strip())<=1500 or type(seed) is not int or not 0<=seed<2**53:
        raise ValueError("Prompt ou seed invalido.")
    prompt = prompt.strip()+"\nEmpty professional photography background, no product, no person, no text or logos, open central space for product."
    return {
        "1":{"class_type":"CheckpointLoaderSimple","inputs":{"ckpt_name":MODEL_NAME}},
        "2":{"class_type":"CLIPTextEncode","inputs":{"clip":["1",1],"text":prompt}},
        "3":{"class_type":"CLIPTextEncode","inputs":{"clip":["1",1],"text":""}},
        "4":{"class_type":"EmptySD3LatentImage","inputs":{"width":576,"height":1024,"batch_size":1}},
        "5":{"class_type":"KSampler","inputs":{"model":["1",0],"positive":["2",0],"negative":["3",0],"latent_image":["4",0],"seed":seed,"steps":4,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","denoise":1.0}},
        "6":{"class_type":"VAEDecode","inputs":{"samples":["5",0],"vae":["1",2]}},
        "7":{"class_type":"SaveImage","inputs":{"images":["6",0],"filename_prefix":"nexora-local"}}
    }

def api(base,path,payload=None,limit=1024*1024,timeout=15):
    data=None if payload is None else json.dumps(payload).encode()
    req=urllib.request.Request(base+path,data=data,headers={"Content-Type":"application/json"} if data is not None else {})
    with LOCAL.open(req,timeout=timeout) as res:
        data=res.read(limit+1)
        if len(data)>limit: raise RuntimeError("Resposta interna acima do limite.")
        return json.loads(data)

def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1",0))
        return s.getsockname()[1]

def generate(prompt,seed):
    workflow=graph(prompt,seed)
    python,main,model=runtime_paths()
    if not (python.is_file() and main.is_file() and model.is_file()):
        raise RuntimeError("Motor ainda nao preparado.")
    # No custom/partner nodes, no LAN binding, no browser opening. Fail closed
    # if this pinned release does not support these flags or graph nodes.
    env={**os.environ,"HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1","HF_HUB_DISABLE_TELEMETRY":"1","DO_NOT_TRACK":"1"}
    help_result=subprocess.run([str(python),"-s",str(main),"--help"],cwd=main.parent,env=env,capture_output=True,text=True,errors="replace",timeout=120,check=True)
    help_text=help_result.stdout
    paid_flag=next((flag for flag in ("--disable-partner-nodes","--disable-api-nodes") if flag in help_text),None)
    if not paid_flag: raise RuntimeError("Nao foi possivel confirmar a desativacao de nos de API.")
    port=free_port()
    base=f"http://127.0.0.1:{port}"
    with tempfile.TemporaryDirectory(prefix="nx-flux-job-",dir=ROOT) as tmp:
        out=pathlib.Path(tmp)/"out"; out.mkdir()
        log=ROOT/"ultimo-processamento.log"
        with log.open("wb") as logfile:
            proc=subprocess.Popen([str(python),"-s",str(main),"--listen","127.0.0.1","--port",str(port),"--lowvram","--cpu-vae","--disable-all-custom-nodes",paid_flag,"--disable-auto-launch","--disable-metadata","--output-directory",str(out)],cwd=main.parent,env=env,stdout=logfile,stderr=subprocess.STDOUT)
            try:
                deadline=time.monotonic()+120
                while True:
                    if proc.poll() is not None: raise RuntimeError("Motor nao iniciou. Consulte ultimo-processamento.log.")
                    try: api(base,"/system_stats",timeout=3); break
                    except (OSError,ValueError):
                        if time.monotonic()>deadline: raise RuntimeError("Tempo de inicializacao excedido.")
                        time.sleep(1)
                result=api(base,"/prompt",{"prompt":workflow,"client_id":secrets.token_hex(16)})
                ident=result.get("prompt_id","")
                if not re.fullmatch(r"[0-9a-f-]{36}",ident): raise RuntimeError("Fluxo local recusado.")
                deadline=time.monotonic()+MAX_SECONDS
                while time.monotonic()<deadline:
                    if proc.poll() is not None: raise RuntimeError("Motor encerrou durante a geracao.")
                    hist=api(base,"/history/"+ident)
                    if ident in hist:
                        item=hist[ident]
                        if item.get("status",{}).get("status_str")!="success": raise RuntimeError("Inferencia falhou. Consulte ultimo-processamento.log.")
                        images=item.get("outputs",{}).get("7",{}).get("images",[])
                        if len(images)!=1: raise RuntimeError("Saida inesperada.")
                        info=images[0]; name=info.get("filename","")
                        if info.get("subfolder") or not re.fullmatch(r"nexora-local_[0-9]+_\.png",name): raise RuntimeError("Nome de saida inesperado.")
                        path=out/name
                        if not path.is_file() or not 0<path.stat().st_size<=MAX_IMAGE: raise RuntimeError("PNG de saida invalido.")
                        raw=path.read_bytes()
                        if raw[:8]!=b"\x89PNG\r\n\x1a\n" or int.from_bytes(raw[16:20],"big")!=576 or int.from_bytes(raw[20:24],"big")!=1024: raise RuntimeError("Dimensoes de imagem inesperadas.")
                        return raw
                    time.sleep(2)
                raise RuntimeError("Tempo de geracao excedido; nenhuma API paga foi acionada.")
            finally:
                if proc.poll() is None:
                    proc.terminate()
                    try: proc.wait(timeout=15)
                    except subprocess.TimeoutExpired: proc.kill();proc.wait()

HTML = """<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="nx-token" content="TOKEN"><title>NEXORA.AI | Imagem local</title><style>body{background:#090d18;color:#edf1ff;font:16px system-ui;margin:0;padding:24px}main{max-width:720px;margin:auto}textarea{width:100%;box-sizing:border-box;background:#121a2a;color:white;border:1px solid #526078;padding:12px;border-radius:8px;font:inherit}button{background:#54d8c9;border:0;padding:12px 20px;border-radius:8px;font-weight:bold;cursor:pointer}button:disabled{opacity:.5}img{max-height:48vh;max-width:100%;display:block;margin:16px auto}p{line-height:1.5;color:#b9c5dc}[hidden]{display:none!important}</style></head><body><main><h1>NEXORA.AI | Criar cenário</h1><p>FLUX.1 Schnell FP8 local. O produto original permanece no Studio. Nenhuma cobrança por API.</p><label for="prompt">Direção do cenário</label><textarea id="prompt" rows="5" maxlength="1500" disabled></textarea><p id="state" role="status">Aguardando o Studio...</p><button id="run" disabled>Gerar cenário</button> <button id="send" hidden>Aplicar ao produto no Studio</button><img id="preview" hidden alt="Cenário gerado"></main><script src="/app.js"></script></body></html>"""
JS = """'use strict';
const STUDIO='https://nexora-release-candidate-202.nexora-ai-czd.pages.dev';
const nonce=/^#nx-flux=([a-f0-9]{32})$/.exec(location.hash)?.[1];
const $=id=>document.getElementById(id);
let received=false,busy=false,result=null,previewURL=null;
if(nonce&&window.opener){
 window.addEventListener('message',e=>{
  if(received||e.origin!==STUDIO||e.source!==window.opener||e.data?.nonce!==nonce||e.data.type!=='nx-flux-input'||typeof e.data.prompt!=='string'||e.data.prompt.length>1500)return;
  received=true;$('prompt').value=e.data.prompt;$('prompt').disabled=false;$('run').disabled=false;$('state').textContent='Confira o cenário e clique em Gerar cenário.';
 });
 window.opener.postMessage({type:'nx-flux-ready',nonce},STUDIO);
}
$('run').onclick=async()=>{
 if(!received||busy||!$('prompt').value.trim())return;
 busy=true;result=null;$('run').disabled=true;$('send').hidden=true;$('state').textContent='Gerando localmente. Aguarde; a primeira execução pode demorar.';
 try{
 const seed=crypto.getRandomValues(new Uint32Array(1))[0];
 const response=await fetch('/generate',{method:'POST',headers:{'Content-Type':'application/json','X-Nexora-Token':document.querySelector('meta[name=nx-token]').content},body:JSON.stringify({prompt:$('prompt').value,seed})});
 if(!response.ok)throw Error(await response.text());
 const blob=await response.blob();if(blob.type!=='image/png'||!blob.size||blob.size>12*1024*1024)throw Error('PNG inválido.');
 result=blob;if(previewURL)URL.revokeObjectURL(previewURL);previewURL=URL.createObjectURL(blob);$('preview').src=previewURL;$('preview').hidden=false;
 $('state').textContent='Revise o cenário antes de aplicar. Tempo: '+(Number(response.headers.get('X-Nexora-Elapsed-Ms'))/1000).toFixed(1)+' s.';$('send').hidden=false;$('send').disabled=false;
 }catch(e){$('state').textContent=e.message;}
 finally{busy=false;$('run').disabled=false;}
};
$('send').onclick=()=>{if(!result||busy)return;window.opener.postMessage({type:'nx-flux-result',nonce,blob:result},STUDIO);$('send').disabled=true;$('state').textContent='Cenário enviado. Retorne ao Studio.';};
"""

class Handler(http.server.BaseHTTPRequestHandler):
    def setup(self):
        super().setup(); self.connection.settimeout(30)
    def log_message(self,*args): pass
    def reply(self,status,body,media="text/plain; charset=utf-8",headers=None):
        self.send_response(status)
        for k,v in {"Content-Type":media,"Content-Length":str(len(body)),"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",**(headers or {})}.items():self.send_header(k,v)
        self.end_headers();self.wfile.write(body)
    def host_ok(self): return self.headers.get_all("Host")==[HOST]
    def do_GET(self):
        if not self.host_ok(): return self.reply(403,b"Forbidden")
        if self.path=="/":return self.reply(200,HTML.replace("TOKEN",TOKEN).encode(),"text/html; charset=utf-8")
        if self.path=="/app.js":return self.reply(200,JS.encode(),"application/javascript; charset=utf-8")
        if self.path=="/health":return self.reply(200,b'{"ready":true,"engine":"FLUX.1 Schnell FP8"}',"application/json")
        return self.reply(404,b"Not found")
    def do_POST(self):
        if not self.host_ok() or self.headers.get_all("Origin")!=[ORIGIN] or not secrets.compare_digest(self.headers.get("X-Nexora-Token",""),TOKEN):return self.reply(403,b"Forbidden")
        if self.path!="/generate":return self.reply(404,b"Not found")
        lengths=self.headers.get_all("Content-Length")
        if self.headers.get("Transfer-Encoding") or not lengths or len(lengths)!=1 or not re.fullmatch(r"[0-9]{1,5}",lengths[0]) or not 0<int(lengths[0])<=8192:return self.reply(400,b"Invalid length")
        if self.headers.get("Content-Type")!="application/json":return self.reply(415,b"Invalid media")
        try:
            raw=self.rfile.read(int(lengths[0]))
            if len(raw)!=int(lengths[0]):raise ValueError()
            data=json.loads(raw)
            if not isinstance(data,dict) or set(data)!={"prompt","seed"}:raise ValueError()
            graph(data["prompt"], data["seed"])
        except (ValueError,TypeError):return self.reply(400,b"Entrada invalida.")
        try:
            t=time.monotonic(); png=generate(data["prompt"],data["seed"])
            return self.reply(200,png,"image/png",{"X-Nexora-Elapsed-Ms":str(round((time.monotonic()-t)*1000))})
        except Exception as e:
            print("Falha local:",type(e).__name__,str(e),flush=True)
            try:return self.reply(500,b"Falha na geracao local. Confira o terminal; nenhuma API paga foi acionada.")
            except OSError:pass

def main():
    prepare()
    with http.server.HTTPServer(("127.0.0.1",8766),Handler) as server:
        print("Motor de imagens pronto: "+ORIGIN,flush=True)
        try:server.serve_forever()
        except KeyboardInterrupt:pass

if __name__=="__main__":
    try: main()
    except Exception as error:
        print("NEXORA - falha:",error,flush=True)
        sys.exit(1)
