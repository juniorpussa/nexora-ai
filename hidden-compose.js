/* NEXORA — montagem NO NAVEGADOR da narração + legendas sobre o vídeo base (10 s). Carregado só sob demanda (nada no index.html; interface intacta).
 * Entra: MP4 do vídeo base (/api/hidden-video?id=&download=1), áudio da locução (submit_tts existente), palavras do Whisper (transcribe_words existente), plano de /api/hidden-narration.
 * Faz (tudo local, custo 0): corta respiros da fala → trilha instrumental LOCAL (tracks/, CC0) com ducking SÓ NELA → whooshes sintetizados nos cortes em barramento próprio, FORA do ducking →
 * legendas curtas na faixa segura (62%–71,5% da altura, abaixo do produto) → grava um arquivo novo (MediaRecorder em tempo real, ≈ duração do vídeo).
 * O áudio nativo do fornecedor fica MUDO por padrão: ele chega misturado (trilha + whoosh num só canal), então duckar a trilha dele reduziria o whoosh. Opção native:true o mantém (e então o ducking
 * afeta tudo o que é dele — o whoosh incluído). As regras de cálculo (ritmo/ducking/legenda) vêm de hidden-narration-engine.js (window.NX_HV_NARR), testadas em Node. */
(function (root) {
  "use strict";
  var NARR_SRC = "/hidden-narration-engine.js";
  function loadNarr() {
    if (root.NX_HV_NARR) return Promise.resolve(root.NX_HV_NARR);
    return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = NARR_SRC + "?v=" + Date.now(); s.onload = function () { root.NX_HV_NARR ? res(root.NX_HV_NARR) : rej(new Error("NARR_NOT_LOADED")); }; s.onerror = function () { rej(new Error("NARR_LOAD_FAILED")); }; document.head.appendChild(s); });
  }
  var AIDA_LIB_SRC = "/hidden-aida-library.js", AIDA_SRC = "/hidden-aida-engine.js", P10_SRC = "/hidden-persuasion-10s.js";
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src + "?v=" + Date.now(); s.onload = res; s.onerror = function () { rej(new Error("LOAD_FAILED " + src)); }; document.head.appendChild(s); }); }
  function noiseBuffer(ctx) { var n = Math.floor(ctx.sampleRate * 1.2), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
  /* whoosh: ruído com varredura de banda 150→4200 Hz, ataque rápido, pico no corte; vai DIRETO ao mestre (nunca passa pelo ganho da trilha) */
  function whoosh(ctx, dest, noise, t, peak) {
    var dur = 0.34, start = Math.max(0, t - 0.12), end = start + dur, src = ctx.createBufferSource(); src.buffer = noise;
    var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.1; bp.frequency.setValueAtTime(150, start); bp.frequency.exponentialRampToValueAtTime(4200, start + dur * 0.5); bp.frequency.exponentialRampToValueAtTime(7200, end);
    var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, start); g.gain.linearRampToValueAtTime(peak, Math.min(end - 0.02, t)); g.gain.exponentialRampToValueAtTime(0.0001, end);
    src.connect(bp); bp.connect(g); g.connect(dest); src.start(start); src.stop(end + 0.05);
  }
  function dbToLin(db) { return Math.pow(10, db / 20); }
  async function fetchBuf(ctx, url) { var r = await fetch(url); if (!r.ok) throw new Error("FETCH_" + r.status + " " + String(url).slice(0, 60)); return await ctx.decodeAudioData(await r.arrayBuffer()); }
  function pickMime() { var c = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]; for (var i = 0; i < c.length; i++) { try { if (MediaRecorder.isTypeSupported(c[i])) return c[i]; } catch (e) { /* tenta o próximo */ } } return ""; }

  /* opts: { videoBlob, voiceUrl, words (chunks do Whisper), sec (10), track:{path}|null, cutTimes?, native?:false, onStatus? } */
  async function compose(opts) {
    var say = opts.onStatus || function () {}, sec = Number(opts.sec) || 10;
    var aida = opts.profile === "aida";
    if (opts.v13 && !opts.native && !opts.track?.path) throw Error("MUSIC_REQUIRED");
    if (opts.v13 && opts.native && opts.track) throw Error("DOUBLE_MUSIC");
    if (opts.v13 && (!aida || !opts.cta || !opts.approvedHash)) throw Error("APPROVAL_REQUIRED");
    if (opts.v13) {
      const bytes = await crypto.subtle.digest("SHA-256",await opts.videoBlob.arrayBuffer());
      if (Array.from(new Uint8Array(bytes), x=>x.toString(16).padStart(2,"0")).join("") !== opts.approvedHash) throw Error("BASE_CHANGED");
    }
    var N = await loadNarr();
    if (aida) { await loadScript(AIDA_LIB_SRC); await loadScript(AIDA_SRC); }
    if (opts.v13) {
      await loadScript(P10_SRC);
      if (!root.NX_HV_P10.validDestination(opts.platform,opts.cta)) throw Error("CTA_DESTINATION");
    }
    var fin = N.finalizeNarration(opts.words, sec, { v13:opts.v13, requireCTA:true, uncertain:opts.uncertain, cutTimes: opts.cutTimes, profile: aida ? "aida" : undefined, cta: opts.cta, relaxed: opts.relaxed === true });
    if (aida && (opts.sync || opts.v13)) { if (!opts.v13) await loadScript(P10_SRC); if (root.NX_HV_P10) fin = root.NX_HV_P10.syncFin(fin, sec); } /* v11.0: blocos de legenda realinhados ao áudio real; CTA visível até o fechamento */
    if (opts.v13) {
      fin.subtitles = N.position(fin.subtitles,opts.platform,opts.scenes,sec);
      fin.subtitleCheck = N.validateSubtitles(fin.subtitles,sec);
    }
    if (!fin.subtitleCheck.ok) throw new Error("LEGENDAS_REPROVADAS: " + fin.subtitleCheck.fails.join("; "));
    if (aida && !fin.timing.ok) throw new Error("FALA_FORA_DA_JANELA: " + fin.timing.fails.join("; ") + " → reescrever (rewriteForTiming), sem cortar nem acelerar a voz");
    if (!fin.voiceFits) throw new Error("FALA_NAO_CABE: " + fin.speech.durationSec + " s > " + sec + " s (encurte o roteiro)");
    try { if (root.document && document.fonts) await document.fonts.load("bold 36px Montserrat"); } catch (e) { /* usa a fonte reserva */ }
    var AC = root.AudioContext || root.webkitAudioContext, ctx = new AC({sampleRate:48000}); await ctx.resume();
    say("decodificando voz e trilha…");
    var voice = await fetchBuf(ctx, opts.voiceUrl), music = opts.track && opts.track.path ? await fetchBuf(ctx, opts.track.path) : null;
    var vurl = URL.createObjectURL(opts.videoBlob), v = document.createElement("video"); v.src = vurl; v.muted = !opts.native; v.playsInline = true; v.preload = "auto";
    await new Promise(function (res, rej) { v.onloadeddata = res; v.onerror = function () { rej(new Error("VIDEO_LOAD_FAILED")); }; });
    if (opts.v13 && (v.videoWidth*16 !== v.videoHeight*9 || !Number.isFinite(v.duration) || Math.abs(v.duration-sec)>0.1 ||
        fin.speech.durationSec>v.duration-0.3 || fin.speech.segments.some(s=>s.to>voice.duration+0.01)))
      { URL.revokeObjectURL(vurl); await ctx.close(); throw Error("MEDIA_TIMING_REVIEW"); }
    var Wc = 1080, Hc = 1920, cv = document.createElement("canvas"); cv.width = Wc; cv.height = Hc; var g = cv.getContext("2d"), K = Wc / 1080, zi = fin.subtitles.zone;
    var scale = Math.max(Wc/v.videoWidth,Hc/v.videoHeight), dw=v.videoWidth*scale, dh=v.videoHeight*scale;
    g.imageSmoothingQuality="high";
    var dest = ctx.createMediaStreamDestination(), master = ctx.createGain(), lim = ctx.createDynamicsCompressor(); master.gain.value = 0.92;
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.08; master.connect(lim); lim.connect(dest);
    var recStream = cv.captureStream(30); dest.stream.getAudioTracks().forEach(function (t) { recStream.addTrack(t); });
    var mime = pickMime(), rec = new MediaRecorder(recStream, mime ? { mimeType: mime, videoBitsPerSecond: 14000000, audioBitsPerSecond: 192000 } : undefined), chunks = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    var done = new Promise(function (res) { rec.onstop = function () { res(new Blob(chunks, { type: rec.mimeType || "video/webm" })); }; });
    await v.play(); v.pause(); v.currentTime = 0; await new Promise(function (r) { v.onseeked = r; setTimeout(r, 400); });
    rec.start(250);
    var t0 = ctx.currentTime + (opts.v13 ? 0 : 0.25);
    /* voz: segmentos já sem respiros longos, encadeados na ordem */
    var off = 0; fin.speech.segments.forEach(function (s) { var d = s.to - s.from, rt = (fin.speech.rate >= 0.85 && fin.speech.rate <= 1.12) ? fin.speech.rate : 1; if (s.gapBefore) off += s.gapBefore / rt; if (d <= 0.01) return; var bs = ctx.createBufferSource(); bs.buffer = voice; bs.playbackRate.value = rt; var vg = ctx.createGain(); vg.gain.value = 1; bs.connect(vg); vg.connect(master); bs.start(t0 + off, Math.max(0, s.from), d); off += d / rt; });
    /* trilha: ÚNICA entrada com ducking (−3 dB sob a fala, ataque 20 ms / soltura 260 ms), com respiro de saída nos 0,4 s finais */
    if (music) {
      var ms = ctx.createBufferSource(); ms.buffer = music; var mg = ctx.createGain(), base = dbToLin(fin.mix.music.baseDb); mg.gain.setValueAtTime(base, t0);
      fin.mix.envelope.points.forEach(function (p) { mg.gain.linearRampToValueAtTime(base * dbToLin(p.db), t0 + p.t); });
      mg.gain.setValueAtTime(base, t0 + sec - 0.4); mg.gain.linearRampToValueAtTime(0.0001, t0 + sec);
      ms.connect(mg); mg.connect(master); ms.start(t0, 0, sec);
    }
    /* whooshes: barramento próprio → mestre (sem ducking), nos cortes do plano */
    var noise = noiseBuffer(ctx); if (!opts.v13 || !opts.native) fin.mix.whooshBus.events.forEach(function (e) { whoosh(ctx, master, noise, t0 + e.t, 0.85 * dbToLin(e.gainDb || 0)); });
    if (opts.native) { var ns = ctx.createMediaElementSource(v), ng = ctx.createGain(); ng.gain.value = 0.7;
      if (opts.v13) fin.mix.envelope.points.forEach(p=>ng.gain.linearRampToValueAtTime(0.7*dbToLin(p.db),t0+p.t)); ns.connect(ng); ng.connect(master); }
    /* vídeo + legendas (mesma tipografia para fala e CTA; sem zoom/pop) */
    var cues = fin.subtitles.cues, cx = zi.xPx * K, cy = zi.yPx * K, bbW = (zi.bboxPx[2] - zi.bboxPx[0]) * K, sw = zi.strokePx * K, FONT = '"Montserrat", "Arial Black", Arial, Helvetica, sans-serif';
    /* perfil TikTok Shop: 36 px (limite mínimo 36 px se a medição REAL no navegador passar da caixa), Montserrat Bold, contorno preto 4 px + sombra, linhas de 49 px, centro (480,1290), 1 camada por vez */
    function fitFont(lines) { var px = zi.fontPx * K, minPx = (zi.fontMinPx || 36) * K, ok = false; while (!ok) { g.font = "bold " + px + "px " + FONT; ok = lines.every(function (l) { return g.measureText(l.map(function (p) { return p.text; }).join(" ")).width + 2 * sw + 2 * 2 * K <= bbW; }); if (!ok) { if (px <= minPx) break; px = Math.max(minPx, px - 2 * K); } } return px; }
    function draw() {
      g.drawImage(v,(Wc-dw)/2,(Hc-dh)/2,dw,dh); var t = v.currentTime, c = null; for (var i = 0; i < cues.length; i++) { if (t >= cues[i].start && t < cues[i].end) { c = cues[i]; break; } }
      if (c) {
        cy = (c.yPx || zi.yPx)*K;
        var lines = c.lines || [c.parts || [{ text: c.text, hl: false }]], px = fitFont(lines), lh = zi.lineH * K * (px / (zi.fontPx * K));
        g.font = "bold " + px + "px " + FONT; g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round"; g.miterLimit = 2;
        lines.forEach(function (parts, li) {
          var sp = g.measureText(" ").width, tw = 0, i2, x, y = cy + (li - (lines.length - 1) / 2) * lh;
          for (i2 = 0; i2 < parts.length; i2++) { parts[i2].w = g.measureText(parts[i2].text).width; tw += parts[i2].w + (i2 ? sp : 0); }
          x = cx - tw / 2;
          for (i2 = 0; i2 < parts.length; i2++) {
            g.lineWidth = 2 * sw; g.strokeStyle = "#000000"; g.shadowColor = "rgba(0,0,0,0.75)"; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 2 * K;
            g.strokeText(parts[i2].text, x, y); g.shadowColor = "transparent"; g.shadowOffsetY = 0;
            g.fillStyle = parts[i2].hl ? (N.HL ? N.HL.rgb : "#FFD700") : "#FFFFFF"; g.fillText(parts[i2].text, x, y); x += parts[i2].w + sp;
          }
        });
      }
    }
    var running = true, raf = function () { if (!running) return; draw(); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(raf); else requestAnimationFrame(raf); }; raf();
    say("gravando a montagem (" + sec + " s em tempo real)…");
    var startAt = ctx.currentTime; await v.play();
    await new Promise(function (res) { v.onended = res; setTimeout(res, (sec + 4) * 1000); });
    running = false; if (!opts.v13) await new Promise(function (r) { setTimeout(r, 400); }); rec.stop(); var blob = await done;
    try { ctx.close(); URL.revokeObjectURL(vurl); } catch (e) { /* ignora */ }
    return { blob: blob, mime: blob.type, ass: fin.subtitles.ass, report: { intermediate:true, upscale:scale>1, source:[v.videoWidth,v.videoHeight], positions:cues.map(c=>c.yPx || zi.yPx), fineAdjust: fin.fineAdjust || null, sync: fin.sync || null, sec: sec, speechSec: fin.speech.durationSec, removedSilenceSec: fin.speech.removedSec, endGapSec: fin.endGapSec, ctaInLast2s: fin.ctaInLast2s, cues: cues.length, subtitleBand: { yPx: zi.yPx, bandTopPx: zi.bandTopPx, bandBasePx: zi.bandBasePx, safeBasePx: zi.safeBasePx }, duckDepthDb: fin.mix.envelope.depthDb, duckedBus: "trilha", whooshBusDucked: fin.mix.whooshBus.ducked, whooshEvents: fin.mix.whooshBus.events.map(function (e) { return e.t; }), track: opts.track && opts.track.title || null, nativeAudio: Boolean(opts.native), recordedRealtimeSec: Number((ctx.currentTime - startAt).toFixed ? (ctx.currentTime - startAt).toFixed(1) : 0) } };
  }
  root.NX_HV_COMPOSE = { compose: compose, load: loadNarr };
})(typeof self !== "undefined" ? self : this);
