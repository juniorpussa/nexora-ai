"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const backend=fs.readFileSync("functions/api/generate.js","utf8"),html=fs.readFileSync("index.html","utf8");
const start=backend.indexOf("async function nxEcoHistory("),end=backend.indexOf("async function nxEcoAction(",start);
assert.ok(start>0&&end>start);
const id="01234567-89ab-cdef-0123-456789abcdef",url="https://queue.fal.run/minimax/h3-max-turbo/image-to-video/requests/abc123";
let calls=[],rows=[],status="COMPLETED",failDb=false,redirect=false;
const jsonResponse=(value,status=200)=>({value,status});
const fetch=async(input,options)=>{
 const u=new URL(input);
 calls.push({url:u,options});
 assert.equal(options.method,"GET");
 if(u.hostname==="db.example"){
   assert.equal(u.searchParams.get("user_id"),"eq.owner");
   assert.equal(u.searchParams.get("step"),"in.(eco_video,eco_voice)");
   assert.ok(!u.searchParams.get("select").includes("regen_token"));
   return {ok:!failDb,json:async()=>rows};
 }
 assert.equal(u.hostname,"queue.fal.run");
 assert.equal(options.redirect,"manual");
 assert.equal(options.headers.Authorization,"Key provider-secret");
 if(redirect)return {ok:false,status:302,type:"basic",headers:{get:()=>"https://evil.example/"}};
 return {ok:true,status:200,json:async()=>u.pathname.endsWith("/status")?{status}:{video:{url:"https://v3.fal.media/files/paid.mp4"}}};
};
const nxEcoHistory=vm.runInNewContext(backend.slice(backend.indexOf("async function fetchFalQueueNoRedirect("),backend.indexOf("function buildQueueUrlFromRequestId("))+backend.slice(start,end)+"\n;nxEcoHistory",{fetch,URL,URLSearchParams,AbortSignal,jsonResponse,v5JobHeaders:()=>({Authorization:"Bearer db-secret"}),normalizeFalQueueUrl:x=>x,extractMediaUrls:x=>({videoUrl:x.video?.url})});
const ctx={env:{SUPABASE_URL:"https://db.example"},falKey:"provider-secret",user:{id:"owner"}};
const video={client_run:"eco:"+id,step:"eco_video",state:"submitted",updated_at:"2026-12-26T19:00:00Z",charged:3,status_url:url+"/status",response_url:url,regen_token:"secret"};
(async()=>{
 rows=[video];let result=await nxEcoHistory({},ctx);
 assert.equal(result.status,200);assert.equal(result.value.jobs.length,1);assert.equal(result.value.jobs[0].video.credits,3);assert.equal(calls.length,1);assert.equal(calls[0].url.searchParams.get("client_run"),"like.eco:*");
 assert.ok(!JSON.stringify(result).includes("secret"));assert.ok(!JSON.stringify(result).includes("queue.fal"));
 calls=[];result=await nxEcoHistory({runId:id},ctx);
 assert.equal(calls.length,3);assert.equal(calls[0].url.searchParams.get("client_run"),"eq.eco:"+id);
 assert.equal(result.value.jobs[0].video.url,"https://v3.fal.media/files/paid.mp4");assert.equal(result.value.charged,0);
 calls=[];redirect=true;result=await nxEcoHistory({runId:id},ctx);assert.equal(calls.length,2);assert.equal(result.value.jobs[0].video.url,"");assert.equal(result.value.jobs[0].video.providerStatus,"UNAVAILABLE");redirect=false;
 calls=[];status="IN_PROGRESS";result=await nxEcoHistory({runId:id},ctx);assert.equal(calls.length,2);assert.equal(result.value.jobs[0].video.url,"");
 calls=[];rows=[{...video,status_url:"https://evil.example/requests/abc/status"}];result=await nxEcoHistory({runId:id},ctx);assert.equal(calls.length,1);assert.equal(result.value.jobs[0].video.url,"");
 calls=[];rows=[{...video,response_url:url.replace("abc123","another")}];result=await nxEcoHistory({runId:id},ctx);assert.equal(calls.length,1);
 calls=[];rows=[{...video,client_run:"eco:76543210-89ab-cdef-0123-456789abcdef"}];result=await nxEcoHistory({runId:id},ctx);assert.equal(result.status,404);assert.equal(calls.length,1);
 calls=[];result=await nxEcoHistory({runId:"invalid"},ctx);assert.equal(result.status,400);assert.equal(calls.length,0);
 calls=[];rows=[video];failDb=true;result=await nxEcoHistory({},ctx);assert.equal(result.status,503);assert.equal(calls.length,1);
 assert.ok(backend.indexOf('if (action === "nx_economy_history") return nxEcoHistory')>backend.indexOf("const user = await getAuthenticatedUser(env, token);",backend.indexOf("export async function onRequestPost")));
 const readOnly=html.slice(html.indexOf("function nxEcoRecoveredSession("),html.indexOf("function nxEcoRecovery(s,message)"));
 assert.doesNotMatch(readOnly,/nx_economy_clip|nx_economy_voice|NX_PAID\.explicit|nxEconomyBuild/);
 assert.match(html,/else if\(!s\.readOnly&&\(!s\.voice\|\|!s\.video\)\)/);
 assert.match(html,/if\(resume&&nxEcoSession\?\.readOnly\)/);
 console.log("Recuperação: consulta autenticada e isolada, somente GET, sem reenvio, mídia validada, histórico indisponível tratado.");
})().catch(e=>{console.error(e);process.exitCode=1});
