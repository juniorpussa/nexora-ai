/* Local caption contract: no API, no replacement voice, no silent fallback. */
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
        throw Error("Sincronize as legendas no motor Faster-Whisper local.");
      const hash = await audioHash(bytes);
      chunks = validate(captionFile instanceof Blob ? JSON.parse(await captionFile.text()) : captionFile, hash, decoded.duration);
    }
    return {bytes, chunks, duration: decoded.duration};
  }
  function request(voice,language="pt") {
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
  const api = {validate, load, request};
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NX_LOCAL_CAPTION = api;
})(typeof window !== "undefined" ? window : globalThis);
