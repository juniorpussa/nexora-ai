const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const M=require("../persuasion-132.cjs"),N=require("../hidden-narration-engine"),{payload}=require("../nexora-132");
const fields={title:"Fone Bluetooth",duration:10,platform:"tiktok",destination:"sacolinha",source:"manual sintético",feature:"Microfone integrado ao fone",benefit:"Atenda suas chamadas sem tirar o celular do bolso",scene:"Microfone em destaque",confirmed:true};
const input=(o={},ctx={})=>({...payload(ctx,{...fields,...o}),approvedHash:"a".repeat(64)});
const b=input(),row=M.plan(b).candidates.find(c=>c.eligible);
test("fatos separados das inferências",()=>{
 const p=M.intelligence(input({},{t:fields.title,attributes:{cor:"azul"},price:"R$ 49,00",imageCount:2}));
 assert.deepEqual(p.differentials,[fields.feature]);assert.ok(p.inference.includes("cor azul"));assert.equal(p.context.imageCount,2);assert.deepEqual(p.commercial,{});
});
test("não reutiliza ficha de outro SKU",()=>assert.equal(input({},{t:"outra",price:"R$ 59,90"}).listing.price,undefined));
test("nome sem fonte não autoriza benefício",()=>assert.equal(M.plan(input({source:""})).candidates.length,0));
test("sem preço gera copy sem oferta",()=>assert.ok(row&&!/R\$|desconto/.test(row.text)));
test("preço verificado permite P01",()=>assert.ok(M.direction(M.intelligence(input({offer:true},{t:fields.title,price:"R$ 49,00"}))).some(x=>x.id==="P01")));
test("dez estratégias exigem as evidências correspondentes",()=>{
 const p=M.intelligence(b);assert.ok(M.direction(p).every(x=>x.id==="P05"));
 const proof=["objection","pain","before_after","review","reviews_verified","comparison","gift","real_test"];
 const hooks=["02","03","04","06","07","08","09","10"].map(i=>"P"+i+"|Microfone em ação!");
 assert.equal(new Set(M.direction({...p,proof,hooks,commercial:{price:"R$ 49,00"}}).map(x=>x.id)).size,10);
});
for(const hook of ["Calcule o preço!","Compare as porções!","Olha isso!","Que tal uma bicicleta?","Frete grátis!","Ganhe massa!"])
 test("reprova "+hook,()=>{const c={...row,hook,text:[hook,row.body,row.cta].join(" ")};assert.ok(!M.audit(c,M.intelligence(b)).eligible)});
test("reprova CTA incompleta",()=>assert.ok(M.validate({...row,cta:"Clica"},M.intelligence(b)).includes("CTA_OR_STRUCTURE")));
test("nota baixa em um critério impede aprovação",()=>{
 const o=M.plan(input({title:"Creatina Hardcore",feature:"",benefit:"",confirmed:false}));
 assert.equal(new Set(o.candidates.map(x=>x.hook)).size,10);
 assert.ok(o.candidates.every(x=>x.words>=20&&x.words<=28&&!x.eligible&&M.approval(x,x.text)==="BLOCKED"));
});
test("outro nicho e outra plataforma",()=>{
 const p=M.plan(input({platform:"instagram",destination:"direct",title:"Garrafa térmica",feature:"Tampa com trava de segurança",scene:"Tampa da garrafa",benefit:"Abra sua garrafa com uma mão durante a caminhada"}));
 assert.ok(p.candidates.some(x=>x.text.includes("Garrafa térmica")&&x.cta.includes("Direct")));
});
test("CTA incerta e variação fonética",()=>{
 const w=N.estimateWords("Clique agora na sacolinha!",1.5,7);
 assert.equal(N.checkCTA(w,row.cta),"complete");assert.equal(N.checkCTA(w,row.cta,true),"review");
});
test("aprovação do texto por igualdade",()=>{assert.equal(M.approval(row),"HUMAN_REVIEW");assert.equal(M.approval(row,row.text),"APPROVED")});
test("perfil V13.2 real com autenticação simulada",async()=>{
 const api=await import("../functions/api/hidden-narration.js"),orig=global.fetch;
 try{
  global.fetch=async url=>{assert.match(url,/auth\/v1\/user$/);return Response.json({id:"mock"})};
  const res=await api.onRequestPost({request:new Request("https://test.invalid",{method:"POST",headers:{Authorization:"Bearer mock"},body:JSON.stringify(b)}),env:{SUPABASE_URL:"https://test.invalid",SUPABASE_ANON_KEY:"mock"}});
  const data=await res.json();assert.equal(data.version,"13.2");assert.equal(data.charged,0);assert.equal(data.ttsRequest,null);
 }finally{global.fetch=orig}
});
test("proteção dos arquivos de construção cinematográfica",()=>{
 const old=f=>require("node:child_process").execFileSync("git",["show","0174a7f:"+f],{maxBuffer:8<<20});
 for(const f of ["hidden-prompt-engine.js","hidden-compose.js","functions/api/hidden-video.js","functions/api/generate.js","nexora-director.js","tracks/catalog.json"])
  assert.deepEqual(fs.readFileSync(f),old(f));
 const html=fs.readFileSync("index.html","utf8").replace(/                  <details id="nxReview">[\s\S]*?src="\/nexora-132.js"><\/script>\n/,"").replace("price:data.price, discount:data.discount, attributes:data.attributes, restrictions:data.restrictions, ","");
 assert.ok(html===old("index.html").toString());
});
