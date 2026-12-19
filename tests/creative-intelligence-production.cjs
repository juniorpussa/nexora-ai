const test=require("node:test"),assert=require("node:assert/strict");
const UID="11111111-1111-1111-1111-111111111111";
const RUN="12345678-1234-1234-1234-123456789abc";
const PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const env={CREATIVE_STUDIO_ENABLED:"1",SUPABASE_URL:"https://db.example",SUPABASE_ANON_KEY:"anon",SUPABASE_SERVICE_ROLE_KEY:"secret",FAL_KEY:"test-secret",STUDIO_USD_BUDGET:"1",STUDIO_USD_PER_RUN:"0.3"};
const base={formats:["9:16"],quality:"premium",runId:RUN};
const generate={...base,action:"creative-generate",fmt:"9:16",stepKey:RUN+"_0",authorizedUsd:.12,refDataUrl:PNG,brief:"Fone de ouvido laranja",contact:"WhatsApp (11) 99999-9999"};
const json=(o,status=200,headers={})=>new Response(JSON.stringify(o),{status,headers:{"Content-Type":"application/json",...headers}});
let rows=[],calls=[],failure=false,ledgerBroken=false,admin=true,diagnosticReads=[],historyMode="match";
const realFetch=global.fetch;
test.before(()=>{global.fetch=async(url,options={})=>{
  const u=new URL(url),method=options.method||"GET";
  if(u.pathname==="/auth/v1/user")return json({id:UID,email:"admin@example.test"});
  if(u.pathname==="/rest/v1/profiles")return json([{is_admin:admin}]);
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
      const endpoint=u.searchParams.get("endpoint_id");assert(["blackforestlabs/flux-3/edit-image","fal-ai/nano-banana-2/edit"].includes(endpoint));
      const item={request_id:"44444444-4444-4444-4444-444444444444",endpoint_id:endpoint,sent_at:new Date(Date.now()-28000).toISOString(),status_code:422,json_input:{prompt:"not-for-client"}};
      if(historyMode==="denied")return json({},403);
      return json({items:historyMode==="ambiguous"?[item,item]:[item],has_more:false});
    }
  }
  if(u.hostname==="queue.fal.run"){diagnosticReads.push({url,method});assert.equal(method,"GET");assert.match(u.pathname,/^\/(blackforestlabs\/flux-3|fal-ai\/nano-banana-2)\/requests\//);return json({detail:[{type:"content_policy_violation",input:"never-return-this"}]},422);}
  if(u.hostname==="fal.run"){calls.push({url,body:JSON.parse(options.body)});return failure?json({detail:[{type:"content_policy_violation"}]},422):json({images:[{url:PNG}]});}
  throw Error("Unexpected request "+url);
};});
test.after(()=>{global.fetch=realFetch;});
async function post(body,paid=true,extra={},auth=true){
  const {onRequestPost}=await import("../functions/api/creative-intelligence.js");
  const response=await onRequestPost({request:new Request("https://app.example/api/creative-intelligence",{method:"POST",headers:{"content-type":"application/json",...(auth?{authorization:"Bearer test"}:{}),...(paid?{"x-nx-intent":"user"}:{})},body:JSON.stringify(body)}),env:{...env,...extra}});
  return {status:response.status,data:await response.json()};
}
test("native ratios, price presets, prompt and exact reference",async()=>{
  const c=await import("../creative-intelligence.mjs"), fmts=Object.keys(c.FORMATS);
  assert.equal(c.specification(fmts,"economica").totalUsd,.32);
  assert.equal(c.specification(fmts,"premium").totalUsd,.48);
  assert.equal(c.specification(["9:16","9:16"],"premium"),null);
  for(const f of fmts){const p=c.providerPayload({format:f,quality:"premium",reference:PNG,brief:"black",contact:"Exact"});assert.equal(p.aspect_ratio,f);assert.deepEqual(p.image_urls,[PNG]);assert.equal(p.resolution,"2K");assert.equal(p.num_images,1);assert.equal(p.limit_generations,true);assert.equal(p.enable_web_search,false);assert.equal(p.enable_image_search,false);assert.equal(p.safety_tolerance,undefined);assert.equal(p.sync_mode,true);assert.match(p.prompt,/photograph wins/);assert.match(p.prompt,/Exact/);}
});
test("authentication and paid consent are mandatory",async()=>{
  assert.equal((await post(generate,false)).status,412);
  assert.equal((await post(generate,true,{},false)).status,401);
  assert.equal(calls.length,0);
});
test("free quote and old dangerous probe blocked",async()=>{
  const r=await post({...base,action:"creative-quote"},false);
  assert.equal(r.status,200);assert.equal(r.data.quote.totalUsd,.12);assert.equal(r.data.charged,0);
  assert.equal((await post({action:"probe"},false)).status,400);assert.equal(calls.length,0);
});
test("server limits, explicit max, and broken ledger block before provider",async()=>{
  assert.equal((await post(generate,true,{STUDIO_USD_BUDGET:"0.05"})).status,402);
  assert.equal((await post({...generate,authorizedUsd:.08})).status,412);
  assert.equal((await post({...generate,stepKey:"arbitrary"})).status,400);
  ledgerBroken=true;assert.equal((await post(generate)).status,503);ledgerBroken=false;
  assert.equal(calls.length,0);
});
test("valid generation uses one request; duplicate cannot charge again",async()=>{
  const r=await post(generate);
  assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.imageDataUrl,PNG);
  assert.equal(r.data.manualReviewRequired,true);assert.equal(r.data.chargedKind,"estimated_public_table");
  assert.equal(calls.length,1);assert.equal(calls[0].body.aspect_ratio,"9:16");assert.equal(calls[0].url,"https://fal.run/fal-ai/nano-banana-2/edit");
  assert.equal(rows[0].status,"done");
  assert.notEqual((await post(generate)).status,200);assert.equal(calls.length,1);
});
test("ambiguous failure preserves reservation without retry",async()=>{
  failure=true;const runId="22345678-1234-1234-1234-123456789abc";
  const r=await post({...generate,runId,stepKey:runId+"_0"});
  assert.equal(r.status,502);assert.equal(r.data.charged,.12);assert.equal(r.data.retryAutomatically,false);assert.equal(r.data.errorType,"content_policy_violation");assert.equal(rows[1].status,"failed");assert.equal(calls.length,2);
});

