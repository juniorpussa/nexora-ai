"use strict";
const N=require("../hidden-narration-engine"),{need}=require("../gates-134.cjs");
const platforms=new Set(["tiktok","instagram","facebook","youtube","whatsapp","site"]);
function dimensions({width:w,height:h}){
 for(const [width,height] of [[1080,1920],[1920,1080],[1080,1080],[1080,1350]])
  if(width*h===height*w)return {width,height};
 throw Error("PROPORÇÃO_NÃO_SUPORTADA");
}
// ASS tem precisão de centésimo. Sem pressupor cadência fixa na base.
const stamp=t=>Math.round(t*100)/100;
function build(words,cta,platform,scenes,sec,base){
 const {width,height}=dimensions(base);
 need(platforms.has(platform)&&N.checkCTA(words,cta)==="complete","CTA_INCOMPLETA");
 need(scenes.length&&scenes.every((s,i)=>s.start===(i?scenes[i-1].end:0)&&s.end>s.start&&Array.isArray(s.boxes))&&scenes.at(-1).end>=sec,"MAPA_INCOMPLETO");
 need(words.every((w,i)=>Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.start>=0&&w.end<=sec&&w.end>w.start&&(!i||w.start>=words[i-1].end)&&stamp(w.end)>stamp(w.start)),"TEMPOS_INVÁLIDOS");
 // O tempo da locução muda uma única vez, após a aprovação da voz.
 const rate=require("./mix.cjs").speechRate;
 const timed=words.map(w=>({...w,start:w.start/rate,end:w.end/rate}));
 const data=JSON.parse(require("node:child_process").execFileSync("python3",
  [require("node:path").join(__dirname,"compact.py")],
  {input:JSON.stringify([timed,cta,platform,width,height,sec]),encoding:"utf8"}));
 if(base.fps)validatePixels(data.ass,base,sec,data.zone,width,height,data.cues);
 return data;
}
module.exports={build,dimensions};

// Mede o canal alfa após o libass, incluindo sombra e contorno, antes da composição.
function validatePixels(ass,base,sec,zone,width,height,cues){
 const fs=require("node:fs"),path=require("node:path"),{spawnSync}=require("node:child_process");
 const {width:w,height:h,fps}=base;
 need(/^\d+(?:[./]\d+)?$/.test(fps)&&Number.isInteger(w)&&Number.isInteger(h)&&Number.isFinite(sec),"FORMATO_BASE");
 const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"caption-"));
 try{
  fs.writeFileSync(path.join(dir,"text.ass"),ass);
  fs.symlinkSync(path.resolve(__dirname,"../fonts"),path.join(dir,"fonts"));
  const result=spawnSync("ffmpeg",["-nostdin","-nostats","-f","lavfi","-i",
   "color=c=black@0:s="+w+"x"+h+":r="+fps+":d="+sec+",format=rgba",
   "-vf","ass=text.ass:fontsdir=fonts:alpha=1,alphaextract,bbox=min_val=1","-f","null","-"],
   {cwd:dir,encoding:"utf8",maxBuffer:8<<20,timeout:60000});
  need(result.status===0,"VALIDAÇÃO_LIBASS");
  const [num,den=1]=String(fps).split('/').map(Number);
  const frames=Array.from(result.stderr.matchAll(/Parsed_bbox[^\n]*? n:(\d+) pts:/g),m=>Number(m[1]));
  need(frames.length===Math.ceil(sec*num/den)&&frames.every((id,i)=>id===i),"QUADROS_INCOMPLETOS");
  const times=[];
  for(const m of result.stderr.matchAll(/pts_time:([\d.]+) x1:(\d+) x2:(\d+) y1:(\d+) y2:(\d+)/g)){
   const [,time,l,r,t,b]=m.map(Number);
   need(l>=zone[0]*w/width&&r<zone[2]*w/width&&t>=zone[1]*h/height&&b<zone[3]*h/height,"FORA_DA_ZONA");
   need(r-l+1<=Math.ceil(660*w/width),"LARGURA_EXCEDIDA");
   times.push(time);
  }
  need(cues.every(c=>times.some(t=>t>=stamp(c.start)&&t<stamp(c.end))),"LEGENDA_INVISÍVEL");
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
