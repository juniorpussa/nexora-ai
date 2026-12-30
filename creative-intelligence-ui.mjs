import {FORMATS,specification,MODEL_LABEL,localCopy,copyIssue,TOKENS,TOKEN_CATEGORIES,pickVariation,variationKey,parseBrief} from "./creative-intelligence.mjs?v=9";
import {createNexoraAuth} from "./creative-intelligence-auth.mjs?v=9";
const $=id=>document.getElementById(id);
const form=$("form");let busy=false, sourceVersion=0;
const msg=(message,kind="")=>{$("status").textContent=message;$("status").className=kind;};
const formats=()=>[...form.querySelectorAll("input[name=format]:checked")].map(x=>x.value);
let credit={admin:true,balance:null,costs:null};
const creditsLabel=n=>n+(n===1?" crédito":" créditos");
const isClient=()=>!credit.admin&&!!credit.costs;
const creditCost=q=>isClient()&&credit.costs[q]!=null?credit.costs[q]:null;
function takeCredits(c){if(c&&c.admin===false){credit.admin=false;if(Number.isFinite(c.balance))credit.balance=c.balance;showBalance();}}
function showBalance(){const el=$("sessionReady");if(!el||!isClient()||el.hidden)return;el.textContent=el.textContent.replace(/ · Saldo:.*$/,"")+" · Saldo: "+(credit.balance==null?"indisponível":creditsLabel(credit.balance));}

