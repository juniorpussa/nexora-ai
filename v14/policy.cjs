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
 return {hookMaxWords:Math.ceil(timing.phase_boundaries_s[1]*3.5),product:p,patterns,examples,timing,niche,voice,profile:D.direction(p,"",ranked[0].id).gender};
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
 s.p.base===s.base.hash&&s.p.cta===cta(s.platform,s.destination)&&s.p.evidence.some(f=>s.page.record?.documents?["embalagem","documentação"].includes(f.classification)&&s.page.record.documents.includes(s.images[f.origin]?.original):f.origin===-1&&s.page.text.includes(f.evidence)),"FONTES_INCOMPLETAS");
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
const write='Atue em vendas de resposta direta e UGC brasileiro. Examine os 50 padrões, escolha um com score não nulo e complementos elegíveis. Exemplos só referenciam ritmo e intensidade, nunca fatos. Estratégia baseada em comprador, dor, desejo, necessidade, diferencial, benefício principal, situação, objeção e resposta comprovada. AIDA com gancho específico no primeiro segundo, interesse com nome exato, desejo concreto e CTA literal product.cta uma única vez. Escreva números e percentuais por extenso para fala. Respeite o limite do gancho informado e use o título literal. Frases curtas, naturais, energia crescente. Feminino médio-agudo acolhedor e entusiasmado de descoberta, masculino médio-grave direto e confiante. Adapte ao perfil, público, cenas, plataforma e timing incluindo CTA, amplie densidade em 20 a 30% só com espaço real. Sem saudações, depoimentos, escassez, inferências ou promessas sem prova. Use só product.facts citados em refs. strategy em product.strategies. JSON {pattern,complements:[],strategyReason,strategy,hook,interest,desire,cta,refs:["F1"]}.';
const review='Responda concisamente, até 14 palavras por justificativa. Verifique cada alegação contra refs e fontes, promoções vigentes, riscos, CTA exata, timing, AIDA, padrão, objeções, linguagem e cenas. Recuse qualquer extrapolação. Não reescreva. JSON {grounded:boolean,approved:boolean,scores:{},reasons:{}}. Para cada chave dê nota numérica honesta 0–10 e justificativa específica com evidência ou falha. Chaves '+criteria.join(", ");
async function compose(s,ai){
 ready(s);
 const input=context(s.p);
 const draft=await ai.chat(model,write,input,s.images.map(x=>x.originalFile||x.file));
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
// Revisão exclusiva do texto reprovado, sem repetir as análises da base.
async function refine(s,ai){
 ready(s);
 const prior=s.candidates[0],input=context(s.p),{timing}=input;
 need(prior.reasons.length&&s.inputHash===hash(input),"REVISÃO_INDEVIDA");
 receipt(prior.c);receipt(prior.final||prior.audit);
 const prompt=write+" Reescreva após reprovação. Crie mentalmente três alternativas distintas e entregue a mais forte. Elimine saudações e clichês. Abra uma dúvida real do comprador e resolva pelo detalhe visível; faça o cliente se imaginar escolhendo. Não generalize ausência de componentes. Não invente preço ou urgência. Cada critério precisa atingir 9,5/10. Limites obrigatórios já COM CTA: "+timing.word_target.join(" a ")+" palavras e "+timing.characters.join(" a ")+" caracteres. Conte antes de responder. Mire no centro da faixa de palavras. CTA obrigatória: "+s.p.cta+" Título literal: "+s.p.title+" Estratégias: "+s.p.strategies;
 const focus=" Não abra com ficha técnica. Use o diferencial que melhor conecta o produto à rotina do público na cena. Se já teve boa nota, preserve-o. Traga uma virada emocional e rítmica que só faça sentido com o que o espectador está vendo. Não peça ao espectador que manuseie a embalagem. Mostre o benefício cotidiano concreto da escolha, sem efeitos de saúde ou metáforas genéricas. Use contraste, ritmo e fechamento circular retomando o gancho. Evite lista e exclua tudo que não apoia essa ideia. Crie tensão e resolva com uma virada usando uma característica do produto como prova e as cenas reais. Conecte o valor da escolha ao esforço do público da cena. Faça o fechamento antes da CTA funcionar como recompensa emocional. Sem comparar marcas. Escolha UM argumento e elimine leitura de lista. Escreva em português brasileiro falado.";
 const compact={product:{title:s.p.title,cta:s.p.cta,strategies:s.p.strategies,facts:s.p.facts,platform:s.p.platform},scenes:s.scenes,timing,hookMaxWords:input.hookMaxWords,patterns:input.patterns.filter(x=>[prior.c.pattern,...(prior.c.complements||[])].includes(x.id)),examples};
 const c=await ai.chat(model,prompt.replace("os 50 padrões","a seleção anterior dentre os 50 padrões")+focus+" Preserve a estratégia elegível. Seja conciso. Não sugira que outros produtos contêm substâncias indesejadas. Não peça ações ausentes das cenas. Interesse deve começar literalmente com "+s.p.title+". Gancho com apenas 4 a 5 palavras. Exclua travessões soltos. Use cerca de "+(Math.round((timing.word_target[0]+timing.word_target[1])/2)-s.p.cta.split(" ").length)+" palavras antes da CTA.",{...compact,previous:prior.script,previousCount:prior.count,previousLength:prior.characters,errors:prior.reasons,feedback:prior.final?.reasons,criteria:prior.final?.scores});
 const result=check(s.p,c);
 const candidate={model,...result,c,audit:prior.final||prior.audit,draft:prior.c,revised:true};
 if(!result.reasons.length){
  candidate.final=await ai.chat(model,review+" Avalie a qualidade textual para a duração e o nicho reais. Use escala decimal de 0 a 10. Considere 9,5 excelência profissional sem deficiência relevante no critério, 10 excepcional. Dê notas menores se houver falhas. Aprovação somente com todos >=9,5 e fatos comprovados. Não exija preço, urgência ou promessas sem prova. Use contagens calculadas. Em scores use APENAS números, razões em reasons nas mesmas chaves. Diferenciação é clareza do motivo de escolha demonstrado, sem exigir superioridade de mercado. Objeções devem tratar a barreira prioritária do público. Sem reescrever.",{candidate:c,words:result.count,characters:result.characters,timing,product:s.p.title,platform:s.platform,cta:s.p.cta,facts:s.p.facts,scenes:s.scenes,pattern:input.patterns.find(p=>p.id===c.pattern)});
  if(!approved(candidate.final))candidate.reasons.push("validação final");
 }
 return {...s,candidates:[candidate],round:s.round+1};
}
module.exports={refine,compose,context,criteria,pass,cta,check,approved,verify,receipt};
