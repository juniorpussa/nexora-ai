'use strict';
// Fixtures estruturais. A fala de teste é distinta da referência aprovada.
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const S=require('../v14/sales.cjs'),P=require('../v14/policy.cjs'),F=require('../v14/flow.cjs');
const B=require('../v14/budget.cjs'),Source=require('../v14/source.cjs');
global.fetch=()=>assert.fail('rede proibida');
for(const name of ['frozen','sales-protected'])execFileSync('sha256sum',['-c','--quiet','v14/'+name+'.sha256']);
assert.equal(S.catalogue.length,50);
assert.equal(S.examples.length,5);
assert.equal(new Set(S.rubric).size,20);
const products=[
 ['Creatina Hardcore','100% creatina monohidratada'],
 ['Escova secadora','secagem e modelagem'],
 ['Carregador portátil','reserva de energia'],
 ['Mini processador','tritura cebola'],
 ['Biquíni artesanal','crochê artesanal'],
 ['Zyq-77','encaixe hexagonal removível']
];
const channels={tiktok_shop:'sacolinha',tiktok:'bio',instagram_reels:'direct',instagram_stories:'bio',
 instagram:'direct',facebook:'loja',youtube_shorts:'descricao',youtube:'descricao',whatsapp:'chat',site:'compra'};
const keys=new Set();
for(const [title,value] of products)for(const duration of [10,15,20,30])for(const [platform,destination] of Object.entries(channels)){
 const args={product:{title,facts:[{id:'F1',key:'features',value}]},duration,platform,destination,revision:'v1'};
 const {input,prompt,cacheKey}=S.prepare(args);
 assert.equal(input.duration,duration);
 assert.deepEqual(input.timing.characters,[21*duration,25*duration]);
 assert.equal(input.cta.includes('SACOLINHA'),platform==='tiktok_shop');
 assert.equal(input.brief.lead,'F1');
 assert(input.patterns.length===3&&new Set(input.patterns.map(x=>x.technique)).size===3);
 assert(input.patterns.every(x=>x.reference&&x.lesson&&x.goal&&x.structure));
 assert(!input.patterns.some(x=>['4U','comparação factual','prova social verificável'].includes(x.technique)));
 assert(prompt.includes('AIDA')&&!prompt.includes('9,5')&&!input.schema.audit.scores);
 assert(!S.examples.some(x=>JSON.stringify(input).includes(x)));
 assert.equal(cacheKey,S.prepare(args).cacheKey);
 assert.notEqual(cacheKey,S.prepare({...args,revision:'v2'}).cacheKey);
 const alt=S.prepare({...args,variant:1});
 assert.notEqual(alt.cacheKey,cacheKey);
 assert.notEqual(alt.input.patterns[0].id,input.patterns[0].id);
 keys.add(cacheKey);
}
assert.equal(keys.size,240);
assert.throws(()=>S.route('instagram','sacolinha'));
assert.throws(()=>S.route('tiktok','carrinho'));
assert.throws(()=>S.route('whatsapp','bio'));
const [title,value]=products[0],url='https://www.tiktok.com/view/product/1234567890';
const description='Integralmédica. '+value;
const page=Source.evidence(Source.normalize({title,description,images:['https://example.org/photo.jpg'],collected:new Date().toISOString()},url),title);
const s={title,url,page,stage:'importado',id:crypto.randomUUID(),revision:1,platform:'tiktok',destination:'sacolinha',
 images:[{file:'photo.jpg',original:'b'.repeat(64)}],base:{sec:10,duration:10,hash:'a'.repeat(64),frames:[{time:0,start:0,end:10,file:'frame.jpg'}]}};
const script={pattern:'N47',strategy:'P05',strategyReason:'meta e rotina de treino',complements:[],
 hook:'Você acorda cedo pra treinar?',interest:'Na hora de montar a rotina da semana, cuide também da suplementação com a Creatina Hardcore da Integralmédica:',
 desire:'cem por cento creatina monohidratada!',cta:P.cta('tiktok'),refs:[value]};
const strategyAnalysis={audience:'pessoas que treinam',motivation:'evolução pessoal',criterion:'composição',argument:'rotina de treino',unknown:['preço']};
let calls=0;
const ai={chat:async(model,task,input,files)=>{
 calls++;assert.equal(model,B.judge);assert.equal(input.engine,S.version);
 assert.deepEqual(files,['photo.jpg','frame.jpg']);assert.equal(input.page.text,page.text);
 assert(input.patterns.some(x=>x.id===script.pattern));
 return {matches:true,hasCommercialCaptions:false,observations:['embalagem'],frames:[{description:'produto em cena',boxes:[]}],
 facts:[{key:'features',value,origin:-1,evidence:description,classification:'fonte'}],script,strategyAnalysis,
 audit:{grounded:true},_receipt:{model,id:'local-fixture',fingerprint:'fixture',actual:0}};
}};
(async()=>{
 const step=(state,extra={})=>F.advance(state,{confirm:true,...extra},ai);
 await assert.rejects(step({...s,pending:1}),/AGUARDE/);
 const product=await step(s);
 const scenes=await step(product,{selected:[0]});
 const state=await step(scenes);
 assert.equal(calls,1);
 const c=state.candidates[0];
 assert.deepEqual(c.reasons,[]);
 assert.equal(P.verify(state),c.script);
 assert.equal(state.sales.script,c.script);
 assert.equal(state.sales.characters,c.script.length);
 assert(Math.abs(S.estimate(require('../v14/gold-history.json').calibration[0].script).seconds-9.51)<.1);
 assert.equal(state.sales.cost,0);assert(Number.isFinite(state.sales.ms));
 await assert.rejects(P.refine(state,ai),/RODADA/);
 for(const change of [{hook:'Conheça este produto incrível.'},{cta:'Compre agora!'},{refs:['X']},
  {interest:'Eu testei a Creatina Hardcore.'},{desire:'Resultado garantido!'},{desire:'Zero lactose!'},{desire:'Com frete grátis!'},{desire:'Bivolt!'},{desire:'Quinhentos gramas de creatina monohidratada!'},{desire:'mais '.repeat(70)}]){
  assert(P.check(state.p,{...c.c,...change}).reasons.length,JSON.stringify(change));
 }
 assert.equal(calls,1);
 const bad=structuredClone(scenes);
 bad.productAnalysis.script.desire='Resultado garantido!';
 const rejected=await step(bad);
 assert(rejected.candidates[0].reasons.length);
 assert.throws(()=>P.verify(rejected),/REPROVADO/);
 let repairs=0;
 const repair={chat:async(model,task,input,files)=>{
  assert.deepEqual(files,[]);assert(input.previous.errors.length);
  assert(input.facts.some(row=>row[2]===value));
  repairs++;
  return {...scenes.productAnalysis,script:{...script,refs:['F1']},_receipt:{model,id:'fixture2',fingerprint:'second',actual:0}};
 }};
 const revised=await F.advance(rejected,{confirm:true,retry:true},repair);
 assert.equal(P.verify(revised),c.script);
 await assert.rejects(P.refine(revised,repair),/RODADA/);
 assert.equal(repairs,1);
 const tampered=structuredClone(revised);
 tampered.candidates[0].script+=' teste';
 assert.throws(()=>P.verify(tampered),/REPROVADO/);
 console.log('240 cenários de entrada, 319 hashes e proteções adicionais, uma chamada simulada e correção excepcional simulada, CTA, duração, integridade e bloqueios OK');
})().catch(e=>{console.error(e);process.exitCode=1});
