'use strict';
const assert=require('node:assert/strict');
global.fetch=()=>assert.fail('teste local');
const G=require('../v14/gold.cjs'),S=require('../v14/sales.cjs'),C=require('../v14/gold-comparison.cjs');
const {referencias:rows}=require('../v14/NEXORA_GOLD_COPY_V1.json');
const history=require('../v14/gold-history.json');
assert.equal(G.validate(rows).size,20);
for(const bad of [{id:rows[1].id},{motivacao:''},{tecnica:''},{nicho:rows[5].nicho},{plataforma:'?'},{duracao_alvo_s:11},{caracteres:0},{palavras:0},{exemplo_fraco:''},{exemplo_superior:''}]){
 assert.throws(()=>G.validate([{...rows[0],...bad},...rows.slice(1)]),/GOLD/);
}
assert.throws(()=>G.validate(rows.slice(1)),/GOLD_TOTAL/);
const platforms={'TikTok Shop':['tiktok_shop','sacolinha'],'Instagram Reels':['instagram_reels','direct'],WhatsApp:['whatsapp','chat'],Facebook:['facebook','loja'],'YouTube Shorts':['youtube_shorts','descricao']};
let count=0;
for(const row of rows){
 assert(G.copied(row.gancho,row.exemplo_superior));
 assert(G.copied('',row.exemplo_fraco.toUpperCase()));
 const [platform,destination]=platforms[row.plataforma];
 for(const duration of [10,15,20,30]){
  const product={title:row.produto,facts:[{id:'F1',key:'features',value:row.dados_fixture}]};
  const {input}=S.prepare({product,platform,destination,duration});
  const refs=G.retrieve(product,S.select({...product,seconds:duration,platform,fields:{}}),platform,destination);
  assert(input.gold.every(g=>g.motivation&&g.technique&&!g.strong&&!g.weak&&!g.id));
  assert(refs.length>=1&&refs.length<=2&&input.patterns.length<=2);
  assert.equal(new Set(refs.map(x=>x.id)).size,refs.length);
  assert(refs.some(x=>rows.find(y=>y.id===x.id).nicho===row.nicho),row.produto);
  assert.deepEqual(input.facts,[['F1','features',row.dados_fixture]]);
  assert.equal(new Set(refs.map(x=>x.weak)).size,refs.length);
  assert.equal(input.cta.includes('SACOLINHA'),platform==='tiktok_shop');
  assert(refs.every(x=>x.weak&&x.strong===rows.find(y=>y.id===x.id).exemplo_superior));
  count++;
 }
}
const badClaims=['Sem nenhum esforço','Garante resultados','Funciona o dia todo','Energia ilimitada','Resultado garantido','O melhor do mercado','Últimas unidades','Desconto imperdível'];
for(const text of badClaims)assert(G.claims(text,[{key:'title',value:text}]).length,text);
assert.equal(G.claims('Você trabalha o dia todo?',[]).length,0);
assert.equal(G.claims('Não garante resultados.',[]).length,0);
assert.equal(G.claims('A energia do treino depende de você.',[]).length,0);
assert.equal(G.claims('Funciona o dia todo',[{key:'specs',value:'Funciona o dia todo'}]).length,0);
assert(G.claims('Funciona o dia todo',[{key:'specs',value:'Não funciona o dia todo'}]).length);
assert(G.claims('Funciona o dia todo',[{key:'specs',value:'Funciona o dia todo apenas em modo econômico'}]).length);
assert(G.claims('Últimas unidades',[{key:'stock_fresh',value:'Últimas unidades'}],'2000-01-01').length);
assert.equal(G.claims('Últimas unidades',[{key:'stock_fresh',value:'Últimas unidades'}],'2099-01-01').length,0);
assert(G.copied('',history.calibration[0].script));
assert(S.estimate('300 g').seconds>S.estimate('sal').seconds);
assert(S.estimate('Fim! Começo.').seconds>S.estimate('Fim começo.').seconds);
for(const [i,x] of history.negative.entries()){
 const errors=G.claims(x.script,[]);
 assert(errors.length&&G.copied('',x.script));
 const seconds=S.estimate(x.script).seconds,target=[10,15,20][i];
 assert(seconds>target-.25||seconds<target*.88);
 console.log(x.product,seconds,errors);
}
const jobs=C.plan();
assert.equal(jobs.length,8);
assert.equal(new Set(jobs.map(j=>j.digest)).size,2);
for(const digest of new Set(jobs.map(j=>j.digest))){
 const group=jobs.filter(j=>j.digest===digest);
 assert.equal(new Set(group.map(j=>j.model)).size,4);
 assert.equal(new Set(group.map(j=>j.payload)).size,1);
 const {prompt,input}=JSON.parse(group[0].payload);
 assert(!rows.some(r=>r.produto===input.title));
 const bound=Buffer.byteLength(prompt+JSON.stringify(input))+1024;
 assert(bound<=8000);
 assert(!input.gold);console.log(input.title,'sem analogia forçada',bound);
}
const fake=Object.fromEntries(jobs.map(j=>[j.letter,{script:'fixture',refs:['F1']}]));
assert(C.blind(jobs,fake).every(x=>!('model' in x)&&x.rubric.length===20));
console.log(count,'combinações GOLD OK');
const catalog=[...new Set(jobs.map(j=>j.model))].map(id=>({id,supported_parameters:['reasoning','max_tokens','response_format'],pricing:{prompt:'0.000001',completion:'0.000002'}}));
assert.equal(C.quote(jobs,catalog).total,.082176);
assert.throws(()=>C.quote(jobs,[]),/TARIFA/);
assert.throws(()=>C.quote(jobs.slice(1),catalog),/MATRIZ/);
catalog[0].pricing.prompt='0.5';
assert.throws(()=>C.quote(jobs,catalog),/TETO/);
