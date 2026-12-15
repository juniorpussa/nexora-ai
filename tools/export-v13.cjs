// Somente sobre uma montagem intermediária. Nunca sobrescreve a base ou a saída.
const {execFileSync} = require("node:child_process");
const {resolve} = require("node:path");
const fs = require("node:fs");
function profile(input,output) {
  return ["-nostdin","-n","-i",resolve(input),"-map","0:v:0","-map","0:a:0",
    "-vf","scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,setsar=1,fps=30",
    "-fps_mode","cfr","-c:v","libx264","-crf","17","-preset","slow","-maxrate","20M","-bufsize","40M",
    "-pix_fmt","yuv420p","-c:a","aac","-ar","48000","-b:a","192k","-movflags","+faststart","-f","mp4",resolve(output)];
}
function verify(data,frames) {
  const video=data.streams.find(x=>x.codec_type==="video"), audio=data.streams.find(x=>x.codec_type==="audio");
  if (!data.format.format_name.split(",").includes("mp4") || !/^(isom|mp4[12]|avc1)/.test(data.format.tags.major_brand)
      || video?.width!==1080 || video.height!==1920 || video.pix_fmt!=="yuv420p" || video.codec_name!=="h264"
      || video.avg_frame_rate!=="30/1" || video.r_frame_rate!=="30/1" || audio?.codec_name!=="aac" || +audio.sample_rate!==48000)
    throw Error("INVALID_MP4");
  if (frames && (frames.length<2 || frames.some((v,i)=>!Number.isFinite(+v.best_effort_timestamp_time) ||
    Math.abs(v.best_effort_timestamp_time-frames[0].best_effort_timestamp_time-i/30)>0.0001))) throw Error("VARIABLE_FPS");
  return {video:"1080x1920 H264 yuv420p",audio:"AAC 48 kHz",fps:30,framesChecked:frames?.length||0};
}
function mixCheck({peakDb,voiceLUFS,musicLUFS}) {
  if (![peakDb,voiceLUFS,musicLUFS].every(Number.isFinite) || peakDb>=0 || voiceLUFS-musicLUFS>20 || musicLUFS>=voiceLUFS)
    throw Error("MIX_REVIEW");
}
module.exports={profile,verify,mixCheck};
if (require.main===module) {
  const [input,output]=process.argv.slice(2);
  if (!input || !output?.endsWith(".mp4") || fs.existsSync(output)) throw Error("Use intermediario e novo destino .mp4");
  const probe=(path,args)=>JSON.parse(execFileSync("ffprobe",["-v","error","-of","json",...args,resolve(path)]));
  const source=probe(input,["-show_streams"]).streams.find(x=>x.codec_type==="video");
  if (source.width*16!==source.height*9) throw Error("REVIEW_CROP");
  console.log({upscale:source.width<1080,sourceFPS:source.avg_frame_rate});
  execFileSync("ffmpeg",profile(input,output),{stdio:"inherit"});
  const meta=probe(output,["-show_streams","-show_format"]);
  const {frames}=probe(output,["-select_streams","v:0","-show_frames","-show_entries","frame=best_effort_timestamp_time"]);
  console.log(verify(meta,frames));
}
