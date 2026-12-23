/* Local caption contract: no API, no replacement voice, no silent fallback. */
(function (root) {
  "use strict";
  const audioLimit = 20 * 1024 * 1024;
  function validate(doc, hash, duration) {
    if (!doc || doc.version !== 1 || doc.audioSha256 !== hash ||
        !Number.isFinite(doc.duration) || doc.duration <= 0 ||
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
      if (!captionFile || !captionFile.size || captionFile.size > 1024 * 1024)
        throw Error("Importe as legendas JSON geradas pelo Faster-Whisper local.");
      const hash = Array.from(new Uint8Array(await root.crypto.subtle.digest("SHA-256", bytes)), x => x.toString(16).padStart(2,"0")).join("");
      chunks = validate(JSON.parse(await captionFile.text()), hash, decoded.duration);
    }
    return {bytes, chunks, duration: decoded.duration};
  }
  const api = {validate, load};
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NX_LOCAL_CAPTION = api;
})(typeof window !== "undefined" ? window : globalThis);
