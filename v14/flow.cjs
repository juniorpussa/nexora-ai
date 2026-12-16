"use strict";
const fs=require("node:fs"),path=require("node:path"),G=require("../gates-134.cjs"),{need}=G,C=require("../commercial-134");
const {writers,vision,judge,voices}=require("./providers.cjs"),E=require("../tools/post-134.cjs"),P=require("../tools/post-132.cjs");
const criteria="gancho especificidade benefício diferenciação desejo naturalidade fluidez credibilidade plataforma cenas CTA duração".split(" ");
const final="produto persuasão gancho narração energia naturalidade legibilidade posição sincronização CTA_visual CTA_falada resolução exportação estabilidade".split(" ");
const comparison=["Movimento corporal contínuo e natural","Fidelidade de produto, marca e rótulo","Ritmo e ordem dos cortes","Narração comercial e pronúncia","Energia e equilíbrio da trilha","Whooshes nos cortes","Zooms preservados","Transições preservadas","Legendas em camada única e sincronizadas","CTA visual e falada completa","Qualidade cinematográfica"];
const vocal="clarity pronunciation energy naturalness rhythm noCuts cta balance".split(" ");
const pass=(scores,keys)=>keys.every(k=>Number.isFinite(scores?.[k])&&scores[k]>=8&&scores[k]<=10);
const D=require("./direction.cjs");
const fields="title brand manufacturer category niche description specs features materials ingredients dimensions weight quantity yield benefits differences pain audience uses instructions restrictions price previousPrice discount coupon shipping conditions reviews".split(" ").concat(D.extra);
async function analyze(s,ai){
 const images=s.images;
 const result=await ai.chat(vision,'Leia cada imagem e o anúncio. Extraia textos, embalagem, cor, marca, material visível, uso e diferenciais. Separe observação de publicidade. Sem inferir resultados. JSON {observations:["uma descrição detalhada por imagem"],facts:[{key,value,origin,evidence}]}. origin é índice da imagem desde 0 ou -1 para anúncio. evidence é o trecho ou detalhe visível. Campos '+fields.join(", "),
 {title:s.title,listing:s.listing,capture:s.capture},images.map(x=>x.file));
 need(result.observations?.length===images.length&&result.observations.every(x=>typeof x==="string"&&x.trim())&&Array.isArray(result.facts),"IMAGENS_INCOMPLETAS");
 const facts=result.facts.filter(f=>fields.includes(f.key)&&typeof f.value==="string"&&f.value.trim()&&typeof f.evidence==="string"&&f.evidence.trim()&&Number.isInteger(f.origin)&&f.origin>=-1&&f.origin<images.length);
 for(const src of s.capture)for(const [key,values] of Object.entries(src.fields))
  if(fields.includes(key))for(const value of values)facts.push({key,value,origin:-1,evidence:src.kind});
 need(facts.some(f=>f.key!=="title"),"SEM_DADOS");
 return {...s,observations:result.observations,facts,stage:"produto"};
}
async function consolidate(s,b,ai){
 const selected=s.facts.filter((_,i)=>b.selected?.includes(i));
 need(selected.length&&b.confirm===true,"CONFIRME_AS_FONTES");
 const groups=[{},{}];
 for(const f of selected)(groups[+(f.origin>=0)][f.key]??=[]).push(f.value);
 const sources=[C.source("manual",{title:s.title}),C.source("page",groups[0]),C.source("photo",groups[1])];
 const {hash:base,duration,sec:seconds,frames}=s.base;
 const input={id:s.id,revision:s.revision,base,duration,seconds,pending:0,state:C.phases[2],sources};
 const review={id:s.id,revision:s.revision,base,title:s.title,source:s.listing,confirmed:true,destinationVerified:true,identityReviewed:true,policyReviewed:true,accepted:selected.map(x=>x.value),platform:s.platform,destination:s.destination,offerVerified:!!b.until,offerUntil:b.until,reviewsVerified:b.proof===true};
 async function prepare(scene){
  return (await G.prepare({...input,sources:[...sources,C.source("manual",{scene})],review:{...review,scene}})).context;
 }
 const product=D.enrich(await prepare("Aguardando leitura da base"),selected,review);
 D.plan(product);
 const data=await ai.chat(vision,'Analise os quadros na ordem. Identifique presença do produto, ação, demonstrações, marcas e regiões livres. Informe hasCommercialCaptions como true se houver legenda ou CTA comercial gravada em qualquer quadro. JSON {hasCommercialCaptions:false,matches:true,ctaMoment:"",frames:[{description:"",boxes:[[x1,y1,x2,y2]]}]}. matches apenas para produto compatível. Normalize a largura para 1080 e a altura para 1920 em qualquer formato. Caixas nessas coordenadas de rostos, produto, rótulos e textos. Use [] se não há obstáculos.',{product,times:frames.map(x=>x.time)},frames.map(x=>x.file));
 need(data.hasCommercialCaptions===false,"BASE_COM_LEGENDAS_OU_INCONCLUSIVA");
 need(data.matches===true&&data.frames?.length===frames.length&&data.ctaMoment,"CENAS_INCOMPATÍVEIS");
 const scenes=frames.map(({start,end,time},i)=>{
  const {description,boxes}=data.frames[i];
  need(typeof description==="string"&&description.trim()&&Array.isArray(boxes)&&boxes.every(a=>Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)&&a[0]>=0&&a[1]>=0&&a[2]<=1080&&a[3]<=1920&&a[0]<a[2]&&a[1]<a[3]),"CAIXAS_INVÁLIDAS");
  return {start,end,time,description,boxes};
 });
 const p=await prepare(scenes.map(x=>x.time+"s "+x.description).join("\n")+" CTA "+data.ctaMoment);
 D.enrich(p,selected,review);
 p.evidence=selected.filter(f=>!D.extra.includes(f.key)&&!["price","discount","previousPrice","shipping","coupon","conditions","reviews"].includes(f.key)||p.facts.some(x=>x.key===f.key&&x.value===f.value));p.visual=s.observations;p.contextVersion=14;
 return {...s,p,scenes,stage:"cenas"};
}
async function compete(s,b,ai){
 const p=s.p,revision=s.round||0;
 need(b.confirm===true&&revision<3,"REVISÃO_OU_LIMITE");
 const {ranked,timing,niche,voice}=D.plan(p);
 const patterns=ranked.slice(0,5);
 p.words=timing.word_target;
 const input={product:p,patterns,timing,niche,voice,previous:s.candidates?.map(x=>x.reasons),feedback:b.feedback||""};
 const candidates=[];
 for(const model of writers){
  const c=await ai.chat(model,'Crie um comercial oral brasileiro de creator UGC. Selecione um dos patterns ranqueados. Adapte as fases AIDA ao que se vê, sem copiar frases genéricas. Abra no primeiro segundo com tensão ou descoberta específica. Interesse com o produto exato e diferencial. Antecipe uma objeção e responda com evidência. Transforme o benefício comprovado em desejo numa situação concreta. Varie entonação com pontuação curta e termine com CTA literal uma única vez. Sem saudações, pausas artificiais, testemunhos inventados, promessas ou variáveis. Só use facts citados em refs. Siga timing.word_target e phase_boundaries_s. Escolha strategy em strategies (P01 oferta, P02 objeção, P03 dor, P05 descoberta, P07 prova social). JSON {pattern,hook,interest,desire,cta,strategy,refs:["F1","F2"]}.',input);
  c.body=[c.interest,c.desire].join(" ");
  const reasons=[...G.deterministic(p,c),...D.validate(p,c,patterns)],script=[c.hook,c.body,c.cta].join(" "),n=script.trim().split(/\s+/).length;
  if(n<p.words[0]||n>p.words[1])reasons.push("duração");
  const audit=await ai.chat(judge,'Auditoria cega exigente. Relacione cada alegação às fontes e reveja restrições, tempo e cenas. Confira as quatro fases do padrão escolhido. Reprove objeção sem resposta, texto sem ritmo de creator, promessas, clichês, atrito, falta de diferencial ou prova e conflitos. JSON {grounded:boolean,scores:{},reasons:{}}. Nota numérica 0–10 e justificativa específica por chave '+criteria.join(", "),{product:p,pattern:patterns.find(x=>x.id===c.pattern),candidate:c});
  if(audit.grounded!==true||!pass(audit.scores,criteria)||!criteria.every(k=>typeof audit.reasons?.[k]==="string"&&audit.reasons[k].trim()))reasons.push("auditoria");
  candidates.push({model,script,c,audit,reasons});
 }
 candidates.sort((a,b)=>a.reasons.length-b.reasons.length||criteria.reduce((n,k)=>n+(b.audit.scores?.[k]||0)-(a.audit.scores?.[k]||0),0));
 return {...s,round:revision+1,candidates,patterns,inputHash:await C.hash(input),stage:"roteiro"};
}
async function advance(s,b,ai,dir){
 need(!s.p?.offerUntil||Date.parse(s.p.offerUntil)>Date.now(),"OFERTA_EXPIRADA");
 if(s.stage==="importado")need(b.confirm===true,"APROVAÇÃO_NECESSÁRIA");
 if(s.stage==="importado")return analyze(s,ai);
 if(s.stage==="produto")return consolidate(s,b,ai);
 if(s.stage==="cenas"||s.stage==="roteiro"&&b.retry)return compete(s,b,ai);
 need(b.confirm===true,"APROVAÇÃO_NECESSÁRIA");
 if(s.stage==="roteiro"){
  const c=s.candidates[b.index];
  need(c&&c.reasons.length===0,"ROTEIRO_REPROVADO");
  const samples=[];
  const voiceProfile=D.direction(s.p,c.script,c.c.pattern);
  for(const model of voices)samples.push(await ai.speak(model,c.script,voiceProfile.gender==="female",voiceProfile));
  return {...s,script:c.script,voiceProfile,samples,stage:"voz"};
 }
 if(s.stage==="voz"){
  const v=s.samples[b.index],p=s.p;
  need(v&&pass(b.scores,vocal),"AVALIAÇÃO_VOCAL");
  const words=G.speech(p,s.script,{...v,review:b.scores});
  const [lo,hi]=D.plan(p).timing.voice_target_s;
  need(words.at(-1).end-words[0].start>=lo-.04&&words.at(-1).end<=hi+.01,"RITMO_FORA_DA_DURAÇÃO");
  need(words.every((w,i)=>!i||w.start-words[i-1].end<=.45),"PAUSA_EXCESSIVA");
  const sub=require("./captions.cjs").build(words,p.cta,p.platform,s.scenes,p.duration,s.base);
  need(sub.cues.every((c,i)=>c.end>c.start&&(!i||c.start>=sub.cues[i-1].end)),"SOBREPOSIÇÃO");
  const m={version:"13.4",delivery:{width:s.base.width,height:s.base.height},contextHash:await C.hash(p),assHash:await C.hash(sub.ass),approvedHash:s.base.hash,voiceHash:v.sha256,scriptApproved:true,voiceApproved:true,mixApproved:true,script:s.script,platform:p.platform,destination:p.destination,cta:p.cta,words,scenes:s.scenes,duration:p.duration};
  const out=path.join(dir,crypto.randomUUID()+".review.mp4");
  const audit=await E.render(path.join(dir,s.base.file),path.join(dir,v.file),m,out);
  const dst=P.inspect(out,m.delivery);
  need(dst.a.codec_name==="aac","AAC_OBRIGATÓRIO");
  need(Math.abs(+dst.a.duration-Number(dst.v.duration))<=.05,"SINCRONIA_MP4");
  audit.cueMap=sub.cues.map(({start,end,yPx,kind})=>({start,end,yPx,kind}));
  audit.audioCodec=dst.a.codec_name;audit.ptsVerified=true;audit.timebase=dst.v.avg_frame_rate;
  const file=audit.outputHash+".mp4";
  fs.renameSync(out,path.join(dir,file));
  return {...s,vocalScores:b.scores,manifest:m,audit,file,stage:"prévia"};
 }
 need(s.stage==="prévia"&&pass(b.scores,final),"REVISÃO_INDIVIDUAL_8");
 need(pass(b.comparison,comparison),"COMPARAÇÃO_PENDENTE");
 need(P.hash(path.join(dir,s.base.file))===s.base.hash,"ORIGINAL_ALTERADO");
 need(P.hash(path.join(dir,s.file))===s.audit.outputHash,"ARQUIVO_ALTERADO");
 return {...s,review:b.scores,comparison:b.comparison,approvedAt:new Date().toISOString(),stage:"liberado"};
}
module.exports={advance,final,vocal,criteria,pass,comparison};
