// Worker-local conversion from the immutable v2 input to the approved v1
// renderer manifest. Timing is obtained from exact sealed voice bytes.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const MODEL='systran-whisper-small-536b0662742c02347bc0e980a01041f333bce120-cpu-int8-v1';
const validText=s=>typeof s==='string'&&s.length>0&&s.length<=500&&/^[\p{L}\p{M}\p{N} .,!?:;¿¡'’“”\-–—%]+$/u.test(s);
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]/g,'').toUpperCase();
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===keys.slice().sort().join(',');
const fail=()=>{throw Error('NATIVE_ASR_INPUT_INVALID');};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function validatePrepare(m){
 if(!exact(m,['version','language','script','music','style','asr'])||m.version!==2||
    !['pt','en','es'].includes(m.language)||!['none','standard','premium'].includes(m.music)||
    m.style!=='viral_yellow'||m.asr!==MODEL||!validText(m.script)||m.script.trim()!==m.script)return fail();
 const words=m.script.replace(/[—–]/g,' ').split(/\s+/).filter(norm);
 if(words.length<2||words.length>100)return fail();
 return m;
}
function align(m,proof,voiceHash,spellingLock){
 validatePrepare(m);
 if(!exact(proof,['model','voiceSha256','language','duration','chunks'])||proof.model!==MODEL||
   proof.voiceSha256!==voiceHash||proof.language!==m.language||!Number.isFinite(proof.duration)||proof.duration<=0||proof.duration>10||
   !Array.isArray(proof.chunks)||proof.chunks.length<2||proof.chunks.length>100)return fail();
 let endPrev=0;
 for(const c of proof.chunks){
  if(!exact(c,['text','timestamp'])||!validText(c.text)||/\s/.test(c.text)||!norm(c.text)||
     !Array.isArray(c.timestamp)||c.timestamp.length!==2||!c.timestamp.every(Number.isFinite)||
     c.timestamp[0]<endPrev||c.timestamp[1]<=c.timestamp[0]||c.timestamp[1]>proof.duration)return fail();
  endPrev=c.timestamp[1];
 }
 const words=m.script.replace(/[—–]/g,' ').split(/\s+/).filter(norm);
 // Spanish enclitic: observed Whisper splits the single written 'hazlo'
 // into 'haz' + 'lo'. Only the observed CTA context is allowed, only when
 // exactly one extra token exists. Both raw words already passed strict
 // confidence (in Python), ordering, language, hash and duration checks.
 let timed=proof.chunks;
 if(m.language==='es'&&timed.length===words.length+1){
  const normalized=words.map(norm);
  const candidates=[];
  for(let i=1;i<words.length-1;i++){
   if(normalized.slice(i-1,i+2).join(' ')!=='Y HAZLO TUYO')continue;
   const a=timed[i],b=timed[i+1];
   if(!/^haz$/i.test(a.text)||!/^lo$/i.test(b.text)||
      norm(timed[i-1].text)!=='Y'||norm(timed[i+2].text)!=='TUYO'||
      b.timestamp[0]-a.timestamp[1]>0.5)continue;
   candidates.push(i);
  }
  if(candidates.length===1){
   const i=candidates[0];
   // Combine actual first start and last end. Never invent word timing
   // or alter the original proof; all other timestamps are unchanged.
   timed=[...timed.slice(0,i),{text:words[i],timestamp:[timed[i].timestamp[0],timed[i+1].timestamp[1]]},...timed.slice(i+2)];
  }
 }
 // Preserve only the already-approved, context-specific spelling correction.
 const chunks=spellingLock?spellingLock(timed,m.script,norm):timed;
 if(words.length!==chunks.length||!words.every((w,i)=>norm(w)===norm(chunks[i].text)))return fail();
 return {version:1,language:m.language,script:m.script,music:m.music,style:m.style,
   chunks:words.map((text,i)=>({text,timestamp:[...timed[i].timestamp]}))};
}
function localTranscribe(dir,language){
 const file=path.join(dir,'voice.audio');
 const ran=spawnSync('/opt/nexora-asr/bin/python',['-I',path.join(__dirname,'native-render-asr.py'),file,language],
  {cwd:dir,timeout:90000,maxBuffer:65536,encoding:'utf8',stdio:['ignore','pipe','pipe'],
   env:{PATH:'/usr/bin:/bin',HOME:dir,LANG:'C.UTF-8',HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1',HF_HUB_DISABLE_TELEMETRY:'1'}});
 if(ran.status!==0||ran.error)return fail();
 return JSON.parse(ran.stdout);
}
function prepareForRender(dir,manifest,{transcribe=localTranscribe,spellingLock}={}){
 validatePrepare(manifest);
 const file=path.join(dir,'voice.audio'),before=sha(fs.readFileSync(file));
 const proof=transcribe(dir,manifest.language);
 if(sha(fs.readFileSync(file))!==before)return fail();
 const v1=align(manifest,proof,before,spellingLock);
 return v1;
}
module.exports={MODEL,validatePrepare,align,prepareForRender,localTranscribe};