test("status verifies the account and budget without a provider call, while non-admins are denied",async()=>{
  const prior=calls.length;
  const status=await post({action:"creative-status"},false);
  assert.equal(status.status,200);assert.equal(status.data.email,"admin@example.test");assert.equal(status.data.ready,true);
  const disabled=await post({action:"creative-status"},false,{CREATIVE_STUDIO_ENABLED:"0"});
  assert.equal(disabled.data.ready,false);assert.equal(disabled.data.code,"STUDIO_DISABLED");
  const noBudget=await post({action:"creative-status"},false,{STUDIO_USD_BUDGET:""});assert.equal(noBudget.data.code,"BUDGET_NOT_CONFIGURED");
  admin=false;assert.equal((await post({...base,action:"creative-quote"},false)).status,403);assert.equal((await post(generate)).status,403);admin=true;
  assert.equal(calls.length,prior);
});

test("diagnostics read matching previous failure without generating or exposing raw account/image payloads",async()=>{
  const before=calls.length;
  const r=await post({action:"creative-diagnostic"},false);
  assert.equal(r.status,200);assert.equal(r.data.charged,0);
  assert.equal(r.data.diagnostic.model,"fal-ai/nano-banana-2/edit");assert.equal(r.data.diagnostic.state,"matched_by_time");assert.equal(r.data.diagnostic.providerStatus,422);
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
  const premium=await post({...base,action:"creative-quote"},false,{STUDIO_USD_BUDGET:"0.30"});
  assert.equal(premium.data.quote.totalUsd,.12);
  const tooMuch=await post({...base,action:"creative-quote",formats:["9:16","4:5"]},false,{STUDIO_USD_BUDGET:"0.30"});
  assert.equal(tooMuch.status,402);
  assert.equal(calls.length,before);
  assert.equal(rows[0].usd_est,.10);
});
