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
assert.equal(q.captions(chunks,script,1,new Set(),norm)[0].words.length,2);
assert.throws(()=>q.captions(chunks,"Compre isso agora.",1,new Set(),norm));assert.throws(()=>q.captions(chunks,script,.8,new Set(),norm));
const html=fs.readFileSync("index.html","utf8");
assert.match(html,/await renderImported10sMp4\(vid, economySource\?10:rawVidDur/);
assert.match(html,/q\.assertResult\(\{\.\.\.meta,videoFrames:vFrames,audioChunks:aChunks\}\)/);
assert.match(html,/nexora-import-10s\.js\?v=13/);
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

const musicFixture=(seconds,signal)=>{
 const sr=1000,c=Float32Array.from({length:seconds*sr},(_,i)=>signal(i/sr));
 return {duration:seconds,sampleRate:sr,numberOfChannels:1,getChannelData:()=>c};
};
const good=musicFixture(20,t=>t<2?0:Math.sin(t*57)*0.28);
assert.ok(Math.abs(q.DEFAULT_ORIGINAL_GAIN-.21)<1e-9);assert.equal(q.WHOOSH_REDUCTION,.4);assert.equal(q.MUSIC_REDUCTION,.6);
const plan=q.planMusic(good,6.5);
assert.ok(Math.abs(plan.fullGain-.6*Math.min(.8,10**(-18/20)/plan.rms,.65/plan.peak))<1e-9);assert.equal(plan.offset,2);assert.ok(plan.fullGain>0&&plan.duckGain<plan.fullGain);assert.equal(plan.voiceEnd,6.5);
assert.throws(()=>q.planMusic(musicFixture(10,()=>0),5),/contínuos/);
assert.throws(()=>q.planMusic(musicFixture(9,()=>.2),5),/10 segundos/);
const events=[];
const ctx={createBufferSource(){return {connect:()=>{},start:(...a)=>events.push(["start",...a])}},createGain(){return {connect:()=>{},gain:{setValueAtTime:(...a)=>events.push(["set",...a]),linearRampToValueAtTime:(...a)=>events.push(["ramp",...a])}}}};
q.scheduleMusic(ctx,{}, {buffer:good},6.5);
assert.deepEqual(events.at(-1),["start",0,2,10]);
assert.deepEqual(events.at(-2),["ramp",0,10]);
assert.ok(events.some(e=>e[0]==="set"&&e[2]===6.5&&e[1]===plan.duckGain));
assert.match(html,/<option value="0\.21" selected>/);
assert.match(html,/<option value="approved" selected>/);
assert.match(html,/q\.scheduleMusic\(off,comp,music/);
assert.match(html,/localOnly===true\?await q\.loadMusic/);
assert.match(html,/audioCtx, false, true, musicChoice/);
assert.match(html,/audioCtx, false, true, newMusicChoice/);
assert.match(html,/<select id="studioVoiceSpeed">[\s\S]*?<option value="1\.20" selected>/);
(async()=>{
 const requests=[];
 const mock={decodeAudioData:async()=>good};
 const fetcher=async(p,o)=>{requests.push(p);return {ok:true,headers:{get:()=>"audio/mpeg"},arrayBuffer:async()=>new ArrayBuffer(1)}};
 assert.equal(await q.loadMusic(mock,"none",null,fetcher),null);
 assert.equal(requests.length,0);
 assert.equal((await q.loadMusic(mock,"approved",null,fetcher)).label,q.MUSIC_CHOICES.approved.label);
 assert.deepEqual(requests,["./tracks/track-008.mp3"]);
 await assert.rejects(q.loadMusic(mock,"bad",null,fetcher),/cadastrada/);
 await assert.rejects(q.loadMusic(mock,"tech",null,async()=>({ok:false})),/indisponível/);
 console.log("Trilha local: ganho, ducking, 10s sem silêncio, falha explícita e nenhuma API paga verificados (lógica).");
})().catch(e=>{console.error(e);process.exitCode=1});

assert.deepEqual(q.CAPTION_SIZE,{small:40,normal:45,medium:50});
assert.match(html,/q\.drawCaption\(ctx,q\.WIDTH,q\.HEIGHT,blocks,frame\.sec\+0\.5\/q\.FPS,style,size(?:,[^)]*)?\)/);
assert.match(html,/Padrão TikTok Shop \(45px Full HD\)/);
assert.doesNotMatch(html,/q\.finalCta/);
const spokenCta=["Clique","na","sacolinha","aqui","embaixo."];
const ctaChunks=spokenCta.map((text,i)=>({text,timestamp:[6+i*.3,6.24+i*.3]}));
const ctaBlocks=q.captions(ctaChunks,spokenCta.join(" "),8,new Set(["CLIQUE","SACOLINHA"]),norm);
assert.deepEqual(q.captionFrame(ctaBlocks,6.1).words.map(w=>w.text),["Clique"]);
assert.equal(q.captionFrame(ctaBlocks,6.27),null);
assert.equal(q.captionFrame(ctaBlocks,9.99),null);
assert.equal(q.captionFrame(ctaBlocks,10),null);
const overlap=q.captions([{text:"Um",timestamp:[0,.8]},{text:"dois",timestamp:[.4,.6]}],"Um dois",1,new Set(),norm);
assert.equal(q.captionFrame(overlap,.5).words[0].text,"dois");assert.equal(q.captionFrame(overlap,.7),null); // no old word reappears
const drawn=[];
const mockCtx={font:"",save(){},restore(){},measureText(w){return {width:Number(this.font.match(/([\d.]+)px/)[1])*.64*w.length}},strokeText(){},fillRect(){},fillText(w,x,y){drawn.push({w,x,y,font:this.font,width:this.measureText(w).width})}};
q.drawCaption(mockCtx,1080,1920,ctaBlocks,6.1,"viral_yellow","normal");
assert.deepEqual(drawn.map(x=>x.w),["CLIQUE"]);
assert.ok(drawn.every(x=>x.x>=1080*.18&&x.x+x.width<=1080*.82&&Math.abs(x.x+x.width/2-540)<1e-6&&x.y>1920*.60&&x.y<1920*.72));
assert.ok(drawn.every(x=>x.font.includes("45px")));
drawn.length=0;q.drawCaption(mockCtx,1080,1920,ctaBlocks,6.4,"viral_yellow","normal");assert.deepEqual(drawn.map(x=>x.w),["NA"]);assert.ok(Math.abs(drawn[0].x+drawn[0].width/2-540)<1e-6);
drawn.length=0;q.drawCaption(mockCtx,1080,1920,ctaBlocks,7.3,"viral_yellow","normal");assert.deepEqual(drawn.map(x=>x.w),["EMBAIXO."]);
drawn.length=0;q.drawCaption(mockCtx,1080,1920,ctaBlocks,9,"viral_yellow","normal");assert.equal(drawn.length,0);
q.drawCaption(mockCtx,1080,1920,ctaBlocks,6.1,"none","normal");assert.equal(drawn.length,0);
assert.equal(q.sceneDifference(null,new Uint8Array(4)),0);
assert.equal(q.sceneDifference(Uint8Array.from([0,0,0,255]),Uint8Array.from([255,255,255,255])),1);
const scores=Array(300).fill(.012);
for(const i of [39,80,123,169,218])scores[i]=.2;
scores[40]=.16;scores[171]=.12;scores[25]=.07;
assert.deepEqual(q.selectCuts(scores),[1.3,80/30,4.1,169/30,218/30]);
assert.deepEqual(q.selectCuts(Array(300).fill(.06)),[]);
const rawPath=process.env.NX_RGB_FIXTURE;
if(rawPath){
 const raw=fs.readFileSync(rawPath),size=64*112*4,values=[];
 for(let i=0;i<raw.length;i+=size)values.push(q.sceneDifference(i?raw.subarray(i-size,i):null,raw.subarray(i,i+size)));
 assert.deepEqual(q.selectCuts(values),[1.3,80/30,4.1,169/30,218/30]);
 console.log("Cortes confirmados no vídeo-base real: "+q.selectCuts(values).join(", "));
}
assert.match(html,/fxMode!=="original"/);
assert.match(html,/q\.scheduleWhoosh\(off,comp,whoosh,fxTimes\)/);
assert.doesNotMatch(html,/fxTimes\.map\(t=>Math\.max\(0,t-\.112\)\)/);
assert.match(html,/q\.loadWhoosh\(audioCtx/);
assert.match(q.WHOOSH_FILE,/whoosh-capcut-1213\.wav$/);
const wav=musicFixture(.418,t=>Math.sin(t*100)*.4); // mocked decoded samples; not a generated track
(async()=>{
 const mock={decodeAudioData:async()=>({...wav,duration:.417979})};
 const seen=[];
 const whoosh=await q.loadWhoosh(mock,null,async(p)=>{seen.push(p);return {ok:true,headers:{get:()=>"audio/wav"},arrayBuffer:async()=>new ArrayBuffer(1)}});
 assert.deepEqual(seen,[q.WHOOSH_FILE]);assert.ok(whoosh.gain>0);assert.ok(Math.abs(whoosh.gain-Math.min(q.WHOOSH_RMS/Math.sqrt(wav.getChannelData(0).reduce((s,v)=>s+v*v,0)/wav.getChannelData(0).length),q.WHOOSH_PEAK/Math.max(...wav.getChannelData(0).map(Math.abs))))<1e-8);
 events.length=0;
 assert.equal(q.scheduleWhoosh(ctx,{},whoosh,[0,1.3]),2);
 assert.deepEqual(events.filter(e=>e[0]==="start").map(e=>e[1]),[0,1.3]);
 await assert.rejects(q.loadWhoosh(mock,null,async()=>({ok:false})),/indisponível/);
 console.log("Legenda sem repetições, 45px, centralização e novo efeito separado: lógica verificada.");
})().catch(e=>{console.error(e);process.exitCode=1});

// One approved compositor for all four Superprodução durations.
// Synthetic buffers only: no voice/music provider is called.
for(const dur of [10,15,20,30]){
  const sr=1000, data=new Float32Array(sr*(dur+1)).fill(.15);
  const track={numberOfChannels:1,sampleRate:sr,duration:dur+1,getChannelData:()=>data};
  const plan=q.planMusic(track,dur-1,dur);
  assert.equal(plan.offset,0);
  assert.ok(plan.duckGain<plan.fullGain);
  const end=dur-.2;
  const real=[{text:"Clique",timestamp:[end-.6,end-.4]},{text:"agora",timestamp:[end-.3,end]}];
  const aligned=q.captionTimes(real,1,0,0,dur);
  const blocks=q.captions(aligned,"Clique agora",dur,new Set(["CLIQUE"]),norm,dur);
  assert.equal(q.captionFrame(blocks,end-.1,dur).words[0].text,"agora");
  assert.equal(q.captionFrame(blocks,end+.05,dur),null);
  assert.equal(q.captionFrame(blocks,dur,dur),null);
  assert.deepEqual(q.timelineWhooshes([{start:0},{start:1.31},{start:dur-.6}],dur),[40/30,Math.ceil((dur-.6)*30-1e-8)/30]);
  const schedule=[];
  const fxCtx={createBufferSource:()=>({connect(){},start:(...args)=>schedule.push(args)}),createGain:()=>({connect(){},gain:{value:0}})};
  q.scheduleWhoosh(fxCtx,{}, {buffer:{duration:q.WHOOSH_DURATION},gain:.2}, [0,dur-.6],dur);
  assert.deepEqual(schedule,[[0,0,q.WHOOSH_DURATION],[dur-.6,0,q.WHOOSH_DURATION]]);
}
assert.throws(()=>q.captionTimes([{text:"a",timestamp:[0,null]}],1,0,0,10));
assert.throws(()=>q.captionTimes([{text:"a",timestamp:[9.9,10.1]}],1,0,0,10));
assert.throws(()=>q.timelineWhooshes([{start:0},{start:0}],10));
const master=html.slice(html.indexOf("async function mixMasterAudioOffline("),html.indexOf("async function pickSupportedWebCodecsVideoConfig("));
assert.match(master,/q\.loadWhoosh\(/);assert.match(master,/q\.scheduleWhoosh\(/);
assert.match(master,/q\.scheduleMusic\(/);assert.doesNotMatch(master,/scheduleTvWhoosh|scheduleSubtleWhoosh|submit_music|Math\.random/);
const rendering=html.slice(html.indexOf("async function renderHollywoodMaster("),html.indexOf("async function remixLastSession("));
assert.match(rendering,/q\.captionTimes\(/);assert.match(rendering,/NX_IMPORT_10S\.drawCaption\(/);
assert.doesNotMatch(rendering,/holdWords|buildWordTimingsFromWhisperOrEstimate/);
assert.match(html,/NX_LOCAL_CAPTION\.request\(audioBlob,voiceLanguage,/);
assert.match(html,/nxPreparedVoiceBuffers\.add\(exact\)/);
console.log("Superprodução 10/15/20/30s: tempos válidos, última legenda sem repetição, trilha e whoosh compartilhados, transferência da voz calibrada; testes de contrato.");

// Regression for the actual paid MiniMax result, not a new provider request.
const sourceCheck=html.slice(html.indexOf("function nxAssertEconomySource("),html.indexOf("    async function renderImported10sMp4("));
const checkEconomy=require("node:vm").runInNewContext(sourceCheck+"\n;nxAssertEconomySource");
assert.equal(checkEconomy(10.125,768,1344).duration,10);
assert.equal(checkEconomy(10.125,768,1344).width,1080);
assert.equal(checkEconomy(10.125,768,1344).height,1920);
assert.equal(checkEconomy(10,1080,1920).duration,10);
for(const x of [[9.8,768,1344],[10.9,768,1344],[10,1920,1080],[10,720,1100],[NaN,768,1344],[10,0,0],[10,3840,0]])assert.throws(()=>checkEconomy(...x));
assert.match(html,/nxAssertEconomySource\(v\.duration,v\.videoWidth,v\.videoHeight\)/);
assert.match(html,/nxAssertEconomySource\(vid\.duration,vid\.videoWidth,vid\.videoHeight\)/);
assert.match(html,/!economySource && Math\.abs\(vid\.videoWidth\/vid\.videoHeight-9\/16\)>0\.005/);
assert.match(html,/Cotação autorizada FAL\.AI/);
console.log("Regressão real MiniMax 768x1344/10.125s: normalização pela composição existente; importação estrita preservada; cotação visível.");

const grouped=q.captions([{text:"Veja",timestamp:[0,.20]},{text:"o",timestamp:[.20,.28]},{text:"relógio",timestamp:[.28,.68]}],"Veja o relógio",1,new Set(),norm);
assert.deepEqual(q.compactCaptionFrame(grouped,.22).words.map(w=>w.text),["Veja","o","relógio"]);
assert.equal(q.compactCaptionFrame(grouped,.8),null);
assert.equal(q.compactCaptionFrame(grouped,10),null);
const premiumEvents=[];
const premiumCtx={createBufferSource(){return {connect(){},start:(...args)=>premiumEvents.push(args)}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){}}}}};
const premiumPlan=q.scheduleMusic(premiumCtx,{}, {buffer:musicFixture(10,t=>.2*Math.sin(t*80)),premium:true},9);
assert.equal(premiumPlan.fullGain,.96);assert.equal(premiumPlan.duckGain,.72);
assert.deepEqual(premiumEvents,[[0,0,10]]);
assert.throws(()=>q.scheduleMusic(premiumCtx,{}, {buffer:good,premium:true},14,15),/somente para 10/);
console.log("Padrão premium: grupos curtos, fim silencioso sem legendas e trilha original de 10s verificados.");

// Gapless MP3 browser decoding may return just under ten seconds.
(async()=>{
 const decoded=musicFixture(9.973,t=>.2*Math.sin(t*57));
 const factory=(n,length,sr)=>{const channels=Array.from({length:n},()=>new Float32Array(length));return {duration:length/sr,sampleRate:sr,numberOfChannels:n,getChannelData:i=>channels[i]};};
 const fetcher=async()=>({ok:true,headers:{get:()=>"audio/mpeg"},arrayBuffer:async()=>new ArrayBuffer(1)});
 const c={decodeAudioData:async()=>decoded,createBuffer:factory};
 const m=await q.loadMusic(c,"premium",null,fetcher,10);
 assert.equal(m.buffer.duration,10);assert.equal(m.buffer.getChannelData(0).length,10000);assert.equal(m.buffer.getChannelData(0).at(-1),0);
 assert.equal(q.planMusic(m.buffer,9).offset,0);
 assert.throws(()=>q.planMusic(decoded,9),/não cobre/);
 await assert.rejects(q.loadMusic({...c,decodeAudioData:async()=>musicFixture(9.8,t=>.2*Math.sin(t*57))},"premium",null,fetcher,10),/não cobre/);
 await assert.rejects(q.loadMusic({...c,decodeAudioData:async()=>musicFixture(9.98,()=>0)},"premium",null,fetcher,10),/contínuos/);
 console.log("Regressão MP3 gapless: tolerância curta no fade-out, trilha curta/silenciosa ainda rejeitada.");
})().catch(e=>{console.error(e);process.exitCode=1});

// Regression: Spanish ASR spelling variants in the approved commercial phrases.
const esScript="Descubre el reloj que realza tu estilo día a día. Diseño llamativo, esfera imponente y acabado de lujo para cualquier ocasión. Toca la bolsa de compras aquí abajo y hazlo tuyo.";
const esChunks=esScript.split(/\s+/).map((text,i)=>({text:text==="Diseño"?"Diceño":text==="compras"?"compra":text,timestamp:[i*.25,i*.25+.2]}));
const esFixed=q.lockKnownCtaSpelling(esChunks,esScript,norm);
assert.deepEqual(esFixed.map(c=>c.text),esScript.split(/\s+/));
assert.deepEqual(esFixed.map(c=>c.timestamp),esChunks.map(c=>c.timestamp));
assert.equal(esChunks[10].text,"Diceño");
assert.ok(q.captions(esFixed,esScript,8.03,new Set(),norm).length>0);
const esUnexpected=esChunks.map((c,i)=>i===0?{...c,text:"Compra"}:c);
assert.equal(q.lockKnownCtaSpelling(esUnexpected,esScript,norm),esUnexpected);
assert.throws(()=>q.captions(esUnexpected,esScript,8.03,new Set(),norm),/diverge/);
assert.equal(q.lockKnownCtaSpelling(esChunks.slice(0,-1),esScript,norm).length,esChunks.length-1);
const otherPhrase="Diseño exclusivo";const otherChunks=[{text:"Diceño",timestamp:[0,.2]},{text:"exclusivo",timestamp:[.2,.4]}];
assert.equal(q.lockKnownCtaSpelling(otherChunks,otherPhrase,norm),otherChunks);
const ptScript="Clique na sacolinha aqui embaixo";const ptChunks=ptScript.split(" ").map((text,i)=>({text:text==="sacolinha"?"sacóline":text,timestamp:[i*.25,i*.25+.2]}));
assert.deepEqual(q.lockKnownCtaSpelling(ptChunks,ptScript,norm).map(c=>c.text),ptScript.split(" "));
console.log("Regressões PT/ES: somente variantes conhecidas; tempos originais, texto aprovado e bloqueio de divergência preservados.");

