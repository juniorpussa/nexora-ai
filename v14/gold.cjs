'use strict';
const {referencias:rows,versao}=require('./NEXORA_GOLD_COPY_V1.json');
const {negative,calibration,approvedIndex}=require('./gold-history.json');
const {need}=require('../gates-134.cjs');
const channels={'TikTok Shop':'tiktok_shop','Instagram Reels':'instagram_reels',WhatsApp:'whatsapp',Facebook:'facebook','YouTube Shorts':'youtube_shorts'};
const fields='id nicho produto dados_fixture motivacao plataforma tecnica exemplo_fraco exemplo_superior gancho argumento cta justificativa status adaptacao'.split(' ');
function validate(records){
 const counts=new Map(),ids=new Set();
 need(versao==='1.0'&&records.length===100,'GOLD_TOTAL');
 for(const r of records){
  need(fields.every(k=>typeof r[k]==='string'&&r[k].trim()),'GOLD_CAMPO');
  need(/^GC-\d{2}-\d{2}$/.test(r.id)&&!ids.has(r.id),'GOLD_ID');
  ids.add(r.id);
  need(Object.hasOwn(channels,r.plataforma)&&[10,15,20,30].includes(r.duracao_alvo_s),'GOLD_CANAL');
  need(r.exemplo_fraco!==r.exemplo_superior&&r.exemplo_fraco.endsWith(r.cta)&&
   r.exemplo_superior===[r.gancho,r.argumento,r.cta].join(' ')&&
   r.exemplo_superior.length===r.caracteres&&r.exemplo_superior.split(/\s+/).length===r.palavras,'GOLD_PAR');
  counts.set(r.nicho,(counts.get(r.nicho)||0)+1);
 }
 need(counts.size===20&&[...counts.values()].every(n=>n===5),'GOLD_NICHO');
 return counts;
}
validate(rows);
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const tokens=text=>new Set(fold(text).split(' ').filter(w=>w.length>=4&&!/^(para|como|mais|voce|produto|quer|essa|esse|fazer|antes|quando|aqui|cada|todo|pela|pelo|mesmo)$/.test(w)).map(w=>w.slice(0,6)));
// Só relacionar situações por intenção específica ou evidência lexical forte.
// Categoria e canal desempatam, nunca habilitam sozinhos uma referência.
const intersection=(a,b)=>[...a].filter(t=>b.has(t)).length;
const terms=s=>new Set([...tokens(s)].filter(t=>!['pratic','facili','rotina','tarefa','objeti','diaria','moment','mesmo','tempo','produt','soluca','usando','antes','depois'].includes(t)));
const library=rows.map(r=>({r,title:terms(r.produto),purpose:terms(r.motivacao),
 use:terms(r.argumento+' '+r.dados_fixture),functionality:terms(r.dados_fixture)}));
function retrieve(p,selected,platform,destination){
 const field=k=>p.fields?.[k]?.entries?.map(x=>x.value)||[];
 const facts=(...keys)=>p.facts.filter(f=>keys.includes(f.key)).map(f=>f.value);
 const purpose=terms(selected.brief.hypothesis||'');
 const use=terms([...facts('uses','instructions'),...field('uses')].join(' '));
 const benefits=terms(facts('benefits').join(' ')),pain=terms(facts('pain').join(' '));
 const mechanism=terms([...facts('features','specs','ingredients','materials'),...field('props'),...field('features')].join(' '));
 const identity=terms(p.title),category=terms([...field('category'),...field('niche'),p.title].join(' '));
 const tech=terms(selected.patterns.map(x=>x.technique).join(' '));
 const channel=platform==='tiktok'&&destination==='sacolinha'?'tiktok_shop':
  ({instagram:'instagram_reels',instagram_stories:'instagram_reels',youtube:'youtube_shorts'})[platform]||platform;
 const ranked=[];
 for(const x of library){
  const r=x.r,goal=intersection(purpose,x.purpose),scene=intersection(use,x.use);
  const gain=intersection(benefits,x.use),objection=intersection(pain,terms(r.gancho));
  const mechanismMatch=intersection(mechanism,x.functionality);
  const same=x.title.size>0&&intersection(identity,x.title)===x.title.size;
  if(!same&&!(goal&&(scene||gain||objection||mechanismMatch))&&scene+gain+objection+mechanismMatch<2)continue;
  const scores=[goal,scene,gain,objection,mechanismMatch,intersection(tech,terms(r.tecnica)),
   Number(same)+intersection(category,terms(r.nicho)),Number(channels[r.plataforma]===channel),Number(r.duracao_alvo_s===p.seconds)];
  ranked.push({r,scores});
 }
 ranked.sort((a,b)=>{
  for(let i=0;i<a.scores.length;i++)if(a.scores[i]!==b.scores[i])return b.scores[i]-a.scores[i];
  return a.r.id.localeCompare(b.r.id);
 });
 const chosen=[];
 for(const {r} of ranked){
  if(chosen.some(x=>x.produto===r.produto||x.tecnica===r.tecnica||fold(x.exemplo_fraco)===fold(r.exemplo_fraco)))continue;
  chosen.push(r);
  if(chosen.length===2)break;
 }
 return chosen.map(r=>({id:r.id,weak:r.exemplo_fraco,strong:r.exemplo_superior}));
}
// Rejeitar cópia do corpo mesmo com nova CTA, pontuação ou caixa.
const bodies=rows.flatMap(r=>[r.gancho+' '+r.argumento,r.exemplo_fraco.slice(0,-r.cta.length)])
 .concat([...calibration,...negative].map(x=>x.script.replace(/(clique na sacolinha|chame no direct|peça agora pelo whatsapp).*/i,''))).map(fold);
