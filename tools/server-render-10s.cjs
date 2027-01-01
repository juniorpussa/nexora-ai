/* Native offline finishing stage for the existing NEXORA 10s economy path.
 * Internal CLI only. No HTTP, database, payment, downloads, generation or secrets.
 * Caller must stage an owned job in a private directory on an isolated worker.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const Q = require('../nexora-import-10s.js');
const {SEC,FPS,FRAMES,WIDTH,HEIGHT,SR} = Q;
const LIMIT = 100*1024*1024;
const N = SEC*SR;
const norm = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]/g,'').toUpperCase();
const CTA = new Set('CARRINHO SACOLINHA GARANTA AGORA OFERTA LINK CLIQUE CLICA HOJE IMPERDIVEL LIMITADO APROVEITE APROVEITA DESCONTO PROMOCAO COMPRE TOQUE CONFERE CONFIRA EXCLUSIVO ACABE EMBAIXO ULTIMAS UNIDADES CORRE PERFEITO INCRIVEL PREMIUM ESTOQUE DISPONIVEL SAIBA WHATSAPP BOTAO ESGOTAR RESERVE LOTE CHAMA LEVE'.split(' '));
const fail = m => {throw Error(m);};
const validText = s => typeof s==='string' && s.length<=500 && /^[\p{L}\p{M}\p{N} .,!?:;¿¡'’“”\-–—%]+$/u.test(s);
function input(dir,name,max=LIMIT){
  const p=path.join(dir,name), st=fs.lstatSync(p);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<=0||st.size>max||fs.realpathSync(p)!==p)fail('Invalid staged input: '+name);
  return p;
}
function run(bin,args,cwd,{maxBuffer=32*1024*1024,timeout=120000}={}){
  const p=spawnSync(bin,args,{cwd,timeout,maxBuffer,encoding:null,stdio:['ignore','pipe','pipe'],env:{PATH:process.env.PATH,HOME:cwd,LANG:'C.UTF-8'}});
  if(p.error||p.status!==0)fail(bin+' failed or timed out'); // never expose filenames/media metadata to a client
  return p.stdout;
}
const ff=(args,cwd,opts)=>run('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-xerror','-filter_threads','2','-filter_complex_threads','2',...args],cwd,opts);
const formats='mov,wav,mp3,flac,ogg,matroska,webm,aac';
const inArgs=filename=>['-protocol_whitelist','file,pipe','-format_whitelist',formats,'-threads','2','-i',filename];
function probe(filename,cwd,count=false){
  return JSON.parse(run('ffprobe',['-v','error','-protocol_whitelist','file,pipe','-format_whitelist',formats,...(count?['-count_frames']:[]),'-show_streams','-show_format','-of','json',filename],cwd).toString());
}
function baseCheck(p){
  const v=p.streams.filter(s=>s.codec_type==='video');
  if(v.length!==1||v[0].disposition?.attached_pic||v[0].codec_name!=='h264')fail('Expected one H.264 base video');
  const {width:w,height:h,duration:d,start_time:start}=v[0],sec=Number(d);
  if(!Number.isFinite(sec)||sec<9.99||sec>10.75||Math.abs(Number(start||0))>.001||w<360||h<640||w>2160||h>3840||Math.abs((w/h)/(9/16)-1)>.02||!['1:1',undefined].includes(v[0].sample_aspect_ratio)||v[0].side_data_list?.some(s=>s.rotation))fail('Base is outside the 10s vertical economy contract');
  return v[0];
}
function audioBuffer(raw){
  if(raw.length%8||!raw.length)fail('Invalid stereo PCM');
  const n=raw.length/8, ch=[new Float32Array(n),new Float32Array(n)];
  for(let i=0;i<n;i++)for(let c=0;c<2;c++){
    const x=raw.readFloatLE(i*8+c*4);if(!Number.isFinite(x))fail('Nonfinite audio');ch[c][i]=x;
  }
  return {length:n,numberOfChannels:2,sampleRate:SR,duration:n/SR,getChannelData:c=>ch[c]};
}
function decode(file,cwd,maxSec){
  // Read one extra sample window to detect rather than silently trim long audio.
  const p=probe(file,cwd), a=p.streams.filter(s=>s.codec_type==='audio');
  if(a.length!==1||p.streams.some(s=>s.codec_type==='video')||!Number.isFinite(Number(a[0].duration||p.format.duration))||Number(a[0].duration||p.format.duration)>maxSec+.01)fail('Audio outside bounded input contract');
  const raw=ff([...inArgs(file),'-map','0:a:0','-vn','-t',String(maxSec+.05),'-ac','2','-ar',String(SR),'-f','f32le','pipe:1'],cwd,{maxBuffer:Math.ceil((maxSec+.1)*SR*8)+65536});
  const b=audioBuffer(raw);if(b.duration>maxSec+.001)fail('Audio longer than allowed');return b;
}
function loudness(b){let p=0,sum=0;for(let c=0;c<2;c++)for(const x of b.getChannelData(c)){p=Math.max(p,Math.abs(x));sum+=x*x;}return {peak:p,rms:Math.sqrt(sum/(b.length*2))};}
function readManifest(dir){
  const m=JSON.parse(fs.readFileSync(input(dir,'manifest.json',64*1024),'utf8'));
  if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).some(k=>!['version','language','script','chunks','music','style'].includes(k))||m.version!==1||!['pt','en','es'].includes(m.language)||!['standard','premium','none'].includes(m.music)||m.style!=='viral_yellow'||!validText(m.script)||!Array.isArray(m.chunks)||m.chunks.length<2||m.chunks.length>100||m.chunks.some(c=>!c||!validText(c.text)||/\s/.test(c.text.trim())||!Array.isArray(c.timestamp)||c.timestamp.length!==2||!c.timestamp.every(Number.isFinite)))fail('Invalid finishing manifest');
  return m;
}
function buildBlocks(m,voiceDuration){
  const chunks=Q.lockKnownCtaSpelling(m.chunks,m.script,norm);
  return Q.captions(chunks,m.script,voiceDuration,CTA,norm);
}
// ASS centiseconds rounded down to transition on precisely the desired 30fps frame.
function clock(frame){const cs=Math.floor(frame*100/FPS+1e-7);return `0:${String(Math.floor(cs/6000)).padStart(2,'0')}:${String(Math.floor(cs/100)%60).padStart(2,'0')}.${String(cs%100).padStart(2,'0')}`;}
function captionText(blocks,i,metrics){
  const t=Q.frameTime(i).sec+.5/FPS, b=Q.compactCaptionFrame(blocks,t);
  if(!b)return '';
  const words=b.words.map(w=>w.text.toUpperCase());
  const glyphs=[...words.join(' ')];const em=metrics?glyphs.reduce((n,c)=>n+(metrics[c]??1),0):glyphs.length;
  // Safe width: conservative cap for unusually long terms. Native ASS is not
  // pixel-identical to browser Canvas and remains behind the deployment gate.
  const size=Math.min(Q.CAPTION_SIZE.normal,Math.floor((WIDTH*(1-Q.CAPTION_SAFE.left-Q.CAPTION_SAFE.right)-32)/Math.max(1,em*1.06)));
  if(size<18)fail('Caption too wide for safe zone');
  const prefix=`{\\an5\\pos(540,${Math.round(HEIGHT*Q.CAPTION_SAFE.centerY)})\\q2\\fs${size}}`;
  return prefix+b.words.map((w,j)=>`{\\1c${t>=w.start&&t<w.end?'&H0000E6FF&':'&H00FFFFFF&'}}${words[j]}`).join(' ');
}
function ass(blocks,metrics){
  const h='[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nScaledBorderAndShadow: yes\nWrapStyle: 2\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Caption,Montserrat Thin ExtraBold,45,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,3.6,0,5,195,195,0,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n';
  let start=0, prev=captionText(blocks,0,metrics), lines=[];
  for(let i=1;i<=FRAMES;i++){
    const now=i===FRAMES?'':captionText(blocks,i,metrics);
    if(now!==prev){if(prev)lines.push(`Dialogue: 0,${clock(start)},${clock(i)},Caption,,0,0,0,,${prev}`);start=i;prev=now;}
  }
  return h+lines.join('\n')+'\n';
}
function cuts(base,cwd){
  const raw=ff([...inArgs(base),'-map','0:v:0','-an','-vf','fps=30,scale=64:112:flags=area,format=rgba','-frames:v',String(FRAMES),'-f','rawvideo','pipe:1'],cwd);
  const stride=64*112*4;if(raw.length!==stride*FRAMES)fail('Base does not supply all 300 frames');
  let last=null;const scores=[];
  for(let i=0;i<FRAMES;i++){const now=raw.subarray(i*stride,(i+1)*stride);scores.push(Q.sceneDifference(last,now));last=now;}
  return Q.selectCuts(scores);
}
// Capture the exact gain automation and music selection from the approved module.
function musicPlan(b,mode,voiceEnd){
  const events=[];let offset=null;
  const src={connect(){},start(_t,off){offset=off;}};
  const g={connect(){},gain:{setValueAtTime(value,time){events.push({value,time,ramp:false});},linearRampToValueAtTime(value,time){events.push({value,time,ramp:true});}}};
  const info=Q.scheduleMusic({createBufferSource:()=>src,createGain:()=>g},null,{buffer:b,premium:mode==='premium'},voiceEnd);
  if(offset===null||events.some((e,i)=>i&&e.time<events[i-1].time))fail('Invalid music envelope');
  return {events,offset,info};
}
function mix(voice,music,whoosh,m,fxTimes,voiceEnd){
  const max=loudness(voice);if(max.peak<.01||max.rms<.001)fail('Narration is silent');
  const mPlan=music?musicPlan(music,m.music,voiceEnd):null;
  const fx=loudness(whoosh);if(Math.abs(whoosh.duration-Q.WHOOSH_DURATION)>.02||fx.peak<.01||fx.rms<.001)fail('Approved whoosh unavailable or invalid');
  const fxGain=m.music==='premium'?Math.min(.039/fx.rms,.30/fx.peak):Math.min(Q.WHOOSH_RMS/fx.rms,Q.WHOOSH_PEAK/fx.peak);
  const raw=Buffer.alloc(N*8), voiceGain=m.music==='premium'?1.88:1.16;
  let e=0;
  for(let i=0;i<N;i++){
    const t=i/SR;
    let gain=0;
    if(mPlan){const a=mPlan.events;while(e+1<a.length&&a[e+1].time<=t)e++;
      const cur=a[e],next=a[e+1];gain=cur.value;
      if(next?.ramp&&next.time>cur.time)gain+=(next.value-cur.value)*Math.max(0,Math.min(1,(t-cur.time)/(next.time-cur.time)));
    }
    for(let c=0;c<2;c++){
      let v=(voice.getChannelData(c)[i]||0)*voiceGain;
      if(mPlan)v+=(music.getChannelData(c)[i+Math.round(mPlan.offset*SR)]||0)*gain;
      for(const time of fxTimes){const at=i-Math.round(time*SR);if(at>=0&&at<whoosh.length)v+=whoosh.getChannelData(c)[at]*fxGain;}
      raw.writeFloatLE(v,i*8+c*4);
    }
  }
  return raw;
}
function master(raw,cwd){
  fs.writeFileSync(path.join(cwd,'mix.f32'),raw,{mode:0o600});
  // Native compressor has the same threshold/ratio, not identical WebAudio
  // implementation. Use the existing shared BS.1770/linked-limiter stage.
  const comp=ff(['-f','f32le','-ar','48000','-ac','2','-i','mix.f32','-af','acompressor=threshold=0.398107:ratio=4:knee=3.981072:attack=3:release=250:link=maximum','-f','f32le','pipe:1'],cwd);
  const b=audioBuffer(comp);if(b.length!==N)fail('Incorrect mix sample count');
  const report=Q.masterAudio(b);if(!Number.isFinite(report.integratedLufs)||report.peak>.80||report.integratedLufs< -23||report.integratedLufs> -12)fail('Master outside technical quality envelope');
  const out=Buffer.alloc(N*8);for(let i=0;i<N;i++)for(let c=0;c<2;c++)out.writeFloatLE(b.getChannelData(c)[i],i*8+c*4);
  fs.writeFileSync(path.join(cwd,'master.f32'),out,{mode:0o600});return report;
}
function verify(output,cwd){
  const p=probe(output,cwd,true),v=p.streams.find(s=>s.codec_type==='video'),a=p.streams.find(s=>s.codec_type==='audio');
  if(p.streams.length!==2||v?.codec_name!=='h264'||v.width!==WIDTH||v.height!==HEIGHT||v.pix_fmt!=='yuv420p'||v.avg_frame_rate!=='30/1'||Number(v.nb_read_frames)!==FRAMES||!Number.isFinite(Number(v.duration))||Math.abs(Number(v.duration)-SEC)>.001||a?.codec_name!=='aac'||a.channels!==2||Number(a.sample_rate)!==SR||!Number.isFinite(Number(a.duration))||Math.abs(Number(a.duration)-SEC)>.035||!Number.isFinite(Number(p.format.duration))||Math.abs(Number(p.format.duration)-SEC)>.035)fail('Native MP4 failed technical validation');
  const strict=Q.inspectExactMp4(new Uint8Array(fs.readFileSync(output)),{duration:SEC,width:WIDTH,height:HEIGHT});if(!strict)fail('MP4 failed existing container validation');
  const bytes=fs.statSync(output).size;if(bytes>50*1024*1024)fail('Output exceeds the existing social attachment limit');
  // Independent measurement of the actual encoded AAC, not the PCM estimate.
  const audit=spawnSync('ffmpeg',['-nostdin','-hide_banner','-v','info',...inArgs(output),'-map','0:a:0','-af','loudnorm=I=-16:TP=-2:LRA=11:print_format=json','-f','null','-'],{cwd,timeout:60000,maxBuffer:1024*1024,encoding:'utf8',env:{PATH:process.env.PATH,HOME:cwd,LANG:'C.UTF-8'}});
  if(audit.status!==0||audit.error)fail('AAC loudness audit failed');
  const metric=k=>Number(audit.stderr.match(new RegExp('\"'+k+'\"\\s*:\\s*\"([^\"]+)\"'))?.[1]);
  const lufs=metric('input_i'),truePeak=metric('input_tp');
  if(!Number.isFinite(lufs)||!Number.isFinite(truePeak)||lufs< -20||lufs> -13||truePeak> -1)fail('Encoded AAC is outside the quality envelope');
  return {duration:Number(p.format.duration),width:v.width,height:v.height,frames:Number(v.nb_read_frames),fps:FPS,audio:'AAC stereo 48000 Hz',bytes,encodedAudio:{lufs,truePeak}};
}
function renderJob(jobDir,out,{whooshPath=path.join(__dirname,'../assets/whoosh-capcut-1213.wav')}={}){
  const dir=fs.realpathSync(jobDir),dest=path.resolve(out);
  if(fs.existsSync(dest)||!dest.endsWith('.mp4')||fs.realpathSync(path.dirname(dest))!==path.dirname(dest))fail('Destination must be a new MP4 in an existing private directory');
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'nexora-finish-'));fs.chmodSync(cwd,0o700);
  try{
    const m=readManifest(dir),base=input(dir,'base.mp4'),v=baseCheck(probe(base,cwd)),voice=decode(input(dir,'voice.audio'),cwd,SEC);
    Q.assertInput(Math.min(SEC,Number(v.duration)),voice.duration,false,false);
    const blocks=buildBlocks(m,voice.duration),fxTimes=cuts(base,cwd);
    if(fxTimes.length!==5)fail('The base must contain five verified cuts; no extra effects invented');
    // No remote retrieval; only material staged by the trusted caller. A real
    // worker must authorize the music asset and bind voice + timestamps to job.
    const music=m.music==='none'?null:decode(input(dir,'music.audio'),cwd,40);
    const whoosh=decode(input(fs.realpathSync(path.dirname(whooshPath)),path.basename(whooshPath)),cwd,.45);
    fs.writeFileSync(path.join(cwd,'caption-text.txt'),m.script,{mode:0o600});
    fs.mkdirSync(path.join(cwd,'font'),{mode:0o700});
    const metrics=JSON.parse(run('/usr/bin/python3',['-I',path.join(__dirname,'server-render-font.py'),path.join(__dirname,'../fonts/montserrat-latin.woff2'),'font/Montserrat-800.ttf','caption-text.txt'],cwd).toString());
    fs.writeFileSync(path.join(cwd,'captions.ass'),ass(blocks,metrics),{mode:0o600});
    const report=master(mix(voice,music,whoosh,m,fxTimes,m.chunks.at(-1).timestamp[1]),cwd);
    ff([...inArgs(base),'-f','f32le','-ar','48000','-ac','2','-i','master.f32','-map','0:v:0','-map','1:a:0','-vf','fps=30,scale=1080:1920:force_original_aspect_ratio=increase:force_divisible_by=2,crop=1080:1920,setsar=1,ass=captions.ass:fontsdir=font','-frames:v','300','-t','10','-c:v','libx264','-preset','fast','-crf','17','-maxrate','12M','-bufsize','24M','-profile:v','high','-level:v','4.1','-pix_fmt','yuv420p','-threads','2','-g','30','-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-movflags','+faststart','-map_metadata','-1','-map_chapters','-1','-y','output.mp4'],cwd,{timeout:240000});
    const finished=path.join(cwd,'output.mp4'),meta=verify(finished,cwd);
    // Exclusive creation; never publish an incomplete/unverified output, and
    // never replace a previous job result, including a concurrent invocation.
    const staging=fs.mkdtempSync(path.join(path.dirname(dest),'.nexora-result-'));
    try{const ready=path.join(staging,'verified.mp4');fs.copyFileSync(finished,ready,fs.constants.COPYFILE_EXCL);fs.chmodSync(ready,0o600);fs.linkSync(ready,dest);}finally{fs.rmSync(staging,{recursive:true,force:true});}
    return {...meta,language:m.language,whooshes:fxTimes,captionBlocks:blocks.length,master:report};
  }finally{fs.rmSync(cwd,{recursive:true,force:true});}
}
module.exports={renderJob,buildBlocks,ass,captionText,baseCheck,musicPlan,audioBuffer};
if(require.main===module){
  if(process.argv.length!==4){console.error('Usage: node tools/server-render-10s.cjs PRIVATE_JOB_DIR NEW_OUTPUT.mp4');process.exitCode=2;}
  else try{console.log(JSON.stringify(renderJob(process.argv[2],process.argv[3])));}catch(e){console.error('Finishing failed: '+e.message);process.exitCode=1;}
}
