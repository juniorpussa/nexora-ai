"use strict";
const assert=require("node:assert/strict"),{download}=require("../v14/download.cjs"),{scribe}=require("../v14/providers.cjs");
(async()=>{
 const valid="https://v3.fal.media/files/demo.mp3";
 for(const bad of ["https://outside.example/files/1","http://v3.fal.media/files/1","https://fal.media.evil.example/files/1","https://name:pass@fal.media/files/1",valid+"?key=x",valid+"#token","https://v3.fal.media:8443/files/x"]){
  await assert.rejects(download(bad,()=>assert.fail()),/ORIGEM/);
 }
 await download(valid,async(u,o)=>{
  assert.equal(u.href,valid);assert.equal(o.credentials,"omit");assert.equal(o.redirect,"error");assert.equal(o.headers,undefined);assert.equal(o.referrerPolicy,"no-referrer");
  return new Response("ID3demo");
 });
 await assert.rejects(download(valid,()=>new Response("ID3",{status:302})),/DOWNLOAD/);
 await assert.rejects(download(valid,()=>new Response("ID3",{headers:{"content-length":10000001}})),/DOWNLOAD/);
 const data={language_code:"por",language_probability:.99,words:[{text:"Olá",type:"word",start:0,end:.4},{text:" ",type:"spacing"},{text:"mundo",type:"word",start:.5,end:1}]};
 assert.equal(scribe(data,1).words.length,2);
 assert.throws(()=>scribe({...data,language_code:"eng"},1));
 for(const start of [null,.1,1])assert.throws(()=>scribe({...data,words:[data.words[0],{...data.words[2],start}]},1));
 console.log("OK download anônimo e contrato Scribe");
 if(!process.argv.includes("--public-sample"))return;
 const r=await fetch("https://api.fal.ai/v1/models?endpoint_id=fal-ai/elevenlabs/tts/multilingual-v2&expand=openapi-3.0",{credentials:"omit",redirect:"error",signal:AbortSignal.timeout(15000)});
 const schema=(await r.json()).models[0].openapi.components.schemas;
 const url=schema.ElevenlabsTtsMultilingualV2Output.properties.audio.examples[0].url;
 assert(new URL(url).hostname==="v3.fal.media");
 const bytes=await download(url);
 const fs=require("node:fs"),dir=fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(),"audio-v14-"));
 try{
  const info=require("../v14/media.cjs").decodeVoice(dir,bytes);
  console.log("v3.fal.media",bytes.length,info.duration,info.peakDb);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e.name);process.exitCode=1});
