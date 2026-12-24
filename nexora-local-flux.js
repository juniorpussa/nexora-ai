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
function layout(w,h){
 const scale=Math.min(820/w,1200/h,1); // never enlarge the product itself
 const dw=w*scale,dh=h*scale;
 return {x:(WIDTH-dw)/2,y:GROUND_Y-dh,w:dw,h:dh};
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
function shadowGeometry(dest,foot){
 const base=dest.y+dest.h, cx=dest.x+dest.w*foot.center, footprint=dest.w*foot.width;
 return [
  {x:cx,y:base+Math.max(3,footprint*.028),rx:Math.max(10,footprint*.76),ry:Math.max(4,footprint*.13),alpha:.38},
  {x:cx,y:base+Math.max(1,footprint*.009),rx:Math.max(4,footprint*.54),ry:Math.max(2,footprint*.045),alpha:.60}
 ];
}
function paintContact(g,dest,foot){
 // Radial falloff in the ground plane BEFORE the untouched product is drawn.
 for(const s of shadowGeometry(dest,foot)){
  g.save();g.translate(s.x,s.y);g.scale(s.rx,s.ry);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,`rgba(0,0,0,${s.alpha})`);
  grad.addColorStop(.38,`rgba(0,0,0,${s.alpha*.70})`);
  grad.addColorStop(1,"rgba(0,0,0,0)");
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
 }
}
async function compose(source,bg){
 let p,b;try{
  const f=await(await fetch(source)).blob();
  if(f.type!=="image/png"||f.size>MAX)throw Error("Use o PNG transparente aprovado.");
  p=await createImageBitmap(f); b=await createImageBitmap(bg);
  if(p.width*p.height>12000000||b.width!==576||b.height!==1024)throw Error("Dimensões inválidas.");
  const c=document.createElement("canvas");c.width=p.width;c.height=p.height;const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(p,0,0);
  const mask=ctx.getImageData(0,0,p.width,p.height).data;
  const rect=bounds(mask,p.width,p.height),foot=support(mask,p.width,rect);c.width=c.height=1;
  const dest=layout(rect.w,rect.h),out=document.createElement("canvas");out.width=WIDTH;out.height=HEIGHT;
  const g=out.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(b,0,0,WIDTH,HEIGHT);
  paintContact(g,dest,foot);
  g.drawImage(p,rect.x,rect.y,rect.w,rect.h,dest.x,dest.y,dest.w,dest.h);
  return await new Promise((resolve,reject)=>out.toBlob(blob=>blob?resolve(blob):reject(Error("Falha ao exportar PNG.")),"image/png"));
 }finally{p?.close();b?.close();}
}
const api={request,scenePrompt,bounds,layout,support,shadowGeometry,compose};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NX_LOCAL_FLUX=api;
})(typeof window!=="undefined"?window:globalThis);
