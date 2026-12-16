"use strict";
const assert=require("node:assert/strict"),{open}=require("../v14/store.cjs"),{judge}=require("../v14/budget.cjs");
global.fetch=()=>assert.fail("Sem rede");
(async()=>{
 const db=await open(),id=crypto.randomUUID(),owner=crypto.randomUUID();
 try{
 await db.save(owner,id,0,{stage:"importado"});
 let calls=0;
 const op=(attempt,fingerprint)=>db.once({id,owner,attempt,kind:judge,fingerprint:fingerprint.repeat(64),limit:1,reserve:.3,allow:true},async()=>({actual:0,result:{n:++calls}}));
 await assert.rejects(op(2,"b"),/RODADA/);
 const race=await Promise.allSettled([op(1,"a"),op(1,"a")]);
 assert.equal(race[0].status,"fulfilled");
 if(race[1].status==="rejected")assert.match(race[1].reason.message,/PENDENTE/);
 assert.equal((await op(1,"a")).n,1);
 assert.equal(calls,1);
 await assert.rejects(op(1,"c"),/RODADA/);
 await op(2,"b");
 await assert.rejects(op(2,"d"),/RODADA/);
 await assert.rejects(op(3,"e"),/RODADA/);
 assert.equal(calls,2);
 console.log("OK reserva atômica 1+1, repetição, concorrência e bloqueio da terceira");
 }finally{await db.db.close()}
})()
