// Offline integration: use ONLY the already-generated PT voice and the
// independently saved 2026-12-26 caption record, each SHA-256 pinned.
// No paid provider, site, database, production job, or script-fed ASR.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {prepareForRender,MODEL}=require('/opt/nexora/tools/native-render-asr.cjs');
const {renderJob}=require('/opt/nexora/tools/server-render-10s.cjs');
const {lockKnownCtaSpelling}=require('/opt/nexora/nexora-import-10s.js');
const sha=b=>createHash('sha256').update(b).digest('hex');
const voiceSha='5476743d6f252c50c28a6e97bff626dbdbed6dd220fba1098f2a353322bd8c17';
const fixture=process.argv[2]||'/validation';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'nx-small-pt-'));
try{
 const t=Date.now();
 const refBytes=fs.readFileSync(path.join(fixture,'referencia.json'));
 assert.equal(sha(refBytes),'4bc0db322dc5c89aaa11c00c9de37a802a46d214bc191e5a7f57285328a54034');
 const ref=JSON.parse(refBytes);
 const voice=fs.readFileSync(path.join(fixture,'voice.audio'));
 assert.equal(sha(voice),voiceSha);assert.equal(ref.audioSha256,voiceSha);
 assert.equal(ref.chunks.length,28);
 const script=ref.chunks.map(w=>w.text).join(' ');
 const dir=path.join(root,'input');fs.mkdirSync(dir,{mode:0o700});
 fs.writeFileSync(path.join(dir,'voice.audio'),voice,{mode:0o600});
 const m=prepareForRender(dir,{version:2,language:'pt',script,music:'none',style:'viral_yellow',asr:MODEL},{spellingLock:lockKnownCtaSpelling});
 assert.equal(m.chunks.length,28);assert.equal(m.chunks.map(w=>w.text).join(' '),script);
 assert.equal(sha(fs.readFileSync(path.join(dir,'voice.audio'))),voiceSha);
 console.log('NEXORA_PT_ASR_PRODUCTION_CODE_OK',JSON.stringify({model:MODEL,words:m.chunks.length,seconds:(Date.now()-t)/1000}));
 fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(m),{mode:0o600});
 // Reuse the earlier technical cut fixture (not an advertising creative).
 const colors=['white','black','yellow','blue','red'];
 const vf=colors.map((c,i)=>`drawbox=x=0:y=0:w=iw:h=ih:color=${c}:t=fill:enable='gte(t,${(i+1)*1.5})'`).join(',');
 const p=spawnSync('/usr/bin/ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-f','lavfi','-i','color=black:s=720x1280:r=30:d=10','-vf',vf,'-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-y','base.mp4'],{cwd:dir,timeout:90000,encoding:'utf8',stdio:['ignore','pipe','pipe']});
 assert.equal(p.status,0,'technical video fixture failed');
 fs.chmodSync(path.join(dir,'base.mp4'),0o600);
 const r=renderJob(dir,path.join(root,'result.mp4'));
 assert.ok(Math.abs(r.duration-10)<=.035);assert.equal(r.width,1080);assert.equal(r.height,1920);
 assert.equal(r.frames,300);assert.equal(r.fps,30);assert.equal(r.whooshes.length,5);assert.ok(r.captionBlocks>0);
 assert.ok(r.encodedAudio.lufs>=-20&&r.encodedAudio.lufs<=-13&&r.encodedAudio.truePeak<=-1);
 console.log('NEXORA_PT_RENDER_INTEGRADO_OK',JSON.stringify({words:28,duration:r.duration,width:r.width,height:r.height,frames:r.frames,fps:r.fps,whooshes:r.whooshes.length,captionBlocks:r.captionBlocks,lufs:r.encodedAudio.lufs,truePeak:r.encodedAudio.truePeak,seconds:(Date.now()-t)/1000}));
}catch(e){console.error('NEXORA_PT_RENDER_INTEGRADO_FALHA',e.message);process.exitCode=1;}
finally{fs.rmSync(root,{recursive:true,force:true});}
