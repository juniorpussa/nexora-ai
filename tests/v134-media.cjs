// Apenas sinais sintéticos. Não utiliza contas, bases aprovadas ou endpoints.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),exec=require("node:child_process").execFileSync;
const E=require("../tools/post-134.cjs"),P=require("../tools/post-132.cjs"),C=require("../commercial-134"),N=require("../hidden-narration-engine");
(async()=>{
 const tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"nx134-"));
 const base=path.join(tmp,"test.mp4"),voice=path.join(tmp,"tone.wav"),out=path.join(tmp,"test.review.mp4");
 try{
  exec("ffmpeg",["-v","error","-f","lavfi","-i","color=c=gray:s=720x1280:r=24000/1001:d=10","-f","lavfi","-i","sine=f=220:r=48000:d=10.01","-c:v","libx264","-c:a","aac",base]);
  exec("ffmpeg",["-v","error","-f","lavfi","-i","sine=f=880:r=48000:d=8.92",voice]);
  const script="Controle de posição e de sincronismo com palavras simuladas sobre um sinal de teste sem imagem comercial. Clica agora na sacolinha!";
  const m={version:"13.4",contextHash:"a".repeat(64),approvedHash:P.hash(base),voiceHash:P.hash(voice),duration:10.01,scriptApproved:true,voiceApproved:true,mixApproved:true,
   script,words:N.estimateWords(script,8.92,0),cta:"Clica agora na sacolinha!",platform:"tiktok",destination:"sacolinha",scenes:[{start:0,end:10.01,boxes:[[200,1150,800,1400]]}]};
  const s=P.overlay({...m,version:"13.2"},m.duration);
  m.assHash=await C.hash(s.ass);
  await assert.rejects(E.render(base,voice,{...m,assHash:"bad"},out),/CHANGED/);
  const audit=await E.render(base,voice,m,out);console.log(JSON.stringify(audit));
  assert.equal(audit.report.frames,240);assert.equal(audit.report.fps,"24000/1001");assert.equal(m.approvedHash,P.hash(base));
  assert.throws(()=>E.release(out,audit),/REVIEW_mobile/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
