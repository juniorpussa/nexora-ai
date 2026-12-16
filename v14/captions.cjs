"use strict";
const N=require("../hidden-narration-engine"),{need}=require("../gates-134.cjs");
const bands={tiktok:[1280,1130,1056],instagram:[1230,1110,1056],facebook:[1250,1120,1056],youtube:[1200,1100,1056],whatsapp:[1290,1160,1056],site:[1290,1160,1056]};
function dimensions({width:w,height:h}){
 for(const [width,height] of [[1080,1920],[1920,1080],[1080,1080],[1080,1350]])
  if(width*h===height*w)return {width,height};
 throw Error("PROPORÇÃO_NÃO_SUPORTADA");
}
function layout(words,size,max){
 const items=words.map(w=>w.word.toUpperCase());
 const fits=a=>a.length<=4&&N.estW(a.join(" "),size)*.74<=max-12;
 if(fits(items))return [items];
 for(const n of [...new Set([Math.ceil(items.length/2),Math.floor(items.length/2),1,2,3,4])]){
  if(n>=items.length||items.length>=4&&Math.min(n,items.length-n)<2)continue;
  if(fits(items.slice(0,n))&&fits(items.slice(n)))return [items.slice(0,n),items.slice(n)];
 }
 return null;
}
// ASS tem precisão de centésimo. Sem pressupor cadência fixa na base.
const stamp=t=>Math.round(t*100)/100;
function build(words,cta,platform,scenes,sec,base){
 const {width,height}=dimensions(base),vertical=height>width;
 need(bands[platform]&&N.checkCTA(words,cta)==="complete","CTA_INCOMPLETA");
 need(scenes.length&&scenes.every((s,i)=>s.start===(i?scenes[i-1].end:0)&&s.end>s.start&&Array.isArray(s.boxes))&&scenes.at(-1).end>=sec,"MAPA_INCOMPLETO");
 need(words.every((w,i)=>Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.start>=0&&w.end<=sec&&w.end>w.start&&(!i||w.start>=words[i-1].end)&&stamp(w.end)>stamp(w.start)),"TEMPOS_INVÁLIDOS");
 const first=words.length-cta.split(/\s+/).length,max=Math.floor(width*.66),x=Math.round(width*.5);
 // Espaço de desenho ASS proporcional à base. Uma única âncora para todas as cenas.
 const boxes=scenes.flatMap(s=>s.boxes),half=88;
 const positions=[.68,.67,.66,.65,.64,.63,.62,.61,.60,.59,.58,.57,.56].map(y=>Math.round(y*height));
 const safe=y=>
  boxes.every(([l,t,r,b])=>r*width/1080<x-max/2-12||l*width/1080>x+max/2+12||b*height/1920<y-half-8||t*height/1920>y+half+8);
 const yPx=positions.find(y=>y-half>=height*.5&&y+half<=height*(vertical ? .73 : .78)&&safe(y))||
 (base.reviewBand&&vertical&&base.reviewBand>=.74&&base.reviewBand<=.835&&safe(Math.round(base.reviewBand*height))&&Math.round(base.reviewBand*height));
 need(yPx,"NO_SAFE_CAPTION_POSITION");
 const cues=[],events=[];
 for(let i=0;i<words.length;){
  const action=i===first;
  let n=action?words.length-i:Math.min(3,first-i);
  if(!action)for(let j=1;j<n;j++)if(words[i+j].start-words[i+j-1].end>.22||/[.!?]$/.test(words[i+j-1].word)){n=j;break}
  const fontPx=75;
  let lines;
  while(n){
   lines=layout(words.slice(i,i+n),fontPx,max);
   if(lines||action)break;
   n--;
  }
  need(lines,"TEXTO_LARGO");
  const group=words.slice(i,i+n),start=group[0].start,end=action?sec:Math.min(group.at(-1).end+.06,words[i+n].start);
  need(!action||end-start>=1,"CTA_RÁPIDA");
  const cue={start,end,xPx:x,kind:action?"cta":"fala",words:group,yPx,fontPx};
  cues.push(cue);
  function emit(a,b,active){
   if(stamp(a)>=stamp(b))return;
   let index=0;
   events.push({...cue,start:stamp(a),end:stamp(b),lines:lines.map(line=>line.map(text=>({text,hl:index++===active})))});
  }
  group.forEach((w,j)=>{
   emit(w.start,w.end,j);
   emit(w.end,group[j+1]?.start??end,-1);
  });
  i+=n;
 }
 need(events.every((e,i)=>!i||events[i-1].end<=e.start),"SOBREPOSIÇÃO");
 let k=0;
 const ass=N.toAss(events).replace("Caption Bold","Caption").replace(",100,100,0,0,1,",",90,100,0,0,1,").replace("PlayResX: 1080","PlayResX: "+width).replace("PlayResY: 1920","PlayResY: "+height)
  .replaceAll("\\pos(480,","\\pos("+x+",").replace(/\{\\an5/g,()=>"{\\fs"+events[k++].fontPx+"\\an5");
 need(k===events.length,"ASS_INVÁLIDO");
 return {width,height,cues,events,ass};
}
module.exports={build,dimensions};
