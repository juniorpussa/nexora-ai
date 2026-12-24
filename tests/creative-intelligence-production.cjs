const test=require("node:test"),assert=require("node:assert/strict");
const UID="11111111-1111-1111-1111-111111111111";
const RUN="12345678-1234-1234-1234-123456789abc";
const PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const env={CREATIVE_STUDIO_ENABLED:"1",SUPABASE_URL:"https://db.example",SUPABASE_ANON_KEY:"anon",SUPABASE_SERVICE_ROLE_KEY:"secret",FAL_KEY:"test-secret",OPENROUTER_API_KEY:"or-test",STUDIO_USD_BUDGET:"1",STUDIO_USD_PER_RUN:"0.3"};
const base={formats:["9:16"],quality:"premium",runId:RUN};
const generate={...base,action:"creative-generate",fmt:"9:16",stepKey:RUN+"_0",authorizedUsd:.25,refDataUrl:PNG,brief:"Fone de ouvido laranja",product:{name:"Fone laranja",niche:"eletrônicos"}};
const json=(o,status=200,headers={})=>new Response(JSON.stringify(o),{status,headers:{"Content-Type":"application/json",...headers}});
let rows=[],calls=[],copyCalls=[],copyMode="ok",failure=false,ledgerBroken=false,admin=true,diagnosticReads=[],historyMode="match",balance=0,rpcLog=[],rpcDown=false;
const realFetch=global.fetch;
test.before(()=>{global.fetch=async(url,options={})=>{
  const u=new URL(url),method=options.method||"GET";
  if(u.pathname==="/auth/v1/user")return json({id:UID,email:"admin@example.test"});
  if(u.pathname==="/rest/v1/profiles")return json([{is_admin:admin,credits:balance}]);
  if(u.pathname==="/rest/v1/rpc/deduct_credits"||u.pathname==="/rest/v1/rpc/add_credits"){
    const b=JSON.parse(options.body),debit=u.pathname.endsWith("deduct_credits");rpcLog.push({op:debit?"debit":"refund",amount:b.p_amount,ref:b.p_reference_id});
    if(rpcDown)return json({},500);
    if(debit){if(balance<b.p_amount)return json([{ok:false,new_balance:balance}]);balance-=b.p_amount;return json([{ok:true,new_balance:balance}]);}
    balance+=b.p_amount;return json([{ok:true,new_balance:balance}]);
  }
  if(u.hostname==="db.example"&&u.pathname==="/rest/v1/nx_studio_ledger"){
    if(method==="GET"){if(u.searchParams.get("status")==="eq.failed"){const matching=rows.filter(x=>x.status==="failed").slice(-1);return json(matching.map(x=>({...x,created_at:new Date(Date.now()-30000).toISOString()})));}if(ledgerBroken)return json(rows);return json(rows,200,{"content-range":rows.length?"0-"+(rows.length-1)+"/"+rows.length:"*/0"});}
    if(method==="POST"){const data=JSON.parse(options.body);
      if(rows.some(x=>x.step_key===data.step_key&&x.user_id===data.user_id))return json({},409);
      const row={id:rows.length+1,...data};rows.push(row);return json([row],201);}
    const id=Number(u.searchParams.get("id").split(".")[1]);
    if(method==="PATCH"){Object.assign(rows.find(r=>r.id===id),JSON.parse(options.body));return json({});}
    if(method==="DELETE"){rows=rows.filter(r=>r.id!==id);return json({});}
  }
  if(u.hostname==="api.fal.ai"){
    diagnosticReads.push({url,method});assert.equal(method,"GET");
    if(u.pathname==="/v1/account/billing")return json({credits:{current_balance:1,currency:"USD"},username:"not-for-client"});
    if(u.pathname==="/v1/models/requests/by-endpoint"){
      const endpoint=u.searchParams.get("endpoint_id");assert(["blackforestlabs/flux-3/edit-image","fal-ai/nano-banana-2/edit","openai/gpt-image-2/edit"].includes(endpoint));
      const item={request_id:"44444444-4444-4444-4444-444444444444",endpoint_id:endpoint,sent_at:new Date(Date.now()-28000).toISOString(),status_code:422,json_input:{prompt:"not-for-client"}};
      if(historyMode==="denied")return json({},403);
      return json({items:historyMode==="ambiguous"?[item,item]:[item],has_more:false});
    }
  }
  if(u.hostname==="queue.fal.run"){diagnosticReads.push({url,method});assert.equal(method,"GET");assert.match(u.pathname,/^\/(blackforestlabs\/flux-3|fal-ai\/nano-banana-2|openai\/gpt-image-2)\/requests\//);return json({detail:[{type:"content_policy_violation",input:"never-return-this"}]},422);}
  if(u.hostname==="openrouter.ai"){
    const b=JSON.parse(options.body);copyCalls.push(b);
    if(copyMode==="http")return json({error:"x"},500);
    const content=copyMode==="bad"?"```json\n{\"headline\":\"Só R$ 19,90 hoje\",\"cta\":\"Clique no link\"}\n```":"```json\n{\"headline\":\"Seu som, do seu jeito\",\"subheadline\":\"Graves fortes e conforto o dia todo.\",\"caption\":\"Almofada macia\",\"cta\":\"Conheça agora\"}\n```";
    return json({choices:[{message:{content}}]});
  }
  if(u.hostname==="fal.run"){calls.push({url,body:JSON.parse(options.body)});return failure?json({detail:[{type:"content_policy_violation"}]},422):json({images:[{url:PNG}]});}
  throw Error("Unexpected request "+url);
};});
test.after(()=>{global.fetch=realFetch;});
async function post(body,paid=true,extra={},auth=true){
  const {onRequestPost}=await import("../functions/api/creative-intelligence.js");
  const response=await onRequestPost({request:new Request("https://app.example/api/creative-intelligence",{method:"POST",headers:{"content-type":"application/json",...(auth?{authorization:"Bearer test"}:{}),...(paid?{"x-nx-intent":"user"}:{})},body:JSON.stringify(body)}),env:{...env,ADMIN_USER_IDS:admin?UID:"",...extra}});
  return {status:response.status,data:await response.json()};
}
test("exact export sizes, price presets and a text-free scene prompt with the exact reference",async()=>{
  const c=await import("../creative-intelligence.mjs"), fmts=Object.keys(c.FORMATS);
  assert.deepEqual(c.FORMATS,{"9:16":[1080,1920],"4:5":[1080,1350],"1:1":[1080,1080],"16:9":[1920,1080]});
  assert.equal(c.MODEL,"openai/gpt-image-2/edit");
  assert.equal(c.specification(fmts,"economica").totalUsd,.28);
  assert.equal(c.specification(fmts,"premium").totalUsd,1);
  assert.equal(c.specification(["9:16","9:16"],"premium"),null);
  for(const f of fmts){
    const [gw,gh]=c.GEN_SIZES[f],[w,h]=c.FORMATS[f];
    assert.equal(gw%16,0);assert.equal(gh%16,0);assert(Math.abs(gw/gh-w/h)<1e-3,f+" ratio");
    const p=c.providerPayload({format:f,quality:"premium",reference:PNG,brief:"black",product:{name:"Tênis X"},texts:{headline:"Pisada de campeão",subheadline:"Conforto que acompanha você",cta:"Garanta o seu"},inset:true});
    assert.deepEqual(p.image_size,{width:gw,height:gh});assert.deepEqual(p.image_urls,[PNG]);assert.equal(p.quality,"high");assert.equal(p.num_images,1);assert.equal(p.background,"opaque");assert.equal(p.sync_mode,true);
    assert.equal(p.aspect_ratio,undefined);assert.equal(p.resolution,undefined);
    assert.match(p.prompt,/Sony A7 IV/);assert.match(p.prompt,/85mm f\/1\.4/);assert.match(p.prompt,/never floats/);assert.match(p.prompt,/Tênis X/);
    assert.match(p.prompt,/Pisada de campeão/);assert.match(p.prompt,/Conforto que acompanha você/);assert.match(p.prompt,/Garanta o seu/);assert.match(p.prompt,/INSET: include/);assert.match(p.prompt,/Brazilian Portuguese/);
    assert(!/whatsapp|link na bio|NO TEXT/i.test(p.prompt),"native poster: no contact button, no text-free instruction");
  }
  assert.equal(c.providerPayload({format:"1:1",quality:"economica",reference:PNG}).quality,"medium");
});
test("authentication and paid consent are mandatory",async()=>{
  assert.equal((await post(generate,false)).status,412);
  assert.equal((await post(generate,true,{},false)).status,401);
  assert.equal(calls.length,0);
});
test("free quote and old dangerous probe blocked",async()=>{
  const r=await post({...base,action:"creative-quote"},false);
  assert.equal(r.status,200);assert.equal(r.data.quote.totalUsd,.25);assert.equal(r.data.charged,0);
  assert.equal((await post({action:"probe"},false)).status,400);assert.equal(calls.length,0);
});
test("server limits, explicit max, and broken ledger block before provider",async()=>{
  // no artificial pool ceiling for administrators: a tiny/missing env budget must not block the first generation
  assert.equal((await post({...base,action:"creative-quote"},false,{STUDIO_USD_BUDGET:"0.05"})).status,200);
  assert.equal((await post({...generate,authorizedUsd:.07})).status,412);
  assert.equal((await post({...generate,stepKey:"arbitrary"})).status,400);
  ledgerBroken=true;assert.equal((await post(generate)).status,503);ledgerBroken=false;
  assert.equal(calls.length,0);
});
test("valid generation uses one request; duplicate cannot charge again",async()=>{
  const r=await post(generate);
  assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.imageDataUrl,PNG);
  assert.equal(r.data.manualReviewRequired,true);assert.equal(r.data.chargedKind,"estimated_public_table");
  assert.equal(calls.length,1);assert.equal(calls[0].url,"https://fal.run/openai/gpt-image-2/edit");assert.deepEqual(calls[0].body.image_size,{width:1008,height:1792});assert.equal(r.data.nativePoster,true);
  assert.equal(rows[0].status,"done");
  assert.notEqual((await post(generate)).status,200);assert.equal(calls.length,1);
});
test("ambiguous failure preserves reservation without retry",async()=>{
  failure=true;const runId="22345678-1234-1234-1234-123456789abc";
  const r=await post({...generate,runId,stepKey:runId+"_0"});
  assert.equal(r.status,502);assert.equal(r.data.charged,.25);assert.equal(r.data.retryAutomatically,false);assert.equal(r.data.errorType,"content_policy_violation");assert.equal(rows[1].status,"failed");assert.equal(calls.length,2);
});

test("status verifies the account and budget without a provider call, while non-admins are denied",async()=>{
  const prior=calls.length;
  const status=await post({action:"creative-status"},false);
  assert.equal(status.status,200);assert.equal(status.data.email,"admin@example.test");assert.equal(status.data.ready,true);
  const disabled=await post({action:"creative-status"},false,{CREATIVE_STUDIO_ENABLED:"0"});
  assert.equal(disabled.data.ready,false);assert.equal(disabled.data.code,"STUDIO_DISABLED");
  const noBudget=await post({action:"creative-status"},false,{STUDIO_USD_BUDGET:""});assert.equal(noBudget.data.ready,true);
  admin=false;assert.equal((await post({action:"creative-diagnostic"},false)).status,403);admin=true;
  assert.equal(calls.length,prior);
});

test("diagnostics read matching previous failure without generating or exposing raw account/image payloads",async()=>{
  const before=calls.length;
  const r=await post({action:"creative-diagnostic"},false);
  assert.equal(r.status,200);assert.equal(r.data.charged,0);
  assert.equal(r.data.diagnostic.model,"openai/gpt-image-2/edit");assert.equal(r.data.diagnostic.state,"matched_by_time");assert.equal(r.data.diagnostic.providerStatus,422);
  assert.equal(r.data.diagnostic.errorType,"content_policy_violation");
  assert.equal(r.data.diagnostic.billingState,"available");
  assert.equal(calls.length,before);assert.equal(diagnosticReads.length,3);
  assert(!JSON.stringify(r.data).includes("not-for-client"));assert(!JSON.stringify(r.data).includes("never-return-this"));
  admin=false;
  assert.equal((await post({action:"creative-diagnostic"},false)).status,403);
  admin=true;
  assert.equal(diagnosticReads.length,3);
});
test("failed or ambiguous history never invents a provider status or triggers inference",async()=>{
  const before=calls.length;
  historyMode="denied";
  const den=await post({action:"creative-diagnostic"},false);assert.equal(den.data.diagnostic.state,"history_unavailable");assert.equal(den.data.diagnostic.providerStatus,null);
  historyMode="ambiguous";
  const amb=await post({action:"creative-diagnostic"},false);assert.equal(amb.data.diagnostic.state,"ambiguous");assert.equal(amb.data.diagnostic.providerStatus,null);
  assert.equal(calls.length,before);historyMode="match";
});

test("historical FLUX policy rejection remains visible without another request; its estimate still counts",async()=>{
  rows=[{id:1,user_id:UID,run_id:"old-run",step_key:"old-run_0",kind:"backdrop",model:"blackforestlabs/flux-3/edit-image",usd_est:.10,status:"failed"}];
  const before=calls.length;
  const r=await post({action:"creative-diagnostic"},false);
  assert.equal(r.data.diagnostic.model,"blackforestlabs/flux-3/edit-image");
  assert.equal(r.data.diagnostic.errorType,"content_policy_violation");
  const premium=await post({...base,action:"creative-quote"},false,{STUDIO_USD_BUDGET:"0.40"});
  assert.equal(premium.data.quote.totalUsd,.25);
  const tooMuch=await post({...base,action:"creative-quote",formats:["9:16","4:5"]},false,{STUDIO_USD_BUDGET:"0.40"});
  assert.equal(tooMuch.status,200);
  assert.equal(calls.length,before);
  assert.equal(rows[0].usd_est,.10);
});

test("AI copy: paid-intent gate, fixed reservation, rule filter and no image sent",async()=>{
  const runId="32345678-1234-1234-1234-123456789abc";
  const body={action:"creative-copy",runId,copyKey:runId+"_copy_1",product:{name:"Fone laranja",niche:"eletrônicos"}};
  const g=calls.length;
  assert.equal((await post(body,false)).status,412);assert.equal(copyCalls.length,0);
  const ok=await post(body);
  assert.equal(ok.status,200,JSON.stringify(ok.data));assert.equal(ok.data.copy.headline,"Seu som, do seu jeito");assert.equal(ok.data.charged,.01);
  assert.equal(copyCalls.length,1);assert(!JSON.stringify(copyCalls[0]).includes("data:image"));assert.equal(calls.length,g);
  assert.equal(rows.find(r=>r.step_key===runId+"_copy_1").status,"done");
  assert.notEqual((await post(body)).status,200);assert.equal(copyCalls.length,1);
  copyMode="bad";const bad=await post({...body,copyKey:runId+"_copy_2"});
  assert.equal(bad.status,502);assert.equal(bad.data.code,"COPY_INVALIDA");assert.equal(bad.data.charged,.01);
  copyMode="http";const http=await post({...body,copyKey:runId+"_copy_3"});
  assert.equal(http.status,502);assert.equal(http.data.charged,0);assert.equal(rows.find(r=>r.step_key===runId+"_copy_3").status,"void");
  copyMode="ok";
  assert.equal((await post({...body,copyKey:"x"})).status,400);
  assert.equal((await post({...body,product:{}})).status,400);
  assert.equal((await post(body,true,{OPENROUTER_API_KEY:""})).status,503);
});
test("copy rules and local fallback",async()=>{
  const c=await import("../creative-intelligence.mjs");
  assert.equal(c.sanitizeCopy({headline:"Leve por R$ 10",cta:"Compre"}),null);
  assert.equal(c.sanitizeCopy({headline:"Veja agora",cta:"Clique no carrinho"}),null);
  assert.equal(c.sanitizeCopy({headline:"Ok",cta:"Veja no link abaixo"}),null);
  assert.equal(c.sanitizeCopy({headline:"Ok"}),null);
  const good=c.sanitizeCopy({headline:"H".repeat(200),subheadline:"s",caption:"c",cta:"Conheça agora"});
  assert.equal(good.headline.length,70);
  const l=c.localCopy({name:"Relógio Prime"});assert.match(l.headline,/Relógio Prime/);assert.equal(c.copyIssue(l.cta),"");
});
test("native poster: no Canvas text renderer remains and retext edits only the typography",async()=>{
  const fs=require("node:fs"),read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
  assert(!fs.existsSync(require.resolve("../creative-intelligence.mjs").replace("creative-intelligence.mjs","creative-intelligence-canvas.mjs")),"canvas compositor removed");
  const ui=read("creative-intelligence-ui.mjs"),html=read("creative-intelligence.html");
  assert(!/drawCreative|fillText|strokeText|quadraticCurveTo|loadEditorialFonts/.test(ui),"UI draws no text/shapes");
  assert(/Gerar Criativo Agora/.test(html+ui)&&/Atualizar Texto na Arte/.test(html+ui)&&/Baixar PNG Full HD/.test(html));
  for(const f of [html,ui]) assert(/\?v=\d+/.test(f),"cache-busting ?v=");
  const c=await import("../creative-intelligence.mjs");
  const rp=c.retextPayload({format:"9:16",quality:"premium",image:PNG,texts:{headline:"Novo título",cta:"Compre já"}});
  assert.deepEqual(rp.image_urls,[PNG]);assert.deepEqual(rp.image_size,{width:1008,height:1792});
  assert.match(rp.prompt,/Change ONLY the typography/);assert.match(rp.prompt,/Novo título/);assert.match(rp.prompt,/Compre já/);
});
test("retext: paid-intent, forbidden text and one provider call on the generated image",async()=>{
  const runId="42345678-1234-1234-1234-123456789abc";
  const rt={action:"creative-retext",quality:"premium",fmt:"9:16",runId,stepKey:runId+"_rt",authorizedUsd:.25,imageDataUrl:PNG,texts:{headline:"Novo título",subheadline:"",cta:"Compre já"}};
  const before=calls.length;
  assert.equal((await post(rt,false)).status,412);
  assert.equal((await post({...rt,texts:{headline:"Só hoje R$ 9,90",cta:"x"}})).status,400);
  assert.equal((await post({...rt,authorizedUsd:.07})).status,412);
  assert.equal(calls.length,before);
  failure=false;const ok=await post(rt);
  assert.equal(ok.status,200,JSON.stringify(ok.data));assert.equal(calls.length,before+1);
  assert.equal(calls[calls.length-1].url,"https://fal.run/openai/gpt-image-2/edit");
  assert.deepEqual(calls[calls.length-1].body.image_urls,[PNG]);assert.match(calls[calls.length-1].body.prompt,/Change ONLY the typography/);
  assert.notEqual((await post(rt)).status,200);assert.equal(calls.length,before+1);
});

test("bridge infers the niche locally from the product name (read-only, no network)",()=>{
  const {inferNiche}=require("../creative-intelligence-bridge.js");
  const cases={"Biquíni Cortininha Floral":"moda praia","Tênis Esportivo Masculino":"calçados","Perfume Árabe 100ml":"perfumaria","Whey Protein 900g":"suplementos e fitness","Air Fryer 5L":"cozinha","Coleira Pet Ajustável":"pet","Fone Bluetooth Gamer":"eletrônicos"};
  for(const [name,niche] of Object.entries(cases)) assert.equal(inferNiche(name),niche,name);
  assert.equal(inferNiche("Produto Qualquer"),"");assert.equal(inferNiche(""),"");assert.equal(inferNiche(null),"");
  const src=require("node:fs").readFileSync(require.resolve("../creative-intelligence-bridge.js"),"utf8");
  assert(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src),"bridge must not use the network");
});

