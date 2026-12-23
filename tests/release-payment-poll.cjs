/* Regressões da força-tarefa. TODAS as chamadas de rede são interceptadas. */
const assert=require("node:assert/strict"),path=require("node:path"),crypto=require("node:crypto");
const root=path.join(__dirname,"..");
const A="11111111-1111-4111-8111-111111111111",B="22222222-2222-4222-8222-222222222222";
let pass=0,uid=A,provider=0,posts=0,refunds=0,dbCalls=0,stripeCalls=0,ready=false,dbMode="ok",already=false,status="COMPLETED",jobOwner=A;
const link="https://queue.fal.run/fal-ai/kling-video/v2.6/pro/requests/fixture-01/status",result=link.replace(/\/status$/,"");
const env={SUPABASE_URL:"https://sb.test",SUPABASE_ANON_KEY:"anon-test",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_test",FAL_KEY:"fake",NX_FALLBACK_SECRET:"fixture-poll-secret",STRIPE_WEBHOOK_SECRET:"fixture-stripe-secret",STRIPE_SECRET_KEY:"sk_test_fixture"};
const J=(x,s=200)=>Response.json(x,{status:s});
const t=async(label,fn)=>{await fn();pass++;console.log("✔ "+label);};
const payload=(u=A,s=link,r=result,exp=Date.now()/1000+600)=>{const b=Buffer.from(JSON.stringify({uid:u,k:"poll-v1",status:s,result:r,exp})).toString("base64url");return s+"?nxq="+b+"."+crypto.createHmac("sha256",env.NX_FALLBACK_SECRET).update(b).digest("hex");};
global.fetch=async(u,o={})=>{
  u=String(u);const m=o.method||"GET";
  if(u.endsWith("/auth/v1/user"))return J({id:uid,email:"test@example.test"});
  if(u.includes("/profiles?"))return J([{credits:1000}]);
  if(u.includes("/nx_v5_jobs?"))return J(jobOwner?[{user_id:jobOwner,status_url:link,response_url:result}]:[]);
  if(u.endsWith("/rpc/add_credits")){refunds++;return J([{ok:true}]);}
  if(u.endsWith("/rpc/nx_stripe_checkout_ready"))return J(ready);
  if(u==="https://api.stripe.com/v1/checkout/sessions"){stripeCalls++;assert.match(o.headers.Authorization,/Bearer sk_test_/);return J({id:"cs_test_fixture",url:"https://checkout.stripe.com/test-fixture"});}
  if(u.endsWith("/rpc/nx_apply_stripe_purchase")){dbCalls++;assert.equal(m,"POST");assert.equal(o.headers.apikey,env.SUPABASE_SERVICE_ROLE_KEY);assert.equal(o.headers.Authorization,undefined);assert.deepEqual(JSON.parse(o.body),{p_session:"cs_test_fixture",p_user:A,p_plan:"inicial_60",p_cents:4000,p_currency:"brl"});return dbMode==="ok"?J({ok:true,alreadyCredited:already}):J({error:"db error"},500);}
  if(u.startsWith("https://queue.fal.run/")){
    provider++;
    if(m==="POST"){posts++;return J({status_url:link,response_url:result,request_id:"fixture-01"});}
    assert.equal(o.redirect,"error"); assert.ok(u===link||u===result);
    return u===link?J({status}):J({video:{url:"https://media.fal.media/fixture.mp4"}});
  }
  throw Error("Rede não permitida no teste: "+u);
};
(async()=>{
 const gen=await import(path.join(root,"functions/api/generate.js")),web=await import(path.join(root,"functions/api/webhook.js")),checkout=await import(path.join(root,"functions/api/checkout.js"));
 const g=async(body,over={})=>{const r=await gen.onRequestPost({request:new Request("https://preview.test/api/generate",{method:"POST",headers:{authorization:"Bearer fake","x-nx-intent":"user","content-type":"application/json"},body:JSON.stringify(body)}),env:{...env,...over}});return [r.status,await r.json()];};
 const event={type:"checkout.session.completed",livemode:false,data:{object:{object:"checkout.session",id:"cs_test_fixture",livemode:false,mode:"payment",payment_status:"paid",metadata:{user_id:A,plan_id:"inicial_60",credits:"60"},client_reference_id:A+"|inicial_60",currency:"brl",amount_total:4000}}};
 const w=async(e=event,over={},bad=false)=>{const raw=JSON.stringify(e),s=Math.floor(Date.now()/1000),sig=crypto.createHmac("sha256",env.STRIPE_WEBHOOK_SECRET).update(s+"."+raw).digest("hex");const r=await web.onRequestPost({request:new Request("https://preview.test/api/webhook",{method:"POST",headers:{"Stripe-Signature":"t="+s+",v1="+(bad?"0".repeat(64):sig)},body:raw}),env:{...env,...over}});return [r.status,await r.json()];};
 const c=async(over={})=>{const r=await checkout.onRequestPost({request:new Request("https://preview.test/api/checkout",{method:"POST",headers:{authorization:"Bearer fake","content-type":"application/json"},body:JSON.stringify({planId:"inicial_60"})}),env:{...env,...over}});return [r.status,await r.json()];};
 const sandbox={NEXORA_RELEASE_MODE:"pilot-v5",NEXORA_PILOT_HOST:"preview.test",NEXORA_STRIPE_SANDBOX:"1"};
 await t("criação checkout: flag ausente, chave live no piloto e RPC indisponível não chamam Stripe",async()=>{assert.equal((await c())[0],423);assert.equal((await c({...sandbox,STRIPE_SECRET_KEY:"sk_live_fake"}))[0],423);assert.equal((await c(sandbox))[0],503);assert.equal(stripeCalls,0);});
 await t("criação checkout: sandbox autorizado e RPC pronta enviam somente pedido teste simulado",async()=>{ready=true;assert.equal((await c(sandbox))[0],200);assert.equal(stripeCalls,1);});
 await t("checkout: assinatura inválida não toca banco",async()=>{assert.equal((await w(event,{},true))[0],400);assert.equal(dbCalls,0);});
 await t("checkout: exige pagamento confirmado, valor, moeda, conta e ambiente",async()=>{for(const changes of [{amount_total:1},{currency:"usd"},{client_reference_id:B+"|inicial_60"},{livemode:true},{metadata:{user_id:A,plan_id:"inicial_60",credits:"999"}}]){const e=structuredClone(event);Object.assign(e.data.object,changes);assert.equal((await w(e))[0],400);}const e=structuredClone(event);e.data.object.payment_status="unpaid";assert.equal((await w(e))[1].credited,false);assert.equal(dbCalls,0);});
 await t("checkout: credita por RPC única, retorno de replay não duplica",async()=>{assert.equal((await w())[1].credited,true);already=true;assert.equal((await w())[1].alreadyCredited,true);assert.equal(dbCalls,2);});
 await t("checkout: falha do banco não confirma pagamento; sem chave service não faz fallback anon",async()=>{dbMode="fail";assert.equal((await w())[0],503);assert.equal((await w(event,{SUPABASE_SERVICE_ROLE_KEY:""}))[0],503);assert.equal(dbCalls,3);});
 await t("poll: sem vínculo não chama fornecedor nem estorna; resultado do cliente não é prova",async()=>{jobOwner=null;for(const body of [{statusUrl:link,charged:999},{statusUrl:"https://queue.fal.run/fal-ai/kling-video",charged:999},{result:{video:{url:"fake"}}}])assert.equal((await g({task:"poll",...body}))[0],403);assert.equal(provider,0);assert.equal(refunds,0);});
 await t("poll: ticket assinado de outra conta, expirado, adulterado ou resultado divergente negado",async()=>{for(const body of [{statusUrl:payload(B)},{statusUrl:payload(A,link,result,1)},{statusUrl:payload()+"x"},{statusUrl:payload(),responseUrl:result+"-other"},{statusUrl:payload()+"&nxfb=fake"}])assert.equal((await g({task:"poll",...body}))[0],403);assert.equal(provider,0);});
 await t("poll: ticket próprio recupera resultado; GET sem redirecionamento",async()=>{const [s,j]=await g({task:"poll",statusUrl:payload(),responseUrl:result});assert.equal(s,200);assert.equal(j.status,"COMPLETED");assert.equal(provider,2);});
 await t("poll: resultado de vídeo anterior V5 somente com registro do dono",async()=>{jobOwner=B;assert.equal((await g({task:"poll",statusUrl:link}))[0],403);jobOwner=A;assert.equal((await g({task:"poll",statusUrl:link}))[1].status,"COMPLETED");});
 await t("poll: falha repetida e charged manipulado não criam crédito ou POST pago",async()=>{status="FAILED";for(let i=0;i<2;i++){const [s,j]=await g({task:"poll",statusUrl:payload(),charged:999999,creditCost:99});assert.equal(s,409);assert.equal(j.refunded,false);assert.equal(j.code,"NX_JOB_REVIEW_REQUIRED");}assert.equal(refunds,0);assert.equal(posts,0);});
 await t("V5: emissão real do ticket no submit simulado e leitura pela conta",async()=>{status="COMPLETED";const a=await g({task:"v5_start",durationSec:10});assert.equal(a[0],200);const b=await g({task:"v5_step",token:a[1].token,step:"mockup:0",imageUrl:"https://media.fal.media/fixture.png"});assert.equal(b[0],200,JSON.stringify(b));assert.match(b[1].statusUrl,/\?nxq=/);assert.equal(b[1].statusUrl,b[1].status_url);assert.equal((await g({task:"poll",statusUrl:b[1].statusUrl,responseUrl:b[1].responseUrl}))[1].status,"COMPLETED");uid=B;assert.equal((await g({task:"poll",statusUrl:b[1].statusUrl}))[0],403);assert.equal(posts,1);});
 console.log(pass+" passaram • 0 falharam (rede simulada)");
})().catch(e=>{console.error(e);process.exitCode=1;});
