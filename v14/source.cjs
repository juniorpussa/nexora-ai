"use strict";
const {need}=require("../gates-134.cjs"),{createHash}=require("node:crypto");
const hash=value=>createHash("sha256").update(JSON.stringify(value,(_,v)=>
 v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)).digest("hex");
function address(raw){
 let u;try{u=new URL(raw)}catch{throw Error("LINK_ORIGINAL_TIKTOK_SHOP")}
 need(u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&/^(?:(?:www|shop|m|vt|vm|www\.shop)\.)?tiktok\.com$/.test(u.hostname),"LINK_ORIGINAL_TIKTOK_SHOP");
 u.hash="";return u;
}
function valid(page,title){
 need(page?.url&&page.text&&page.digest===hash(page.text),"PÁGINA_NÃO_VERIFICADA");
 const u=address(page.url),age=Date.now()-Date.parse(page.collected);
 need(age>=0&&age<=3600000,"PÁGINA_DESATUALIZADA");
 need(/\/(?:product|products|pdp|view\/product)\/(?:[^/]+\/)?\d{5,}/i.test(u.pathname)&&page.text.length>=100&&
 !/captcha|verify to continue|acesso negado/i.test(page.text)&&page.text.toLowerCase().includes(title.toLowerCase()),"CONFIRME_PRODUTO_E_PÁGINA");
}
async function collect(s){
 let url=address(s.url),page;
 if(s.page?.origin===url.href){try{valid(s.page,s.title);return s.page}catch{}}
 for(let i=0;i<6;i++){
  const r=await fetch(url,{redirect:"manual",credentials:"omit",signal:AbortSignal.timeout(15000)}).catch(()=>null);
  need(r,"PÁGINA_TIKTOK_INACESSÍVEL");
  if([301,302,303,307,308].includes(r.status)){
   await r.body?.cancel();url=address(new URL(r.headers.get("location"),url));continue;
  }
  need(r.ok&&r.body,"PÁGINA_TIKTOK_INACESSÍVEL");
  const chunks=[];let size=0;
  for await(const chunk of r.body){need((size+=chunk.length)<=6000000,"PÁGINA_EXCESSIVA");chunks.push(chunk)}
  const html=Buffer.concat(chunks).toString();
  const structured=[...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).join(" ");
  const text=(structured+" "+html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<[^>]*>/g," ")).replace(/&nbsp;|\s+/g," ").trim().slice(0,24000);
  page={origin:address(s.url).href,url:url.href,collected:new Date().toISOString(),text,digest:hash(text)};
  valid(page,s.title);return page;
 }
 throw Error("REDIRECIONAMENTO_TIKTOK");
}
module.exports={valid,collect,hash};
