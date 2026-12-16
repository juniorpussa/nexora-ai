"use strict";
const G=require("../gates-134.cjs"),{need}=G,D=require("./direction.cjs");
const {judge:model}=require("./budget.cjs"),{hash,valid}=require("./source.cjs");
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
 if(s.page.record)need(s.productAnalysis.matches===true&&s.p.pageHash===s.page.digest&&s.p.source===s.page.url&&s.p.evidence.every(f=>f.origin===-1?f.classification==="fonte"&&s.page.text.includes(f.evidence):["embalagem","documentação"].includes(f.classification)),"EVIDÊNCIA_INVÁLIDA");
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
 const product={title:s.title,fields,facts:[]};
 const plan=Sales.prepare({product,platform:s.platform,destination:s.destination,duration,variant:s.creativeVariant,
  revision:s.page?.digest,visual:true,photos:s.images.length,previous,
  scenes:frames.map(({start,end,time})=>({start,end,time})),
  context:{page:loaded.page,documentationIndexes:loaded.documentationIndexes,fields:loaded.fields,
   notasAuxiliares:loaded.notasAuxiliares,capture:loaded.capture}});
 return Sales.dispatch(plan,ai,model,[...s.images.map(x=>x.originalFile||x.file),...frames.map(x=>x.file)],4096);
}
function evaluate(s,response){
 receipt(response);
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
// A edição extrativa preserva o recibo original para conferência.
function compactRevision(s,response){
 const original=evaluate(s,response);
 if(original.reasons.length!==1||original.reasons[0]!=="duração estimada")return original;
 // Apenas remover uma frase final redundante, preservando integralmente a prova e a CTA.
 const desire=original.c.desire.replace(/([.!?])\s+Você (?:olha|vê|bate o olho)[^.!?]*\bescolha[.!?]$/iu,"$1");
 const c={...original.c,desire},checked=check(s.p,c);
 return checked.reasons.length?original:{...original,...checked,c,extractive:true,final:null,audit:null};
}

function bound(s){
 return hash({context:context(s.p),scenes:s.scenes,images:s.images.map(x=>x.original),frames:s.base.frames});
}
function savedInput(s,previous){
 const p=s.p;
 return Sales.prepare({product:p,platform:p.platform,destination:p.destination,duration:p.seconds,
  revision:p.pageHash,variant:s.creativeVariant,previous,scenes:s.scenes.map(f=>[f.time,f.description]),
  context:{data:p.loaded?.data,notes:p.loaded?.notes,visual:p.visual}});
}
async function fromSaved(s,ai,previous){
 return Sales.dispatch(savedInput(s,previous),ai,model);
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
 return {...s,sales:Sales.report(s.p,candidate),candidates:[candidate],round:2};
}
function verify(s){
 ready(s);
 const item=s.candidates?.[0];
 need([1,2].includes(s.round)&&item?.model===model&&s.inputHash===bound(s),"CONTEXTO_ALTERADO");
 const checked=compactRevision(s,item.response);
 need(!checked.reasons.length&&hash(item)===hash(checked)&&
 (s.round===1?hash(item.response)===hash(s.productAnalysis):receipt(item.response)!==receipt(s.productAnalysis))&&
 (s.script===undefined||s.script===checked.script),"ROTEIRO_REPROVADO");
 return checked.script;
}
module.exports={compactRevision,savedInput,request,refine,compose,context,criteria,pass,cta,check,approved,verify,receipt};

// Seleção humana isolada. Nunca envia arquivos ou libera a etapa de voz.
function shortlist(s){
 const p=s.p;
 need(s.stage==="cenas"&&p.base===s.base.hash&&p.seconds===s.base.sec&&s.productAnalysis.matches&&s.sceneAnalysis.matches&&s.scenes.length,"CONTEXTO_INCOMPLETO");
 const {timing,patterns,niche}=Sales.select(p,s.creativeVariant);
 const task=`Diretor criativo de vendas UGC brasileiro. Entregue EXATAMENTE cinco roteiros completos diferentes para o mesmo produto em uma resposta. Imagine uma pessoa falando com outra no contexto real das cenas. AIDA invisível, primeira frase curtíssima com tensão ou surpresa, prova que resolve objeção, desejo concreto ligado à escolha, fechamento enérgico com CTA literal. Cinco estratégias e ganchos radicalmente distintos. Explore identificação, quebra de expectativa, contraste, alívio de uma dúvida e desejo de ter o produto. Use um detalhe como prova, jamais catálogo de atributos. Sem metáforas vazias, bordões, saudação, nem mandar virar embalagem. Não copie exemplos. Evite repetir os ângulos reprovados. Faça o comprador se reconhecer logo na primeira frase. Use título literal e apenas fatos comprovados. Proibido inventar resultados físicos, endossos, promoções ou insinuar falhas de concorrentes. Não penalize ausência de preço, desconto, urgência, prova social ou benefícios sem comprovação. Conte palavras separadas por espaços, caracteres incluindo CTA. Mire no centro da faixa. Escreva números por extenso. Revise internamente antes de entregar. Autoavaliação diagnóstica honesta, meta 9.5 por critério, sem inflar. JSON {"options":[{"strategy":"nome curto","text":"fala completa","scores":[19 números na ordem dos critérios]}]}. Sem comentários.`;
 const input={rejected:s.rejected,title:p.title,data:p.loaded?.data,notes:p.loaded?.notes,facts:p.facts.map(f=>f.value),platform:p.platform,cta:p.cta,niche,timing,sequence:s.scenes.map(x=>[x.start,x.description]),patterns,criteria};
 return {task,input};
}
module.exports.shortlist=shortlist;
function diagnoseShortlist(s,result){
 receipt(result);
 need(Array.isArray(result.options)&&result.options.length===5,"ALTERNATIVAS_INCOMPLETAS");
 const {word_target:[lo,hi],characters:[a,b]}=context(s.p).timing;
 return result.options.map(({text,scores,strategy})=>{
  const words=text.trim().split(/\s+/).length,characters=text.length,blocks=[];
  if((words<lo||words>hi)&&(characters<a||characters>b))blocks.push("duração");
  if(!text.toLowerCase().includes(s.p.title.toLowerCase()))blocks.push("título literal");
  if(!text.toLowerCase().endsWith(s.p.cta.toLowerCase()))blocks.push("CTA");
  if(/minha bancada|eu uso|eu testei/i.test(text))blocks.push("depoimento sem prova");
  const diagnostic=Array.isArray(scores)&&scores.length===criteria.length&&scores.every(n=>Number.isFinite(n)&&n>=0&&n<=10)?
   Object.fromEntries(criteria.map((key,i)=>[key,scores[i]])):null;
  return {strategy,text,words,characters,blocks,diagnostic,meetsGoal:!!diagnostic&&pass(diagnostic,criteria),stage:"aguarda revisão factual e humana"};
 });
}
module.exports.diagnoseShortlist=diagnoseShortlist;
