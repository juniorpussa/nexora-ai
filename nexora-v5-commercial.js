/* NEXORA.AI — COMERCIAL V5.0 (3 blocos) ligado ao fluxo principal "Gerar Vídeo".
 * Motores homologados no painel HOMOLOGAÇÃO V5.0 (que continua intacto):
 *   Bloco 1 (gancho + transição)  = Kling 3.0 Pro first-last-frame   (Teste 03)
 *   Bloco 2 (prova de uso)         = Kling 2.6 Pro, cena humana sem produto (Teste 02)
 *   Bloco 3 (hero blindado)        = FLUX.2 Edit (remove mão/dedos) + birefnet + Kling 2.6 Pro (Teste 01)
 * Este arquivo só GERA os clipes e descreve o plano de cortes; a montagem 1080x1920 30fps, narração PT-BR, trilha com ducking,
 * SFX e legendas na zona segura 72,5% continuam sendo feitas pelo compositor existente (renderHollywoodMaster).
 * Backend: functions/api/generate.js (v5_start | v5_step). Prompts, créditos e estorno vivem no servidor.
 */
(function () {
  "use strict";
  if (window.NX_V5) return;
  var W = 720, H = 1280;

  // ---------------------------------------------------------------- plano V5.3 (espelha v5BlockCount do servidor)
  // PROIBIDO foto animada: toda cena é VÍDEO real (Kling). 15s = 9 cenas independentes / 14 planos:
  // Bloco 1 (quadro de impacto + palco = 2 cenas, 4 planos, 4,6s) + 6 clipes de ação (9 planos) + Hero final (3,2s, 1 plano).
  function actionCount(sec) { sec = Number(sec) || 15; return sec <= 12 ? 4 : sec <= 17 ? 6 : sec <= 24 ? 7 : 11; }
  function stillCount() { return 0; }
  function blocks(sec) {
    var out = [{ kind: "b1", variant: 0, label: "Bloco 1 • Gancho & Transição Imersiva (Kling 3.0 Pro FLF)" }];
    for (var i = 0; i < actionCount(sec); i++) out.push({ kind: "b2", variant: i, label: "Bloco 2." + (i + 1) + " • Cena " + (i + 1) + " de ação real (Kling 2.6 Pro)" });
    out.push({ kind: "b3", variant: 0, label: "Bloco 3 • Hero Blindado (FLUX.2 Edit + Kling 2.6 Pro)" });
    return out;
  }
  function planRange(sec) { var f = (Number(sec) || 15) / 15; return { min: Math.round(12 * f), max: Math.round(16 * f) }; }
  function timeline(sec) {
    sec = Number(sec) || 15;
    var short = sec <= 12, hero = short ? 3.0 : 3.2, b1 = short ? 3.4 : 4.6, n = actionCount(sec), k1 = short ? 3 : 4, rg = planRange(sec);
    var per = (sec - hero - b1) / n, target = Math.round((rg.min + rg.max) / 2), A = Math.max(n, target - k1 - 1);
    var base = Math.floor(A / n), rem = A - base * n, pcs = [];
    for (var i = 0; i < n; i++) { var c = Math.max(1, base + (i < rem ? 1 : 0)); while (c > 1 && per / c < 0.55) c--; pcs.push(c); }
    return { sec: sec, hero: hero, b1: b1, n: n, S: 0, per: per, pcs: pcs, pc: pcs[0], k1: k1 };
  }
  // zoom: Hero/palco SEMPRE 1.04x–1.08x (nunca corta a embalagem). Planos de ação: zoom de acompanhamento + micro-zoom de impacto (5–12% em 0,10–0,25s) em cada corte.
  var B1_Z = [[1.07, 1.00], [1.00, 1.05], [1.06, 1.02], [1.04, 1.08]];
  var B2_Z = [[1.10, 1.02], [1.02, 1.08], [1.12, 1.04], [1.03, 1.10], [1.09, 1.01]];
  var PUNCH_AMT = [0.05, 0.08, 0.12, 0.06, 0.10, 0.07], PUNCH_DUR = [0.10, 0.15, 0.25, 0.20, 0.12, 0.18];
  function items(sec, urls, keyframes) {
    sec = Number(sec) || 15;
    var bl = blocks(sec), tl = timeline(sec), out = [], pn = 0, lastSign = 1;
    bl.forEach(function (b, i) {
      if (!urls[i]) return;
      var base = { type: "video", url: urls[i], keyframeUrl: (keyframes && keyframes[i]) || "", cutIdx: i, dualScene: -1, sportScene: -1, nxWhip: false, cutStyle: "continuous_10s", noArtTransitions: true };
      var mk = function (k, dur, sa, sz, z, pan, extra, punch) {
        var mv = { z0: z[0], z1: z[1], pan: pan };
        if (punch) mv.punch = { amt: PUNCH_AMT[pn % PUNCH_AMT.length], dur: PUNCH_DUR[pn % PUNCH_DUR.length] };
        pn++; lastSign = pan < 0 ? -1 : 1;
        out.push(Object.assign({}, base, {
          sliceStart: Number(sa.toFixed(4)), sliceEnd: Number(Math.min(1, sz).toFixed(4)), nxDur: Number(dur.toFixed(3)), v5Move: mv,
          act: Object.assign({ key: "v5_" + b.kind + "_" + b.variant + "_" + k, editMove: "hardCut", trans: "hardCut", role: "v5_" + b.kind, v5Kind: b.kind }, extra || {})
        }));
      };
      if (b.kind === "b1") {
        var d1 = tl.b1 / tl.k1, s0 = tl.sec <= 12 ? 0.12 : 0, s1 = tl.sec <= 12 ? 0.96 : 1, sp = (s1 - s0) / tl.k1;
        for (var k = 0; k < tl.k1; k++) mk(k, d1, s0 + sp * k, s0 + sp * (k + 1), k === tl.k1 - 1 ? [1.04, 1.08] : B1_Z[k % 3], (k % 2 ? -10 : 10), null, k > 0 && k < tl.k1 - 1);
      } else if (b.kind === "b2") {
        var pc = tl.pcs[b.variant] || 1, dp = tl.per / pc, span = dp / 5, st = 0.05 + ((b.variant % 3) * 0.03);
        for (var j = 0; j < pc; j++) mk(j, dp, st + span * j, st + span * (j + 1), B2_Z[(b.variant + j) % B2_Z.length], ((j + b.variant) % 2 ? -14 : 14), null, true);
      } else {
        // Hero: zoom progressivo 4%→8% + deslocamento lateral de ~3,7% do quadro (±20px em 1080), alternando o lado do plano anterior; margem lateral >= 2% (z>=1.04)
        mk(0, tl.hero, 1 - tl.hero / 5, 1, [1.04, 1.08], -lastSign * 20, { heroFinal: true }, false);
      }
    });
    window.__nxV5Last = { sec: sec, items: out, urls: urls.slice(), keyframes: (keyframes || []).slice() };
    return out;
  }

  // ---------------------------------------------------------------- AUDITORIA AUTOMÁTICA (plano) — sem custo
  function auditPlan(sec, its) {
    its = its || [];
    var rg = planRange(sec), checks = [];
    var add = function (id, ok, info) { checks.push({ id: id, ok: !!ok, info: info }); };
    add("planos", its.length >= rg.min && its.length <= rg.max, its.length + " planos (exigido " + rg.min + "–" + rg.max + ")");
    var rep = 0;
    for (var i = 1; i < its.length; i++) {
      var a = its[i - 1], b = its[i];
      if (a.cutIdx === b.cutIdx && Math.abs(a.sliceStart - b.sliceStart) < 0.001) rep++;
      else if (a.url === b.url && a.v5Move && b.v5Move && a.v5Move.z0 === b.v5Move.z0 && a.v5Move.z1 === b.v5Move.z1 && a.v5Move.pan === b.v5Move.pan) rep++;
    }
    add("sem_repeticao_consecutiva", rep === 0, rep ? rep + " planos consecutivos repetidos" : "nenhum plano consecutivo repetido (fatias e movimentos distintos)");
    var tot = its.reduce(function (s, x) { return s + (x.nxDur || 0); }, 0);
    add("duracao_total", Math.abs(tot - sec) < 0.05, tot.toFixed(2) + "s de " + sec + "s");
    var hero = its.filter(function (x) { return x.act && x.act.heroFinal; })[0];
    add("hero_final", !!hero && Math.abs(hero.nxDur - (sec <= 12 ? 3.0 : 3.2)) < 0.05, hero ? "Hero final " + hero.nxDur.toFixed(2) + "s" : "ausente");
    var b1all = its.filter(function (y) { return y.act && y.act.v5Kind === "b1"; }), b1last = b1all[b1all.length - 1];
    var prod = its.filter(function (x) { return x.act && (x.act.heroFinal || x === b1last); });
    var zbad = prod.filter(function (x) { var lo = Math.min(x.v5Move.z0, x.v5Move.z1), hi = Math.max(x.v5Move.z0, x.v5Move.z1); return lo < 1.04 - 1e-6 || hi > 1.08 + 1e-6; });
    add("zoom_produto_4a8", prod.length > 0 && zbad.length === 0, "planos de apresentação do produto entre 1.04x e 1.08x" + (zbad.length ? " — violado" : ""));
    add("sem_foto_animada", its.every(function (x) { return x.type === "video"; }), "todos os planos vêm de clipes de vídeo real (nenhuma foto com zoom/pan digital)");
    add("hero_deslocamento_lateral", !hero || (Math.abs(hero.v5Move.pan) * 2 / 1080 >= 0.03 && Math.abs(hero.v5Move.pan) * 2 / 1080 <= 0.05), hero ? "deslocamento total " + (Math.abs(hero.v5Move.pan) * 2 / 1080 * 100).toFixed(1) + "% do quadro (3%–5%), lado alternado" : "sem hero");
    var scenes = {}; its.forEach(function (x) { scenes[x.cutIdx] = 1; });
    var nScenes = Object.keys(scenes).length + 1; // o Bloco 1 contém 2 cenas (quadro de impacto + palco do produto)
    var needScenes = (Number(sec) || 15) <= 12 ? 7 : 9;
    add("cenas_independentes", nScenes >= needScenes, nScenes + " cenas independentes (exigido " + needScenes + "+)");
    return { ok: checks.every(function (c) { return c.ok; }), checks: checks };
  }

  // hash perceptual 8x8 (aHash) de um quadro de vídeo/imagem
  function aHashOf(el) {
    var c = document.createElement("canvas"); c.width = 8; c.height = 8;
    var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(el, 0, 0, 8, 8);
    var d = g.getImageData(0, 0, 8, 8).data, v = [], m = 0;
    for (var i = 0; i < 64; i++) { var y = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; v.push(y); m += y; }
    m /= 64; return v.map(function (y) { return y > m ? 1 : 0; });
  }
  function hamming(a, b) { var n = 0; for (var i = 0; i < 64; i++) if (a[i] !== b[i]) n++; return n; }
  async function frameHashes(blob, fracs) {
    var u = URL.createObjectURL(blob);
    try {
      var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
      await new Promise(function (ok, ko) { v.onloadedmetadata = ok; v.onerror = ko; setTimeout(ko, 15000); });
      var out = [];
      for (var i = 0; i < fracs.length; i++) {
        v.currentTime = Math.min(Math.max(0.05, v.duration * fracs[i]), Math.max(0.1, v.duration - 0.1));
        await new Promise(function (ok) { v.onseeked = ok; setTimeout(ok, 4000); });
        out.push(aHashOf(v));
      }
      return out;
    } finally { URL.revokeObjectURL(u); }
  }
  // quadros-chave dos clipes de ação: cenas diferentes precisam ter hash distante (mínimo 10/64 bits)
  async function auditFrames(blobs, sec) {
    var bl = blocks(sec), idx = [], res = [], H = {};
    bl.forEach(function (b, i) { if (b.kind === "b2" && blobs[i]) idx.push(i); });
    for (var a = 0; a < idx.length; a++) { try { H[idx[a]] = await frameHashes(blobs[idx[a]], [0.25, 0.5, 0.75]); } catch (e) { H[idx[a]] = null; } }
    var similar = [];
    for (var x = 1; x < idx.length; x++) {
      for (var y = 0; y < x; y++) {
        if (!H[idx[x]] || !H[idx[y]]) continue;
        var best = 64;
        H[idx[x]].forEach(function (h1) { H[idx[y]].forEach(function (h2) { best = Math.min(best, hamming(h1, h2)); }); });
        res.push({ a: idx[y], b: idx[x], dist: best });
        if (best < 10 && similar.indexOf(idx[x]) < 0) similar.push(idx[x]);
      }
    }
    return { pairs: res, similar: similar };
  }

  // ---------------------------------------------------------------- TRILHA LOCAL (V5.2b): caminho absoluto + validação de buffer
  // Resolve uma faixa ENERGÉTICA do catálogo local coerente com o nicho, baixa por URL ABSOLUTA (funciona em
  // nexora-ai-czd.pages.dev e em qualquer subcaminho), valida que não é HTML/arquivo vazio e que decodifica com duração > 0.
  var TRACK_NICHES = {
    sport: ["fitness", "suplementos", "calcados", "universal"], beauty: ["beleza", "moda_feminina", "universal"], tech: ["tech", "ferramentas", "universal"],
    fashion: ["moda_feminina", "calcados", "universal"], home: ["casa", "cozinha", "universal"], auto: ["automotivo", "ferramentas", "universal"],
    pet: ["pet", "brinquedos", "universal"], generic: ["universal", "fitness"]
  };
  function trackName(v) { var m = /(?:^|[\/:])(?:tracks\/)?([A-Za-z0-9._-]+\.mp3)(?:[?#].*)?$/i.exec(String(v || "")); return m ? m[1] : ""; }
  function trackUrls(name) {
    var o = (typeof location !== "undefined" && location.origin && location.origin !== "null") ? location.origin : "";
    var list = []; if (o) list.push(o + "/tracks/" + name); list.push("/tracks/" + name, "./tracks/" + name, "tracks/" + name);
    return list.filter(function (u, i) { return list.indexOf(u) === i; });
  }
  async function ensureCatalog() {
    if (window.NEXORA_TRACK_CATALOG && window.NEXORA_TRACK_CATALOG.tracks && window.NEXORA_TRACK_CATALOG.tracks.length) return window.NEXORA_TRACK_CATALOG.tracks;
    await new Promise(function (ok) {
      var sc = document.createElement("script"); sc.src = "/tracks/catalog.js?v=" + Date.now(); sc.onload = ok; sc.onerror = ok; document.head.appendChild(sc); setTimeout(ok, 8000);
    });
    return (window.NEXORA_TRACK_CATALOG && window.NEXORA_TRACK_CATALOG.tracks) || [];
  }
  async function loadTrackFile(name, tried) {
    var urls = trackUrls(name);
    for (var i = 0; i < urls.length; i++) {
      try {
        var r = await fetch(urls[i], { cache: "force-cache" });
        var ct = String(r.headers.get("content-type") || "");
        if (!r.ok || /text\/html|json/i.test(ct)) { tried.push(urls[i] + " → HTTP " + r.status + " " + ct); continue; }
        var ab = await r.arrayBuffer();
        if (ab.byteLength < 20000) { tried.push(urls[i] + " → arquivo pequeno (" + ab.byteLength + " B)"); continue; }
        var AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
        try {
          var dec = await ac.decodeAudioData(ab.slice(0));
          if (!(dec && dec.duration > 0)) { tried.push(urls[i] + " → duração 0"); continue; }
          return { url: urls[i], buf: ab, duration: dec.duration };
        } finally { try { await ac.close(); } catch (e) {} }
      } catch (e) { tried.push(urls[i] + " → " + String(e && e.message || e).slice(0, 80)); }
    }
    return null;
  }
  // devolve { file, url, buf, duration, bpm, energetic, tried[] } ou { file:"", tried[] } se nada carregar
  async function resolveTrack(opts) {
    opts = opts || {};
    var tried = [], tracks = await ensureCatalog(), th = opts.theme || theme(), want = TRACK_NICHES[th] || TRACK_NICHES.generic;
    var cand = [];
    var push = function (t) { if (t && t.file && cand.indexOf(t) < 0) cand.push(t); };
    var byName = function (n) { return tracks.filter(function (t) { return trackName(t.file) === n; })[0]; };
    var hot = function (t) { return t.energetic === true && Number(t.bpm) >= 120 && t.auto !== false && !t.excluded; };
    // Fitness/suplementos: SOMENTE 135–155 BPM (rock industrial/trap/phonk/EDM) enquanto houver faixa; demais nichos: energética >= 120 BPM
    var strict = th === "sport", inRange = function (t) { return Number(t.bpm) >= 135 && Number(t.bpm) <= 155; };
    var pre = trackName(opts.preferred); if (pre) { var pt = byName(pre); if (pt && hot(pt) && (!strict || inRange(pt))) push(pt); }
    var rank = function (t) { if (strict && inRange(t)) return 100000 + Number(t.punch || 0) * 5; var n = 0; (t.niches || []).forEach(function (k) { var ix = want.indexOf(k); if (ix >= 0) n = Math.max(n, 10 - ix); }); return n * 100 + Number(t.punch || 0) * 5 + Math.min(200, Number(t.bpm || 0)) / 10; };
    tracks.filter(hot).sort(function (a, b) { return rank(b) - rank(a); }).slice(0, 12).forEach(push);
    tracks.filter(function (t) { return t.energetic === true; }).sort(function (a, b) { return Number(b.bpm) - Number(a.bpm); }).slice(0, 4).forEach(push);
    for (var i = 0; i < cand.length && i < 12; i++) {
      var name = trackName(cand[i].file); if (!name) continue;
      var got = await loadTrackFile(name, tried);
      if (got) return { file: "tracks/" + name, url: got.url, buf: got.buf, duration: got.duration, bpm: cand[i].bpm, title: cand[i].title || name, energetic: true, tried: tried };
    }
    return { file: "", url: "", buf: null, duration: 0, tried: tried };
  }

  // ---------------------------------------------------------------- LOCUÇÃO (V5.2b): taxa 1.15–1.24 quando > 14.3s, janela de fala 0.10s → 13.6–14.4s
  // measured = duração real da fala (sem silêncio inicial/final), já sem pausas internas > 0.28s.
  function voiceRate(measured, sec) {
    sec = Number(sec) || 15; measured = Number(measured) || 0;
    var START = 0.10, endMax = sec - 0.6, endMin = sec - 1.4; // 15s: termina entre 13,6s e 14,4s
    var span = Math.max(1, endMax - START);
    if (measured <= 0) return 1;
    var r = measured > sec - 0.7 ? Math.max(1.15, measured / span) : measured / span; // > 14.3s ⇒ mínimo 1.15x
    r = Math.min(1.30, r); // V5.4: teto 1.30x para manter o fim da voz em 13,6–14,4s mesmo com fala longa
    if (r < 0.94) r = 0.94; // fala curta: desacelera no máximo 6% (V5.4: fecha a janela 13,6–14,4s sem voz arrastada)
    // se a taxa mínima encurtaria demais a fala (< endMin), usa a menor taxa que ainda fecha em endMin
    var end = START + measured / r;
    if (end < endMin) r = Math.max(0.94, measured / Math.max(1, endMin - START + 0.0001));
    return Number(r.toFixed(3));
  }
  function encodeWav(chs, sr) {
    var n = chs[0].length, nc = chs.length, ab = new ArrayBuffer(44 + n * nc * 2), v = new DataView(ab), o = 0;
    var ws = function (t) { for (var i = 0; i < t.length; i++) v.setUint8(o++, t.charCodeAt(i)); };
    ws("RIFF"); v.setUint32(o, 36 + n * nc * 2, true); o += 4; ws("WAVEfmt "); v.setUint32(o, 16, true); o += 4; v.setUint16(o, 1, true); o += 2; v.setUint16(o, nc, true); o += 2;
    v.setUint32(o, sr, true); o += 4; v.setUint32(o, sr * nc * 2, true); o += 4; v.setUint16(o, nc * 2, true); o += 2; v.setUint16(o, 16, true); o += 2; ws("data"); v.setUint32(o, n * nc * 2, true); o += 4;
    for (var i = 0; i < n; i++) for (var c = 0; c < nc; c++) { var x = Math.max(-1, Math.min(1, chs[c][i])); v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2; }
    return ab;
  }
  // apara silêncio inicial/final e comprime pausas internas > maxGap (padrão 0.28s) para ~0.16s. Devolve { buffer(ArrayBuffer WAV), map(t)->t', start, end, trimmed }
  async function tightenVoice(arrayBuf, maxGap) {
    maxGap = maxGap || 0.28;
    var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), buf;
    try { buf = await ac.decodeAudioData(arrayBuf.slice(0)); } finally { try { await ac.close(); } catch (e) {} }
    var sr = buf.sampleRate, ch0 = buf.getChannelData(0), step = Math.max(1, Math.round(sr * 0.01)), rms = [], peak = 0, i;
    for (i = 0; i + step <= ch0.length; i += step) { var a = 0; for (var k = 0; k < step; k += 2) a += ch0[i + k] * ch0[i + k]; var r = Math.sqrt(a / (step / 2)); rms.push(r); if (r > peak) peak = r; }
    var thr = Math.max(0.004, peak * 0.05), dt = step / sr, sp = rms.map(function (x) { return x > thr; });
    var first = sp.indexOf(true), last = sp.lastIndexOf(true);
    if (first < 0) return { buffer: arrayBuf, map: function (t) { return t; }, start: 0, end: 0, trimmed: 0, kept: false };
    var pad = 0.03, keepGap = 0.16, segs = [], j = Math.max(0, first - Math.round(pad / dt));
    // segmentos [ini, fim] em quadros a manter; pausas > maxGap viram keepGap
    var cur = Math.max(0, first - Math.round(pad / dt)), trimmed = 0, run = 0, runStart = -1;
    var gapFrames = Math.round(maxGap / dt), keepFrames = Math.round(keepGap / dt), padFrames = Math.round(pad / dt);
    var endF = Math.min(rms.length, last + 1 + padFrames);
    for (i = first; i <= last; i++) {
      if (!sp[i]) { if (runStart < 0) runStart = i; }
      else if (runStart >= 0) {
        run = i - runStart;
        if (run > gapFrames) { segs.push([cur, runStart + Math.round(keepFrames / 2)]); cur = i - Math.round(keepFrames / 2); trimmed += (run - keepFrames) * dt; }
        runStart = -1;
      }
    }
    segs.push([cur, endF]);
    var total = 0; segs.forEach(function (sg) { total += (sg[1] - sg[0]) * step; });
    var nc = buf.numberOfChannels, out = []; for (var c = 0; c < nc; c++) out.push(new Float32Array(total));
    var pos = 0, mapSegs = [];
    segs.forEach(function (sg) {
      var from = sg[0] * step, len = (sg[1] - sg[0]) * step;
      for (var c2 = 0; c2 < nc; c2++) { var src = buf.getChannelData(c2); for (var m = 0; m < len; m++) { var f = 1; if (m < 64) f = m / 64; else if (m > len - 64) f = (len - m) / 64; out[c2][pos + m] = src[from + m] * f; } }
      mapSegs.push({ a: from / sr, b: (from + len) / sr, o: pos / sr }); pos += len;
    });
    var map = function (t) { for (var q = 0; q < mapSegs.length; q++) { var sg = mapSegs[q]; if (t <= sg.b) return Math.max(0, sg.o + Math.max(0, t - sg.a)); } var L = mapSegs[mapSegs.length - 1]; return L.o + (L.b - L.a); };
    return { buffer: encodeWav(out, sr), map: map, start: 0, end: total / sr, trimmed: Number(trimmed.toFixed(3)), kept: trimmed > 0.01 || first > 0 };
  }

  // ---------------------------------------------------------------- AUDITORIA DE MOVIMENTO (fluxo óptico por blocos)
  // Block matching 8x8 (busca ±4px) em quadros 64x112 separados por 0,2s. Ajusta o modelo GLOBAL de câmera (translação + zoom) e mede o RESÍDUO:
  // zoom/pan 2D de imagem parada => resíduo ≈ 0; corpo articulado/ação real => resíduo alto e espacialmente concentrado.
  function grayOf(v, w, h) {
    var c = document.createElement("canvas"); c.width = w; c.height = h; var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(v, 0, 0, w, h);
    var d = g.getImageData(0, 0, w, h).data, o = new Float32Array(w * h);
    for (var i = 0; i < w * h; i++) o[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    return o;
  }
  function flowPair(A, B, w, h) {
    var BS = 8, R = 4, vec = [];
    for (var by = R; by + BS + R <= h; by += BS) for (var bx = R; bx + BS + R <= w; bx += BS) {
      var mean = 0, vr = 0, y, x;
      for (y = 0; y < BS; y++) for (x = 0; x < BS; x++) mean += A[(by + y) * w + bx + x]; mean /= BS * BS;
      for (y = 0; y < BS; y++) for (x = 0; x < BS; x++) { var dd = A[(by + y) * w + bx + x] - mean; vr += dd * dd; }
      if (vr / (BS * BS) < 40) continue; // bloco sem textura: o casamento não é confiável
      var best = 1e18, bdx = 0, bdy = 0, zero = 0;
      for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
        var sad = 0;
        for (y = 0; y < BS; y++) for (x = 0; x < BS; x++) sad += Math.abs(A[(by + y) * w + bx + x] - B[(by + y + dy) * w + bx + x + dx]);
        if (dx === 0 && dy === 0) zero = sad;
        if (sad < best || (sad === best && Math.abs(dx) + Math.abs(dy) < Math.abs(bdx) + Math.abs(bdy))) { best = sad; bdx = dx; bdy = dy; }
      }
      vec.push({ x: bx + BS / 2, y: by + BS / 2, dx: bdx, dy: bdy, gain: zero - best });
    }
    if (vec.length < 8) return null;
    var cx = 0, cy = 0, a = 0, b = 0; vec.forEach(function (v) { cx += v.x; cy += v.y; a += v.dx; b += v.dy; });
    cx /= vec.length; cy /= vec.length; a /= vec.length; b /= vec.length;
    var num = 0, den = 0; vec.forEach(function (v) { var xc = v.x - cx, yc = v.y - cy; num += (v.dx - a) * xc + (v.dy - b) * yc; den += xc * xc + yc * yc; });
    var sc = den ? num / den : 0, res = 0, active = 0, total = 0;
    vec.forEach(function (v) { var xc = v.x - cx, yc = v.y - cy, rx = v.dx - a - sc * xc, ry = v.dy - b - sc * yc, m = Math.sqrt(rx * rx + ry * ry); res += m; total++; if (m >= 1.2) active++; });
    return { residual: res / total, active: active / total, camera: Math.sqrt(a * a + b * b), zoom: sc };
  }
  async function motionAudit(blob) {
    var u = URL.createObjectURL(blob), W8 = 64, H8 = 112, pairs = [];
    try {
      var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
      await new Promise(function (ok, ko) { v.onloadedmetadata = ok; v.onerror = ko; setTimeout(ko, 15000); });
      var d = v.duration || 5, seek = async function (t) { v.currentTime = Math.min(Math.max(0.02, t), Math.max(0.05, d - 0.05)); await new Promise(function (ok) { v.onseeked = ok; setTimeout(ok, 4000); }); return grayOf(v, W8, H8); };
      var anchors = [0.15, 0.3, 0.45, 0.6, 0.75];
      for (var i = 0; i < anchors.length; i++) {
        var t0 = d * anchors[i], A = await seek(t0), B = await seek(t0 + 0.2), f = flowPair(A, B, W8, H8);
        if (f) pairs.push(f);
      }
    } catch (e) { console.warn("[V5] motionAudit:", e && e.message); return { ok: true, skipped: true, residual: 0, active: 0, camera: 0, pairs: 0 }; }
    finally { URL.revokeObjectURL(u); }
    if (!pairs.length) return { ok: true, skipped: true, residual: 0, active: 0, camera: 0, pairs: 0 };
    var avg = function (k) { return pairs.reduce(function (s, p) { return s + p[k]; }, 0) / pairs.length; };
    var residual = avg("residual"), active = avg("active"), camera = avg("camera");
    return { ok: residual >= 0.80 && active >= 0.10, skipped: false, residual: residual, active: active, camera: camera, pairs: pairs.length };
  }

  // ---------------------------------------------------------------- liga/desliga (padrão: ligado)
  function enabled(sec) {
    try {
      if (localStorage.getItem("nxV5Engine") === "0") return false;
      var s = Number(sec) || 0;
      return s >= 10 && s <= 30 && Boolean(window.__nxHeroPngDataUrl);
    } catch (e) { return Boolean(window.__nxHeroPngDataUrl); }
  }

  // ---------------------------------------------------------------- tema do nicho (allowlist do servidor)
  function theme() {
    var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || "") : ""; };
    var txt = (g("inlineProductName") + " " + g("productDetailHint")).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    try { if (typeof window.NX_PRODUCT_IS_SPORT_SUPP === "function" && window.NX_PRODUCT_IS_SPORT_SUPP()) return "sport"; } catch (e) {}
    if (/\b(whey|creatina|suplement|proteina|pre.?treino|bcaa|termogenic|colageno|academia|fitness|treino|halter|esportiv)\b/.test(txt)) return "sport";
    if (/\b(creme|serum|hidratante|batom|perfume|body.?splash|colonia|maquiagem|esmalte|shampoo|condicionador|skincare|cosmetic|beleza|unha|alicate|cabelo|protetor solar)\b/.test(txt)) return "beauty";
    if (/\b(fone|bluetooth|carregador|cabo|smartwatch|relogio inteligente|celular|gamer|mouse|teclado|camera|caixa de som|tech|eletronic|notebook|tablet)\b/.test(txt)) return "tech";
    if (/\b(camiseta|vestido|calca|bolsa|bone|tenis|sapato|oculos|jaqueta|moda|joia|colar|brinco|anel|relogio|pulseira)\b/.test(txt)) return "fashion";
    if (/\b(panela|cozinha|organizador|utensilio|casa|decoracao|mop|aspirador|limpeza|cama|toalha|garrafa|copo|lancheira)\b/.test(txt)) return "home";
    if (/\b(carro|auto|moto|veicular|automotivo|pneu|som automotivo|farol)\b/.test(txt)) return "auto";
    if (/\b(pet|cachorro|gato|racao|coleira|brinquedo pet)\b/.test(txt)) return "pet";
    return "generic";
  }

  // ---------------------------------------------------------------- V5.4: nome comercial real lido do rótulo (Vision AI)
  // Aceita só texto de marca+nome plausível (2–7 palavras); vazio/"unbranded"/genérico => "" (não bloqueia produtos sem marca).
  function cleanCommercialName(v) {
    var t = String(v == null ? "" : v).replace(/```json|```/gi, "").replace(/["“”<>{}\[\]]/g, " ").replace(/\s+/g, " ").trim();
    if (!t || t.length < 4 || /^(?:n\/?a|null|none|nenhum[ao]?|unbranded|sem marca|ileg[ií]vel|desconhecid[ao]|unknown|false|-+)$/i.test(t)) return "";
    if (/ileg[ií]vel|sem marca|unbranded|n[aã]o (?:foi poss|identific|leg)|not (?:visible|legible)/i.test(t)) return "";
    var words = t.split(" ");
    if (words.length > 8) t = words.slice(0, 7).join(" ");
    return t.slice(0, 64);
  }
  // sobrescreve o título genérico do link no estado e em #inlineProductName (+ equivalentes) e dispara os eventos de input
  function applyCommercialName(name) {
    var n = cleanCommercialName(name); if (!n) return false;
    window.NX_COMMERCIAL_NAME = n;
    ["inlineProductName", "productName", "nomeProduto"].forEach(function (id) {
      var e = document.getElementById(id); if (!e || String(e.value || "").trim() === n) return;
      if (e.dataset) { e.dataset.nxPrevName = e.value || ""; e.dataset.nxAuto = "1"; e.dataset.nxCommercial = "1"; }
      e.value = n; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true }));
    });
    return true;
  }

  // ---------------------------------------------------------------- API (o fetch autenticado vem do nexora-saas.js)
  async function api(payload, signal) {
    var res = await fetch("/api/generate", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: signal || undefined });
    var txt = await res.text(), data;
    try { data = JSON.parse(txt); } catch (e) { var er0 = new Error("Resposta inválida (HTTP " + res.status + ")"); er0.status = res.status; er0.transient = true; throw er0; }
    if (!res.ok || data.error) {
      var er = new Error(String(data.error || "HTTP " + res.status) + (/\[HTTP \d+\]/.test(String(data.error || "")) ? "" : " [HTTP " + res.status + "]"));
      er.code = data.code || ""; er.status = res.status; er.failed = String(data.status || "") === "FAILED";
      throw er;
    }
    return data;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function aborted(signal) { if (signal && signal.aborted) throw new Error("ABORTED_RUN"); }
  function fatal(e) { return e && (e.code === "INSUFFICIENT_CREDITS" || e.code === "V5_BAD_TOKEN" || e.code === "FAL_BALANCE_EXHAUSTED" || e.message === "ABORTED_RUN"); }

  // poll próprio: repassa `charged` para o servidor estornar os créditos se o job falhar na fila
  async function poll(r, signal, onState) {
    if (r.imageUrl || r.videoUrl) return r;
    var t0 = Date.now(), errs = 0, i = 0;
    while (Date.now() - t0 < 540000) {
      aborted(signal);
      try {
        var res = await api({ task: "poll", statusUrl: r.statusUrl, responseUrl: r.responseUrl, charged: r.charged || 0 }, signal);
        errs = 0;
        var st = String(res.status || "").toUpperCase();
        if (st === "COMPLETED") return res;
        if (onState) onState(st === "IN_QUEUE" ? "fila • " + Math.round((Date.now() - t0) / 1000) + "s" : "GPU • " + Math.round((Date.now() - t0) / 1000) + "s");
      } catch (e) {
        if (e.message === "ABORTED_RUN" || e.failed) throw e;
        if (e.status && e.status >= 400 && e.status < 500 && !e.transient) throw e;
        if (++errs >= 8) throw new Error("Instabilidade na fila: " + e.message);
      }
      i++;
      await sleep(i < 40 ? 2000 : 3000); // polling curto (2–3s) na fila queue.fal.run
    }
    var te = new Error("Timeout: o fal.ai não concluiu o job em 540s (fila queue.fal.run, status_url " + String(r.statusUrl || "").slice(-60) + ")"); te.timeout = true; throw te;
  }

  // ---------------------------------------------------------------- imagens
  function loadBitmap(blob) { return typeof createImageBitmap === "function" ? createImageBitmap(blob) : new Promise(function (ok, ko) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { ok(im); }; im.onerror = ko; im.src = u; }); }
  async function urlToBlob(url) { if (typeof window.fetchMediaBlob === "function") return window.fetchMediaBlob(url); return (await fetch(url)).blob(); }
  function blobToDataUrl(b) { return new Promise(function (ok, ko) { var f = new FileReader(); f.onload = function () { ok(String(f.result || "")); }; f.onerror = ko; f.readAsDataURL(b); }); }
  // recorta ao retângulo do alfa (com margem) -> canvas
  function cropToAlpha(bmp, pad) {
    var c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
    var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
    var d = g.getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) { if (d[(y * c.width + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) return c;
    var px = Math.round((x1 - x0) * pad), py = Math.round((y1 - y0) * pad);
    x0 = Math.max(0, x0 - px); y0 = Math.max(0, y0 - py); x1 = Math.min(c.width - 1, x1 + px); y1 = Math.min(c.height - 1, y1 + py);
    var o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  // Hero PNG (alfa) -> JPEG opaco sobre branco, produto recortado ao enquadramento (nunca envia alfa ao editor)
  async function flattenHero(heroDataUrl) {
    var bmp = await loadBitmap(await (await fetch(heroDataUrl)).blob());
    var cr = cropToAlpha(bmp, 0.08), sc = Math.min(1, 1280 / Math.max(cr.width, cr.height));
    var c = document.createElement("canvas"); c.width = Math.round(cr.width * sc); c.height = Math.round(cr.height * sc);
    var g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(cr, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.92);
  }
  // compõe o recorte (alfa) sobre o cenário com sombra de contato -> JPEG 720x1280 opaco (rótulo = pixels do PNG, sem redesenho)
  async function compose(bgBlob, cutDataUrl, heightFrac, baseFrac) {
    var bg = await loadBitmap(bgBlob), cutBmp = await loadBitmap(await (await fetch(cutDataUrl)).blob());
    var cut = cropToAlpha(cutBmp, 0.01);
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
    var s = Math.max(W / bg.width, H / bg.height); g.drawImage(bg, (W - bg.width * s) / 2, (H - bg.height * s) / 2, bg.width * s, bg.height * s);
    var ch = H * heightFrac, cs = ch / cut.height; if (cut.width * cs > W * 0.7) cs = (W * 0.7) / cut.width;
    var cw = cut.width * cs; ch = cut.height * cs;
    var x = (W - cw) / 2, base = H * baseFrac, y = base - ch;
    g.save(); g.filter = "blur(14px)"; g.fillStyle = "rgba(0,0,0,0.55)"; g.beginPath(); g.ellipse(W / 2, base + 4, cw * 0.46, 16, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.drawImage(cut, x, y, cw, ch);
    return c.toDataURL("image/jpeg", 0.95);
  }

  // fallback HD gerado localmente (720x1280 opaco): quadro de impacto (rubro-energético) e palco de estúdio (aço escuro com spot)
  function backdrop(kind) {
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
    var bg = g.createLinearGradient(0, 0, 0, H);
    if (kind === "hook") { bg.addColorStop(0, "#0b0b10"); bg.addColorStop(0.6, "#2a0a0d"); bg.addColorStop(1, "#050507"); }
    else { bg.addColorStop(0, "#0d0f14"); bg.addColorStop(1, "#1d2128"); }
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var rg = g.createRadialGradient(W / 2, H * (kind === "hook" ? 0.45 : 0.55), 20, W / 2, H * (kind === "hook" ? 0.45 : 0.55), H * 0.55);
    rg.addColorStop(0, kind === "hook" ? "rgba(213,9,36,0.55)" : "rgba(235,240,255,0.40)"); rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    if (kind === "stage") { g.fillStyle = "rgba(190,197,204,0.10)"; g.beginPath(); g.ellipse(W / 2, H * 0.74, W * 0.42, 46, 0, 0, Math.PI * 2); g.fill(); }
    else { g.strokeStyle = "rgba(255,255,255,0.10)"; g.lineWidth = 3; for (var i = 0; i < 14; i++) { g.beginPath(); g.moveTo(W * 0.5, H * 0.45); g.lineTo(W * (i / 13), i % 2 ? 0 : H); g.stroke(); } }
    return c.toDataURL("image/jpeg", 0.92);
  }
  async function dataOrUrlToBlob(u) { if (/^data:/.test(u)) return (await fetch(u)).blob(); return urlToBlob(u); }

  // ---------------------------------------------------------------- geração
  // o = { signal, sec, theme, hero (dataURL alfa), readyClipUrls[], onStatus(i,msg), onClip(i,url,keyframeUrl) }
  async function generate(o) {
    var sec = Number(o.sec) || 15, bl = blocks(sec), signal = o.signal, th = o.theme || theme();
    var cacheKey = (o.hero ? o.hero.length : 0) + ":" + sec + ":" + th;
    var cache = window.__nxV5Cache && window.__nxV5Cache.key === cacheKey ? window.__nxV5Cache : (window.__nxV5Cache = { key: cacheKey });
    var missing = bl.map(function (b, i) { return o.readyClipUrls && o.readyClipUrls[i] ? -1 : i; }).filter(function (i) { return i >= 0; });
    if (!missing.length) return;
    var st = function (i, m) { if (o.onStatus) o.onStatus(i, m); };
    var all = function (m) { missing.forEach(function (i) { st(i, m); }); };

    var startSession = async function () { var run = await api({ task: "v5_start", durationSec: sec }, signal); cache.token = run.token; cache.tokenAt = Date.now(); cache.regen = {}; };
    if (!cache.token || Date.now() - (cache.tokenAt || 0) > 5 * 3600 * 1000) { all("autorizando créditos V5.0..."); await startSession(); }
    var step = async function (name, extra) {
      var send = function () { return api(Object.assign({ task: "v5_step", step: name, token: cache.token, theme: th }, extra || {}), signal); };
      try { return await send(); }
      catch (e) {
        // sessão expirada/inválida: renova SEM custo (v5_start não cobra) e repete só este passo; clipes prontos nunca são reenviados
        if (e && e.code === "V5_BAD_TOKEN") { console.warn("[V5] sessão renovada automaticamente para o retry"); var ex = Object.assign({}, extra || {}); delete ex.regenToken; extra = ex; await startSession(); return await send(); }
        throw e;
      }
    };
    // concorrência GLOBAL máxima de 2 jobs no fal.ai (imagem + vídeo): cada job (submit + polling) ocupa 1 vaga
    var gs = window.__nxV5Sem || (window.__nxV5Sem = { active: 0, q: [] });
    var acquire = function () { return new Promise(function (res) { var go = function () { gs.active++; res(); }; if (gs.active < 2) go(); else gs.q.push(go); }); };
    var release = function () { gs.active--; var n = gs.q.shift(); if (n) n(); };
    var errLog = function (name, e) { console.error("[V5] ERRO REAL do passo " + name + ":", (e && e.status ? "HTTP " + e.status + " • " : "") + (e && e.message || e)); };
    var tagErr = function (name, e) { if (e && e.message && e.message.indexOf(name) !== 0 && !e.__tagged) { e.message = name + " → " + e.message; e.__tagged = true; } return e; };
    // passo de imagem (gratuito): fila assíncrona, até N tentativas
    var imgStep = async function (name, extra, label, idxs, tries) {
      var last;
      for (var t = 0; t < (tries || 2); t++) {
        await acquire();
        try {
          aborted(signal);
          (idxs || missing).forEach(function (i) { st(i, label + (t ? " (nova tentativa " + (t + 1) + ")" : "") + "..."); });
          var r = await step(name, extra);
          var out = await poll(r, signal, function (m) { (idxs || missing).forEach(function (i) { st(i, label + ": " + m); }); });
          if (!out || !out.imageUrl) throw new Error("fal.ai concluiu sem devolver imagem");
          return out.imageUrl;
        } catch (e) { last = tagErr(name, e); errLog(name, e); if (fatal(e)) throw e; }
        finally { release(); }
        if (t + 1 < (tries || 2)) await sleep(1500 * (t + 1));
      }
      throw last;
    };
    // vídeo: fila assíncrona; 2 tentativas (a falha na fila estorna os créditos do job; a nova tentativa cobra de novo)
    var vidStep = async function (blockIdx, name, extra, label) {
      var last;
      for (var t = 0; t < 2; t++) {
        await acquire();
        try {
          aborted(signal);
          st(blockIdx, label + (t ? " (nova tentativa)" : "") + ": enviando...");
          var r = await step(name, extra);
          if (r.regenToken) { cache.regen = cache.regen || {}; cache.regen[name] = r.regenToken; }
          var out = await poll(r, signal, function (m) { st(blockIdx, label + ": " + m); });
          if (!out || !out.videoUrl) throw new Error("fal.ai concluiu sem devolver vídeo");
          return out.videoUrl;
        } catch (e) { last = tagErr(name, e); errLog(name, e); if (fatal(e)) throw e; }
        finally { release(); }
      }
      throw last;
    };
    var fail = function (i, e) { if (fatal(e)) throw e; st(i, "❌ " + String(e && e.message || e).slice(0, 320)); };

    var b1i = 0, b3i = bl.length - 1;
    var needHero = missing.indexOf(b1i) >= 0 || missing.indexOf(b3i) >= 0;

    // ---- cadeia do Hero (Blocos 1 e 3): FLUX.2 Edit (mão/dedos) -> birefnet -> composição -> vídeos
    var heroChain = async function () {
      if (!needHero) return;
      var idxs = [b1i, b3i].filter(function (i) { return missing.indexOf(i) >= 0; });
      try {
        if (!cache.cutData) {
          var flat = await flattenHero(o.hero), cleaned = flat;
          try { cleaned = await imgStep("hand", { imageUrl: flat }, "limpando mãos/dedos (FLUX.2 Edit)", idxs); }
          catch (e) { if (fatal(e)) throw e; console.warn("[V5] FLUX.2 Edit falhou — segue com o Hero PNG já isolado:", e && e.message); }
          var cutUrl = cleaned === flat ? "" : await (async function () { try { return await imgStep("cutout", { imageUrl: cleaned }, "recorte alfa (birefnet)", idxs); } catch (e) { if (fatal(e)) throw e; return ""; } })();
          cache.cutData = cutUrl ? await blobToDataUrl(await urlToBlob(cutUrl)) : o.hero;
        }
        var wantB1 = idxs.indexOf(b1i) >= 0, wantB3 = idxs.indexOf(b3i) >= 0;
        // Bloco 1 resiliente: 4 tentativas por imagem; se o quadro de impacto/palco falhar, usa fallback HD seguro (nunca bloqueia a montagem)
        var hookP = wantB1 ? (cache.hook ? Promise.resolve(cache.hook) : imgStep("still_hook", {}, "quadro de impacto do nicho", [b1i], 4).then(function (u) { return (cache.hook = u); }, function (e) {
          if (fatal(e)) throw e;
          console.warn("[V5] quadro de impacto 4K falhou — fallback HD:", e && e.message);
          st(b1i, "quadro 4K indisponível — usando quadro HD de impacto (fallback)...");
          var alt = cache.act0s0 || cache.act1s0;
          cache.hookFallback = true;
          return (cache.hook = alt || backdrop("hook"));
        })) : null;
        var stageP = wantB1 ? (cache.stage ? Promise.resolve(cache.stage) : imgStep("still_stage", {}, "palco do produto", [b1i], 4).then(function (u) { return (cache.stage = u); }, function (e) {
          if (fatal(e)) throw e;
          console.warn("[V5] palco 4K falhou — fallback HD:", e && e.message);
          st(b1i, "palco 4K indisponível — usando palco HD de estúdio (fallback)...");
          cache.stageFallback = true;
          return (cache.stage = backdrop("stage"));
        })) : null;
        var studioP = wantB3 ? (cache.studio ? Promise.resolve(cache.studio) : imgStep("still_studio", {}, "estúdio do hero", [b3i]).then(function (u) { return (cache.studio = u); })) : null;
        var tasks = [];
        if (wantB1) tasks.push((async function () {
          try {
            var hook = await hookP, stage = await stageP;
            if (!cache.endFrame) cache.endFrame = await compose(await dataOrUrlToBlob(stage), cache.cutData, 0.40, 0.72);
            var u = await vidStep(b1i, "video_b1", { firstFrameUrl: hook, lastFrameUrl: cache.endFrame }, "Bloco 1 (Kling 3.0 FLF)");
            o.onClip(b1i, u, hook);
          } catch (e) { fail(b1i, e); }
        })());
        if (wantB3) tasks.push((async function () {
          try {
            var studio = await studioP;
            if (!cache.heroFrame) cache.heroFrame = await compose(await urlToBlob(studio), cache.cutData, 0.46, 0.66);
            var u = await vidStep(b3i, "video_b3", { imageUrl: cache.heroFrame }, "Bloco 3 (Kling 2.6 Hero)");
            o.onClip(b3i, u, cache.heroFrame);
          } catch (e) { fail(b3i, e); }
        })());
        await Promise.all(tasks);
      } catch (e) { if (fatal(e)) throw e; idxs.forEach(function (i) { st(i, "❌ " + String(e && e.message || e).slice(0, 320)); }); }
    };

    // ---- cadeias de ação (Bloco 2): T2I puro sem produto -> Kling 2.6 Pro (independentes do Hero)
    var actionChain = function (i, salt, regenToken) {
      var b = bl[i];
      return (async function () {
        try {
          salt = salt || 0;
          var key = "act" + b.variant + "s" + salt;
          var still = cache[key] || (cache[key] = await imgStep("still_action:" + b.variant, salt ? { salt: salt } : {}, salt ? "nova cena independente (regeneração seletiva)" : "cena humana sem produto", [i]));
          var extra = { imageUrl: still, salt: salt };
          if (regenToken) extra.regenToken = regenToken; // regeração do bloco reprovado: sem cobrança duplicada
          var u = await vidStep(i, "video_b2:" + b.variant, extra, "Bloco 2 (Kling 2.6 ação)");
          o.onClip(i, u, still);
        } catch (e) { fail(i, e); }
      })();
    };

    var jobs = [heroChain()];
    bl.forEach(function (b, i) {
      if (missing.indexOf(i) < 0) return;
      if (b.kind === "b2") jobs.push(actionChain(i));
    });
    await Promise.all(jobs);

    // ---- download único dos clipes (reaproveitado pela montagem) + AUDITORIA de quadros repetidos + regeneração SELETIVA
    cache.blobs = cache.blobs || {};
    var loadBlobs = async function () {
      for (var i = 0; i < bl.length; i++) {
        var u = o.readyClipUrls && o.readyClipUrls[i];
        if (u && !cache.blobs[i]) { try { cache.blobs[i] = await urlToBlob(u); } catch (e) { console.warn("[V5] download do bloco", i + 1, e && e.message); } }
      }
    };
    await loadBlobs();
    cache.regened = cache.regened || {};
    try {
      var aud = await auditFrames(cache.blobs, sec);
      for (var q = 0; q < aud.similar.length; q++) {
        var bi = aud.similar[q];
        if (cache.regened[bi] || !bl[bi]) continue; // no máximo 1 regeneração por cena
        cache.regened[bi] = true;
        st(bi, "auditoria: cena parecida com outra — regenerando só esta cena...");
        var oldUrl = o.readyClipUrls[bi];
        o.readyClipUrls[bi] = null; delete cache.blobs[bi];
        await actionChain(bi, 1, cache.regen && cache.regen["video_b2:" + bl[bi].variant]);
        if (!o.readyClipUrls[bi]) { o.readyClipUrls[bi] = oldUrl; if (o.onClip) o.onClip(bi, oldUrl, ""); } // regeneração falhou: mantém a cena aprovada anterior
      }
      await loadBlobs();
      cache.frameAudit = await auditFrames(cache.blobs, sec);
    } catch (e) { if (fatal(e)) throw e; console.warn("[V5] auditoria de quadros indisponível:", e && e.message); }

    // ---- AUDITORIA DE MOVIMENTO (fluxo óptico por blocos): clipe de ação que é só zoom/pan 2D de imagem parada é reprovado e regenerado (só ele, sem cobrança duplicada)
    cache.motion = cache.motion || {}; cache.motionRegen = cache.motionRegen || {};
    try {
      for (var mi = 0; mi < bl.length; mi++) {
        if (bl[mi].kind !== "b2" || !cache.blobs[mi]) continue;
        if (!cache.motion[mi]) { st(mi, "auditoria de movimento (fluxo óptico)..."); cache.motion[mi] = await motionAudit(cache.blobs[mi]); }
        if (!cache.motion[mi].ok && !cache.motionRegen[mi]) {
          cache.motionRegen[mi] = true;
          st(mi, "movimento corporal insuficiente (" + cache.motion[mi].residual.toFixed(2) + "px) — regenerando só esta cena...");
          var oldU = o.readyClipUrls[mi], oldB = cache.blobs[mi], oldM = cache.motion[mi];
          o.readyClipUrls[mi] = null; delete cache.blobs[mi]; delete cache.motion[mi];
          await actionChain(mi, 2, cache.regen && cache.regen["video_b2:" + bl[mi].variant]);
          if (!o.readyClipUrls[mi]) { o.readyClipUrls[mi] = oldU; cache.blobs[mi] = oldB; cache.motion[mi] = oldM; if (o.onClip) o.onClip(mi, oldU, ""); }
          else { await loadBlobs(); cache.motion[mi] = await motionAudit(cache.blobs[mi]); }
        }
      }
    } catch (e) { if (fatal(e)) throw e; console.warn("[V5] auditoria de movimento indisponível:", e && e.message); }
  }

  // ---------------------------------------------------------------- UI: chave liga/desliga ao lado do botão principal
  function mount() {
    if (document.getElementById("nxV5Toggle")) return;
    var anchor = document.getElementById("btnBuild");
    if (!anchor || !anchor.parentNode) return;
    var on = true; try { on = localStorage.getItem("nxV5Engine") !== "0"; } catch (e) {}
    var row = document.createElement("label");
    row.style.cssText = "display:flex;gap:8px;align-items:flex-start;margin:8px 0;font-size:12px;line-height:1.45;color:#cbd5e1;cursor:pointer;";
    row.innerHTML = '<input type="checkbox" id="nxV5Toggle" ' + (on ? "checked" : "") + ' style="margin-top:2px"> <span><b style="color:#fde047">Motor V5.2 • Cinema Multi-Camadas</b> — Gancho (Kling 3.0 Pro FLF) → cenas de ação independentes (Kling 2.6 Pro) → Hero final blindado (FLUX.2 Edit + Kling 2.6 Pro), 12–16 planos em 15s, com auditoria automática.</span>';
    anchor.parentNode.insertBefore(row, anchor);
    row.querySelector("input").addEventListener("change", function (e) { try { localStorage.setItem("nxV5Engine", e.target.checked ? "1" : "0"); } catch (err) {} });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  window.NX_V5 = {
    enabled: enabled, blocks: blocks, items: items, generate: generate, theme: theme, actionCount: actionCount,
    resolveTrack: resolveTrack, trackName: trackName, motionAudit: motionAudit, motion: function () { return (window.__nxV5Cache && window.__nxV5Cache.motion) || {}; }, voiceRate: voiceRate, cleanCommercialName: cleanCommercialName, applyCommercialName: applyCommercialName, tightenVoice: tightenVoice, stillCount: stillCount, timeline: timeline, planRange: planRange, auditPlan: auditPlan, auditFrames: auditFrames,
    blobs: function () { return (window.__nxV5Cache && window.__nxV5Cache.blobs) || {}; },
    frameAudit: function () { return (window.__nxV5Cache && window.__nxV5Cache.frameAudit) || null; }
  };
})();
