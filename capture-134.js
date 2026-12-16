// Observa só os resultados de extração da aplicação. Nunca envia imagens ou tokens ao copywriter.
(function(){
"use strict";
const C=window.NXProduct134,T=C.tracker(),$=id=>document.getElementById(id);
let record,waiting,link,linked,last,printEpoch=0;
const update=()=>window.dispatchEvent(new Event("nx-product-state"));
function reset(){
 record=null;T.reset();linked=false;waiting=null;link=null;last=null;printEpoch++;
 if($("inlineVoiceScript")?.dataset.autoGen)delete $("inlineVoiceScript").dataset.autoGen;
 for(const id of ["nxVerified","nxOffer","nxPolicy","nxIdentity","nxBaseReview","nxReviews"])if($(id))$(id).checked=false;
 for(const id of ["nxFeature","nxBenefit","nxProofText","nxScene","nxSource","nxApproved","nxHook","nxOfferUntil","nxVoiceFile","nxAlignment"])if($(id))$(id).value="";
 update();
}
function start(kind){const t=T.start(kind);update();return t}
function finish(t,data){if(!t)return;T.finish(t,data);update()}
function queuePrint(){
 if(!waiting)waiting=start("prints");
 printEpoch++;
}
function gallery(p){
 const old=link;
 if(!old&&!linked)reset();linked=false;
 if(old){finish(old,p);link=null}
 if(!record&&p.finalUrl)record=p;
 const ticket=start("extension");
 finish(ticket,p);
 last=start("triage");return last;
}
window.NXCapture134={record:()=>record,reset,queuePrint,gallery,start,finish,snapshot:T.snapshot,
 current:t=>t===last, manual:()=>{const t=start("manual");finish(t,{title:$("inlineProductName").value})}};
document.addEventListener("click",e=>{
 const b=e.target.closest?.("button,.nx-vault-card");
 if(b?.id==="btnNxLinkImport"&&$("nxLinkInput")?.value.trim()&&!b.disabled){reset();link=start("link")}
 if(b?.id==="btnNxShotsClear"||b?.id==="btnVaultNewProduct"||b?.matches(".nx-vault-card"))reset();
},true);
document.addEventListener("change",e=>{
 if(e.target.id==="nxShotsInput"&&e.target.files?.length)queuePrint();
 if(e.target.id==="productImg"&&e.isTrusted)reset();
},true);
document.addEventListener("input",e=>{
 if(e.target.id==="inlineProductName"&&e.isTrusted){reset();window.NXCapture134.manual()}
},true);
// Instala antes dos listeners legados que usam stopImmediatePropagation.
window.addEventListener("click",e=>{
 if(!e.target.closest?.("#btnAutoInlineScript,#btnGenScriptSuper14,#btnGenScriptSuper"))return;
 e.preventDefault();e.stopImmediatePropagation();window.NXReview134?.request();
},true);
window.addEventListener("change",e=>{
 if(["selAdPlatform","selAdPlatformInline"].includes(e.target.id))queueMicrotask(()=>window.NXReview134?.platform());
},true);
document.addEventListener("keydown",e=>{
 if(e.target.id==="nxLinkInput"&&e.key==="Enter"&&!$("btnNxLinkImport")?.disabled){reset();link=start("link")}
},true);
const original=window.fetch.bind(window);
window.fetch=async function(input,init){
 if(typeof init?.body!=="string"||!String(input).endsWith("/api/generate"))return original(input,init);
 let b;try{b=JSON.parse(init.body)}catch{return original(input,init)}
 const kind=({fetch_product_link:"link",extract_prints:"prints",analyze_product_screenshots:"photo",describe_product:"photo"})[b.action||b.task];
 if(!kind)return original(input,init);
 if(kind==="link"&&!link){reset();link=start("link")}
 const epoch=printEpoch;
 const token=kind==="link"&&link?link:kind==="prints"&&waiting?waiting:start(kind);
 if(kind==="prints")waiting=null;
 try{
  const response=await original(input,init);
  const data=await response.clone().json().catch(()=>null);
  if(kind==="link"&&token===link){if(response.ok&&!data?.blocked)record=data;linked=true;link=null;}
  if(kind==="prints"&&epoch!==printEpoch){finish(token,{});return response}
  finish(token,response.ok?data:null);
  return response;
 }catch(e){finish(token,null);throw e}
};
window.addEventListener("DOMContentLoaded",()=>{
 const button=$("btnNxLinkImport");
 const prints=window.NexoraPrints;
 if(prints)for(const method of ["remove","clear"]){
  const previous=prints[method];
  prints[method]=function(...args){
   const hadPrints=prints.items.length>0;
   const value=previous.apply(this,args);
   if(hadPrints&&!link)reset();
   return value;
  };
 }
 if(button)new MutationObserver(()=>{
   if(!button.disabled&&link){
     const url=$("nxLinkInput").value.trim().replace(/^https?:\/\//i,"").replace(/[?#].*$/,"").slice(0,160);
     let cached;try{cached=JSON.parse(localStorage.getItem("nx_link_v2_"+url))}catch{}
     finish(link,cached&&Date.now()-cached.at<7*864e5?cached.d:null);link=null;
   }
 }).observe(button,{attributes:true,attributeFilter:["disabled"]});
});
})();
