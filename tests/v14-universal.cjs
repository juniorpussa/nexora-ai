"use strict";
const {prepare,deterministic}=require("../gates-134.cjs"),C=require("../commercial-134"),assert=require("node:assert/strict");
(async()=>{
 let count=0;
 for(const [title,category,features] of [["Caderno azul","Papelaria","capa rígida"],["Bolsa de viagem","Acessórios","bolso interno"],["Caneca verde","Cozinha","alça larga"]]){
  for(const [platform,options] of Object.entries(C.actions))for(const [destination,cta] of Object.entries(options))for(const seconds of [10,15,20,30]){
   const base="a".repeat(64),scene="Produto em uso",id=crypto.randomUUID(),revision=1;
   const {context:p}=await prepare({base,scene,id,revision,duration:seconds,seconds,state:C.phases[2],pending:0,
    sources:[C.source("manual",{title,category,features,scene})],review:{base,scene,title,id,revision,source:"teste",confirmed:true,accepted:[features],platform,destination,destinationVerified:true}});
   assert.equal(p.cta,cta);assert.equal(p.seconds,seconds);assert.equal(p.facts[0].value,features);
   const c={hook:title,body:features,refs:["F1"],strategy:"P05",cta};
   assert.deepEqual(deterministic(p,c),[]);
   assert(deterministic(p,{...c,cta:"CTA inexistente"}).includes("CTA"));
   count++;
  }
 }
 console.log(count,"combinações gratuitas de contexto e destino validadas");
})().catch(e=>{console.error(e.message);process.exitCode=1});
