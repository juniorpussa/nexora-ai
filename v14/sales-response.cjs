'use strict';
const {need}=require('../gates-134.cjs');
// Reserva de planejamento, não uma cota garantida pelo provedor.
// Pico de raciocínio observado + folga por modelo, além do espaço para a fala.
const profiles={
 'google/gemini-3.8-flash':128,
 'openai/gpt-5.6-luna':512,
 'openai/gpt-5.6-terra':1280,
 'openai/gpt-5.6-sol':1536
};
function settings(model,seconds,catalog){
 const entry=catalog.find(x=>x.id===model);
 need(Object.hasOwn(profiles,model)&&[10,15,20,30].includes(seconds),'PERFIL');
 need(['reasoning','max_tokens','response_format'].every(x=>entry?.supported_parameters?.includes(x)),'PARÂMETROS');
 return {max_tokens:profiles[model]+192+seconds*8,reasoning:{effort:'low'},response_format:{type:'json_object'}};
}
function validate(copy){
 need(copy&&Object.keys(copy).sort().join(',')==='refs,script'&&typeof copy.script==='string'&&copy.script.trim()&&
 Array.isArray(copy.refs)&&copy.refs.length&&copy.refs.length<=3&&copy.refs.every(id=>typeof id==='string'&&/^F[1-9]\d*$/.test(id))&&
 new Set(copy.refs).size===copy.refs.length,'CONTRATO_COMERCIAL');
 return copy;
}
function decode(data,model,limit,cap,elapsed){
 const choice=data?.choices?.[0],u=data?.usage;
 need(choice?.finish_reason==='stop'&&(!choice.native_finish_reason||['STOP','completed','stop'].includes(choice.native_finish_reason)),'SAÍDA_INTERROMPIDA');
 need(data.model===model&&Number.isFinite(elapsed)&&elapsed>=0&&Number.isFinite(u?.cost)&&u.cost>=0&&u.cost<=cap,'RECIBO_COMERCIAL');
 const reasoning=u.completion_tokens_details?.reasoning_tokens;
 need([u.prompt_tokens,u.completion_tokens].every(n=>Number.isSafeInteger(n)&&n>0)&&u.completion_tokens<=limit&&
 (reasoning==null||Number.isSafeInteger(reasoning)&&reasoning>=0&&reasoning<u.completion_tokens),'TOKENS');
 const raw=choice.message?.content;
 need(typeof raw==='string'&&/^\s*\{\s*"script"\s*:/.test(raw),'SCRIPT_PRIMEIRO');
 return {copy:validate(JSON.parse(raw)),usage:{input:u.prompt_tokens,output:u.completion_tokens,reasoning:reasoning??null,
  visible:reasoning==null?null:u.completion_tokens-reasoning,cost:u.cost,ms:elapsed}};
}
module.exports={profiles,settings,validate,decode};
