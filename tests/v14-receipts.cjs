"use strict";
const assert=require("node:assert/strict"),{open}=require("../v14/store.cjs");
const {verifyReceipt}=require("../v14/providers.cjs"),{judge}=require("../v14/budget.cjs");
(async()=>{
 const store=await open(),owner=crypto.randomUUID(),id=crypto.randomUUID();
 try{
  await store.save(owner,id,0,{});
  const fingerprint="fixture",actual=.0012345,reference="fixture-id";
  const result={marker:1,_receipt:{model:judge,id:reference,fingerprint,actual}};
  await store.once({owner,id,fingerprint,kind:judge,reserve:.1,limit:1,allow:true},async()=>({reference,actual,result}));
  const verify=(x=result,o=owner,p=id)=>verifyReceipt(store.db,o,p,x);
  await verify();
  for(const x of [{...result,marker:2},{...result,_receipt:{...result._receipt,model:"outro"}}])
   await assert.rejects(verify(x),/RECIBO/);
  await assert.rejects(verify(result,crypto.randomUUID()),/RECIBO/);
  await assert.rejects(verify(result,owner,crypto.randomUUID()),/RECIBO/);
  for(const change of ["provider_ref='outra'","provider_ref='fixture-id',actual=.05","actual=.001235,status='uncertain'"]){
   await store.db.exec("update nx14_operation set "+change);
   await assert.rejects(verify(),/RECIBO/);
  }
  console.log("Recibos simulados em memória: 1 aceito e 7 recusados");
 }finally{await store.db.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
