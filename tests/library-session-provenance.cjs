const {test}=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"../media-library.js"),"utf8");
const img=(src)=>({getAttribute:k=>k==="src"?src:"",naturalWidth:1080,naturalHeight:1920});
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const result=(items)=>new Response(JSON.stringify({ok:true,items,total:items.length}));
const harness=()=>{
  let auth={owner:"a",epoch:1,token:"official-a"}, elements=[],calls=[],waiting=[];
  const window={NexoraSaas:{librarySession:()=>({...auth})}};
  const document={readyState:"loading",addEventListener(){},getElementById(){return null},querySelectorAll(q){return q==="img.preview-916"?elements:[]}};
  const ctx={window,document,Blob,FormData,Promise,Date,Map,URL,setTimeout:()=>0,console:{warn(){}},localStorage:{getItem(){throw Error("unsafe storage access");}},
    fetch:(url,opts)=>{calls.push({url,opts});if(url.startsWith("/api/")){const d=deferred();waiting.push(d);return d.promise;}return Promise.resolve(new Response(new Blob(["png"],{type:"image/png"})))}};
  vm.runInNewContext(source,ctx);
  const api=window.__nxMlInternals; api.syncIdentity();
  return {window,api,calls,waiting,swap(owner,epoch,token){auth={owner,epoch,token};api.syncIdentity()},setImages(...src){elements=src.map(img)}};
};
test("mídia sem proveniência jamais adquire a identidade atual",()=>{
  const h=harness();h.setImages("blob:old");assert.equal(h.api.candidates().length,0);
  h.swap("b",2,"official-b");assert.equal(h.api.candidates().length,0);
});
test("marca válida é visível apenas na época original; logout e reentrada invalidam",()=>{
  const h=harness();const a=h.window.NX_ML_CONTEXT();h.window.NX_ML_MARK("blob:a",a);
  h.setImages("blob:a");assert.equal(h.api.candidates().length,1);
  h.swap("",2,"");h.swap("a",3,"new-a");assert.equal(h.api.candidates().length,0);
});
test("resultado tardio de outra conta não cria captura ou upload",()=>{
  const h=harness();const a=h.window.NX_ML_CONTEXT();h.swap("b",2,"official-b");
  h.window.NX_ML_MARK("blob:late",a,"image","Imagens 9:16","Privado A");h.setImages("blob:late");
  assert.equal(h.api.candidates().length,0);assert.equal(h.calls.length,0);
});
test("token renovado da mesma identidade preserva proveniência",()=>{
  const h=harness();const a=h.window.NX_ML_CONTEXT();h.window.NX_ML_MARK("blob:a",a);
  h.setImages("blob:a");h.swap("a",1,"refreshed-a");assert.equal(h.api.candidates().length,1);
});
test("GET usa a sessão oficial; resposta de A não sobrescreve B",async()=>{
  const h=harness();const first=h.api.load();assert.equal(h.calls[0].opts.headers.Authorization,"Bearer official-a");
  h.swap("b",2,"official-b");const second=h.api.load();h.waiting[1].resolve(result([{id:"b"}]));await second;
  h.waiting[0].resolve(result([{id:"a"}]));await first;
  assert.equal(h.api.state.items[0].id,"b");assert.equal(h.api.state.total,1);
});
test("a troca de identidade limpa imediatamente lista e erros; logout não usa token de storage",async()=>{
  const h=harness();const pending=h.api.load();h.waiting[0].resolve(result([{id:"a"}]));await pending;
  h.api.state.errors=["mídia de A"];h.swap("",2,"");assert.equal(h.api.state.items.length,0);
  assert.equal(h.api.state.total,0);assert.equal(h.api.state.errors.length,0);await h.api.load();assert.equal(h.calls.length,1);
});
test("fila antiga não inicia upload após mudança de identidade",async()=>{
  const h=harness();const a=h.window.NX_ML_CONTEXT();h.window.NX_ML_MARK("blob:a",a,"image","Imagens 9:16","A");
  const old=h.api.whenIdle();h.swap("b",2,"official-b");await old;assert.equal(h.calls.length,0);
});
test("resposta antiga do mesmo usuário e filtro não substitui consulta mais recente",async()=>{
  const h=harness();const first=h.api.load(),second=h.api.load();h.waiting[1].resolve(result([{id:"latest"}]));await second;
  h.waiting[0].resolve(result([{id:"older"}]));await first;assert.equal(h.api.state.items[0].id,"latest");
});
test("FLUX e importação de vídeo registram a proveniência antes do processamento",()=>{
  const html=fs.readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
  const image=html.slice(html.indexOf('btnOnlyImg.addEventListener("click"'),html.indexOf("// V101: VEO 3.1"));
  assert(image.indexOf("NX_ML_CONTEXT")>=0&&image.indexOf("NX_ML_CONTEXT")<image.indexOf("await "));
  assert.match(image,/NX_ML_MARK\?\.\(url,mlContext/);
  const video=html.slice(html.indexOf('btnRunVideoLab.addEventListener("click"'),html.indexOf("// === KIT 6 ÂNGULOS",html.indexOf('btnRunVideoLab.addEventListener("click"')));
  assert(video.indexOf("NX_ML_CONTEXT")>=0&&video.indexOf("NX_ML_CONTEXT")<video.indexOf("await "));
  assert.match(video,/lastLabSession = \{\s*mlContext,/);
  assert.match(html,/NX_ML_MARK\?\.\(out.videoUrl,session\?\.mlContext,"video","Importar Vídeo"/);
});
