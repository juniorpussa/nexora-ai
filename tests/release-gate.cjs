"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
(async()=>{
  const root=path.join(__dirname,".."),lib=fs.readFileSync(path.join(root,"functions/_lib/v5-budget-guard.js"),"utf8");
  const libUrl="data:text/javascript;base64,"+Buffer.from(lib).toString("base64");
  const src=fs.readFileSync(path.join(root,"functions/_middleware.js"),"utf8").replace("./_lib/v5-budget-guard.js",libUrl);
  const {releaseGate}=await import("data:text/javascript;base64,"+Buffer.from(src).toString("base64"));
  let authCalls=0,nextCalls=0,pass=0;
  const auth=async()=>{authCalls++;return Response.json({id:"tester"});};
  const env={NEXORA_RELEASE_MODE:"pilot-v5",NEXORA_PILOT_HOST:"pilot.example",NEXORA_PILOT_USER_ID:"tester",SUPABASE_URL:"https://test.supabase.co",SUPABASE_ANON_KEY:"mock",V5_BUDGET_GUARD_STRICT:"1",V5_USD_BUDGET:"1.00",V5_USD_PER_RUN:"0.50",V5_BUDGET_RATES_JSON:JSON.stringify({confirmed:true,validUntil:"2099-01-01T00:00:00Z",stepUsd:{mockup:"0.15"}}),NEXORA_PILOT_STEPS:"mockup:0",NEXORA_PAID_PILOT_APPROVED:"1"};
  async function r(u,method,e,body,headers,transport=auth){return releaseGate({request:new Request("https://"+u,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),env:e,next:()=>{nextCalls++;return new Response("next",{status:200});}},transport);}
  async function t(label,fn){await fn();pass++;console.log("✔ "+label);}
  const H={Authorization:"Bearer fake","x-nx-intent":"user"}, step={task:"v5_step",step:"mockup:0"};
  await t("estático liberado em modo bloqueado",async()=>assert.equal((await r("preview.example/index.html","GET",{})).status,200));
  await t("configuração pública /api/me permitida, login autenticado bloqueado por padrão",async()=>{assert.equal((await r("preview.example/api/me","GET",{})).status,200);assert.equal((await r("preview.example/api/me","GET",{},undefined,H)).status,423);});
  await t("todos endpoints pagos/checkout/publicação/webhook bloqueados por padrão",async()=>{for(const s of ["generate","checkout","creative-intelligence","hidden-video","hidden-narration","social","webhook","media-library"])assert.equal((await r("preview.example/api/"+s,"POST",{},step,H)).status,423);assert.equal(authCalls,0);});
  await t("apenas tarefas locais explicitamente liberadas",async()=>{for(const x of ["get_options","sanitize_script","select_prompt"])assert.equal((await r("preview.example/api/generate","POST",{},{task:x})).status,200);});
  await t("prioridade action/mode/task coincide com handler; conflito não burla",async()=>{for(const x of [{task:"get_options",action:"submit_clip"},{task:"get_options",mode:"generate_angle"}])assert.equal((await r("preview.example/api/generate","POST",{},x)).status,423);});
  await t("host de produção exato + configuração explícita",async()=>{const e={NEXORA_RELEASE_MODE:"live",NEXORA_RELEASE_HOST:"live.example"};assert.equal((await r("live.example/api/checkout","POST",e,{})).status,200);assert.equal((await r("preview.example/api/checkout","POST",e,{})).status,423);});
  await t("piloto no host errado ou sem controle estrito não executa",async()=>{assert.equal((await r("other.example/api/generate","POST",env,step,H)).status,423);assert.equal((await r("pilot.example/api/generate","POST",{...env,V5_BUDGET_GUARD_STRICT:"0"},step,H)).status,423);});
  await t("piloto exige usuário autenticado explicitamente autorizado",async()=>{assert.equal((await r("pilot.example/api/generate","POST",env,step,{})).status,403);assert.equal((await r("pilot.example/api/generate","POST",env,step,H,async()=>Response.json({id:"other"}))).status,403);});
  await t("homologação gratuita bloqueia novo início e passo mesmo com orçamento anterior",async()=>{const e={...env};delete e.NEXORA_PAID_PILOT_APPROVED;for(const task of [{task:"v5_start"},step]){const rr=await r("pilot.example/api/generate","POST",e,task,H);assert.equal(rr.status,423);assert.equal((await rr.json()).code,"NX_FREE_ONLY_PILOT");}});
  await t("piloto libera exclusivamente passo autorizado com teto e intenção",async()=>assert.equal((await r("pilot.example/api/generate","POST",env,step,H)).status,200));
  await t("piloto bloqueia passo, motor não tabelado, orçamento zero, tarifa expirada e ausência de intenção",async()=>{assert.equal((await r("pilot.example/api/generate","POST",env,{...step,step:"mockup:1"},H)).status,423);assert.equal((await r("pilot.example/api/generate","POST",env,{...step,engine:"flux2"},H)).status,423);for(const e of [{...env,V5_USD_BUDGET:"0"}, {...env,V5_BUDGET_RATES_JSON:JSON.stringify({confirmed:true,validUntil:"2000-01-01",stepUsd:{mockup:"0.15"}})}])assert.equal((await r("pilot.example/api/generate","POST",e,step,H)).status,423);assert.equal((await r("pilot.example/api/generate","POST",env,step,{Authorization:H.Authorization})).status,412);});
  await t("piloto não libera narração, visão paga, criação avulsa, checkout ou publicação",async()=>{for(const x of ["submit_tts","mockup_fidelity_check","generate_angle","generate_script","homolog_step"])assert.equal((await r("pilot.example/api/generate","POST",env,{task:x},H)).status,423);for(const x of ["checkout","hidden-video","creative-intelligence","social"])assert.equal((await r("pilot.example/api/"+x,"POST",env,{},H)).status,423);});
  await t("caminhos de API codificados/normalizados não burlam trava",async()=>{for(const x of ["%61pi/generate","api%2fgenerate","api//generate"])assert.equal((await r("preview.example/"+x,"POST",{},step,H)).status,400);});
  console.log(pass+" passaram • 0 falharam");
})().catch(e=>{console.error(e);process.exitCode=1;});
