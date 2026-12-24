"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
(async()=>{
  const lib=fs.readFileSync("functions/_lib/v5-budget-guard.js","utf8");
  const url="data:text/javascript;base64,"+Buffer.from(lib).toString("base64");
  const {ttsPilotConfig,ttsPilotRequest,claimTtsPilot,ttsPilotReadiness}=await import(url);
  const {releaseGate}=await import("data:text/javascript;base64,"+Buffer.from(fs.readFileSync("functions/_middleware.js","utf8").replace("./_lib/v5-budget-guard.js",url)).toString("base64"));
  const text="Texto de teste.", hash=require("node:crypto").createHash("sha256").update(text).digest("hex");
  const env={NEXORA_RELEASE_MODE:"pilot-v5",NEXORA_PILOT_HOST:"pilot.example",NEXORA_PILOT_USER_ID:"owner",NEXORA_TTS_PILOT_APPROVED:"1",NEXORA_TTS_PILOT_GRANT:"12345678",NEXORA_TTS_PILOT_TEXT_SHA256:hash,V5_BUDGET_GUARD_STRICT:"1",V5_USD_BUDGET:"1.00",V5_USD_PER_RUN:"0.50",V5_BUDGET_RATES_JSON:JSON.stringify({confirmed:true,validUntil:"2099-01-01",stepUsd:{tts_pilot:"0.03"}}),SUPABASE_URL:"https://mock.example",SUPABASE_ANON_KEY:"fake",SUPABASE_SERVICE_ROLE_KEY:"fake"};
  const body={task:"submit_tts",voiceId:"m01_roger_viral",gender:"male",engineIndex:0,speed:1.14,text};
  const req=(b=body,host="pilot.example",intent="user")=>new Request("https://"+host+"/api/generate",{method:"POST",headers:{Authorization:"Bearer fake","x-nx-intent":intent},body:JSON.stringify(b)});
  const pass=async(e,b=body,host="pilot.example",owner="owner",intent="user")=>releaseGate({request:req(b,host,intent),env:e,next:()=>new Response("OK")},async()=>Response.json({id:owner}));
  assert.equal((await pass(env)).status,200);
  for(const e of [{...env,NEXORA_TTS_PILOT_APPROVED:"0"},{...env,NEXORA_TTS_PILOT_GRANT:""},{...env,NEXORA_TTS_PILOT_TEXT_SHA256:""},{...env,V5_USD_BUDGET:"0.02"},{...env,V5_BUDGET_RATES_JSON:JSON.stringify({confirmed:true,validUntil:"2099-01-01",stepUsd:{tts_pilot:"0.04"}})},{...env,V5_BUDGET_RATES_JSON:JSON.stringify({confirmed:true,validUntil:"2000-01-01",stepUsd:{tts_pilot:"0.03"}})}]) assert.equal((await pass(e)).status,423);
  for(const b of [{...body,engineIndex:1},{...body,voiceId:"f01_aria"},{...body,customVoiceId:"clone"},{...body,economicTts:true},{...body,lang:"en"},{...body,speed:1.2},{...body,text:"x".repeat(301)}])assert.equal((await pass(env,b)).status,423);
  assert.equal((await pass(env,body,"other.example")).status,423);
  assert.equal((await pass(env,body,"pilot.example","someone")).status,403);
  assert.equal((await pass(env,body,"pilot.example","owner","none")).status,423);
  // No intent needed for read-only status, but owner and exact preview host remain mandatory.
  const probe={...body,task:"tts_pilot_status"};
  assert.equal((await pass(env,probe,"pilot.example","owner","none")).status,200);
  assert.equal((await pass(env,probe,"pilot.example","someone","none")).status,403);
  assert.equal((await pass(env,probe,"other.example","owner","none")).status,423);
  const snap=async(result,config=env,b=probe,user={id:"owner"})=>ttsPilotReadiness(config,req(b),user,b,text,async(url,init)=>{
    assert.equal(url,"https://mock.example/rest/v1/rpc/nx_v5_budget_snapshot");
    assert.deepEqual(JSON.parse(init.body),{p_user:"owner",p_run:"12345678"});
    return Response.json(result);
  });
  assert.deepEqual(await snap({unparsed:0,pool_cents:2,run_cents:0}),{ready:true,reason:"ready"});
  assert.deepEqual(await snap({unparsed:0,pool_cents:98,run_cents:0}),{ready:false,reason:"pool",budget:{poolLimitCents:100,poolReservedCents:98,grantReservedCents:0,requiredCents:3}});
  assert.deepEqual(await snap({unparsed:0,pool_cents:100,run_cents:3}),{ready:false,reason:"grant_used",budget:{poolLimitCents:100,poolReservedCents:100,grantReservedCents:3,requiredCents:3}});
  assert.deepEqual(await snap({unparsed:0,pool_cents:97,run_cents:0}),{ready:true,reason:"ready"});
  assert.equal((await snap({unparsed:0,pool_cents:2,run_cents:0},{...env,V5_USD_BUDGET:"0.04"})).reason,"pool");
  const ui=fs.readFileSync("index.html","utf8");
  assert.match(ui,/r.reason==="grant_used"[^\n]+grantReservedCents/);
  assert.match(ui,/r.reason==="pool"[^\n]+poolReservedCents[^\n]+poolLimitCents[^\n]+requiredCents/);
  assert.equal((await snap({unparsed:1,pool_cents:0,run_cents:0})).reason,"ledger");
  assert.equal((await snap({}, {...env,NEXORA_TTS_PILOT_APPROVED:"0"})).reason,"config");
  assert.equal((await snap({},env,{...probe,voiceId:"f01_aria"})).reason,"text");
  assert.equal((await snap({},env,probe,{id:"other"})).reason,"config");
  const code=fs.readFileSync("functions/api/generate.js","utf8"), pre=code.slice(code.indexOf('if(action==="tts_pilot_status")'),code.indexOf('const OPENROUTER_ONLY_ACTIONS'));
  assert.match(pre,/ttsPilotReadiness/);assert.match(pre,/readUserCredits/);assert.doesNotMatch(pre,/deductUserCredits|falFetch|claimTtsPilot|submit_tts/);
  let calls=0,claimed=false;
  // This simulates the atomic SQL contract; integration against real database remains required.
  const rpc=async(url,init)=>{
    assert.equal(url,"https://mock.example/rest/v1/rpc/nx_v5_budget_reserve");
    const p=JSON.parse(init.body);calls++;
    assert.deepEqual(p,{p_user:"owner",p_run:"12345678",p_key:"u12345678|tts_pilot|12345678|3",p_cost:3,p_pool:100,p_run_cap:3});
    if(claimed)return Response.json({ok:false,why:"budget",pool_cents:3,run_cents:3});
    claimed=true;return Response.json({ok:true,pool_cents:3,run_cents:3});
  };
  assert.equal(await claimTtsPilot(env,req(),{id:"other"},body,text,rpc),false);
  assert.equal(await claimTtsPilot(env,req(),{id:"owner"},body,"diferente",rpc),false);
  assert.equal(calls,0);
  const claims=await Promise.all(Array.from({length:10},()=>claimTtsPilot(env,req(),{id:"owner"},body,text,rpc)));
  assert.equal(claims.filter(Boolean).length,1);
  assert.equal(await claimTtsPilot(env,req(),{id:"owner"},body,text,async()=>{throw Error("offline")}),false);
  // Execute actual handler in isolation with mocked ledger, credits and upstream.
  const server=fs.readFileSync("functions/api/generate.js","utf8");
  const start=server.indexOf("async function handleSingleTtsPilot("),end=server.indexOf("export async function onRequestPost",start);
  const handler=new Function("jsonResponse","ttsPilotText","claimTtsPilot","deductUserCredits","v86VoiceDirection","falFetch","extractMediaUrls","normalizeFalQueueUrl","buildQueueUrlFromRequestId","issuePollUrl","NX_VOICE_TIMING",server.slice(start,end)+";return handleSingleTtsPilot;");
  let debits=0,posts=0,allowed=true;
  const run=handler((x,status=200)=>Response.json(x,{status}),()=>({text,brandScan:{removed:[]}}),async()=>{const ok=allowed;allowed=false;return ok},async()=>{debits++;return {ok:true,newBalance:19}},()=>({stability:.4,similarity:.8,style:.42,speedBias:1.03}),async(endpoint,key,method,payload,opts)=>{posts++;assert.equal(endpoint,"fal-ai/elevenlabs/tts/multilingual-v2");assert.equal(payload.voice,"Roger");assert.equal(payload.text,text);assert.equal(opts.singleAttempt,true);return {ok:false,status:503}},()=>({}),()=>"",()=>"",()=>"",{});
  assert.equal((await run(req(),env,{id:"owner"},body,"fake")).status,409);
  assert.equal((await run(req(),env,{id:"owner"},body,"fake")).status,423);
  assert.equal(debits,1);assert.equal(posts,1);
  assert.match(server,/if\(options\.singleAttempt === true\) init\.redirect = "error"/);
  console.log("Piloto TTS: autorização, host, proprietário, tarifa, texto exato, concorrência simulada, falha e não repetição aprovados; nenhuma rede real.");
})().catch(e=>{console.error(e);process.exitCode=1});
