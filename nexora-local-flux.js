/* Local FLUX background generation, then reference-preserving composition in the Studio. */
(function(root){
"use strict";
const LOCAL="http://127.0.0.1:8766", MAX=12*1024*1024;
const WIDTH=1080, HEIGHT=1920, GROUND_Y=1296;
function scenePrompt(model){
 const field=(v,fallback)=>typeof v==="string"&&v.trim()?v.trim().slice(0,170):fallback;
 // Intentional static, empty scene: the registered catalogue genre, surface and
 // light must not be overridden by a randomly selected video motion preset.
 const style=field(model?.genre,"premium editorial studio photography");
 const surface=field(model?.surface,"dark honed stone tabletop");
 const lighting=field(model?.lighting,"soft directional neutral key light and gentle rim light");
 return [
  "Photorealistic EMPTY commercial photography set, vertical 9:16, straight-on camera at tabletop height, premium editorial art direction.",
  "The entire central display area is EMPTY and unobstructed, with generous dark-to-mid-tone separation and a broad uninterrupted flat support surface extending across the frame. Surface meets the future subject at two-thirds of image height; foreground extends to the bottom. Line of the back edge stays behind and above this contact zone.",
  "Environment style: "+style+". Material and environment reference: "+surface+". Lighting: "+lighting+".",
  "Interpret these as static set design and material only. Keep the support wide and empty rather than a small isolated podium, crate or object. The central area is blank; any environmental accents remain subtle and distant. Realistic floor texture, restrained soft focus and cinematic contrast; no product, watch, people, packaging, vehicles, lettering, logos or foreground props."
 ].join(" ");
}
function request(prompt,signal){
 if(typeof prompt!=="string"||!prompt.trim()||prompt.length>1500||signal?.aborted)return Promise.reject(Error("Entrada inválida ou geração cancelada."));
 const nonce=Array.from(root.crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
 const win=root.open(LOCAL+"/#nx-flux="+nonce,"_blank","popup,width=900,height=820");
 if(!win)return Promise.reject(Error("Permita a janela do motor de imagens."));
 return new Promise((resolve,reject)=>{
  let done=false,sent=false,timer,interval;
  function finish(err,blob){if(done)return;done=true;root.removeEventListener("message",receive);signal?.removeEventListener("abort",abort);root.clearTimeout(timer);root.clearInterval(interval);try{win.close()}catch{};err?reject(err):resolve(blob);}
  function abort(){finish(Error("Cancelado no Studio; um processamento local já iniciado pode continuar até o limite."));}
  function receive(e){
   if(e.origin!==LOCAL||e.source!==win||e.data?.nonce!==nonce||done)return;
   if(e.data.type==="nx-flux-ready"&&!sent){
    sent=true;root.clearTimeout(timer);timer=root.setTimeout(()=>finish(Error("Tempo de espera excedido.")),25*60*1000);
    win.postMessage({type:"nx-flux-input",nonce,prompt},LOCAL);
   }else if(sent&&e.data.type==="nx-flux-result"&&e.data.blob instanceof Blob&&e.data.blob.type==="image/png"&&e.data.blob.size>0&&e.data.blob.size<=MAX){
    finish(null,e.data.blob);
   }
  }
  root.addEventListener("message",receive);signal?.addEventListener("abort",abort,{once:true});
  timer=root.setTimeout(()=>finish(Error("Abra o preparador NEXORA de imagens e aguarde Motor de imagens pronto. Nenhuma API paga foi chamada.")),12000);
  interval=root.setInterval(()=>{if(win.closed)finish(Error("Janela do motor fechada."));},500);
 });
}
function bounds(data,w,h){
 let x0=w,y0=h,x1=-1,y1=-1,transparent=0,opaque=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=data[(y*w+x)*4+3];
  if(a<250)transparent++;if(a>=250)opaque++;
  if(a>8){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 }
 if(!opaque||!transparent||x1<x0||y1<y0)throw Error("Use um PNG transparente aprovado da biblioteca; não recriamos o produto.");
 return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function number(v,fallback){return typeof v==="number"&&Number.isFinite(v)?v:fallback;}
function layout(w,h,options={}){
 const size=clamp(number(options.size,100),40,110)/100;
 const base=clamp(number(options.ground,GROUND_Y/HEIGHT),.43,.89)*HEIGHT;
 const center=clamp(number(options.center,.5),.08,.92)*WIDTH;
 const scale=Math.min(820/w*size,1200/h*size,1,(base-40)/h);
 const dw=w*scale,dh=h*scale;
 return {x:clamp(center-dw/2,16,WIDTH-16-dw),y:base-dh,w:dw,h:dh};
}
// A conservative suggestion only: detect a wide horizontal luminance transition
// on the actual background. A manual click/range always overrides the suggestion.
function suggestSupport(data,w,h){
 let best=0,row=-1;
 for(let y=Math.ceil(h*.48);y<Math.floor(h*.76);y++){
  let strength=0,consistent=0,count=0;
  for(let x=Math.ceil(w*.25);x<Math.floor(w*.75);x++){
   const lum=(yy)=>{const i=(yy*w+x)*4;return .2126*data[i]+.7152*data[i+1]+.0722*data[i+2];};
   const diff=Math.abs((lum(y+1)+lum(y+2))/2-(lum(y-1)+lum(y-2))/2);
   strength+=diff;consistent+=diff>=12?1:0;count++;
  }
  const score=strength/count*consistent/count;
  if(consistent/count>=.55&&score>best){best=score;row=y;}
 }
 return row<0||best<12?{ground:GROUND_Y/HEIGHT,detected:false}:{ground:clamp((row-2)/h,.45,.76),detected:true};
}
// Estimate the visible footprint, not the widest point of the entire product.
// Only read alpha; the source image and its colors remain untouched.
function support(data,w,rect){
 const bottom=rect.y+rect.h-1, band=Math.max(1,Math.ceil(rect.h*.07));
 let left=rect.x+rect.w,right=rect.x-1;
 for(let y=bottom;y>=Math.max(rect.y,bottom-band+1);y--){
  for(let x=rect.x;x<rect.x+rect.w;x++){
   if(data[(y*w+x)*4+3]>=128){left=Math.min(left,x);right=Math.max(right,x);}
  }
 }
 if(right<left)return {center:.5,width:.48};
 return {center:((left+right+1)/2-rect.x)/rect.w,width:Math.max(.15,(right-left+1)/rect.w)};
}
function shadowGeometry(dest,foot,intensity=100){
 const base=dest.y+dest.h, cx=dest.x+dest.w*foot.center, footprint=dest.w*foot.width;
 return [
  {x:cx,y:base+Math.max(3,footprint*.028),rx:Math.max(10,footprint*.76),ry:Math.max(4,footprint*.13),alpha:.38*clamp(number(intensity,100),0,150)/100},
  {x:cx,y:base+Math.max(1,footprint*.009),rx:Math.max(4,footprint*.54),ry:Math.max(2,footprint*.045),alpha:.60*clamp(number(intensity,100),0,150)/100}
 ];
}
// Identify only the exterior silhouette, not the edges of internal openings.
// Distances are bounded to a small band, and no alpha values are changed here.
function exteriorBand(src,w,h,radius=5){
 const n=w*h,dist=new Uint8Array(n),queue=new Int32Array(n);dist.fill(255);
 let head=0,tail=0;
 function seed(i){if(dist[i]!==255||src[i*4+3]>24)return;dist[i]=0;queue[tail++]=i;}
 for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x);}
 for(let y=1;y<h-1;y++){seed(y*w);seed(y*w+w-1);}
 function neighbors(i,fn){const x=i%w;if(x>0)fn(i-1);if(x+1<w)fn(i+1);if(i>=w)fn(i-w);if(i+w<n)fn(i+w);}
 // Flood only truly background-connected transparent pixels.
 while(head<tail)neighbors(queue[head++],seed);
 // Propagate through the exterior edge band, without entering transparent holes.
 for(let i=0;i<n;i++)if(dist[i]===0)neighbors(i,j=>{
   if(dist[j]===255&&src[j*4+3]>24){dist[j]=1;queue[tail++]=j;}
 });
 while(head<tail){const i=queue[head++],d=dist[i];if(d>=radius)continue;
  neighbors(i,j=>{if(dist[j]===255&&src[j*4+3]>24){dist[j]=d+1;queue[tail++]=j;}});
 }
 return dist;
}
// Robust, low-resolution scene luminance sampling. Broad direction only:
// no guessed specular patterns, environment-map reflection, or new details.
function lightingProfile(data,w,h,dest,brightness=100){
 const sample=(x,y)=>{
  const xx=clamp(Math.round(x*w/WIDTH),0,w-1),yy=clamp(Math.round(y*h/HEIGHT),0,h-1);
  const i=(yy*w+xx)*4;
  return clamp((.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])*brightness/100,0,255);
 };
 const median=points=>{const a=points.map(p=>sample(...p)).sort((a,b)=>a-b);return a[Math.floor(a.length/2)];};
 const left=[],right=[],top=[],bottom=[];
 for(const t of [.2,.35,.5,.65,.8]){
  left.push([dest.x-dest.w*.10,dest.y+dest.h*t]);right.push([dest.x+dest.w*1.10,dest.y+dest.h*t]);
  top.push([dest.x+dest.w*t,dest.y-dest.h*.055]);bottom.push([dest.x+dest.w*t,dest.y+dest.h*.97]);
 }
 const l=median(left),r=median(right),t=median(top),b=median(bottom);
 return {horizontal:Math.round(clamp((r-l)/100,-1,1)*20)/20,vertical:Math.round(clamp((b-t)/100,-1,1)*20)/20,ambient:Math.round((l+r+t)/12)*4};
}
// Contact patches from opaque pixels within a narrow band at the true base.
// Separate feet/straps remain distinct rather than one floating oval.
function contactPatches(data,w,rect){
 const bottom=rect.y+rect.h-1,band=Math.max(2,Math.ceil(rect.h*.024)),counts=new Uint16Array(rect.w);
 for(let y=bottom;y>=Math.max(rect.y,bottom-band+1);y--)for(let x=0;x<rect.w;x++)
   if(data[(y*w+rect.x+x)*4+3]>=180)counts[x]++;
 const spans=[];let first=-1,last=-1;
 const gap=Math.max(2,Math.ceil(rect.w*.015));
 for(let x=0;x<rect.w;x++)if(counts[x]){
  if(first<0)first=x;else if(x-last>gap){spans.push([first,last]);first=x;}
  last=x;
 }
 if(first>=0)spans.push([first,last]);
 return spans.filter(([a,b])=>b-a+1>=Math.max(2,rect.w*.012)).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0])).slice(0,4).map(([a,b])=>({center:(a+b+1)/2/rect.w,width:(b-a+1)/rect.w}));
}
function naturalShadows(dest,foot,patches,profile,intensity=100){
 const strength=clamp(number(intensity,100),0,150)/100, base=dest.y+dest.h;
 const cx=dest.x+dest.w*foot.center, footprint=dest.w*foot.width;
 const shift=-(profile?.horizontal||0)*footprint*.18;
 const shapes=[{x:cx+shift,y:base+Math.max(2,footprint*.035),rx:Math.max(10,footprint*.78),ry:Math.max(5,footprint*.115),alpha:Math.min(.52,.34*strength)}];
 for(const patch of patches.length?patches:[foot]){
   const width=dest.w*patch.width;
   shapes.push({x:dest.x+dest.w*patch.center,y:base+Math.max(.5,width*.008),rx:Math.max(3,width*.57),ry:Math.max(2,width*.035),alpha:Math.min(.88,.72*strength)});
   shapes.push({x:dest.x+dest.w*patch.center+shift*.25,y:base+Math.max(1,width*.018),rx:Math.max(5,width*.73),ry:Math.max(3,width*.065),alpha:Math.min(.45,.27*strength)});
 }
 return shapes;
}
function paintContact(g,dest,foot,intensity,patches,profile){
 // Radial falloff in the ground plane BEFORE the untouched product is drawn.
 for(const s of patches?naturalShadows(dest,foot,patches,profile,intensity):shadowGeometry(dest,foot,intensity)){
  g.save();g.translate(s.x,s.y);g.scale(s.rx,s.ry);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,`rgba(0,0,0,${s.alpha})`);
  grad.addColorStop(.38,`rgba(0,0,0,${s.alpha*.70})`);
  grad.addColorStop(1,"rgba(0,0,0,0)");
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
 }
}
// Conservative photographic finishing. All edits are derived from the approved
// cutout, not an invented texture, new outline, or generated replacement.
// Neutral matte contamination may be reduced on the exterior alpha ramp
// and adjacent near-opaque rim. The opaque alpha geometry stays unchanged.
function refineProduct(src,w,h,options={}){
 const fringe=clamp(number(options.fringe,0),0,100)/100;
 const detail=clamp(number(options.detail,0),0,100)/100;
 const fill=clamp(number(options.fill,0),0,30)/30;
 const integration=clamp(number(options.integration,0),0,100)/100;
 const profile=options.profile||{horizontal:0,vertical:0,ambient:100};
 const out=new Uint8ClampedArray(src);
 if(!fringe&&!detail&&!fill&&!integration)return out;
 const band=integration&&fringe?exteriorBand(src,w,h):null;
 const radius=Math.max(2,Math.min(5,Math.round(Math.min(w,h)/180)));
 const lum=i=>.2126*src[i]+.7152*src[i+1]+.0722*src[i+2];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=(y*w+x)*4,a=src[i+3];
  if(a===0)continue;
  const l=lum(i),near=[i-4,i+4,i-w*4,i+w*4];
  let delta=0;
  if(fringe&&a>=12&&a<250&&near.some(j=>src[j+3]>=100)){
   let best=-1,score=Infinity;
   // Prefer nearby opaque interior on the same side of the contour, and
   // require a neutral bright contaminant rather than a legitimate color edge.
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    if(!dx&&!dy||x+dx<1||x+dx>=w-1||y+dy<1||y+dy>=h-1)continue;
    const j=i+(dy*w+dx)*4;
    if(src[j+3]<250)continue;
    const d0=src[i]-src[j],d1=src[i+1]-src[j+1],d2=src[i+2]-src[j+2];
    if(Math.min(d0,d1,d2)<8||Math.max(d0,d1,d2)-Math.min(d0,d1,d2)>32)continue;
    // Exclude isolated opaque wires/specular edges that lack an interior.
    if([j-4,j+4,j-w*4,j+w*4].filter(k=>src[k+3]>=250).length<3)continue;
    const candidate=(dx*dx+dy*dy)*18+Math.abs(d0-d1)+Math.abs(d1-d2)+Math.abs(d0-d2);
    if(candidate<score){score=candidate;best=j;}
   }
   if(best>=0&&a<=245){
    const residue=Math.min(src[i]-src[best],src[i+1]-src[best+1],src[i+2]-src[best+2],65);
    delta-=residue*fringe*(.45+.55*(1-a/255));
    out[i+3]=Math.round(a*(1-.24*fringe*(1-a/255)));
   }
  }
  // The old matte treatment ignored almost-opaque neutral rim residue.
  // Require a mapped exterior, a nearby alpha ramp and consistent dark
  // interior samples. Leave genuine bright/colored/isolated edges alone.
  const depth=band?.[i/4]??255;
  if(band&&a>=245&&depth>=1&&depth<=radius&&l>=45&&l<=200){
   let ramp=false,total=0,min=Infinity,max=-Infinity,count=0;
   for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
    const xx=x+dx,yy=y+dy;if(xx<1||xx>=w-1||yy<1||yy>=h-1)continue;
    const j=(yy*w+xx)*4,d=band[j/4],ja=src[j+3];
    if(d<=depth&&ja>=25&&ja<235)ramp=true;
    if(d<depth+2||ja<250)continue;
    const diffs=[src[i]-src[j],src[i+1]-src[j+1],src[i+2]-src[j+2]];
    const low=Math.min(...diffs),high=Math.max(...diffs);
    if(low<12||high-low>18||lum(j)>135)continue;
    if(![j-4,j+4,j-w*4,j+w*4].every(k=>src[k+3]>=250))continue;
    total+=low;min=Math.min(min,low);max=Math.max(max,low);count++;
   }
   if(ramp&&count>=3&&max-min<=34){
    const correction=Math.min(24,total/count*.46)*integration*fringe*(1-(depth-1)/(radius+1));
    delta-=correction;
   }
  }
  // Multiscale real-detail enhancement and a bounded, broad scene-aware
  // luminance adjustment. The RGB delta is shared: no hue or label changes.
  if(a>=250&&near.every(j=>src[j+3]>=250)){
   if(detail){
    const average=(4*l+near.reduce((sum,j)=>sum+lum(j),0))/8;
    let high=l-average;
    if(integration&&x>=2&&x<w-2&&y>=2&&y<h-2){
     const ring=[i-8,i+8,i-w*8,i+w*8,i-4-w*4,i+4-w*4,i-4+w*4,i+4+w*4];
     if(ring.every(j=>src[j+3]>=250))high=high*.78+(l-ring.reduce((sum,j)=>sum+lum(j),0)/8)*.22;
    }
    const limit=10+6*integration;
    if(Math.abs(high)>1.4)delta+=clamp(high*(.72+.55*integration)*detail,-limit,limit);
   }
   if(fill)delta+=14*fill*Math.max(0,1-l/185)*(l/(l+18));
   if(integration){
    const u=x/Math.max(1,w-1)*2-1,v=y/Math.max(1,h-1)*2-1;
    const direction=clamp(number(profile.horizontal,0),-1,1)*u+clamp(number(profile.vertical,0),-1,1)*v;
    const ambient=clamp(number(profile.ambient,100),0,255);
    // Retain blacks and highlights; moderate broad relighting, not recoloring.
    const envelope=(l/(l+19))*Math.max(0,1-l/240);
    delta+=integration*envelope*(7+6*direction+clamp((ambient-100)/28,-3,3));
    // A restrained photographic tone curve, not a uniform exposure wash:
    // anchor dark material and separate the genuine bright metal detail.
    const tone=l<45?-4*(l/45):10*Math.sin(Math.PI*clamp((l-45)/210,0,1));
    delta+=integration*tone;
   }
  }
  delta=clamp(delta,-Math.min(src[i],src[i+1],src[i+2]),255-Math.max(src[i],src[i+1],src[i+2]));
  if(delta){for(let k=0;k<3;k++)out[i+k]=src[i+k]+delta;}
 }
 return out;
}
// Finish at the actual export pixel size, not at a larger intermediate size.
// Photographic corrections are based on measured luminance. Preserve hue,
// true preexisting detail, silhouette alpha, white highlights and deep black.
function photoProfile(src,w,h){
 const hist=new Uint32Array(256);let n=0;
 for(let y=1;y<h-1;y+=2)for(let x=1;x<w-1;x+=2){
  const i=(y*w+x)*4;
  if(src[i+3]<250||src[i-1]<250||src[i+7]<250||src[i-w*4+3]<250||src[i+w*4+3]<250)continue;
  hist[Math.round(.2126*src[i]+.7152*src[i+1]+.0722*src[i+2])]++;n++;
 }
 const quantile=q=>{let sum=0;for(let i=0;i<256;i++){sum+=hist[i];if(sum>=n*q)return i;}return 255;};
 if(!n)return {median:128,high:230,lift:0};
 const median=quantile(.5),high=quantile(.90);
 // Dark material stays dark: max adaptive lift is 12 code values, and
 // products already naturally bright do not get extra auto exposure.
 return {median,high,lift:12*clamp((95-median)/82,0,1)*clamp((250-high)/65,0,1)};
}
function photoFinish(src,w,h,options={}){
 const detail=clamp(number(options.detail,0),0,100)/100;
 const fill=clamp(number(options.fill,0),0,30)/30;
 const integration=clamp(number(options.integration,0),0,100)/100;
 const fringe=clamp(number(options.fringe,0),0,100);
 const out=fringe?refineProduct(src,w,h,{fringe}):new Uint8ClampedArray(src);
 if(!detail&&!fill&&!integration)return out;
 const p=photoProfile(src,w,h),scene=options.profile||{};
 // One immutable luminance plane; small neighborhoods at final resolution.
 const lum=new Float32Array(w*h);
 for(let k=0;k<lum.length;k++){const i=k*4;lum[k]=.2126*src[i]+.7152*src[i+1]+.0722*src[i+2];}
 const core=k=>src[k*4+3]>=250;
 const horizontal=clamp(number(scene.horizontal,0),-1,1), vertical=clamp(number(scene.vertical,0),-1,1);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const k=y*w+x,i=k*4,l=lum[k];
  if(!core(k)||!core(k-1)||!core(k+1)||!core(k-w)||!core(k+w))continue;
  const u=2*x/Math.max(1,w-1)-1,v=2*y/Math.max(1,h-1)-1;
  // Smooth exposure envelope: protect very dark tones and original highlights.
  const mid=(l/(l+26))*Math.max(0,1-l/238);
  const dark=Math.max(0,1-l/178),strength=clamp((235-p.median)/130,0,1);
  let delta=mid*(17*fill*dark*strength+integration*(p.lift+4*(horizontal*u+vertical*v)));
  // Low-amplitude tone separation, only on original nonclipped material.
  delta+=integration*4.5*Math.sin(Math.PI*clamp((l-38)/205,0,1));
  if(detail){
   const cross=(lum[k-1]+lum[k+1]+lum[k-w]+lum[k+w])/4;
   const fine=l-(cross+l)/2;
   let high=fine,range=Math.max(l,lum[k-1],lum[k+1],lum[k-w],lum[k+w])-Math.min(l,lum[k-1],lum[k+1],lum[k-w],lum[k+w]);
   if(x>=3&&x<w-3&&y>=3&&y<h-3){
    const ring=[k-3,k+3,k-3*w,k+3*w,k-2-2*w,k+2-2*w,k-2+2*w,k+2+2*w];
    // Require valid intervening alpha too: never sharpen across a hole.
    if(ring.every(core)&&[k-2,k+2,k-2*w,k+2*w,k-1-w,k+1-w,k-1+w,k+1+w].every(core)){
     const midBand=l-ring.reduce((a,j)=>a+lum[j],0)/8;
     // Two consistent scales distinguish a real contrast contour from noise.
     high=Math.sign(fine)===Math.sign(midBand)?.62*fine+.38*midBand:.48*fine;
     range=Math.max(range,...ring.map(j=>Math.abs(l-lum[j])));
    }
   }
   const signal=Math.sign(high)*Math.max(0,Math.abs(high)-1.7);
   const limit=Math.min(15,Math.max(0,range*.27));
   delta+=clamp(signal*detail*1.48,-limit,limit);
  }
  // Limit exposure + detail together, and use one shared integer offset.
  // This retains channel differences even on colored dials, labels and trims.
  const min=Math.min(src[i],src[i+1],src[i+2]),max=Math.max(src[i],src[i+1],src[i+2]);
  delta=Math.round(clamp(delta,Math.max(-15,-min),Math.min(23,255-max)));
  for(let c=0;c<3;c++)out[i+c]=src[i+c]+delta;
 }
 return out;
}
function exportPixelLayout(dest){
 const w=Math.max(1,Math.floor(dest.w)),h=Math.max(1,Math.floor(dest.h));
 return {x:Math.round(dest.x+(dest.w-w)/2),y:Math.round(dest.y+dest.h-h),w,h};
}
// Advisory source triage, not a quality score or model inference. Transparent
// references use actual visible bounds; opaque photos cannot reveal useful
// product dimensions until segmented. Inspect interior transitions only.
function sourceQuality(data,w,h,rect=null){
 if(!rect){
  try{rect=bounds(data,w,h);}catch{}
 }
 const report={width:w,height:h,productWidth:rect?.w??null,productHeight:rect?.h??null,coverage:null,detail:"uncertain",samples:0,detailRatio:null,advice:[],recommendedDetail:85};
 if(!rect){
  if(Math.max(w,h)<800)report.advice.push("Foto pequena; prefira a versão original em alta resolução.");
  report.advice.push("A área útil e a nitidez do produto serão avaliadas após o recorte.");
  return report;
 }
 // Default hero target, independent of original size (no digital enlargement).
 const desired=Math.min(738/rect.w,1080/rect.h);
 report.coverage=Math.min(1,1/desired);
 if(report.coverage<.75){
  report.advice.push("Poucos pixels úteis para o destaque em Full HD. Use uma foto original maior; não amplie artificialmente.");
  report.recommendedDetail=55;
 }
 const step=Math.max(1,Math.round(1/Math.min(1,desired)));
 const stride=Math.max(1,Math.floor(Math.sqrt(rect.w*rect.h/95000)));
 const l=i=>.2126*data[i*4]+.7152*data[i*4+1]+.0722*data[i*4+2];
 const ratios=[];
 for(let y=rect.y+3*step;y<rect.y+rect.h-3*step;y+=stride){
  for(let x=rect.x+3*step;x<rect.x+rect.w-3*step;x+=stride){
   const i=y*w+x;
   if(data[i*4+3]<250)continue;
   let best=0,ratio=0;
   for(const inc of [step,step*w]){
    let ok=true;
    for(let q=-3;q<=3;q++)if(data[(i+q*inc)*4+3]<250){ok=false;break;}
    if(!ok)continue;
    const a=l(i-3*inc),b=l(i+3*inc);
    const wide=Math.abs(b-a);
    if(wide<22||wide<=best)continue;
    const near=Math.abs(l(i+inc)-l(i-inc));
    // Do not count impulses, grain, reversals or quantization at flat patches
    // as strong edges: endpoints, near gradient and center must agree.
    const sign=Math.sign(b-a),center=l(i);
    if(sign*(l(i+inc)-l(i-inc))<0||center<Math.min(a,b)-6||center>Math.max(a,b)+6)continue;
    best=wide;ratio=Math.min(1,near/wide);
   }
   if(best)ratios.push(ratio);
  }
 }
 report.samples=ratios.length;
 // Smooth, plain and translucent subjects should never be called blurry
 // merely because there are too few interior edges to evaluate.
 if(ratios.length>=Math.max(100,Math.floor(rect.w*rect.h/(stride*stride)*.004))){
  ratios.sort((a,b)=>a-b);
  report.detailRatio=ratios[Math.floor((ratios.length-1)*.75)];
  if(report.detailRatio<.43){
   report.detail="soft";
   report.advice.push("Transições internas suaves: possível falta de foco ou compressão na origem. Prefira uma foto mais nítida.");
   report.recommendedDetail=Math.min(report.recommendedDetail,55);
  }else report.detail="no-strong-alert";
 }
 if(report.detail==="uncertain")report.advice.push("Poucas transições confiáveis; a nitidez precisa de revisão visual.");
 if(!report.advice.length)report.advice.push("Sem alerta forte nos critérios examinados. Confira detalhes reais antes de exportar.");
 return report;
}
function qualityMessage(report){
 const dimensions=report.productWidth===null?report.width+"×"+report.height+" px (foto inteira)":report.productWidth+"×"+report.productHeight+" px úteis";
 return dimensions+" — "+report.advice.join(" ");
}
async function inspectSource(source){
 if(typeof source!=="string"||!/^data:image\/(png|jpeg|webp);base64,/i.test(source))throw Error("Envie JPG, PNG ou WebP.");
 let bmp,c;
 try{
  const f=await (await fetch(source)).blob();
  if(!f.size||f.size>MAX)throw Error("Imagem acima do limite local.");
  bmp=await createImageBitmap(f);
  if(!bmp.width||!bmp.height||bmp.width*bmp.height>12000000)throw Error("Foto acima de 12 megapixels.");
  c=document.createElement("canvas");c.width=bmp.width;c.height=bmp.height;
  const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(bmp,0,0);
  return sourceQuality(g.getImageData(0,0,c.width,c.height).data,c.width,c.height);
 }finally{bmp?.close();if(c)c.width=c.height=1;}
}
async function prepare(source,bg){
 let p,b;
 try{
  if(!(bg instanceof Blob)||bg.type!=="image/png"||!bg.size||bg.size>MAX)throw Error("Escolha um cenário PNG vertical de até 12 MB.");
  if(typeof source!=="string"||!source.startsWith("data:image/png;"))throw Error("Use o PNG transparente aprovado.");
  const f=await(await fetch(source)).blob();
  if(f.type!=="image/png"||f.size>MAX)throw Error("Use o PNG transparente aprovado.");
  p=await createImageBitmap(f);b=await createImageBitmap(bg);
  if(p.width*p.height>12000000||b.width*b.height>12000000||b.width*16!==b.height*9)throw Error("O cenário precisa ter proporção 9:16 e até 12 megapixels.");
  const c=document.createElement("canvas");c.width=p.width;c.height=p.height;
  const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(p,0,0);
  const mask=ctx.getImageData(0,0,p.width,p.height).data;
  const rect=bounds(mask,p.width,p.height),foot=support(mask,p.width,rect),patches=contactPatches(mask,p.width,rect),quality=sourceQuality(mask,p.width,p.height,rect);c.width=c.height=1;
  const probe=document.createElement("canvas");probe.width=96;probe.height=170;
  const pg=probe.getContext("2d",{willReadFrequently:true});pg.drawImage(b,0,0,96,170);
  const probeData=pg.getImageData(0,0,96,170).data;
  const hint=suggestSupport(probeData,96,170);probe.width=probe.height=1;
  let disposed=false,work=null,original=null,workingCtx=null,lastKey="";
  function finished(options,profile,dest){
   const settings={fringe:clamp(number(options.fringe,0),0,100),detail:clamp(number(options.detail,0),0,100),fill:clamp(number(options.fill,0),0,30),integration:clamp(number(options.integration,0),0,100),profile,photo:options.photo===true};
   if(!settings.photo&&!settings.fringe&&!settings.detail&&!settings.fill&&!settings.integration)return null;
   const scale=settings.photo?1:Math.min(1,902/rect.w,1320/rect.h);
   const width=settings.photo?dest.w:Math.max(1,Math.round(rect.w*scale)),height=settings.photo?dest.h:Math.max(1,Math.round(rect.h*scale));
   if(!work||work.width!==width||work.height!==height){
    // Bound finishing to the largest pixels the composition can actually use;
    // never upscale the reference. Keep one reusable work canvas and original.
    if(!work)work=document.createElement("canvas");
    work.width=width;work.height=height;lastKey="";
    workingCtx=work.getContext("2d",{willReadFrequently:true});
    workingCtx.imageSmoothingEnabled=true;workingCtx.imageSmoothingQuality="high";
    workingCtx.drawImage(p,rect.x,rect.y,rect.w,rect.h,0,0,work.width,work.height);
    original=workingCtx.getImageData(0,0,work.width,work.height);
   }
   const key=JSON.stringify(settings);
   if(key!==lastKey){
    const edited=(settings.photo?photoFinish:refineProduct)(original.data,work.width,work.height,settings);
    const frame=workingCtx.createImageData(work.width,work.height);
    frame.data.set(edited);workingCtx.putImageData(frame,0,0);lastKey=key;
   }
   return work;
  }
  return {
   hint, quality, nativeWidth:b.width, nativeHeight:b.height, productWidth:rect.w, productHeight:rect.h,
   paint(out,options={},backgroundOnly=false){
    if(disposed)throw Error("Composição encerrada.");
    if(out.width!==WIDTH||out.height!==HEIGHT){out.width=WIDTH;out.height=HEIGHT;}
    const g=out.getContext("2d"),rawDest=layout(rect.w,rect.h,options),dest=options.photo?exportPixelLayout(rawDest):rawDest;
    const profile=lightingProfile(probeData,96,170,dest,clamp(number(options.light,100),70,150));
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
    g.clearRect(0,0,WIDTH,HEIGHT);
    // Adjust the environment, never tint/recolor the reference product.
    g.save();g.filter="brightness("+clamp(number(options.light,100),70,150)+"%)";
    g.drawImage(b,0,0,WIDTH,HEIGHT);g.restore();
    if(backgroundOnly)return;
    const halo=clamp(number(options.separation,0),0,100)/100;
    if(halo>0){
     g.save();g.translate(dest.x+dest.w/2,dest.y+dest.h*.45);
     g.scale(Math.max(160,dest.w*1.12),Math.max(220,dest.h*.86));
     const gradient=g.createRadialGradient(0,0,0,0,0,1);
     gradient.addColorStop(0,"rgba(215,225,245,"+(halo*.12)+")");
     gradient.addColorStop(1,"rgba(215,225,245,0)");
     g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore();
    }
    paintContact(g,dest,foot,options.shadow,options.natural?patches:null,profile);
    const refined=finished(options,profile,dest);
    if(refined)g.drawImage(refined,dest.x,dest.y,dest.w,dest.h);
    else g.drawImage(p,rect.x,rect.y,rect.w,rect.h,dest.x,dest.y,dest.w,dest.h);
   },
   dispose(){if(!disposed){disposed=true;p.close();b.close();if(work){work.width=work.height=1;}work=original=workingCtx=null;}}
  };
 }catch(e){p?.close();b?.close();throw e;}
}
function pngOf(canvas){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("Falha ao exportar PNG.")),"image/png"));}
async function compose(source,bg,options){
 const job=await prepare(source,bg);
 try{const canvas=document.createElement("canvas");job.paint(canvas,options??{ground:job.hint.ground});return await pngOf(canvas);}
 finally{job.dispose();}
}
// Reuses decoded bitmaps and a single canvas; no request, encoding or library
// upload on a slider change. Only the explicit final export produces a PNG.
async function edit(source,bg,stage,opts){
 const job=await prepare(source,bg);
 if(!opts.valid()){job.dispose();throw Error("Referência ou sessão alterada.");}
 const create=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
 const wrap=create("div");wrap.style.cssText="width:100%;display:grid;gap:12px;justify-items:center;padding:6px;box-sizing:border-box";
 const canvas=create("canvas");canvas.setAttribute("aria-label","Prévia da composição 9:16");canvas.style.cssText="width:auto;height:min(40vh,440px);max-width:100%;aspect-ratio:9/16;border-radius:16px;border:1px solid rgba(255,255,255,.15);display:block";
 const panel=create("div");panel.style.cssText="width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;text-align:left;padding:10px;box-sizing:border-box;border:1px solid rgba(117,148,220,.25);border-radius:12px;background:rgba(16,25,45,.88)";
 const heading=create("strong","Ajustar composição 9:16");
 const status=create("small",job.hint.detected?"Apoio sugerido pelo cenário. Confira ou marque o ponto correto.":"Apoio inicial estimado. Marque o ponto correto no cenário.");
 status.setAttribute("role","status");heading.style.gridColumn=status.style.gridColumn="1/-1";
 const defaults={ground:Math.round(job.hint.ground*1000)/10,center:50,size:90,shadow:105,light:110,separation:10,fringe:0,detail:job.quality.recommendedDetail,fill:24,integration:85};
 const values={...defaults},inputs={};
 let picking=false,comparing=false,closed=false,frame=0,busy=false,lastExport=null;
 const button=(text,fn)=>{const b=create("button",text);b.type="button";b.className="btn-rand";b.style.cssText="white-space:normal;text-align:center;min-height:38px";b.addEventListener("click",fn);return b;};
 function draw(){
  frame=0;if(closed)return;if(!opts.valid()){dispose();if(stage.contains(wrap))stage.textContent="Referência ou sessão alterada. Abra uma nova composição.";return;}
  job.paint(canvas,{...values,natural:true,photo:true,...(comparing?{fringe:0,detail:0,fill:0,integration:0}:{}),ground:values.ground/100,center:values.center/100},picking);
  if(picking){const g=canvas.getContext("2d"),y=values.ground*HEIGHT/100,x=values.center*WIDTH/100;g.save();g.strokeStyle="#63fff0";g.lineWidth=3;g.setLineDash([12,9]);g.beginPath();g.moveTo(0,y);g.lineTo(WIDTH,y);g.stroke();g.setLineDash([]);g.beginPath();g.arc(x,y,14,0,Math.PI*2);g.stroke();g.restore();}
 }
 function queue(){if(!frame&&!closed)frame=root.requestAnimationFrame(draw);}
 function sync(key,val){values[key]=val;inputs[key].input.value=val;inputs[key].out.textContent=val.toFixed(key==="ground"?1:0)+"%";}
 function slider(key,title,min,max,step){
  const label=create("label");label.style.cssText="display:grid;grid-template-columns:1fr auto;gap:3px;color:inherit;font-size:12px";
  const name=create("span",title),out=create("span"),input=create("input");input.type="range";input.min=min;input.max=max;input.step=step;input.setAttribute("aria-label",title);input.style.cssText="grid-column:1/-1;width:100%;accent-color:#50d9d0;min-width:0;height:22px;padding:0";
  inputs[key]={input,out};sync(key,values[key]);input.addEventListener("input",()=>{sync(key,Number(input.value));queue();});label.append(name,out,input);return label;
 }
 const pick=button("Marcar apoio no cenário",()=>{if(closed||!opts.valid())return;picking=!picking;pick.textContent=picking?"Voltar à composição":"Marcar apoio no cenário";canvas.style.cursor=picking?"crosshair":"default";status.textContent=picking?"Clique na superfície exata onde o produto deve tocar.":"Revise a composição antes de baixar.";draw();});
 canvas.addEventListener("click",e=>{if(!picking||closed||!opts.valid())return;const r=canvas.getBoundingClientRect();sync("ground",Math.round(clamp((e.clientY-r.top)/r.height,.43,.89)*1000)/10);sync("center",Math.round(clamp((e.clientX-r.left)/r.width,.08,.92)*100));picking=false;pick.textContent="Marcar apoio no cenário";canvas.style.cursor="default";status.textContent="Ponto de apoio ajustado. Nenhuma nova geração.";draw();});
 const reset=button("Restaurar sugestão",()=>{for(const k of Object.keys(defaults))sync(k,defaults[k]);picking=false;comparing=false;compare.textContent="Comparar com produto sem acabamento";compare.setAttribute("aria-pressed","false");pick.textContent="Marcar apoio no cenário";canvas.style.cursor="default";status.textContent="Sugestão restaurada.";draw();});
 const compare=button("Comparar com produto sem acabamento",()=>{
  if(closed||!opts.valid())return;
  comparing=!comparing;compare.textContent=comparing?"Voltar ao acabamento":"Comparar com produto sem acabamento";
  compare.setAttribute("aria-pressed",String(comparing));
  status.textContent=comparing?"Comparação: recorte original, sem acabamento. A exportação usa os ajustes atuais.":"Acabamento fotográfico aplicado.";
  draw();
 });
 compare.setAttribute("aria-pressed","false");compare.style.gridColumn="1/-1";
 const saveBg=button("Baixar cenário (reutilizar)",()=>{if(opts.valid()&&!closed)opts.download(bg,"nexora-cenario.png");});
 const final=button("Baixar PNG 9:16",async()=>{
  if(closed||busy||!opts.valid())return;
  busy=true;final.disabled=true;try{
   picking=false;comparing=false;compare.textContent="Comparar com produto sem acabamento";compare.setAttribute("aria-pressed","false");pick.textContent="Marcar apoio no cenário";canvas.style.cursor="default";
   if(frame){root.cancelAnimationFrame(frame);frame=0;}draw();
   if(closed)throw Error("Composição encerrada.");
   const key=JSON.stringify(values),png=await pngOf(canvas);
   if(closed||!opts.valid())throw Error("Referência ou sessão alterada.");
   opts.download(png,opts.filename);
   if(key!==lastExport){lastExport=key;opts.onExport?.(png,canvas);}
   status.textContent="PNG final exportado em 1080×1920.";
  }catch(e){status.textContent=e.message;}finally{busy=false;final.disabled=false;}
 });
 final.className="dl-btn main";final.style.width="100%";final.style.gridColumn="1/-1";pick.style.gridColumn="1/-1";
 // Primary downloads stay above the preview, not below ten sliders.
 const actionBar=create("div");actionBar.style.cssText="width:100%;display:grid;grid-template-columns:1fr;gap:6px";
 final.textContent="Baixar PNG 9:16";saveBg.textContent="Baixar cenário (reutilizar)";
 actionBar.append(final,saveBg);
 const qualityNote=create("small",qualityMessage(job.quality));qualityNote.setAttribute("role","status");qualityNote.style.cssText="display:block;text-align:left;color:"+(job.quality.coverage<.75||job.quality.detail==="soft"?"#fde68a":"#afbdd0")+";width:100%;overflow-wrap:anywhere";
 const advanced=create("details"),summary=create("summary","Ajustes avançados"),advancedGrid=create("div");
 advanced.style.cssText="grid-column:1/-1;border-top:1px solid rgba(117,148,220,.25);padding-top:8px";
 summary.style.cssText="cursor:pointer;font-weight:600;padding:6px 0";
 advancedGrid.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:8px 0";
 advancedGrid.append(slider("ground","Altura do apoio",43,89,.1),slider("center","Posição horizontal",8,92,1),slider("shadow","Sombra de contato",0,150,5),slider("light","Luz do cenário",70,150,5),slider("separation","Luz de separação",0,100,5),slider("fringe","Limpeza de halo nas bordas",0,100,5),slider("detail","Nitidez de detalhes",0,100,5),slider("fill","Luz suave no produto",0,30,1),slider("integration","Integração fotográfica",0,100,5));
 advanced.append(summary,advancedGrid);
 const size=slider("size","Tamanho (limitado ao original)",40,110,1);size.style.gridColumn="1/-1";
 reset.style.gridColumn="1/-1";
 panel.append(heading,status,pick,size,compare,reset,advanced);
 const details=create("small","PNG 1080×1920 • cenário "+job.nativeWidth+"×"+job.nativeHeight+" • produto "+job.productWidth+"×"+job.productHeight+" pixels úteis. Acabamento fotográfico inteligente nos pixels finais, sem inventar detalhes. Para máxima nitidez, use foto original nítida.");
 details.style.cssText="color:#afbdd0;text-align:center";
 wrap.append(actionBar,qualityNote,canvas,panel,details);stage.replaceChildren(wrap);
 const observer=new MutationObserver(()=>{if(!stage.contains(wrap))dispose();});observer.observe(stage,{childList:true});
 // Validate even if a product/login switch leaves the stage DOM in place.
 const interval=root.setInterval(()=>{if(!opts.valid()){dispose();if(stage.contains(wrap))stage.textContent="Referência ou sessão alterada. Abra uma nova composição.";}},750);
 function dispose(){if(closed)return;closed=true;if(frame)root.cancelAnimationFrame(frame);root.clearInterval(interval);observer.disconnect();job.dispose();}
 draw();
 return {dispose};
}
const api={request,scenePrompt,bounds,layout,support,suggestSupport,shadowGeometry,contactPatches,naturalShadows,lightingProfile,exteriorBand,refineProduct,photoProfile,photoFinish,exportPixelLayout,sourceQuality,qualityMessage,inspectSource,prepare,compose,edit};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NX_LOCAL_FLUX=api;
})(typeof window!=="undefined"?window:globalThis);