test("50 art-direction tokens, PT-BR tooltips and English expansion in the prompt",async()=>{
  const c=await import("../creative-intelligence.mjs");
  assert.equal(c.TOKENS.length,50);assert.equal(new Set(c.TOKENS.map(t=>t.name)).size,50);
  for(const cat of c.TOKEN_CATEGORIES) assert.equal(c.TOKENS.filter(t=>t.cat===cat.id).length,10,cat.id);
  assert(c.TOKENS.every(t=>t.pt&&t.en&&/^\/[A-Za-z0-9]+$/.test(t.name)));
  const pay=c.providerPayload({format:"9:16",quality:"premium",reference:PNG,brief:"luz suave /GoldenHourRimLight /LowAngleHeroShot",product:{name:"X"},texts:{headline:"H",cta:"GARANTA O SEU AGORA!"}});
  assert.match(pay.prompt,/golden hour sunlight as a warm rim light/);assert.match(pay.prompt,/low angle hero shot/);assert(!/\/GoldenHourRimLight/.test(pay.prompt));assert.match(pay.prompt,/luz suave/);
  assert.match(pay.prompt,/15% more visual presence/);assert.match(pay.prompt,/between 82% and 86%/);assert.match(pay.prompt,/at least 14%/);assert.match(pay.prompt,/ABSOLUTE FIDELITY/);
  assert.equal(c.localCopy({name:"Relógio"}).cta,"GARANTA O SEU AGORA!");assert(!/^Descubra/.test(c.localCopy({name:"Relógio"}).headline));
  assert.match(c.localCopy({name:"R",visual:"Pulseira de aço inox, vidro de safira"}).subheadline,/aço inox/);
});
test("anti-repetition: automatic direction never repeats a used combination and respects the niche",async()=>{
  const c=await import("../creative-intelligence.mjs");let seed=7;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  const used=[];for(let i=0;i<300;i++){const v=c.pickVariation("suplementos",used,rng),k=c.variationKey(v);assert(!used.includes(k),"repeat at "+i);used.push(k);
    assert(v.tokens.length>=2&&v.tokens.length<=3);for(const n of v.tokens){const t=c.TOKENS.find(x=>x.name===n);assert(t.kind!=="w"||c.nicheKind("suplementos")==="w");}}
  const w=c.pickVariation("moda praia",[],rng);assert.equal(c.nicheKind("moda praia"),"w");assert(w.tokens.length>=2);
  // server: variation reaches the provider only as validated tokens/indices
  const runId="62345678-1234-1234-1234-123456789abc";
  const before=calls.length;failure=false;
  const r=await post({...generate,runId,stepKey:runId+"_0",brief:"",variation:{tokens:["/NeonNoirGlow","/Fake"],frame:2,pose:99,light:1}});
  assert.equal(r.status,200,JSON.stringify(r.data));
  const prompt=calls[before].body.prompt;assert.match(prompt,/night noir mood/);assert.match(prompt,/UNIQUE VARIATION/);assert(!/Fake/.test(prompt));
});

