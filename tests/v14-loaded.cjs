"use strict";
const assert=require("node:assert/strict"),F=require("../v14/flow.cjs"),S=require("../v14/source.cjs"),C=require("../commercial-134"),B=require("../v14/budget.cjs");
(async()=>{
 assert.equal(B.judge,"openai/gpt-5.4");let calls=0;
 const url="https://www.tiktok.com/view/product/1234567890",tracker=C.tracker();
 const ai={chat:async(model,task,input,images)=>{
  assert.equal(model,B.judge);assert.equal(input.page.dados.specsSummary,"Material");assert.equal(input.capture.length,1);assert.equal(images.length,2);assert.equal(input.patterns.length,50);assert.equal(input.criteria.length,19);assert.equal(input.examples.length,5);
  assert.equal(input.duration,sec);calls++;throw Error("PARADA_LOCAL");
 }};
 let sec;
 global.fetch=()=>assert.fail("acesso externo");
 for(sec of [10,15,20,30]){
  const title=sec<=15?"Mochila":"Cafeteira";
  tracker.reset();const token=tracker.start("page");
  const record=S.normalize({title,description:"Característica documentada",specsSummary:"Material",images:["https://example.org/1.jpg"],collected:new Date().toISOString()},url);
  const s={stage:"importado",page:S.evidence(record,title),url,title,base:{sec,frames:[{file:"scene.jpg",time:0,start:0,end:sec}]},images:[{file:"1.jpg"}],platform:"tiktok",destination:"sacolinha"};
  const step=()=>{const {pending,state,sources:capture}=tracker.snapshot();return F.advance({...s,pending,state,capture},{confirm:true},ai)};
  await assert.rejects(step(),/AGUARDE/);
  tracker.finish(token,{title});await assert.rejects(step(),/PARADA_LOCAL/);
  await assert.rejects(F.advance({...s,stage:"roteiro"},{confirm:true},ai));
  await assert.rejects(F.advance({...s,stage:"voz"},{confirm:true},ai));
 }
 assert.equal(calls,4);assert.deepEqual(B.writers,[B.judge]);console.log("OK estado, captura, GPT exclusivo, 4 durações, 2 nichos, zero rede, bloqueio voz e legendas");
})()
