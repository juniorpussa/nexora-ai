'use strict';
const assert=require('node:assert/strict');
const S=require('../v14/sales.cjs'),R=require('../v14/sales-response.cjs'),C=require('../v14/sales-comparison.cjs');
const {durations}=require('../hidden-aida-engine').library;
global.fetch=()=>assert.fail('rede');
const catalog=Object.keys(R.profiles).map(id=>({id,supported_parameters:['reasoning','response_format','max_tokens'],pricing:{prompt:'0.000001',completion:'0.000002'}}));
const title='Perfume amadeirado',value='família olfativa amadeirada';
const p={title,fields:{},facts:[{id:'F1',key:'features',value}],evidence:[{key:'features',value,origin:-1,evidence:value}],
 seconds:10,pageHash:'fixture',platform:'tiktok',destination:'sacolinha',cta:S.route('tiktok','sacolinha').cta};
const state={p,page:{digest:'fixture'},scenes:[]};
const limits=new Set();
for(const {id} of catalog){
 const {jobs,total}=C.pair(state,id,catalog,1);
 assert(total>0);
 const a=jobs.find(x=>x.setting==='B'),b=jobs.find(x=>x.setting==='C');
 assert.equal(a.request.messages[0].content,b.request.messages[0].content);
 const {gold,...base}=JSON.parse(b.request.messages[1].content);
 assert.deepEqual(base,JSON.parse(a.request.messages[1].content));
 assert(gold.length>0&&gold.length<=2);
 assert.equal(a.request.reasoning.effort,'low');
 assert(!/P05|N\d\d|strategyAnalysis|hasCommercialCaptions|wordsAIDA|hookMaxWords|audit|strategyReason/.test(JSON.stringify(a.request)));
 assert(a.request.messages[0].content.length<1200);
 limits.add(a.request.max_tokens);
 const raw={model:id,usage:{cost:.0001,prompt_tokens:50,completion_tokens:80,completion_tokens_details:{reasoning_tokens:20}},
 choices:[{finish_reason:'stop',message:{content:JSON.stringify({script:'Gente, olha isso! '+title+' '+value+'. '+p.cta,refs:['F1']})}}]};
 const {blind,record}=C.review(a,raw,15,p);
 assert(!blind.model&&!blind.setting&&record.usage.visible===60);
 assert.deepEqual(blind.errors,['duração estimada']);
 for(const reason of ['length','content_filter','error',undefined]){
  const bad=structuredClone(raw);bad.choices[0].finish_reason=reason;
  assert.throws(()=>C.review(a,bad,15,p),/INTERROMPIDA/);
 }
 for(const content of ['{','{"script":"x"}','{"refs":["F1"],"script":"x"}','{"script":"x","refs":[]}','{"script":"x","refs":["F1"],"score":10}']){
  const bad=structuredClone(raw);bad.choices[0].message.content=content;
  assert.throws(()=>C.review(a,bad,15,p));
 }
 const bad=structuredClone(raw);bad.usage.cost=10;
 assert.throws(()=>C.review(a,bad,15,p),/RECIBO/);
 assert.throws(()=>C.pair(state,id,catalog,0),/ORÇAMENTO/);
 assert.throws(()=>C.pair(state,id,[],1),/PARÂMETROS/);
}
assert.equal(limits.size,4);
assert.throws(()=>C.pair({...state,loading:true},catalog[0].id,catalog,1),/DADOS/);
for(const seconds of [10,15,20,30]){
 const {input}=S.prepare({product:p,platform:p.platform,destination:p.destination,duration:seconds});
 assert.deepEqual(input.timing.voice_target_s,durations[seconds].voice_target_s);
 assert(!input.schema&&!input.photoCount&&!input.brief);
 for(const len of [2,seconds*2,seconds*4]){
  const copy={script:'Imagina! '+title+' '+value+' '+'exemplo '.repeat(len)+p.cta,refs:['F1']};
  const {stats,errors}=S.checkCopy({...p,seconds},copy),[lo,hi]=input.timing.voice_target_s;
  assert.equal(errors.includes('duração estimada'),stats.seconds<lo||stats.seconds>hi);
 }
}
for(const phrase of ['Sem nenhum esforço','Garante resultados','Energia ilimitada','Funciona o dia todo','Bivolt','Frete grátis','Nota certa na hora']){
 const result=S.checkCopy(p,{script:title+' '+value+'. '+phrase+'. '+p.cta,refs:['F1']});
 assert(result.errors.some(e=>/prova|promessa/.test(e)),phrase);
}
assert(S.checkCopy(p,{script:title+' '+value+' '+p.cta,refs:['F9']}).errors.includes('fonte ausente'));
console.log('V2: contratos, perfis, B/C, cegamento, orçamento, evidências, duração e interrupções OK');
const lite=C.priority[0],prices=[{id:lite,pricing:{prompt:'0.0000001',completion:'0.0000004'},supported_parameters:['temperature','max_tokens','response_format','structured_outputs']}];
const saved={...state,scenes:[{time:0,description:'fixture'}]};
const job=C.single(saved,prices,1);
assert.throws(()=>C.single(saved,prices,0),/ORÇAMENTO/);
assert.deepEqual(job.request.response_format.json_schema.schema.properties.refs.items.enum,['F1']);
assert.equal(job.request.temperature,0.95);
assert(job.request.max_tokens>450);
for(const refs of [['GC-01-01'],['F1','F1'],['F1','F2','F3','F4']])assert.throws(()=>R.validate({script:'fixture',refs}));
for(const phrase of ['dar aquele gás','Sem peso extra','para sua performance'])assert(require('../v14/gold.cjs').claims(phrase,[]).length);
assert.equal(S.canonical(p,'ABC! '+p.cta.toLowerCase().replace(/\.$/,'!')),'ABC! '+p.cta);
assert.equal(S.canonical(p,'ABC!'),'ABC!');
assert(require('../v14/gold.cjs').copied('Você não treina pra ficar no mesmo lugar!','abc'));
// SOL — uma única fala, sem transferir características dos cinco exemplos.
const sol=[{id:'openai/gpt-6.2-sol',pricing:{prompt:'0.000002',completion:'0.00001'},supported_parameters:['max_tokens','reasoning','response_format']}];
for(const seconds of [10,15,20,30])for(const [platform,destination] of [['tiktok','sacolinha'],['instagram','direct'],['facebook','loja'],['youtube','descricao']]){
 const cta=S.route(platform,destination).cta;
 const product={...p,seconds,platform,destination,cta};
 const job=C.solPlan(product,sol,1);
 assert(job.single&&job.request.reasoning.effort==='high'&&!job.request.provider.allow_fallbacks);
 const payload=JSON.parse(job.request.messages[1].content);
 assert(!('hypothesis' in payload)&&payload.gold.every(t=>typeof t==='string'));
 assert(S.editorial.length===6&&S.editorial.every(x=>job.request.messages[0].content.includes(x)));
 assert.throws(()=>C.solPlan(product,sol,0),/ORÇAMENTO/);
}
for(const value of ['300g','300 g','300 gramas','trezentos gramas']){
 const fact={id:'F1',value,key:'weight'};
 const w={...p,facts:[fact],evidence:[{...fact,origin:-1,evidence:value}]};
 for(const amount of ['300g','300 g','300 gramas','trezentos gramas','300 mg','400 g']){
  const errors=S.checkCopy(w,{script:'Imagine! '+p.title+' '+amount+'. '+p.cta,refs:['F1']}).errors;
  assert.equal(errors.includes('medida sem prova'),['300 mg','400 g'].includes(amount));
  if(!errors.includes('medida sem prova'))assert(!errors.includes('argumento sem detalhe rastreável'));
 }
}
console.log('Sol: 16 contextos e 24 verificações de medidas OK');
