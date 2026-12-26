import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {onRequestPost as webhook} from "../functions/api/webhook.js";
import {onRequestPost as checkout,onRequestGet as catalog} from "../functions/api/checkout.js";
import {enabledPlans} from "../functions/_shared/stripe-plans.js";
import {LAUNCH_PRICES,minimumPackCents,modeledMargin} from "../functions/_shared/launch-economics.js";
const uid="11111111-1111-1111-1111-111111111111";
const env={SUPABASE_URL:"https://db.test",SUPABASE_ANON_KEY:"anon-example",SUPABASE_SERVICE_ROLE_KEY:"service-example",STRIPE_SECRET_KEY:"sk_test_example",STRIPE_WEBHOOK_SECRET:"whsec_mock",NX_CHECKOUT_ENABLED:"true",NX_STRIPE_PRICES_JSON:JSON.stringify({brl:LAUNCH_PRICES.brl,usd:{inicial_60:1990},eur:{inicial_60:1990}}),NX_STRIPE_MIN_CREDIT_CENTS_JSON:JSON.stringify({brl:100,usd:18,eur:18})};
const J=(x,status=200)=>new Response(JSON.stringify(x),{status});
const E=()=>({type:"checkout.session.completed",livemode:false,data:{object:{id:"cs_test_Example123",mode:"payment",payment_status:"paid",amount_total:10590,currency:"brl",client_reference_id:uid+"|inicial_60",metadata:{user_id:uid,plan_id:"inicial_60",credits:"60",nx_checkout_version:"2",amount_cents:"10590",currency:"brl"}}}});
const sign=(event,t=String(Math.floor(Date.now()/1000)),secret=env.STRIPE_WEBHOOK_SECRET)=>{
 const body=JSON.stringify(event),sig=createHmac("sha256",secret).update(t+"."+body).digest("hex");
 return {request:new Request("https://nx.test/api/webhook",{method:"POST",headers:{"Stripe-Signature":"t="+t+",v1="+sig},body}),env};
};
const buy=(body,overrides={})=>({request:new Request("https://nx.test/api/checkout",{method:"POST",headers:{Authorization:"Bearer mock","Content-Type":"application/json"},body:JSON.stringify(body)}),env:{...env,...overrides}});
const choice={packageId:"inicial_60",currency:"brl",requestId:"req-1234567890123456"};
test("catalog closed by default, requires floor and configured currency",async()=>{
 assert.deepEqual(enabledPlans({...env,NX_CHECKOUT_ENABLED:"false"}),[]);
 assert.deepEqual(enabledPlans({...env,NX_STRIPE_MIN_CREDIT_CENTS_JSON:"{}"}),[]);
 assert.equal(enabledPlans({...env,NX_STRIPE_MIN_CREDIT_CENTS_JSON:'{"brl":200}'}).length,0);
 assert.equal(enabledPlans(env).length,5);
 let called=0;const old=globalThis.fetch;globalThis.fetch=async()=>{called++;return J(false)};
 try {assert.deepEqual(await (await catalog({env})).json(),{available:false,plans:[]});assert.equal(called,1);}finally{globalThis.fetch=old}
});
test("checkout blocks missing auth, pending DB migration, under-floor and invalid currency",async()=>{
 let provider=0;const old=fetch;
 globalThis.fetch=async(url)=>{if(url.includes("auth/v1/user"))return J({id:uid,email:"test@example.test",email_confirmed_at:"2026-01-01"});if(url.includes("checkout_ready"))return J(false);provider++;return J({})};
 try{
  assert.equal((await checkout(buy(choice))).status,503);
  assert.equal((await checkout(buy(choice,{NX_CHECKOUT_ENABLED:"false"}))).status,503);
  assert.equal((await checkout({request:new Request("https://nx.test/api/checkout",{method:"POST"}),env})).status,401);
  assert.equal(provider,0);
 }finally{globalThis.fetch=old}
});
test("checkout uses server price, selected currency, profile, idempotency key",async()=>{
 let calls=0;const old=fetch;
 globalThis.fetch=async(url,init)=>{
  if(url.includes("auth/v1/user"))return J({id:uid,email:"test@example.test",email_confirmed_at:"2026-01-01"});
  if(url.includes("checkout_ready"))return J(true);
  if(url.includes("/profiles?"))return J([{id:uid}]);
  assert.equal(url,"https://api.stripe.com/v1/checkout/sessions");calls++;
  const f=new URLSearchParams(init.body);assert.equal(f.get("line_items[0][price_data][unit_amount]"),"1990");assert.equal(f.get("line_items[0][price_data][currency]"),"usd");assert.equal(f.get("metadata[amount_cents]"),"1990");assert.equal(f.get("metadata[currency]"),"usd");assert.match(init.headers["Idempotency-Key"],/^nx-/);assert.equal(f.get("client_reference_id"),uid+"|inicial_60");
  return J({id:"cs_test_ABC",url:"https://checkout.stripe.com/c/pay/test"});
 };
 try{
  assert.equal((await checkout(buy({...choice,currency:"usd",amountCents:1}))).status,200);
  assert.equal((await checkout(buy({...choice,currency:"jpy"}))).status,400);
  assert.equal(calls,1);
 }finally{globalThis.fetch=old}
});
test("webhook rejects invalid signatures, nonnumeric and expired times, mismatch amount/user/test mode",async()=>{
 let calls=0;const old=fetch;globalThis.fetch=async()=>{calls++;return J({ok:true,credited:true})};
 try{
  assert.equal((await webhook(sign(E(),undefined,"wrong"))).status,400);
  assert.equal((await webhook(sign(E(),"NaN"))).status,400);
  assert.equal((await webhook(sign(E(),"1"))).status,400);
  let e=E();e.data.object.amount_total=1;assert.equal((await webhook(sign(e))).status,400);
  e=E();e.data.object.metadata.user_id="22222222-2222-2222-2222-222222222222";assert.equal((await webhook(sign(e))).status,400);
  e=E();e.livemode=true;assert.equal((await webhook(sign(e))).status,400);
  e=E();e.data.object.payment_status="unpaid";assert.equal((await webhook(sign(e))).status,200);
  assert.equal(calls,0);
 }finally{globalThis.fetch=old}
});
test("webhook routes delayed/duplicate events through atomic RPC; DB failures remain retryable",async()=>{
 const old=fetch;let calls=0;globalThis.fetch=async(url,init)=>{
  assert.equal(url,"https://db.test/rest/v1/rpc/nx_apply_stripe_purchase");assert.equal(init.headers.apikey,env.SUPABASE_SERVICE_ROLE_KEY);
  const body=JSON.parse(init.body);assert.equal(body.p_user_id,uid);assert.equal(body.p_amount_cents,10590);assert.equal(body.p_session_id,"cs_test_Example123");
  calls++;return calls===1?J({ok:true,credited:true}):calls===2?J({ok:true,alreadyCredited:true}):J({error:"internal"},500);
 };
 try{
  const e=E();assert.equal((await (await webhook(sign(e))).json()).credited,true);
  e.type="checkout.session.async_payment_succeeded";
  assert.equal((await (await webhook(sign(e))).json()).alreadyCredited,true);
  assert.equal((await webhook(sign(e))).status,503);
  assert.equal(calls,3);
 }finally{globalThis.fetch=old}
});

