/* Caption contract: local audio, verified word timestamps, no paid API or replacement voice. */
(function (root) {
  "use strict";
  const audioLimit = 20 * 1024 * 1024;
  async function audioHash(bytes) {
    return Array.from(new Uint8Array(await root.crypto.subtle.digest("SHA-256", bytes)), x => x.toString(16).padStart(2,"0")).join("");
  }
  function validate(doc, hash, duration) {
    if (!doc || doc.version !== 1 || doc.audioSha256 !== hash ||
        !Number.isFinite(duration) || duration <= 0 || duration > 60 ||
        !Number.isFinite(doc.duration) || doc.duration <= 0 || doc.duration > 60 ||
        Math.abs(doc.duration - duration) > 0.15 ||
        !Array.isArray(doc.chunks) || !doc.chunks.length || doc.chunks.length > 1000)
      throw Error("Legendas inválidas ou não correspondem à narração selecionada.");
    let previous = 0;
    return doc.chunks.map(c => {
      const t = c?.timestamp;
      if (typeof c?.text !== "string" || !c.text.trim() || c.text.length > 100 ||
          !Array.isArray(t) || t.length !== 2 || !t.every(Number.isFinite) ||
          t[0] < previous || t[1] <= t[0] || t[1] > duration + 0.05)
        throw Error("Legenda local com tempos inválidos.");
      previous = t[0];
      return {text: c.text.trim(), timestamp: t.slice()};
    });
  }
  async function load(voiceFile, captionFile, audioCtx, requireCaptions) {
    if (!voiceFile || !voiceFile.size || voiceFile.size > audioLimit)
      throw Error("Selecione a narração original aprovada (até 20 MB).");
    if (!audioCtx || audioCtx.state !== "running") throw Error("Áudio indisponível neste navegador.");
    const bytes = await voiceFile.arrayBuffer();
    const decoded = await audioCtx.decodeAudioData(bytes.slice(0));
    if (!Number.isFinite(decoded.duration) || decoded.duration <= 0 || decoded.duration > 60)
      throw Error("Narração inválida (máximo 60 s).");
    let chunks = null;
    if (requireCaptions) {
      if (!captionFile || (captionFile instanceof Blob && (!captionFile.size || captionFile.size > 1024 * 1024)))
        throw Error("Sincronize as legendas no navegador ou no motor local.");
      const hash = await audioHash(bytes);
      chunks = validate(captionFile instanceof Blob ? JSON.parse(await captionFile.text()) : captionFile, hash, decoded.duration);
    }
    return {bytes, chunks, duration: decoded.duration};
  }
  function requestLocal(voice,language="pt") {
    const LOCAL="http://127.0.0.1:8765";
    if (!(voice instanceof Blob) || !voice.size || voice.size > audioLimit || !["pt","en","es"].includes(language))
      return Promise.reject(Error("Narração inválida."));
    const nonce=Array.from(root.crypto.getRandomValues(new Uint8Array(16)), x=>x.toString(16).padStart(2,"0")).join("");
    const popup=root.open(LOCAL+"/#nx-caption="+nonce,"_blank","popup,width=840,height=720");
    if(!popup)return Promise.reject(Error("O navegador bloqueou a janela do motor local."));
    return new Promise((resolve,reject)=>{
      let sent=false,timer,interval,settled=false,validating=false;
      function finish(err,doc){if(settled)return;settled=true;root.removeEventListener("message",receive);root.clearTimeout(timer);root.clearInterval(interval);if(err){try{popup.close()}catch{}reject(err)}else resolve(doc)}
      function receive(event){
        if(event.origin!==LOCAL||event.source!==popup||event.data?.nonce!==nonce||settled)return;
        const msg=event.data;
        if(msg.type==="nx-caption-ready"&&!sent){sent=true;root.clearTimeout(timer);
          timer=root.setTimeout(()=>finish(Error("Tempo de sincronização excedido.")),180000);
          popup.postMessage({type:"nx-caption-input",nonce,blob:voice,language},LOCAL);
        }else if(msg.type==="nx-caption-result"&&sent&&!validating){
          validating=true;
          // Verify the exact original audio before any UI can report success.
          // load() additionally checks the decoded duration before final rendering.
          (async()=>{
            try{
              const hash=await audioHash(await voice.arrayBuffer());
              validate(msg.doc,hash,msg.doc?.duration);
              finish(null,msg.doc);
            }catch(e){finish(e);}
          })();
        }
      }
      root.addEventListener("message",receive);
      interval=root.setInterval(()=>{try{if(popup.closed)finish(Error("Janela local fechada."))}catch{}},500);
      timer=root.setTimeout(()=>finish(Error("Motor local indisponível. Nenhuma API paga acionada.")),10000);
    });
  }
  // The ASR worker is same-origin; the model/runtime are pinned public assets.
  // Only model downloads leave the device. The decoded speech stays in this worker.
  let worker=null, pending=null, seq=0, ready=false;
  const workerUrl="./nexora-caption-worker.js?v=2";
  function resetWorker(error) {
    const job=pending;pending=null;ready=false;
    if(worker){worker.terminate();worker=null;}
    if(job){root.clearTimeout(job.timer);job.cleanup();job.reject(error);}
  }
  function callWorker(type, args={}, options={}) {
    if(pending)return Promise.reject(Error("Já existe uma sincronização em andamento."));
    if(options.signal?.aborted)return Promise.reject(Error("Sincronização cancelada."));
    if(typeof root.Worker!=="function")return Promise.reject(Error("Reconhecimento no navegador indisponível neste dispositivo. Use um JSON verificado ou o motor instalado."));
    try {
      if(!worker) {
        worker=new root.Worker(workerUrl,{type:"module"});
        worker.onerror=()=>resetWorker(Error("Modelo de legenda indisponível neste navegador. Nenhuma API paga acionada."));
        worker.onmessageerror=()=>resetWorker(Error("Resposta do motor de legenda inválida."));
        worker.onmessage=({data:m})=>{
          const job=pending;
          if(!job||m?.id!==job.id)return;
          if(m.type==="progress"){try{job.progress?.(String(m.message||"Preparando a legenda…"));}catch{}return;}
          if(m.type==="error"){resetWorker(Error(String(m.message||"Reconhecimento não concluído.")));return;}
          if(m.type!=="result")return;
          pending=null;root.clearTimeout(job.timer);job.cleanup();
          if(job.type==="prepare")ready=true;
          job.resolve(m.result);
        };
      }
    }catch(e){return Promise.reject(Error("Não foi possível iniciar o reconhecimento no navegador."));}
    return new Promise((resolve,reject)=>{
      const id=++seq;
      const abort=()=>resetWorker(Error("Sincronização cancelada."));
      const cleanup=()=>options.signal?.removeEventListener("abort",abort);
      const timer=root.setTimeout(()=>resetWorker(Error("Tempo de reconhecimento excedido. Arquivos preservados; nenhuma nova cobrança.")),300000);
      pending={id,type,resolve,reject,timer,cleanup,progress:options.onProgress};
      options.signal?.addEventListener("abort",abort,{once:true});
      if(options.signal?.aborted){abort();return;}
      try {worker.postMessage({id,type,...args},args.audio?[args.audio.buffer]:[]);}
      catch(e){resetWorker(Error("Não foi possível enviar o áudio ao motor do navegador."));}
    });
  }
  function mode(){return root.document?.getElementById("nxCaptionEngine")?.value==="installed"?"installed":"browser";}
  async function prepare(options={}) {
    if((options.mode||mode())==="installed")return;
    if(!ready)await callWorker("prepare",{},options);
  }
  function browserDocument(chunks,hash,duration){
    if(!Array.isArray(chunks))throw Error("Nenhum tempo de palavra foi retornado.");
    const doc={version:1,audioSha256:hash,duration,chunks:chunks.map(c=>{
      if(!Array.isArray(c?.timestamp)||c.timestamp.length!==2||!c.timestamp.every(Number.isFinite))throw Error("Palavra sem tempo de áudio real.");
      const [start,end]=c.timestamp;
      // Allow only sub-frame timestamp rounding at the edge of the actual audio.
      if(start<0||end>duration+.05)throw Error("Legenda fora da duração da narração.");
      return {text:c.text,timestamp:[start,Math.min(end,duration)]};
    })};
    doc.chunks=validate(doc,hash,duration);
    return doc;
  }
  async function requestBrowser(voice,language="pt",options={}){
    if(!(voice instanceof Blob)||!voice.size||voice.size>audioLimit||!["pt","en","es"].includes(language))throw Error("Narração inválida.");
    const AC=root.AudioContext||root.webkitAudioContext, OC=root.OfflineAudioContext||root.webkitOfflineAudioContext;
    if(!AC||!OC)throw Error("Decodificação do áudio indisponível neste navegador.");
    const bytes=await voice.arrayBuffer();
    const ctx=new AC();let decoded;
    try{decoded=await ctx.decodeAudioData(bytes.slice(0));}finally{try{await ctx.close();}catch{}}
    const duration=decoded.duration;
    if(!Number.isFinite(duration)||duration<=0||duration>60)throw Error("Narração inválida (máximo 60 s).");
    const offline=new OC(1,Math.ceil(duration*16000),16000);
    const node=offline.createBufferSource();node.buffer=decoded;node.connect(offline.destination);node.start(0);
    const audio=new Float32Array((await offline.startRendering()).getChannelData(0));
    const hash=await audioHash(bytes);
    await prepare({...options,mode:"browser"});
    options.onProgress?.("Reconhecendo as palavras da narração original…");
    const chunks=await callWorker("transcribe",{audio,language},options);
    return browserDocument(chunks,hash,duration);
  }
  function request(voice,language="pt",options={}){
    return (options.mode||mode())==="installed"?requestLocal(voice,language):requestBrowser(voice,language,options);
  }
  // Release the heavy ASR model before software rendering on low-memory devices.
  function release(){resetWorker(Error("Sincronização encerrada."));}
  const api = {validate, load, request, requestLocal, requestBrowser, prepare, mode, browserDocument, release};
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NX_LOCAL_CAPTION = api;
})(typeof window !== "undefined" ? window : globalThis);
