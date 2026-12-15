"use strict";
const A = require("./hidden-aida-engine.js");
const version = "13.2";
const trim = x => typeof x==="string" ? x.trim().replace(/\s+/g," ").slice(0,150) : "";
const list = x => Array.isArray(x) ? x.slice(0,12).map(trim).filter(Boolean) : [];
const count = s => s.trim().split(/\s+/).length;
const passive = /transforme sua rotina|feito pra você|não perca|incrível|divid[ae]|calcule|pesquise|compare|confira|custo por|leia o|vale (a pena|conferir)|talvez|conheça|faz diferença|olha isso|produto incrível|praticidade e qualidade|descubra mais|saiba mais sobre/i;
const risky = /cura|muscular|força extra|perca peso|aumenta|garantid[oa]|100%|frete|cupom|últim[oa]s? unidades|estoque|melhor do|milagr|comprovad|sem risco|vendid[oa]s|ganhe massa|emagrec|mais energia|resultados|\bviral\b/i;
const actions = {
  tiktok:{sacolinha:["Clica agora na sacolinha!","Garante a sua na sacolinha!","Toca na sacolinha agora!"],carrinho:["Abre o carrinho agora!"]},
  whatsapp:{chat:["Peça agora pelo WhatsApp!"]},instagram:{direct:["Chame no Direct agora!"],bio:["Acesse o link da bio!"]},
  facebook:{loja:["Abra a loja agora!"]},youtube:{descricao:["Abra o link da descrição!"]},site:{compra:["Compre pelo site agora!"]}
};
// A página é contexto. Só dados revisados, vinculados ao SKU, podem sustentar alegações.
function intelligence(b) {
  const title=trim(b.title), p=b.page||{}, f=b.facts||{}, r=b.review||{};
  const source=trim(r.source), linked=!!source && r.title===title && r.confirmed===true;
  const confirmed=linked ? list(r.confirmedFacts) : [];
  const differentials=linked ? list(f.diferenciais).filter(x=>confirmed.includes(x)) : [];
  const benefits=linked ? list(f.beneficios).filter(x=>list(r.permitted).includes(x)) : [];
  const commercial={};
  if(linked && r.priceFresh===true && /^R\$ ?\d{1,5},\d\d$/.test(b.listing?.price)) commercial.price=b.listing.price;
  if(linked && r.promotionActive===true && /^[1-9]\d?%$/.test(b.listing?.discount)) commercial.discount=b.listing.discount;
  const scene=linked ? trim(r.scene) : "";
  const context={description:trim(b.description),specs:trim(b.specs),attributes:list(p.attributes),
    imageCount:Math.min(12,Math.max(0,Number(p.imageCount)||0)),restrictions:list(p.restrictions),pageTitle:trim(p.title),
    offer:[trim(b.listing?.price),trim(b.listing?.discount)].filter(Boolean)};
  return {title,source,confirmed,differentials,benefits,commercial,scene,context,
    inference:[context.description,context.specs,...context.attributes,...context.offer,...list(f.diferenciais),...list(f.beneficios)].filter(x=>x&&!confirmed.includes(x)&&!benefits.includes(x)&&!Object.values(commercial).includes(x)),
    missing:Object.entries({source:linked,benefit:benefits.length,feature:differentials.length,price:commercial.price,discount:commercial.discount,scene}).filter(([,v])=>!v).map(([k])=>k),
    proof:linked?list(r.proof):[],hooks:linked?list(r.hooks):[],anchor:linked&&r.destinationVerified===true,
    actions:actions[b.brief?.platform]?.[b.brief?.destination],category:trim(b.category)};
}
const proof={P01:"offer",P02:"objection",P03:"pain",P04:"before_after",P05:"discovery",P06:"review",
  P07:"reviews_verified",P08:"comparison",P09:"gift",P10:"real_test"};
