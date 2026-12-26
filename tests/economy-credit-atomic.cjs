"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const source=fs.readFileSync("functions/api/generate.js","utf8");
const start=source.indexOf("async function nxEcoAction("),end=source.indexOf("export async function onRequestPost",start);
const {webcrypto}=require("node:crypto");
let calls=[],reserve={ok:true,charged:3},providerStatus=200,refund={ok:true},timeout=false,existing=[],persist=true;
const fetch=async(url,opt)=>{
 calls.push(url);
 if(url.includes("rpc/nx_economy_reserve"))return {ok:true,json:async()=>reserve};
 if(url.includes("rpc/nx_economy_refund"))return {ok:true,json:async()=>refund};
 if(url.startsWith("https://db/"))return {ok:true,json:async()=>existing};
 if(timeout)throw Error("timeout");
 return {ok:providerStatus===200,status:providerStatus,json:async()=>({request_id:"abc"})};
};
const ctx={fetch,URL,TextEncoder,crypto:webcrypto,AbortSignal, FAL_QUEUE_BASE:"https://queue.fal.run",NX_ECO_TOTAL:.60,
nxEcoPayloads:async()=>({video:{endpoint_id:"minimax/h3-max-turbo/image-to-video",input:{duration:10}},voice:{endpoint_id:"tts",input:{text:"test"}},textClean:"test"}),
nxEcoQuote:async()=>[.4,.02],v5JobHeaders:()=>({}),v5JobPut:async()=>persist,
jsonResponse:(value,status=200)=>({value,status}),extractMediaUrls:()=>({}),normalizeFalQueueUrl:()=>"",buildQueueUrlFromRequestId:()=> "https://queue.fal.run/minimax/h3-max-turbo/image-to-video/requests/abc/status"};
const run=vm.runInNewContext(source.slice(start,end)+"\n;nxEcoAction",ctx);
const args=["nx_economy_clip",{runId:"01234567-89ab-cdef-0123-456789abcdef"},{env:{SUPABASE_URL:"https://db"},user:{id:"owner"},falKey:"test"}];
const count=(s)=>calls.filter(x=>x.includes(s)).length;
(async()=>{
 let r=await run(...args);assert.equal(r.status,200);assert.equal(count("nx_economy_reserve"),1);assert.equal(count("queue.fal.run"),1);
 calls=[];reserve={ok:false,reason:"duplicate"};r=await run(...args);assert.equal(r.status,409);assert.equal(count("queue.fal.run"),0);
 calls=[];reserve={ok:false,reason:"insufficient"};r=await run(...args);assert.equal(r.status,402);assert.equal(count("queue.fal.run"),0);
 calls=[];reserve={ok:true,charged:3};providerStatus=422;r=await run(...args);assert.equal(count("nx_economy_refund"),1);assert.equal(count("queue.fal.run"),1);
 calls=[];refund={ok:false};r=await run(...args);assert.equal(r.value.code,"NX_ECO_REFUND_PENDING");assert.equal(count("nx_economy_refund"),1);
 calls=[];providerStatus=429;r=await run(...args);assert.equal(count("nx_economy_refund"),0);
 calls=[];timeout=true;r=await run(...args);assert.equal(r.value.code,"NX_ECO_UNCERTAIN");assert.equal(count("nx_economy_refund"),0);
 calls=[];timeout=false;providerStatus=200;persist=false;r=await run(...args);assert.equal(r.value.code,"NX_ECO_UNCERTAIN");assert.equal(count("nx_economy_refund"),0);
 assert.doesNotMatch(source.slice(start,end),/deductUserCredits|refundUserCredits/);
 console.log("Economy: atomic RPC reserve, duplicate/insufficient fail closed, definitive rejection refunds, ambiguous result never refunds or retries.");
})().catch(e=>{console.error(e);process.exitCode=1});
