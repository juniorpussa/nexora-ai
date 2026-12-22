import test from "node:test";
import assert from "node:assert/strict";
import {onRequestGet as list,onRequestPost as create,onRequestDelete as remove} from "../functions/api/media-library.js";
import {onRequestPost as social} from "../functions/api/social.js";
import {signItems,PRIVATE_BUCKET,LEGACY_BUCKET,libraryRef,parseLibraryRef} from "../functions/_lib/library-storage.js";
const A="aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa",B="bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb",I="cccccccc-3333-4333-8333-cccccccccccc";
const env={SUPABASE_URL:"https://db.example.test",SUPABASE_ANON_KEY:"fake-anon",SUPABASE_SERVICE_ROLE_KEY:"fake-service",META_APP_ID:"test-id",META_APP_SECRET:"test-secret"};
const row=(uid=A,bucket=PRIVATE_BUCKET)=>({id:I,media_type:"image",storage_bucket:bucket,storage_path:"library/"+uid+"/"+ "a".repeat(64)+".png",file_url:"https://ignored.example.test"});
const J=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{"Content-Type":"application/json"}});
const auth=(opt={})=>({Authorization:"Bearer fake-user",...opt});
const req=(method,path="/api/media-library",body,headers={})=>({env,request:new Request("https://site.example.test"+path,{method,headers:auth(headers),body})});
const signed=(paths)=>paths.map(path=>({path,signedURL:"/object/sign/"+PRIVATE_BUCKET+"/"+path+"?token=fake-token"}));
const original=globalThis.fetch;
async function mocked(fn,run){globalThis.fetch=fn;try{await run();}finally{globalThis.fetch=original;}}
test("list signs only the authenticated owner's private path, preserves legacy, rejects foreign path",async()=>{
 await mocked(async(url,init)=>{
  const u=new URL(url);
  if(u.pathname==="/auth/v1/user")return J({id:A});
  if(u.pathname==="/rest/v1/user_media_library"){assert.equal(u.searchParams.get("user_id"),"eq."+A);assert.equal(u.searchParams.get("id"),"eq."+I);return J([row(),row(B),row(A,LEGACY_BUCKET)]);}
  assert.equal(u.pathname,"/storage/v1/object/sign/"+PRIVATE_BUCKET);
  assert.equal(init.headers.apikey,env.SUPABASE_SERVICE_ROLE_KEY);
  const b=JSON.parse(init.body);assert.equal(b.expiresIn,900);assert.deepEqual(b.paths,[row().storage_path]);return J(signed(b.paths));
 },async()=>{const res=await list(req("GET","/api/media-library?id="+I));assert.equal(res.status,200);const d=await res.json();assert.match(d.items[0].file_url,/token=fake-token/);assert.equal(d.items[1].file_url,null);assert.match(d.items[2].file_url,/object\/public\/nexora-social-media/);});
});
test("no token: no DB/storage access",async()=>{
 await mocked(async()=>{assert.fail("unexpected fetch");},async()=>{const r=await list({env,request:new Request("https://site.example.test/api/media-library")});assert.equal(r.status,401);});
});
test("foreign or wrong-path signed URL rejected",async()=>{
 await mocked(async()=>J([{path:row().storage_path,signedURL:"https://other.example.test/storage/v1/object/sign/"+PRIVATE_BUCKET+"/"+row().storage_path+"?token=x"}]),async()=>{assert.equal((await signItems(env,A,[row()]))[0].file_url,null);});
});
test("external URL import refused without DB write",async()=>{
 await mocked(async(url)=>{assert.match(url,/auth\/v1\/user$/);return J({id:A});},async()=>{const r=await create(req("POST","/api/media-library",JSON.stringify({fileUrl:"https://example.test/a.png",mediaType:"image"}),{"Content-Type":"application/json"}));assert.equal(r.status,400);assert.equal((await r.json()).code,"IMPORTACAO_PRIVADA_NECESSARIA");});
});
test("binary upload writes private bucket, persists stable locator, returns capability URL",async()=>{
 let uploaded=false,stored;
 await mocked(async(url,init)=>{
  const u=new URL(url),method=init?.method||"GET";
  if(u.pathname==="/auth/v1/user")return J({id:A});
  if(u.pathname==="/storage/v1/object/sign/"+PRIVATE_BUCKET)return J(signed(JSON.parse(init.body).paths));
  if(u.pathname.startsWith("/storage/v1/object/"+PRIVATE_BUCKET+"/library/"+A+"/")){assert.equal(method,"POST");uploaded=true;return J({});}
  if(u.pathname==="/rest/v1/user_media_library"&&method==="GET")return J([]);
  if(u.pathname==="/rest/v1/user_media_library"&&method==="POST"){stored=JSON.parse(init.body);assert.equal(stored.storage_bucket,PRIVATE_BUCKET);assert.equal(stored.user_id,A);assert.match(stored.file_url,/object\/authenticated\//);assert.ok(!stored.file_url.includes("token="));return J([{...stored,id:I}]);}
  assert.fail("unexpected "+u.pathname);
 },async()=>{const r=await create(req("POST","/api/media-library",new Uint8Array([137,80,78,71,13,10,26,10]),{"Content-Type":"image/png"}));assert.equal(r.status,200);assert.ok(uploaded&&stored);assert.match((await r.json()).item.file_url,/token=fake-token/);});
});
test("different account cannot schedule a library item",async()=>{
 await mocked(async(url)=>{const u=new URL(url);if(u.pathname==="/auth/v1/user")return J({id:B});assert.equal(u.pathname,"/rest/v1/user_media_library");assert.equal(u.searchParams.get("user_id"),"eq."+B);return J([row(A)]);},async()=>{const r=await social(req("POST","/api/social",JSON.stringify({action:"publish-or-schedule",libraryId:I,platforms:["facebook"],mediaType:"image",caption:"Teste"}),{"Content-Type":"application/json"}));assert.equal(r.status,404);});
});
test("scheduled job persists library reference, resolves fresh signature only at dispatch",async()=>{
 let stored,signCount=0,facebook=false;
 await mocked(async(url,init)=>{
  const u=new URL(url),method=init?.method||"GET";
  if(u.pathname==="/auth/v1/user")return J({id:A});
  if(u.pathname==="/rest/v1/user_media_library"){assert.equal(u.searchParams.get("user_id"),"eq."+A);return J([row()]);}
  if(u.pathname==="/rest/v1/scheduled_posts"&&method==="POST"){stored={...JSON.parse(init.body),id:"job-test"};assert.equal(stored.media_url,libraryRef(I));return J([stored]);}
  if(u.pathname==="/rest/v1/scheduled_posts"&&method==="GET")return J([{id:stored.id}]);
  if(u.pathname==="/rest/v1/scheduled_posts"&&method==="PATCH"){if(JSON.parse(init.body).claimed_at)return J([stored]);assert.equal(JSON.parse(init.body).status,"published");return J({});}
  if(u.pathname==="/storage/v1/object/sign/"+PRIVATE_BUCKET){signCount++;const b=JSON.parse(init.body);assert.equal(b.expiresIn,3600);return J(signed(b.paths));}
  if(u.pathname==="/rest/v1/social_connections")return J([{status:"connected",platform:"facebook",account_id:"fake-account",access_token:"fake-social-token"}]);
  if(u.hostname==="graph.facebook.com"){assert.match(init.body.get("url"),/token=fake-token/);facebook=true;return J({id:"fake-post"});}
  assert.fail("unexpected "+url);
 },async()=>{
  const r=await social(req("POST","/api/social",JSON.stringify({action:"publish-or-schedule",libraryId:I,platforms:["facebook"],mediaType:"image",caption:"Teste",scheduledFor:new Date(Date.now()+3600000).toISOString()}),{"Content-Type":"application/json"}));assert.equal(r.status,200);assert.equal((await r.json()).results[0].status,"pending");assert.equal(signCount,0);
  assert.equal(parseLibraryRef(stored.media_url),I);
  const due=await social(req("POST","/api/social",JSON.stringify({action:"run-due"}),{"Content-Type":"application/json"}));assert.equal(due.status,200);assert.equal((await due.json()).published,1);assert.equal(signCount,1);assert.ok(facebook);
 });
});
test("deletion blocked when publication scheduled",async()=>{
 await mocked(async(url,init)=>{const u=new URL(url);assert.notEqual(init?.method,"DELETE");if(u.pathname==="/auth/v1/user")return J({id:A});if(u.pathname==="/rest/v1/user_media_library")return J([row()]);assert.equal(u.pathname,"/rest/v1/scheduled_posts");return J([{id:"job"}]);},async()=>{const r=await remove(req("DELETE","/api/media-library?id="+I));assert.equal(r.status,409);assert.equal((await r.json()).code,"MIDIA_AGENDADA");});
});
