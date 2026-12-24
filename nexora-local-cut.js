/* Studio ↔ existing BiRefNet notebook motor. No CORS, provider API or key exposure. */
(function(root) {
  "use strict";
  const LOCAL="http://127.0.0.1:8765", MAX=5*1024*1024;
  function verifyPixels(original,cut) {
    if (!original || !cut || original.length!==cut.length || original.length%4) throw Error("Dimensões do recorte não correspondem à foto.");
    let kept=0, changed=0, transparent=0, opaque=0;
    for(let i=0;i<cut.length;i+=4) {
      if(cut[i+3] < 250) transparent++;
      if(cut[i+3] >= 250) {opaque++; if(original[i+3]>=250) {kept++; if(Math.max(Math.abs(original[i]-cut[i]),Math.abs(original[i+1]-cut[i+1]),Math.abs(original[i+2]-cut[i+2]))>2) changed++;}}
      if(cut[i+3] > original[i+3]+3) throw Error("O recorte recriou opacidade fora da referência.");
    }
    if (!transparent || !opaque || !kept || kept !== opaque || changed/kept>0.005)
      throw Error("Recorte sem transparência útil ou com mudança nas cores opacas. Original preservado.");
    return {opaqueChecked:kept, changed, transparent};
  }
  async function verify(source,result){
    if(result.type!=="image/png"||!result.size||result.size>12*1024*1024) throw Error("PNG local inválido ou maior que 12 MB.");
    let a,b;
    try {
      a=await createImageBitmap(source);b=await createImageBitmap(result);
      if(a.width!==b.width||a.height!==b.height||a.width*a.height>12000000) throw Error("Dimensões incompatíveis.");
      const c=document.createElement("canvas");c.width=a.width;c.height=a.height;
      const g=c.getContext("2d",{willReadFrequently:true});
      g.drawImage(a,0,0);const x=g.getImageData(0,0,c.width,c.height).data;
      g.clearRect(0,0,c.width,c.height);g.drawImage(b,0,0);const y=g.getImageData(0,0,c.width,c.height).data;
      const verdict=verifyPixels(x,y);c.width=c.height=1;return verdict;
    } finally {a?.close();b?.close();}
  }
  function request(source,signal) {
    if(!/^data:image\/(png|jpeg|webp);base64,/i.test(source)) return Promise.reject(Error("Envie uma foto JPG, PNG ou WebP."));
    if(signal?.aborted) return Promise.reject(Error("ABORTED_RUN"));
    const nonce=Array.from(root.crypto.getRandomValues(new Uint8Array(16)), x=>x.toString(16).padStart(2,"0")).join("");
    // Open synchronously during the user's click; only transfer to the exact loopback origin.
    const popup=root.open(LOCAL+"/#nx-cut="+nonce,"_blank","popup,width=960,height=760");
    if(!popup) return Promise.reject(Error("O navegador bloqueou a janela do motor local."));
    return new Promise((resolve,reject)=>{
      let settled=false, sourceBlob=null, sent=false, interval, timer;
      function finish(err,value) {
        if(settled)return;settled=true;root.removeEventListener("message",receive);
        signal?.removeEventListener("abort",abort);root.clearInterval(interval);root.clearTimeout(timer);
        if(err){try{popup.close()}catch{}reject(err)}else resolve(value);
      }
      function abort(){finish(Error("ABORTED_RUN"))}
      async function receive(event){
        if(event.origin!==LOCAL||event.source!==popup||event.data?.nonce!==nonce||settled)return;
        const msg=event.data;
        if(msg.type==="nx-cut-ready"&&!sent){
          sent=true;root.clearTimeout(timer);timer=root.setTimeout(()=>finish(Error("Processamento local excedeu o tempo de espera.")),180000);
          try {sourceBlob=await (await fetch(source)).blob(); if(settled)return;
            if(!sourceBlob.size||sourceBlob.size>MAX)throw Error("Foto acima do limite local de 5 MB.");
            popup.postMessage({type:"nx-cut-input",nonce,blob:sourceBlob},LOCAL);
          }catch(e){finish(e)}
        }else if(msg.type==="nx-cut-result"&&sent&&sourceBlob&&msg.blob instanceof Blob){
          try {const meta=await verify(sourceBlob,msg.blob);finish(null,{blob:msg.blob,meta});}catch(e){finish(e)}
        }
      }
      root.addEventListener("message",receive);signal?.addEventListener("abort",abort,{once:true});
      interval=root.setInterval(()=>{try{if(popup.closed)finish(Error("Motor local fechado antes de enviar o PNG."))}catch{}},500);
      timer=root.setTimeout(()=>finish(Error("Motor local não respondeu. Abra a configuração do recorte local; nenhuma API paga foi utilizada.")),10000);
    });
  }
  const api={verifyPixels,verify,request};
  if(typeof module==="object"&&module.exports)module.exports=api;else root.NX_LOCAL_CUT=api;
})(typeof window!=="undefined"?window:globalThis);
