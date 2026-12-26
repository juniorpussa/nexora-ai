"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),crypto=require("node:crypto");
const html=fs.readFileSync("index.html","utf8"),workerCode=fs.readFileSync("nexora-caption-worker.js","utf8");
const src=fs.readFileSync("nexora-local-caption.js","utf8");
const voice=new Blob(["test paid voice bytes"],{type:"audio/mpeg"});
const hash=crypto.createHash("sha256").update("test paid voice bytes").digest("hex");
const word={text:"Hello",timestamp:[.12,.32]};
let current,closed=0,events=[];
class Worker {
  constructor(url,opts){assert.match(url,/nexora-caption-worker/);assert.equal(opts.type,"module");current=this;}
  postMessage(msg,transfer){events.push(msg.type);
    if(msg.type==="transcribe"){assert.equal(msg.audio.length,16000);assert.equal(transfer[0],msg.audio.buffer);assert.ok(["pt","en","es"].includes(msg.language));}
    if(this.pause)return;
    queueMicrotask(()=>{this.onmessage({data:{id:msg.id,type:"progress",message:"test"}});this.onmessage({data:{id:msg.id,type:"result",result:msg.type==="prepare"?true:[word]}})});
  }
  terminate(){closed++}
}
class AC{async decodeAudioData(){return {duration:1}}async close(){}}
class OC{constructor(c,n,s){assert.equal(c,1);assert.equal(n,16000);assert.equal(s,16000)} createBufferSource(){return{connect(){},start(){}}}async startRendering(){return{getChannelData(){return new Float32Array(16000)}}}}
const win={Worker,AudioContext:AC,OfflineAudioContext:OC,crypto:crypto.webcrypto,setTimeout,clearTimeout,document:{getElementById(){return null}}};
const ctx={window:win,Blob,Uint8Array,Float32Array,Number,Array,Error,String,Math,Promise};
vm.runInNewContext(src,ctx);
const q=win.NX_LOCAL_CAPTION;
(async()=>{
 let progress=[];await q.prepare({onProgress:m=>progress.push(m)});assert.equal(progress.length,1);
 for(const lang of ["pt","en","es"]){
   const d=await q.request(voice,lang);assert.equal(d.audioSha256,hash);assert.equal(d.duration,1);assert.equal(d.chunks[0].text,"Hello");assert.equal(d.chunks[0].timestamp[0],.12);
 }
 assert.deepEqual(events,["prepare","transcribe","transcribe","transcribe"]);
 assert.throws(()=>q.browserDocument([{text:"bad",timestamp:[.2,null]}],hash,1),/sem tempo/);
 assert.throws(()=>q.browserDocument([{text:"bad",timestamp:[.4,1.1]}],hash,1),/fora da duração/);
 assert.throws(()=>q.browserDocument([{text:"bad",timestamp:[.4,.5]},{text:"out",timestamp:[.1,.2]}],hash,1),/tempos inválidos/);
 await assert.rejects(q.request(voice,"xx"),/inválida/);
 current.pause=true;
 const ac=new AbortController(),p=q.request(voice,"pt",{signal:ac.signal});setTimeout(()=>ac.abort(),10);
 await assert.rejects(p,/cancelada/);assert.equal(closed,1);
 await q.prepare();assert.equal(events.at(-1),"prepare");
 assert.match(workerCode,/return_timestamps:"word"/);assert.match(workerCode,/task:"transcribe"/);assert.match(workerCode,/device:"wasm"/);
 assert.match(html,/nexora-local-caption\.js\?v=4/);assert.match(html,/await window\.NX_LOCAL_CAPTION\.prepare/);
 assert.ok(html.indexOf("await window.NX_LOCAL_CAPTION.prepare")<html.indexOf('task:"nx_economy_quote"'));
 assert.match(html,/if\(autoFinish&&!ctrl\.signal\.aborted\)await nxEcoFinish\(s\)/);
 console.log("Browser captions: PT/EN/ES dispatch, byte hash, resampling, abort, reuse, invalid timestamps rejected; mocked ASR only.");
})().catch(e=>{console.error(e);process.exitCode=1});
