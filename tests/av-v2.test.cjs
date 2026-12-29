"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs");
const q=require("../nexora-import-10s.js");
const html=fs.readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
test("V2 finds low-contrast cut peaks without adding opening or routine motion",()=>{
  const scores=Array(300).fill(.006);
  for(const [frame,score] of [[25,.07657],[26,.07095],[74,.18853],[125,.33552],[166,.09613],[239,.07985]]) scores[frame]=score;
  scores[65]=.02146;scores[95]=.01962;
  assert.deepEqual(q.selectCuts(scores),[25,74,125,166,239].map(f=>f/30));
  assert.deepEqual(q.selectCuts(Array(300).fill(.07)),[]);
  const scene=q.timelineWhooshes([0,25/30,74/30,125/30,166/30,239/30].map(start=>({start})),10);
  assert.deepEqual(scene,[25,74,125,166,239].map(f=>f/30));
  assert.deepEqual(q.timelineWhooshes([{start:0}],10),[]);
  if(process.env.NX_V2_RGB_FIXTURE){
    const raw=fs.readFileSync(process.env.NX_V2_RGB_FIXTURE),n=64*112*4;
    assert.equal(raw.length,n*300);
    const scores=Array.from({length:300},(_,i)=>q.sceneDifference(i?raw.subarray((i-1)*n,i*n):null,raw.subarray(i*n,(i+1)*n)));
    assert.deepEqual(q.selectCuts(scores),scene);
  }
});
const norm=s=>String(s||"").normalize("NFD").replace(/[^a-zA-Z0-9]/g,"").toUpperCase();
for(const script of ["Clique na sacolinha aqui embaixo.","Tap the shopping bag below.","Toca la bolsa de compras aquí abajo."]){
  test("V2 readable synchronized single-layer CTA: "+script,()=>{
    const words=script.split(" "),chunks=words.map((text,i)=>({text,timestamp:[1+i*.24,1+(i+1)*.24-.01]}));
    const blocks=q.captions(chunks,script,4,new Set(words.map(norm)),norm);
    const rows=[],drawn=[];
    const c={save(){},restore(){},measureText(w){return {width:parseFloat(this.font.split(" ")[1])*.63*w.length}},strokeText(){},fillRect(){},fillText(w,x,y){drawn.push({w,x,y,c:this.fillStyle,width:this.measureText(w).width})}};
    for(let i=0;i<words.length;i++){
      drawn.length=0;
      q.drawCaption(c,1080,1920,blocks,1+i*.24+.1,"viral_yellow","normal",10,true);
      assert.ok(drawn.length>=1&&drawn.length<=4);
      assert.deepEqual(drawn.filter(w=>w.c==="#FFE600").map(w=>w.w),[words[i].toUpperCase()]);
      assert.ok(drawn.every(w=>w.c==="#FFE600"||w.c==="#FFFFFF"));
      assert.ok(drawn.every(w=>w.x>=1080*.18&&w.x+w.width<=1080*.82&&Math.abs(w.y-1920*.67)<1e-6));
      rows.push(drawn.map(w=>w.w).join(" "));
    }
    assert.ok(rows.some(r=>r.includes(" ")));
    drawn.length=0;
    q.drawCaption(c,1080,1920,blocks,5,"viral_yellow","normal",10,true);
    assert.equal(drawn.length,0);
  });
}
function stereo(value){
  const left=Float32Array.from({length:q.SR*10},(_,i)=>value(i));
  const right=new Float32Array(left);
  return {length:left.length,sampleRate:q.SR,numberOfChannels:2,getChannelData:i=>i?right:left};
}
test("master uses bounded gain and leaves sample peak headroom",()=>{
  const b=stereo(i=>.08*Math.sin(i*2*Math.PI*1000/q.SR));
  const r=q.masterAudio(b);
  assert.ok(r.gainDb>0&&r.gainDb<=3);
  assert.ok(r.integratedLufs>r.inputLufs);
  const high=stereo(i=>.9*Math.sin(i*2*Math.PI*1000/q.SR));
  const r2=q.masterAudio(high);
  assert.ok(r2.samplePeakDb<=-2&&r2.peak<=10**(-2/20)+1e-8);
  assert.ok(r2.gainDb<0);
});
test("silent and invalid audio do not get fabricated / amplified",()=>{
  const b=stereo(()=>0);
  const r=q.masterAudio(b);assert.equal(r.integratedLufs,null);assert.equal(r.gainDb,0);assert.equal(r.peak,0);
  b.getChannelData(0)[100]=NaN;assert.throws(()=>q.masterAudio(b),/inválido/);
});
test("the real import/economy and Superproduction call sites use V2; original-only copy remains untouched",()=>{
  assert.match(html,/if\(!baseOnly\)window\.__nxMasterReport=q\.masterAudio\(mixed\)/);
  assert.match(html,/if\(totalSec===10\)\{\s*window\.__nxMasterReport=q\.masterAudio\(mixed\)/);
  assert.match(html,/q\.SEC,style==="viral_yellow"\|\|Boolean\(music\?\.premium\)/);
  assert.match(html,/totalSec,totalSec===10&&captionCfg\.style==="viral_yellow"\)/);
  assert.match(html,/q\.scheduleWhoosh\(off,comp,\{\.\.\.whoosh,gain:whoosh\.premiumGain\},fxTimes\)/);
  assert.match(html,/if\(baseOnly===true && subStyle==="none"/);
  assert.match(html,/chunks=q\.lockKnownCtaSpelling\(chunks,script,stripAccentsUpper\)/);
});
test("Spanish ASR review fixes only the two verified phrases, retains immutable timing and respects other languages",()=>{
  const text="Descubre el reloj. Diceño llamativo. Toca la bolsa de compra aquí abajo.";
  const chunks=text.split(" ").map((text,i)=>({text,timestamp:[i/10,i/10+.09]}));
  const raw=JSON.stringify(chunks);
  const corrected=q.recognizedScript(chunks,"es");
  assert.equal(corrected,"Descubre el reloj. Diseño llamativo. Toca la bolsa de compras aquí abajo.");
  const locked=q.lockKnownCtaSpelling(chunks,corrected,norm);
  assert.equal(locked.map(c=>c.text).join(" "),corrected);
  assert.deepEqual(locked.map(c=>c.timestamp),chunks.map(c=>c.timestamp));
  assert.equal(JSON.stringify(chunks),raw);
  assert.equal(q.recognizedScript(chunks,"en"),text);
  assert.equal(q.recognizedScript([{text:"Diceño personalizado, compra local"}],"es"),"Diceño personalizado, compra local");
});
