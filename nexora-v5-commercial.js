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

  // ---------------------------------------------------------------- plano (espelha v5BlockCount do servidor)
  function actionCount(sec) { sec = Number(sec) || 15; return sec <= 17 ? 1 : sec <= 24 ? 2 : 4; }
  function blocks(sec) {
    var out = [{ kind: "b1", variant: 0, label: "Bloco 1 • Gancho & Transição Imersiva (Kling 3.0 Pro FLF)" }];
    for (var i = 0; i < actionCount(sec); i++) out.push({ kind: "b2", variant: i, label: "Bloco 2" + (actionCount(sec) > 1 ? "." + (i + 1) : "") + " • Prova de Uso real (Kling 2.6 Pro)" });
    out.push({ kind: "b3", variant: 0, label: "Bloco 3 • Hero Blindado (FLUX.2 Edit + Kling 2.6 Pro)" });
    return out;
  }
  // cortes internos do Bloco 2 (hardCut 0ms, sem cross-dissolve) + punch zoom alternado
  var B2_MOVES = ["crashZoom", "macroSweep", "heroPunch"];
  // itens do compositor. 10s: B1 3,6s (acelerado) + B2 2,8s em 2 cortes + B3 3,6s; 15s+: cada bloco = 5s exatos
  function items(sec, urls, keyframes) {
    sec = Number(sec) || 15;
    var bl = blocks(sec), out = [], short = sec <= 12;
    bl.forEach(function (b, i) {
      if (!urls[i]) return;
      var base = { type: "video", url: urls[i], keyframeUrl: (keyframes && keyframes[i]) || "", cutIdx: i, dualScene: -1, sportScene: -1, nxWhip: false };
      if (b.kind === "b2") {
        var n = short ? 2 : 3, span = short ? 0.28 : 1 / 3, s0 = short ? 0.25 : 0;
        for (var k = 0; k < n; k++) {
          var a = Number((s0 + span * k).toFixed(4)), z = Number((s0 + span * (k + 1)).toFixed(4));
          out.push(Object.assign({}, base, {
            sliceStart: a, sliceEnd: Math.min(1, z), cutStyle: (k % 2 ? "person_after" : "person_mirror"), noArtTransitions: false,
            nxDur: Number(((short ? 2.8 : 5) / n).toFixed(3)),
            act: { key: "v5_b2_" + b.variant + "_" + k, editMove: B2_MOVES[(b.variant + k) % B2_MOVES.length], trans: "hardCut", role: "person_action_1", v5Kind: "b2" }
          }));
        }
      } else if (b.kind === "b1") {
        out.push(Object.assign({}, base, { sliceStart: 0, sliceEnd: 1, cutStyle: "continuous_10s", noArtTransitions: true, nxDur: short ? 3.6 : 5, act: { key: "v5_b1", editMove: "hardCut", trans: "hardCut", role: "v5_hook", v5Kind: "b1" } }));
      } else {
        out.push(Object.assign({}, base, { sliceStart: 0, sliceEnd: short ? 0.72 : 1, cutStyle: "continuous_10s", noArtTransitions: true, nxDur: short ? 3.6 : 5, act: { key: "v5_b3", editMove: "hardCut", trans: "hardCut", role: "v5_hero", v5Kind: "b3" } }));
      }
    });
    return out;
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

  // ---------------------------------------------------------------- API (o fetch autenticado vem do nexora-saas.js)
  async function api(payload, signal) {
    var res = await fetch("/api/generate", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: signal || undefined });
    var txt = await res.text(), data;
    try { data = JSON.parse(txt); } catch (e) { var er0 = new Error("Resposta inválida (HTTP " + res.status + ")"); er0.status = res.status; er0.transient = true; throw er0; }
    if (!res.ok || data.error) {
      var er = new Error(String(data.error || "HTTP " + res.status));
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
      await sleep(i < 15 ? 1000 : i < 60 ? 1600 : 2500);
    }
    throw new Error("A IA demorou além do limite.");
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

    if (!cache.token) { all("autorizando créditos V5.0..."); var run = await api({ task: "v5_start", durationSec: sec }, signal); cache.token = run.token; }
    var step = async function (name, extra) {
      var r = await api(Object.assign({ task: "v5_step", step: name, token: cache.token, theme: th }, extra || {}), signal);
      return r;
    };
    // passo de imagem (gratuito): até 2 tentativas
    var imgStep = async function (name, extra, label, idxs) {
      var last;
      for (var t = 0; t < 2; t++) {
        try {
          aborted(signal);
          (idxs || missing).forEach(function (i) { st(i, label + (t ? " (nova tentativa)" : "") + "..."); });
          var r = await step(name, extra);
          var out = await poll(r, signal, function (m) { (idxs || missing).forEach(function (i) { st(i, label + ": " + m); }); });
          if (!out || !out.imageUrl) throw new Error("sem imagem");
          return out.imageUrl;
        } catch (e) { last = e; if (fatal(e)) throw e; }
      }
      throw last;
    };
    // vídeo: semáforo de 2 simultâneos; 2 tentativas (a falha na fila estorna os créditos do job; a nova tentativa cobra de novo)
    var vidSlots = o.__sem || (o.__sem = { active: 0, q: [] });
    var acquire = function () { return new Promise(function (res) { var go = function () { vidSlots.active++; res(); }; if (vidSlots.active < 2) go(); else vidSlots.q.push(go); }); };
    var release = function () { vidSlots.active--; var n = vidSlots.q.shift(); if (n) n(); };
    var vidStep = async function (blockIdx, name, extra, label) {
      await acquire();
      try {
        var last;
        for (var t = 0; t < 2; t++) {
          try {
            aborted(signal);
            st(blockIdx, label + (t ? " (nova tentativa)" : "") + ": enviando...");
            var r = await step(name, extra);
            var out = await poll(r, signal, function (m) { st(blockIdx, label + ": " + m); });
            if (!out || !out.videoUrl) throw new Error("sem vídeo");
            return out.videoUrl;
          } catch (e) { last = e; if (fatal(e)) throw e; }
        }
        throw last;
      } finally { release(); }
    };
    var fail = function (i, e) { if (fatal(e)) throw e; st(i, "❌ " + String(e && e.message || e).slice(0, 140)); };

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
        var hookP = wantB1 ? (cache.hook ? Promise.resolve(cache.hook) : imgStep("still_hook", {}, "quadro de impacto do nicho", [b1i]).then(function (u) { return (cache.hook = u); })) : null;
        var stageP = wantB1 ? (cache.stage ? Promise.resolve(cache.stage) : imgStep("still_stage", {}, "palco do produto", [b1i]).then(function (u) { return (cache.stage = u); })) : null;
        var studioP = wantB3 ? (cache.studio ? Promise.resolve(cache.studio) : imgStep("still_studio", {}, "estúdio do hero", [b3i]).then(function (u) { return (cache.studio = u); })) : null;
        var tasks = [];
        if (wantB1) tasks.push((async function () {
          try {
            var hook = await hookP, stage = await stageP;
            if (!cache.endFrame) cache.endFrame = await compose(await urlToBlob(stage), cache.cutData, 0.40, 0.72);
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
      } catch (e) { if (fatal(e)) throw e; idxs.forEach(function (i) { st(i, "❌ " + String(e && e.message || e).slice(0, 140)); }); }
    };

    // ---- cadeias de ação (Bloco 2): T2I puro sem produto -> Kling 2.6 Pro (independentes do Hero)
    var actionChain = function (i) {
      var b = bl[i];
      return (async function () {
        try {
          var key = "act" + b.variant;
          var still = cache[key] || (cache[key] = await imgStep("still_action:" + b.variant, {}, "cena humana sem produto", [i]));
          var u = await vidStep(i, "video_b2:" + b.variant, { imageUrl: still }, "Bloco 2 (Kling 2.6 ação)");
          o.onClip(i, u, still);
        } catch (e) { fail(i, e); }
      })();
    };

    var jobs = [heroChain()];
    bl.forEach(function (b, i) { if (b.kind === "b2" && missing.indexOf(i) >= 0) jobs.push(actionChain(i)); });
    await Promise.all(jobs);
  }

  // ---------------------------------------------------------------- UI: chave liga/desliga ao lado do botão principal
  function mount() {
    if (document.getElementById("nxV5Toggle")) return;
    var anchor = document.getElementById("btnBuild");
    if (!anchor || !anchor.parentNode) return;
    var on = true; try { on = localStorage.getItem("nxV5Engine") !== "0"; } catch (e) {}
    var row = document.createElement("label");
    row.style.cssText = "display:flex;gap:8px;align-items:flex-start;margin:8px 0;font-size:12px;line-height:1.45;color:#cbd5e1;cursor:pointer;";
    row.innerHTML = '<input type="checkbox" id="nxV5Toggle" ' + (on ? "checked" : "") + ' style="margin-top:2px"> <span><b style="color:#fde047">Motor V5.0 • 3 Blocos</b> — Gancho (Kling 3.0 Pro FLF) → Prova de Uso real (Kling 2.6 Pro) → Hero blindado (FLUX.2 Edit + Kling 2.6 Pro). 10/15/20/30s, com narração, trilha, SFX e legendas.</span>';
    anchor.parentNode.insertBefore(row, anchor);
    row.querySelector("input").addEventListener("change", function (e) { try { localStorage.setItem("nxV5Engine", e.target.checked ? "1" : "0"); } catch (err) {} });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  window.NX_V5 = { enabled: enabled, blocks: blocks, items: items, generate: generate, theme: theme, actionCount: actionCount };
})();
