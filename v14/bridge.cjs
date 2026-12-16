"use strict";
// O cliente usa os trechos da versão congelada. Interrompe antes de
// selecionar ângulos, criar Hero, SEO ou narração automática legada.
const {frozen,region}=require("./original.cjs");
function client(){
 const html=frozen("index.html"),ui=frozen("nexora-cinema-ui.js");
 // Captura somente na página de produto. Nunca encaminhar a consulta de login.
 const visible=String.raw`var nxUrl=new URL(location.href);
 if(nxUrl.protocol!=="https:"||!/(^|\.)tiktok\.com$/i.test(nxUrl.hostname)||!/(?:product|pdp)\/(?:[^/]+\/)?\d{8,}/i.test(nxUrl.pathname)||/security check|captcha|log in/i.test(document.title))return null;
 var nxSku=nxUrl.searchParams.get("sku_id");
 nxUrl.search="";nxUrl.hash="";
 if(nxSku&&/^\d+$/.test(nxSku))nxUrl.searchParams.set("sku_id",nxSku);
 var nxDescription=Array.from(document.querySelectorAll('[data-e2e="product-description"],[itemprop="description"],#product-description')).filter(function(e){return e.getClientRects().length}).map(function(e){return e.innerText.trim()}).filter(Boolean).join("\n");
 `;
 const full=s=>s.replace(/([tds]):\s*\1\.slice\(0,\s*(?:200|600|700)\)/g,"$1:$1")
  .replace("function extractProduct() {","function extractProduct() {"+visible)
  .replace("javascript:(function(){","javascript:(function(){"+visible)
  .replace(/table tr,li,dl div/g,"main table tr,main dl div,[data-e2e=product-specifications] li,[itemprop=additionalProperty]")
  .replace(/\.slice\(0,\s*16\)\.join/g,".join").replace(/x\.length\s*<\s*120\s*&&/g,"")
  .replace(/\{\s*t:t,/g,"{finalUrl:nxUrl.href,collected:new Date().toISOString(),t:t,")
  .replace("{ t: t,","{ finalUrl:nxUrl.href,collected:new Date().toISOString(),t:t,")
  .replace(/d:\s*d,/g,"d:nxDescription||d,");
 const guide=full(region(ui,"(function installTikTokGuide()","  // MOTOR CINEMA GSAP"))+"})();";
 const bookmark=full(region(html,'id="nxBmLink"',' onclick="alert').split('href="')[1].split('"')[0].replaceAll("&amp;","&").replaceAll("&quot;",'"'));
 const capture=region(ui,"    function receive()","    // payload {t,d,s,i,x}");
 const start=region(html,"  async function importFromLink()","      // Extensão NEXORA");
 const ext=region(html,"      // Extensão NEXORA","      const linkKey =").replace(/window.NX_HANDLE_CAPTURE\(payload\); linkMsg\(.*?\); return;/,"return await handlePayload(payload,url);");
 const cache=region(html,"      const linkKey =","      try { if (data && data.diagnostics)")
  .replace("if (data) linkMsg",`if(data&&(!data.collected||Date.now()-Date.parse(data.collected)>=7*864e5||!data.description&&!data.props||data.origin!==url))data=null;
      if(!data&&window.NX_EXT_PRESENT){${ext}}
      if (data) linkMsg`);
 return guide+`
 (function(){
 if(!document.querySelector("#readLink"))return;
 const linkInput=document.querySelector("[name=url]"),btnLink=document.querySelector("#readLink");
 let linkBusy=false;
 const linkMsg=msg=>document.querySelector("[role=status]").textContent=msg;
 const capStatus=linkMsg;
 const postAnalyze=payload=>api("/api/generate",JSON.stringify(payload));
 const handlePayload=(p,url)=>window.NX_HANDLE_CAPTURE(p,url||p.finalUrl||linkInput.value);
 ${capture}
 ${start.replace("window.NX_HARD_RESET_PRODUCT();","window.nxClearCapture();")}
 ${cache}
 await handlePayload(data,url);
 }catch(e){report(e)}finally{linkBusy=false;btnLink.disabled=false}
 }
 btnLink.onclick=importFromLink;
 linkInput.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();importFromLink()}};
 document.querySelector("#bookmark").href=${JSON.stringify(bookmark)}.replace("https://nexora-ai-czd.pages.dev",location.origin);
 window.addEventListener("hashchange",receive);receive();
 })();`;
}
module.exports={client};
