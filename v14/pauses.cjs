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
