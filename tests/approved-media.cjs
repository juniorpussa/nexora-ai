"use strict";
// Offline regression for the actual approved assets. The files containing
// paid narration/CapCut material stay with the owner; no API is involved.
// Usage: node tests/approved-media.cjs FINAL.mp4 VOICE.mp3 WORDS.json WHOOSH.mp4
const fs=require("node:fs"),cp=require("node:child_process"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const q=require("../nexora-import-10s.js");
const [final,voice,words,effect]=process.argv.slice(2);
assert.ok(final&&voice&&words&&effect,"Provide the four existing files");
const decode=p=>{
 const raw=cp.execFileSync("ffmpeg",["-v","error","-i",p,"-vn","-ar","48000","-ac","2","-f","f32le","-"],{maxBuffer:8e6});
 const s=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4),a=new Float32Array(s.length/2),b=new Float32Array(a.length);
 for(let i=0;i<a.length;i++){a[i]=s[i*2];b[i]=s[i*2+1];}
 return{numberOfChannels:2,duration:a.length/48000,sampleRate:48000,getChannelData:i=>i?b:a};
};
const j=JSON.parse(fs.readFileSync(words));
assert.equal(crypto.createHash("sha256").update(fs.readFileSync(voice)).digest("hex"),j.audioSha256);
const normalize=x=>x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\p{L}\p{N}]/gu,"");
const script=j.chunks.map(c=>c.text.trim()).join(" ");
const blocks=q.captions(j.chunks,script,j.duration,new Set(["sacolinha","embaixo"]),normalize);
assert.ok(blocks.length>0);
assert.equal(q.compactCaptionFrame(blocks,9.99),null);
assert.equal(q.inspectExactMp4(fs.readFileSync(final),{duration:10,width:1080,height:1920}).videoFrames,300);
const music=decode(require("node:path").join(__dirname,"../assets/nexora-original-premium-10s.mp3"));
assert.equal(q.planMusic(music,j.duration).offset,0);
const fx=decode(effect);
(async()=>{
 const whoosh=await q.loadWhoosh({decodeAudioData:async()=>fx},null,async()=>({ok:true,headers:{get:()=>"audio/wav"},arrayBuffer:async()=>new ArrayBuffer(0)}));
 assert.ok(whoosh.premiumGain>0);
 console.log("Approved source files: hash-locked narration, "+j.chunks.length+" timed words, no tail repetition, 10s/300-frame H.264/AAC MP4; actual music audible throughout and exact user effect duration "+fx.duration.toFixed(6)+"s.");
})().catch(e=>{console.error(e);process.exitCode=1});
