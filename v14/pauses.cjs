"use strict";
// Só ajusta palavras isoladas com pausas inequívocas dos dois lados.
// Não completa palavras ausentes nem reparte um bloco de fala contínua.
const {execFileSync}=require("node:child_process");
function islands(pcm){
 const result=[];
 for(let i=0;i+320<=pcm.length;i+=320){
  let sum=0;
  for(let j=0;j<320;j+=2)sum+=(pcm.readInt16LE(i+j)/32768)**2;
  if(sum/160<1e-5)continue;
  const start=i/32000,prev=result.at(-1);
  if(!prev||start-prev.end>=.1)result.push({start,end:start+.01});
  else prev.end=start+.01;
 }
 return result.filter(x=>x.end-x.start>=.06);
}
function refine(words,pcm){
 const spans=islands(pcm),overlap=(x,y)=>Math.min(x.end,y.end)-Math.max(x.start,y.start)>.03;
 return words.map((w,i)=>{
  const hits=spans.filter(x=>overlap(w,x));
  if(hits.length!==1)return w;
  const {start,end}=hits[0];
  if(words.filter(x=>overlap(x,hits[0])).length!==1||Math.abs(end-w.end)>.15||
    Math.abs(start-w.start)>(i===0 ? .55 : .15)||start<(words[i-1]?.end||0)||end>(words[i+1]?.start??Infinity))return w;
  return {...w,start,end,original:[w.start,w.end]};
 });
}
function refineFile(words,file){
 const pcm=execFileSync("ffmpeg",["-nostdin","-v","error","-i",file,"-ac","1","-ar","16000","-f","s16le","pipe:1"],{timeout:10000,maxBuffer:2<<20});
 return refine(words,pcm);
}
module.exports={refine,refineFile};

// Encurta apenas silêncio confirmado na voz isolada. Conserva as amostras faladas.
function compact(audio,dir){
 const path=require("node:path"),M=require("./media.cjs");
 const pcm=execFileSync("ffmpeg",["-nostdin","-v","error","-i",path.join(dir,audio.file),"-ac","1","-ar","48000","-f","s16le","pipe:1"],{maxBuffer:4<<20});
 const words=audio.words,cuts=[];
 function cut(start,end){
  const a=Math.ceil(start*48000),b=Math.floor(end*48000);
  if(b-a<2400||a<0||b>pcm.length/2)return;
  // Guardas entre palavras e RMS por janela evitam cortar consoantes suaves.
  for(let i=a;i<b;i+=480){
   const stop=Math.min(i+480,b);
   let power=0;
   for(let j=i;j<stop;j++)power+=pcm.readInt16LE(2*j)**2;
   if(power/(stop-i)>280**2)return;
  }
  for(let i=0;i<144;i++){
   if(a>144)pcm.writeInt16LE(Math.round(pcm.readInt16LE(2*(a-1-i))*i/144),2*(a-1-i));
   if(b+144<pcm.length/2)pcm.writeInt16LE(Math.round(pcm.readInt16LE(2*(b+i))*i/144),2*(b+i));
  }
  cuts.push([a,b]);
 }
 cut(0,words[0].start-.035);
 for(let i=1;i<words.length;i++)if(words[i].start-words[i-1].end>.20)cut(words[i-1].end+.075,words[i].start-.065);
 cut(words.at(-1).end+.12,pcm.length/96000);
 if(!cuts.length)return audio;
 let pos=0;const parts=[];
 for(const [a,b] of cuts){parts.push(pcm.subarray(pos*2,a*2));pos=b}
 parts.push(pcm.subarray(pos*2));
 const wav=execFileSync("ffmpeg",["-v","error","-f","s16le","-ar","48000","-i","pipe:0","-f","wav","pipe:1"],{input:Buffer.concat(parts),maxBuffer:4<<20});
 const adjusted=words.map(w=>{
  const shift=cuts.reduce((sum,[a,b])=>sum+(b<=w.start*48000?b-a:0),0)/48000;
  return {...w,start:w.start-shift,end:w.end-shift};
 });
 return {...audio,...M.decodeVoice(dir,wav),words:adjusted,cuts,originalFile:audio.file};
}
module.exports.compact=compact;

// Ajuste exclusivo da voz. Desloca os tempos ASR pela mesma transformação.
function fit(audio,dir,seconds){
 const path=require("node:path"),M=require("./media.cjs"),{need}=require("../gates-134.cjs");
 const words=audio.words;
 need(words?.length&&words.at(-1).end<=audio.duration,"SEM_TIMESTAMPS");
 const speed=Math.max(audio.duration/(seconds-.03),words.at(-1).end/(seconds-.31));
 if(speed<=1)return audio;
 need(speed<=1.18,"REVISAR_INTELIGIBILIDADE");
 const wav=execFileSync("ffmpeg",["-v","error","-nostdin","-i",path.join(dir,audio.file),"-af","rubberband=tempo="+speed+":pitch=1:formant=preserved","-f","wav","pipe:1"],{maxBuffer:8<<20});
 const adjusted=words.map(w=>({...w,start:w.start/speed,end:w.end/speed}));
 const result=M.decodeVoice(dir,wav);
 need(result.duration<=seconds&&result.duration>=adjusted.at(-1).end,"DURAÇÃO_VOZ");
 return {...audio,...result,words:adjusted,speedRatio:speed,beforeFit:audio.file};
}
module.exports.fit=fit;
