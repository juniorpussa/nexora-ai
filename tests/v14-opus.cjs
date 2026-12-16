"use strict";
const assert=require("node:assert/strict"),P=require("../v14/policy.cjs"),F=require("../v14/flow.cjs");
const B=require("../v14/budget.cjs"),S=require("../v14/source.cjs"),K=require("../v14/captions.cjs");
const {providers}=require("../v14/providers.cjs"),W=require("../workflow-134.cjs");
const names=["Mini processador elétrico","Fone Bluetooth","Escova secadora 3 em 1","Aspirador portátil","Garrafa térmica inteligente"];
const model="anthropic/claude-opus-4.6";
const scores=Object.fromEntries(P.criteria.map(k=>[k,9.5]));
const reasons=Object.fromEntries(P.criteria.map(k=>[k,"fixture"]));
const audit={scores,reasons,approved:true,grounded:true};
const url="https://www.tiktok.com/shop/pdp/123456789";
(async()=>{
 assert.equal(P.criteria.length,19);
 for(const k of P.criteria)assert(!P.approved({...audit,scores:{...scores,[k]:9.49}}));
 assert(!P.approved({...audit,grounded:false}));
 const real=global.fetch;
 global.fetch=()=>assert.fail("rede");
 const api=providers({},null,null,".",{});
 for(const id of ["openai/gpt-5.4","anthropic/claude-sonnet-4.6","google/gemini-3.1-pro-preview","google/gemini-2.5-flash","x"])
  await assert.rejects(api.chat(id,"",{}),/MODELO_BLOQUEADO/);
 for(const action of ["generate_script","gerar_roteiro","script","narration_script","voice","tts","submit_tts"]){
  const r=await W.guard({request:new Request("https://localhost/api/generate",{method:"POST",body:JSON.stringify({action})}),next:()=>assert.fail()});
  assert.equal(r.status,409);
 }
 assert.throws(()=>F.authorized({delivery:{}}),/OPUS/);
 for(const link of ["", "https://tiktok.com.evil.org/", "http://www.tiktok.com/"])await assert.rejects(S.collect({url:link}),/LINK/);
 let count=0;
 for(const title of names)for(const sec of [10,15,20,30]){
  const text=title+" "+"fixture ".repeat(20);
  const page={url,origin:url,collected:new Date().toISOString(),text,digest:S.hash(text)};
  const hash="a".repeat(64);
  let s={id:crypto.randomUUID(),revision:1,stage:"importado",title,url,page,platform:"tiktok",destination:"sacolinha",capture:[],images:[{file:"fixture"}],base:{hash,sec,duration:sec,frames:[{start:0,end:sec,time:0,file:"fixture"}]}};
  const calls=[];
  const ai={async chat(id,task,input){
   assert.equal(id,model);
   calls.push(task);
   const _receipt={id:calls.length,model,fingerprint:String(calls.length)};
   if(input.page)return {_receipt,matches:true,observations:["fixture"],facts:["features","benefits"].map(key=>({key,value:key,origin:-1,evidence:"fixture"}))};
   if(input.times)return {_receipt,hasCommercialCaptions:false,matches:true,ctaMoment:"fixture",frames:[{description:"fixture",boxes:[]}]};
   if(input.candidate)return {...audit,_receipt,approved:sec!==10||calls.length>4};
   assert.equal(input.patterns.length,50);assert.equal(input.examples.length,5);
   assert.deepEqual(input.timing.word_target,[3*sec,3.6*sec]);
   assert.equal(input.product.cta,"CLIQUE NA SACOLINHA AQUI EMBAIXO.");
   // Apenas marcadores de contagem, sem redação ou síntese de voz.
   const n=sec*3-title.split(" ").length-6;
   return {_receipt,pattern:input.patterns.find(x=>x.score!==null).id,complements:[],strategyReason:"fixture",strategy:"P05",refs:["F1","F2"],hook:title,interest:"xxxxx",desire:Array(n).fill("xxxxx").join(" "),cta:input.product.cta};
  }};
  for(let i=0;i<3;i++)s=await F.advance(s,{confirm:true,selected:[0,1]},ai);
  assert.equal(calls.length,sec===10?6:5);
  assert.deepEqual(s.candidates[0].reasons,[]);
  assert.equal(P.verify(JSON.parse(JSON.stringify(s))),s.candidates[0].script);
  assert.throws(()=>P.verify({...s,script:"fixture"}));
  await assert.rejects(api.authenticate(s));
  assert.throws(()=>P.verify({...s,page:{...page,collected:"2000-01-01"}}));
  assert.throws(()=>P.verify({...s,sceneAnalysis:{}}));
  const q=B.quote(sec,4,8);
  assert(q.lines.slice(0,6).every(l=>l.model===model));
  count++;
 }
 global.fetch=real;
 const words=P.cta("tiktok").split(" ").map((word,i)=>({word,start:8+i*.3,end:8.25+i*.3}));
 const build=boxes=>K.build(words,P.cta("tiktok"),"tiktok",[{start:0,end:5,boxes},{start:5,end:10,boxes:[]}],10,{width:720,height:1280});
 const sub=build([]);
 assert(sub.events.every(e=>e.yPx===1306&&e.xPx===540&&e.fontPx===75&&e.lines.length===2));
 assert.equal(sub.cues.length,1);
 assert(build([[0,1290,1080,1410]]).events.every(e=>e.yPx<1200));
 assert.throws(()=>build([[0,0,1080,1920]]));
 console.log(count,"combinações Opus simuladas, 19 mínimos, rotas, CTA e posição global OK");
})().catch(e=>{console.error(e);process.exitCode=1});