// Standalone auth: never navigate to the legacy modal or lose the selected photo.
let loginBusy=false,needsReauth=false,sdkPromise=null,authRevision=0,workspaceOwner="",ownerBlocked=false;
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
  ACESSO_RESTRITO:"Recurso disponível apenas para a conta administrativa.",
  SALDO_INSUFICIENTE:"Saldo de créditos insuficiente. Recarregue seu saldo ou assine um plano. Nenhum crédito foi cobrado.",
  CREDITOS_INDISPONIVEIS:"Não foi possível consultar seu saldo de créditos agora. Nenhum crédito foi cobrado.",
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
    credit={admin:data.credits?.admin!==false,balance:data.credits?.balance??null,costs:data.credits?.costs||null};
    $("sessionReady").textContent="Conta verificada: "+data.email;showBalance();
    if(!data.ready){const reason=codeMessages[data.code]||"O módulo ainda não está pronto. Nenhuma geração enviada.";$("sessionReady").textContent+=" · "+reason;msg(reason,"error");return;}
    accountReady=true;msg("Motor habilitado. Envie a foto e consulte o orçamento.","ok");
    if(credit.admin)await diagnoseLastAttempt();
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
    connected();await checkAccount();await offerHandoff();
  }catch(error){showLogin(error.message,true);}
  finally{loginBusy=false;$("loginSubmit").disabled=false;invalidate();}
});
async function restoreSession(){
  const revision=authRevision;
  try{
    const access=await auth.getAccessToken();
    if(revision!==authRevision)return;
    if(access){connected();await checkAccount();await offerHandoff();}
    else showLogin("");
  }catch(error){if(revision===authRevision)showLogin(error.message);}
}
function invalidate(){
  const spec=specification([$("fmt").value],$("quality").value);
  const gc=creditCost($("quality").value),price=gc!=null?creditsLabel(gc):"";
  $("generate").textContent="✨ Gerar Criativo Agora"+(price?" · "+price:"");
  $("generate").disabled=!spec||busy||loginBusy||!accountReady||!refData;$("aiCopy").disabled=busy||loginBusy||!accountReady;
  const dirty=!!poster&&JSON.stringify(texts())!==JSON.stringify(poster.texts);
  $("retext").textContent="🔄 Atualizar Texto na Arte"+(gc!=null?" · "+creditsLabel(gc):"");
  $("retext").disabled=!(poster&&dirty)||busy||loginBusy||!accountReady;
  $("dlOne").disabled=!poster||busy;
  $("ciSaveRetry").disabled=busy||loginBusy||!accountReady||!poster||poster.libraryState==="saving";
}
function lock(on){
  busy=on;
  for(const el of form.querySelectorAll("input,textarea,select,button"))el.disabled=on;
  if(!on)invalidate();
}
const readFile=file=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(file);});
const loadImage=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});
async function verifiedAccess(){
  if(ownerBlocked)return "";
  const access=await auth.getAccessToken(), owner=libraryOwner(access);
  if(!owner||(workspaceOwner&&workspaceOwner!==owner)){
    if(workspaceOwner){ownerBlocked=true;location.reload();}
    return "";
  }
  if(embed){
    if(parent.NexoraSaas?.getMediaOwner?.()!==owner)return "";
  }else if(!workspaceOwner){
    const response=await fetch("/api/me",{headers:{Authorization:"Bearer "+access},cache:"no-store"});
    const info=await response.json().catch(()=>null);
    if(!response.ok||info?.user?.id!==owner)return "";
  }
  if(ownerBlocked||libraryOwner(await auth.getAccessToken())!==owner||(embed&&parent.NexoraSaas?.getMediaOwner?.()!==owner))return "";
  if(workspaceOwner&&workspaceOwner!==owner){ownerBlocked=true;location.reload();return "";}
  workspaceOwner=owner;return access;
}
async function request(body,paid=false,onAccess=null){
  let access="";
  if(!needsReauth){
    try{access=await verifiedAccess();}catch(error){showLogin(error.message,true);throw error;}
  }
  if(!access){showLogin("Entre com sua conta NEXORA antes de continuar.",true);throw Error("Entre na sua conta NEXORA antes de continuar.");}
  if(onAccess)onAccess(access);
  const owner=libraryOwner(access);
  const res=await fetch("/api/creative-intelligence",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+access,...(paid?{"x-nx-intent":"user"}:{})},body:JSON.stringify(body)});
  const data=await res.json().catch(()=>({}));
  if(libraryOwner(await verifiedAccess())!==owner)throw Error("Sessão alterada.");
  if(res.status===401)showLogin("Sua sessão expirou. Entre novamente.",true);
  if(!res.ok||!data.ok){const e=Error(data.code||"Falha HTTP "+res.status);e.estimate=data.charged;e.credits=data.credits;if(data.code==="SALDO_INSUFICIENTE"&&Number.isFinite(data.credits)&&!credit.admin){credit.balance=data.credits;showBalance();}takeCredits(typeof data.credits==="object"?data.credits:null);e.providerStatus=Number.isInteger(data.providerStatus)?data.providerStatus:null;e.errorType=typeof data.errorType==="string"?data.errorType:null;throw e;}
  return data;
}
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
let refData=null,refSig="",copyRun=crypto.randomUUID(),copyCount=0,copyTouched=false,poster=null;
const texts=()=>({headline:$("tHeadline").value.trim(),subheadline:$("tSub").value.trim(),cta:$("tCta").value.trim()});
const product=()=>({name:$("pname").value.trim(),niche:$("pniche").value.trim(),visual:$("pvisual").value.trim()});
function setTexts(t){$("tHeadline").value=t.headline||"";$("tSub").value=t.subheadline||"";$("tCta").value=t.cta||"";}
function autoTexts(){if(!copyTouched)setTexts(localCopy(product()));}
function libraryOwner(access){
  try{
    const part=access.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
    const sub=JSON.parse(atob(part.padEnd(Math.ceil(part.length/4)*4,"="))).sub;
    return typeof sub==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sub)?sub.toLowerCase():"";
  }catch(_){return "";}
}
function libraryNote(){
  const p=poster,status=p?.libraryState;
  $("ciLibraryStatus").textContent=!p?"":status==="saved"?"Salvo em Minha Biblioteca.":status==="saving"?"Salvando em Minha Biblioteca...":status==="failed"?"Falha ao salvar. Tente novamente sem gerar outra imagem.":"";
  $("ciSaveRetry").hidden=status!=="failed";
}
function showPoster(){
  const img=$("poster");
  if(poster){img.src=poster.data;img.hidden=false;$("placeholder").hidden=true;}else{img.hidden=true;$("placeholder").hidden=false;}
  const dirty=!!poster&&JSON.stringify(texts())!==JSON.stringify(poster.texts);
  $("sceneNote").textContent=!poster?"":dirty?"Texto editado: clique em “Atualizar Texto na Arte” para o GPT Image regravar só as letras (modelo, produto e cenário permanecem).":"Criativo "+poster.fmt+" pronto. Confira produto e português antes de baixar.";
  libraryNote();invalidate();
}
for(const id of ["tHeadline","tSub","tCta"])$(id).addEventListener("input",()=>{copyTouched=true;showPoster();});
$("fmt").addEventListener("change",()=>{poster=null;showPoster();});
$("quality").addEventListener("change",invalidate);
// ---- source handling ----
async function toReference(img){
  const max=1536,s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
  const c=document.createElement("canvas");c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);
  const ctx=c.getContext("2d");ctx.fillStyle="#f1f1f1";ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingQuality="high";ctx.drawImage(img,0,0,c.width,c.height);
  let data=c.toDataURL("image/png");if(data.length*.75>7.5*1024*1024)data=c.toDataURL("image/jpeg",.92);
  return data;
}
// The server accepts inputs up to 8 MB: re-encode a generated poster only if needed (plain re-encode, nothing is drawn).
async function fitForUpload(dataUrl){
  if(dataUrl.length*.75<=7.5*1024*1024)return dataUrl;
  const im=await loadImage(dataUrl),c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext("2d").drawImage(im,0,0);
  return c.toDataURL("image/jpeg",.94);
}
async function sourceFromData(data,name,niche){
  const image=await loadImage(data);
  if(image.naturalWidth<256||image.naturalHeight<256)throw Error("A foto precisa ter pelo menos 256 × 256 pixels.");
  refData=await toReference(image);refSig=sig(refData);
  $("source").src=data;$("source").hidden=false;
  if(name&&!$("pname").value.trim())$("pname").value=name;
  if(niche&&!$("pniche").value.trim())$("pniche").value=niche;
  autoTexts();
  poster=null;
  let owner="";try{owner=libraryOwner(await verifiedAccess());}catch(_){}
  const rec=owner?await idbGet("ci_scene_cache","posters",owner+"|"+refSig+"|"+$("fmt").value):null;
  if(rec&&rec.owner===owner&&owner===libraryOwner(await verifiedAccess())&&rec.data&&rec.texts&&Date.now()-rec.ts<7*864e5){poster={data:rec.data,texts:rec.texts,fmt:$("fmt").value,owner,key:refSig,name:rec.name||"",productContext:rec.productContext||{},libraryState:rec.libraryState==="saved"?"saved":"failed",ts:rec.ts};setTexts(rec.texts);copyTouched=true;msg("Criativo restaurado do cache local deste navegador (sem custo).","ok");}
  showPoster();
}
async function sourceData(file){
  if(!file||file.size>8*1024*1024||!["image/png","image/jpeg","image/webp"].includes(file.type))throw Error("Envie uma foto PNG, JPEG ou WebP de até 8 MB.");
  return readFile(file);
}
$("product").addEventListener("change",async()=>{
  const version=++sourceVersion;userPhoto=true;handoffContext=null;
  try{const data=await sourceData($("product").files[0]);if(version===sourceVersion){await sourceFromData(data,"");}}
  catch(e){if(version===sourceVersion)msg(e.message,"error");}
});
// Read-only handoff from index.html (written by creative-intelligence-bridge.js); never a paid call.
async function handoff(){
  const owner=libraryOwner(await verifiedAccess());if(!owner)return null;
  const rec=await idbGet("ci_handoff","h",owner+"|latest");
  return rec&&rec.owner===owner&&owner===libraryOwner(await verifiedAccess())&&typeof rec.hero==="string"&&Date.now()-rec.ts<24*3600e3?rec:null;
}
$("useNexora").onclick=async()=>{
  userPhoto=false;handoffContext=null;const rec=await handoff().catch(()=>null);if(!rec){msg("Nenhum Hero PNG recente encontrado no NEXORA. Higienize o produto no estúdio ou envie a foto.","error");return;}
  try{await sourceFromData(rec.hero,rec.name,rec.niche);msg("Hero PNG do NEXORA carregado"+(rec.name?" · "+rec.name:"")+(rec.niche?" · nicho sugerido: "+rec.niche+" (editável)":"")+".","ok");}catch(e){msg(e.message,"error");}
};
async function offerHandoff(){if(embed)return;const rec=await handoff().catch(()=>null);$("useNexora").hidden=!rec;}
// ---- embedded mode (index.html tab): live, read-only inheritance from the main NEXORA screen ----
const embed=new URLSearchParams(location.search).get("embed")==="1"&&window.parent!==window;
if(embed)document.documentElement.classList.add("embed");
let userPhoto=false,lastHeroSig="",handoffContext=null;
for(const id of ["pname","pniche","pvisual"])$(id).addEventListener("input",e=>{if(e.isTrusted)$(id).dataset.ciAuto="0";autoTexts();showPoster();});
function fillAuto(id,value,max){
  const el=$(id);if(!el||!value)return false;
  value=String(value).replace(/\s+/g," ").trim().slice(0,max);
  if(!value||(el.value.trim()&&el.dataset.ciAuto!=="1")||el.value===value)return false;
  el.value=value;el.dataset.ciAuto="1";return true;
}
async function applyHandoff(m){
  if(!m.owner||m.owner!==parent.NexoraSaas?.getMediaOwner?.())return;
  if(m.owner!==libraryOwner(await verifiedAccess()))return;
  let changed=fillAuto("pname",m.name,120);
  changed=fillAuto("pniche",m.niche,80)||changed;
  changed=fillAuto("pvisual",m.visual,400)||changed;
  if(changed)autoTexts();
  const img=m.image&&typeof m.image.data==="string"&&/^data:image\/(png|jpeg|webp);base64,/.test(m.image.data)?m.image:null;
  if(img&&!userPhoto){
    const s=sig(img.data);
    if(s!==lastHeroSig){
      lastHeroSig=s;handoffContext=null;
      try{
        // A newer Hero PNG replaces only the reference; an already generated (paid) poster stays on screen.
        if(poster){const image=await loadImage(img.data);refData=await toReference(image);refSig=sig(refData);$("source").src=img.data;}
        else await sourceFromData(img.data,"","");
        if(!userPhoto)handoffContext={key:refSig,context:m.productContext||{}};
        msg(img.kind==="hero"?"Hero PNG do NEXORA carregado automaticamente.":"Foto do produto carregada do NEXORA (o Hero PNG entra sozinho quando ficar pronto).","ok");
      }catch(e){msg(e.message,"error");}
    }
  }
  showPoster();
}
if(embed){
  window.addEventListener("message",ev=>{
    if(ev.origin!==location.origin||ev.source!==window.parent)return;
    const m=ev.data;if(!m||typeof m!=="object"||m.type!=="nx-ci-handoff"||m.v!==2)return;
    applyHandoff(m).catch(()=>{});
  });
  const reportHeight=()=>{const mn=document.querySelector("main");if(mn)parent.postMessage({type:"nx-ci-height",h:mn.getBoundingClientRect().height+16},location.origin);};
  new ResizeObserver(reportHeight).observe(document.body);
  window.addEventListener("load",reportHeight);
}
for(const id of ["brief","pname","pniche","pvisual","inset"])$(id).addEventListener("input",invalidate);
// ---- art-direction token catalog (50 tokens, 5 categories): click a chip to add/remove it in the brief ----
let tokenCat="all";
function renderTokens(){
  const bar=$("tokenCats"),box=$("tokenChips");if(!bar||!box)return;
  const used=new Set(parseBrief($("brief").value).tokens.map(t=>t.name));
  bar.replaceChildren(...[{id:"all",label:"Todas (50)"},...TOKEN_CATEGORIES].map(c=>{
    const b=document.createElement("button");b.type="button";b.className="cat"+(c.id===tokenCat?" on":"");b.textContent=c.label;b.setAttribute("aria-pressed",String(c.id===tokenCat));
    b.onclick=()=>{tokenCat=c.id;renderTokens();};return b;}));
  box.replaceChildren(...TOKENS.filter(t=>tokenCat==="all"||t.cat===tokenCat).map(t=>{
    const b=document.createElement("button");b.type="button";b.className="chip"+(used.has(t.name)?" on":"");b.textContent=t.name;b.title=t.pt;b.setAttribute("aria-pressed",String(used.has(t.name)));
    b.onclick=()=>{
      const ta=$("brief"),has=parseBrief(ta.value).tokens.some(x=>x.name===t.name);
      if(has)ta.value=ta.value.replace(new RegExp(t.name.replace("/","\\/")+"(?![A-Za-z0-9])","gi")," ").replace(/\s{2,}/g," ").trim();
      else ta.value=(ta.value.trim()+" "+t.name).trim();
      renderTokens();invalidate();};
    return b;}));
}
$("brief").addEventListener("input",renderTokens);renderTokens();
// ---- anti-repetition: remember the variations already used for this product (this browser) ----
const SEEDS_KEY="usedCreativeSeeds";let lastVariation=null;
function usedSeeds(){try{const o=JSON.parse(localStorage.getItem(SEEDS_KEY)||"{}");return o&&typeof o==="object"?o:{};}catch(_){return {};}}
function nextVariation(){
  const all=usedSeeds(),list=Array.isArray(all[refSig])?all[refSig]:[];
  const lastH=typeof all.__h==="object"&&all.__h?all.__h[refSig]:undefined;
  const v=pickVariation($("pniche").value,list,Math.random,typeof lastH==="boolean"?lastH:undefined);
  all.__h={...(all.__h||{}),[refSig]:v.human};
  all[refSig]=[...list,variationKey(v)].slice(-60);
  lastVariation=v;
  try{localStorage.setItem(SEEDS_KEY,JSON.stringify(all));}catch(_){}
  return v;
}
// ---- AI copy (tiny paid call, explicit confirmation) ----
$("aiCopy").onclick=async event=>{
  if(!event.isTrusted||busy||!accountReady)return;
  const p=product();if(!p.name){msg("Informe o nome do produto para sugerir textos.","error");return;}
  if(!confirm("Gerar textos com IA? "+(isClient()?"Incluído, sem cobrança de créditos.":"Confirme a operação.")+" Você pode editar tudo depois, sem custo."))return;
  lock(true);msg("Gerando textos em português…");
  try{
    const res=await request({action:"creative-copy",runId:copyRun,copyKey:copyRun+"_copy_"+(++copyCount),product:p,lang:(()=>{try{const l=localStorage.getItem("nx_lang");return l==="en"||l==="es"?l:"pt"}catch(_){return"pt"}})()},true);
    setTexts(res.copy);copyTouched=true;showPoster();takeCredits(res.credits);msg("Textos sugeridos ("+(res.credits?"incluído no seu plano":"OK")+"). Edite livremente.","ok");
  }catch(e){msg((e.message==="COPY_INVALIDA"?"A IA devolveu um texto fora das regras (preço, link ou contato). ":"")+(codeMessages[e.message]||e.message)+(e.estimate&&!isClient()?" · Confira a cobrança no provedor antes de nova tentativa.":""),"error");}
  finally{lock(false);}
};
function textIssue(t){for(const v of Object.values(t))if(copyIssue(v))return "Um dos textos cita preço, desconto, contato, link ou termo proibido.";return t.headline?"":"Informe a headline.";}
async function cacheLibraryPoster(p){
  if(p.owner)await idbPut("ci_scene_cache","posters",p.owner+"|"+p.key+"|"+p.fmt,p);
}

