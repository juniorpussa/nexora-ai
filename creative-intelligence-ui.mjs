import {FORMATS,specification,MODEL_LABEL,localCopy,COPY_ESTIMATE_USD} from "./creative-intelligence.mjs?v=4";
import {createNexoraAuth} from "./creative-intelligence-auth.mjs?v=4";
import {drawCreative,loadEditorialFonts} from "./creative-intelligence-canvas.mjs?v=4";
const $=id=>document.getElementById(id);
const form=$("form");let current=null, busy=false, sourceVersion=0, objectUrls=[];
const msg=(message,kind="")=>{$("status").textContent=message;$("status").className=kind;};
const formats=()=>[...form.querySelectorAll("input[name=format]:checked")].map(x=>x.value);
const usd=x=>"US$ "+x.toFixed(2).replace(".",",");
// Standalone auth: never navigate to the legacy modal or lose the selected photo.
let loginBusy=false,needsReauth=false,sdkPromise=null,authRevision=0;
function loadSdk(){
  if(window.supabase?.createClient)return Promise.resolve(window.supabase);
  if(!sdkPromise)sdkPromise=new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    script.async=true;
    const timeout=setTimeout(()=>{script.remove();reject(Error("A autenticação demorou demais para carregar."));},15000);
    script.onload=()=>{clearTimeout(timeout);if(window.supabase?.createClient)resolve(window.supabase);else reject(Error("Autenticação indisponível."));};
    script.onerror=()=>{clearTimeout(timeout);script.remove();reject(Error("Não foi possível carregar a autenticação."));};
    document.head.append(script);
  }).catch(error=>{sdkPromise=null;throw error;});
  return sdkPromise;
}
const auth=createNexoraAuth({fetchImpl:(...args)=>fetch(...args),loadSdk});
function loginStatus(message,kind=""){
  $("loginStatus").textContent=message;$("loginStatus").className=kind;
}
function showLogin(message,focus=false){
  needsReauth=true;accountReady=false;
  $("loginPanel").hidden=false;$("sessionReady").hidden=true;
  if(message)loginStatus(message,"error");
  if(focus)$("loginEmail").focus();
}
const codeMessages={
  STUDIO_DISABLED:"O motor de criativos ainda precisa ser habilitado no servidor. Nenhum custo foi gerado.",
  FAL_NAO_CONFIGURADO:"O fornecedor de imagens não está configurado. Nenhum custo foi gerado.",
  BUDGET_NOT_CONFIGURED:"O teto de orçamento do módulo ainda não está configurado. Nenhum custo foi gerado.",
  LEDGER_UNAVAILABLE:"O controle de orçamento está indisponível. Nenhuma geração foi iniciada.",
  BUDGET_POOL_EXCEEDED:"O orçamento global do módulo está insuficiente.",
  BUDGET_RUN_EXCEEDED:"O orçamento desta produção é insuficiente.",
  OPENROUTER_NAO_CONFIGURADO:"O provedor de textos não está configurado. Nenhum custo foi gerado.",
  ACESSO_RESTRITO:"Piloto disponível apenas para a conta administrativa.",
};
let accountReady=false;
const errorTypeLabel={content_policy_violation:"entrada rejeitada pela política de conteúdo",image_too_small:"foto pequena demais",image_too_large:"foto grande demais",image_load_error:"erro ao carregar a foto",image_download_error:"erro ao baixar a foto",value_error:"parâmetro inválido",input_value_error:"entrada inválida",missing:"parâmetro obrigatório ausente",insufficient_credits:"saldo insuficiente",billing_error:"problema de faturamento",concurrent_requests_limit:"limite de solicitações simultâneas"};
function providerSummary(status,type){
  if(type&&errorTypeLabel[type])return "HTTP "+status+" — "+errorTypeLabel[type];
  if(status===401)return "HTTP 401 — credencial recusada";
  if(status===402)return "HTTP 402 — pagamento ou saldo";
  if(status===403)return "HTTP 403 — acesso recusado";
  if(status===404)return "HTTP 404 — solicitação ou motor não encontrado";
  if(status===422)return "HTTP 422 — entrada rejeitada pelo fornecedor";
  if(status===429)return "HTTP 429 — limite de solicitações";
  if(status>=500)return "HTTP "+status+" — falha do fornecedor";
  if(status)return "HTTP "+status+(type?" — "+type:"");
  return "sem código HTTP confirmado";
}
async function diagnoseLastAttempt(){
  try{
    const response=await request({action:"creative-diagnostic"});
    const d=response.diagnostic;
    if(!d||d.state==="no_failed_attempt"){$("diagnostic").hidden=true;return;}
    const notes=["Diagnóstico gratuito da última tentativa:"];
    if(d.state==="matched_by_time")notes.push("Registro compatível no histórico fal ("+(d.model==="blackforestlabs/flux-3/edit-image"?"FLUX 3":d.model==="openai/gpt-image-2/edit"?MODEL_LABEL:d.model==="fal-ai/nano-banana-2/edit"?"Nano Banana 2":"motor anterior")+"): "+providerSummary(d.providerStatus,d.errorType)+".");
    else if(d.state==="history_unavailable")notes.push("O histórico do fornecedor não pôde ser consultado"+(d.historyHttp?" (HTTP "+d.historyHttp+")":"")+".");
    else if(d.state==="ambiguous")notes.push("Mais de uma solicitação no período; não é possível associar com certeza.");
    else notes.push("Não foi localizado registro correspondente no histórico do fornecedor.");
    if(d.billingState==="insufficient")notes.push("Saldo do fornecedor insuficiente para a peça Premium.");
    else if(d.billingState==="available")notes.push("Saldo consultado: suficiente para a estimativa de uma peça Premium.");
    else notes.push("Saldo não verificável pela chave atual"+(d.billingHttp?" (HTTP "+d.billingHttp+")":"")+".");
    if(d.errorType==="content_policy_violation")notes.push("Não reenvie a referência rejeitada. Para contestar a decisão, consulte o suporte do fornecedor. Valide o motor com outro produto permitido.");
    notes.push("Nenhum novo envio ou cobrança foi iniciado pelo diagnóstico.");
    $("diagnostic").textContent=notes.join(" ");$("diagnostic").hidden=false;
  }catch(e){$("diagnostic").textContent="Diagnóstico gratuito indisponível. Nenhuma geração enviada.";$("diagnostic").hidden=false;}
}
async function checkAccount(){
  accountReady=false;invalidate();
  try{
    const data=await request({action:"creative-status"});
    $("sessionReady").textContent="Conta verificada: "+data.email;
    if(!data.ready){const reason=codeMessages[data.code]||"O módulo ainda não está pronto. Nenhuma geração enviada.";$("sessionReady").textContent+=" · "+reason;msg(reason,"error");return;}
    accountReady=true;msg("Motor habilitado. Envie a foto e consulte o orçamento.","ok");
    await diagnoseLastAttempt();
  }catch(e){msg(codeMessages[e.message]||e.message,"error");}
  finally{invalidate();}
}
function connected(){
  needsReauth=false;
  $("loginPanel").hidden=true;$("sessionReady").hidden=false;
  loginStatus("");
}
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();if(loginBusy||busy)return;
  const email=$("loginEmail").value.trim(),password=$("loginPassword").value;
  if(!email||!password)return;
  loginBusy=true;authRevision++;$("loginSubmit").disabled=true;$("generate").disabled=true;
  loginStatus("Conectando à sua conta…");
  // The password is retained only for the duration of this sign-in call.
  $("loginPassword").value="";
  try{
    await auth.signIn(email,password);
    connected();await checkAccount();
  }catch(error){showLogin(error.message,true);}
  finally{loginBusy=false;$("loginSubmit").disabled=false;invalidate();}
});
async function restoreSession(){
  const revision=authRevision;
  try{
    const access=await auth.getAccessToken();
    if(revision!==authRevision)return;
    if(access){connected();await checkAccount();}
    else showLogin("");
  }catch(error){if(revision===authRevision)showLogin(error.message);}
}
function invalidate(){
  current=null;$("consent").hidden=true;
  const spec=specification(formats(),$("quality").value);
  $("quote").textContent=spec?usd(spec.totalUsd)+" por "+spec.formats.length+" criativo(s)":"Selecione um formato.";
  $("generate").disabled=!spec||busy||loginBusy||!accountReady;$("aiCopy").disabled=busy||loginBusy||!accountReady;
}
function lock(on){
  busy=on;
  for(const el of form.querySelectorAll("input,textarea,select,button"))el.disabled=on;
  if(!on)invalidate();
}
const readFile=file=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(file);});
const loadImage=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});
// ---- local stores (separate databases; names avoid the legacy studio cleanup pattern) ----
function idb(name,store){
  return new Promise(resolve=>{
    try{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore(store);r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null);}catch(_){resolve(null);}
  });
}
async function idbGet(name,store,key){
  const db=await idb(name,store);if(!db)return null;
  return new Promise(res=>{try{const q=db.transaction(store).objectStore(store).get(key);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null);}catch(_){res(null);}});
}
async function idbPut(name,store,key,value){
  const db=await idb(name,store);if(!db)return;
  await new Promise(res=>{try{const t=db.transaction(store,"readwrite");t.objectStore(store).put(value,key);t.oncomplete=()=>res();t.onerror=()=>res();}catch(_){res();}});
}
const sig=s=>{let h=2166136261;const n=s.length,step=Math.max(1,Math.floor(n/4000));for(let i=0;i<n;i+=step){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return n+"-"+h.toString(36);};
// ---- state ----
const bases={};let hero=null,refData=null,refSig="",active="9:16",copyRun=crypto.randomUUID(),copyCount=0,reviewed=false,copyTouched=false;
const dims=f=>FORMATS[f];
const texts=()=>({headline:$("tHeadline").value,subheadline:$("tSub").value,caption:$("tCaption").value,cta:$("tCta").value});
const product=()=>({name:$("pname").value.trim(),niche:$("pniche").value.trim(),visual:$("pvisual").value.trim()});
function setTexts(t){$("tHeadline").value=t.headline||"";$("tSub").value=t.subheadline||"";$("tCaption").value=t.caption||"";$("tCta").value=t.cta||"";}
let raf=0;
function redraw(){
  cancelAnimationFrame(raf);
  raf=requestAnimationFrame(()=>{
    const c=$("canvas"),[w,h]=dims(active);
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    drawCreative(c.getContext("2d"),{format:active,base:bases[active]||null,hero,texts:texts(),style:$("style").value,palette:$("palette").value,inset:$("inset").checked});
    $("sceneNote").textContent=bases[active]?"Cena "+active+" pronta. Editar textos e estilo não gera cobrança.":"Cena "+active+" ainda não gerada (fundo provisório). O layout já mostra o espaço dos textos.";
    const have=Object.keys(bases).length;
    $("dlOne").disabled=!(bases[active]&&reviewed);$("dlAll").disabled=!(have&&reviewed);
  });
}
for(const id of ["tHeadline","tSub","tCaption","tCta","style","palette","inset","viewFmt"])$(id).addEventListener("input",()=>{if(id==="viewFmt")active=$("viewFmt").value;else if(id[0]==="t")copyTouched=true;redraw();});
$("reviewed").addEventListener("change",()=>{reviewed=$("reviewed").checked;redraw();});
const fontsReady=loadEditorialFonts().then(ok=>{redraw();if(!ok)msg("Fontes editoriais não carregaram por completo; o texto usa fontes alternativas.","error");return ok;});
// ---- source handling ----
async function toReference(img){
  const max=1536,s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
  const c=document.createElement("canvas");c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);
  const ctx=c.getContext("2d");ctx.fillStyle="#f1f1f1";ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingQuality="high";ctx.drawImage(img,0,0,c.width,c.height);
  let data=c.toDataURL("image/png");if(data.length*.75>7.5*1024*1024)data=c.toDataURL("image/jpeg",.92);
  return data;
}
async function sourceFromData(data,name,niche){
  const image=await loadImage(data);
  if(image.naturalWidth<256||image.naturalHeight<256)throw Error("A foto precisa ter pelo menos 256 × 256 pixels.");
  hero=image;refData=await toReference(image);refSig=sig(refData);
  $("source").src=data;$("source").hidden=false;
  if(name&&!$("pname").value.trim())$("pname").value=name;
  if(niche&&!$("pniche").value.trim())$("pniche").value=niche;
  if(!copyTouched)setTexts(localCopy(product()));
  await restoreScenes();redraw();invalidate();
}
async function sourceData(file){
  if(!file||file.size>8*1024*1024||!["image/png","image/jpeg","image/webp"].includes(file.type))throw Error("Envie uma foto PNG, JPEG ou WebP de até 8 MB.");
  return readFile(file);
}
async function restoreScenes(){
  for(const f of Object.keys(bases))delete bases[f];
  for(const f of Object.keys(FORMATS)){
    const rec=await idbGet("ci_scene_cache","scenes",refSig+"|"+f);
    if(rec&&rec.data&&Date.now()-rec.ts<7*864e5){try{bases[f]=await loadImage(rec.data);}catch(_){}}
  }
  const n=Object.keys(bases).length;
  if(n)msg(n+" cena(s) restaurada(s) do cache local deste navegador (sem custo).","ok");
}
$("product").addEventListener("change",async()=>{
  const version=++sourceVersion;invalidate();userPhoto=true;
  try{const data=await sourceData($("product").files[0]);if(version===sourceVersion){await sourceFromData(data,"");}}
  catch(e){if(version===sourceVersion)msg(e.message,"error");}
});
// Read-only handoff from index.html (written by creative-intelligence-bridge.js); never a paid call.
async function handoff(){
  const rec=await idbGet("ci_handoff","h","latest");
  return rec&&typeof rec.hero==="string"&&Date.now()-rec.ts<24*3600e3?rec:null;
}
$("useNexora").onclick=async()=>{
  userPhoto=false;const rec=await handoff();if(!rec){msg("Nenhum Hero PNG recente encontrado no NEXORA. Higienize o produto no estúdio ou envie a foto.","error");return;}
  try{await sourceFromData(rec.hero,rec.name,rec.niche);msg("Hero PNG do NEXORA carregado"+(rec.name?" · "+rec.name:"")+(rec.niche?" · nicho sugerido: "+rec.niche+" (editável)":"")+".","ok");}catch(e){msg(e.message,"error");}
};
async function offerHandoff(){if(embed)return;const rec=await handoff();if(rec)$("useNexora").hidden=false;}
// ---- embedded mode (index.html tab): live, read-only inheritance from the main NEXORA screen ----
const embed=new URLSearchParams(location.search).get("embed")==="1"&&window.parent!==window;
if(embed)document.documentElement.classList.add("embed");
let userPhoto=false,lastHeroSig="",lastKind="";
for(const id of ["pname","pniche","pvisual"])$(id).addEventListener("input",e=>{if(e.isTrusted)$(id).dataset.ciAuto="0";});
function fillAuto(id,value,max){
  const el=$(id);if(!el||!value)return false;
  value=String(value).replace(/\s+/g," ").trim().slice(0,max);
  if(!value||(el.value.trim()&&el.dataset.ciAuto!=="1")||el.value===value)return false;
  el.value=value;el.dataset.ciAuto="1";return true;
}
// Same product, Hero PNG finished after the photo: keep the paid scenes on screen, only swap the inset and the reference.
async function swapHero(data){
  const image=await loadImage(data);
  hero=image;refData=await toReference(image);$("source").src=data;redraw();invalidate();
}
async function applyHandoff(m){
  let changed=fillAuto("pname",m.name,120);
  changed=fillAuto("pniche",m.niche,80)||changed;
  changed=fillAuto("pvisual",m.visual,400)||changed;
  if(changed){if(!copyTouched)setTexts(localCopy(product()));invalidate();}
  const img=m.image&&typeof m.image.data==="string"&&/^data:image\/(png|jpeg|webp);base64,/.test(m.image.data)?m.image:null;
  if(img&&!userPhoto){
    const s=sig(img.data);
    if(s!==lastHeroSig){
      const upgrade=lastKind==="photo"&&img.kind==="hero"&&Object.keys(bases).length>0;
      lastHeroSig=s;lastKind=img.kind==="hero"?"hero":"photo";
      try{
        if(upgrade)await swapHero(img.data);else await sourceFromData(img.data,"","");
        msg(img.kind==="hero"?"Hero PNG do NEXORA carregado automaticamente.":"Foto do produto carregada do NEXORA (o Hero PNG entra sozinho quando ficar pronto).","ok");
      }catch(e){msg(e.message,"error");}
    }
  }
  redraw();
}
if(embed){
  window.addEventListener("message",ev=>{
    if(ev.origin!==location.origin||ev.source!==window.parent)return;
    const m=ev.data;if(!m||typeof m!=="object"||m.type!=="nx-ci-handoff"||m.v!==1)return;
    applyHandoff(m).catch(()=>{});
  });
  const reportHeight=()=>{const mn=document.querySelector("main");if(mn)parent.postMessage({type:"nx-ci-height",h:mn.getBoundingClientRect().height+16},location.origin);};
  new ResizeObserver(reportHeight).observe(document.body);
  window.addEventListener("load",reportHeight);
}
$("quality").addEventListener("change",invalidate);
form.querySelectorAll("input[name=format]").forEach(el=>el.addEventListener("change",invalidate));
for(const id of ["brief","pname","pniche","pvisual"])$(id).addEventListener("input",invalidate);
$("cancel").onclick=()=>{invalidate();msg("Nenhuma geração enviada.");};
// ---- AI copy (tiny paid call, explicit confirmation) ----
$("aiCopy").onclick=async event=>{
  if(!event.isTrusted||busy||!accountReady)return;
  const p=product();if(!p.name){msg("Informe o nome do produto para sugerir textos.","error");return;}
  if(!confirm("Gerar textos com IA? Custo estimado: "+usd(COPY_ESTIMATE_USD)+". Você pode editar tudo depois, sem custo."))return;
  lock(true);msg("Gerando textos em português…");
  try{
    const res=await request({action:"creative-copy",runId:copyRun,copyKey:copyRun+"_copy_"+(++copyCount),product:p},true);
    setTexts(res.copy);copyTouched=true;redraw();msg("Textos sugeridos (estimativa "+usd(res.charged)+"). Edite livremente.","ok");
  }catch(e){msg((e.message==="COPY_INVALIDA"?"A IA devolveu um texto fora das regras (preço, link ou contato). ":"")+(codeMessages[e.message]||e.message)+(e.estimate?" · cobrança estimada pendente: "+usd(e.estimate):""),"error");}
  finally{lock(false);}
};
// ---- scene generation (one paid call per format, after consent) ----
form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy||loginBusy||!accountReady)return;
  const spec=specification(formats(),$("quality").value);if(!spec)return;
  if(!refData){msg("Envie a foto do produto ou use o Hero PNG do NEXORA.","error");return;}
  lock(true);msg("Consultando a configuração e o limite da conta…");
  try{
    const runId=crypto.randomUUID();
    const quote=await request({action:"creative-quote",formats:spec.formats,quality:spec.quality,runId});
    if(quote.quote.totalUsd!==spec.totalUsd||quote.quote.model!==spec.model)throw Error("Tabela alterada; não foi gerada nenhuma imagem.");
    const snapshot={...spec,runId,reference:refData,refSig,brief:$("brief").value.trim(),product:product()};
    lock(false);current=snapshot;
    $("consentText").textContent="Autorize até "+usd(spec.totalUsd)+" estimados para "+spec.formats.length+" cena(s) sem texto. Motor: "+MODEL_LABEL+". Uma falha pode deixar a cobrança pendente; não haverá repetição automática. Cenas geradas ficam no cache local e podem receber novos textos sem custo.";
    $("consent").hidden=false;msg("Orçamento consultado. Nenhuma geração enviada.","ok");
  }catch(e){lock(false);msg(codeMessages[e.message]||e.message,"error");}
});
$("approve").onclick=async event=>{
  if(!event.isTrusted||busy||!current||!accountReady)return;
  const plan=current;current=null;lock(true);$("consent").hidden=true;
  let finished=0,estimated=0;
  for(let i=0;i<plan.formats.length;i++){
    const fmt=plan.formats[i];msg("Gerando cena "+fmt+" ("+(i+1)+"/"+plan.formats.length+")…");
    try{
      const result=await request({action:"creative-generate",formats:plan.formats,quality:plan.quality,fmt,runId:plan.runId,stepKey:plan.runId+"_"+i,authorizedUsd:plan.totalUsd,refDataUrl:plan.reference,brief:plan.brief,product:plan.product},true);
      estimated+=result.charged;
      bases[fmt]=await loadImage(result.imageDataUrl);
      await idbPut("ci_scene_cache","scenes",plan.refSig+"|"+fmt,{data:result.imageDataUrl,ts:Date.now(),runId:plan.runId});
      active=fmt;$("viewFmt").value=fmt;redraw();finished++;
    }catch(e){
      // If a browser/network failure lost the response do not retry or send later formats.
      lock(false);msg(finished+" cena(s) pronta(s). Lote interrompido: "+e.message+(e.providerStatus?" ("+providerSummary(e.providerStatus,e.errorType)+")":"")+". Não houve reenvio automático. Confira a cobrança no provedor antes de nova tentativa."+(e.errorType==="content_policy_violation"?" Não reenvie esta referência; consulte o suporte do fornecedor.":""),"error");return;
    }
  }
  lock(false);msg(finished+" cena(s) pronta(s). Estimativa de geração: "+usd(estimated)+". Edite os textos livremente e confira o produto antes de baixar.","ok");
};
// ---- export: exact format resolution, PNG, no watermark ----
async function exportPng(fmt){
  await fontsReady;
  const [w,h]=dims(fmt),c=document.createElement("canvas");c.width=w;c.height=h;
  drawCreative(c.getContext("2d"),{format:fmt,base:bases[fmt]||null,hero,texts:texts(),style:$("style").value,palette:$("palette").value,inset:$("inset").checked});
  const blob=await new Promise(r=>c.toBlob(r,"image/png"));if(!blob)throw Error("Falha na exportação PNG.");
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="nexora-"+fmt.replace(":","x")+"-"+w+"x"+h+".png";
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
$("dlOne").onclick=()=>{if(bases[active]&&reviewed)exportPng(active).catch(e=>msg(e.message,"error"));};
$("dlAll").onclick=async()=>{for(const f of Object.keys(bases)){if(!reviewed)return;try{await exportPng(f);}catch(e){msg(e.message,"error");return;}await new Promise(r=>setTimeout(r,350));}};
setTexts(localCopy(product()));
invalidate();redraw();offerHandoff();
restoreSession();
if(embed)parent.postMessage({type:"nx-ci-ready"},location.origin);
