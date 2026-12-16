"use strict";
const assert=require("node:assert/strict");
const {open}=require("../v14/store.cjs");
const {alignment,providers}=require("../v14/providers.cjs");
const {authorization,quote,voices,writers,judge,asr}=require("../v14/budget.cjs");
(async()=>{
 const store=await open(),owner=crypto.randomUUID(),id=crypto.randomUUID(),other=crypto.randomUUID(),second=crypto.randomUUID();
 try{
  await store.save(owner,id,0,{});await store.save(other,second,0,{});
  const env={NX14_PROJECT:id,NX14_BUDGET_USD:"30",NX14_VERIFIED_CAPS:JSON.stringify(Object.fromEntries([...voices,...writers,judge,asr].map(k=>[k,.4])))};
  assert.equal(authorization(id,env).approved,false);
  await assert.rejects(providers(store,owner,id,".",env).chat(writers[0],"",{}),/PENDENTE/);
  env.NX14_APPROVED_QUOTE=authorization(id,env).digest;
  assert.equal(authorization(id,env).approved,true);assert.equal(authorization(second,env).approved,false);
  assert.equal(authorization(id,{...env,NX14_VERIFIED_CAPS:"{}"}).approved,false);
  for(const sec of [10,15,20,30]){const q=quote(sec,4,10);assert(q.total>q.subtotal&&q.total<=q.withRounding);assert(Math.abs(q.total-q.subtotal-2*.008*sec/60)<.000002)}
  const op={owner,id,kind:voices[0],fingerprint:"one",reserve:6,limit:100,allow:true};
  let release;const wait=new Promise(resolve=>release=resolve);
  let entered;const started=new Promise(resolve=>entered=resolve);
  const pending=store.once(op,async()=>{entered();await wait;return {result:{ok:true},actual:null,reference:"ref"}});
  await started;
  assert.equal((await store.ledger(owner,id))[0].reserved,6);
  await assert.rejects(store.once({...op,id:second,owner:other},()=>assert.fail()),/ORÇAMENTO/);
  release();await pending;
  assert.equal(await store.spent(),6);
  await store.settle(owner,id,"one",.009,"item-1");
  await assert.rejects(store.settle(owner,id,"one",0,"item-2"),/CONCILIAÇÃO/);
  assert.equal((await store.ledger(owner,id))[0].actual,.009);
  assert.deepEqual(await store.ledger(other,id),[]);
  await store.once({...op,fingerprint:"two",kind:judge},async()=>({result:{ok:true},actual:.0010001}));
  assert.equal(await store.spent(),.010001);
  await assert.rejects(store.once({...op,fingerprint:"three",reserve:.01},async()=>({result:{ok:true},actual:.02})),/FATURA/);
  await assert.rejects(store.once({...op,fingerprint:"four"},()=>assert.fail()),/ORÇAMENTO/);
  assert.equal(await store.spent(),.030001);
  const chunks=[{text:" Olá",timestamp:[0,.6]},{text:"mundo",timestamp:[.6,1]}];
  assert.equal(alignment({chunks},1).words.length,2);
  for(const timestamp of [[null,.6],[0,null],[0,2],[.6,.5],[.4,.9]])assert.throws(()=>alignment({chunks:[chunks[0],{text:"x",timestamp}]},1));
  assert.throws(()=>alignment({chunks:[{text:"frase inteira",timestamp:[0,1]}]},1));
  console.log("OK teto global, concorrência, conciliação, proteção contra estouro, autorização e timestamps");
 }finally{await store.db.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
