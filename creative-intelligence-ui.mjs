import {FORMATS,specification} from "./creative-intelligence.mjs";
import {createNexoraAuth} from "./creative-intelligence-auth.mjs";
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
  ACESSO_RESTRITO:"Piloto disponível apenas para a conta administrativa.",
};
let accountReady=false;
async function checkAccount(){
  accountReady=false;invalidate();
  try{
    const data=await request({action:"creative-status"});
    $("sessionReady").textContent="Conta verificada: "+data.email;
    if(!data.ready){const reason=codeMessages[data.code]||"O módulo ainda não está pronto. Nenhuma geração enviada.";$("sessionReady").textContent+=" · "+reason;msg(reason,"error");return;}
    accountReady=true;msg("Motor habilitado. Envie a foto e consulte o orçamento.","ok");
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
  $("generate").disabled=!spec||busy||loginBusy||!accountReady;
}
function lock(on){
  busy=on;
  for(const el of form.querySelectorAll("input,textarea,select,button"))el.disabled=on;
  if(!on)invalidate();
}
const readFile=file=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(file);});
const loadImage=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});
async function sourceData(file){
  if(!file||file.size>8*1024*1024||!["image/png","image/jpeg","image/webp"].includes(file.type))throw Error("Envie uma foto PNG, JPEG ou WebP de até 8 MB.");
  const data=await readFile(file),image=await loadImage(data);
  if(image.naturalWidth<256||image.naturalHeight<256)throw Error("A foto precisa ter pelo menos 256 × 256 pixels.");
  return data;
}
async function request(body,paid=false){
  let access="";
  if(!needsReauth){
    try{access=await auth.getAccessToken();}catch(error){showLogin(error.message,true);throw error;}
  }
  if(!access){showLogin("Entre com sua conta NEXORA antes de continuar.",true);throw Error("Entre na sua conta NEXORA antes de continuar.");}
  const res=await fetch("/api/creative-intelligence",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+access,...(paid?{"x-nx-intent":"user"}:{})},body:JSON.stringify(body)});
  const data=await res.json().catch(()=>({}));
  if(res.status===401)showLogin("Sua sessão expirou. Entre novamente.",true);
  if(!res.ok||!data.ok){const e=Error(data.code||"Falha HTTP "+res.status);e.estimate=data.charged;throw e;}
  return data;
}
$("product").addEventListener("change",async()=>{
  const version=++sourceVersion;invalidate();$("source").hidden=true;
  try{const data=await sourceData($("product").files[0]);if(version===sourceVersion){$("source").src=data;$("source").hidden=false;msg("");}}
  catch(e){if(version===sourceVersion)msg(e.message,"error");}
});
form.addEventListener("input",invalidate);form.addEventListener("change",invalidate);
$("cancel").onclick=()=>{invalidate();msg("Nenhuma geração enviada.");};
form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy||loginBusy||!accountReady)return;
  const spec=specification(formats(),$("quality").value);if(!spec)return;
  lock(true);msg("Consultando a configuração e o limite da conta…");
  try{
    const reference=await sourceData($("product").files[0]);
    const runId=crypto.randomUUID();
    const quote=await request({action:"creative-quote",formats:spec.formats,quality:spec.quality,runId});
    if(quote.quote.totalUsd!==spec.totalUsd||quote.quote.model!==spec.model)throw Error("Tabela alterada; não foi gerada nenhuma imagem.");
    const snapshot={...spec,runId,reference,brief:$("brief").value.trim(),contact:$("contact").value.trim()};
    lock(false);current=snapshot;
    $("consentText").textContent="Autorize até "+usd(spec.totalUsd)+" estimados para "+spec.formats.length+" peça(s). O provedor ainda não foi testado com esta foto. Uma falha pode deixar a cobrança pendente; não haverá repetição automática.";
    $("consent").hidden=false;msg("Orçamento consultado. Nenhuma geração enviada.","ok");
  }catch(e){lock(false);msg(codeMessages[e.message]||e.message,"error");}
});
async function show(result,format){
  const im=await loadImage(result.imageDataUrl),[w,h]=FORMATS[format];
  const iw=im.naturalWidth,ih=im.naturalHeight;
  const ratioOk=Math.abs((iw/ih)/(w/h)-1)<=.01;
  let blob, label;
  if(ratioOk){
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d");ctx.imageSmoothingQuality="high";ctx.drawImage(im,0,0,w,h);
    blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw Error("Falha na exportação PNG.");
    label=format+" · "+w+" × "+h+(iw<w||ih<h?" · ampliado na exportação":"");
  }else{
    blob=await (await fetch(result.imageDataUrl)).blob();
    label=format+" · proporção divergente: "+iw+" × "+ih+" · original para revisão";
  }
  const url=URL.createObjectURL(blob);objectUrls.push(url);
  const fig=document.createElement("figure"),image=document.createElement("img"),caption=document.createElement("figcaption"),anchor=document.createElement("a");
  image.src=url;image.alt="Criativo gerado "+format;caption.textContent=label+" · "+usd(result.charged)+" estimados";
  anchor.href=url;anchor.download="nexora-"+format.replace(":","x")+(ratioOk?".png":"-original."+blob.type.split("/")[1]);anchor.textContent=ratioOk?"Baixar PNG":"Baixar original para revisar";
  fig.append(image,caption);
  if(ratioOk){
    anchor.hidden=true;
    const approve=document.createElement("button");
    approve.type="button";approve.className="secondary";approve.textContent="Conferi produto e texto";
    approve.onclick=()=>{anchor.hidden=false;approve.hidden=true;};
    fig.append(approve);
  }
  fig.append(anchor);$("results").append(fig);$("empty").hidden=true;
}
$("approve").onclick=async(event)=>{
  if(!event.isTrusted||busy||!current||!accountReady)return;
  const plan=current;current=null;lock(true);$("consent").hidden=true;
  // Preserve previous previews until another authorized batch is started.
  for(const url of objectUrls)URL.revokeObjectURL(url);objectUrls=[];$("results").replaceChildren();$("empty").hidden=false;
  let finished=0;let estimated=0;
  for(let i=0;i<plan.formats.length;i++){
    const fmt=plan.formats[i];msg("Gerando "+fmt+" ("+(i+1)+"/"+plan.formats.length+")…");
    try{
      const result=await request({action:"creative-generate",formats:plan.formats,quality:plan.quality,fmt,runId:plan.runId,stepKey:plan.runId+"_"+i,authorizedUsd:plan.totalUsd,refDataUrl:plan.reference,brief:plan.brief,contact:plan.contact},true);
      estimated+=result.charged;await show(result,fmt);finished++;
    }catch(e){
      // If a browser/network failure lost the response do not retry or send later formats.
      lock(false);msg(finished+" peça(s) pronta(s). Lote interrompido: "+e.message+". Não houve reenvio automático. Confira a cobrança no provedor antes de nova tentativa.","error");return;
    }
  }
  lock(false);msg(finished+" peça(s) entregue(s). Estimativa de geração: "+usd(estimated)+". Revise produto, português e contato antes de publicar.","ok");
};
invalidate();
restoreSession();