test("ugcMode: with/without human, auto alternation, and product-only wins over human tokens",async()=>{
  const c=await import("../creative-intelligence.mjs");
  const mk=ugc=>c.providerPayload({format:"9:16",quality:"premium",reference:PNG,brief:"/POVHandsOnLuxury /GoldenHourRimLight",product:{name:"X"},texts:{headline:"H"},ugc}).prompt;
  const w=mk("with_ugc"),n=mk("without_ugc");
  assert.match(w,/MUST include ONE adult model/);assert.match(w,/first-person POV/);
  assert.match(n,/NO humans, NO people, NO faces/);assert.match(n,/NO hands/);assert.match(n,/product-only commercial still life/i);assert(!/first-person POV/.test(n),"human token dropped");assert(!/five natural fingers/.test(n));assert.match(n,/golden hour/);
  assert.equal(c.resolveUgc("auto",true),"with_ugc");assert.equal(c.resolveUgc("auto",false),"without_ugc");assert.equal(c.resolveUgc("bogus"),"auto");
  let last;const seq=[];for(let i=0;i<4;i++){const v=c.pickVariation("suplementos",[],Math.random,last);last=v.human;seq.push(v.human);if(!v.human)assert(v.tokens.every(t=>!c.HUMAN_TOKENS.includes(t)));}
  assert(seq[0]!==seq[1]&&seq[1]!==seq[2]);
  const runId="72345678-1234-1234-1234-123456789abc",before=calls.length;failure=false;
  const r=await post({...generate,runId,stepKey:runId+"_0",ugcMode:"without_ugc"});assert.equal(r.status,200);
  assert.match(calls[before].body.prompt,/NO humans, NO people/);
});
test("subheadline is always a complete closed sentence of at most 65 characters",async()=>{
  const c=await import("../creative-intelligence.mjs");
  for(const visual of ["Apresenta um visor digital, pulseira de aço inox","Apresenta um visor com tela AMOLED de 1,4 polegadas e moldura de alumínio resistente à água, bateria de longa duração e muito mais recursos","","Tem 3 modos de uso"]){
    const s=c.localCopy({name:"R",visual}).subheadline;
    assert(s.length<=65&&/[.!]$/.test(s),JSON.stringify(s));assert(!/^e |\be$/i.test(s));assert(!/^Apresenta/i.test(s));
  }
  assert.equal(c.localCopy({name:"R",visual:"Apresenta um visor digital"}).subheadline,"Com visor digital.");
  const ai=c.sanitizeCopy({headline:"H",cta:"Ok",subheadline:"Graves fortes e conforto o dia todo sem cansar os ouvidos"});assert(/[.!]$/.test(ai.subheadline));
});

