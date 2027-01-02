// Run only inside the offline diagnostic container (docker run --network none).
// eSpeak NG voices are synthetic technical samples, not the approved paid voices.
// No provider calls, site data, product video or paid credits.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {prepareForRender,MODEL}=require('../tools/native-render-asr.cjs');
const {renderJob}=require('../tools/server-render-10s.cjs');
const {lockKnownCtaSpelling}=require('../nexora-import-10s.js');
const fixtures=[
 ['pt','pt-br','Este é um teste de voz em português.'],
 ['en','en-us','This is a voice test in English.'],
 ['es','es','Esta es una prueba de voz en español.']
];
function run(bin,args,cwd){const p=spawnSync(bin,args,{cwd,timeout:90000,encoding:'utf8',stdio:['ignore','pipe','pipe']});assert.equal(p.status,0,'fixture generation failed');}
const root=fs.mkdtempSync(path.join(os.tmpdir(),'nx-asr-real-'));
let success=0;
try{
 for(const [language,voice,script] of fixtures){
  const dir=path.join(root,language);
  fs.mkdirSync(dir,{mode:0o700});
  try{
   const t=Date.now();
   run('/usr/bin/espeak-ng',['-v',voice,'-s','150','-w','voice.audio',script],dir);
   fs.chmodSync(path.join(dir,'voice.audio'),0o600);
   const manifest=prepareForRender(dir,{version:2,language,script,music:'none',style:'viral_yellow',asr:MODEL},{spellingLock:lockKnownCtaSpelling});
   fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest),{mode:0o600});
   const colors=['white','black','yellow','blue','red'];
   const vf=colors.map((c,i)=>`drawbox=x=0:y=0:w=iw:h=ih:color=${c}:t=fill:enable='gte(t,${(i+1)*1.5})'`).join(',');
   run('/usr/bin/ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-f','lavfi','-i','color=black:s=720x1280:r=30:d=10','-vf',vf,'-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-y','base.mp4'],dir);
   fs.chmodSync(path.join(dir,'base.mp4'),0o600);
   const out=path.join(root,language+'.mp4');
   const r=renderJob(dir,out,{whooshPath:path.join(__dirname,'../assets/whoosh-capcut-1213.wav')});
   assert.equal(r.duration,10);assert.equal(r.width,1080);assert.equal(r.height,1920);
   assert.equal(r.frames,300);assert.equal(r.whooshes.length,5);
   console.log('NEXORA_ASR_REAL_PASS',JSON.stringify({language,words:manifest.chunks.length,seconds:(Date.now()-t)/1000,
     duration:r.duration,width:r.width,height:r.height,frames:r.frames,whooshes:r.whooshes.length,lufs:r.encodedAudio.lufs}));
   success++;
  }catch{ console.log('NEXORA_ASR_REAL_FAIL',language); }
 }
 if(success!==fixtures.length){console.error('NEXORA_ASR_VALIDATION_INCOMPLETE',success+'/'+fixtures.length);process.exitCode=1;}
 else console.log('NEXORA_ASR_OFFLINE_3_LANGUAGES_OK');
}finally{fs.rmSync(root,{recursive:true,force:true});}
