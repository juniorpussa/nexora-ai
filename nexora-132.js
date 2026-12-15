(function(root){
"use strict";
const version="13.2", key="nx:13.2:", $=id=>document.getElementById(id);
const log=(step,status)=>console.info("[NEXORA]",{version,step,status});
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",
  value instanceof Blob?await value.arrayBuffer():new TextEncoder().encode(JSON.stringify(value)))),v=>v.toString(16).padStart(2,"0")).join("");
function payload(ctx,fields) {
  const {title,platform,source,feature,benefit,scene,confirmed,destination}=fields;
  const same=ctx.product===title||ctx.t===title;
  const page=same?ctx:{};
  const evidence=confirmed&&fields.strategy&&fields.hook;
  const attributes=Array.isArray(page.attributes)?page.attributes:Object.entries(page.attributes||{}).map(([k,v])=>k+" "+v);
  return {title,durationSec:fields.duration,engine:"v13.2",profile:"aida",brief:{platform,destination},
    description:[page.d,fields.description].filter(Boolean).join(" ").slice(0,1200),specs:page.s||fields.specs||"",
    page:{title:page.t,attributes,imageCount:page.imageCount,restrictions:page.restrictions},
    listing:{price:page.price,discount:page.discount},facts:{diferenciais:[feature],beneficios:[benefit]},
    review:{title,source,scene,confirmed,
      proof:evidence?[fields.strategy]:[], hooks:evidence?[fields.pattern+"|"+fields.hook]:[],
      priceFresh:confirmed&&fields.offer===true,promotionActive:confirmed&&fields.offer===true,confirmedFacts:[feature],permitted:[benefit],destinationVerified:confirmed}};
}
if(typeof module!=="undefined") {module.exports={payload,digest};return;}
const state=()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.includes("auth-token")))||"null");
const value=id=>$(id)?.value?.trim()||"";
function read(){
  const platform=value("selAdPlatformInline"), ctx=root.NX_PAGE_CTX||{};
  const duration=Number(value("minDuration")||10);
  return payload(ctx,{title:value("inlineProductName"),duration,platform,destination:value("nxDest"),
    source:value("nxSource"),feature:value("nxFeature"),benefit:value("nxBenefit"),scene:value("nxScene"),
    strategy:$("nxStrategy").selectedOptions[0].dataset.proof,pattern:value("nxStrategy"),hook:value("nxHook"),
    offer:$("nxOffer").checked,confirmed:$("nxVerified").checked,description:value("productDetailHint"),specs:root.NX_PRODUCT_SPECS?.specsSummary});
}
const cacheKey=async b=>{
  const session=state();
  if(!session?.user?.id||!session.access_token||session.expires_at*1000<Date.now()) throw Error("Faça login novamente.");
  return key+await digest([session.user.id,b]);
};
const result=$("nxResult");
$("nxOffer").onchange=()=>{$("nxVerified").checked=false};
$("nxReview").addEventListener("toggle",()=>{
  const page=root.NX_PAGE_CTX||{};
  $("nxContext").textContent=[page.t,page.d,page.s,page.price,page.discount].filter(Boolean).join(" • ")||"Sem ficha capturada. Use os dados verificados da página.";
});
async function requestBody(){
  const file=$("nxApproved").files[0];
  if(!file||!file.size)throw Error("Selecione a base aprovada. Ela ficará neste dispositivo.");
  const body=read();
  body.approvedHash=await digest(file);
  return body;
}
function record(id,step,data) {
  localStorage.setItem(id+":"+step,JSON.stringify({...data,version,at:new Date().toISOString()}));
  log(step,"saved");
}
let busy=false;
async function plan(){
  if(busy)return;
  busy=true;
  try {
    const b=await requestBody(), id=await cacheKey(b);
    result.textContent="Avaliando roteiro…";
    const cached=localStorage.getItem(id);
    const data=cached?JSON.parse(cached):await (await fetch("/api/hidden-narration",{method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+state().access_token},body:JSON.stringify(b)})).json();
    if(!data.ok||data.version!==version)throw Error(data.status||data.error||"Perfil indisponível");
    if(id!==await cacheKey(await requestBody()))throw Error("Dados alterados. Reavalie.");
    if(b.review.confirmed && b.review.source)root.NX_REVIEWED_COPY={title:b.title,confirmed:true,facts:b.facts};
    if(!cached)localStorage.setItem(id,JSON.stringify(data));
    log("plan",cached?"cache":data.status);
    result.textContent=data.candidates.length?"Revisão editorial":"Faltam dados confirmados ou uma cena compatível.";
    for(const c of data.candidates) {
      const row=document.createElement("p"), button=document.createElement("button");
      row.textContent=c.text+" • "+c.scores.join(" / ")+" "+c.errors.join(", ");
      button.type="button"; button.textContent=c.eligible?"Aprovar texto":"Bloqueado";button.disabled=!c.eligible;
      button.onclick=()=>run(async()=>{
        if(id!==await cacheKey(await requestBody())||!c.eligible)throw Error("Reavalie o produto");
        record(id,"script",{text:c.text,cta:c.cta});
        const link=document.createElement("a");
        const manifest={scriptApproved:true,approvedHash:b.approvedHash,script:c.text,cta:c.cta,platform:b.brief.platform,destination:b.brief.destination,version};
        link.href=URL.createObjectURL(new Blob([JSON.stringify(manifest)],{type:"application/json"}));
        link.download="roteiro-aprovado.json";link.textContent="Salvar roteiro aprovado";
        setTimeout(()=>URL.revokeObjectURL(link.href),300000);
        result.textContent="Texto aprovado localmente. A voz exige autorização separada.";result.append(link);
      });
      row.append(button);result.append(row);
    }
  } finally {busy=false}
}
const run=fn=>fn().catch(e=>{log("blocked",e.message);result.textContent=e.message});
$("nxPlan").onclick=()=>run(plan);
for(const el of document.querySelectorAll("#nxReview input:not([type=checkbox]),#nxReview select,#inlineProductName,#selAdPlatformInline")){
  el.addEventListener("input",()=>{delete root.NX_REVIEWED_COPY;$("nxVerified").checked=false;result.replaceChildren()});
}
})(globalThis);
