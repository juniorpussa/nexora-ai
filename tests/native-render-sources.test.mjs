import {test} from "node:test";
import assert from "node:assert/strict";
import {resolveNativeSources} from "../functions/_lib/native-render-sources.js";
const owner="00000000-0000-4000-8000-000000000001",runId="00000000-0000-4000-8000-000000000002";
const env={SUPABASE_URL:"https://project.supabase.co",SUPABASE_ANON_KEY:"anon-mock",SUPABASE_SERVICE_ROLE_KEY:"service-mock",FAL_KEY:"fal-mock"};
const video={user_id:owner,client_run:"eco:"+runId,step:"eco_video",state:"submitted",charged:3,regen_token:"a".repeat(64),
 status_url:"https://queue.fal.run/minimax/h3-max-turbo/requests/video-123/status",response_url:"https://queue.fal.run/minimax/h3-max-turbo/requests/video-123",video_url:null};
const voice={...video,step:"eco_voice",charged:1,regen_token:"b".repeat(64),status_url:"https://queue.fal.run/fal-ai/elevenlabs/requests/voice-456/status",response_url:"https://queue.fal.run/fal-ai/elevenlabs/requests/voice-456"};
function fixture(rows=[video,voice],override={}){
 const calls=[];
 return {calls,fetcher:async(url,opts)=>{
  calls.push({url,opts});
  assert.equal(opts.method,"GET");assert.equal(opts.redirect,"manual");
  if(url.startsWith("https://project.supabase.co/")) {
    assert.equal(opts.headers.Authorization,"Bearer service-mock");
    const p=new URL(url).searchParams;
    assert.equal(p.get("user_id"),"eq."+owner);assert.equal(p.get("client_run"),"eq.eco:"+runId);
    return Response.json(rows);
  }
  assert.equal(new URL(url).origin,"https://queue.fal.run");assert.equal(opts.headers.Authorization,"Key fal-mock");
  if(Object.hasOwn(override,url))return override[url];
  if(url.endsWith("/status"))return Response.json({status:"COMPLETED",response_url:url.slice(0,-7)});
  if(url===video.response_url)return Response.json({video:{url:"https://v3.fal.media/files/test/base.mp4"}});
  if(url===voice.response_url)return Response.json({audio:{url:"https://v3.fal.media/files/test/voice.mp3"}});
  throw Error("unexpected call");
 }};
}
const run=f=>resolveNativeSources({env,ownerId:owner,runId,fetcher:f.fetcher});
test("resolve already charged outputs with GET only and verified owner",async()=>{
 const f=fixture(),result=await run(f);
 assert.deepEqual(result,{ownerId:owner,runId,video:{url:"https://v3.fal.media/files/test/base.mp4",receiptHash:video.regen_token},voice:{url:"https://v3.fal.media/files/test/voice.mp3",receiptHash:voice.regen_token}});
 assert.equal(f.calls.length,5);
});
test("accept a direct trusted provider receipt without querying FAL",async()=>{
 const f=fixture([{...video,status_url:null,response_url:null,video_url:"https://v3.fal.media/base.mp4"},{...voice,status_url:null,response_url:null,video_url:"https://v3.fal.media/voice.mp3"}]);
 assert.equal((await run(f)).video.url,"https://v3.fal.media/base.mp4");assert.equal(f.calls.length,1);
});
for(const [name,rows] of Object.entries({
 missing:[video],duplicates:[video,video],extra:[video,voice,voice],crossOwner:[video,{...voice,user_id:runId}],
 otherRun:[video,{...voice,client_run:"eco:"+owner}],unpaid:[video,{...voice,charged:0}],
 wrongCost:[video,{...voice,charged:"1"}],badHash:[video,{...voice,regen_token:"bad"}],
 reserved:[video,{...voice,state:"reserved"}],failed:[video,{...voice,state:"failed"}],
 wrongProvider:[video,{...voice,status_url:"https://evil.example/requests/x/status"}],
 wrongStep:[video,{...voice,status_url:video.status_url,response_url:video.response_url}],
 mismatchedResponse:[video,{...voice,response_url:"https://queue.fal.run/fal-ai/elevenlabs/requests/other"}],
 untrustedDirect:[video,{...voice,status_url:null,response_url:null,video_url:"https://fal.media.evil.example/voice.mp3"}],
 malformedQueue:[video,{...voice,status_url:voice.status_url+"?x=1"}],
 credentialQueue:[video,{...voice,status_url:"https://key@queue.fal.run/fal-ai/elevenlabs/requests/x/status"}]
})) test("reject "+name+" before FAL access",async()=>{
 const f=fixture(rows);await assert.rejects(run(f),/NATIVE_SOURCE_UNAVAILABLE/);assert.equal(f.calls.length,1);
});
for(const [name,override] of Object.entries({
 pending:{[video.status_url]:Response.json({status:"IN_PROGRESS"})},
 redirect:{[video.status_url]:new Response(null,{status:302,headers:{location:"https://evil.example"}})},
 forgedResponse:{[video.status_url]:Response.json({status:"COMPLETED",response_url:voice.response_url})},
 invalidMedia:{[video.response_url]:Response.json({video:{url:"https://evil.example/base.mp4"}})},
 genericMedia:{[video.response_url]:Response.json({url:"https://v3.fal.media/base.mp4"})}
}))test("reject "+name+" without paid calls",async()=>{
 const f=fixture([video,voice],override);await assert.rejects(run(f),/NATIVE_SOURCE_UNAVAILABLE/);
 assert.ok(f.calls.every(x=>x.opts.method==="GET"));
});
test("invalid identity and project origin fail before network",async()=>{
 const f=fixture();
 for(const args of [{ownerId:"x"},{runId:"x"},{env:{...env,SUPABASE_URL:"https://evil.example"}}]){
  await assert.rejects(resolveNativeSources({env,ownerId:owner,runId,fetcher:f.fetcher,...args}),/NATIVE_SOURCE_UNAVAILABLE/);
 }
 assert.equal(f.calls.length,0);
});
