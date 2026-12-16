// Compartilhado por Pages e pela interface. Cada extração pertence a uma revisão.
(function(root){
"use strict";
const phases=["Aguardando importação","Extraindo informações","Consolidando informações","Analisando produto","Produto analisado","Persuasão autorizada"];
const clean=v=>typeof v==="string"?v.trim().replace(/\s+/g," "):typeof v==="number"?String(v):"";
const unique=a=>[...new Set(a.filter(Boolean))];
const keys={
 manufacturer:["manufacturer","fabricante"],ingredients:["ingredients","ingredientes"],yield:["yield","servings","porcoes"],uses:["uses","uso"],instructions:["instructions","instrucoes"],
 title:["title","productName","pageTitle","t"],brand:["brand","marca"],category:["category","categoria"],niche:["niche","nicho"],
 description:["description","commercialDescription","visualDescription","d"],specs:["specsSummary","specs","s"],
 features:["features","characteristics","attributes","caracteristicas"],materials:["material","materials","composition","composicao"],
 dimensions:["dimensions","dimensoes"],weight:["weight","peso"],quantity:["quantity","quantidade"],
 benefits:["benefits","beneficios"],differences:["differentials","diferenciais"],audience:["audience","targetAudience","publico"],
 pain:["problems","problem","problema"],price:["price","currentPrice"],previousPrice:["oldPrice","previousPrice"],
 discount:["discount"],coupon:["coupon","cupom"],shipping:["shipping","frete"],conditions:["conditions","terms"],
 reviews:["reviews","rating","avaliacoes"],restrictions:["restrictions","contraindications","restricoes"],
 images:["images","i","imageUrl","imageCount"],prints:["imagesRead","printCount"],scene:["scene","scenes"],platform:["platform"],destination:["destination"]
};
const values=x=>Array.isArray(x)?x.flatMap(values):x&&typeof x==="object"?Object.entries(x).flatMap(([k,v])=>values(v).map(s=>k+" "+s)):[clean(x)].filter(Boolean);
function source(kind,data={}){
 const out={};
 for(const [k,names] of Object.entries(keys)){
  const items=unique(names.flatMap(n=>values(data[n])));
  if(items.length)out[k]=k==="images"?items.map((v,i)=>/^\d+$/.test(v)?v:"ref-"+(i+1)):items;
 }
 return {kind,fields:out};
}
function fail(code){throw Error(code)}
function tracker(){
 let epoch=0,rev=0,pending=new Map(),sources=[],failed=false,id;
 function reset(productId=crypto.randomUUID()){epoch++;rev=0;pending.clear();sources=[];failed=false;id=productId}
 function start(kind){const t={kind,epoch};pending.set(t,true);rev++;return t}
 function finish(t,data){
  if(!pending.delete(t)||t.epoch!==epoch)return false;
  rev++;
  if(!data||data.error||data.blocked||data.ok===false){failed=true;return false}
  const s=source(t.kind,data);
  sources=sources.filter(x=>x.kind!==t.kind);sources.push(s);return true;
 }
 function snapshot(){return {id,revision:rev,state:failed?"Falha de importação":pending.size?phases[1]:sources.length?phases[2]:phases[0],pending:pending.size,sources:structuredClone(sources)}}
 reset();return {reset,start,finish,snapshot};
}
const actions={tiktok:{sacolinha:"Clica agora na sacolinha!",carrinho:"Abre o carrinho agora!"},instagram:{direct:"Chame no Direct agora!",bio:"Acesse o link da bio!"},facebook:{loja:"Abra a loja agora!"},whatsapp:{chat:"Peça agora pelo WhatsApp!"},youtube:{descricao:"Abra o link da descrição!"},site:{compra:"Compre pelo site agora!"}};
function analyze(b){
 if(!b||typeof b.id!=="string"||!Array.isArray(b.sources)||b.sources.length>12||b.pending!==0||b.state!==phases[2]||!b.id||!Number.isSafeInteger(b.revision)||b.revision<1||!b.sources?.length)fail("EXTRACTION_INCOMPLETE");
 const r=b.review||{};
 if(!Number.isFinite(b.duration)||!/^[a-f0-9]{64}$/.test(b.base)||![10,15,20,30].includes(b.seconds)||!(Math.abs(b.duration-b.seconds)<0.15)||r.base!==b.base||r.id!==b.id||r.revision!==b.revision)fail("BASE_OR_REVISION");
 const fields={};
 for(const key of Object.keys(keys)){
  const entries=[];
  for(const s of b.sources){
   if(!["link","extension","prints","triage","photo","manual","page","niche"].includes(s.kind))fail("INVALID_SOURCE");
   for(const value of s.fields[key]||[]){
    if(!clean(value)||typeof value!=="string"||value.length>12000||/data:image|bearer |https?:\/\/[^ ]*\?/i.test(value))fail("INVALID_CONTEXT_VALUE");
    entries.push({value,origin:s.kind,trust:s.kind==="manual"?"declarado":"extraído, a conferir"});
   }
  }
  fields[key]={available:!!entries.length,entries};
 }
 const all=k=>unique(fields[k].entries.map(e=>e.value));
 const conflicts=["brand","weight","quantity","price","discount","previousPrice","dimensions"].filter(k=>all(k).length>1);
 if(conflicts.length)fail("SOURCE_CONFLICT "+conflicts.join(","));
 const title=clean(r.title), scene=clean(r.scene);
 if(r.confirmed!==true||!clean(r.source)||!all("title").includes(title)||title.length<3||scene.length<5||!all("scene").includes(scene))fail("REVIEW_REQUIRED");
 if(all("title").some(x=>x!==title)&&r.identityReviewed!==true)fail("SKU_CONFLICT");
 const cta=actions[r.platform]?.[r.destination];
 if(typeof cta!=="string"||r.destinationVerified!==true)fail("DESTINATION_REQUIRED");
 if(all("restrictions").length&&r.policyReviewed!==true)fail("POLICY_REVIEW");
 const facts=[];
 for(const k of ["manufacturer","ingredients","yield","uses","instructions","benefits","differences","features","materials","dimensions","weight","quantity","specs","pain","reviews","price","discount","previousPrice","shipping","coupon","conditions"]){
  for(const e of fields[k].entries){
   const commercial=["price","discount","previousPrice","shipping","coupon","conditions"].includes(k);
   if(commercial&&(!r.offerVerified||!r.offerUntil||!(Date.parse(r.offerUntil)>Date.now())))continue;
   if(k==="reviews"&&!r.reviewsVerified)continue;
   if(e.value===title||e.value.length<2||/^(nenhum|não informado|n\/a|produto|indisponível)$/i.test(e.value))continue;
   if(!Array.isArray(r.accepted)||!r.accepted.includes(e.value))continue;
   e.trust="confirmado pelo revisor";facts.push({id:"F"+(facts.length+1),key:k,...e});
  }
 }
 if(!facts.some(f=>!["pain","reviews","conditions","previousPrice"].includes(f.key)))fail("INSUFFICIENT_FACTS");
 const has=k=>facts.some(f=>f.key===k);
 const strategies=["P05"];
 if(has("price")||has("discount"))strategies.push("P01");
 if(has("pain"))strategies.push("P02","P03");
 if(has("reviews"))strategies.push("P07");
 for(const [id,proof] of Object.entries({P04:"beforeAfter",P06:"review",P08:"comparison",P09:"gift",P10:"test"}))
  if(clean(r.proof?.[proof])&&scene.includes(r.proof[proof]))strategies.push(id);
 return {version:"13.4",id:b.id,revision:b.revision,base:b.base,seconds:b.seconds,duration:b.duration,title,scene,
   source:clean(r.source),fields,facts,strategies,platform:r.platform,destination:r.destination,cta,offerUntil:strategies.includes("P01")?r.offerUntil:null,
   words:[Math.round(2*b.seconds),Math.round(2.8*b.seconds)],phase:phases[4]};
}
function canonical(v){
 if(Array.isArray(v))return v.map(canonical);
 if(v&&typeof v==="object")return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));
 return v;
}
async function hash(v){
 const bytes=v instanceof Blob?await v.arrayBuffer():new TextEncoder().encode(JSON.stringify(canonical(v)));
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
}
const api={phases,source,tracker,analyze,actions,hash};
if(typeof module!=="undefined")module.exports=api;else root.NXProduct134=api;
})(globalThis);
