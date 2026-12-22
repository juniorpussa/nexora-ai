import test from "node:test";
import assert from "node:assert/strict";
import {onRequestPost as social} from "../functions/api/social.js";
import {socialPath,PRIVATE_BUCKET} from "../functions/_lib/library-storage.js";
const A="aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa",B="bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb",I="cccccccc-3333-4333-8333-cccccccccccc";
const env={SUPABASE_URL:"https://db.example.test",SUPABASE_ANON_KEY:"fake-anon",SUPABASE_SERVICE_ROLE_KEY:"fake-service",META_APP_ID:"test-id",META_APP_SECRET:"test-secret"};
const path="social/"+A+"/"+I+".png",ref="nx-social:"+path;
const J=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{"Content-Type":"application/json"}});
const req=(body,token=true,upload=false)=>({env,request:new Request("https://site.example.test/api/social"+(upload?"?action=upload-media":""),{method:"POST",headers:{...(token?{Authorization:"Bearer user"}:{}),"Content-Type":upload?"image/png":"application/json"},body:upload?body:JSON.stringify(body)})});
const publish=(extra={})=>({action:"publish-or-schedule",platforms:["facebook"],mediaType:"image",caption:"Teste",scheduledFor:new Date(Date.now()+3600000).toISOString(),...extra});
async function mocked(fn,run){const orig=globalThis.fetch;globalThis.fetch=fn;try{await run();}finally{globalThis.fetch=orig;}}
test("anonymous upload blocked before storage",async()=>{
 await mocked(async()=>assert.fail("unexpected fetch"),async()=>assert.equal((await social(req(new Uint8Array([1]),false,true))).status,401));
});
test("upload stores private per-user file and returns only stable reference",async()=>{
 let uploaded;
 await mocked(async(url,init)=>{
  const u=new URL(url);
  if(u.pathname==="/auth/v1/user")return J({id:A});
  assert.match(u.pathname,new RegExp("^/storage/v1/object/"+PRIVATE_BUCKET+"/social/"+A+"/[a-f0-9-]+\\.png$"));
  assert.equal(init.headers["x-upsert"],"false");assert.equal(init.headers.Authorization,"Bearer fake-service");
  uploaded=u.pathname.split("/"+PRIVATE_BUCKET+"/")[1];return J({});
 },async()=>{
  const r=await social(req(new Uint8Array([137,80,78,71,13,10,26,10]),true,true));
  assert.equal(r.status,200);const d=await r.json();assert.equal(d.ref,"nx-social:"+uploaded);assert.equal(d.url,undefined);assert.equal(d.bytes,8);
 });
});
test("another user's reference, wrong media type and traversal cannot be scheduled",async()=>{
 await mocked(async(url)=>{assert.match(url,/auth\/v1\/user$/);return J({id:B});},async()=>{
  assert.equal((await social(req(publish({socialRef:ref})))).status,404);
 });
 await mocked(async(url)=>{assert.match(url,/auth\/v1\/user$/);return J({id:A});},async()=>{
  assert.equal((await social(req(publish({socialRef:ref,mediaType:"video"})))).status,404);
  assert.equal((await social(req(publish({socialRef:"nx-social:social/"+A+"/../"+I+".png"})))).status,404);
 });
 assert.equal(socialPath(A,ref,"image"),path);
});
test("raw project storage URL cannot bypass ownership",async()=>{
 await mocked(async(url)=>{assert.match(url,/auth\/v1\/user$/);return J({id:A});},async()=>{
  for(const type of ["public/nexora-social-media","sign/nexora-private-media"]){
   const r=await social(req(publish({mediaUrl:env.SUPABASE_URL+"/storage/v1/object/"+type+"/example.png?token=x"})));assert.equal(r.status,400);
  }
 });
});
test("missing private object fails without scheduling",async()=>{
 await mocked(async(url,init)=>{if(url.endsWith("/auth/v1/user"))return J({id:A});assert.ok(url.endsWith("/object/sign/"+PRIVATE_BUCKET));return J([{path,error:"not found"}]);},async()=>{
  assert.equal((await social(req(publish({socialRef:ref})))).status,404);
 });
});
test("schedule stores only reference and dispatch generates fresh capability",async()=>{
 let stored;const ttls=[];let sent=false;
 await mocked(async(url,init)=>{
  const u=new URL(url),method=init?.method||"GET";
  if(u.pathname==="/auth/v1/user")return J({id:A});
  if(u.pathname==="/storage/v1/object/sign/"+PRIVATE_BUCKET){const b=JSON.parse(init.body);ttls.push(b.expiresIn);assert.deepEqual(b.paths,[path]);return J([{path,signedURL:"/object/sign/"+PRIVATE_BUCKET+"/"+path+"?token=test-"+b.expiresIn}]);}
  if(u.pathname==="/rest/v1/scheduled_posts"&&method==="POST"){stored={...JSON.parse(init.body),id:"job"};assert.equal(stored.media_url,ref);return J([stored]);}
  if(u.pathname==="/rest/v1/scheduled_posts"&&method==="GET"){assert.equal(u.searchParams.get("user_id"),"eq."+A);return J([{id:stored.id}]);}
  if(u.pathname==="/rest/v1/scheduled_posts"&&method==="PATCH"){const b=JSON.parse(init.body);if(b.claimed_at)return J([stored]);assert.equal(b.status,"published");assert.ok(!JSON.stringify(b).includes("token="));return J({});}
  if(u.pathname==="/rest/v1/social_connections")return J([{status:"connected",platform:"facebook",account_id:"fake",access_token:"fake-token"}]);
  if(u.hostname==="graph.facebook.com"){assert.match(init.body.get("url"),/token=test-3600$/);sent=true;return J({id:"fake-post"});}
  assert.fail("unexpected "+url);
 },async()=>{
  const r=await social(req(publish({socialRef:ref})));assert.equal(r.status,200);assert.equal((await r.json()).results[0].status,"pending");assert.deepEqual(ttls,[60]);
  const due=await social(req({action:"run-due"}));assert.equal((await due.json()).published,1);assert.deepEqual(ttls,[60,3600]);assert.ok(sent);
 });
});

