// Pós-produção local. Nenhuma chamada de rede ou criação de cenas.
"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {execFileSync:run}=require("node:child_process");
const N=require("../hidden-narration-engine"), M=require("../persuasion-132.cjs");
const hash=file=>crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const probe=(file,...args)=>JSON.parse(run("ffprobe",["-v","error","-of","json",...args,path.resolve(file)],{maxBuffer:32<<20}));
function inspect(file,delivery) {
  const data=probe(file,"-show_streams","-show_format"), v=data.streams.find(s=>s.codec_type==="video");
  const audio=data.streams.filter(s=>s.codec_type==="audio");
  if(!v || !delivery&&v.width*16!==v.height*9 || !["1:1",undefined].includes(v.sample_aspect_ratio) ||
     v.side_data_list?.some(s=>s.rotation) || audio.length!==1 || data.streams.length!==2 ||
     !Number.isFinite(+v.duration) || Math.abs(+v.start_time)>0.00001 ||
     /smpte2084|arib-std-b67/.test(v.color_transfer))throw Error("REVIEW_SOURCE");
  if(delivery)require("../v14/captions.cjs").dimensions(v);
  const pts=probe(file,"-select_streams","v:0","-show_frames","-show_entries","frame=best_effort_timestamp_time").frames.map(f=>+f.best_effort_timestamp_time);
  if(!pts.length||!pts.every(Number.isFinite)) throw Error("MISSING_PTS");
  return {pts,v,a:audio[0],duration:+data.format.duration};
}
function deliveryProfile({width,height,fps,cuts}){
  return width*16===height*9 ? {width:1080,height:1920,fps:30,cuts,fullHD:true} : {width,height,fps,cuts};
}
function verify(src,dst,delivery) {
  if(delivery?.fullHD){
    const n=Math.round(+src.v.duration*30);
    if(dst.v.width!==1080||dst.v.height!==1920||dst.v.avg_frame_rate!=="30/1"||
       dst.v.codec_name!=="h264"||dst.v.pix_fmt!=="yuv420p"||dst.pts.length!==n||
       dst.pts.some((t,i)=>Math.abs(t-i/30)>.000012)||Math.abs(+dst.v.duration-src.v.duration)>.00001)
      throw Error("TIMING_OR_FORMAT_CHANGED");
    return;
  }
  const {width,height}=delivery?src.v:{width:1080,height:1920};
  if(dst.v.width!==width||dst.v.height!==height||dst.v.codec_name!=="h264"||dst.v.pix_fmt!=="yuv420p"||
     dst.pts.length!==src.pts.length||src.pts.some((t,i)=>Math.abs(t-dst.pts[i])>0.000002)||
     Math.abs(+src.v.duration-dst.v.duration)>0.00001 || Math.abs(src.duration-dst.duration)>.001)
    throw Error("TIMING_OR_FORMAT_CHANGED "+JSON.stringify([src.duration,dst.duration,src.v.duration,dst.v.duration,src.pts.length,dst.pts.length,dst.v.pix_fmt]));
}
const audioHash=f=>run("ffmpeg",["-v","error","-i",path.resolve(f),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"],{encoding:"utf8"}).trim();
const plain=s=>s.normalize("NFD").toLowerCase().replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"").replace(/^(clique|click)$/,"clica");
// Um timestamp do ASR pode corresponder a uma expressão inteira.
// Preservar a janela original, sem interpolar tempos entre sílabas.
function spokenWords(script,words){
  const tokens=script.trim().split(/\s+/);
  let i=0;
  const aligned=words.map(w=>{
    const phrase=tokens.slice(i,i+3).join(" ");
    if(/^100%[.,!?]?$/.test(w.word)&&/^cem por cento[.,!?]?$/i.test(phrase)){
      i+=3;return {...w,word:phrase};
    }
    const word=tokens[i++];
    if(!word||plain(w.word)!==plain(word)||w.word.includes("%")!==word.includes("%"))throw Error("SCRIPT_MISMATCH");
    return {...w,word};
  });
  if(i!==tokens.length)throw Error("SCRIPT_MISMATCH");
  return aligned;
}
function overlay(m,sec) {
  const {script,cta,platform,destination,words,scenes}=m;
  const options=m.delivery?[require("../v14/policy.cjs").cta(platform,destination)]:M.intelligence({brief:{platform,destination}}).actions;
  if(m.version!=="13.2"||!Array.isArray(options)||!options.includes(cta)||!script.endsWith(cta)||
     !Array.isArray(words)||words.some((w,i)=>!Number.isFinite(w.start)||!Number.isFinite(w.end)||
      w.start<0||w.start>=w.end||i&&w.start<words[i-1].end) || N.checkCTA(words,cta,m.uncertain)!=="complete")
    throw Error("REVIEW_ASR");
  const aligned=m.delivery&&words.map(w=>w.word).join(" ")===script?words:spokenWords(script,words);
  if(words[0].start>.30 || words.at(-1).end>sec-.30 || words.at(-1).end-words[0].start<6.5)throw Error("REVIEW_TIMING");
  // Mantém os tempos originais. Apenas restabelece pontuação e grafia aprovadas.

  if(m.delivery)return require("../v14/captions.cjs").build(aligned,cta,platform,scenes,sec,m.delivery);
  const sub=N.position(N.buildSubtitles(aligned,sec,{premium:true,v13:true,cta}),platform,scenes,sec);
  const check=N.validateSubtitles(sub,sec);
  if(!check.ok||sub.cues.at(-1)?.kind!=="cta")throw Error("CAPTION_REVIEW "+check.fails.join(", "));
  return sub;
}
function exportBase(input,output,approvedHash,m,voice) {
  if(m)require("../v14/flow.cjs").authorized(m);
  input=path.resolve(input);output=path.resolve(output);
  if(!output.endsWith(".mp4")||fs.existsSync(output)||hash(input)!==approvedHash)throw Error("BASE_OR_DESTINATION");
  const delivery=m?.delivery,src=inspect(input,delivery),sec=+src.v.duration;
  const {width,height}=delivery||{width:1080,height:1920};
  if(delivery&&!delivery.fullHD&&(delivery.width!==src.v.width||delivery.height!==src.v.height))throw Error("FORMATO_BASE");
  const dir=fs.mkdtempSync(path.join(path.dirname(output),".nx132-")),temp=path.join(dir,"out.mp4");
  try {
    const args=["-v","error","-nostdin","-n","-noautorotate","-i",input];
    let vf="scale=1080:1920:flags=lanczos,setsar=1";
    if(delivery){
      // Converte apenas a entrega vertical antes de aplicar as legendas.
      vf=delivery.fullHD?"fps=30,scale=1080:1920:flags=lanczos,setsar=1":"setsar=1";
    }
    if(m){
      if(m.approvedHash!==approvedHash || !m.voiceApproved || !m.scriptApproved || !m.mixApproved ||
         m.voiceHash!==hash(voice))throw Error("APPROVAL_REQUIRED");
      const sub=overlay(m,sec), voicePath=path.resolve(voice);
      const a=probe(voicePath,"-show_streams").streams.find(s=>s.codec_type==="audio");
      if(!a||!(+a.duration>=m.words.at(-1).end&&+a.duration<=sec)||+a.start_time>0.001||+src.a.start_time!==0||
          +src.a.duration<sec-0.05)throw Error("VOICE_TIMING");
      fs.writeFileSync(path.join(dir,"captions.ass"),sub.ass);
      fs.copyFileSync(path.join(__dirname,"../fonts/NexoraCaption-Bold.ttf"),path.join(dir,"caption.ttf"));
      if(delivery)fs.copyFileSync(path.join(__dirname,"../fonts/Montserrat-ExtraBold.ttf"),path.join(dir,"extra.ttf"));
      vf+=",ass=captions.ass:fontsdir=.";
      // Ganhos da pós-produção V14. A faixa original continua intacta no arquivo de origem.
      const audio=delivery&&require("../v14/mix.cjs");
      const stems=delivery&&audio.withTransitions(input,dir,audio.plan(input,voicePath,m.words,delivery.cuts,{master:true}));
      const mixFilter=delivery?stems.filter:"[0:a][1:a]amix=inputs=2:duration=first:normalize=0";
      args.push("-i",delivery?audio.fasterVoice(voicePath,dir):voicePath,...(delivery?stems.args:[]),"-filter_complex",mixFilter+",atrim=duration="+src.a.duration+"[mix]",
        "-map","0:v:0","-map","[mix]","-c:a","aac","-b:a",delivery?"256k":"192k");
    } else args.push("-map","0:v:0","-map","0:a:0","-c:a","copy");
    args.push("-vf",vf,"-fps_mode","passthrough",...(delivery?.fullHD?["-video_track_timescale","90000"]:["-enc_time_base:v","demux"]),"-c:v","libx264","-preset",delivery?.fullHD?"fast":"slow",
      "-crf",delivery?.fullHD?"14":delivery?"0":"16","-pix_fmt","yuv420p","-movflags","+faststart",temp);
    run("ffmpeg",args,{cwd:dir});
    const dst=inspect(temp,delivery);verify(src,dst,delivery);
    if(hash(input)!==approvedHash || (!m && audioHash(input)!==audioHash(temp)))throw Error("INTEGRITY");
    if(m){
      const meter=require("node:child_process").spawnSync("ffmpeg",["-hide_banner","-i",temp,"-vn","-af","ebur128=peak=true","-f","null","-"],{encoding:"utf8"});
      const summary=meter.stderr.split("Summary:").at(-1),peak=Number(/Peak:\s+([-\d.]+)/.exec(summary)?.[1]);
      if(meter.status||!Number.isFinite(peak)||peak>=0)throw Error("MIX_REVIEW");
      console.log(summary);
    }
    fs.copyFileSync(temp,output,fs.constants.COPYFILE_EXCL);
    return {approvedHash,source:[src.v.width,src.v.height],upscale:src.v.width<width,sourceFrames:src.pts.length,sourceFps:src.v.avg_frame_rate,frames:dst.pts.length,
      fps:dst.v.avg_frame_rate,seconds:dst.v.duration,profile:width+"x"+height+" H264 yuv420p",originalAudioCopied:!m};
  } finally {fs.rmSync(dir,{recursive:true,force:true})}
}
module.exports={spokenWords,deliveryProfile,inspect,verify,overlay,exportBase,hash};
if(require.main===module){
  const [input,output,approvedHash,json,voice]=process.argv.slice(2);
  if(!approvedHash||!!json!==!!voice)throw Error("base.mp4 novo.mp4 SHA256 [aprovacao.json voz.wav]");
  console.log(exportBase(input,output,approvedHash,json&&JSON.parse(fs.readFileSync(json,"utf8")),voice));
}
