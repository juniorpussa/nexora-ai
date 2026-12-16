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
// Famílias de intenção e uso, abertas a produtos sem categoria cadastrada.
const concepts=[
 /organiza|ordem|separar|classific|localiz|encontr|compartiment|divisor|arrumar|guardar/,
 /tempo|agil|rapido|tarefa|simplific|pratic|preparo|facil|repeti/,
 /energia|bateria|carrega|tomada|autonomia|mobilidade|desloc|viag|portatil/,
 /roupa|estilo|vestir|look|identidade|personalidade|visual|artesanal/,
 /objetivo|trein|disciplina|esport|meta pessoal|rotina|exercicio/,
 /confort|ambiente|acolh|ilumin|decor|luz/,
 /monta|encaix|fixar|instalar|ajust|ferrament|\breparo|ferragem|regula|afinador|afinar|aperta|precisao|alinha/,
 /limpar|higien|residuo|sujeira|limpeza/,
 /consultar|acesso\b|planeja|agenda|trabalho|estacao|mesa|tarefas|exibe|indicador|visualizar/
];
const tags=s=>new Set(concepts.flatMap((rx,i)=>rx.test(fold(s))?[i]:[]));
const overlap=(a,b)=>[...a].filter(w=>b.has(w)).length;
function index(r){
 const subject=r.nicho+' '+r.produto;
 const purpose=r.motivacao+' '+r.dados_fixture+' '+r.argumento;
 return {r,subject:tokens(subject),purpose:tokens(purpose),tags:tags(purpose+' '+subject),features:tags(r.dados_fixture+' '+r.motivacao),tech:tokens(r.tecnica)};
}
const library=rows.map(index);
const histories=negative.map(x=>({x,terms:tokens(x.product),tags:tags(x.script)}));
function retrieve(p,selected,platform,destination){
 const hints=Object.values(p.fields||{}).flatMap(f=>Array.isArray(f?.entries)?f.entries.map(x=>x.value):[]);
 const title=tokens(p.title);
 const identity=tokens([p.title,...hints].join(' '));
 const context=[p.title,...hints,...p.facts.map(f=>f.value),selected.brief.hypothesis].join(' ');
 const purpose=tokens(context),goals=tags(context);
 const functional=tags([p.title,...p.facts.map(f=>f.value)].join(" "));
 const tech=tokens(selected.patterns.map(x=>[x.hook,x.technique].join(' ')).join(' '));
 const channel=platform==='tiktok'&&destination==='sacolinha'?'tiktok_shop':
  ({instagram:'instagram_reels',instagram_stories:'instagram_reels',youtube:'youtube_shorts'})[platform]||platform;
 const ranked=library.map(x=>{
  const {r}=x;
  const score=14*overlap(title,x.subject)+6*overlap(identity,x.subject)+3*overlap(purpose,x.purpose)+
   6*overlap(functional,x.features)+4*overlap(functional,x.tags)+3*overlap(goals,x.tags)+2*overlap(tech,x.tech)+
   2*Number(channels[r.plataforma]===channel)+Number(r.duracao_alvo_s===p.seconds);
  return {r,score};
 }).sort((a,b)=>b.score-a.score||a.r.id.localeCompare(b.r.id));
 const chosen=[];
 for(const {r} of ranked){
  if(chosen.some(x=>x.tecnica===r.tecnica))continue;
  if(chosen.filter(x=>x.nicho===r.nicho).length>=2)continue;
  chosen.push(r);
  if(chosen.length===3)break;
 }
 const match=h=>8*overlap(identity,h.terms)+overlap(goals,h.tags);
 const {x}=histories.slice().sort((a,b)=>match(b)-match(a))[0];
 return {version:versao,approved:calibration[approvedIndex].script,
  contrasts:chosen.map(r=>({id:r.id,motivation:r.motivacao,technique:r.tecnica,
   weak:r.exemplo_fraco.slice(0,-r.cta.length).trim(),strong:r.gancho+' '+r.argumento,
   why:r.justificativa.split('.')[0]})),
  avoid:{text:x.script,why:x.problem}};
}
const instruction=` Use gold apenas como referência editorial. Priorize o ritmo e a progressão de approved. As duplas são sintéticas. Weak elogia sem mostrar uma situação; strong liga uma escolha a um fato. Observe o erro em avoid. Não copie frases, produtos, características, destinos ou promessas. Antes de escrever, escolha o momento de uso mais reconhecível e o motivo que a prova sustenta. Troque a lista técnica por uma ação concreta que o comprador queira realizar. Se não houver prova de prazo, esforço, resultado ou autonomia, omita a alegação. Adapte à janela voice_target_s com pausas e números pronunciados, sem encher espaço.`;
// Rejeitar cópia do corpo mesmo com nova CTA, pontuação ou caixa.
const bodies=rows.flatMap(r=>[r.gancho+' '+r.argumento,r.exemplo_fraco.slice(0,-r.cta.length)])
 .concat([...calibration,...negative].map(x=>x.script.replace(/(clique na sacolinha|chame no direct|peça agora pelo whatsapp).*/i,''))).map(fold);
const hooks=new Set(rows.map(r=>fold(r.gancho)));
function copied(hook,body){
 const clean=fold(body);
 return hooks.has(fold(hook))||bodies.some(b=>clean.includes(b));
}
module.exports={validate,retrieve,instruction,copied,fold};

// A frase deve constar em um único fato citado, com natureza e vigência compatíveis.
// Não combinar trechos de fontes distintas para formar uma garantia.
const rules=[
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
