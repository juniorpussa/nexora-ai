"use strict";
const G=require("../gates-134.cjs"),{need}=G,D=require("./direction.cjs");
const {judge:model}=require("./budget.cjs"),{hash,valid}=require("./source.cjs");
const Response=require("./sales-response.cjs");
const Sales=require("./sales.cjs");
const examples=require("./examples.json"),library=require("../hidden-aida-engine").library.patterns;
const criteria="gancho especificidade benefício diferenciação desejo naturalidade fluidez credibilidade plataforma cenas CTA duração persuasão energia português_BR AIDA objeções retenção conversão".split(" ");
const pass=(scores,keys)=>keys.every(k=>Number.isFinite(scores?.[k])&&scores[k]>=9.5&&scores[k]<=10);
const cta=(platform,destination)=>Sales.route(platform,destination).cta;
function context(p){
 const {ranked,timing,niche,voice}=D.plan(p);
 need(library.length===50&&examples.length===5,"CONTEXTO_INCOMPLETO");
 const patterns=library.map(({id,name,aida,required_evidence})=>({id,name,aida,required_evidence,score:ranked.find(r=>r.id===id)?.score??null}));
 return {hookMaxWords:Math.ceil(timing.phase_boundaries_s[1]*3.5),product:p,patterns,examples,timing,niche,voice,profile:D.direction(p,"",ranked[0].id).gender};
}
function receipt(x){
 need(x?._receipt?.model===model&&x._receipt.id&&x._receipt.fingerprint,"ORIGEM_GPT");
 return x._receipt.id;
}
function ready(s){
 valid(s.page,s.title);
 receipt(s.productAnalysis);
 if(s.page.record)need((s.savedEvidence?s.loadedAnalysis:s.productAnalysis).matches===true&&s.p.pageHash===s.page.digest&&s.p.source===s.page.url&&s.p.evidence.every(f=>f.origin===-1?f.classification==="fonte"&&s.page.text.includes(f.evidence):["embalagem","documentação"].includes(f.classification)),"EVIDÊNCIA_INVÁLIDA");
 need(s.scenes?.length&&s.sceneAnalysis.matches===true&&s.sceneAnalysis.hasCommercialCaptions===false&&s.images.length&&
 s.p.base===s.base.hash&&s.p.cta===cta(s.platform,s.destination)&&s.p.evidence.some(f=>s.page.record?.documents?["embalagem","documentação"].includes(f.classification)&&s.page.record.documents.includes(s.images[f.origin]?.original):f.origin===-1&&s.page.text.includes(f.evidence)),"FONTES_INCOMPLETAS");
 need(!s.p.offerUntil||Date.parse(s.p.offerUntil)>Date.now(),"OFERTA_EXPIRADA");
}
function check(p,c){
 const {ranked}=D.plan(p);
 const script=[c.hook,c.interest,c.desire,c.cta].join(" "),count=script.trim().split(/\s+/).length;
 const percent=script.match(/(?<![\d.,])100%\s+[\p{L}]+/u)?.[0];
 const numericProof=percent&&script.split("%").length===2&&p.facts.some(f=>c.refs?.includes(f.id)&&
  ["features","benefits","ingredients","specs"].includes(f.key)&&f.value.toLowerCase().includes(percent.toLowerCase()));
 const reasons=[...G.deterministic(p,{...c,body:[c.interest,c.desire].join(" ").replace(/100%/g,numericProof?"cem por cento":"100%")}),...D.validate(p,c,ranked)];
 if(/,\s*$/.test(c.hook)&&c.hook.trim().split(/\s+/).at(-1).slice(0,-1).toLowerCase()===c.interest.trim().split(/\s+/)[0].toLowerCase())reasons.push("gancho incompleto com repetição na junção");
 if(c.interest===p.title&&/^\p{Lu}/u.test(c.desire))reasons.push("título solto sem pontuação antes de nova frase. Integre o nome em uma frase com verbo");
 if(/sem mistura/i.test(script)&&!p.facts.some(f=>/sem mistura/i.test(f.value)))reasons.push("sem mistura não consta das fontes");
 if(Array.isArray(c.refs))reasons.push(...Sales.inspect(p,c).errors);
 if(typeof c.strategyReason!=="string"||!Array.isArray(c.complements)||!c.complements.every(id=>ranked.some(x=>x.id===id))||!c.strategyReason?.trim())reasons.push("estratégia incompleta");
 if(script.split(p.cta).length!==2||/[\r\n{}\\]/.test(script)||examples.includes(script))reasons.push("formato ou cópia");
 if(/frete|desconto|cupom|promoção|oferta|estoque|R\$|%/i.test(numericProof?script.replace(/100%/g,""):script)&&!(Date.parse(p.offerUntil)>Date.now()))reasons.push("vigência");
 return {script,count,characters:script.length,reasons};
}
function approved(a){
 return a?.grounded===true&&a.approved===true&&pass(a.scores,criteria)&&criteria.every(k=>typeof a.reasons?.[k]==="string"&&a.reasons[k].trim());
}

