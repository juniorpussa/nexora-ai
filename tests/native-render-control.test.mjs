import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorkerIdentityVerifier, WORKER_AUDIENCE } from "../functions/_lib/native-render-worker-identity.js";
import { createNativeStatusHandler } from "../functions/_lib/native-render-status.js";

const subject="112010400000000710080", now=1800000000;
const workerEnv={NATIVE_RENDER_WORKER_SUBJECT:subject};
const kpair=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
const other=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
const jwk={...await crypto.subtle.exportKey("jwk",kpair.publicKey),alg:"RS256",kid:"test-key",use:"sig"};
const encode=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
const goodClaims={sub:subject,azp:subject,iss:"https://accounts.google.com",aud:WORKER_AUDIENCE,iat:now-50,exp:now+3550};
async function jwt(claims={},header={},signer=kpair.privateKey) {
  const input=encode({alg:"RS256",kid:"test-key",typ:"JWT",...header})+"."+encode({...goodClaims,...claims});
  const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",signer,new TextEncoder().encode(input));
  return input+"."+Buffer.from(sig).toString("base64url");
}
function fixture() {
  let calls=0;
  const verify=createWorkerIdentityVerifier({clock:()=>now*1000,fetcher:async(url,opts)=>{
    calls++; assert.equal(url,"https://www.googleapis.com/oauth2/v3/certs"); assert.equal(opts.redirect,"manual");
    return Response.json({keys:[jwk]},{headers:{"cache-control":"public,max-age=300"}});
  }});
  return {verify,calls:()=>calls};
}
const workerReq=token=>new Request(WORKER_AUDIENCE,{headers:{authorization:"Bearer "+token}});
test("valid signed Google-shaped token from exact worker; key cache reused",async()=>{
  const f=fixture(),req=workerReq(await jwt());
  assert.equal(await f.verify(req,workerEnv),true); assert.equal(await f.verify(req,workerEnv),true); assert.equal(f.calls(),1);
});
for(const [name,change] of Object.entries({
  issuer:{iss:"https://evil.example"},audience:{aud:"https://evil.example"},otherWorker:{sub:"112010400000000710081"},
  otherAuthorizedParty:{azp:"112010400000000710081"},expired:{iat:now-3650,exp:now-1},
  future:{iat:now+31,exp:now+3600},longLifetime:{exp:now+3601},nbf:{nbf:now+1},arrayAudience:{aud:[WORKER_AUDIENCE]}
})) test("reject "+name+" before key fetch",async()=>{const f=fixture();assert.equal(await f.verify(workerReq(await jwt(change)),workerEnv),false);assert.equal(f.calls(),0);});
test("reject forged signature",async()=>assert.equal(await fixture().verify(workerReq(await jwt({}, {},other.privateKey)),workerEnv),false));
for(const [name,header] of Object.entries({algorithm:{alg:"none"},keyUrl:{jku:"https://evil.example"},crit:{crit:["xyz"]},embeddedKey:{jwk}}))
test("reject "+name,async()=>{const f=fixture();assert.equal(await f.verify(workerReq(await jwt({},header)),workerEnv),false);assert.equal(f.calls(),0);});
test("reject missing worker config",async()=>{const f=fixture();assert.equal(await f.verify(workerReq(await jwt()),{}),false);assert.equal(f.calls(),0);});
test("issuer outage fails closed",async()=>{const verify=createWorkerIdentityVerifier({clock:()=>now*1000,fetcher:async()=>new Response(null,{status:503})});assert.equal(await verify(workerReq(await jwt()),workerEnv),false);});

