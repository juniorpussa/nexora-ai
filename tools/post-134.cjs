"use strict";
const P=require("./post-132.cjs"),C=require("../commercial-134.js"),{need}=require("../gates-134.cjs");
const fs=require("node:fs"),{spawnSync}=require("node:child_process"),path=require("node:path");
function meter(file){
 const r=spawnSync("ffmpeg",["-hide_banner","-i",path.resolve(file),"-vn","-af","ebur128=peak=true","-f","null","-"],{encoding:"utf8"});
 const summary=r.stderr.split("Summary:").at(-1);
 const peak=Number(/Peak:\s+([-\d.]+)/.exec(summary)?.[1]),lufs=Number(/I:\s+([-\d.]+)/.exec(summary)?.[1]);
 need(r.status===0&&Number.isFinite(peak)&&peak<0&&Number.isFinite(lufs),"AUDIO_REVIEW");
 return {peak,lufs};
}
async function render(base,voice,m,out){
 require("../v14/flow.cjs").authorized(m);
 need(out.endsWith(".review.mp4")&&!fs.existsSync(out+".json"),"REVIEW_OUTPUT_REQUIRED");
 need(m.version==="13.4"&&m.scriptApproved===true&&m.voiceApproved===true&&m.mixApproved===true&&
  /^[a-f0-9]{64}$/.test(m.contextHash)&&m.approvedHash===P.hash(base)&&m.voiceHash===P.hash(voice),"APPROVAL_REQUIRED");
 const src=P.inspect(base,m.delivery),sec=+src.v.duration;
 need(Math.abs(sec-m.duration)<.1&&m.cta===require("../v14/policy.cjs").cta(m.platform,m.destination),"BASE_OR_DESTINATION");
 const adapted={...m,version:"13.2"};
 const sub=P.overlay(adapted,m.duration);
 need(await C.hash(sub.ass)===m.assHash,"CAPTIONS_CHANGED");
 const voiceLevels=meter(voice);
 const report=P.exportBase(base,out,m.approvedHash,adapted,voice);
 const dst=P.inspect(out,m.delivery);P.verify(src,dst,m.delivery);
 const audit={stage:"HUMAN_REVIEW_REQUIRED",context:m.contextHash,outputHash:P.hash(out),report,voiceLevels,mix:meter(out),
  captions:sub.cues.length,cta:m.cta,review:{mobile:0,voice:0,cta:0,sync:0,cinema:0,balance:0,resolution:0,position:0,copy:0}};
 fs.writeFileSync(out+".json",JSON.stringify(audit,null,2),{flag:"wx"});
 return audit;
}
function release(file,audit){
 need(audit.stage==="HUMAN_REVIEW_REQUIRED"&&audit.outputHash===P.hash(file),"FILE_CHANGED");
 for(const key of ["mobile","voice","cta","sync","cinema","balance","resolution","position","copy"]){
  const score=audit.review[key];need(Number.isFinite(score)&&score>=9.5&&score<=10,"REVIEW_"+key);
 }
 need(audit.humanApproved===true,"HUMAN_REVIEW_REQUIRED");
 return {status:"REVIEWED_LOCALLY",sha256:audit.outputHash,published:false};
}
module.exports={render,release,meter};
if(require.main===module){
 const [base,voice,manifest,out]=process.argv.slice(2),read=f=>JSON.parse(fs.readFileSync(f,"utf8"));
 if(base==="review")console.log(release(voice,read(manifest)));
 else render(base,voice,read(manifest),out).then(console.log).catch(e=>{console.error(e.message);process.exitCode=1});
}