async function request(s,ai,loaded,previous){
 need(!s.pending&&!s.loading&&!s.processing,"CARREGAMENTO_INCOMPLETO");
 const duration=s.base.sec,frames=s.base.frames;
 need(frames?.length&&[10,15,20,30].includes(duration),"SEQUÊNCIA_AUSENTE");
 const data=loaded.page?.dados||{};
 const fields=Object.fromEntries(["category","niche","description","audience","props","features","uses"].filter(k=>data[k]).map(k=>[k,{entries:[{value:data[k]}]}]));
 const product={title:s.title,fields,facts:[],previousScripts:s.previousScripts,usedCopyAngles:s.usedCopyAngles};
 const plan=Sales.prepare({product,platform:s.platform,destination:s.destination,duration,variant:s.creativeVariant,
  revision:s.page?.digest,visual:true,photos:s.images.length,previous,
  scenes:frames.map(({start,end,time})=>({start,end,time})),
  context:{page:loaded.page,documentationIndexes:loaded.documentationIndexes,fields:loaded.fields,
   notasAuxiliares:loaded.notasAuxiliares,capture:loaded.capture}});
 const response=await Sales.dispatch(plan,ai,model,[...s.images.map(x=>x.originalFile||x.file),...frames.map(x=>x.file)],4096);
 // O envelope original permanece inalterado para a autenticação do recibo.
 need(response.copy,"REDAÇÃO_AUSENTE");
 Response.validate(response.copy);
 return {...response,script:response.copy,audit:{contract:Sales.version}};

}
// As fronteiras abaixo são locais. Nenhuma classificação é atribuída ao redator.
function adapt(s,response){
 const p=s.p;
 const {_receipt,...payload}=response;
 const {script:raw,refs}=Response.validate(response.copy||payload);
 const ids=refs.map(id=>{
  if(!response.copy)return id;
  const f=response.facts?.[Number(id.slice(1))-1];
  need(f&&f.key&&f.value,"REFERÊNCIA_AUSENTE");
  return p.facts.find(x=>x.key===f?.key&&x.value===f.value)?.id||'';
 });
 // O adaptador de voz requer um perfil existente, não uma técnica declarada pelo modelo.
 const pattern=Sales.select(p,s.creativeVariant).patterns[0]?.id;
 const {script,c,stats,errors:reasons,review,warnings}=Sales.checkCopy(p,{script:raw,refs:ids});
 if(s.previousScripts?.some(text=>Sales.repeatedOpening(text,script)))reasons.push('gancho repetido');
 c.pattern=pattern;
 if(response.copy&&(response.matches!==true||response.hasCommercialCaptions!==false))reasons.push('identidade ou cenas');
 const audit={review,profileOnly:pattern,warnings,original:raw};
 return {model,script,count:stats.words,characters:stats.characters,reasons:[...new Set(reasons)],c,final:null,audit,response};
}
function evaluate(s,response){
 receipt(response);
 if(response.copy||typeof response.script==="string")return adapt(s,response);
 const raw=response.script;
 need(raw&&["hook","interest","desire","cta"].every(k=>typeof raw[k]==="string")&&Array.isArray(raw.refs),"FORMATO_GPT");
 const c={...raw,refs:raw.refs.map(value=>s.p.facts.find(f=>f.value===value||f.id===value)?.id||"")};
 const result=check(s.p,c),final=response.audit;
 const referenced=s.p.facts.filter(f=>c.refs.includes(f.id));
 for(const fact of referenced){
  const source=s.p.evidence?.find(f=>f.key===fact.key&&f.value===fact.value);
  if(!source||source.origin===-1&&!source.evidence.toLowerCase().includes(fact.value.toLowerCase()))result.reasons.push("valor sem correspondência literal na fonte");
 }
 const profile=response.strategyAnalysis;
 if(!profile||!["audience","motivation","criterion","argument"].every(k=>typeof profile[k]==="string"&&profile[k].trim())||!Array.isArray(profile.unknown))result.reasons.push("análise comercial incompleta");
 if(final?.grounded!==true)result.reasons.push("alegação sem prova");
 if(response.matches!==true||response.hasCommercialCaptions!==false)result.reasons.push("identidade ou cenas");
 return {model,...result,c,final,audit:final,response};
}
// O contrato anterior também não pode encurtar silenciosamente o texto.
function compactRevision(s,response){return evaluate(s,response)}

