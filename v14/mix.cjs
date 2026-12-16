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
function plan(base,voice,words){
 const bed=level(base,words),speech=level(voice,words);
 need(speech>-60,"VOZ_INAUDIVEL");
 const voiceGain=Math.max(-12,Math.min(12,-19-speech));
 const bedGain=Math.min(0,speech+voiceGain-bed-15);
 // Se -6 dB já satisfaz o intervalo, mantém o ajuste de referência.
 const gain=Math.abs(bedGain+6)<=3?-6:bedGain;
 const filter="[0:a]aresample=48000,volume="+gain+"dB[b];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume="+voiceGain+"dB[v];[b][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.86:level=false:latency=true";
 return {filter,bed,speech,voiceGain,bedGain:gain,gap:speech+voiceGain-bed-gain};
}
module.exports={level,plan};
