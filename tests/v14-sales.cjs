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
const focused=process.argv.includes('--v3');
if(!focused){
const keys=new Set();
for(const [title,value] of products)for(const duration of [10,15,20,30])for(const [platform,destination] of Object.entries(channels)){
 const args={product:{title,facts:[{id:'F1',key:'features',value}]},duration,platform,destination,revision:'v1'};
 const {input,prompt,cacheKey}=S.prepare(args);
 assert.equal(input.duration,duration);
 assert(input.timing.words_including_cta[0]>duration*2&&input.timing.words_including_cta[1]<duration*4);
 assert.equal(input.cta.includes('SACOLINHA'),platform==='tiktok_shop');
 assert.equal(input.facts[0][0],'F1');
 assert.equal(input.patterns.length,2);
 assert.equal(new Set(input.patterns).size,2);
 assert(input.patterns.every(x=>typeof x==='string'&&x.length<100));
 assert(!input.patterns.some(x=>/preço|prazo|avaliações/.test(x)));
 assert(prompt.includes('AIDA')&&!prompt.includes('9,5')&&!input.schema);
 assert(!S.examples.some(x=>JSON.stringify(input).includes(x)));
 assert.equal(cacheKey,S.prepare(args).cacheKey);
 assert.notEqual(cacheKey,S.prepare({...args,revision:'v2'}).cacheKey);
 const alt=S.prepare({...args,variant:1});
 assert.notEqual(alt.cacheKey,cacheKey);
 assert.notEqual(alt.input.patterns[0],input.patterns[0]);
 keys.add(cacheKey);
}
assert.equal(keys.size,240);
assert.throws(()=>S.route('instagram','sacolinha'));
assert.throws(()=>S.route('tiktok','carrinho'));
assert.throws(()=>S.route('whatsapp','bio'));
}
const [title,value]=products[0],url='https://www.tiktok.com/view/product/1234567890';
const description='Integralmédica. '+value;
const page=Source.evidence(Source.normalize({title,description,images:['https://example.org/photo.jpg'],collected:new Date().toISOString()},url),title);
const s={title,url,page,stage:'importado',id:crypto.randomUUID(),revision:1,platform:'tiktok',destination:'sacolinha',
 images:[{file:'photo.jpg',original:'b'.repeat(64)}],base:{sec:10,duration:10,hash:'a'.repeat(64),frames:[{time:0,start:0,end:10,file:'frame.jpg'}]}};
const script={pattern:'N47',strategy:'P05',strategyReason:'meta e rotina de treino',complements:[],
 hook:'Você acorda cedo pra treinar?',interest:'Na hora de montar a rotina da semana, cuide também da suplementação com a Creatina Hardcore da Integralmédica:',
 desire:'cem por cento creatina monohidratada!',cta:P.cta('tiktok'),refs:[value]};
