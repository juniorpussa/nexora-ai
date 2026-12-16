"use strict";
const {need}=require("../gates-134.cjs"),{createHash}=require("node:crypto");
const writers=["openai/gpt-5.4","anthropic/claude-sonnet-4.6","google/gemini-3.1-pro-preview"];
const vision=writers[2],judge="anthropic/claude-opus-4.6";
const voices=["fal-ai/elevenlabs/tts/multilingual-v2","fal-ai/minimax/speech-02-hd"];
const asr="fal-ai/elevenlabs/speech-to-text/scribe-v2",minute=.008;
const rates={[writers[0]]:[2.5,15],[writers[1]]:[3,15],[vision]:[2,12],[judge]:[5,25]};
const money=x=>Math.ceil(x*1e6)/1e6;
function quote(sec,images,frames){
 need([10,15,20,30].includes(sec)&&Number.isInteger(images)&&images>=1&&images<=8&&Number.isInteger(frames)&&frames>0&&frames<=40,"PERFIL");
 const lines=[];
 function llm(step,model,input,output){
  const [a,b]=rates[model];
  lines.push({step,model,input,output,usd:money((input*a+output*b)/1e6)});
 }
 llm("Produto",vision,2000+800*images,1600);
 llm("Cenas",vision,2000+800*frames,1600);
 for(const model of writers)llm("Roteiro",model,4000,500);
 for(let i=1;i<=3;i++)llm("Auditoria "+i,judge,4500,900);
 for(const model of voices)lines.push({step:"Voz",model,characters:sec*15,usd:money(sec*15/10000)});
 const subtotal=+lines.reduce((n,x)=>n+x.usd,0).toFixed(6);
 const transcription=2*money(sec*minute/60);
 lines.push({step:"Transcrição de duas vozes",model:asr,seconds:2*sec,usd:transcription});
 return {currency:"USD",lines,subtotal,total:+(subtotal+transcription).toFixed(6),withRounding:+(subtotal+2*minute).toFixed(6),cinema:0,render:0,ceiling:10};
}
// Autorização do operador vinculada ao projeto, limites, tarifas e versão da pauta.
// O navegador não consegue criar ou alterar a autorização.
function authorization(id,env){
 const limit=Math.min(10,Number(env.NX14_BUDGET_USD)||0);
 let caps={};try{caps=JSON.parse(env.NX14_VERIFIED_CAPS||"{}")||{}}catch{}
 const models=[...writers,judge,...voices,asr];
 const verified=models.every(k=>Number.isFinite(caps[k])&&caps[k]>=.000001&&caps[k]<=limit);
 const digest=createHash("sha256").update(JSON.stringify(["v14.2",minute,id,limit,rates,models.map(k=>[k,caps[k]])])).digest("hex");
 const approved=!!(id&&id===env.NX14_PROJECT&&verified&&limit>0&&env.NX14_APPROVED_QUOTE===digest);
 return {caps,limit,digest,approved};
}
module.exports={quote,authorization,vision,writers,voices,judge,rates,asr,minute,money};
if(require.main===module)for(const sec of [10,15,20,30]){
 const q=quote(sec,4,2+Math.ceil(sec/1.75));console.log(sec,q.lines.map(l=>l.usd),q.total);
}
