"use strict";
const assert=require("node:assert/strict"),D=require("../v14/direction.cjs"),K=require("../v14/captions.cjs"),C=require("../commercial-134"),N=require("../hidden-narration-engine");
const p={title:"Nexora",fields:{},platform:"instagram",seconds:15,cta:C.actions.instagram.bio,facts:["features","pain","benefits"].map((key,i)=>({key,id:"F"+i,value:"texto"+i}))};
const patterns=D.plan(p).ranked;
assert(patterns.slice(0,5).some(x=>x.id==="N06"));
assert.deepEqual(D.validate(p,{hook:"Sua legenda chega depois da fala?",interest:"Com a Nexora, cada palavra ganha destaque na hora certa.",desire:"Sem precisar arrastar caixinha por caixinha. Sobra tempo pra gravar seu próximo vídeo!",refs:["F0","F2"],pattern:"N06"},patterns),[]);
assert(!patterns.some(x=>x.required.includes("current_price")));
const full=D.plan({...p,facts:p.facts.concat([...D.extra,"price","discount","coupon","conditions","reviews","materials","instructions","benefits","benefits"].map((key,i)=>({key,value:String(i)})))}).ranked;
assert.equal(new Set(full.map(x=>x.id)).size,50);
let total=0;
for(const [platform,actions] of Object.entries(C.actions))for(const cta of Object.values(actions))
for(const seconds of [10,15,20,30])for(const [width,height] of [[1080,1920],[1920,1080],[1080,1080],[1080,1350]]){
 const words=N.estimateWords("Confira a legenda da Nexora. "+cta,seconds-.5,.05);
 const run=boxes=>K.build(words,cta,platform,[{start:0,end:seconds,boxes}],seconds,{width,height});
 const {cues,events}=run([]);
 assert(events.every(e=>e.lines.flat().every(w=>w.text===w.text.toUpperCase())));
 assert.equal(cues.filter(x=>x.kind==="cta").flatMap(x=>x.words.map(w=>w.word)).join(" "),cta);
 assert(cues.every(c=>c.words.length>=2&&c.words.length<=4&&c.lines.length<=2));
 assert.equal(cues.at(-1).end,seconds);
 assert(events.every((x,i)=>x.yPx>=height*.5&&x.fontPx>=48&&(!i||events[i-1].end<=x.start)));
 assert.equal(events.flatMap(x=>x.lines.flat()).filter(w=>w.hl).length,words.length);
 if(platform==="tiktok"&&height===1920){
  const fixed=run([[0,0,1080,1920]]);
  assert(fixed.events.every(e=>e.yPx===1230&&e.xPx===490));
  assert.deepEqual(fixed.zone,[120,240,840,1260]);
 }else assert(events.every(e=>e.xPx===width/2&&e.yPx===height*.65));
 total++;
}
console.log(full.length,"padrões,",total,"combinações de legendas");
const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process");
const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"v14voz-"));
try{
 const pcm=Buffer.alloc(48000*2*2.6);
 for(let i=0;i<pcm.length/2;i++){
  const t=i/48000;
  if(t>=.5&&t<1||t>=1.6&&t<2.1)pcm.writeInt16LE(Math.round(8000*Math.sin(i*.1)),2*i);
 }
 execFileSync("ffmpeg",["-v","error","-f","s16le","-ar","48000","-i","pipe:0",path.join(dir,"fala.wav")],{input:pcm});
 const v=require("../v14/pauses.cjs").compact({file:"fala.wav",words:[{start:.5,end:1},{start:1.6,end:2.1}]},dir);
 assert.equal(v.cuts.length,3);
 assert(Math.abs(v.words[0].start-.02)<.001);
 assert(Math.abs(v.words[1].start-v.words[0].end-.14)<.001);
 assert(Math.abs(v.duration-1.28)<.001);
 console.log("Silêncios reduzidos e tempos realinhados");
}finally{fs.rmSync(dir,{recursive:true,force:true})}