const copy={script:[script.hook,script.interest,script.desire,script.cta].join(' '),refs:['F1']};
let calls=0;
const solAnswer=copy=>({...copy,_receipt:{model:B.sol,id:'mock-sol',actual:0,fingerprint:'mock-only'}});
const ai={sol:async()=>solAnswer(copy),chat:async(model,task,input,files)=>{
 calls++;assert.equal(model,B.judge);assert.equal(S.version,'sales-3.0');
 assert.deepEqual(files,['photo.jpg','frame.jpg']);assert.equal(input.page.text,page.text);
 assert(!task.includes('P05')&&!task.includes('strategyAnalysis')&&!input.schema);
 return {matches:true,hasCommercialCaptions:false,observations:['embalagem'],frames:[{description:'produto em cena',boxes:[]}],
 facts:[{key:'features',value,origin:-1,evidence:description,classification:'fonte'}],
 _receipt:{model,id:'local-fixture',fingerprint:'fixture',actual:0}};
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
 assert.equal(state.sales.characters,copy.script.length);
 assert.equal(c.script,copy.script);
 assert.equal(c.c.pattern,'N47');
 assert(!state.productAnalysis.copy);
 assert.equal(c.model,'openai/gpt-6.2-sol');
 assert.equal(state.textReview.options[0].approved,false);
 assert(!state.productAnalysis.audit);
 assert(Math.abs(S.estimate(require('../v14/gold-history.json').calibration[0].script).seconds-9.51)<.1);
 assert.equal(state.sales.cost,0);assert.equal(state.sales.ms,null);
 // Fronteiras reais com respostas de teste identificadas, sem áudio ou renderização.
 const lib=S.original();
 assert.deepEqual([Object.keys(lib.categories).length,Object.keys(lib.templates).length,lib.angles.length,lib.styles.length],[14,17,10,28]);
 const d=S.direction(state.p);
 assert.equal(d.group,'suplementos');
 assert.equal(S.direction({...state.p,title:'Zyq-77',fields:{},facts:[]}).group,'universal');
 assert.notEqual(S.direction({...state.p,usedCopyAngles:[d.angle]}).angle,d.angle);
 assert(S.checkCopy({...state.p,previousScripts:[copy.script]},copy).errors.includes('gancho repetido'));
 const trace=state.sales.trace;
 assert.equal(trace.spoken,copy.script);
 assert.equal(trace.hash,trace.spokenHash);
 const divergent={...copy,script:copy.script.replace('Você','Voce  ')};
 assert(S.checkCopy(state.p,divergent).errors.includes('finalSpokenScript divergente'));
 const alternative=S.fallback(state.p,divergent,copy,'SIMULAÇÃO de divergência');
 assert.equal(alternative.original,divergent.script);
 assert.equal(alternative.status,'aguarda aprovação humana');
 assert.throws(()=>S.fallback(state.p,copy,divergent,'SIMULAÇÃO'),/FALLBACK/);
 const simulated=await F.advance(state,{index:0,confirm:true},{
  authenticate:async row=>assert.equal(P.verify(row),copy.script),
  speak:async (model,text)=>{assert.equal(text,trace.original);return {fixture:true,text}}
 });
 assert.equal(simulated.samples[0].text,copy.script);
 assert.equal(simulated.voiceProfile.speed,1.57);
 assert.equal(simulated.voiceProfile.emotion,'happy');
 assert.equal(simulated.voiceProfile.gender,'male');
 const renderer=require('../tools/post-132.cjs');
 assert.equal(require('../v14/mix.cjs').speechRate,1.1);
 assert.deepEqual(renderer.spokenWords('cem por cento',[{word:'100%',start:1,end:2}]),[{word:'cem por cento',start:1,end:2}]);
 assert.throws(()=>renderer.spokenWords('cem por cento',[{word:'90%'}]),/MISMATCH/);
 for(const seconds of [10,15,20,30]){
  const delivery=renderer.deliveryProfile({width:720,height:1280,fps:'24/1',cuts:[0,seconds]});
  const dst={v:{width:1080,height:1920,duration:seconds,avg_frame_rate:'30/1',codec_name:'h264',pix_fmt:'yuv420p'},pts:Array.from({length:seconds*30},(_,i)=>i/30)};
  assert.equal(delivery.fullHD,true);
  renderer.verify({v:{duration:seconds}},dst,delivery);
  dst.pts.pop();
  assert.throws(()=>renderer.verify({v:{duration:seconds}},dst,delivery),/FORMAT_CHANGED/);
 }
 const words=require('../hidden-narration-engine').estimateWords(simulated.script,9.5,.05);
 assert.equal(words.map(w=>w.word).join(' '),copy.script);
 const sub=require('../v14/captions.cjs').build(words,state.p.cta,'tiktok',state.scenes,10,{width:1080,height:1920,fps:30});
 assert.equal(sub.cues.filter(x=>x.kind==='cta').flatMap(c=>c.words.map(w=>w.word)).join(' '),state.p.cta);
 assert.equal(sub.events.flatMap(x=>x.lines.flat()).filter(w=>w.hl).length,words.length);
 const C=require('../v14/sales-comparison.cjs'),id=C.priority[0];
 const pricing=[{id,supported_parameters:['temperature','max_tokens','response_format'],pricing:{prompt:'0.0000001',completion:'0.0000004'}}];
 const pair=C.methodology(state,id,pricing,0.01);
 assert.equal(pair.jobs.length,2);
 assert.equal(pair.jobs[0].sourceHash,pair.jobs[1].sourceHash);
 assert(pair.jobs.every(j=>j.request.temperature===0.95&&j.request.model===id));
 assert.throws(()=>C.methodology(state,id,pricing,0),/ORÇAMENTO/);
 assert.throws(()=>C.methodology(state,id,[],1),/INDISPONÍVEL/);
 if(!focused){
 await assert.rejects(P.refine(state,ai),/RODADA/);
 for(const change of [{hook:'Conheça este produto incrível.'},{cta:'Compre agora!'},{refs:['X']},
  {interest:'Eu testei a Creatina Hardcore.'},{desire:'Resultado garantido!'},{desire:'Zero lactose!'},{desire:'Com frete grátis!'},{desire:'Bivolt!'},{desire:'Quinhentos gramas de creatina monohidratada!'},{desire:'mais '.repeat(70)}]){
  const v={...script,...change};
  const altered={script:[v.hook,v.interest,v.desire,v.cta].join(' '),refs:change.refs?['F99']:['F1']};
  assert(S.checkCopy(state.p,altered).errors.length,JSON.stringify(change));
 }
 }
 assert.equal(calls,1);
 const rejected=await F.advance(scenes,{confirm:true},{sol:async()=>solAnswer({...copy,script:copy.script.replace(script.desire,'Resultado garantido!')})});
 assert(rejected.candidates[0].reasons.length);
 assert.throws(()=>P.verify(rejected),/REPROVADO/);
 await assert.rejects(F.advance(rejected,{confirm:true,retry:true},ai),/RODADA/);
 const tampered=structuredClone(state);
 tampered.candidates[0].script+=' teste';
 assert.throws(()=>P.verify(tampered),/REPROVADO/);
 console.log(focused?'SIMULAÇÃO V3: fontes, histórico, fallback, bloqueio de revisão automática, voz simulada, legendas e orçamento OK':'240 cenários de entrada, 319 hashes e proteções adicionais, análise e Sol simulados sem correção automática, CTA, duração, integridade e bloqueios OK');
})().catch(e=>{console.error(e);process.exitCode=1});
