"use strict";
const N=require("../hidden-narration-engine"),{need}=require("../gates-134.cjs");
const bands={tiktok:[1280,1130,1056],instagram:[1230,1110,1056],facebook:[1250,1120,1056],youtube:[1200,1100,1056],whatsapp:[1290,1160,1056],site:[1290,1160,1056]};
function dimensions({width:w,height:h}){
 for(const [width,height] of [[1080,1920],[1920,1080],[1080,1080],[1080,1350]])
  if(width*h===height*w)return {width,height};
 throw Error("PROPORÇÃO_NÃO_SUPORTADA");
}
// Avanços da NexoraCaption-Bold em unidades da fonte (métricas Win do libass).
const widths={"\u0000":0,"\r":283," ":283,"!":289,"\"":437,"#":720,"$":638,"%":877,"&":728,"'":230,"(":357,")":358,"*":434,"+":599,",":262,"-":386,".":262,"/":392,"0":679,"1":392,"2":590,"3":592,"4":689,"5":595,"6":637,"7":620,"8":660,"9":637,":":262,";":262,"<":599,"=":599,">":599,"?":589,"@":1035,"A":766,"B":765,"C":724,"D":826,"E":671,"F":639,"G":771,"H":808,"I":328,"J":541,"K":740,"L":604,"M":955,"N":808,"O":844,"P":732,"Q":844,"R":735,"S":638,"T":618,"U":788,"V":746,"W":1163,"X":714,"Y":676,"Z":671,"[":368,"\\":392,"]":368,"^":600,"_":500,"`":600,"a":617,"b":690,"c":591,"d":692,"e":631,"f":387,"g":700,"h":691,"i":301,"j":307,"k":655,"l":301,"m":1049,"n":691,"o":655,"p":690,"q":690,"r":431,"s":531,"t":435,"u":687,"v":598,"w":937,"x":595,"y":598,"z":543,"{":391,"|":309,"}":391,"~":599," ":283,"¡":289,"¢":591,"£":668,"¤":700,"¥":736,"¦":309,"§":522,"¨":600,"©":785,"ª":412,"«":568,"¬":599,"®":785,"¯":600,"°":418,"±":599,"²":430,"³":430,"´":600,"µ":690,"¶":686,"·":302,"¸":600,"¹":430,"º":427,"»":568,"¼":1044,"½":1044,"¾":1044,"¿":589,"À":766,"Á":766,"Â":766,"Ã":766,"Ä":766,"Å":766,"Æ":1080,"Ç":724,"È":671,"É":671,"Ê":671,"Ë":671,"Ì":328,"Í":328,"Î":328,"Ï":328,"Ð":839,"Ñ":808,"Ò":844,"Ó":844,"Ô":844,"Õ":844,"Ö":844,"×":599,"Ø":844,"Ù":788,"Ú":788,"Û":788,"Ü":788,"Ý":676,"Þ":732,"ß":693,"à":617,"á":617,"â":617,"ã":617,"ä":617,"å":617,"æ":996,"ç":591,"è":631,"é":631,"ê":631,"ë":631,"ì":301,"í":301,"î":301,"ï":301,"ð":614,"ñ":691,"ò":655,"ó":655,"ô":655,"õ":655,"ö":655,"÷":599,"ø":655,"ù":687,"ú":687,"û":687,"ü":687,"ý":598,"þ":690,"ÿ":598};
function layout(words,size,max){
 const items=words.map(w=>w.word.toUpperCase());
 const fits=a=>a.length<=4&&Array.from(a.join(" ")).reduce((n,c)=>n+(widths[c]||1100),0)*size*.86/1562<=max-20;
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
 // Margens normalizadas da simulação local. Coordenadas do desenho ASS.
 const shop=platform==="tiktok";
 const [left,right,bottom]=shop?[.05,.80,.70]:vertical?{
  instagram:[.06,.84,.69],facebook:[.06,.86,.70],
  youtube:[.06,.82,.68],whatsapp:[.06,.94,.76],site:[.05,.95,.80]
 }[platform]:[.08,.92,.78];
 const zone=[Math.ceil(width*left),Math.ceil(height*(shop?.60:.18)),Math.floor(width*right),Math.floor(height*bottom)];
 const first=words.length-cta.split(/\s+/).length,max=Math.min(800,zone[2]-zone[0]-18),x=Math.round((zone[0]+zone[2])/2);
 const boxes=scenes.flatMap(s=>s.criticalBoxes??s.boxes),half=84;
 const positions=Array.from({length:36},(_,i)=>Math.round(height*(.68-i*.01)));
 const yPx=shop?Math.round(height*.65):positions.find(y=>y>=height/3&&y+half<=zone[3]&&y-half>=zone[1]&&
  boxes.every(([l,t,r,b])=>r*width/1080<x-max/2-12||l*width/1080>x+max/2+12||b*height/1920<y-half-8||t*height/1920>y+half+8));
 need(yPx,"NO_SAFE_CAPTION_POSITION");
 // Escolhe a sequência de blocos inteira para não deixar termos isolados.
 const fontPx=shop?Math.min(99,Math.floor((zone[3]-zone[1])/1.87)):99,plan=[];
 plan[first]={score:0};
 for(let i=first-1;i>=0;i--){
  for(let n=1;n<=Math.min(5,first-i);n++){
   const j=i+n,tail=words[j-1],next=words[j];
   const lines=layout(words.slice(i,j),fontPx,max);
   if(!lines)continue;
   if(!plan[j])continue;
   const stop=/[.!?,;:]$/.test(tail.word)||next.start-tail.end>.2;
   const weak=/^(a|o|um|uma|de|do|da|e|que|com|sem|pra|na|no|por|em|seu|sua|é|zero)$/i.test(tail.word);
   const splitName=base.productTitle?.toUpperCase().includes((tail.word+" "+next.word).toUpperCase());
   const score=plan[j].score+((tail.word.toLowerCase()==="zero")?20:0)+(splitName?9:0)+2+Math.abs(3-n)*.6+(n===1?7:0)+(weak?6:0)+(stop?0:3)+
    (scenes.some(s=>Math.abs(s.end-next.start)<.09)?0:.5);
   if(!plan[i]||plan[i].score>score)plan[i]={score,n,lines};
   if(stop)break;
  }
 }
 const cues=[],events=[];
 for(let i=0;i<words.length;){
  const action=i===first;
  const n=action?words.length-i:plan[i]?.n;
  const lines=action?layout(words.slice(i),fontPx,max):plan[i]?.lines;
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
 // Cada linha pertence ao mesmo bloco e à mesma camada. Passo fixo.
 const rows=events.flatMap(e=>e.lines.map((line,i)=>({...e,lines:[line],yPx:yPx+Math.round(fontPx*.72)*(i-(e.lines.length-1)/2)})));
 const ass=N.toAss(rows).replace("WrapStyle: 2","WrapStyle: 2\nKerning: yes").replace("Caption Bold","Caption").replace(",100,100,0,0,1,",",86,100,-1.25,0,1,").replace(",1,4,2,5,",",1,6,1,5,").replace("PlayResX: 1080","PlayResX: "+width).replace("PlayResY: 1920","PlayResY: "+height)
  .replaceAll("\\pos(480,","\\pos("+x+",").replace(/\{\\an5/g,()=>"{\\fs"+rows[k++].fontPx+"\\an5");
 need(k===rows.length,"ASS_INVÁLIDO");
 if(base.fps)validatePixels(ass,base,sec,zone,width,height,cues);
 return {width,height,cues,events,ass,zone};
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
  const times=[];
  for(const m of result.stderr.matchAll(/pts_time:([\d.]+) x1:(\d+) x2:(\d+) y1:(\d+) y2:(\d+)/g)){
   const [,time,l,r,t,b]=m.map(Number);
   need(l>=zone[0]*w/width&&r<zone[2]*w/width&&t>=zone[1]*h/height&&b<zone[3]*h/height,"FORA_DA_ZONA");
   times.push(time);
  }
  need(cues.every(c=>times.some(t=>t>=stamp(c.start)&&t<stamp(c.end))),"LEGENDA_INVISÍVEL");
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
