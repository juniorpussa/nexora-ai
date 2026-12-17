"use strict";
const {execFileSync}=require("node:child_process");
const {need}=require("../gates-134.cjs");
// Potência estéreo durante palavras ASR, sem cancelar canais em oposição de fase.
function level(file,words){
 const pcm=execFileSync("ffmpeg",["-nostdin","-v","error","-i",file,"-map","0:a:0","-ar","48000","-ac","2","-f","f32le","-"],{maxBuffer:16<<20});
 let sum=0,n=0;
 for(const w of words){
  const end=Math.min(pcm.length,Math.floor(w.end*48000)*8);
  for(let i=Math.ceil(w.start*48000)*8;i<end;i+=4){
   sum+=pcm.readFloatLE(i)**2;n++;
  }
 }
 need(n&&Number.isFinite(sum),"AUDIO_MEDICAO");
 return 10*Math.log10(Math.max(sum/n,1e-12));
}
// Ganhos em dB do master aprovado, após nivelamento da fala.
const approved=Object.freeze({voiceGain:5.322568264074562,bedGain:-10.837613784338577});
function plan(base,voice,words,cuts=[],{target=-18,musicGap=8,transitionGap=4,master=false}={}){
 const bed=level(base,words),speech=level(voice,words);
 need(speech>-60,"VOZ_INAUDIVEL");
 const voiceGain=master?approved.voiceGain:Math.max(-12,Math.min(12,target-speech));
 const gain=master?approved.bedGain:Math.min(0,speech+voiceGain-bed-musicGap);
 // A faixa é composta. Realçar apenas as transições existentes, sem criar sons.
 const marks=[...new Set(cuts.filter(t=>Number.isFinite(t)&&t>0&&t<words.at(-1).end))];
 const peaks=marks.map(t=>"exp(-pow((t-"+t+")/0.105,2))");
 const envelope=peaks.length?"min(1,"+peaks.join("+")+")":"0";
 const boost=Math.min(5,Math.max(0,musicGap-transitionGap));
 const background="aresample=48000,asetnsamples=n=240:p=0,volume='pow(10,("+gain+"+"+boost+"*"+envelope+")/20)':eval=frame";
 const filter="[0:a]"+background+"[b];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume="+voiceGain+"dB[v];[b][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.80:level=false:latency=true";
 return {filter,background,marks,boost,bed,speech,voiceGain,bedGain:gain,gap:speech+voiceGain-bed-gain};
}
const speechRate=1.10;
// Compara RMS antes e depois do time stretch. O plano da música permanece original.
function fasterVoice(src,dir){
 const file=require("node:path").join(dir,"speech.wav");
 const rms=filter=>{
  const pcm=execFileSync("ffmpeg",["-nostdin","-v","error","-i",src,"-af",filter,"-f","f32le","-"],{maxBuffer:16<<20});
  let sum=0;
  for(let i=0;i<pcm.length;i+=4)sum+=pcm.readFloatLE(i)**2;
  return Math.sqrt(sum/(pcm.length/4));
 };
 const stretch="rubberband=tempo="+speechRate+":pitch=1";
 const gain=rms("anull")/rms(stretch);
 need(Number.isFinite(gain)&&gain>0,"VOZ_INAUDIVEL");
 execFileSync("ffmpeg",["-nostdin","-v","error","-n","-i",src,"-af",stretch+",volume="+gain,"-c:a","pcm_f32le",file]);
 return file;
}
module.exports={level,plan,speechRate,fasterVoice};

// Retém o ganho da voz e o perfil de transições da referência.
function withTransitions(base,dir,p){
 const path=require("node:path"),file=path.resolve(dir,"bed.f32");
 execFileSync("ffmpeg",["-v","error","-nostdin","-y","-i",base,"-map","0:a:0","-af",p.background,"-ac","2","-ar","48000","-f","f32le",file]);
 execFileSync("python3",[path.join(__dirname,"transition_audio.py"),file,JSON.stringify(p.marks)]);
 return {args:["-f","f32le","-ar","48000","-ac","2","-i",file+".backing"],
  filter:"[2:a]anull[b];"+p.filter.slice(p.filter.indexOf("[1:a]"))};
}
module.exports.withTransitions=withTransitions;
