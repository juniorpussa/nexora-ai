"use strict";
// Hipóteses de compra para orientar perguntas. Nunca entram como fontes.
const motives={
 supplement:"escolher o que entra na suplementação",fitnessgear:"encaixar o treino no espaço disponível",
 tools:"terminar uma tarefa difícil",tech:"usar os aparelhos juntos",watch:"consultar as horas no uso diário",
 jewelry:"combinar uma peça com mais de um look",home:"simplificar uma tarefa doméstica",food:"escolher o que servir",
 fragrance:"escolher uma fragrância para a ocasião",apparel:"vestir-se para compromissos diferentes",
 pet:"facilitar o cuidado diário",baby:"ter o necessário à mão ao sair com o bebê",
 generic:"decidir se o produto serve para a tarefa desejada"
};
const routes=[
 [/organiza|divis[óo]ria|gaveta/i,"encontrar um item sem revirar a gaveta"],
 [/batom|maquiagem|beleza|cosm[ée]tico/i,"mudar o visual sem levar a nécessaire inteira"],
 [/automot|ve[ií]culo|carro|porta.malas/i,"resolver uma tarefa no carro"],
 [/cozinha|panela|processador de alimentos/i,"adiantar o preparo da refeição"]
];
const structures=[
 "interrompa com uma escolha real e resolva com uma prova",
 "mostre atrito, mecanismo e tarefa resolvida",
 "faça imaginar um uso desejado e mostre o detalhe que o permite",
 "compare valor nas condições verificadas da oferta",
 "aponte uma ação visível e explique o que muda",
 "responda à dúvida com evidência atribuível",
 "revele um detalhe e explique por que importa",
 "ligue a decisão ao prazo ou condição comprovada",
 "converse sobre uma situação reconhecível sem simular depoimento",
 "associe a cena à identidade de quem compra sem prometer resultado"
];
const lessons=["tarefa evitável → ação demonstrável","incômodo em contexto → preferência","decisão de fazer em casa → mecanismo","descoberta visível → uso em outra situação","dúvida antes de agir → detalhe que orienta"];
const family=id=>Math.floor((Number(id.slice(1))-1)/5);
function annotate(pattern){return {...pattern,angle:structures[family(pattern.id)]}}
function brief(p,patterns,niche){
 const facts=p.facts||[],by=k=>facts.filter(f=>f.key===k).map(f=>f.id);
 const source=[p.title,niche,...facts.filter(f=>["category","niche","uses"].includes(f.key)).map(f=>f.value)].join(" ");
 const goal=by("pain").length?"responder à dificuldade documentada em problem":routes.find(([r])=>r.test(source))?.[1]||motives[niche]||motives.generic;
 const tokens=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").match(/[a-z0-9]{4,}/g)||[];
 const interests=new Set(facts.filter(f=>["audience","pain","uses"].includes(f.key)).flatMap(f=>tokens(f.value)));
 const weights={benefits:6,differences:5,features:4,uses:3,ingredients:2,specs:2,materials:2,dimensions:2,quantity:1,weight:1};
 const ranked=facts.filter(f=>Object.hasOwn(weights,f.key)).map(f=>({f,score:weights[f.key]+(f.key!=="uses"&&tokens(f.value).some(w=>interests.has(w))?4:0)})).sort((a,b)=>b.score-a.score);
 const unique=new Set(),proof=[];
 for(const {f} of ranked){
  const key=tokens(f.value).join(" ")||f.value;
  if(!unique.has(key)){unique.add(key);proof.push(f.id)}
 }
 // Se houver contexto de uso, ele complementa a prova em vez de repetir atributos.
 const use=by("uses").find(id=>id!==proof[0]);
 if(use)proof.splice(1,0,...proof.splice(proof.indexOf(use),1));
 const families=new Set(),angles=[];
 for(const x of patterns.filter(x=>x.score!=null).sort((a,b)=>b.score-a.score)){
  const i=family(x.id);
  if(families.has(i))continue;
  families.add(i);angles.push([x.id,structures[i]]);
  if(angles.length===3)break;
 }
 // Creatify, video-ad-generator §1.6: variar a abertura mantendo a prova e a CTA.
 const hooks=[by("pain").length?"pergunta sobre o atrito documentado":"pergunta de escolha",
  by("uses").length?"ponto de vista no uso":"interpelação por preferência",
  by("demo_asset").length?"demonstração já visível":"quebra de expectativa sem promessa"];
 const words=3*p.seconds+2-p.cta.split(/\s+/).length,hook=Math.min(5,Math.floor(words*.18)),interest=Math.round(words*.35);
 return {hooks,product:p.title,audience:by("audience"),problem:by("pain"),use:by("uses"),hypothesis:goal,
  benefits:by("benefits"),lead:proof[0]||null,proof:proof.slice(0,p.seconds>=20?3:2),angles,
  beforeCTA:words,wordsAIDA:[hook,interest,words-hook-interest,p.cta.split(/\s+/).length],
  beats:{10:"uma escolha e sua consequência",15:"resolva uma dúvida de uso",20:"ligue a demonstração à objeção",30:"segundo uso comprovado e retorno ao gancho"}[p.seconds]};
}
module.exports={brief,annotate,lessons};
