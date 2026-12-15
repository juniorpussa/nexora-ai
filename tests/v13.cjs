const test=require("node:test"), assert=require("node:assert/strict");
const N=require("../hidden-narration-engine"), E=require("../tools/export-v13.cjs");
const opts={engine:"v13",profile:"aida",v13:true,cta:"Clica agora na sacolinha!"};
const input={title:"Fone Bluetooth",brief:{platform:"tiktok",destination:"sacolinha",source:"manual simulado"},
  facts:{beneficios:["Atenda chamadas sem tirar o celular do bolso"],diferenciais:["Microfone integrado ao fone"]},evidence:["claim_support"]};
const plan=(params={})=>N.planNarration({...input,...params},10,opts);
const text=plan().script.text;
const finish=(d,t=text,o={})=>N.finalizeNarration(N.estimateWords(t,d,0),10,{...opts,...o});
for (const d of [8.92,7.7,11.4]) test("fala "+d,()=>{
  const f=finish(d); assert.equal(f.voiceFits,d<10);assert.equal(f.timing.voiceSec,d);
});
test("fonética",()=>assert.ok(finish(9.2,text.replace("Clica","CLIQUE")).voiceFits));
test("CTA ausente em janela válida",()=>assert.equal(finish(9.2,text.replace(opts.cta,"Veja o produto hoje")).timing.action,"retry_voice"));
test("verbo ausente",()=>assert.equal(finish(9.2,text.replace("Clica","Talvez")).timing.action,"review_asr"));
test("incerta",()=>assert.equal(finish(9.2,text,{uncertain:true}).timing.action,"review_asr"));
test("sem evidência",()=>assert.equal(plan({facts:{}}).script.status,"EVIDENCE_REQUIRED"));
test("sem preço ou promoção verificada",()=>assert.doesNotMatch(plan({listing:{discount:"35%"}}).script.text,/%|reais/));
test("promoção confirmada",()=>assert.match(plan({listing:{discount:"35%"},evidence:["claim_support","promotion_active"]}).script.text,/35%/));
test("utensílio",()=>assert.match(plan({title:"Garrafa térmica",facts:{diferenciais:["Tampa com trava de segurança"],beneficios:["Abra com uma mão enquanto segura a mochila"]}}).script.text,/Garrafa/));
for (const [platform,destination] of Object.entries({instagram:"direct",youtube:"descricao",facebook:"loja",whatsapp:"chat",site:"compra",tiktok:"carrinho"}))
  test(platform,()=>{const p=plan({brief:{...input.brief,platform,destination}});assert.ok(p.script.ok);assert.ok(p.script.text.endsWith(p.cta));assert.doesNotMatch(p.cta,/sacolinha/)});
const sub=finish(8.92).subtitles;
const position=boxes=>N.position(sub,"tiktok",[{start:0,end:10,boxes}],10);
test("desvio do produto e ASS",()=>{const s=position([[200,1190,800,1400]]);assert.ok(N.validateSubtitles(s,10).ok);assert.match(s.ass,/pos\(480,1080\)/)});
test("bloqueio sem espaço",()=>assert.throws(()=>position([[0,0,1080,1920]])));
test("fora da zona",()=>{const s=position([]);s.cues[0].yPx=1500;assert.ok(!N.validateSubtitles(s,10).ok)});
test("duplicada",()=>assert.ok(!N.validateSubtitles({...sub,cues:[sub.cues[0],...sub.cues]},10).ok));
for (const [peakDb,musicLUFS] of [[0,-24],[-2,-45]]) test("mix "+peakDb+" / "+musicLUFS,()=>assert.throws(()=>E.mixCheck({peakDb,voiceLUFS:-16,musicLUFS})));
const historic=require("../05_NEXORA_ffprobe.json");
test("histórico yuvj420p rejeitado",()=>assert.throws(()=>E.verify(historic)));
const mock=structuredClone(historic);mock.streams[0].pix_fmt="yuv420p";
test("contrato MP4 simulado",()=>{assert.equal(E.verify(mock).fps,30);assert.ok(E.profile("in","out").includes("libx264"))});
for(const [key,value] of [["width",720],["height",1280],["avg_frame_rate","24000/1001"],["codec_name","vp9"]])
  test("rejeita "+key,()=>{const m=structuredClone(mock);m.streams[0][key]=value;assert.throws(()=>E.verify(m))});
test("CFR por frame",()=>assert.throws(()=>E.verify(mock,[0,0.045].map(best_effort_timestamp_time=>({best_effort_timestamp_time})))));
test("base protegida contra sobrescrita",()=>assert.ok(E.profile("base","out").includes("-n")));
test("limite de tentativas",()=>assert.equal(N.planNarration(input,10,{...opts,rewrite:{attempt:3},measured:{voiceSec:11}}).script.status,"FAILED_TIMING"));
test("rota gratuita e falha de autenticação sem fornecedor",async()=>{
  const api=await import("../functions/api/hidden-narration.js"), original=global.fetch;
  const call=()=>api.onRequestPost({env:{SUPABASE_URL:"https://mock.invalid",SUPABASE_ANON_KEY:"mock"},
    request:new Request("https://mock.invalid",{method:"POST",headers:{Authorization:"Bearer mock"},body:JSON.stringify({...input,...opts,durationSec:10})})});
  try {
    global.fetch=async()=>{throw Error("offline")};assert.equal((await call()).status,503);
    global.fetch=async url=>{assert.match(url,/auth\/v1\/user$/);return Response.json({id:"mock"})};
    const result=await (await call()).json();assert.equal(result.charged,0);assert.equal(result.script.text,text);
  }finally{global.fetch=original}
});
test("hash divergente encerra montagem antes da rede",async()=>{
  const videoBlob=new Blob(["fixture sem mídia"]);
  const compose=require("../hidden-compose").NX_HV_COMPOSE.compose;
  await assert.rejects(compose({...opts,videoBlob,native:true,approvedHash:"0".repeat(64)}),/BASE_CHANGED/);
  assert.equal(await videoBlob.text(),"fixture sem mídia");
});
test("A/B com benefício preservado",()=>{
  assert.ok(plan().aida.alternatives.some(c=>c.hook!==plan().aida.hook && c.text.includes(input.facts.beneficios[0])));
});