async function posterPng(p){
  const [w,h]=FORMATS[p.fmt],im=await loadImage(p.data),c=document.createElement("canvas");
  c.width=w;c.height=h;
  const ctx=c.getContext("2d");
  ctx.imageSmoothingQuality="high";
  ctx.drawImage(im,0,0,w,h);
  const blob=await new Promise(r=>c.toBlob(r,"image/png"));
  if(!blob)throw Error("Falha na exportacao PNG.");
  return {blob,w,h};
}

async function saveToLibrary(p){
  if(!p||p.libraryState==="saving"||p.libraryState==="saved")return;
  p.libraryState="saving";
  if(poster===p){libraryNote();invalidate();}
  try{
    const {blob,w,h}=await posterPng(p);
    const access=await verifiedAccess();
    if(!p.owner||libraryOwner(access)!==p.owner)throw Error("Sessao diferente");
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),30000);
    try{
      const body=new FormData();body.append("file",blob,"creative.png");body.append("productContext",JSON.stringify(p.productContext||{}));
      const r=await fetch("/api/media-library",{
        method:"POST",
        signal:abort.signal,
        headers:{
          Authorization:"Bearer "+access,
          "x-source-module":"Creative Studio",
          "x-title":encodeURIComponent(p.name||"Criativo Creative Studio"),
          "x-width":String(w),
          "x-height":String(h)
        },
        body
      });
      const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.ok||!d.item?.id)throw Error("Biblioteca indisponivel");
      p.libraryState="saved";
    }finally{clearTimeout(timer);}
  }catch(_){p.libraryState="failed";}
  try{await cacheLibraryPoster(p);}catch(_){}
  if(poster===p){libraryNote();invalidate();}
}

