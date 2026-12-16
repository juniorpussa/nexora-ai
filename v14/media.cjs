"use strict";
const fs=require("node:fs"),path=require("node:path"),sharp=require("sharp"),{execFileSync:run}=require("node:child_process");
const P=require("../tools/post-132.cjs"),E=require("../tools/post-134.cjs"),{need}=require("../gates-134.cjs");
const hash=bytes=>require("node:crypto").createHash("sha256").update(bytes).digest("hex");
function protect(){
 const lines=fs.readFileSync(path.join(__dirname,"frozen.sha256"),"utf8").trimEnd().split("\n");
 for(const line of lines)need(P.hash(path.join(__dirname,"..",line.slice(66)))===line.slice(0,64),"CINEMA_DIVERGENTE");
 return lines.length;
}
const ff=(...args)=>run("ffmpeg",["-v","error","-nostdin","-protocol_whitelist","file,pipe",...args],{timeout:90000,maxBuffer:12<<20});
const probe=file=>JSON.parse(run("ffprobe",["-v","error","-protocol_whitelist","file,pipe","-show_streams","-show_format","-of","json",file],{timeout:15000}));
function save(dir,bytes,ext){
 const id=hash(bytes),name=id+ext,file=path.join(dir,name);
 if(!fs.existsSync(file))fs.writeFileSync(file,bytes,{flag:"wx",mode:0o600});
 need(P.hash(file)===id,"INTEGRIDADE");return name;
}
async function image(dir,bytes){
 const img=sharp(bytes,{limitInputPixels:35000000,failOn:"error"}),meta=await img.metadata();
 need(["png","jpeg","webp"].includes(meta.format),"FORMATO_IMAGEM");
 return {original:hash(bytes),originalFile:save(dir,bytes,"."+meta.format),file:save(dir,await img.rotate().resize({width:1440,height:1440,fit:"inside",withoutEnlargement:true}).jpeg({quality:94}).toBuffer(),".jpg")};
}
function inspectBase(dir,bytes){
 need(bytes.toString("ascii",4,8)==="ftyp","MP4_NECESSÁRIO");
 const file=save(dir,bytes,".mp4"),src=path.join(dir,file),meta=probe(src);
 const video=meta.streams.find(x=>x.codec_type==="video");
 need(video?.width<=3840&&video.height<=3840&&Number(meta.format.duration)<31&&Number(meta.format.duration)>9,"BASE_FORA_DO_PERFIL");
 const {v,pts,a}=P.inspect(src,true),duration=+v.duration,sec=Math.round(duration);
 need([10,15,20,30].includes(sec)&&Math.abs(duration-sec)<.15,"DURAÇÃO_NÃO_SUPORTADA");
 need(Math.abs(Number(a.duration)-duration)<=.05&&Number(a.start_time)===0,"BASE_DESSINCRONIZADA");
 need(pts.length>1&&pts.every((t,i)=>!i||t>pts[i-1]&&t-pts[i-1]<.4),"BASE_COM_LACUNA");
 const motion=ff("-i",src,"-an","-vf","scale=270:-2,freezedetect=n=-60dB:d=0.4,metadata=print:file=-","-f","null","-").toString();
 need(!motion.includes("lavfi.freezedetect.freeze_start"),"BASE_CONGELADA_REVISAR");
 // Detecção local de mudanças e amostras adicionais em trechos longos. Não recorta a base.
 const moments=ff("-i",src,"-an","-vf","scale=180:-2,select='gt(scene,0.28)',metadata=print:file=-","-fps_mode","passthrough","-f","null","-").toString();
 const cuts=[0];
 for(const m of moments.matchAll(/pts_time:([\d.]+)/g)){
  const t=+m[1];if(t-cuts.at(-1)>.28&&duration-t>.28)cuts.push(t);
 }
 cuts.push(duration);
 const times=[];
 for(let i=1;i<cuts.length;i++){
  const d=cuts[i]-cuts[i-1],n=Math.ceil(d/1.75);
  for(let k=0;k<n;k++)times.push(cuts[i-1]+d*(k+.5)/n);
 }
 times.push(Math.min(.12,duration/2),duration-.12);
 const indices=[...new Set(times.map(t=>pts.reduce((j,x,i)=>Math.abs(x-t)<Math.abs(pts[j]-t)?i:j,0)))].sort((a,b)=>a-b);
 need(indices.length<=40,"REVISAR_AMOSTRAGEM");
 const frames=indices.map((j,i)=>{
  const time=pts[j],start=i?(pts[indices[i-1]]+time)/2:0,end=i===indices.length-1?duration:(time+pts[indices[i+1]])/2;
  const raw=ff("-ss",String(Math.max(0,time-.000005)),"-i",src,"-frames:v","1","-vf","scale=540:-2:flags=lanczos","-q:v","2","-c:v","mjpeg","-f","image2pipe","-");
  need(raw.length>100,"FRAME_INDISPONÍVEL");return {file:save(dir,raw,".jpg"),time,start,end};
 });
 return {file,hash:hash(bytes),duration,sec,width:v.width,height:v.height,fps:v.avg_frame_rate,count:pts.length,frames,cuts};
}
function decodeVoice(dir,bytes){
 const wav=run("ffmpeg",["-nostdin","-v","error","-protocol_whitelist","pipe","-i","pipe:0","-vn","-t","32","-ar","48000","-c:a","pcm_s16le","-f","wav","pipe:1"],{input:bytes,maxBuffer:12<<20,timeout:15000});
 const file=save(dir,wav,".wav"),levels=measure(path.join(dir,file));
 need(levels.duration<32,"DURAÇÃO_VOZ");
 return {file,...levels,peakDb:levels.peak,sha256:hash(wav)};
}
function measure(file){
 const m=probe(file);need(m.streams.length===1&&m.streams[0].codec_type==="audio","ÁUDIO_INVÁLIDO");
 const levels=E.meter(file);return {...levels,duration:+m.format.duration};
}
module.exports={decodeVoice,protect,save,image,inspectBase,measure,probe,hash};
