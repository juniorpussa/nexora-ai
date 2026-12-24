/* Local FLUX background generation, then reference-preserving composition in the Studio. */
(function(root){
"use strict";
const LOCAL="http://127.0.0.1:8766", MAX=12*1024*1024;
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
 return {x:(1080-dw)/2,y:820-dh/2,w:dw,h:dh};
}
async function compose(source,bg){
 let p,b;try{
  const f=await(await fetch(source)).blob();
  if(f.type!=="image/png"||f.size>MAX)throw Error("Use o PNG transparente aprovado.");
  p=await createImageBitmap(f); b=await createImageBitmap(bg);
  if(p.width*p.height>12000000||b.width!==576||b.height!==1024)throw Error("Dimensões inválidas.");
  const c=document.createElement("canvas");c.width=p.width;c.height=p.height;const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(p,0,0);
  const rect=bounds(ctx.getImageData(0,0,p.width,p.height).data,p.width,p.height);c.width=c.height=1;
  const dest=layout(rect.w,rect.h),out=document.createElement("canvas");out.width=1080;out.height=1920;
  const g=out.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(b,0,0,1080,1920);
  g.drawImage(p,rect.x,rect.y,rect.w,rect.h,dest.x,dest.y,dest.w,dest.h);
  return await new Promise((resolve,reject)=>out.toBlob(blob=>blob?resolve(blob):reject(Error("Falha ao exportar PNG.")),"image/png"));
 }finally{p?.close();b?.close();}
}
const api={request,bounds,layout,compose};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NX_LOCAL_FLUX=api;
})(typeof window!=="undefined"?window:globalThis);