function bound(s){
 return hash({context:context(s.p),scenes:s.scenes,images:s.images.map(x=>x.original),frames:s.base.frames});
}
function savedInput(s,previous,gold=true){
 need(!s.pending&&!s.loading&&!s.processing,'CARREGAMENTO_INCOMPLETO');
 const p=s.p;
 return Sales.prepare({product:{...p,previousScripts:s.previousScripts??p.previousScripts,usedCopyAngles:s.usedCopyAngles??p.usedCopyAngles},platform:p.platform,destination:p.destination,duration:p.seconds,
  gold,revision:p.pageHash,variant:s.creativeVariant,previous,scenes:s.scenes.map(f=>[f.time,f.description]),
  context:{data:p.loaded?.data,notes:p.loaded?.notes,visual:p.visual,capture:p.loaded?.capture}});
}
async function fromSaved(s,ai,previous){
 const result=await Sales.dispatch(savedInput(s,previous),ai,model,[],1024+24*s.p.seconds);
 const {_receipt,...copy}=result;
 Response.validate(copy);
 return result;
}
async function compose(s,ai){
 need(!s.pending&&!s.loading&&!s.processing&&s.p?.pageHash&&s.p.pageHash===s.page?.digest,"CARREGAMENTO_INCOMPLETO");
 if(s.stage==="cenas"&&!s.round&&!s.productAnalysis?.script){
  need(!s.pending&&!s.loading&&!s.processing&&s.p.base===s.base.hash&&s.p.seconds===s.base.sec&&s.p.title===s.title&&s.productAnalysis.matches===true&&s.sceneAnalysis.matches===true&&s.sceneAnalysis.hasCommercialCaptions===false&&s.p.pageHash===s.page.digest,"CONTEXTO_ALTERADO");
  valid(s.page,s.title);
  need(s.p.platform===s.platform&&s.p.destination===s.destination&&s.p.cta===cta(s.platform,s.destination)&&s.scenes.length&&s.p.evidence.length,"DADOS_DIVERGENTES");
  const response=await fromSaved(s,ai);
  s={...s,savedEvidence:true,loadedAnalysis:s.productAnalysis,productAnalysis:response};
 }
 if(s.productAnalysis?.copy){
  const {script,audit,...raw}=s.productAnalysis;
  s={...s,productAnalysis:raw};
 }
 ready(s);
 need(s.stage==="cenas"&&!s.round,"RODADA_ENCERRADA");
 const candidate=compactRevision(s,s.productAnalysis);
 return {...s,sales:Sales.report(s.p,candidate),round:1,candidates:[candidate],inputHash:bound(s),stage:"roteiro"};
}
async function refine(s,ai){
 ready(s);
 const prior=s.candidates[0];
 need(s.stage==="roteiro"&&s.round===1&&prior.reasons.length&&s.inputHash===bound(s),"RODADA_ENCERRADA");
 const result=await fromSaved(s,ai,{script:prior.script,errors:prior.reasons});
 need(receipt(result)!==receipt(s.productAnalysis),"RECIBO_REPETIDO");
 const candidate=compactRevision(s,result);
 need(prior.script!==candidate.script,'REPETIÇÃO_INTEGRAL');
 const revisions=[{script:prior.script,response:prior.response,errors:prior.reasons,reason:'revisão confirmada',next:candidate.script}];
 return {...s,revisions,sales:Sales.report(s.p,candidate),candidates:[candidate],round:2};
}
function solCandidate(s,response){
 const c=adapt(s,response);
 need(response._receipt?.model==='openai/gpt-6.2-sol'&&response._receipt.id&&response._receipt.fingerprint,'RECIBO_SOL');
 if(c.script!==response.script)c.reasons.push('texto divergente');
 return {...c,model:response._receipt.model};
}
async function composeSol(s,ai){
 ready(s);
 need(!s.pending&&!s.processing&&!s.loading&&s.p.pageHash===s.page.digest&&s.p.title===s.title&&
  s.p.seconds===s.base.sec&&s.platform===s.p.platform&&s.destination===s.p.destination,'FICHA_DIVERGENTE');
 const candidate=solCandidate(s,await ai.sol(s));
 const sales=Sales.report(s.p,candidate);
 const textReview={model:candidate.model,cost:sales.cost,requestHash:candidate.response._receipt.fingerprint,
  options:[{letter:'A',original:candidate.response.script,script:candidate.script,refs:candidate.c.refs,
   trace:sales.trace,errors:candidate.reasons,approved:false}]};
 return {...s,textReview,candidates:[candidate],inputHash:bound(s),sales,stage:'roteiro',round:1};
}
function verify(s){
 ready(s);
 const item=s.candidates?.[0];
 if(item?.model==='openai/gpt-6.2-sol'){
  const checked=solCandidate(s,item.response);
  need(s.inputHash===bound(s)&&!checked.reasons.length&&hash(checked)===hash(item)&&
   (s.script===undefined||s.script===checked.script)&&Sales.transition(checked.script).unchanged,'ROTEIRO_REPROVADO');
  return checked.script;
 }
 need([1,2].includes(s.round)&&item?.model===model&&s.inputHash===bound(s),"CONTEXTO_ALTERADO");
 const checked=compactRevision(s,item.response);
 need(!checked.reasons.length&&hash(item)===hash(checked)&&
 (s.round===1?hash(item.response)===hash(s.productAnalysis):receipt(item.response)!==receipt(s.productAnalysis))&&
 (s.script===undefined||s.script===checked.script),"ROTEIRO_REPROVADO");
 const trace=Sales.transition(checked.script);
 need(trace.unchanged&&(!s.sales?.trace||hash(trace)===hash(s.sales.trace)),'TEXTO_FALADO_DIVERGENTE');
 return checked.script;
}
module.exports={composeSol,compactRevision,savedInput,request,refine,compose,context,criteria,pass,cta,check,approved,verify,receipt};

