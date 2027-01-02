// Offline multilingual regression, independently frozen references recovered
// from previously saved EN/ES rendered captions. No new synthesis or network.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {prepareForRender,localTranscribe,MODEL}=require('/opt/nexora/tools/native-render-asr.cjs');
const {renderJob}=require('/opt/nexora/tools/server-render-10s.cjs');
const {lockKnownCtaSpelling}=require('/opt/nexora/nexora-import-10s.js');
const sha=b=>createHash('sha256').update(b).digest('hex');
const fixtures=[
 {lang:'en',voiceSha:'c90c59a12cbfcfd0c191ed459f802edf03248c74d4a5b2d54dfd1fd20dab2ffb',words:32,
 script:'Meet the watch that elevates your everyday style, a striking design, a bold display, and a premium look for any occasion. Tap the shopping bag below and discover your next favorite watch.'},
 {lang:'es',voiceSha:'174ad9a41cee7b34bd3392fad7345fdb07507dd4d3022ad6edb1bae45c2718e4',words:31,
 script:'Descubre el reloj que realza tu estilo día a día. Diseño llamativo, esfera imponente y acabado de lujo para cualquier ocasión. Toca la bolsa de compras aquí abajo y hazlo tuyo.'}
];
assert.equal(MODEL,'systran-whisper-small-536b0662742c02347bc0e980a01041f333bce120-cpu-int8-v1');
const fixture=process.argv[2]||'/validation';
const selected=process.argv[3];
assert.ok(fixtures.some(x=>x.lang===selected),'choose en or es');
const ref=fixtures.find(x=>x.lang===selected);
const label=ref.lang.toUpperCase();
const root=fs.mkdtempSync(path.join(os.tmpdir(),'nx-small-'+ref.lang+'-'));
let proof,stage='source';
try{
 const t=Date.now();
 const voice=fs.readFileSync(path.join(fixture,ref.lang+'.audio'));
 assert.equal(sha(voice),ref.voiceSha);
 assert.equal(ref.script.split(/\s+/).length,ref.words);
 const dir=path.join(root,'input');fs.mkdirSync(dir,{mode:0o700});
 fs.writeFileSync(path.join(dir,'voice.audio'),voice,{mode:0o600});
 stage='asr-and-alignment';
 // Observe the actual production transcription, with no alteration or prompt.
 const m=prepareForRender(dir,{version:2,language:ref.lang,script:ref.script,music:'none',style:'viral_yellow',asr:MODEL},
 {transcribe:(d,l)=>(proof=localTranscribe(d,l)),spellingLock:lockKnownCtaSpelling});
 assert.equal(m.chunks.length,ref.words);
 assert.equal(m.chunks.map(w=>w.text).join(' '),ref.script);
 assert.equal(sha(fs.readFileSync(path.join(dir,'voice.audio'))),ref.voiceSha);
 console.log('NEXORA_'+label+'_ASR_PRODUCTION_CODE_OK',JSON.stringify({model:MODEL,words:m.chunks.length,seconds:(Date.now()-t)/1000}));
 stage='render';
 fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(m),{mode:0o600});
 // Identical technical cut fixture to PT, not a commercial preview.
 const colors=['white','black','yellow','blue','red'];
 const vf=colors.map((c,i)=>`drawbox=x=0:y=0:w=iw:h=ih:color=${c}:t=fill:enable='gte(t,${(i+1)*1.5})'`).join(',');
 const p=spawnSync('/usr/bin/ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-f','lavfi','-i','color=black:s=720x1280:r=30:d=10','-vf',vf,'-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-y','base.mp4'],{cwd:dir,timeout:90000,encoding:'utf8',stdio:['ignore','pipe','pipe']});
 assert.equal(p.status,0,'technical video fixture failed');
 fs.chmodSync(path.join(dir,'base.mp4'),0o600);
 const r=renderJob(dir,path.join(root,'result.mp4'));
 assert.ok(Math.abs(r.duration-10)<=.035);assert.equal(r.width,1080);assert.equal(r.height,1920);
 assert.equal(r.frames,300);assert.equal(r.fps,30);assert.equal(r.whooshes.length,5);assert.ok(r.captionBlocks>0);
 assert.ok(r.encodedAudio.lufs>=-20&&r.encodedAudio.lufs<=-13&&r.encodedAudio.truePeak<=-1);
 console.log('NEXORA_'+label+'_RENDER_INTEGRADO_OK',JSON.stringify({words:ref.words,duration:r.duration,width:r.width,height:r.height,frames:r.frames,fps:r.fps,whooshes:r.whooshes.length,captionBlocks:r.captionBlocks,lufs:r.encodedAudio.lufs,truePeak:r.encodedAudio.truePeak,seconds:(Date.now()-t)/1000}));
}catch(e){
 console.error('NEXORA_'+label+'_FALHA',stage,e.message);
 if(stage==='asr-and-alignment'&&proof){
  console.error('REFERENCIA:',ref.script);
  console.error('RECONHECIDO:',proof.chunks.map(w=>w.text).join(' '));
 }
 process.exitCode=1;
}finally{fs.rmSync(root,{recursive:true,force:true});}