// ---- commercial release: client credits (debit / insufficient balance / refund / admin exemption) ----
const uid=()=>crypto.randomUUID();
const gen=(run,over={})=>({...generate,runId:run,stepKey:run+"_0",...over});
test("unauthenticated callers are blocked before any credit or provider activity",async()=>{
  admin=false;balance=10;rpcLog=[];const before=calls.length;
  const r=await post(gen(uid()),true,{},false);
  assert.equal(r.status,401);assert.equal(r.data.code,"NAO_AUTENTICADO");
  assert.equal(calls.length,before);assert.equal(rpcLog.length,0);admin=true;
});
test("client with enough credits is debited atomically and receives the image",async()=>{
  admin=false;balance=10;rpcLog=[];const before=calls.length;
  const run=uid(),r=await post(gen(run,{quality:"economica",authorizedUsd:.07,formats:["9:16"]}));
  assert.equal(r.status,200);assert.equal(r.data.ok,true);assert(r.data.imageDataUrl);
  assert.equal(calls.length,before+1);
  assert.deepEqual(rpcLog.map(x=>x.op),["debit"]);assert.equal(rpcLog[0].amount,1);assert.equal(rpcLog[0].ref,"ci_"+run+"_0");
  assert.equal(balance,9);assert.equal(r.data.credits.charged,1);assert.equal(r.data.credits.balance,9);assert.equal(r.data.credits.refunded,false);
  const p=await post(gen(uid()));assert.equal(p.status,200);assert.equal(balance,5);assert.equal(p.data.credits.cost,4);
  admin=true;
});
test("client without credits gets a clear error and the paid API is never called",async()=>{
  admin=false;balance=3;rpcLog=[];const before=calls.length,rowsBefore=rows.length;
  const r=await post(gen(uid()));
  assert.equal(r.status,402);assert.equal(r.data.code,"SALDO_INSUFICIENTE");assert.equal(r.data.credits,3);assert.equal(r.data.required,4);
  assert.equal(calls.length,before);assert.equal(rpcLog.length,0);assert.equal(balance,3);assert.equal(rows.length,rowsBefore);
  const rt=await post({action:"creative-retext",quality:"premium",fmt:"9:16",runId:uid(),stepKey:uid(),authorizedUsd:.25,imageDataUrl:PNG,texts:{headline:"Oi"}});
  assert.equal(rt.status,402);assert.equal(calls.length,before);
  balance=0;const copyBefore=copyCalls.length;const cp=await post({action:"creative-copy",runId:uid(),copyKey:uid(),product:{name:"Fone"}});
  assert.equal(cp.status,402);assert.equal(copyCalls.length,copyBefore);
  admin=true;
});
test("provider failure refunds the client's credits automatically",async()=>{
  admin=false;balance=10;rpcLog=[];failure=true;
  const r=await post(gen(uid()));
  failure=false;
  assert.equal(r.status,502);assert.equal(r.data.code,"PROVEDOR_FALHOU");
  assert.deepEqual(rpcLog.map(x=>x.op),["debit","refund"]);assert.equal(rpcLog[1].amount,4);
  assert.equal(balance,10);assert.equal(r.data.credits.refunded,true);assert.equal(r.data.credits.charged,0);assert.equal(r.data.credits.balance,10);
  admin=true;
});
test("a failed debit RPC fails closed without calling the provider",async()=>{
  admin=false;balance=10;rpcLog=[];rpcDown=true;const before=calls.length;
  const r=await post(gen(uid()));
  rpcDown=false;
  assert.equal(r.status,503);assert.equal(r.data.code,"CREDITOS_INDISPONIVEIS");assert.equal(calls.length,before);assert.equal(balance,10);
  admin=true;
});
test("client status and quote expose balance and credit cost; copy is included",async()=>{
  admin=false;balance=7;
  const s=await post({action:"creative-status"},false);
  assert.equal(s.status,200);assert.equal(s.data.credits.admin,false);assert.equal(s.data.credits.balance,7);assert.equal(s.data.credits.costs.premium,4);
  const q=await post({...base,action:"creative-quote",formats:["9:16","1:1"]},false);
  assert.equal(q.status,200);assert.equal(q.data.credits.balance,7);assert.equal(q.data.credits.cost,8);
  rpcLog=[];const c=await post({action:"creative-copy",runId:uid(),copyKey:uid(),product:{name:"Fone"}});
  assert.equal(c.status,200);assert.equal(rpcLog.length,0);assert.equal(balance,7);
  admin=true;
});
test("admin is exempt from credit debit",async()=>{
  admin=true;balance=0;rpcLog=[];const before=calls.length;
  const r=await post(gen(uid()));
  assert.equal(r.status,200);assert.equal(calls.length,before+1);assert.equal(rpcLog.length,0);assert.equal(balance,0);assert.equal(r.data.credits,undefined);
});
