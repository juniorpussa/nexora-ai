"use strict";
const assert=require("node:assert/strict"),q=require("../nexora-import-10s.js"),fs=require("node:fs");
const frames=Array.from({length:300},(_,i)=>q.frameTime(i));
assert.equal(frames[0].timestamp,0); assert.equal(frames.at(-1).timestamp+frames.at(-1).duration,10000000);
for(let i=0;i<299;i++)assert.equal(frames[i].timestamp+frames[i].duration,frames[i+1].timestamp);
assert.equal(frames.reduce((a,x)=>a+x.duration,0),10000000);assert.equal(q.WIDTH,1080);assert.equal(q.HEIGHT,1920);
q.assertInput(10,9.3,true,true);
q.assertInput(10,null,true,true,true);
for(const args of [[10,null,false,true,true],[10,null,true,false,true],[10,1,true,true,true],[10,null,true,true,false],[9.93,null,true,true,true]])assert.throws(()=>q.assertInput(...args));
for(const args of [[9.94,9,false,false],[10,10.01,false,false],[10,9,true,false],[10,0,false,false]])assert.throws(()=>q.assertInput(...args));
const result={videoFrames:300,audioChunks:469,duration:10,width:1080,height:1920};q.assertResult(result);
for(const changes of [{videoFrames:299},{audioChunks:0},{duration:10.2},{width:720},{height:1280}])assert.throws(()=>q.assertResult({...result,...changes}));
const norm=s=>String(s||"").normalize("NFD").replace(/[^a-zA-Z0-9]/g,"").toUpperCase();
const script="Veja isso agora.",chunks=[{text:"Veja",timestamp:[.1,.3]},{text:"isso",timestamp:[.31,.6]},{text:"agora",timestamp:[.61,.9]}];
assert.equal(q.captions(chunks,script,1,new Set(),norm)[0].words.length,3);
assert.throws(()=>q.captions(chunks,"Compre isso agora.",1,new Set(),norm));assert.throws(()=>q.captions(chunks,script,.8,new Set(),norm));
const html=fs.readFileSync("index.html","utf8");
assert.match(html,/await renderImported10sMp4\(vid, rawVidDur/);
assert.match(html,/q\.assertResult\(\{\.\.\.meta,videoFrames:vFrames,audioChunks:aChunks\}\)/);
assert.match(html,/nexora-import-10s\.js\?v=3/);
assert.match(html,/inspectExactMp4\?\.\(videoArrayBuf/);
assert.match(html,/MP4 original \(sem recodificação\)/);
assert.match(html,/new Blob\(\[videoArrayBuf\],\{type:"video\/mp4"\}\)/);
const base=html.slice(html.indexOf('document.getElementById("btnLabTestBase10").addEventListener'),html.indexOf("function renderLabResultStage"));
assert.match(base,/renderImportedVideoWithVoiceAndCaptions\(file,bytes,null,"",\[\],"none","safe_tiktok","normal",1,ac,true\)/);
assert.match(base,/Não é o comercial final narrado/);
assert.match(base,/ctrl\.abort\(\)/);
assert.doesNotMatch(base,/callApi\(|generateVoice|submit_tts|fetch\(|NX_ML_MARK/);
console.log("300 timestamps contínuos / 10.000.000 µs, bloqueios de exportação e alinhamento real aprovados (teste lógico; não é codificação WebCodecs real).");

// Structural test. The dummy mdat is NOT decodable media; the real browser
// must independently verify original audio and ready video metadata.
const concat=(...parts)=>Buffer.concat(parts);
const int=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
const hex=(t)=>Buffer.from(t,"ascii");
const box=(kind,...parts)=>{const body=concat(...parts);return concat(int(body.length+8),hex(kind),body);};
const full=(...parts)=>concat(Buffer.alloc(4),...parts);
const ftyp=box("ftyp",hex("isom"),int(0));
const vCount=300,aCount=470,mdat=box("mdat",Buffer.alloc(vCount+aCount,1));
const mvhd=box("mvhd",full(Buffer.alloc(8),int(1000),int(10000)));
function clock(scale,ticks){return box("mdhd",full(Buffer.alloc(8),int(scale),int(ticks)));}
function sampleTable(kind,samples,delta,offset){
  let entry;
  if(kind==="vide"){
    const v=Buffer.alloc(78);v.writeUInt16BE(1080,24);v.writeUInt16BE(1920,26);
    entry=box("avc1",v,box("avcC",Buffer.from([1,0,0,0,0,0,0])));
  }else{
    const a=Buffer.alloc(28);a.writeUInt16BE(2,16);a.writeUInt32BE(48000*65536,24);
    const d=(tag,...parts)=>{const body=concat(...parts);return concat(Buffer.from([tag,body.length]),body);};
    const dec=Buffer.alloc(13);dec[0]=0x40;dec[1]=0x15;
    const es=d(3,Buffer.alloc(3),d(4,dec,d(5,Buffer.from([0x11,0x90]))));
    entry=box("mp4a",a,box("esds",full(es)));
  }
  return box("stbl",box("stsd",full(int(1),entry)),
    box("stts",full(int(1),int(samples),int(delta))),
    box("stsz",full(int(1),int(samples))),
    box("stsc",full(int(1),int(1),int(samples),int(1))),
    box("stco",full(int(1),int(offset))));
}
function track(kind,count,scale,delta,offset){
  return box("trak",box("tkhd",full(Buffer.alloc(16),int(10000))),
     box("mdia",clock(scale,count*delta),box("hdlr",full(int(0),hex(kind))),
       box("minf",sampleTable(kind,count,delta,offset))));
}
const fixture=concat(ftyp,mdat,box("moov",mvhd,
  track("vide",vCount,15360,512,ftyp.length+8),
  track("soun",aCount,48000,1024,ftyp.length+8+vCount)));
const meta={duration:10,width:1080,height:1920};
assert.deepEqual(q.inspectExactMp4(fixture,meta),{...meta,videoFrames:300,audioChunks:470});
assert.equal(q.inspectExactMp4(fixture,{...meta,width:720}),null);
assert.equal(q.inspectExactMp4(fixture,{...meta,duration:9}),null);
assert.equal(q.inspectExactMp4(Buffer.alloc(0),meta),null);
assert.equal(q.inspectExactMp4(fixture.subarray(0,fixture.length-1),meta),null);
function mutate(buf,kind,fn){const copy=Buffer.from(buf),i=copy.indexOf(kind);assert.ok(i>0,kind);fn(copy,i);return copy;}
assert.equal(q.inspectExactMp4(mutate(fixture,"avc1",(b,i)=>b.write("hev1",i)),meta),null);
assert.equal(q.inspectExactMp4(mutate(fixture,"mp4a",(b,i)=>b.write("Opus",i)),meta),null);
assert.equal(q.inspectExactMp4(mutate(fixture,"stts",(b,i)=>b.writeUInt32BE(299,i+12)),meta),null);
assert.equal(q.inspectExactMp4(mutate(fixture,"stco",(b,i)=>b.writeUInt32BE(1,i+12)),meta),null);
if(process.env.NX_MP4_FIXTURE){
 const actual=fs.readFileSync(process.env.NX_MP4_FIXTURE);
 const res=q.inspectExactMp4(actual,meta);
 assert.ok(res,"Existing MP4 did not satisfy direct-copy validation");
 assert.equal(res.videoFrames,300);assert.ok(res.audioChunks>0);
 const bad=Buffer.from(actual),stsd=bad.indexOf("stsd");assert.ok(stsd>0);const avc=bad.indexOf("avc1",stsd);assert.ok(avc>stsd);bad.write("hev1",avc);assert.equal(q.inspectExactMp4(bad,meta),null);
 console.log("Arquivo real: MP4 H.264/AAC 1080x1920, "+res.videoFrames+" quadros, "+res.audioChunks+" amostras de áudio, 10 segundos (validação estrutural).");
}
console.log("Cópia direta só para MP4 estritamente compatível; formatos inválidos rejeitados.");
