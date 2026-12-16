"use strict";
const G=require("../gates-134.cjs"),{need}=G,D=require("./direction.cjs"),C=require("../commercial-134");
const {judge:model}=require("./budget.cjs"),{hash,valid}=require("./source.cjs");
const examples=require("./examples.json"),library=require("../hidden-aida-engine").library.patterns;
const criteria="gancho especificidade benefício diferenciação desejo naturalidade fluidez credibilidade plataforma cenas CTA duração persuasão energia português_BR AIDA objeções retenção conversão".split(" ");
const pass=(scores,keys)=>keys.every(k=>Number.isFinite(scores?.[k])&&scores[k]>=9.5&&scores[k]<=10);
const cta=(platform,destination)=>platform==="tiktok"?"CLIQUE NA SACOLINHA AQUI EMBAIXO.":C.actions[platform]?.[destination];
function context(p){
 const {ranked,timing,niche,voice}=D.plan(p);
 need(library.length===50&&examples.length===5,"CONTEXTO_INCOMPLETO");
 const patterns=library.map(({id,name,aida,required_evidence})=>({id,name,aida,required_evidence,score:ranked.find(r=>r.id===id)?.score??null}));
 return {product:p,patterns,examples,timing,niche,voice,profile:D.direction(p,"",ranked[0].id).gender};
}
function receipt(x){
 need(x?._receipt?.model===model&&x._receipt.id&&x._receipt.fingerprint,"ORIGEM_OPUS");
 return x._receipt.id;
}
function ready(s){
 valid(s.page,s.title);
 receipt(s.productAnalysis);receipt(s.sceneAnalysis);
 if(s.page.record)need(s.productAnalysis.matches===true&&s.p.pageHash===s.page.digest&&s.p.source===s.page.url&&s.p.evidence.every(f=>f.origin===-1?f.classification==="fonte"&&s.page.text.includes(f.evidence):["embalagem","documentação"].includes(f.classification)),"EVIDÊNCIA_INVÁLIDA");
 need(s.scenes?.length&&s.sceneAnalysis.matches===true&&s.sceneAnalysis.hasCommercialCaptions===false&&s.images.length&&
 s.p.base===s.base.hash&&s.p.cta===cta(s.platform,s.destination)&&s.p.evidence.some(f=>s.page.record?.documents?f.classification==="documentação"&&s.page.record.documents.includes(s.images[f.origin]?.original):f.origin===-1&&s.page.text.includes(f.evidence)),"FONTES_INCOMPLETAS");
 need(!s.p.offerUntil||Date.parse(s.p.offerUntil)>Date.now(),"OFERTA_EXPIRADA");
}
function check(p,c){
 const {ranked,timing}=D.plan(p),[lo,hi]=timing.word_target,[min,max]=timing.characters;
 const script=[c.hook,c.interest,c.desire,c.cta].join(" "),count=script.trim().split(/\s+/).length;
 const reasons=[...G.deterministic(p,{...c,body:[c.interest,c.desire].join(" ")}),...D.validate(p,c,ranked)];
 if(count<lo||count>hi||script.length<min||script.length>max)reasons.push("densidade");
 if(!Array.isArray(c.complements)||!c.complements.every(id=>ranked.some(x=>x.id===id))||!c.strategyReason?.trim())reasons.push("estratégia incompleta");
 if(script.split(p.cta).length!==2||/[\r\n{}\\]/.test(script)||examples.includes(script))reasons.push("formato ou cópia");
 if(/frete|desconto|cupom|promoção|oferta|estoque|R\$|%/i.test(script)&&!(Date.parse(p.offerUntil)>Date.now()))reasons.push("vigência");
 return {script,count,characters:script.length,reasons};
}
function approved(a){
 return a?.grounded===true&&a.approved===true&&pass(a.scores,criteria)&&criteria.every(k=>typeof a.reasons?.[k]==="string"&&a.reasons[k].trim());
}
const write='Atue em vendas de resposta direta e UGC brasileiro. Examine os 50 padrões, escolha um com score não nulo e complementos elegíveis. Exemplos só referenciam ritmo e intensidade, nunca fatos. Estratégia baseada em comprador, dor, desejo, necessidade, diferencial, benefício principal, situação, objeção e resposta comprovada. AIDA com gancho específico no primeiro segundo, interesse com nome exato, desejo concreto e CTA literal product.cta uma única vez. Frases curtas, naturais, energia crescente. Feminino médio-agudo acolhedor e entusiasmado de descoberta, masculino médio-grave direto e confiante. Adapte ao perfil, público, cenas, plataforma e timing incluindo CTA, amplie densidade em 20 a 30% só com espaço real. Sem saudações, depoimentos, escassez, inferências ou promessas sem prova. Use só product.facts citados em refs. strategy em product.strategies. JSON {pattern,complements:[],strategyReason,strategy,hook,interest,desire,cta,refs:["F1"]}.';
const review='Verifique cada alegação contra refs e fontes, promoções vigentes, riscos, CTA exata, timing, AIDA, padrão, objeções, linguagem e cenas. Recuse qualquer extrapolação. Não reescreva. JSON {grounded:boolean,approved:boolean,scores:{},reasons:{}}. Para cada chave dê nota numérica honesta 0–10 e justificativa específica com evidência ou falha. Chaves '+criteria.join(", ");
async function compose(s,ai){
 ready(s);
 const input=context(s.p);
 const draft=await ai.chat(model,write,input);
 const initial=check(s.p,draft);
 const audit=await ai.chat(model,"Auditoria crítica independente. Procure razões concretas para reprovar. "+review,{...input,candidate:draft});
 const revise=initial.reasons.length||!approved(audit);
 const c=revise?await ai.chat(model,"Corrija as deficiências detectadas. "+write,{...input,draft,audit,errors:initial.reasons}):draft;
 const result=check(s.p,c);
 const final=await ai.chat(model,"Decisão técnica final independente. Refaça toda a verificação sem presumir aprovação. "+review,{...input,candidate:c});
 if(!approved(final))result.reasons.push("validação final");
 const candidate={model,...result,c,audit,final,draft,revised:!!revise};
 return {...s,round:1,candidates:[candidate],inputHash:hash(input),stage:"roteiro"};
}
function verify(s){
 ready(s);
 const item=s.candidates?.[0];
 need(item?.model===model&&s.inputHash===hash(context(s.p)),"CONTEXTO_ALTERADO");
 const {c,draft,audit,final,revised,script}=item,result=check(s.p,c);
 const ids=[s.productAnalysis,s.sceneAnalysis,draft,audit,final,...(revised?[c]:[])].map(receipt);
 need(new Set(ids).size===ids.length&&(!revised?approved(audit)&&hash(c)===hash(draft):true)&&approved(final)&&!result.reasons.length&&script===result.script&&
 (s.script===undefined||s.script===script),"ROTEIRO_REPROVADO");
 return script;
}
module.exports={compose,context,criteria,pass,cta,check,approved,verify,receipt};
