'use strict';
// Real codec fixture only: flat colors + non-musical test signals. No provider,
// network, credits, protected audio, or customer data. Not creative homologation.
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const {spawnSync}=require('node:child_process');const S=require('../tools/server-render-10s.cjs');
const Q=require('../nexora-import-10s.js');
const fixture=(script='Teste técnico sem narração real.')=>({version:1,language:'pt',script,chunks:script.split(' ').map((text,i)=>({text,timestamp:[.2+i*.6,.7+i*.6]})),music:'standard',style:'viral_yellow'});
function ff(args,cwd){const p=spawnSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-filter_threads','2',...args],{cwd,timeout:120000,encoding:'utf8'});assert.equal(p.status,0,p.stderr);}
test('shared timestamps, one caption layer and no text beyond voice; detects mismatch',()=>{
  const m=fixture(),b=S.buildBlocks(m,8);assert.ok(b.length>0);assert.equal(S.captionText(b,0),'');assert.equal(S.captionText(b,299),'');
  assert.match(S.ass(b),/Style: Caption,Montserrat Thin ExtraBold,45/);
  assert.match(S.ass(b),/\\pos\(540,1286\)/);assert.match(S.ass(b),/\\1c&H0000E6FF&/);
  assert.throws(()=>S.buildBlocks({...m,script:'Texto que não corresponde'},8),/diverge/);
  assert.throws(()=>S.buildBlocks(m,.2),/Tempo/);
  for(const [lang,script] of [['en','Technical sample only.'],['es','Prueba técnica únicamente.']]){
    const src={...fixture(script),language:lang};assert.ok(S.ass(S.buildBlocks(src,8)).includes(script.split(' ')[0].toUpperCase()));
  }
});
test('rejects rotation, bad ratio, duration and multiple video streams',()=>{
  const video={codec_type:'video',codec_name:'h264',width:720,height:1280,duration:'10',start_time:'0',sample_aspect_ratio:'1:1'};
  assert.equal(S.baseCheck({streams:[video]}),video);
  for(const v of [{...video,width:1280},{...video,duration:'9'},{...video,side_data_list:[{rotation:90}]}])assert.throws(()=>S.baseCheck({streams:[v]}));
  assert.throws(()=>S.baseCheck({streams:[video,video]}));
});
test('native 10s finish: six color scenes, five cuts, timed captions and real encoded audio', {timeout:240000},()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nx-native-test-'));try{
    // Six deliberately different RGB flat colors, switch every 1.5 seconds.
    const colors=['white','black','yellow','blue','red'];
    const vf=colors.map((c,i)=>`drawbox=x=0:y=0:w=iw:h=ih:color=${c}:t=fill:enable='gte(t,${(i+1)*1.5})'`).join(',');
    ff(['-f','lavfi','-i','color=black:s=720x1280:r=30:d=10','-vf',vf,'-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-y','base.mp4'],dir);
    // Test signals are not speech/music, and never distributed as creative assets.
    ff(['-f','lavfi','-i','aevalsrc=0.20*sin(2*PI*440*t):s=48000:d=8','-ac','2','-f','wav','voice.audio'],dir);
    ff(['-f','lavfi','-i','aevalsrc=0.08*sin(2*PI*880*t):s=48000:d=10','-ac','2','-f','wav','music.audio'],dir);
    ff(['-f','lavfi','-i','anoisesrc=color=white:amplitude=0.1:sample_rate=48000:duration=0.418:seed=42','-ac','2','-f','wav','fixture-whoosh.wav'],dir);
    fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(fixture()));
    const out=path.join(dir,'final.mp4'),options={whooshPath:path.join(dir,'fixture-whoosh.wav')};
    const result=S.renderJob(dir,out,options); console.log('NATIVE_FINISH_RESULT',JSON.stringify(result));
    assert.equal(result.duration,10);assert.equal(result.frames,300);assert.equal(result.width,1080);assert.equal(result.height,1920);assert.equal(result.whooshes.length,5);assert.equal(result.whooshes[0],1.5);assert.equal(result.whooshes.at(-1),7.5);
    assert.ok(result.encodedAudio.lufs>=-20);assert.ok(result.encodedAudio.truePeak<=-1);assert.ok(result.master.integratedLufs>=-23);assert.ok(result.master.peak<=.8);assert.ok(result.bytes>0);
    // Pixel-level evidence of a single caption within the approved safe zone.
    const frame=t=>{const r=spawnSync('ffmpeg',['-nostdin','-v','error','-ss',String(t),'-i',out,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{maxBuffer:8*1024*1024});assert.equal(r.status,0);return r.stdout;};
    const ink=(pixels)=>{let count=0,outside=0;for(let y=0;y<1920;y++)for(let x=0;x<1080;x++){const i=(y*1080+x)*3;if(pixels[i]>180&&pixels[i+1]>160&&pixels[i+2]<80){count++;if(x<194||x>886||y<1230||y>1345)outside++;}}return {count,outside};};
    const visible=ink(frame(.35)),silent=ink(frame(.05));assert.ok(visible.count>50);assert.equal(visible.outside,0);assert.equal(silent.count,0);
    assert.throws(()=>S.renderJob(dir,out,options),/new MP4/);
    fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify({...fixture(),script:'Wrong script.'}));
    assert.throws(()=>S.renderJob(dir,path.join(dir,'bad.mp4'),options));assert.ok(!fs.existsSync(path.join(dir,'bad.mp4')));
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
