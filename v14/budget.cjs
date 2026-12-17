"use strict";
const {need}=require("../gates-134.cjs"),{createHash}=require("node:crypto");
const judge="openai/gpt-5.4",vision=judge,sol="openai/gpt-6.2-sol",writers=Object.freeze([sol]);
const voices=Object.freeze(["fal-ai/minimax/speech-02-hd"]);
const rates=Object.freeze({[judge]:Object.freeze([2.5,15]),[sol]:Object.freeze([2,10])});
const asr="fal-ai/elevenlabs/speech-to-text/scribe-v2",minute=.008;
const money=x=>Math.ceil(x*1e6)/1e6;
function quote(sec,images,frames){
 need([10,15,20,30].includes(sec)&&Number.isInteger(images)&&images>=1&&images<=12&&Number.isInteger(frames)&&frames>0&&frames<=40,"PERFIL");
 const lines=[];
 function llm(step,model,input,output){
  const [a,b]=rates[model];
  lines.push({step,model,input,output,usd:money((input*a+output*b)/1e6)});
 }
 llm("Análise visual e fontes",judge,16000+800*(images+frames),4096);
 llm("Roteiro Sol Medium",sol,6000,2000+32*(sec-10));
 const characters=sec*22;
 lines.push({step:"Voz",model:voices[0],characters,usd:money(characters/10000)});
 const subtotal=+lines.reduce((n,x)=>n+x.usd,0).toFixed(6);
 const transcription=money(sec*minute/60);
 lines.push({step:"Transcrição",model:asr,seconds:sec,usd:transcription});
 return {currency:"USD",lines,subtotal,total:+(subtotal+transcription).toFixed(6),withRounding:+(subtotal+minute).toFixed(6),cinema:0,render:0,ceiling:10};
}
// Autorização do operador vinculada ao projeto, limites, tarifas e versão da pauta.
// O navegador não consegue criar ou alterar a autorização.
function authorization(id,env){
 const limit=Math.min(10,Number(env.NX14_BUDGET_USD)||0);
 let caps={};try{caps=JSON.parse(env.NX14_VERIFIED_CAPS||"{}")||{}}catch{}
 const models=[judge,sol,...voices,asr];
 const verified=models.every(k=>Number.isFinite(caps[k])&&caps[k]>=.000001&&caps[k]<=limit);
 const digest=createHash("sha256").update(JSON.stringify(["sol-medium-v3",minute,id,limit,rates,models.map(k=>[k,caps[k]])])).digest("hex");
 const approved=!!(id&&id===env.NX14_PROJECT&&verified&&limit>0&&env.NX14_APPROVED_QUOTE===digest);
 return {caps,limit,digest,approved};
}
module.exports={sol,quote,authorization,vision,writers,voices,judge,rates,asr,minute,money};
if(require.main===module)for(const sec of [10,15,20,30]){
 const q=quote(sec,4,2+Math.ceil(sec/1.75));console.log(sec,q.lines.map(l=>l.usd),q.total);
}
