"use strict";
// Complemento de extractFromHtml. Não realiza requisições nem avalia scripts da página.
const {need}=require("../gates-134.cjs");
const text=v=>typeof v==="string"?v.trim():"";
const scalar=v=>typeof v==="number"&&Number.isSafeInteger(v)?String(v):text(v);
const productId=p=>scalar(p.productId??p.product_id??p.id);
const skuId=p=>scalar(p.skuId??p.sku_id??p.id??p.sku);
const attribute=(tag,key)=>new RegExp('(?:^|\\s)'+key+'\\s*=\\s*["\']([^"\']*)["\']','i').exec(tag)?.[1];
function canonical(html,base,api){
 const candidates=[base];
 for(const [tag] of html.matchAll(/<link\b[^>]*>/gi))
  if(attribute(tag,"rel")?.toLowerCase()==="canonical")candidates.push(attribute(tag,"href"));
 candidates.push(...api.metaContents(html,"og:url"));
 let selected;
 for(const candidate of candidates){
  let u;try{u=new URL(api.decodeHtmlEntities(candidate||""),base)}catch{continue}
  if(u.protocol!=="https:"||u.port||u.username||u.password||!api.isTikTokHost(u.hostname))continue;
  const id=api.extractTikTokProductId(u.href);
  if(!id)continue;
  const sku=u.searchParams.get("sku_id");
  need(!selected||selected.id===id&&(!sku||!selected.sku||selected.sku===sku),"SKU_DIVERGENTE");
  if(!selected||sku)selected={id,sku,url:api.canonicalProductUrl(u.href)};
 }
 return selected;
}
function properties(v){
 if(typeof v==="string")return v;
 if(!v||typeof v!=="object")return "";
 if(Array.isArray(v))return v.map(properties).filter(Boolean).join("; ");
 const label=text(v.name||v.attributeName||v.attribute_name||v.key);
 if(label)return [label,properties(v.value??v.values??v.attributeValue??v.attribute_value??v.value_name)||scalar(v.value)].filter(Boolean).join(": ");
 return Object.entries(v).filter(([k,x])=>!/(token|session|user|cookie|password|email|phone)/i.test(k)&&scalar(x)).map(([k,x])=>k+": "+scalar(x)).join("; ");
}
function variants(rows){
 if(!Array.isArray(rows))return [];
 return rows.filter(x=>x&&typeof x==="object").map(x=>({
  id:skuId(x),name:text(x.name||x.skuName||x.sku_name||x.title),
  props:properties(x.props||x.attributes||x.salesAttributes||x.sales_attributes||x.sku_sale_props||x.specs)
 })).filter(x=>x.id||x.name||x.props);
}
function images(v,rx){
 if(Array.isArray(v))return v.flatMap(x=>images(x,rx));
 if(v&&typeof v==="object")return images(v.urlList||v.url_list||v.urls||v.url||v.contentUrl,rx);
 if(!text(v)||rx.test(v))return [];
 try{
  const u=new URL(v.startsWith("//")?"https:"+v:v);
  if(u.protocol==="https:"&&!u.username&&!u.password&&!u.port)return [u.href];
 }catch{}
 return [];
}
function parse(html,base,api,diag=[]){
 const target=canonical(html,base,api);
 const found=[];let mismatch=false;
 for(const [,tag,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
  const source=attribute(tag,"id");
  if(!["__UNIVERSAL_DATA_FOR_REHYDRATION__","SIGI_STATE"].includes(source))continue;
  let obj;
  // Identificadores de 64 bits não podem passar por Number.
  try{obj=JSON.parse(body,(k,v,c)=>typeof v==="number"&&!Number.isSafeInteger(v)&&/^\d+$/.test(c.source)?c.source:v)}
  catch{diag.push({stage:source,error:"JSON_INVÁLIDO"});continue}
  const stack=[obj],before=found.length;
  while(stack.length){
   const o=stack.pop();
   if(!o||typeof o!=="object")continue;
   for(const [k,v] of Object.entries(o)){
    if(!v||typeof v!=="object"||/recommend|related|suggest|login|tracking|advert/i.test(k))continue;
    if(/^(productInfo|product_info)$/i.test(k)){
     for(const p of Array.isArray(v)?v:[v]){
      if(!p||typeof p!=="object")continue;
      const id=productId(p);
      if(id&&target&&id!==target.id){mismatch=true;continue}
      if(!target&&!/^\d{8,}$/.test(id))continue;
      if(text(p.title||p.name||p.product_name||p.productName))found.push({p,source,id});
     }
    }else stack.push(v);
   }
  }
  diag.push({stage:source,products:found.length-before});
 }
 const ids=new Set(found.map(x=>x.id).filter(Boolean));
 need((!mismatch||ids.has(target.id))&&ids.size<=1,"SKU_DIVERGENTE");
 const ordered=found.sort((a,b)=>Number(!a.id)-Number(!b.id)||Number(a.source==="SIGI_STATE")-Number(b.source==="SIGI_STATE"));
 const hit=ordered[0],p=hit?.p||{};
 const products=api.collectJsonLdProducts(html).filter(x=>x["@type"]==="Product");
 const ld=products.filter(x=>x["@type"]==="Product"&&(!target||!x.productID||String(x.productID)===target.id));
 need(!products.length||ld.length||hit?.id,"SKU_DIVERGENTE");
 const schema=ld.length===1?ld[0]:{};
 const fallback=api.extractFromHtml(html,base);
 const id=target?.id||hit?.id;
 const brand=text(p.brand?.name||p.brand||p.brandName||schema.brand?.name||schema.brand);
 const props=[...new Set([properties(p.props),properties(p.specifications),properties(p.attributes),properties(schema.additionalProperty)].filter(Boolean))].join("; ");
 const skus=variants(p.skus||p.skuList||p.sku_list||schema.hasVariant);
 const selectedSku=target?.sku||scalar(p.selectedSkuId||p.selected_sku_id);
 if(selectedSku&&skus.length)need(skus.some(x=>x.id===selectedSku),"SKU_DIVERGENTE");
 const gallery=images([p.images,p.image_urls,p.mainImages,p.main_images],api.BAD_IMAGE_RX);
 const meta=images([...api.metaContents(html,"og:image"),schema.image],api.BAD_IMAGE_RX);
 const safeFallback=products.length===0?fallback:{};
 const urls=gallery.length?gallery:meta.length?meta:images(safeFallback.images,api.BAD_IMAGE_RX).filter(v=>/(^|\.)(ibyteimg|tiktokcdn)(-us|-eu)?\.com$/i.test(new URL(v).hostname));
 return {title:text(p.title||p.name||p.productName||p.product_name)||text(schema.name)||api.metaContents(html,"og:title")[0]||safeFallback.title||"",
  description:text(p.description||p.productDescription||p.product_description)||text(schema.description)||api.metaContents(html,"og:description")[0]||safeFallback.description||"",
  props,brand,skus,selectedSku,images:[...new Set(urls)],productId:id,
  finalUrl:target?.url||(id?"https://www.tiktok.com/view/product/"+id:api.canonicalProductUrl(base)),
  extraction:hit?.source||(schema.name?"JSON-LD":"HTML")};
}
module.exports={parse,variants,properties};