const hooks=new Set(rows.map(r=>fold(r.gancho)));
// Comparação local sem CTA. O modelo recebe apenas a estratégia.
function guidance(matches){
 return matches.map(({id})=>{
  const row=rows.find(r=>r.id===id);
  return {technique:row.tecnica,motivation:row.motivacao};
 });
}
function fragments(s){
 const w=fold(s).split(' ');
 return w.slice(6).map((_,i)=>w.slice(i,i+7).join(' '));
}
const literal=new Set([...bodies,...require('./examples.json')].flatMap(fragments));
function copied(hook,body,identity=""){
 const clean=fold(body);
 const names=fold(identity).split(' ').filter(w=>w.length>=4);
 return fragments(clean).some(t=>literal.has(t)&&!names.some(n=>t.split(' ').includes(n)))||hooks.has(fold(hook))||bodies.some(b=>clean.includes(b));
}
module.exports={guidance,validate,retrieve,copied,fold};

// A frase deve constar em um único fato citado, com natureza e vigência compatíveis.
// Não combinar trechos de fontes distintas para formar uma garantia.
const rules=[
 [/\b(?:sem peso extra|dar (?:aquele |um )?gas|da (?:aquele |um )?gas|para (?:sua |a )?performance|turbine (?:seu |o )?treino|alcance seu apice|aumenta (?:a )?performance|melhora (?:o )?desempenho|acelera (?:a )?recuperacao|ganhe massa|mais forca|mais energia)\b/,['benefits','category_permission']],
 [/\b(?:100 |cem por cento )pur[ao]\b/,['ingredients','specs','features']],
 [/\b(?:nota certa na hora|instantane[oa]|em segundos|sem erro|precisao absoluta|a prova d agua|sem falhas)\b/,['specs','benefits','features']],
 [/\b(?:frete gratis|entrega garantida)\b/,['shipping','conditions'],true],
 [/\b(?:cinco estrelas|mais vendido|clientes recomendam)\b/,['reviews','rating_evidence','sales_count_evidence']],
 [/\b(?:sem fio|resistente a agua|carregamento rapido|bluetooth|bivolt|impermeavel)\b/,['specs','features','differences'],false,true],
 [/\bsem (?:nenhum |qualquer |o menor )?esforco\b/,['benefits','specs','features']],
 [/\b(?:garante (?:os )?resultados?|resultados? garantidos?|garantia de resultados?)\b/,['conditions','benefits']],
 [/\b(?:energia ilimitada|autonomia ilimitada|o dia (?:inteiro|todo)|24 horas sem parar)\b/,['specs','benefits','features']],
 [/\b(?:o |a )?melhor (?:do|no) mercado\b/,['value_evidence']],
 [/\b(?:ultimas unidades|estoque limitado|so hoje)\b/,['stock_fresh','deadline_fresh'],true],
 [/\bdesconto imperdivel\b/,['discount','conditions'],true],
 [/\b(?:garante|garantindo|garantir) (?:sua |a )?(?:energia|autonomia|suplementacao)\b/,['benefits','specs']],
 [/\b(?:aprovado pela anvisa|clinicamente comprovado|elimina dores|aumenta (?:o foco|a forca)|reduz a ansiedade)\b/,['category_permission']]
];
function claims(text,used,until){
 const errors=[];
 for(const clause of text.split(/[.!?;\n]+/).map(fold)){
  for(const [rx,keys,dated,attribute] of rules){
   for(const hit of clause.matchAll(new RegExp(rx.source,'g'))){
    const before=clause.slice(0,hit.index).trim();
    if(/\b(?:nao|nunca|nao ha|nao promete|nao diz que|nao significa que|sem)$/.test(before))continue;
    if(/o dia (?:inteiro|todo)/.test(hit[0])&&
     /\b(trabalha|passa|viaja|fica fora|estuda|cozinha)\b/.test(before)&&
     !/(bateria|energia|garante|funciona|dura|autonomia|carga)/.test(before))continue;
    const supported=used.some(f=>keys.includes(f.key)&&
     (' '+fold(f.value)+' ').includes(' '+(attribute?hit[0]:clause)+' ')&&!/\b(nao|nunca|exceto|somente|apenas|depende|ate)\b/.test(fold(f.value)));
    if(!supported||(dated&&!(Date.parse(until)>Date.now())))errors.push('alegação sem prova: '+hit[0]);
   }
  }
 }
 return errors;
}
module.exports.claims=claims;
