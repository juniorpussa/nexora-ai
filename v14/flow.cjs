"use strict";
const fs=require("node:fs"),path=require("node:path"),G=require("../gates-134.cjs"),{need}=G,C=require("../commercial-134");
const {vision,voices}=require("./providers.cjs"),E=require("../tools/post-134.cjs"),P=require("../tools/post-132.cjs");
const Policy=require("./policy.cjs"),{criteria,pass}=Policy,Source=require("./source.cjs");
const grants=new WeakMap();
function authorized(m){
 const digest=grants.get(m.delivery);
 need(digest&&digest===Source.hash({...m,version:"13.4"}),"EXPORTAÇÃO_SEM_APROVAÇÃO_OPUS");
}
const final="produto persuasão gancho narração energia naturalidade legibilidade posição sincronização CTA_visual CTA_falada resolução exportação estabilidade".split(" ");
const comparison=["Movimento corporal contínuo e natural","Fidelidade de produto, marca e rótulo","Ritmo e ordem dos cortes","Narração comercial e pronúncia","Energia e equilíbrio da trilha","Whooshes nos cortes","Zooms preservados","Transições preservadas","Legendas em camada única e sincronizadas","CTA visual e falada completa","Qualidade cinematográfica"];
const vocal="clarity pronunciation energy naturalness rhythm noCuts cta balance".split(" ");
const D=require("./direction.cjs");
const fields="title brand manufacturer category niche description specs features materials ingredients dimensions weight quantity yield benefits differences pain audience uses instructions restrictions price previousPrice discount coupon shipping conditions reviews".split(" ").concat(D.extra);
function commercialData(r={}){
 const keys="title brand description props productName specsSummary visualDescription macroDetail restrictions pageTitle niche features composition materials dimensions capacity benefits differences uses".split(" ");
 return {...Object.fromEntries(keys.filter(k=>r[k]!=null).map(k=>[k,r[k]])),variant:r.skus?.find(v=>v.id&&v.id===r.selectedSku)};
}
async function analyze(s,ai){
 need(!s.pending&&!s.processing&&!s.loading&&(!s.state||s.state===C.phases[2]),"AGUARDE_CARREGAMENTO");
 const images=s.images,page=s.page;
 need(page&&page.origin===s.url&&[10,15,20,30].includes(s.base.sec),"DADOS_NÃO_CARREGADOS");
 Source.valid(page,s.title);
 need(images.length,"FOTOS_OBRIGATÓRIAS");
 const docs=page.record?.documents||[];
 need(docs.every(hash=>images.some(i=>i.original===hash)),"DOCUMENTO_AUSENTE");
 const result=await ai.chat(vision,'Use benefícios literais observáveis como benefits, inclusive diferenciais objetivos do rótulo, sem presumir efeitos. Use apenas a variante selecionada. Outras variantes servem exclusivamente para distinguir versões. Examine versão, peso, SKU, embalagem e restrições. Reprove divergências ou identidade incerta. Retorne strategyAnalysis com comprador, motivação, dor, desejo, benefício principal, diferencial, objeções, gancho, estrutura e CTA. Classifique cada fato em classification (fonte, embalagem, documentação, inferência, ausente). Apenas texto literal legível na embalagem ou documentação autorizada comprova fatos de imagem. Não use resumos de IA, notas ou exemplos como fonte de alegações. Confirme identidade exata do produto entre página e fotos em matches booleano. Leia cada imagem e a página, inclusive composição, variantes, capacidade, cores, acessórios, vídeos, garantia, avaliações, comentários, perguntas, advertências e ofertas. Agrupe detalhes adicionais em specs e restrictions. Use somente fatos explícitos. Para página cite trecho literal. Não trate captura auxiliar como prova independente. Extraia textos, embalagem, cor, marca, material visível, uso e diferenciais. Separe observação de publicidade. Sem inferir resultados. JSON {matches:boolean,strategyAnalysis:{},observations:["uma descrição detalhada por imagem"],facts:[{key,value,origin,evidence,classification}]}. origin é índice da imagem desde 0 ou -1 para anúncio. evidence é o trecho ou detalhe visível. Campos '+fields.join(", "),
 {title:s.title,page:{url:page.url,collected:page.collected,text:page.text,source:page.record?.source,productId:page.record?.productId,selectedSku:page.record?.selectedSku,dados:commercialData(page.record),destino:s.destination,extraction:page.record?.extraction},documentationIndexes:images.flatMap((x,i)=>docs.includes(x.original)?[i]:[]),platform:s.platform,duration:s.base.sec,notasAuxiliares:s.listing,capture:s.capture},images.map(x=>x.originalFile||x.file));
 Policy.receipt(result);
 need(result.matches===true&&result.observations?.length===images.length&&result.observations.every(x=>typeof x==="string"&&x.trim())&&Array.isArray(result.facts),"IMAGENS_INCOMPLETAS");
 const facts=result.facts.filter(f=>fields.includes(f.key)&&typeof f.value==="string"&&f.value.trim()&&typeof f.evidence==="string"&&f.evidence.trim()&&Number.isInteger(f.origin)&&f.origin>=-1&&f.origin<images.length);
 const verified=facts.filter(f=>f.origin===-1?page.text.includes(f.evidence)&&(!page.record||f.classification==="fonte"&&f.evidence.trim().length>=3):["embalagem","documentação"].includes(f.classification)&&!["price","previousPrice","discount","coupon","shipping","conditions","reviews",...D.extra].includes(f.key));
 need(verified.some(f=>f.key!=="title"&&(docs.length?f.origin>=0&&docs.includes(images[f.origin].original)&&["embalagem","documentação"].includes(f.classification):f.origin===-1)),"SEM_DADOS_DA_PÁGINA");
 return {...s,page,productAnalysis:result,observations:result.observations,facts:verified,stage:"produto"};
}
async function consolidate(s,b,ai){
 Source.valid(s.page,s.title);Policy.receipt(s.productAnalysis);
 const selected=s.facts.filter((_,i)=>b.selected?.includes(i));
 need(selected.some(f=>f.key!=="title"&&(s.page.record?.documents?s.page.record.documents.includes(s.images[f.origin]?.original)&&["embalagem","documentação"].includes(f.classification):f.origin===-1))&&selected.some(f=>f.key==="benefits")&&b.confirm===true,"CONFIRME_AS_FONTES");
 const groups=[{},{}];
 for(const f of selected)(groups[+(f.origin>=0)][f.key]??=[]).push(f.value);
 const sources=[C.source("manual",{title:s.title}),C.source("page",groups[0]),C.source("photo",groups[1])];
 const {hash:base,duration,sec:seconds,frames}=s.base;
 const input={id:s.id,revision:s.revision,base,duration,seconds,pending:0,state:C.phases[2],sources};
 if(b.until)need(Source.fresh(s.page.collected,1/24)&&Date.parse(b.until)>Date.now(),"CONFIRME_OFERTA_ATUAL");
 const review={id:s.id,revision:s.revision,base,title:s.title,source:s.page.url,confirmed:true,destinationVerified:true,identityReviewed:true,policyReviewed:true,accepted:selected.map(x=>x.value),platform:s.platform,destination:s.destination,offerVerified:!!b.until,offerUntil:b.until,reviewsVerified:b.proof===true};
 async function prepare(scene){
  return (await G.prepare({...input,sources:[...sources,C.source("manual",{scene})],review:{...review,scene}})).context;
 }
 const product=D.enrich(await prepare("Aguardando leitura da base"),selected,review);
 product.cta=Policy.cta(product.platform,product.destination);product.words=D.plan(product).timing.word_target;
 const data=await ai.chat(vision,'Analise os quadros na ordem. Confirme marca, versão, peso e embalagem exatos quando visíveis e rejeite conflitos. Identifique presença do produto, ação, demonstrações, marcas e regiões livres. Informe hasCommercialCaptions como true se houver legenda ou CTA comercial gravada em qualquer quadro. JSON {hasCommercialCaptions:false,matches:true,ctaMoment:"",frames:[{description:"",boxes:[[x1,y1,x2,y2]]}]}. matches apenas para produto compatível. Normalize a largura para 1080 e a altura para 1920 em qualquer formato. Caixas nessas coordenadas de rostos, produto, rótulos e textos. Use [] se não há obstáculos.',{product,times:frames.map(x=>x.time)},frames.map(x=>x.file));
 need(data.hasCommercialCaptions===false,"BASE_COM_LEGENDAS_OU_INCONCLUSIVA");
 need(data.matches===true&&data.frames?.length===frames.length,"CENAS_INCOMPATÍVEIS");
 const scenes=frames.map(({start,end,time},i)=>{
  const {description,boxes}=data.frames[i];
  need(typeof description==="string"&&description.trim()&&Array.isArray(boxes)&&boxes.every(a=>Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)&&a[0]>=0&&a[1]>=0&&a[2]<=1080&&a[3]<=1920&&a[0]<a[2]&&a[1]<a[3]),"CAIXAS_INVÁLIDAS");
  return {start,end,time,description,boxes};
 });
 const p=await prepare(scenes.map(x=>x.time+"s "+x.description).join("\n")+" CTA "+(data.ctaMoment||"após o desejo, no encerramento da fala"));
 D.enrich(p,selected,review);
 p.evidence=selected.filter(f=>!D.extra.includes(f.key)&&!["price","discount","previousPrice","shipping","coupon","conditions","reviews"].includes(f.key)||p.facts.some(x=>x.key===f.key&&x.value===f.value));p.visual=s.observations;p.contextVersion=14;
 p.cta=Policy.cta(p.platform,p.destination);p.words=D.plan(p).timing.word_target;
 p.strategyAnalysis=s.productAnalysis.strategyAnalysis;
 p.loaded={data:commercialData(s.page.record),capture:s.capture,notes:s.listing,images:s.images.map(x=>x.original)};
 p.collected=s.page.collected;p.pageHash=s.page.digest;
 return {...s,p,scenes,sceneAnalysis:data,stage:"cenas"};
}
async function advance(s,b,ai,dir){
 need(!s.p?.offerUntil||Date.parse(s.p.offerUntil)>Date.now(),"OFERTA_EXPIRADA");
 if(s.stage==="importado")need(b.confirm===true,"APROVAÇÃO_NECESSÁRIA");
 if(s.stage==="importado")return analyze(s,ai);
 if(s.stage==="produto")return consolidate(s,b,ai);
 if(b.retry&&s.stage==="roteiro"&&b.confirm===true)return Policy.refine(s,ai);
 need(!b.retry,"RODADA_ENCERRADA");
 if(s.stage==="cenas"){need(b.confirm===true,"APROVAÇÃO_NECESSÁRIA");return Policy.compose(s,ai)}
 Policy.verify(s);
 await ai.authenticate(s);
 need(b.confirm===true,"APROVAÇÃO_NECESSÁRIA");
 if(s.stage==="roteiro"){
  need(String(b.index)==="0","SELEÇÃO_INVÁLIDA");
  const c=s.candidates[0];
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
  require("./providers.cjs").verified(ai,s);
  grants.set(m.delivery,Source.hash(m));
  const audit=await E.render(path.join(dir,s.base.file),path.join(dir,v.file),m,out);
  const dst=P.inspect(out,m.delivery);
  need(dst.a.codec_name==="aac","AAC_OBRIGATÓRIO");
  need(Math.abs(+dst.a.duration-Number(dst.v.duration))<=.05,"SINCRONIA_MP4");
  audit.cueMap=sub.cues.map(({start,end,xPx,yPx,fontPx,kind})=>({start,end,x:Math.round(xPx*s.base.width/sub.width),y:Math.round(yPx*s.base.height/sub.height),font:fontPx*s.base.height/sub.height,kind}));
  audit.audioCodec=dst.a.codec_name;audit.ptsVerified=true;audit.timebase=dst.v.avg_frame_rate;
  const file=audit.outputHash+".mp4";
  fs.renameSync(out,path.join(dir,file));
  return {...s,vocalScores:b.scores,manifest:m,audit,file,stage:"prévia"};
 }
 need(s.stage==="prévia"&&pass(b.scores,final),"REVISÃO_INDIVIDUAL_9_5");
 need(pass(b.comparison,comparison),"COMPARAÇÃO_PENDENTE");
 need(P.hash(path.join(dir,s.base.file))===s.base.hash,"ORIGINAL_ALTERADO");
 need(P.hash(path.join(dir,s.file))===s.audit.outputHash,"ARQUIVO_ALTERADO");
 return {...s,review:b.scores,comparison:b.comparison,approvedAt:new Date().toISOString(),stage:"liberado"};
}
module.exports={authorized,advance,final,vocal,criteria,pass,comparison};
