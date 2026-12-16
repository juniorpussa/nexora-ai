"use strict";
const {need}=require("../gates-134.cjs"),{createHash}=require("node:crypto");
const hash=value=>createHash("sha256").update(JSON.stringify(value,(_,v)=>
 v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)).digest("hex");
function address(raw){
 let u;try{u=new URL(raw)}catch{throw Error("LINK_ORIGINAL_TIKTOK_SHOP")}
 need(u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&/^(?:(?:www|shop|m|vt|vm|www\.shop)\.)?tiktok\.com$/.test(u.hostname),"LINK_ORIGINAL_TIKTOK_SHOP");
 u.hash="";return u;
}
const fs=require("node:fs"),path=require("node:path"),{original}=require("./original.cjs");
const {variants,properties}=require("./structured.cjs");
const day=86400000;
const clean=x=>typeof x==="string"?x.trim():"";
const norm=x=>clean(x).normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const fresh=(date,days)=>{const age=Date.now()-Date.parse(date);return age>=0&&age<days*day};
const complete=d=>!!(d?.title&&Array.isArray(d.images)&&d.images.length&&[d.description,d.props].some(v=>clean(v).length>=10&&norm(v)!==norm(d.title)));
function normalize(d,url){
 const lib=original(),origin=address(url).href,finalUrl=lib.canonicalProductUrl(address(d.finalUrl||url).href);
 const id=lib.extractTikTokProductId(finalUrl),expected=lib.extractTikTokProductId(origin);
 need(id&&(!expected||id===expected)&&(!d.productId||String(d.productId)===id)&&(!d.origin||address(d.origin).href===origin),"SKU_DIVERGENTE");
 const requested=address(origin).searchParams.get("sku_id"),resolved=address(finalUrl).searchParams.get("sku_id");
 const selectedSku=String(d.selectedSku||resolved||requested||"");
 const skus=variants(d.skus);
 need((!requested||selectedSku===requested)&&(!resolved||selectedSku===resolved)&&(!selectedSku||!skus.length||skus.some(x=>x.id===selectedSku)),"SKU_DIVERGENTE");
 const raw={title:clean(d.title||d.t||d.pageTitle),description:clean(d.description||d.d),props:properties(d.props||d.s),brand:clean(d.brand?.name||d.brand),skus,selectedSku,extraction:clean(d.extraction),
  images:[...new Set((d.images||d.i||[]).filter(v=>typeof v==="string"&&/^https:\/\//i.test(v)))]};
 need(raw.title&&raw.images.every(v=>{const u=new URL(v);return !u.username&&!u.password&&!u.port})&&raw.images.length<=12&&JSON.stringify(raw).length<=180000,"REVISE_DADOS_ORIGINAIS");
 const record={...raw,origin,finalUrl,productId:id,source:d.source,collected:d.collected};
 for(const k of ["productName","specsSummary","visualDescription","macroDetail","restrictions","pageTitle","diagnostics","imageUrl","bestIndex","singleUnitIndexes","multiUnitIndexes","needsIsolation","needsFrontPhoto","frontPhotoWarning","model"])
  if(d[k]!=null)record[k]=d[k];
 record.pageTitle??=raw.title;
 record.productName??=raw.title;
 return record;
}
function evidenceText(r){
 const sku=r.selectedSku&&r.skus?.find(v=>v.id===r.selectedSku);
 return [r.title,r.description,r.props,r.brand,sku?.name,sku?.props].filter(Boolean).join("\n");
}
function documentation(r){
 return r?.documents?.length>0&&r.documents.every(x=>/^[a-f0-9]{64}$/.test(x));
}
function valid(page,title){
 need(page?.url&&page.text&&page.digest===hash(page.text),"PÁGINA_NÃO_VERIFICADA");
 const u=address(page.url);
 if(page.record){
  const r=page.record;
  need(page.recordHash===hash(r)&&r.origin===page.origin&&r.finalUrl===page.url&&page.collected===r.collected&&(complete(r)||documentation(r)),"IMPORTAÇÃO_INCOMPLETA");
  need(fresh(r.collected,r.source==="cache"?30:7),"PÁGINA_DESATUALIZADA");
  need(norm(title)&&[r.title,r.productName].some(n=>norm(n)===norm(title)),"IDENTIDADE_DIVERGENTE");
  need(page.text===evidenceText(r),"FONTE_ALTERADA");
 }else{
  need(fresh(page.collected,1/24),"PÁGINA_DESATUALIZADA");
  need(/\/(?:product|products|pdp|view\/product)\/(?:[^/]+\/)?\d{5,}/i.test(u.pathname)&&page.text.length>=100&&page.text.toLowerCase().includes(title.toLowerCase()),"CONFIRME_PRODUTO_E_PÁGINA");
 }
 need(!/captcha|verify to continue|acesso negado|security check/i.test(page.text),"PÁGINA_BLOQUEADA");
}
function evidence(record,title){
 need(complete(record)||documentation(record),"FALTAM_DESCRIÇÃO_OU_ESPECIFICAÇÕES_E_FOTOS");
 const text=evidenceText(record);
 const page={record,recordHash:hash(record),text,digest:hash(text),origin:record.origin,url:record.finalUrl,collected:record.collected};
 valid(page,title);return page;
}
async function lookup(url,{dir,env=process.env,transport=fetch,previous}={}){
 const origin=address(url).href,cache=dir&&path.join(dir,hash(origin)+".listing.json");
 const lib=original(transport,env);
 const prior=previous||(cache&&fs.existsSync(cache)?JSON.parse(fs.readFileSync(cache,"utf8")):null);
 if(prior&&prior.origin===origin&&fresh(prior.collected,prior.source==="cache"?30:7)&&complete(prior))return normalize(prior,origin);
 if(prior?.origin===origin&&prior.source==="link-compartilhado"&&fresh(prior.collected,1/1440))return normalize(prior,origin);
 const id=lib.extractTikTokProductId(origin)||(prior?.origin===origin?prior.productId:null);
 const config={SUPABASE_URL:env.SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY:env.SUPABASE_SERVICE_ROLE_KEY,
  allowCacheWrite:env.NX14_CACHE_WRITABLE==="1",allowReader:env.NX14_JINA==="1"};
 const variant=address(origin).searchParams.get("sku_id");
 const rawCache=id&&!variant&&await lib.linkCacheGet(config,id);
 config.cacheChecked=!!id;
 let raw=rawCache;
 if(complete(raw)&&fresh(raw.collected,30))raw={...raw,source:"cache",productId:raw.productId||id,finalUrl:raw.finalUrl||prior?.finalUrl||origin};
 else raw=await lib.fetchProductLink({url:origin},null,config);
 need(raw&&!raw.blocked&&raw.title,"ANÚNCIO_INACESSÍVEL");
 const record=normalize({...raw,collected:raw.collected||new Date().toISOString()},origin);
 if(cache)fs.writeFileSync(cache,JSON.stringify(record),{mode:0o600});
 return record;
}
async function collect(s){
 const url=address(s.url).href;
 if(s.page?.origin===url){valid(s.page,s.title);return s.page}
 return evidence(await lookup(url,{previous:s.record}),s.title);
}
module.exports={address,collect,lookup,normalize,complete,evidence,valid,hash,fresh};
