'use strict';
// Preparação exclusivamente local, sem transporte ou credenciais.
const {settings,validate}=require('./sales-response.cjs');
const {prepare,rubric}=require('./sales.cjs');
const {hash}=require('./source.cjs');
const {randomInt}=require('node:crypto');
const models=['google/gemini-3.8-flash','openai/gpt-5.6-luna','openai/gpt-5.6-terra','openai/gpt-5.6-sol'];
const fixtures=[
 ['Balança de cozinha','função tara para descontar o peso da tigela','pesar ingredientes de uma massa na mesma tigela'],
 ['Afinador de clipe','detecta vibrações pelo clipe e exibe a nota','afinar o violão antes de um ensaio em grupo']
];
function plan(){
 const jobs=[];
 for(const [title,value,use] of fixtures){
  const product={title,facts:[{id:'F1',key:'features',value},{id:'F2',key:'uses',value:use}]};
  const {prompt,input}=prepare({product,platform:'tiktok_shop',destination:'sacolinha',duration:10,revision:'fixture-gold-1'});
  const payload=JSON.stringify({prompt,input});
  for(const model of models)jobs.push({model,payload,digest:hash(payload)});
 }
 for(let i=jobs.length-1;i>0;--i){
  const j=randomInt(i+1);
  [jobs[i],jobs[j]]=[jobs[j],jobs[i]];
 }
 return jobs.map((job,i)=>({...job,letter:String.fromCharCode(65+i)}));
}
function blind(jobs,responses){
 return jobs.map(({letter,payload})=>{
  const {input}=JSON.parse(payload),{script}=validate(responses[letter]);
  return {letter,product:input.title,seconds:input.duration,script,rubric};
 });
}
module.exports={plan,blind};

// Catálogo local como limite de planejamento. Exigir nova confirmação de preço
// e disponibilidade antes de enviar. Nenhum transporte neste módulo.
function quote(jobs,catalog){
 const input=8000;
 const lines=models.map(model=>{
  const rows=jobs.filter(j=>j.model===model);
  if(rows.length!==fixtures.length)throw Error('MATRIZ_INCOMPLETA');
  for(const row of rows){
   const {prompt,input:data}=JSON.parse(row.payload);
   if(Buffer.byteLength(prompt+JSON.stringify(data))+1024>input)throw Error('ENTRADA_EXCESSIVA');
  }
  const price=catalog.find(m=>m.id===model)?.pricing;
  if(!(Number(price?.prompt)>0&&Number(price?.completion)>0))throw Error('TARIFA_AUSENTE');
  const output=settings(model,10,catalog).max_tokens;
  const usd=rows.length*(input*Number(price.prompt)+output*Number(price.completion));
  return {model,output,calls:rows.length,usd:+usd.toFixed(9)};
 });
 const total=+lines.reduce((n,l)=>n+l.usd,0).toFixed(9);
 if(total>.25)throw Error('TETO_EXCEDIDO');
 return {input,lines,total};
}
module.exports.quote=quote;