async function savePoster(data,t,fmt,owner,key,name,productContext){
  if(!owner||owner!==libraryOwner(await verifiedAccess()))throw Error("Sessão alterada.");
  const p={data,texts:t,fmt,owner,key,name,productContext:productContext||{},ts:Date.now(),libraryState:"failed"};
  poster=p;showPoster();
  try{await cacheLibraryPoster(p);}catch(_){}
  await saveToLibrary(p);
}

$("ciSaveRetry").onclick=()=>{
  if(poster&&!busy&&!loginBusy&&accountReady)saveToLibrary(poster);
};
// ---- one click: the whole poster is generated natively by GPT Image (a single paid call) ----
form.addEventListener("submit",async e=>{
  e.preventDefault();
  if(busy||loginBusy||!accountReady)return;
  const fmt=$("fmt").value,spec=specification([fmt],$("quality").value);if(!spec)return;
  if(!refData){msg("Envie a foto do produto ou use o Hero PNG do NEXORA.","error");return;}
  const t=texts(),issue=textIssue(t);if(issue){msg(issue,"error");return;}
  const runId=crypto.randomUUID(),key=refSig,name=product().name;let owner="";
  const info=product(), productContext={...(!userPhoto&&handoffContext?.key===key?handoffContext.context:{}),...info};
  lock(true);msg("Gerando o pôster completo com GPT Image (pode levar cerca de 1 minuto)…");
  try{
    const result=await request({action:"creative-generate",formats:[fmt],quality:spec.quality,fmt,runId,stepKey:runId+"_0",authorizedUsd:spec.totalUsd,refDataUrl:refData,brief:$("brief").value.trim(),product:product(),texts:t,inset:$("inset").checked,ugcMode:$("ugcMode").value,...(()=>{const v=nextVariation();return $("brief").value.trim()?{humanAlt:v.human}:{variation:v};})()},true,access=>{owner=libraryOwner(access);});
    await savePoster(result.imageDataUrl,t,fmt,owner,key,name,productContext);
    takeCredits(result.credits);lock(false);msg("Criativo pronto ("+(result.credits?creditsLabel(result.credits.charged)+" debitado"+(result.credits.charged===1?"":"s")+" · saldo: "+creditsLabel(result.credits.balance??0):"OK")+"). Edite os textos e use “Atualizar Texto na Arte”, ou baixe o PNG.","ok");
  }catch(err){
    lock(false);msg("Geração interrompida: "+(codeMessages[err.message]||err.message)+(err.providerStatus?" ("+providerSummary(err.providerStatus,err.errorType)+")":"")+". Não houve reenvio automático."+(err.credits?.refunded?" Seus créditos foram estornados automaticamente.":isClient()?"":" Confira a cobrança no provedor antes de nova tentativa.")+(err.errorType==="content_policy_violation"?" Não reenvie esta referência; consulte o suporte do fornecedor.":""),"error");
  }
});
// ---- surgical text update: the generated poster itself goes to the edit endpoint ----
$("retext").onclick=async event=>{
  if(!event.isTrusted||busy||!accountReady||!poster)return;
  const t=texts(),issue=textIssue(t);if(issue){msg(issue,"error");return;}
  const spec=specification([poster.fmt],$("quality").value);if(!spec)return;
  const runId=crypto.randomUUID(),base=poster,key=base.key||refSig,name=base.name||product().name;let owner="";
  lock(true);msg("Atualizando apenas o texto na arte…");
  try{
    const image=await fitForUpload(base.data);
    const result=await request({action:"creative-retext",quality:spec.quality,fmt:base.fmt,runId,stepKey:runId+"_rt",authorizedUsd:spec.totalUsd,imageDataUrl:image,texts:t},true,access=>{owner=libraryOwner(access);});
    await savePoster(result.imageDataUrl,t,base.fmt,owner,key,name,base.productContext);
    takeCredits(result.credits);lock(false);msg("Texto atualizado ("+(result.credits?creditsLabel(result.credits.charged)+" debitado"+(result.credits.charged===1?"":"s"):"OK")+"). Confira o português antes de baixar.","ok");
  }catch(err){
    lock(false);msg("Atualização interrompida: "+(codeMessages[err.message]||err.message)+". O criativo anterior foi mantido. Não houve reenvio automático."+(err.credits?.refunded?" Seus créditos foram estornados automaticamente.":isClient()?"":" Confira a cobrança no provedor."),"error");
  }
};
// ---- export: exact Full HD resolution, PNG, no watermark (plain resize; no text or shapes are drawn) ----
async function exportPng(){
  const p=poster;if(!p?.owner||p.owner!==libraryOwner(await verifiedAccess()))throw Error("Sessão alterada.");
  const {blob,w,h}=await posterPng(p);
  if(p!==poster||p.owner!==libraryOwner(await verifiedAccess()))throw Error("Sessão alterada.");
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="nexora-"+p.fmt.replace(":","x")+"-"+w+"x"+h+".png";
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
$("dlOne").onclick=()=>{if(poster)exportPng().catch(e=>msg(e.message,"error"));};
setTexts(localCopy(product()));
showPoster();
window.addEventListener("storage",e=>{if(workspaceOwner&&/^sb-.+-auth-token$/.test(e.key||""))verifiedAccess().catch(()=>{});});
restoreSession();
if(embed)parent.postMessage({type:"nx-ci-ready"},location.origin);
