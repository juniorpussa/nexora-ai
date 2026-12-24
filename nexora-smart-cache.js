/* NEXORA Smart Cache — reaproveitamento conservador de mockups premium já aprovados.
 * Browser storage é conveniência, não fronteira de autorização. Não usa rede nem tokens. */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.NX_SMART_CACHE=factory();
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const KEY="nxMockCacheV2", TTL=24*3600*1000, MAX=8, MAX_FRAME=1100000, MAX_SOURCE=20*1024*1024;
  const TAG="nbp-v8-mockup-fidelity-v1-frame720x1280";
  const validFrame=f=>typeof f==="string"&&f.length<=MAX_FRAME&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f);
  async function sha(s,subtle){
    if(typeof s!=="string"||!s.length||s.length>MAX_SOURCE||!subtle)return null;
    try{return Array.from(new Uint8Array(await subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("");}catch(e){return null;}
  }
  async function keyOf(context,source,subtle){
    if(!context||typeof context.owner!=="string"||!/^[0-9a-f-]{36}$/i.test(context.owner)||typeof context.theme!=="string"||typeof context.kind!=="string"||
      !Number.isInteger(context.dir)||context.dir<0||context.dir>3||!Number.isSafeInteger(context.salt)||!/^data:image\/(jpeg|png|webp);base64,/.test(source))return null;
    const sourceHash=await sha(source,subtle);if(!sourceHash)return null;
    return sha(JSON.stringify([TAG,context.owner,context.theme,context.kind,context.demo||"",context.dir,context.salt,sourceHash]),subtle);
  }
  function create(storage,ownerNow,subtle,now=Date.now){
    const ownerMatches=owner=>!!owner&&typeof ownerNow==="function"&&ownerNow()===owner;
    function clean(a){
      const out={};if(!a||typeof a!=="object"||Array.isArray(a))return out;
      Object.keys(a).forEach(k=>{const e=a[k];if(/^[a-f0-9]{64}$/.test(k)&&e&&e.tag===TAG&&e.approved===true&&Number.isFinite(e.t)&&e.t<=now()&&now()-e.t<TTL&&validFrame(e.frame))out[k]=e;});
      return out;
    }
    function all(){try{return clean(JSON.parse(storage.getItem(KEY)||"{}"));}catch(e){return {};}}
    async function get(context,source){
      if(!ownerMatches(context&&context.owner))return null;
      const k=await keyOf(context,source,subtle);
      if(!k||!ownerMatches(context.owner))return null;
      const e=all()[k];
      if(!e||e.owner!==context.owner)return null;
      // Detecta degradação/corrupção do armazenamento; não revalida qualidade sem um novo teste.
      return await sha(e.frame,subtle)===e.frameHash&&ownerMatches(context.owner)?e.frame:null;
    }
    async function put(context,source,frame,evidence){
      if(!ownerMatches(context&&context.owner)||!evidence||evidence.ok!==true||evidence.inconclusive!==false||!validFrame(frame))return false;
      const k=await keyOf(context,source,subtle), frameHash=await sha(frame,subtle);
      if(!k||!frameHash||!ownerMatches(context.owner))return false;
      const a=all();a[k]={tag:TAG,owner:context.owner,t:now(),frame,frameHash,approved:true};
      const ks=Object.keys(a).sort((x,y)=>a[y].t-a[x].t);
      ks.slice(MAX).forEach(x=>delete a[x]);
      // Cota cheia: remove somente entradas deste cache, nunca a biblioteca ou cache legado de vídeos.
      try{storage.setItem(KEY,JSON.stringify(a));return true;}catch(e){return false;}
    }
    return {get,put};
  }
  return {KEY,TTL,create,keyOf};
});
