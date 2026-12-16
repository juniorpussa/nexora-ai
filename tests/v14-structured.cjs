"use strict";
const assert=require("node:assert/strict"),{original}=require("../v14/original.cjs"),S=require("../v14/source.cjs");
const id="1738868781101254444",sku="1788888888888888888",url="https://www.tiktok.com/view/product/"+id;
const image="https://p16-oec-sg.ibyteimg.com/a.webp",short="https://vt.tiktok.com/test/";
const call=(html,link=url)=>original(async u=>{assert.equal(u,link);return new Response(html)}).fetchProductLink({url:link});
const data={productId:id,title:"Item",description:"Descritivo de teste",brand:{name:"Marca"},props:[{name:"Material",value:"Aço"}],images:[{url_list:[image,image]},image+"/avatar.jpg"],skus:[{sku_id:sku,name:"300g"},{sku_id:"2",name:"500g"}]};
const script=(key,p=data)=>'<script id="'+key+'" type="application/json">'+JSON.stringify({__DEFAULT_SCOPE__:{item:{productInfo:p}}}).replace('"'+id+'"',id).replace('"'+sku+'"',sku)+'</script>';
const meta='<meta property="og:title" content="Outro"><meta property="og:image" content="https://tiktokcdn.com/b.jpg">';
(async()=>{
 for(const key of ["__UNIVERSAL_DATA_FOR_REHYDRATION__","SIGI_STATE"]){
  const r=await call(meta+script(key)+'<link href="'+url+'?sku_id='+sku+'" rel="canonical">',short);
  assert.equal(r.productId,id);assert.equal(r.extraction,key);assert.equal(r.title,"Item");
  assert.deepEqual(r.images,[image]);assert.equal(r.brand,"Marca");assert.equal(r.props,"Material: Aço");
  assert.equal(r.skus.length,2);assert.equal(r.skus[0].id,sku);
  const normalized=S.normalize({...r,collected:new Date().toISOString()},short);
  const page=S.evidence(normalized,"Item");
  assert(page.text.includes("300g")&&!page.text.includes("500g"));
  assert.equal(normalized.skus[1].name,"500g");
  assert.throws(()=>S.normalize({...r,selectedSku:"2"},short),/SKU/);
 }
 await assert.rejects(call(meta+script("SIGI_STATE",{...data,productId:id+"1"})),/SKU/);
 const client=require("../v14/bridge.cjs").client();
 assert.equal(client.split("d:nxDescription||d,").length,3);
 const bookmark=JSON.parse(client.split('("#bookmark").href=')[1].split('.replace("https://nexora-ai-czd.pages.dev"')[0]);
 new (require("node:vm").Script)(bookmark);
 const jsonld='<script type="application/ld+json">'+JSON.stringify({"@type":"Product",name:"Teste",brand:"Marca",description:"Detalhes válidos",image})+'</script>';
 const r=await call('<script id="SIGI_STATE">not-json</script><meta property="og:url" content="'+url+'">'+jsonld,short);
 assert.equal(r.productId,id);assert.equal(r.brand,"Marca");assert.equal(r.extraction,"JSON-LD");
 assert(r.diagnostics.some(x=>x.error==="JSON_INVÁLIDO"));
 await assert.rejects(call(meta+'<link rel="canonical" href="'+url+'9">'),/SKU/);
 assert((await call('<title>Security Check</title>'+meta+script("SIGI_STATE"))).blocked);
 assert((await call('<script id="SIGI_STATE">{"LoginContextModule":{"description":"irrelevante"}}</script>')).blocked);
 const cdn=await call('<meta property="og:title" content="Teste"><img src="'+image+'"><img src="https://tiktokcdn.com/logo.jpg">');
 assert.deepEqual(cdn.images,[image]);assert(!S.complete(cdn));
 console.log("OK reidratação, SIGI, IDs longos, marca, SKU, canonical, og:url, JSON-LD, CDN e bloqueios");
})().catch(e=>{console.error(e.stack);process.exitCode=1});