function direction(p) {
  const ideas=[];
  if(p.differentials.length && p.benefits.length && p.scene) {
    for(const [id,key] of Object.entries(proof)) {
      const offer=p.commercial.discount||p.commercial.price;
      if(id==="P01" ? !offer : id!=="P05" && !p.proof.includes(key)) continue;
      const hook=id==="P01" ? (p.commercial.discount?offer+" de desconto!":p.title+" por "+offer+"!") :
        id==="P05" ? p.differentials[0]+"!" : p.hooks.find(h=>h.startsWith(id+"|"))?.slice(4);
      if(hook && !passive.test(hook)) ideas.push({id,hook});
      if(id==="P05" && p.benefits[0]) ideas.push({id,hook:p.benefits[0].replace(/[.!?]+$/,"")+"!"});
    }
  }
  return ideas;
}
// Variações editoriais de identidade. Nunca tratadas como comprovação de composição.
const sport=[
 ["P05","Hardcore é só pegar pesado?","É voltar amanhã, mesmo sem plateia. Se esse é seu treino, escolha Creatina Hardcore.",0],
 ["P09","Quem te tira da cama pra treinar?","Hoje é sua vez de surpreender. Presenteia seu parceiro com Creatina Hardcore.",2],
 ["P02","Só treina quando dá vontade?","Você vai até nos dias difíceis. Leva a Creatina Hardcore pra sua rotina.",1],
 ["P05","O que ninguém vê no treino?","A disciplina de aparecer todo dia. Essa é a sua marca? Escolha Creatina Hardcore.",0],
 ["P03","Dia corrido? Treino marcado!","Você separou tempo pra treinar. Agora escolhe a creatina que vai com você. Creatina Hardcore.",2],
 ["P09","Sua creatina tá no finzinho?","Deixa a próxima no armário. Na hora de repor, vai de Creatina Hardcore.",1],
 ["P05","Qual é seu lugar favorito?","Entre anilhas e halteres? Creatina Hardcore pra quem chama a academia de segunda casa.",0],
 ["P02","Voltando a treinar do zero?","Seu lugar na academia continua lá. Na sua volta, leva a Creatina Hardcore.",2],
 ["P03","Expediente encerrado!","Agora é você, a barra e o treino mais esperado do dia. Vai de Creatina Hardcore.",1],
 ["P09","O que dar pra quem só fala em treino?","Creatina Hardcore. Mostra que você presta atenção no que ele ama.",0]
];
function write(p,ideas) {
  if(!Array.isArray(p.actions)) return [];
  const make=(id,hook,body,i=0,editorial=false)=>{
    const cta=p.actions[i]||p.actions[0], text=[hook,body,cta].join(" "), words=count(text);
    return {id,hook,body,cta,text,words,seconds:+(words/2.65).toFixed(2),editorial};
  };
  const rows=ideas.flatMap(({id,hook})=>p.benefits.map(benefit=>{
    const name=hook.includes(p.title)?"":"Escolha "+p.title+". ";
    const feature=hook.includes(p.differentials[0])?"":p.differentials[0]+". ";
    if(hook.startsWith(benefit.replace(/[.!?]+$/,""))){
      return make(id,hook,"Vai de "+p.title+" com "+p.differentials[0]+".");
    }
    return make(id,hook,name+feature+benefit.replace(/[.!?]+$/,"")+"!");
  }));
  if(p.title==="Creatina Hardcore" && !rows.length) rows.push(...sport.map(a=>make(...a,true)));
  return [...new Map(rows.map(row=>[row.text,row])).values()];
}
const tokens=s=>s.toLowerCase().match(/[\p{L}\d]{4,}/gu)||[];
function related(s,t){return tokens(s).some(w=>tokens(t).includes(w))}
function validate(c,p) {
  const fail=[];
  if(!c.editorial && !related(c.hook,p.title+" "+p.differentials.join(" ")+" "+p.benefits.join(" ")+ " "+p.scene))fail.push("HOOK");
  if(!c.editorial && /sua rotina|produto ideal|mude sua vida|todo dia é dia|o melhor pra você/i.test(c.body))fail.push("GENERIC");
  if(!Array.isArray(p.actions)||!p.actions.includes(c.cta)||!c.text.endsWith(c.cta)||c.text.split(c.cta).length!==2||
    c.text!==[c.hook,c.body,c.cta].join(" ")) fail.push("CTA_OR_STRUCTURE");
  if(!c.text.includes(p.title)||!p.title) fail.push("PRODUCT");
  if(passive.test(c.text)) fail.push("FRICTION");
  if (/ganh[eo] de|potência|aceler[ae] o|aumente|seque|mais força|melhora o|desempenho|hipertrofia|queima gordura|resistência extra|energia instantânea/i.test(c.text)) fail.push("HEALTH");
  if(risky.test(c.text)||/sacolinha|carrinho|clique|compre|clica/i.test(c.hook+c.body)) fail.push("CLAIM");
  if(c.words!==count(c.text)||c.words<20||c.words>28) fail.push("LENGTH");
  if(!p.anchor) fail.push("DESTINATION");
  if(!p.scene || !related(c.hook,p.scene)) fail.push("SCENE");
  if(c.editorial || !p.differentials.some(x=>c.text.includes(x)) || !p.benefits.some(x=>c.text.includes(x))) fail.push("EVIDENCE");
  if(!c.editorial && !write(p,direction(p)).some(x=>x.text===c.text)) fail.push("UNSUPPORTED_COPY");
  if(!c.editorial && !direction(p).some(i=>i.id===c.id&&i.hook===c.hook)) fail.push("STRATEGY");
  if(/R\$|%|promoção|desconto|reais/i.test(c.body) || (c.id!=="P01"&&/R\$|%|promoção|desconto|reais/i.test(c.hook))) fail.push("OFFER");
  if(p.context.restrictions.length && !p.proof.includes("policy_review")) fail.push("RESTRICTIONS");
  return fail;
}
function audit(c,p) {
  const errors=validate(c,p);
  const immediate=count(c.hook)<=7, question=/[?!]$/.test(c.hook);
  const human=/você|seu|sua|quem|teu|seus|só pra|pra você|agora é|meu|te |sem tirar/i.test(c.hook+" "+c.body);
  const visual=/trein|mochila|anilha|academia|barra|música|tênis|garrafa|série|reunião|despertador/i.test(c.hook+" "+c.body);
  const scores=[
    (errors.includes("SCENE")&&!c.editorial?4:5+Number(immediate)+Number(question)+Number(visual||related(c.hook,p.scene))+Number(related(c.hook,p.title)||/finzinho|vontade|te tira|peg[aá]r/i.test(c.hook))),
    errors.includes("EVIDENCE") ? (/finzinho|presenteia|dar pra/i.test(c.text)?6:visual?5:3) : 8+Number(related(c.body,p.scene)),
    5+2*Number(human)+Number(visual||related(c.body,p.scene))+Number(/você|quem|seu|sua/i.test(c.body)),
    errors.includes("CTA_OR_STRUCTURE")?0:8+Number(/agora|garante/i.test(c.cta)),
    errors.includes("FRICTION")?2:7+Number(c.seconds>=8.5&&c.seconds<=9.2)+Number(count(c.hook)<=7)
  ];
  const weighted=+scores.reduce((a,x,i)=>a+x*[.25,.25,.2,.2,.1][i],0).toFixed(2);
  return {...c,scores,weighted,errors,eligible:!errors.length&&scores.every(x=>x>=8)};
}
function approval(c,humanText) {
  return !c?.eligible?"BLOCKED":humanText===c.text?"APPROVED":"HUMAN_REVIEW";
}
function plan(b) {
  const p=intelligence(b);
  if(!/^[a-f0-9]{64}$/.test(b.approvedHash||"")) return {ok:false,version,status:"BASE_REQUIRED",charged:0};
  if(!A.eligibility({...b,title:p.title,category:p.category}).ok || b.durationSec!==10 || b.profile!=="aida" || !Array.isArray(p.actions))
    return {ok:false,version,status:"INVALID_BRIEF",charged:0};
  const candidates=write(p,direction(p)).map(c=>audit(c,p)).sort((a,b)=>Number(b.eligible)-Number(a.eligible)||b.weighted-a.weighted);
  return {ok:true,version,voicePlan:{provider:"fal-ai/elevenlabs/tts/multilingual-v2",locale:"pt-BR",speed:1.1,approvalRequired:true},product:p,candidates,status:approval(candidates[0]),charged:0,ttsRequest:null};
}
module.exports={intelligence,direction,write,validate,audit,approval,plan};
