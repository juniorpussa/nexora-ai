const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const P=require("../tools/post-132.cjs"), run=require("node:child_process").execFileSync;
const tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"nx132-"));
try{
  for(const rate of ["24000/1001","30"]){
    const input=path.join(tmp,"source"+rate.split("/")[0]+".mp4"),out=input+".mp4";
    run("ffmpeg",["-v","error","-f","lavfi","-i","testsrc2=s=720x1280:r="+rate+":d=1","-f","lavfi","-i","sine=d=1:r=48000","-c:v","libx264","-preset","ultrafast","-c:a","aac",input]);
    const hash=P.hash(input);
    assert.throws(()=>P.exportBase(input,out,"wrong"),/BASE_OR_DESTINATION/);
    const report=P.exportBase(input,out,hash);
    assert.equal(P.hash(input),hash);assert.equal(report.fps,rate==="30"?"30/1":rate);
    assert.throws(()=>P.exportBase(input,out,hash),/BASE_OR_DESTINATION/);console.log(report);
  }
  const base=path.join(tmp,"pattern.mp4"),tone=path.join(tmp,"tone.wav");
  run("ffmpeg",["-v","error","-f","lavfi","-i","color=c=gray:s=720x1280:r=24:d=10","-f","lavfi","-i","sine=f=220:r=48000:d=10","-c:v","libx264","-c:a","aac",base]);
  run("ffmpeg",["-v","error","-f","lavfi","-i","sine=f=880:r=48000:d=8.92",tone]);
  const script="Amostra de controle para medir a posição das legendas na tela com uma sequência de palavras de teste. Clica agora na sacolinha!";
  const m={approvedHash:P.hash(base),version:"13.2",voiceHash:P.hash(tone),voiceApproved:true,scriptApproved:true,mixApproved:true,
    cta:"Clica agora na sacolinha!",platform:"tiktok",destination:"sacolinha",script,
    scenes:[{start:0,end:10,boxes:[[200,1150,800,1400]]}],words:require("../hidden-narration-engine").estimateWords(script,8.92,0)};
  const sub=P.overlay(m,10);
  assert.ok(sub.cues.every(c=>c.yPx<=860));
  assert.throws(()=>P.overlay({...m,uncertain:true},10),/REVIEW_ASR/);
  const report=P.exportBase(base,base+".mp4",m.approvedHash,m,tone);
  assert.equal(report.frames,240);console.log(report);
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
