'use strict';
// Planejamento offline. A é o histórico existente, sem reenvio ou imputação de notas.
const {randomInt}=require('node:crypto');
const {need}=require('../gates-134.cjs');
const {hash}=require('./source.cjs');
const {settings,decode}=require('./sales-response.cjs');
const {savedInput}=require('./policy.cjs');
const S=require('./sales.cjs');
function pair(state,model,catalog,ceiling){
 need(!state.pending&&!state.processing&&!state.loading&&state.p?.pageHash&&
  state.p.pageHash===state.page?.digest&&state.p.facts.length&&state.p.evidence.length,'DADOS_INCOMPLETOS');
 const opts=settings(model,state.p.seconds,catalog);
 const price=catalog.find(x=>x.id===model).pricing;
 const plans=[false,true].map(enabled=>savedInput(state,undefined,enabled));
 const {gold,...plain}=plans[1].input;
 need(gold?.length&&hash(plain)===hash(plans[0].input)&&plans[0].prompt===plans[1].prompt,'COMPARAÇÃO_SEM_CONTRASTE');
 const jobs=plans.map(({prompt,input,cacheKey},index)=>{
  const inputBound=Buffer.byteLength(prompt+JSON.stringify(input))+1024;
  const reserve=Math.ceil((inputBound*Number(price.prompt)+opts.max_tokens*Number(price.completion))*1e9)/1e9;
  return {setting:index?'C':'B',model,cacheKey,inputBound,reserve,request:{model,...opts,
   messages:[{role:'system',content:prompt},{role:'user',content:JSON.stringify(input)}],
   provider:{allow_fallbacks:false,max_price:{prompt:Number(price.prompt)*1e6,completion:Number(price.completion)*1e6}}}};
 });
 const total=jobs.reduce((sum,x)=>sum+x.reserve,0);
 need(Number.isFinite(total)&&total>0&&total<=ceiling,'ORÇAMENTO');
 if(randomInt(2))jobs.reverse();
 return {total,jobs:jobs.map((job,i)=>({...job,letter:String.fromCharCode(65+i)}))};
}
function review(job,data,ms,p){
 const {copy,usage}=decode(data,job.model,job.request.max_tokens,job.reserve,ms);
 need(usage.input<=job.inputBound,'ENTRADA_EXCESSIVA');
 const {errors,stats}=S.checkCopy(p,copy);
 return {blind:{letter:job.letter,script:copy.script,stats,errors},record:{model:job.model,setting:job.setting,usage,letter:job.letter,cacheKey:job.cacheKey}};
}
module.exports={pair,review};