const owner="00000000-0000-4000-8000-000000000001", job="00000000-0000-4000-8000-000000000002";
const env={NATIVE_RENDER_STATUS_ENABLED:"true",SUPABASE_URL:"https://abc.supabase.co",SUPABASE_ANON_KEY:"anon-mock",SUPABASE_SERVICE_ROLE_KEY:"service-mock"};
const request=(q="?job="+job,token="Bearer user-token",method="GET")=>new Request("https://nexoramotion.com/api/native-render-status"+q,{method,headers:token?{authorization:token}:{}});
const run=(handler,req=request(),config=env)=>handler({request:req,env:config});
const row={job_id:job,job_status:"succeeded",updated_at:"2027-01-01T00:00:00Z",result_object:"private/path",lease_token:"never expose",result_sha256:"hidden",result_bytes:100};
function statusFixture({authStatus=200,rows=[row],rpcStatus=200}={}) {
  const calls=[];
  const handler=createNativeStatusHandler({fetcher:async(url,opts)=>{
    calls.push([url,opts]);
    if(url.endsWith("/auth/v1/user")) return Response.json({id:owner},{status:authStatus});
    assert.equal(url,"https://abc.supabase.co/rest/v1/rpc/nx_render_status");
    assert.deepEqual(JSON.parse(opts.body),{p_owner:owner,p_job:job}); assert.equal(opts.headers.Authorization,"Bearer service-mock");
    return Response.json(rows,{status:rpcStatus});
  }});
  return {handler,calls};
}
test("off by default: no auth or DB requests",async()=>{const f=statusFixture();assert.equal((await run(f.handler,request(),{})).status,404);assert.equal(f.calls.length,0);});
test("status successful, identity pinning, no sensitive fields",async()=>{const f=statusFixture(),r=await run(f.handler);assert.equal(r.status,200);assert.match(r.headers.get("cache-control"),/no-store/);assert.deepEqual(await r.json(),{ok:true,jobId:job,status:"succeeded",updatedAt:row.updated_at});assert.equal(f.calls.length,2);assert.equal(f.calls[0][1].headers.Authorization,"Bearer user-token");});
test("reject owner override and duplicate job before fetch",async()=>{const f=statusFixture();for(const q of ["?job="+job+"&owner="+owner,"?job="+job+"&job="+job]) assert.equal((await run(f.handler,request(q))).status,400);assert.equal(f.calls.length,0);});
test("reject absent bearer and invalid method",async()=>{const f=statusFixture();assert.equal((await run(f.handler,request("?job="+job,""))).status,401);assert.equal((await run(f.handler,request("?job="+job,"Bearer user-token","POST"))).status,405);assert.equal(f.calls.length,0);});
test("expired session cannot query queue",async()=>{const f=statusFixture({authStatus:401});assert.equal((await run(f.handler)).status,401);assert.equal(f.calls.length,1);});
test("missing/cross-owner row identical 404",async()=>{const f=statusFixture({rows:[]});assert.equal((await run(f.handler)).status,404);});
test("bad upstream job id, malformed response and unavailable DB fail closed",async()=>{for(const f of [statusFixture({rows:[{...row,job_id:owner}]}),statusFixture({rows:{message:"private internal error"}}),statusFixture({rpcStatus:500})]){const r=await run(f.handler);assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false,code:"UNAVAILABLE"});}});
test("only known failure code exposed",async()=>{const f=statusFixture({rows:[{...row,job_status:"failed",error_code:"render_failed"}]});assert.equal((await (await run(f.handler)).json()).errorCode,"render_failed");const g=statusFixture({rows:[{...row,job_status:"failed",error_code:"private error"}]});assert.equal((await run(g.handler)).status,503);});
test("reject nonproject configured origin before sending credentials",async()=>{const f=statusFixture();assert.equal((await run(f.handler,request(),{...env,SUPABASE_URL:"https://evil.example"})).status,503);assert.equal(f.calls.length,0);});


test("reject Google JWKS redirect without following",async()=>{
  let calls=0;
  const verify=createWorkerIdentityVerifier({clock:()=>now*1000,fetcher:async(_,opts)=>{
    calls++;assert.equal(opts.redirect,"manual");
    return new Response(null,{status:302,headers:{location:"https://evil.example"}});
  }});
  assert.equal(await verify(workerReq(await jwt()),workerEnv),false);assert.equal(calls,1);
});
test("reject intermediate redirects before processing Supabase data",async()=>{
  for (const f of [statusFixture({authStatus:302}),statusFixture({rpcStatus:307})]) {
    assert.equal((await run(f.handler)).status,503);
    assert.ok(f.calls.every(([,opts])=>opts.redirect==="manual"));
  }
});