// Seleção humana isolada. Nunca envia arquivos ou libera a etapa de voz.
function shortlist(s){
 const p=s.p;
 need(s.stage==="cenas"&&p.base===s.base.hash&&p.seconds===s.base.sec&&s.productAnalysis.matches&&s.sceneAnalysis.matches&&s.scenes.length,"CONTEXTO_INCOMPLETO");
 const {prompt,input}=savedInput(s);
 const task=prompt+' Para a seleção humana, agrupe cinco opções distintas no array options, cada uma com script e refs.';
  return {task,input};
}
module.exports.shortlist=shortlist;
function diagnoseShortlist(s,result){
 receipt(result);
 need(Array.isArray(result.options)&&result.options.length===5,"ALTERNATIVAS_INCOMPLETAS");

 return result.options.map(option=>{
  if(typeof option.script==="string"){
   const {stats,errors}=Sales.checkCopy(s.p,option);
   return {...stats,text:option.script,blocks:errors,stage:"aguarda revisão factual e humana"};
  }
  const {text,scores,strategy}=option;
  const words=text.trim().split(/\s+/).length,characters=text.length,blocks=[];
  const [lo,hi]=require("../hidden-aida-engine").library.durations[s.p.seconds].voice_target_s;
  const seconds=Sales.estimate(text).seconds;
  if(seconds<lo||seconds>hi)blocks.push("duração");
  if(!text.toLowerCase().includes(s.p.title.toLowerCase()))blocks.push("título literal");
  if(!text.toLowerCase().endsWith(s.p.cta.toLowerCase()))blocks.push("CTA");
  if(/minha bancada|eu uso|eu testei/i.test(text))blocks.push("depoimento sem prova");
  const diagnostic=Array.isArray(scores)&&scores.length===criteria.length&&scores.every(n=>Number.isFinite(n)&&n>=0&&n<=10)?
   Object.fromEntries(criteria.map((key,i)=>[key,scores[i]])):null;
  return {strategy,text,words,characters,blocks,diagnostic,meetsGoal:!!diagnostic&&pass(diagnostic,criteria),stage:"aguarda revisão factual e humana"};
 });
}
module.exports.diagnoseShortlist=diagnoseShortlist;
