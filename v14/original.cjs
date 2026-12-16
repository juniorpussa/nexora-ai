"use strict";
// Adaptador de homologação. Somente código local protegido entra na compilação.
// O recorte termina antes de qualquer modelo visual, Hero, SEO ou narração.
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto"),{compileFunction}=require("node:vm");
const {need}=require("../gates-134.cjs");
function frozen(name){
 const src=fs.readFileSync(path.join(__dirname,"..",name),"utf8");
 const digest=createHash("sha256").update(src).digest("hex");
 need(fs.readFileSync(path.join(__dirname,"frozen.sha256"),"utf8").split("\n").includes(digest+"  "+name),"IMPORTADOR_DIVERGENTE");
 return src;
}
function region(src,a,b){
 const start=src.indexOf(a),end=src.indexOf(b,start);
 need(start>=0&&end>start,"CONTRATO_IMPORTADOR");
 return src.slice(start,end);
}
const code=region(frozen("functions/api/generate.js"),"const LINK_UA =","  const { title, description, props, images } = data;")
 .replace('productId = extractTikTokProductId(page.finalUrl, html);','productId = extractTikTokProductId(page.finalUrl);')
 .replace('data = loginSeed ? null : extractFromHtml(html, page.finalUrl);',`
    if(!loginSeed && !/^[\\/]login/i.test(new URL(page.finalUrl).pathname) && !looksBlockedPage(page.status,html)){
      data=structured(html,page.finalUrl,{extractFromHtml,collectJsonLdProducts,metaContents,decodeHtmlEntities,isTikTokHost,extractTikTokProductId,canonicalProductUrl,BAD_IMAGE_RX},diag);
      finalUrl=data.finalUrl;
      productId=data.productId||productId;
      const expected=extractTikTokProductId(startUrl);
      if(expected&&expected!==productId)throw Error("SKU_DIVERGENTE");
    }else diag.push({stage:"page",status:page.status,access:loginSeed?"login":"blocked"});
 `)
 .replace('if (html.length < 500 || !enoughProductData(data) || (looksBlockedPage(page.status, html) && !enoughProductData(data))) data = null;', 'if (!enoughProductData(data)) data = null;')
 .replace('} catch (_) {\n    data = null;', '} catch (err) {\n    if(err.message==="SKU_DIVERGENTE")throw err;diag.push({stage:"page",error:"LEITURA_INTERROMPIDA"});data = null;')
 .replace('const cached = await linkCacheGet(env, productId);','const cached = env.cacheChecked || new URL(finalUrl).searchParams.has("sku_id") ? null : await linkCacheGet(env, productId);')
 .replace('if (data && !cacheHit','if (env.allowCacheWrite && data && !data.selectedSku && !cacheHit')
 .replace('prose.join(" ").slice(0, 700)','prose.join(" ")')
 .replace('title.slice(0, 200)','title').replace('(description || "").slice(0, 900)','(description || "")')
 .replace('specs.slice(0, 16).join','specs.join')
 .replace('return row.data;', 'return {...row.data,collected:row.updated_at};')
 .replace('if (!data && safeFinal) {','if (!data && safeFinal && env.allowReader) {');
const proxy=region(frozen("functions/api/generate.js"),"const PROXY_IMAGE_HOSTS_RX","async function analyzeProductScreenshots");
const bind=compileFunction(code+`
 return {...data,productId,finalUrl,source,diagnostics:diag};
}
${proxy}
return {proxyImage,PROXY_IMAGE_HOSTS_RX,fetchProductLink,unwrapTikTokLogin,extractTikTokProductId,linkCacheGet,canonicalProductUrl};
`,["fetch","structured"]);
function original(transport=fetch,env={}){
 // Serviços fixos. Redirecionamentos públicos sem credenciais.
 const allowed=new Set(["www.tiktok.com","vt.tiktok.com","vm.tiktok.com","tiktok.com","shop.tiktok.com","m.tiktok.com","www.shop.tiktok.com"]);
 const api=bind((url,init)=>{
  const u=new URL(url);
  need(u.protocol==="https:"&&!u.port&&!u.username&&!u.password,"ORIGEM_INVÁLIDA");
  const cache=env.SUPABASE_URL&&u.origin===env.SUPABASE_URL&&u.pathname==="/rest/v1/tiktok_link_cache";
  const media=init?.headers?.Accept?.startsWith("image/")&&api.PROXY_IMAGE_HOSTS_RX.test(u.hostname);
  if(!cache&&!media&&!allowed.has(u.hostname))need(["api.apify.com","api.scraperapi.com","r.jina.ai"].includes(u.hostname)&&init?.redirect!=="manual","ORIGEM_INVÁLIDA");
  if(allowed.has(u.hostname))need(init?.redirect==="manual"&&!new Headers(init.headers).has("authorization"),"REDIRECIONAMENTO_INVÁLIDO");
  return transport(url,{...init,credentials:"omit",redirect:init?.redirect||"error"});
 },require("./structured.cjs").parse);
 return api;
}
module.exports={original,frozen,region};