test("all nine regional plans under conservative price-floor assumptions, tampered client amounts ignored",async()=>{
 const regional=LAUNCH_PRICES;
 const scenario={NX_STRIPE_PRICES_JSON:JSON.stringify(regional),NX_STRIPE_MIN_CREDIT_CENTS_JSON:JSON.stringify({brl:140,usd:23,eur:22})};
 const liveEnv={...env,...scenario},plans=enabledPlans(liveEnv);assert.equal(plans.length,9);
 let target,calls=0;const old=fetch;
 globalThis.fetch=async(url,init)=>{
   if(url.includes("auth/v1/user"))return J({id:uid,email:"test@example.test",email_confirmed_at:"2026-01-01"});
   if(url.includes("checkout_ready"))return J(true);
   if(url.includes("/profiles?"))return J([{id:uid}]);
   assert.equal(url,"https://api.stripe.com/v1/checkout/sessions");
   const form=new URLSearchParams(init.body);assert.equal(form.get("line_items[0][price_data][currency]"),target.currency);
   assert.equal(Number(form.get("line_items[0][price_data][unit_amount]")),target.amountCents);
   assert.equal(Number(form.get("metadata[credits]")),target.credits);calls++;
   return J({id:"cs_test_Regional",url:"https://checkout.stripe.com/c/pay/test"});
 };
 try{
   const result=await (await catalog({env:liveEnv})).json();assert.equal(result.plans.length,9);
   for(target of plans){
     const out=await checkout(buy({packageId:target.id,currency:target.currency,requestId:"req-regional-1234567890",amountCents:1,credits:99999},scenario));
     assert.equal(out.status,200);
   }
   assert.equal(calls,9);
 }finally{globalThis.fetch=old}
});

test("server enforces modeled 20% margin even if env prices or operator floor are too low",()=>{
 for(const [currency,prices] of Object.entries(LAUNCH_PRICES)){
  for(const [id,cents] of Object.entries(prices)){
   const n=Number(id.split("_").at(-1));
   assert.ok(cents>=minimumPackCents(n,currency));assert.ok(modeledMargin(n,currency,cents)>=.20);
   const invalid={...env,NX_STRIPE_PRICES_JSON:JSON.stringify({[currency]:{[id]:minimumPackCents(n,currency)-1}}),NX_STRIPE_MIN_CREDIT_CENTS_JSON:JSON.stringify({[currency]:1})};
   assert.equal(enabledPlans(invalid).length,0);
  }
 }
 assert.equal(enabledPlans({...env,NX_STRIPE_PRICES_JSON:undefined,NX_STRIPE_MIN_CREDIT_CENTS_JSON:'{"brl":1,"usd":1,"eur":1}'}).length,9);
 assert.deepEqual(enabledPlans({...env,NX_CHECKOUT_ENABLED:"false",NX_STRIPE_PRICES_JSON:undefined}),[]);
});
