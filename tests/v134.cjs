const test=require("node:test"),assert=require("node:assert/strict");
const C=require("../commercial-134"),G=require("../gates-134.cjs"),W=require("../workflow-134.cjs"),N=require("../hidden-narration-engine");
const base="a".repeat(64),title="Fone Azul",scene="Close no microfone integrado",feature="Microfone integrado";
function fixture(){
 return {base,id:"sku-a",revision:1,duration:10,seconds:10,state:C.phases[2],pending:0,
  sources:[C.source("link",{title,images:["https://test.invalid/img?token=omit"],brand:"Azul",audience:"Ciclistas"}),
    C.source("prints",{specsSummary:feature,imagesRead:1}),C.source("manual",{scene})],
  review:{id:"sku-a",revision:1,base,source:"manual fictício",confirmed:true,scene,title,accepted:[feature],platform:"tiktok",destination:"sacolinha",destinationVerified:true}};
}
const p=C.analyze(fixture()),cta=p.cta;
const rows=["Chamaram você?","Celular na mochila?","Mãos ocupadas?"].map((hook,i)=>({hook,strategy:"P05",
 body:["Com o Fone Azul e microfone integrado você atende a chamada sem tirar o celular do bolso.","O Fone Azul traz microfone integrado para suas chamadas.","Com o microfone integrado do Fone Azul, fale pelo fone."][i],refs:["F1"],cta}));
const reviews=rows.map((_,index)=>({index,supported:true,sceneMatch:true,compliant:true,findings:G.criteria.map(criterion=>({criterion,score:index===1&&criterion==="CTA"?7:8,why:"fixture de contrato, sem nota real"}))}));
const mock=async messages=>messages[0].content.includes("Audite cada")?reviews:rows;
const db=()=>({row:{copy_allowance:2,voice_allowance:1},async save(workflow,k){if(k)assert.ok(this.row[k]-->0);this.row.workflow=workflow}});
async function ready(){
 const d=db(),s=await W.transition(d,{action:"prepare",input:fixture()});
 const req=(action,data={})=>W.transition(d,{action,hash:s.hash,...data},mock);
 const r=await req("write",{consent:true});
 return {d,s,req,r};
}
const narration=(script,duration=8.92)=>({words:N.estimateWords(script,duration,0),duration,source:"whisper",sha256:"b".repeat(64),peakDb:-3,
 review:Object.fromEntries(["clarity","pronunciation","energy","naturalness","rhythm","noCuts","cta","balance"].map(k=>[k,8]))});