const cancelBody = {action:"cancel-scheduled",postId:I};
function assertCancelFilter(url,init,owner=A) {
 const u=new URL(url);
 assert.equal(u.pathname,"/rest/v1/scheduled_posts");
 assert.equal(u.searchParams.get("id"),"eq."+I);
 assert.equal(u.searchParams.get("user_id"),"eq."+owner);
 assert.equal(u.searchParams.get("status"),"eq.pending");
 assert.equal(u.searchParams.get("claimed_at"),"is.null");
 assert.equal(u.searchParams.get("select"),"id,status");
 assert.equal(init.method,"PATCH");
 assert.equal(init.headers.Prefer,"return=representation");
 assert.equal(init.headers.Authorization,"Bearer fake-service");
 assert.deepEqual(JSON.parse(init.body),{status:"cancelled"});
}
test("anonymous cancellation blocked before database",async()=>{
 await mocked(async()=>assert.fail("unexpected fetch"),async()=>{
  assert.equal((await social(req(cancelBody,false))).status,401);
 });
});
test("invalid cancellation id rejected without database write",async()=>{
 await mocked(async(url)=>{assert.ok(url.endsWith("/auth/v1/user"));return J({id:A});},async()=>{
  assert.equal((await social(req({...cancelBody,postId:"invalid"}))).status,400);
 });
});
test("cancel owner pending unclaimed post by atomic filter, preserving history",async()=>{
 await mocked(async(url,init)=>{
  if(url.endsWith("/auth/v1/user"))return J({id:A});
  assertCancelFilter(url,init);return J([{id:I,status:"cancelled"}]);
 },async()=>{
  const r=await social(req(cancelBody));assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{ok:true,postId:I,status:"cancelled"});
 });
});
test("cross-owner cancellation yields same conflict as claimed, finished or absent post",async()=>{
 for(const owner of [A,B]) await mocked(async(url,init)=>{
  if(url.endsWith("/auth/v1/user"))return J({id:owner});
  assertCancelFilter(url,init,owner);return J([]);
 },async()=>{
  const r=await social(req(cancelBody));assert.equal(r.status,409);
  assert.equal((await r.json()).code,"AGENDAMENTO_NAO_CANCELAVEL");
 });
});
test("cancellation fails closed on database error or unexpected result",async()=>{
 for(const result of [J({},500),J(null),J([{id:I,status:"pending"}])]) await mocked(async(url,init)=>{
  if(url.endsWith("/auth/v1/user"))return J({id:A});
  assertCancelFilter(url,init);return result;
 },async()=>{
  const r=await social(req(cancelBody));assert.equal(r.status,503);
  assert.equal((await r.json()).code,"CANCELAMENTO_INDISPONIVEL");
 });
});
