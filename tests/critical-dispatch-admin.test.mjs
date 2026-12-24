import test from "node:test";
import assert from "node:assert/strict";
import {onRequestPost as social,onRequestGet as cron} from "../functions/api/social.js";
import {onRequestPost as admin,onRequestGet as account} from "../functions/api/me.js";
const A="aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa",B="bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb",I="cccccccc-3333-4333-8333-cccccccccccc";
const env={SUPABASE_URL:"https://db.example.test",SUPABASE_ANON_KEY:"anon",SUPABASE_SERVICE_ROLE_KEY:"service",META_APP_ID:"fake",META_APP_SECRET:"fake",CRON_SECRET:"secret"};
const J=(x,status=200)=>new Response(JSON.stringify(x),{status});
const req=(body,ext={})=>({env:{...env,...ext},request:new Request("https://example.test/api/x",{method:"POST",headers:{Authorization:"Bearer fake"},body:JSON.stringify(body)})});
async function mock(fn,run){let old=globalThis.fetch;globalThis.fetch=fn;try{return await run();}finally{globalThis.fetch=old;}}
const scheduled=()=>({id:I,user_id:A,platform:"facebook",media_type:"image",media_url:"https://media.example.test/a.png",caption:"Teste",hashtags:[],keywords:[],title:null,status:"pending",scheduled_for:new Date(Date.now()-1000).toISOString(),claimed_at:null});
function socialFixture({row=scheduled(),finishFails=false,providerFails=false,missingId=false}={}){
 const f={row,provider:0,claims:0};
 f.fetch=async(url,init={})=>{
  const u=new URL(url),m=init.method||"GET",q=u.searchParams;
  if(u.pathname==="/auth/v1/user")return J({id:A});
  if(u.pathname==="/rest/v1/social_connections")return J([{status:"connected",platform:"facebook",account_id:"fake",access_token:"fake"}]);
  if(u.hostname==="graph.facebook.com"){f.provider++;if(providerFails)throw Error("timeout after acceptance");return J(missingId?{}:{id:"provider-id"});}
  assert.equal(u.pathname,"/rest/v1/scheduled_posts");
  if(m==="GET"){
   if(q.get("select")==="id"){
    assert.equal(q.get("claimed_at"),"is.null");assert.equal(q.get("or"),null);
    return J(f.row&&!f.row.claimed_at&&f.row.status==="pending"?[{id:f.row.id}]:[]);
   }
   return J(f.row?[f.row]:[]);
  }
  const body=JSON.parse(init.body);
  if(m==="POST"){
   if(f.row)return J({code:"23505"},409);
   f.row=body;return J([f.row],201);
  }
  if(body.claimed_at){
   assert.equal(q.get("claimed_at"),"is.null");assert.ok(q.get("scheduled_for"));
   if(f.row.claimed_at)return J([]);
   f.claims++;f.row={...f.row,...body};return J([f.row]);
  }
  assert.equal(q.get("status"),"eq.pending");assert.ok(q.get("claimed_at")?.startsWith("eq."));
  if(finishFails)return J({error:"network"},503);
  f.row={...f.row,...body};return J([f.row]);
 };
 return f;
}
test("overlapping workers claim once and call provider once",async()=>{
 const f=socialFixture();
 await mock(f.fetch,async()=>{
  const a=await Promise.all([social(req({action:"run-due"})),social(req({action:"run-due"}))]);
  const data=await Promise.all(a.map(r=>r.json()));assert.equal(data.reduce((n,x)=>n+x.published,0),1);assert.equal(f.provider,1);assert.equal(f.claims,1);
 });
});
test("old claim is quarantined, not retried",async()=>{
 const row=scheduled();row.claimed_at=new Date(Date.now()-3600000).toISOString();
 const f=socialFixture({row});
 await mock(f.fetch,async()=>{assert.equal((await (await social(req({action:"run-due"}))).json()).processed,0);assert.equal(f.provider,0);});
});
for(const variant of ["finishFails","providerFails","missingId"]){
 test(variant+": uncertain, then no resend",async()=>{
  const f=socialFixture({[variant]:true});
  await mock(f.fetch,async()=>{
   const d=await(await social(req({action:"run-due"}))).json();assert.equal(d.published,0);assert.equal(d.uncertain,1);
   assert.equal((await(await social(req({action:"run-due"}))).json()).processed,0);assert.equal(f.provider,1);assert.ok(f.row.claimed_at);
  });
 });
}
test("immediate repeated operation is not dispatched twice",async()=>{
 const f=socialFixture({row:null});
 const body={action:"publish-or-schedule",platforms:["facebook"],mediaType:"image",mediaUrl:"https://media.example.test/a.png",caption:"Teste",scheduledFor:"now",operationId:I};
 await mock(f.fetch,async()=>{
  let d=await(await social(req(body))).json();assert.equal(d.results[0].status,"published");
  const id=d.results[0].postId;d=await(await social(req(body))).json();assert.equal(d.results[0].postId,id);assert.equal(d.results[0].status,"published");assert.equal(f.provider,1);
  d=await(await social(req({...body,caption:"Diferente"}))).json();assert.equal(d.results[0].status,"uncertain");assert.equal(f.provider,1);
 });
});
test("cron query secret rejected without touching DB",async()=>{
 await mock(()=>assert.fail("unexpected fetch"),async()=>{
  const r=await cron({env,request:new Request("https://example.test/api/social?action=run-scheduled&secret=secret")});assert.equal(r.status,401);
 });
});
test("unavailable queue never reported as empty success",async()=>{
 await mock(async(url)=>url.endsWith("/auth/v1/user")?J({id:A}):J({},503),async()=>{
  assert.equal((await social(req({action:"status"}))).status,503);assert.equal((await social(req({action:"run-due"}))).status,503);
 });
});
const adjustment={targetUserId:B,operationId:I,amount:5,planName:"Teste",description:"Ajuste"};
test("profile is_admin or configured email alone cannot authorize",async()=>{
 await mock(async(url)=>{assert.ok(url.endsWith("/auth/v1/user"));return J({id:A,email:"a@example.test",email_confirmed_at:"2026-01-01",is_admin:true});},async()=>{
  assert.equal((await admin(req(adjustment,{ADMIN_EMAIL:"a@example.test"}))).status,403);
 });
});
test("account role and list not trusted from mutable profile",async()=>{
 await mock(async(url)=>{
  if(url.endsWith("/auth/v1/user"))return J({id:A,email:"a@example.test"});
  if(url.includes("profiles?id=eq."))return J([{id:A,is_admin:true,credits:12}]);
  if(url.includes("credit_ledger"))return J([]);
  assert.fail("unexpected admin list "+url);
 },async()=>{
  const d=await(await account({env,request:new Request("https://example.test/api/me",{headers:{Authorization:"Bearer fake"}})})).json();assert.equal(d.user.is_admin,false);assert.deepEqual(d.adminUsers,[]);
 });
});
test("invalid fractional adjustment blocked before RPC",async()=>{
 await mock(async(url)=>{assert.ok(url.endsWith("/auth/v1/user"));return J({id:A});},async()=>{
  assert.equal((await admin(req({...adjustment,amount:1.5},{ADMIN_USER_IDS:A}))).status,400);
 });
});
test("RPC failure and malformed success fail closed, no direct writes",async()=>{
 for(const result of [J({error:"failure"},503),J({ok:true,newBalance:5})]){
  let calls=0;
  await mock(async(url,init)=>{
   if(url.endsWith("/auth/v1/user"))return J({id:A});
   assert.ok(url.endsWith("/rpc/nx_admin_adjust_credits"));calls++;assert.equal(JSON.parse(init.body).p_operation,I);return result;
  },async()=>{assert.equal((await admin(req(adjustment,{ADMIN_USER_IDS:A}))).status,503);assert.equal(calls,1);});
 }
});
test("explicitly allowlisted identity invokes atomic RPC and returns confirmed receipt",async()=>{
 let payload;
 await mock(async(url,init)=>{
  if(url.endsWith("/auth/v1/user"))return J({id:A,email:"a@example.test",email_confirmed_at:"2026-01-01"});
  assert.ok(url.endsWith("/rpc/nx_admin_adjust_credits"));payload=JSON.parse(init.body);return J({ok:true,operationId:I,newBalance:5,alreadyApplied:false});
 },async()=>{
  const r=await admin(req(adjustment,{ADMIN_USER_IDS:A}));assert.equal(r.status,200);assert.equal((await r.json()).newBalance,5);assert.equal(payload.p_actor,A);assert.equal(payload.p_target,B);assert.equal(payload.p_amount,5);assert.equal(payload.p_plan,"Teste");
 });
});
