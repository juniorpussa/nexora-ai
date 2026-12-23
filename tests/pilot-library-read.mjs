import test from "node:test";
import assert from "node:assert/strict";
import {releaseGate} from "../functions/_middleware.js";
import {onRequestGet as list} from "../functions/api/media-library.js";

const A="aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa", B="bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb";
const env={NEXORA_RELEASE_MODE:"pilot-v5",NEXORA_PILOT_HOST:"pilot.example",NEXORA_PILOT_USER_ID:A,SUPABASE_URL:"https://db.example.test",SUPABASE_ANON_KEY:"fake-anon",SUPABASE_SERVICE_ROLE_KEY:"fake-service",V5_BUDGET_GUARD_STRICT:"1",V5_USD_BUDGET:"1.00",V5_USD_PER_RUN:"0.50",V5_BUDGET_RATES_JSON:JSON.stringify({confirmed:true,validUntil:"2099-01-01T00:00:00Z",stepUsd:{mockup:"0.15"}})};
const path="library/"+A+"/"+"a".repeat(64)+".png";
const id="cccccccc-3333-4333-8333-cccccccccccc";
const original=globalThis.fetch;
function execute({host="pilot.example",method="GET",e=env,token="owner",query="",mock}={}) {
  const request=new Request("https://"+host+"/api/media-library"+query,{method,headers:token?{Authorization:"Bearer "+token}:{}});
  let reaches=0;
  const context={env:e,request,next:()=>{reaches++;return method==="GET"?list({env:e,request}):new Response(null,{status:500});}};
  return releaseGate(context,mock).then(response=>({response,reaches}));
}
test("authorized pilot reads own existing asset; no mutations, no provider",async()=>{
  const calls=[];
  const mock=async(raw,init={})=>{
    const u=new URL(raw); calls.push([u.pathname,init.method||"GET"]);
    assert.equal(u.hostname,"db.example.test");
    if(u.pathname==="/auth/v1/user") return Response.json({id:A});
    if(u.pathname==="/rest/v1/user_media_library"){
      assert.equal(init.method||"GET","GET"); assert.equal(u.searchParams.get("user_id"),"eq."+A);
      assert.equal(u.searchParams.get("id"),"eq."+id);
      return Response.json([{id,storage_bucket:"nexora-private-media",storage_path:path,media_type:"image",file_url:"https://invalid.example.test"}]);
    }
    assert.equal(u.pathname,"/storage/v1/object/sign/nexora-private-media");
    assert.deepEqual(JSON.parse(init.body).paths,[path]);
    return Response.json([{path,signedURL:"/object/sign/nexora-private-media/"+path+"?token=fixture"}]);
  };
  globalThis.fetch=mock;
  try{
    const {response,reaches}=await execute({query:"?id="+id+"&user_id="+B,mock});
    assert.equal(reaches,1);assert.equal(response.status,200);
    assert.equal(response.headers.get("Cache-Control"),"no-store");
    const json=await response.json();assert.equal(json.items.length,1);
    assert.match(json.items[0].file_url,/token=fixture$/);
    assert.equal(calls.filter(([p])=>p==="/auth/v1/user").length,2);
    assert.equal(calls.length,4);
  }finally{globalThis.fetch=original;}
});
test("unauthenticated and different account cannot reach library handler",async()=>{
  const mock=async()=>Response.json({id:B});
  for(const token of ["","other"]) {
    const {response,reaches}=await execute({token,mock});
    assert.equal(response.status,403);assert.equal(reaches,0);
  }
});
test("wrong host, locked mode or missing strict budget config deny read",async()=>{
  const mock=async()=>{assert.fail("unexpected network call");};
  for(const options of [{host:"other.example"},{e:{...env,NEXORA_RELEASE_MODE:"locked"}},{e:{...env,V5_BUDGET_GUARD_STRICT:"0"}}]){
    const {response,reaches}=await execute({...options,mock});assert.equal(response.status,423);assert.equal(reaches,0);
  }
});
test("pilot prohibits write, delete and other methods",async()=>{
  const mock=async()=>{assert.fail("unexpected network call");};
  for(const method of ["POST","DELETE","PATCH","PUT","HEAD"]){
    const {response,reaches}=await execute({method,mock});assert.equal(response.status,423);assert.equal(reaches,0);
  }
});
test("failed authentication service is denied, no library fetch",async()=>{
  const mock=async()=>{throw Error("fixture outage");};
  const {response,reaches}=await execute({mock});assert.equal(response.status,403);assert.equal(reaches,0);
});