test("01 extração em andamento",()=>assert.throws(()=>C.analyze({...fixture(),pending:1}),/INCOMPLETE/));
test("02 fontes e proveniência",()=>{assert.equal(p.facts[0].origin,"prints");assert.equal(p.fields.brand.entries[0].value,"Azul");assert.ok(!JSON.stringify(p).includes("token="))});
test("03 ficha parcial sem descrição",()=>assert.ok(!p.fields.description.available&&p.strategies.includes("P05")));
test("04 título sem fatos",()=>{let b=fixture();b.review.accepted=[];assert.throws(()=>C.analyze(b),/INSUFFICIENT/)});
test("05 falha de importação",()=>{let t=C.tracker();t.finish(t.start("link"),null);assert.equal(t.snapshot().state,"Falha de importação")});
test("06 troca rejeita resposta antiga",()=>{let t=C.tracker(),x=t.start("link");t.reset();assert.equal(t.finish(x,{title}),false);assert.equal(t.snapshot().sources.length,0)});
test("07 prints enviados ao escritor e auditor",async()=>{
 let calls=0;await G.round(p,[],async m=>{const b=JSON.parse(m[1].content);assert.equal(b.context.facts[0].value,feature);assert.equal(b.context.fields.audience.entries[0].value,"Ciclistas");return calls++?reviews:rows});assert.equal(calls,2)
});
test("08 fontes contraditórias",()=>{let b=fixture();b.sources.push(C.source("photo",{brand:"Outra"}));assert.throws(()=>C.analyze(b),/CONFLICT/)});
test("09 sem preço",()=>assert.ok(!p.strategies.includes("P01")));
test("10 desconto desatualizado",()=>{let b=fixture();b.sources.push(C.source("photo",{discount:"10%"}));assert.ok(!C.analyze(b).strategies.includes("P01"))});
test("11 restrições",()=>{let b=fixture();b.sources.push(C.source("photo",{restrictions:["não molhar"]}));assert.throws(()=>C.analyze(b),/POLICY/)});
test("12 pedido sem análise",async()=>assert.rejects(W.transition(db(),{action:"write",stage:"ready"}),/CONTEXT/));
test("13 reprovação não admite voz",async()=>{const {req,r}=await ready();assert.ok(!r.rows[1].eligible);await assert.rejects(req("approve",{index:1,confirm:true,script:r.rows[1].script}),/REJECTED/);await assert.rejects(req("reserveVoice",{consent:true}),/NOT_APPROVED/)});
test("14 legenda exige aprovação da voz",()=>assert.throws(()=>G.captions({stage:"approved"},[]),/VOICE/));
const script=[rows[0].hook,rows[0].body,cta].join(" ");
test("15 CTA incompleta",()=>{const v=narration(script);v.words.pop();assert.throws(()=>G.speech(p,script,v),/ASR|ABSENT/)});
test("16 áudio longo",()=>assert.throws(()=>G.speech(p,script,narration(script,10.2)),/DURATION/));
test("17 sem faixa segura",()=>assert.throws(()=>G.captions({stage:"voice-approved",context:p,words:narration(script).words},[{start:0,end:10,boxes:[[0,0,1080,1920]]}]),/SAFE/));
test("18 rotas visuais intactas",async()=>{for(const action of ["submit_clip","submit_scene","submit_music","veo_director","triage_product_photos"])assert.equal(await W.guard({request:new Request("https://x/api/generate",{method:"POST",body:JSON.stringify({action})}),next:()=>action}),action)});
test("19 aliases e perfil antigo não burlam servidor",async()=>{
 for(const action of ["submit_tts","voice","tts","script","narration_script","gerar_roteiro","generate_script","hidden-narration"]){
  const path=action==="hidden-narration"?action:"generate";
  const response=await W.guard({request:new Request("https://x/api/"+path,{method:"POST",body:JSON.stringify({mode:action,approved:true})}),next:()=>assert.fail()});
  assert.equal(response.status,409)
 }
});
test("20 hash e texto imutáveis",async()=>{const {req}=await ready();await assert.rejects(req("approve",{index:0,script:"troca",confirm:true}),/REJECTED/);await assert.rejects(req("approve",{hash:"troca"}),/CONTEXT/)});
test("21 fala de 8,92 e CTA fonética",()=>{let v=narration(script);v.words.at(-4).word="Clique";assert.equal(G.speech(p,script,v).at(-1).end,8.92)});
test("22 sem nota humana ou clipping",()=>{for(const patch of [{review:{}},{peakDb:0},{uncertain:true},{words:[]}])assert.throws(()=>G.speech(p,script,{...narration(script),...patch}))});
test("23 quatro durações",()=>{for(const n of [10,15,20,30])assert.equal(C.analyze({...fixture(),seconds:n,duration:n}).words[0],2*n)});
test("24 sem repetições pagas",async()=>{const {req}=await ready();await req("write",{consent:true});await assert.rejects(req("write",{consent:true}),/LIMIT/)});
test("25 aprovação e montagem desacoplada",async()=>{
 const {req,r}=await ready();await req("approve",{index:0,script:r.rows[0].script,confirm:true});await req("reserveVoice",{text:script,consent:true});
 await assert.rejects(req("reserveVoice",{text:script,consent:true}),/NOT_APPROVED/);
 await req("reviewVoice",{confirm:true,voice:narration(script)});
 const o=await req("captions",{scenes:[{start:0,end:10,boxes:[]}]});assert.equal(o.stage,"audit-pending");assert.match(o.ass,/Dialogue/);
});
test("26 outros nichos e destinos",()=>{
 for(const [name,f,platform,destination] of [["Garrafa térmica","Tampa com trava","instagram","direct"],["Bolsa de couro","Alça ajustável","whatsapp","chat"],["Chave de catraca","Cabo emborrachado","youtube","descricao"]]){
 const b=fixture();b.sources=[C.source("manual",{title:name,features:f,scene:f})];Object.assign(b.review,{title:name,accepted:[f],scene:f,platform,destination});
 const c=C.analyze(b);assert.equal(c.facts[0].value,f);assert.doesNotMatch(c.cta,/sacolinha/)}
});
test("27 Creatina apenas pelo nome não é liberada",()=>{const b=fixture();b.sources=[C.source("manual",{title:"Creatina Hardcore",scene})];b.review.title="Creatina Hardcore";assert.throws(()=>C.analyze(b),/INSUFFICIENT/)});
test("28 nenhuma nota compensa outra",async()=>{let {r}=await ready();assert.ok(r.rows[0].eligible);assert.ok(!r.rows[1].eligible);assert.deepEqual(r.rows[1].errors,["CTA"])});
test("29 produto trocado revoga hash",async()=>{const {d,req}=await ready();let b=fixture();b.id=b.review.id="outra";await W.transition(d,{action:"prepare",input:b});await assert.rejects(req("approve"),/CONTEXT/)});
test("30 rejeição factual mesmo com notas altas",async()=>{const a=structuredClone(reviews);a[0].supported=false;let i=0;assert.ok(!(await G.round(p,[],async()=>i++?a:rows))[0].eligible)});
