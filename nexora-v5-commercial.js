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

  // ---------------------------------------------------------------- plano V5.5 (espelha v5BlockCount do servidor)
  // PROIBIDO foto animada: toda cena é VÍDEO real (Kling). PRODUTO = ~60% do tempo de tela, distribuído em TODO o vídeo:
  //   Bloco 1 (impacto -> palco do produto) + clipes de AÇÃO (vídeo real, atividade distinta, 1 demonstração) + clipes de PRODUTO (plataforma premium) + Hero final (3,2s).
  // O total de clipes pagos é o mesmo da V5.4 (4/6/7/11): só foi redistribuído (custo em créditos inalterado).
  var VERSION = "V5.5.2"; // chave INTERNA de cache dos clipes/locução: NUNCA alterar (preserva os clipes salvos)
  var BUILD = "V5.7";
  // V5.7: cronometragem real de cada etapa (gargalos de API/fila/download/montagem) — sem porcentagens fictícias
  var TM = window.__nxV5Timings = window.__nxV5Timings || [];
  function tmMark(name, ms) { TM.push({ etapa: name, ms: Math.round(ms), em: new Date().toISOString().slice(11, 23) }); if (TM.length > 200) TM.shift(); }
  // V5.7.1: detecção REAL de BPM/fase por fluxo de energia + pente de batidas (80–180 BPM); retorna beats e downbeats dentro da duração do comercial
  function beatGrid(buf, totalSec) {
    if (!buf || !buf.getChannelData) return { ok: false };
    var ch = buf.getChannelData(0), sr = buf.sampleRate, hop = Math.floor(sr * 0.01), N = Math.min(Math.floor(ch.length / hop), Math.floor((totalSec + 6) * 100)), env = new Float32Array(N), i, j, flux = new Float32Array(N);
    for (i = 0; i < N; i++) { var s = 0, o = i * hop; for (j = 0; j < hop; j++) s += ch[o + j] * ch[o + j]; env[i] = Math.sqrt(s / hop); }
    var mean = 0; for (i = 1; i < N; i++) { flux[i] = Math.max(0, env[i] - env[i - 1]); mean += flux[i]; } mean /= Math.max(1, N);
    var best = { s: -1 }, scores = {}, bpm;
    function score(bp) { var P = 60 / bp, b = { s: -1, ph: 0 }, ph, k, sum, n; for (ph = 0; ph < P; ph += 0.0125) { sum = 0; n = 0; for (k = ph; k < totalSec + 4 && k * 100 + 2 < N; k += P) { var c = Math.round(k * 100); sum += Math.max(flux[c - 1] || 0, flux[c] || 0, flux[c + 1] || 0); n++; } if (n && sum / n > b.s) b = { s: sum / n, ph: ph }; } return b; }
    for (bpm = 80; bpm <= 180; bpm += 0.5) { var r = score(bpm); scores[bpm] = r; if (r.s > best.s) best = { s: r.s, ph: r.ph, bpm: bpm }; }
    if (best.bpm < 100 && scores[best.bpm * 2] && scores[best.bpm * 2].s >= best.s * 0.85) best = { s: scores[best.bpm * 2].s, ph: scores[best.bpm * 2].ph, bpm: best.bpm * 2 }; // oitava: prefere o andamento rápido
    var conf = mean > 0 ? best.s / mean : 0, P = 60 / best.bpm, beats = [], dbSum = [0, 0, 0, 0], bi = 0, t;
    for (t = best.ph; t < totalSec + 0.5; t += P, bi++) { beats.push(Number(t.toFixed(3))); var c2 = Math.round(t * 100); dbSum[bi % 4] += Math.max(flux[c2 - 1] || 0, flux[c2] || 0, flux[c2 + 1] || 0); }
    var dbPhase = dbSum.indexOf(Math.max.apply(null, dbSum)), downbeats = beats.filter(function (x, idx) { return idx % 4 === dbPhase; });
    return { ok: conf >= 1.6 && beats.length >= 4, bpm: Number(best.bpm.toFixed(1)), confidence: conf, offset: Number(best.ph.toFixed(3)), beats: beats, downbeats: downbeats };
  }
  // ---------------------------------------------------------------- V5.7.1: painel de tempos REAIS por etapa (nada fictício: relógio de parede)
  var STG_ORDER = ["Higienização", "Geração paralela", "Locução", "Mixagem", "Montagem MP4", "Exportação", "Auditoria final"], STG = {}, stgTimer = null;
  function stgFmt(ms) { var s = ms / 1000; return s < 60 ? s.toFixed(1) + "s" : Math.floor(s / 60) + "m" + ("0" + Math.round(s % 60)).slice(-2) + "s"; }
  function stgRender() {
    if (!document.body) return;
    var el = document.getElementById("nxV5TimePanel");
    if (!el) { /* v8.2: seção INTEGRADA (não flutuante) abaixo do preview/registros; recolhível; nunca sobrepõe botões/vídeo */
      el = document.createElement("div"); el.id = "nxV5TimePanel";
      el.style.cssText = "position:static;display:block;width:100%;box-sizing:border-box;margin-top:12px;background:rgba(8,12,20,.94);border:1px solid #334155;border-radius:10px;padding:8px 12px;font:11px/1.55 system-ui,sans-serif;color:#cbd5e1;cursor:pointer;overflow:hidden";
      el.title = "Tempos reais medidos (clique para recolher/expandir)"; el.setAttribute("role", "button"); el.setAttribute("aria-expanded", "true");
      el.addEventListener("click", function () { el.dataset.min = el.dataset.min === "1" ? "0" : "1"; el.setAttribute("aria-expanded", el.dataset.min === "1" ? "false" : "true"); stgRender(); });
      var st = document.getElementById("stage"), host = st && st.closest ? (st.closest(".card") || st.parentNode) : null;
      if (host && host.parentNode) host.parentNode.insertBefore(el, host.nextSibling); else document.body.appendChild(el);
      try { resumeUI(); } catch (e) {}
    }
    var now = Date.now(), run = false, h = '<b style="color:#fde047">' + (el.dataset.min === "1" ? "▸" : "▾") + ' ⏱ Tempos reais da produção</b>';
    if (el.dataset.min !== "1") {
      STG_ORDER.forEach(function (k) {
        var x = STG[k], t;
        if (!x) { h += '<div style="display:flex;justify-content:space-between;gap:10px;opacity:.45"><span>' + k + '</span><span>—</span></div>'; return; }
        t = (x.t1 || now) - x.t0; if (!x.t1) run = true;
        h += '<div style="display:flex;justify-content:space-between;gap:10px"><span>' + (x.t1 ? "✓ " : "⏳ ") + k + '</span><b style="color:' + (x.t1 ? "#86efac" : "#fbbf24") + '">' + stgFmt(t) + "</b></div>";
      });
      var pa = window.__nxV5ProgAudit || { ok: 0, bad: 0, regen: 0 }, rc = window.__nxV5Recovered || 0;
      h += '<div style="margin-top:4px;border-top:1px solid #1e293b;padding-top:3px;opacity:.85">Clipes auditados: ' + pa.ok + " ok • " + pa.bad + " reprovados • " + pa.regen + " regenerados" + (rc ? " • " + rc + " job(s) retomados" : "") + "<br>Fila fal.ai: " + ((window.__nxV5Sem && window.__nxV5Sem.limit) || "—") + " simultâneos</div>";
    }
    el.innerHTML = h;
    if (run && !stgTimer) stgTimer = setInterval(stgRender, 1000); else if (!run && stgTimer) { clearInterval(stgTimer); stgTimer = null; }
  }
  window.NX_STAGE = function (name) { STG[name] = { t0: Date.now(), t1: 0 }; stgRender(); return function () { if (STG[name] && !STG[name].t1) { STG[name].t1 = Date.now(); tmMark(name, STG[name].t1 - STG[name].t0); stgRender(); } }; };
  window.NX_STAGE_RESET = function () { try { if (window.NX_TELE_RESET) window.NX_TELE_RESET(); } catch (e) {} window.__nxMixOpts = null; window.__nxRemixLog = []; STG = {}; window.__nxV5ProgAudit = { ok: 0, bad: 0, regen: 0 }; window.__nxV5Recovered = 0; var el = document.getElementById("nxV5TimePanel"); if (el) el.remove(); };
  // ---------------------------------------------------------------- V5.7.1: persistência dos jobs da queue.fal.run (sobrevive a recarregar a página; sem custo duplicado)
  var JOBS_KEY = "nxV5Jobs";
  function jobsRead(run) { try { var j = JSON.parse(localStorage.getItem(JOBS_KEY) || "null"); if (j && j.run === run && Date.now() - (j.at || 0) < 1800000) return j; } catch (e) {} return { run: run, at: Date.now(), jobs: {} }; }
  function jobsPut(run, key, rec) { try { var j = jobsRead(run); j.at = Date.now(); if (rec) j.jobs[key] = Object.assign({}, j.jobs[key] || {}, rec); else delete j.jobs[key]; localStorage.setItem(JOBS_KEY, JSON.stringify(j)); } catch (e) {} }
  function jobsGet(run, key) { return jobsRead(run).jobs[key] || null; }
  // ---------------------------------------------------------------- V5.7.1: auditoria REAL de cada clipe assim que baixa (duração, resolução, congelamento, pele na borda)
  async function auditClip(blob, isProd) {
    var u = URL.createObjectURL(blob), issues = [], info = "";
    try {
      var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
      await new Promise(function (ok, ko) { v.onloadedmetadata = ok; v.onerror = ko; setTimeout(ko, 15000); });
      var d = v.duration, vw = v.videoWidth, vh = v.videoHeight;
      if (!isFinite(d) || d < 2) issues.push("duração inválida (" + (isFinite(d) ? d.toFixed(2) : "?") + "s)");
      if (!vw || !vh || vh < vw || Math.min(vw, vh) < 360) issues.push("resolução inválida (" + vw + "x" + vh + ")");
      if (!issues.length) {
        var fr = [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92], prev = null, mx = 0, i, j;
        for (i = 0; i < fr.length; i++) {
          await new Promise(function (ok) { v.onseeked = ok; v.currentTime = Math.min(Math.max(0.05, d * fr[i]), Math.max(0.1, d - 0.1)); setTimeout(ok, 4000); });
          var g = grayOf(v, 32, 56);
          if (prev) { var sm = 0; for (j = 0; j < g.length; j++) sm += Math.abs(g[j] - prev[j]); mx = Math.max(mx, sm / g.length); }
          prev = g;
        }
        if (mx < 1.0) issues.push("congelamento / foto estática (diferença máxima entre quadros " + mx.toFixed(2) + "/255)");
        info = vw + "x" + vh + ", " + d.toFixed(1) + "s, Δquadros " + mx.toFixed(1);
      }
      if (isProd && !issues.length && window.__nxHeroPngDataUrl) { // v5.10: fidelidade de cor do produto (consultiva — não reprova nem gasta crédito)
        try {
          var im = await new Promise(function (ok, ko) { var I = new Image(); I.onload = function () { ok(I); }; I.onerror = ko; I.src = window.__nxHeroPngDataUrl; setTimeout(ko, 5000); });
          var rc = document.createElement("canvas"); rc.width = 96; rc.height = 170; var rx = rc.getContext("2d", { willReadFrequently: true }); rx.drawImage(im, 0, 0, 96, 170);
          var ref = rx.getImageData(0, 0, 96, 170); rx.clearRect(0, 0, 96, 170); rx.drawImage(v, 0, 0, 96, 170); var fm = rx.getImageData(0, 0, 96, 170);
          var lf = labelFidelity({ data: ref.data, w: 96, h: 170 }, { data: fm.data, w: 96, h: 170 });
          window.__nxV5Fidelity = window.__nxV5Fidelity || []; window.__nxV5Fidelity.push(lf); info += (lf.score === null ? "" : ", fidelidade de cor " + lf.score + (lf.ok ? " ✓" : " ⚠ revisar o rótulo"));
        } catch (e2) { /* sem recorte decodificável: segue sem a métrica */ }
      }
      if (isProd && !issues.length && window.NX_COMMERCIAL_NAME && window.NX_OCR_ENABLED !== false && !window.__nxOcrBusy && (window.__nxV5Ocr || []).length < 3) { // OCR do rótulo em segundo plano: consultivo, nunca atrasa nem reprova o clipe
        try {
          var oc = document.createElement("canvas"); oc.width = 720; oc.height = 640; var ox = oc.getContext("2d", { willReadFrequently: true });
          ox.drawImage(v, 0, v.videoHeight * 0.22, v.videoWidth, v.videoHeight * 0.5, 0, 0, 720, 640);
          window.__nxOcrBusy = true; var exp = window.NX_COMMERCIAL_NAME;
          labelOCR(oc, exp).then(function (r) { (window.__nxV5Ocr = window.__nxV5Ocr || []).push(r); }).then(function () { window.__nxOcrBusy = false; }, function () { window.__nxOcrBusy = false; });
        } catch (e3) { window.__nxOcrBusy = false; }
      }
      if (isProd && !issues.length) { try { var hq = await grabFrames(blob, 6, 90, 160, false); var ha = handAnalyze(hq.frames, null); info += (info ? " • " : "") + "pele(heurística local): " + ha.verdict + " " + (ha.worst * 100).toFixed(1) + "% — decisão na auditoria de produto"; } catch (eh) {} }
    } catch (e) { return { ok: true, skipped: true, issues: [], info: "auditoria indisponível" }; }
    finally { URL.revokeObjectURL(u); }
    return { ok: !issues.length, issues: issues, info: info };
  }
  function pct(a, q) { if (!a.length) return 0; a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.min(a.length - 1, Math.floor(q * (a.length - 1) + 0.5))]; }
  // V5.7.1: relatório técnico com dados MEDIDOS da sessão (mediana/p95 por etapa); itens sem medição saem como "não medido" — nada é estimado
  function relatorio() {
    var by = {}; TM.forEach(function (x) { var k = x.etapa.replace(/\s*\d+$/, ""); (by[k] = by[k] || []).push(x.ms); });
    var etapas = Object.keys(by).map(function (k) { var a = by[k]; return { etapa: k, amostras: a.length, medianaMs: pct(a, 0.5), p95Ms: pct(a, 0.95), maxMs: Math.max.apply(null, a), falhas: /falha/.test(k) ? a.length : 0 }; }).sort(function (a, b) { return b.medianaMs - a.medianaMs; });
    var gs = window.__nxV5Sem || {}, last = window.__nxV5Last || {}, au = null;
    try { au = last.items ? auditPlan(last.sec, last.items) : null; } catch (e) {}
    return { build: BUILD, cacheVersion: VERSION, concorrenciaFal: gs.limit || "não iniciada", gargaloPrincipal: etapas[0] ? etapas[0].etapa : "não medido", etapas: etapas,
      planos: last.items ? last.items.length : "não medido", auditoriaPlano: au ? au.checks.map(function (c) { return (c.ok ? "OK " : "FALHA ") + c.id; }) : "não medido",
      whooshes: window.__nxV5WhooshKinds || "não medido", sfxTrack: window.__nxV5SfxTrack ? window.__nxV5SfxTrack.events.length + " eventos" : "não medido",
      tempoTotalAnteriorMin: "~15 (relato do usuário; não reproduzido aqui)", observacao: "amostras com cache/clipes reaproveitados são mais rápidas; compare só execuções equivalentes" };
  }
  function tmReport() { var by = {}; TM.forEach(function (x) { var k = x.etapa.replace(/\s*\d+$/, ""); by[k] = by[k] || { n: 0, ms: 0, max: 0 }; by[k].n++; by[k].ms += x.ms; by[k].max = Math.max(by[k].max, x.ms); }); return by; }
  var LAYOUT = 2; /* v9.0: 2 = produto protagonista (V8.8+); 1 = layout ≤ V8.7 (retomada de produções antigas usa o plano ORIGINAL do manifesto) */
  function curLayout() { var r = typeof window !== "undefined" ? window.__nxV5ResumeRun : null; return (r && r.layout) || LAYOUT; }
  /* v9.2 — LAYOUT 3 (UGC, opt-in: localStorage.nxUgcLayout="1"): clipes independentes video_ugc:0..n-1 (10 s = 5×2,0 • 12 s = 2,5×4+2,0 • 15 s = 6×2,5), cortes secos, whoosh em cada corte.
   Só para 10/12/15 s; retomada de produção antiga e layouts 1/2 permanecem intactos (o plano ORIGINAL do manifesto manda). O servidor valida o mesmo plano (ugc:i) em v5_start. */
  var FORCE_L = 0;
  function ugcOptIn() { try { return typeof localStorage !== "undefined" && localStorage.getItem("nxUgcLayout") === "1"; } catch (e) { return false; } }
  function ugcAllowed(sec) { sec = Number(sec) || 15; return sec <= 12.5 || (sec >= 13 && sec <= 17); }
  function ugcDurs(sec) { sec = Number(sec) || 15; return sec <= 10.5 ? [2, 2, 2, 2, 2] : sec <= 12.5 ? [2.5, 2.5, 2.5, 2.5, 2] : [2.5, 2.5, 2.5, 2.5, 2.5, 2.5]; }
  function ugcTotal(sec) { return ugcDurs(sec).reduce(function (a, b) { return a + b; }, 0); }
  function layoutFor(sec) {
    if (FORCE_L) return FORCE_L;
    var r = typeof window !== "undefined" ? window.__nxV5ResumeRun : null;
    if (r) return r.layout || LAYOUT; /* retomada: sempre o plano original */
    return ugcOptIn() && ugcAllowed(sec) ? 3 : LAYOUT;
  }
  var UGC_ROLES = ["gancho", "prova", "closeup", "objecao", "fechamento", "fechamento"];
  var UGC_LABELS = ["Gancho (ação imediata)", "Prova visual", "Close-up de qualidade", "Quebra de objeção / unboxing", "Fechamento dinâmico (hero)", "Fechamento dinâmico (2º hero)"];
  function ugcBlocks(sec) { return ugcDurs(sec).map(function (_, i) { return { kind: "ugc", variant: i, role: UGC_ROLES[Math.min(i, 5)], label: "Cena " + (i + 1) + " • " + UGC_LABELS[Math.min(i, 5)] + " (Kling 2.6 Pro, clipe independente)" }; }); }
  function productCountL(sec, l) { sec = Number(sec) || 15; return Number(l) === 1 ? (sec <= 12 ? 1 : sec <= 17 ? 2 : sec <= 24 ? 3 : 4) : (sec <= 12 ? 2 : sec <= 24 ? 4 : 6); }
  function productCount(sec) { return productCountL(sec, curLayout()); }
  function layoutOfPlan(sec, plano, jobSteps) { /* plano: ["b1:0","bp:0",...] do manifesto; sem plano, deduz pelos passos já concluídos; padrão 2 */
    var tot = (Number(sec) || 15) <= 12 ? 4 : (Number(sec) || 15) <= 24 ? 7 : 11, a = 0, p = 0, i, l;
    if (plano && plano.length && plano.every(function (x) { return /^ugc:\d+$/.test(String(x)); })) return plano.length === ugcDurs(sec).length ? 3 : 0;
    if (!plano && (jobSteps || []).some(function (st0) { return /^video_ugc:\d+$/.test(st0); })) return 3;
    if (plano && plano.length) { plano.forEach(function (x) { var k = String(x).split(":")[0]; if (k === "b2") a++; else if (k === "bp") p++; }); for (i = 0, l = [2, 1]; i < 2; i++) if (productCountL(sec, l[i]) === p && tot - p === a) return l[i]; return 0; }
    (jobSteps || []).forEach(function (st) { var m = /^video_(b2|bp):(\d+)$/.exec(st); if (!m) return; var n = Number(m[2]); if (m[1] === "b2" && n >= tot - productCountL(sec, 2)) a = 1; if (m[1] === "bp" && n >= productCountL(sec, 1)) p = 1; });
    return a ? 1 : 2;
  } /* v8.8: produto protagonista (15 s: 4 apresentações premium + 1 demo + 2 personagens; total de clipes pagos inalterado) */
  function totalClips(sec) { sec = Number(sec) || 15; return sec <= 12 ? 4 : sec <= 17 ? 7 : sec <= 24 ? 7 : 11; } /* v6.5: 15 s = 9 cenas independentes (gancho + 5 ação + 2 produto + Hero) */
  function actionCount(sec) { return totalClips(sec) - productCount(sec); } // clipes de ação (b2)
  function demoVariant(sec) { return Math.floor(actionCount(sec) / 2); } // mesma regra do servidor: 1 cena de demonstração real por comercial
  function stillCount() { return 0; }
  function blocks(sec) {
    if (layoutFor(sec) === 3) return ugcBlocks(sec);
    var n = actionCount(sec), P = productCount(sec), out = [{ kind: "b1", variant: 0, label: "Bloco 1 • Gancho & Palco do Produto (Kling 3.0 Pro FLF)" }], pi = 0, ai = 0, k, i, after = {};
    var mkB2 = function (v) { return { kind: "b2", variant: v, demo: v === demoVariant(sec), label: "Bloco 2." + (v + 1) + (v === demoVariant(sec) ? " • Demonstração real de uso (Kling 2.6 Pro)" : " • Cena " + (v + 1) + " com o produto (Kling 2.6 Pro)") }; };
    var mkBp = function (v) { return { kind: "bp", variant: v, label: "Produto " + (v + 1) + " • Plataforma premium (Kling 2.6 Pro)" }; };
    if (curLayout() === 1) { for (k = 0; k < P; k++) after[Math.ceil((k + 1) * n / (P + 1)) - 1] = k; for (i = 0; i < n; i++) { out.push(mkB2(i)); if (after[i] !== undefined) out.push(mkBp(after[i])); } }
    else while (pi < P || ai < n) { if (pi < P && (pi <= ai || ai >= n)) out.push(mkBp(pi++)); else out.push(mkB2(ai++)); } /* layout 2: produto e ação intercalados (produto primeiro) */
    out.push({ kind: "b3", variant: 0, label: "Bloco 3 • Hero Superstar (FLUX.2 Edit + Kling 2.6 Pro)" });
    return out;
  }
  function planRange(sec) { var f = (Number(sec) || 15) / 15; return { min: Math.round(12 * f), max: Math.round(16 * f) }; } /* v6.5: meta 12–16 planos em 15 s */
  var PRODUCT_TARGET = 0.78, PRODUCT_TARGET_L1 = 0.62; /* v8.8: 75–85% do tempo com produto (hero + b1 produto + apresentações + demo) */
  function timeline(sec) {
    sec = Number(sec) || 15;
    var short = sec <= 12, hero = short ? 3.0 : 3.2, b1 = short ? 3.8 : 4.6, n = actionCount(sec), P = productCount(sec), k1 = 4;
    // V5.9: ABERTURA COM O PRODUTO — o 1º plano é um "teaser" do palco (fatia final do clipe do Bloco 1, produto já em cena) de 0,9–1,0 s (< 1,2 s); depois vêm 1 plano de impacto e 2 planos do produto no palco
    var teaser = short ? 0.9 : 1.0, b1prod = Number((b1 * 0.5).toFixed(2)), b1prodAll = b1prod + teaser, bpTotal = Math.max(P * 0.9, sec * (curLayout() === 1 ? PRODUCT_TARGET_L1 : PRODUCT_TARGET) - hero - b1prodAll), bpDur = bpTotal / P;
    var per = (sec - hero - b1 - bpTotal) / n;
    var pcs = [], c = Math.max(1, Math.min(3, Math.floor(per / 0.7))), i;
    // V5.6: microcortes — cada clipe de ação (exceto a demonstração, contínua) vira 2 planos de >= ~0,5s sincronizados à batida de 140 BPM
    for (i = 0; i < n; i++) pcs.push(i === demoVariant(sec) ? 1 : Math.max(c, per / 2 >= 0.5 ? 2 : 1));
    var bpc = bpDur >= 1.2 ? Math.max(2, Math.round(bpDur / 1.2)) : 1;
    // garante a faixa de planos do ritmo V5.6 (14–18 em 15s, proporcional): reparte microcortes extras sem plano < ~0,45s
    var rgT = planRange(sec), tot = function () { return k1 + pcs.reduce(function (x, y) { return x + y; }, 0) + P * bpc + 1; }, guard = 0;
    while (tot() < rgT.min && guard++ < 40) {
      var bi = -1, bd = 0; pcs.forEach(function (v, j) { if (j !== demoVariant(sec) && per / (v + 1) >= 0.45 && per / v > bd) { bd = per / v; bi = j; } });
      if (bi >= 0) { pcs[bi]++; continue; }
      if (bpDur / (bpc + 1) >= 0.4) { bpc++; continue; }
      var di = demoVariant(sec); if (di < pcs.length && per / (pcs[di] + 1) >= 0.45) { pcs[di]++; continue; }
      break;
    }
    return { sec: sec, hero: hero, b1: b1, b1prod: b1prod, teaser: teaser, n: n, P: P, S: 0, per: per, pcs: pcs, pc: pcs[0], k1: k1, bpDur: bpDur, bpTotal: bpTotal, bpc: bpc };
  }
  // zoom: produto SEMPRE 1.04x–1.08x (nunca corta a embalagem); aproximação macro do rótulo 1.04x→1.15x (+8–15%); planos de ação: zoom de acompanhamento + micro-zoom de impacto (5–12% em 0,10–0,25s) em cada corte.
  var B1_Z = [[1.07, 1.00], [1.00, 1.05], [1.06, 1.02], [1.04, 1.08]];
  var B1_PZ = [[1.04, 1.065], [1.045, 1.07]]; // v7.8 ZOOM TIPO B (apresentação): 2–3% progressivo, suave
  var B2_Z = [[1.10, 1.02], [1.02, 1.08], [1.12, 1.04], [1.03, 1.10], [1.09, 1.01]];
  var PUNCH_AMT = [0.05, 0.08, 0.12, 0.06, 0.10, 0.07], PUNCH_DUR = [0.10, 0.15, 0.25, 0.20, 0.12, 0.18];
  // v7.4: TODO plano começa com zoom de entrada. Corte principal (início de cada cena/clipe): 5–12% (produto em destaque limitado a 8% para nunca cortar rótulo/tampa); microcorte (corte dentro da mesma cena): 2–4% (sem fadiga visual); duração 3–8 quadros (0,10–0,27 s).
  var MICRO_AMT = [0.02, 0.03, 0.04];
  function entryPunch(n, dur, isProduct, isMain) {
    if (!isMain && dur < 1.5) return { amt: MICRO_AMT[n % MICRO_AMT.length], dur: PUNCH_DUR[n % PUNCH_DUR.length], micro: true };
    var a = PUNCH_AMT[n % PUNCH_AMT.length]; if (isProduct) a = Math.min(a, 0.05 + (n % 3) * 0.01); // v7.8 (5–7%): TIPO A (transição, 5–12%) nas ações; entrada de apresentação luxuosa ≤ 5%
    return { amt: a, dur: PUNCH_DUR[n % PUNCH_DUR.length], micro: false };
  }
  // tipos de whoosh (índices do compositor): 0 rápido • 1 grave • 2 metálico • 3 ascendente • 4 reverso • 5 descendente
  var DEMO_USE_SFX = { powder: [["pour", 0.05], ["shake", 0.55]], capsule: [["pour", 0.05], ["tap", 0.6]], liquid: [["pour", 0.05]], cream: [["tap", 0.1]], device: [["tap", 0.1], ["tap", 0.5]], apparel: [["tap", 0.2]], tool: [["tap", 0.1], ["tap", 0.5]], food: [["tap", 0.1], ["pour", 0.5]], pet: [["pour", 0.1]], generic: [["tap", 0.2]] };
  // ===== v8.6 — HOLLYWOOD TRANSITION ENGINE (12 estratégias) + TIMELINE ÚNICA DE CORTES (usada pela imagem E pelo áudio) =====
  // Cada corte recebe UMA transição (mv.tr) escolhida por nicho/energia/enquadramento/tipo de plano, sem repetir seguidamente. A MESMA decisão define o efeito visual (cameraAt) e o som (nível de whoosh,
  // impacto grave): nem todo corte tem whoosh; hard cut / match cut / corte por movimento são silenciosos. Efeito digital NÃO conta como plano independente.
  // frames: janela da transição (3–9 quadros a 30 fps); w: nível do whoosh (0 = sem whoosh); k: timbre (índice WHOOSH_NAMES); prod: permitido em plano de produto (cenário travado)
  var TR_LIB = {
    punch_in: { nome: "Punch Zoom In", f: [3, 5], w: 0.55, k: 0, prod: true },
    punch_out: { nome: "Punch Zoom Out", f: [4, 7], w: 0.5, k: 5, prod: true },
    whip_h: { nome: "Whip Pan lateral", f: [4, 8], w: 0.95, k: 6, prod: true },
    whip_v: { nome: "Whip Pan vertical", f: [4, 8], w: 0.85, k: 3, prod: true },
    motion_blur: { nome: "Motion Blur Transition", f: [5, 9], w: 0.8, k: 2, prod: true },
    speed_ramp: { nome: "Speed Ramp", f: [6, 9], w: 0.75, k: 7, prod: true },
    match_cut: { nome: "Match Cut", f: [0, 0], w: 0, k: 0, prod: true },
    light_sweep: { nome: "Light Sweep discreto", f: [6, 9], w: 0.55, k: 4, prod: true },
    macro_reveal: { nome: "Macro Reveal", f: [5, 8], w: 0.7, k: 2, prod: true },
    cut_on_motion: { nome: "Corte por movimento", f: [3, 6], w: 0, k: 0, prod: false },
    beat_cut: { nome: "Corte sincronizado com batida", f: [3, 4], w: 0.55, k: 0, prod: true },
    hard_cut: { nome: "Hard Cut cinematográfico", f: [0, 0], w: 0, k: 0, prod: true }
  };
  var TR_ENERGY = { sport: 1, tech: 0.9, auto: 0.9, tools: 0.8, outdoor: 0.8, food: 0.6, appliance: 0.6, kids: 0.6, pet: 0.6, home: 0.4, fashion: 0.4, beauty: 0.3, luxury: 0.25, generic: 0.6 };
  function trHash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function assignTransitions(out, sec, th) {
    th = th || "generic"; var en = TR_ENERGY[th] === undefined ? 0.6 : TR_ENERGY[th], seed = trHash(sec + "|" + th + "|" + (out.length ? out[0].url || "" : "")), hist = [], t = 0, lastW = -9, nW = 0, fr = 0;
    out.forEach(function (it, k) {
      var mv = it.v5Move || (it.v5Move = {}), a = it.act || (it.act = {}), prev = out[k - 1], newClip = !prev || prev.cutIdx !== it.cutIdx, kindChg = !prev || prev.act.v5Kind !== a.v5Kind, isLast = k === out.length - 1, pool;
      if (k === 0) pool = ["hard_cut"];
      // v8.8: a janela de transição (3–9 quadros) é SEPARADA do movimento independente do plano: o efeito vale na entrada e o cenário só trava depois dela
      else if (a.product && mv.macro) pool = en >= 0.7 ? ["macro_reveal", "motion_blur", "light_sweep"] : ["macro_reveal", "light_sweep", "punch_in"];
      else if (a.product) pool = en >= 0.7 ? ["whip_h", "motion_blur", "punch_in", "match_cut", "speed_ramp", "light_sweep", "beat_cut", "whip_v"] : ["match_cut", "light_sweep", "punch_in", "beat_cut", "punch_out", "motion_blur", "hard_cut"];
      else if (newClip) pool = en >= 0.7 ? ["whip_h", "whip_v", "motion_blur", "punch_out", "speed_ramp", "hard_cut"] : en >= 0.4 ? ["whip_h", "punch_out", "light_sweep", "motion_blur", "hard_cut"] : ["light_sweep", "punch_out", "whip_h", "match_cut", "hard_cut"];
      else pool = en >= 0.7 ? ["punch_in", "cut_on_motion", "beat_cut", "hard_cut", "match_cut", "punch_out"] : ["punch_in", "beat_cut", "match_cut", "hard_cut", "cut_on_motion"];
      var cand = pool.filter(function (x) { return x !== hist[hist.length - 1] && x !== hist[hist.length - 2]; }); if (!cand.length) cand = pool.filter(function (x) { return x !== hist[hist.length - 1]; }); if (!cand.length) cand = pool;
      var id = cand[(seed + k * 7919) % cand.length], L = TR_LIB[id], frames = L.f[1] ? L.f[0] + ((seed >>> 3) + k) % (L.f[1] - L.f[0] + 1) : 0, dir = ((seed >>> 5) + k) % 2 ? -1 : 1;
      var cutF = Math.round(t * 30), cutT = cutF / 30, w = L.w, impact = k === 0 || (kindChg && !a.product) || isLast;
      if (w > 0 && cutT - lastW < 0.85) w = 0; // intervalo mínimo sem whoosh (respiro) — evita som contínuo
      if (w > 0) { lastW = cutT; nW++; }
      var tr = { id: id, nome: L.nome, frames: frames, dur: frames / 30, dir: dir, amt: id === "punch_in" ? 0.04 : 0.06, quadro: cutF, t: Number(cutT.toFixed(4)) };
      mv.tr = tr; if (id === "whip_h") mv.whip = { dir: dir, dur: Math.max(0.12, frames / 30) }; else if (id !== "whip_h" && mv.whip && k > 0 && !a.product) mv.whip = null;
      if (id === "speed_ramp") mv.ramp = true;
      a.whooshLevel = Number(w.toFixed(2)); a.sfxKind = L.k; a.impact = Boolean(impact); a.transitionId = id;
      hist.push(id); t += it.nxDur || 0;
    });
    return out;
  }
  // timeline única: UMA lista de eventos (transição, quadro do corte, whoosh, impacto) lida pela renderização visual E pela mixagem de áudio
  function cueTimeline(segments) {
    var ev = [], last = -9; (segments || []).forEach(function (sg, idx) {
      var mv = (sg && sg.v5Move) || {}, a = (sg && sg.act) || {}, tr = mv.tr || { id: "hard_cut", frames: 0 }, start = idx === 0 ? 0 : Math.round(Number(sg.start || 0) * 30) / 30, lvl = typeof a.whooshLevel === "number" ? a.whooshLevel : 1;
      var e = { idx: idx, t: Number(start.toFixed(4)), quadro: Math.round(start * 30), transicao: tr.id, frames: tr.frames || 0, whoosh: lvl > 0 ? { nivel: lvl, kind: typeof a.sfxKind === "number" ? a.sfxKind : 0, dur: WH_DUR[(typeof a.sfxKind === "number" ? a.sfxKind : 0) % 8] } : null, impacto: typeof a.impact === "boolean" ? a.impact : idx === 0, pan: mv.pan < 0 ? -1 : 1 };
      if (e.whoosh && e.t - last < 0.5 && idx > 0) e.whoosh = null; if (e.whoosh) last = e.t; ev.push(e);
    });
    return ev;
  }
  function whooshStats(ev, total) { var w = ev.filter(function (e) { return e.whoosh; }), cov = w.reduce(function (s, e) { return s + e.whoosh.dur; }, 0), gaps = []; for (var i = 1; i < w.length; i++) gaps.push(w[i].t - w[i - 1].t); return { whooshes: w.length, cortes: ev.length, impactos: ev.filter(function (e) { return e.impacto; }).length, coberturaS: Number(cov.toFixed(2)), coberturaFracao: Number((cov / Math.max(1, total || 1)).toFixed(3)), menorIntervaloS: gaps.length ? Number(Math.min.apply(null, gaps).toFixed(2)) : null, transicoesDistintas: Object.keys(ev.reduce(function (m, e) { m[e.transicao] = 1; return m; }, {})).length }; }
  // ===== v8.7 — SCRIPT-TO-SCENE SYNC + PRODUCT SUPERSTAR (edição sobre os clipes existentes; 0 chamadas pagas) =====
  // Usa os timestamps REAIS da narração (chunks de palavras): (1) alinha os cortes às fronteiras de frase/palavra (±0,4 s); (2) audita a correspondência semântica fala × cena e reordena
  // planos compatíveis (nunca o 1º nem o hero final); (3) eleva a presença do produto redistribuindo duração (±30%) sem criar plano novo; (4) lista o que exigiria NOVA cena (nada é gerado aqui).
  function spTagWord(t) {
    t = String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (/sacolinha|clique|garanta|compre|chame|acesse|escolha/.test(t)) return "hero";
    if (/prepar|misture|dose|colher|shaker|aplic|funciona|ligue|encaixe|pratica|medida/.test(t)) return "demo";
    if (/composicao|ingrediente|tabela|acabamento|detalhe|material|costura|textura|tecnologia|sensor|formula|puro|concentrad/.test(t)) return "macro";
    if (/embalagem|pote|lacre|rotulo|frasco|caixa|selo|produto/.test(t)) return "produto";
    return "";
  }
  function spItemTag(it) { var a = it.act || {}, mv = it.v5Move || {}; return a.heroFinal ? "hero" : mv.macro ? "macro" : a.demo ? "demo" : a.product ? "produto" : "pessoa"; }
  function spCompat(exp, tag) { if (!exp) return true; if (exp === "hero") return tag === "hero"; if (exp === "demo") return tag === "demo"; if (exp === "macro") return tag === "macro" || tag === "produto"; return tag === "produto" || tag === "macro" || tag === "hero"; }
  function spExpected(words, a, b) { var tags = {}; words.forEach(function (w) { if (w.s >= a - 0.02 && w.s < b) { var g = spTagWord(w.t); if (g) tags[g] = 1; } }); return tags.hero ? "hero" : tags.demo ? "demo" : tags.macro ? "macro" : tags.produto ? "produto" : ""; }
  function spShare(items, sec) { var p = 0; items.forEach(function (x) { if (x.act && x.act.product) p += x.nxDur || 0; }); return p / Math.max(0.1, sec); }
  function scriptSync(chunks, items, sec, opt) {
    opt = opt || {}; var words = (chunks || []).filter(function (c) { return c && Array.isArray(c.timestamp) && isFinite(c.timestamp[0]); }).map(function (c) { return { t: String(c.text || ""), s: Number(c.timestamp[0]), e: Number(c.timestamp[1]) || Number(c.timestamp[0]) }; });
    var rep = { palavras: words.length, aplicado: false, cortesAlinhados: 0, trocas: 0, divergenciasAntes: 0, divergenciasDepois: 0, produtoAntes: 0, produtoDepois: 0, novaCena: [] };
    if (!words.length || !items || items.length < 3) return rep;
    var starts = function () { var t = 0; return items.map(function (x) { var s = t; t += x.nxDur || 0; return s; }); };
    var bounds = []; words.forEach(function (w, i) { var pv = words[i - 1]; if (i === 0 || /[.!?,;:]$/.test(pv.t.trim()) || w.s - pv.e > 0.15) bounds.push(w.s); });
    var mism = function () { var st = starts(), out = []; items.forEach(function (x, i) { var a = st[i], b = a + (x.nxDur || 0), ex = spExpected(words, a, b), tg = spItemTag(x); if (!spCompat(ex, tg)) out.push({ i: i, t: Number(a.toFixed(2)), esperado: ex, mostrado: tg }); }); return out; };
    rep.divergenciasAntes = mism().length; rep.produtoAntes = Number(spShare(items, sec).toFixed(3));
    // (2) reordena planos compatíveis (mantém duração por slot; nunca o 1º nem o último)
    var swaps = 0; for (var pass = 0; pass < 6 && swaps < 4; pass++) {
      var ms = mism().filter(function (m) { return m.i > 0 && m.i < items.length - 1 && !(items[m.i].act || {}).heroFinal; }), did = false, st0 = starts();
      for (var q = 0; q < ms.length && !did; q++) {
        var m = ms[q];
        for (var j = 1; j < items.length - 1 && !did; j++) {
          if (j === m.i || (items[j].act || {}).heroFinal || items[j].cutIdx === items[m.i].cutIdx) continue;
          var tj = spItemTag(items[j]), exj = spExpected(words, st0[j], st0[j] + (items[j].nxDur || 0));
          if (spCompat(m.esperado, tj) && spCompat(exj, spItemTag(items[m.i]))) { var di = items[m.i].nxDur, dj = items[j].nxDur, tmp = items[m.i]; items[m.i] = items[j]; items[j] = tmp; items[m.i].nxDur = di; items[j].nxDur = dj; swaps++; did = true; }
        }
      }
      if (!did) break;
    }
    rep.trocas = swaps;
    // (1) cortes nas fronteiras de frase
    var st = starts(), cuts = st.slice(1), newC = [], prev = 0, minD = 0.45;
    cuts.forEach(function (c, k) { var best = c, bd = 0.4; bounds.forEach(function (b) { if (Math.abs(b - c) < bd) { bd = Math.abs(b - c); best = b; } }); if (best - prev < minD) best = c; if (best - prev < minD) best = prev + minD; if (best !== c && Math.abs(best - c) <= 0.4) rep.cortesAlinhados++; newC.push(best); prev = best; });
    var ok = newC.every(function (c, k) { return c < sec - minD && (k === 0 || c - newC[k - 1] >= minD - 1e-9); });
    if (ok) { var pt = 0; items.forEach(function (x, i) { var e = i < newC.length ? newC[i] : sec; x.nxDur = Number((e - pt).toFixed(4)); pt = e; }); }
    // (3) produto protagonista: redistribui até ±30% da duração
    var share = spShare(items, sec), target = Math.max(opt.targetShare || 0.72, Math.min(0.8, rep.produtoAntes || 0)); /* v8.8: o sincronismo nunca reduz a presença do produto */
    if (share < target) {
      var need = (target - share) * sec, pool = 0; items.forEach(function (x, i) { if (!(x.act && x.act.product) && i > 0) { var give = Math.max(0, (x.nxDur || 0) - Math.max(0.55, 0.7 * (x.nxDur || 0))); pool += give; } });
      var take = Math.min(need, pool), prods = items.filter(function (x) { return x.act && x.act.product; }), cap = prods.reduce(function (s, x) { return s + 0.3 * (x.nxDur || 0); }, 0); take = Math.min(take, cap);
      if (take > 0.05 && pool > 0) { items.forEach(function (x, i) { if (!(x.act && x.act.product) && i > 0) { var give = Math.max(0, (x.nxDur || 0) - Math.max(0.55, 0.7 * (x.nxDur || 0))); x.nxDur = Number(((x.nxDur || 0) - give * take / pool).toFixed(4)); } }); prods.forEach(function (x) { x.nxDur = Number(((x.nxDur || 0) + 0.3 * (x.nxDur || 0) * take / cap).toFixed(4)); }); }
    }
    var tot = items.reduce(function (s, x) { return s + (x.nxDur || 0); }, 0); if (Math.abs(tot - sec) > 1e-3) { var k2 = sec / tot; items.forEach(function (x) { x.nxDur = Number((x.nxDur * k2).toFixed(4)); }); }
    try { assignTransitions(items, sec, opt.theme || theme()); } catch (e) {}
    var left = mism(); rep.divergenciasDepois = left.length; rep.produtoDepois = Number(spShare(items, sec).toFixed(3)); rep.novaCena = left.map(function (m) { return { t: m.t, falado: m.esperado, mostrado: m.mostrado, acao: "exigiria nova cena (nenhuma foi gerada)" }; });
    rep.aplicado = true; rep.fronteiras = bounds.length; return rep;
  }
  /* v9.2 — itens do layout 3: 1 plano por clipe independente (janela inicial dur/5 do clipe de 5 s), corte seco, whoosh em TODO corte (timbres alternados), zoom de entrada 5–12%, movimento contínuo até o último quadro (sem 'settle'). act.product=false: o compositor trata como vídeo (cenário NÃO travado), preservando o movimento real do clipe. */
  function ugcItems(sec, urls, keyframes) {
    var bl = ugcBlocks(sec), d = ugcDurs(sec), out = [], n = bl.length, Z = [[1.06, 1.00], [1.00, 1.04], [1.04, 1.08], [1.07, 1.02], [1.00, 1.05], [1.02, 1.07]], SFX = [0, 1, 2, 3, 0, 2];
    bl.forEach(function (b, i) {
      if (!urls[i]) return;
      var dur = d[i], mv = { z0: Z[i % 6][0], z1: Z[i % 6][1], pan: (i % 2 ? -1 : 1) * 10 };
      mv.punch = entryPunch(i, dur, false, true);
      out.push({ type: "video", url: urls[i], keyframeUrl: (keyframes && keyframes[i]) || "", cutIdx: i, dualScene: -1, sportScene: -1, nxWhip: false, cutStyle: "hard_cut_ugc", noArtTransitions: true,
        sliceStart: 0, sliceEnd: Number((dur / 5).toFixed(4)), nxDur: Number(dur.toFixed(3)), v5Move: mv,
        act: { key: "v5_ugc_" + i, editMove: "hardCut", trans: "hardCut", role: "v5_ugc", v5Kind: "ugc", ugcRole: b.role, sfxKind: SFX[i % 6], whooshLevel: i === 0 ? 0 : 1, heroFinal: i === n - 1, product: false } });
    });
    window.__nxV5Last = { sec: sec, items: out, urls: urls.slice(), keyframes: (keyframes || []).slice() };
    return out;
  }
  function items(sec, urls, keyframes) {
    sec = Number(sec) || 15;
    if (layoutFor(sec) === 3) return ugcItems(sec, urls, keyframes);
    var bl = blocks(sec), tl = timeline(sec), out = [], pn = 0, lastSign = 1, dk = demoKey(), prevKind = "";
    bl.forEach(function (b, i) {
      if (!urls[i]) return;
      var base = { type: "video", url: urls[i], keyframeUrl: (keyframes && keyframes[i]) || "", cutIdx: i, dualScene: -1, sportScene: -1, nxWhip: false, cutStyle: "continuous_10s", noArtTransitions: true };
      var mk = function (k, dur, sa, sz, z, pan, extra, punch, mvx) {
        var mv = Object.assign({ z0: z[0], z1: z[1], pan: pan }, mvx || {});
        mv.punch = entryPunch(pn, dur, !!(extra && extra.product), k === 0); // v7.4: zoom de entrada em TODO plano (o parâmetro `punch` antigo deixou de limitar)
        if (extra && extra.product) { mv.anchorY = TARGET_BASE; mv.pres = true; mv.rot = (pn % 2 ? -1 : 1) * (1.2 + (pn % 3) * 0.6); } // v7.8: TIPO B + giro suave (1,2–2,4°)
        pn++; lastSign = pan < 0 ? -1 : 1;
        var first = k === 0, sfxKind;
        if (mv.whip) sfxKind = 6; // whip pan: whoosh lateral panorâmico
        else if (mv.ramp && !first) sfxKind = 7; // speed ramp: whoosh acelerado
        else if (!first) sfxKind = (mv.macro ? 2 : 0); // cortes dentro do mesmo clipe: whoosh rápido (ou metálico no macro)
        else if (b.kind === "bp") sfxKind = 3; // entra o produto: ascendente
        else if (b.kind === "b3") sfxKind = 4; // hero final: reverso
        else if (b.kind === "b2" && prevKind === "bp") sfxKind = 5; // sai do produto para a ação: descendente
        else if (b.kind === "b2") sfxKind = 1; // vira para a ação: grave
        else sfxKind = 2;
        out.push(Object.assign({}, base, {
          sliceStart: Number(sa.toFixed(4)), sliceEnd: Number(Math.min(1, sz).toFixed(4)), nxDur: Number(dur.toFixed(3)), v5Move: mv,
          act: Object.assign({ key: "v5_" + b.kind + "_" + b.variant + "_" + k, editMove: "hardCut", trans: "hardCut", role: "v5_" + b.kind, v5Kind: b.kind, sfxKind: sfxKind }, extra || {})
        }));
      };
      if (b.kind === "b1") {
        // 4 planos em 4,6s: 2 de impacto (energia) + 2 do produto no palco (>= 2,7s de produto); fatias do clipe: 1ª metade = gancho, 2ª metade = palco
        // V5.9: [teaser do produto 0–1,0s] + [impacto] + 2 planos do produto no palco. Fatias do clipe: impacto = início; produto = meio→3/4; teaser = fim (palco assentado com o produto), sem sobreposição
        var hookDur = tl.b1 - tl.b1prod - tl.teaser, prodDur = tl.b1prod / 2, s0 = tl.sec <= 12 ? 0.12 : 0, s1 = tl.sec <= 12 ? 0.96 : 1, mid = s0 + (s1 - s0) * 0.62, midEnd = s0 + (s1 - s0) * 0.84, tz0 = s0 + (s1 - s0) * 0.86, tz1 = s1 - (s1 - s0) * 0.01, k; /* v8.5.1: gancho = início do clipe (0–~28%), produto/teaser só depois do morph FLF (≥62%): nunca exibe a fusão rosto+embalagem */
        mk(0, tl.teaser, tz0, tz1, [1.04, 1.065], 20, { product: true, b1Product: true, b1Teaser: true }, false);
        mk(1, hookDur, s0, s0 + (s1 - s0) * 0.25, B1_Z[0], -10, null, true);
        for (k = 0; k < 2; k++) mk(2 + k, prodDur, mid + (midEnd - mid) * k / 2, mid + (midEnd - mid) * (k + 1) / 2, B1_PZ[k], (k % 2 ? 20 : -20), { product: true, b1Product: true }, k === 0);
      } else if (b.kind === "b2") {
        var pc = tl.pcs[b.variant] || 1, dp = tl.per / pc, span = dp / 5, st = 0.05 + ((b.variant % 3) * 0.03);
        for (var j = 0; j < pc; j++) {
          var ex = b.demo ? { demo: true, demoKey: dk, useSfx: (DEMO_USE_SFX[dk] || DEMO_USE_SFX.generic) } : null;
          mk(j, dp, st + span * j, st + span * (j + 1), B2_Z[(b.variant + j) % B2_Z.length], ((j + b.variant) % 2 ? -14 : 14), ex, true, j === 0 && b.variant % 2 === 0 ? { ramp: true } : null);
        }
      } else if (b.kind === "bp") {
        // clipe de PRODUTO: planos alternam órbita (zoom 4–8% + deslocamento lateral 3–5%) e macro do rótulo (+8–15%); whip-pan de entrada
        var dpp = tl.bpDur / tl.bpc, spanp = dpp / 5, stp = 0.08 + (b.variant % 2) * 0.1, jj;
        for (jj = 0; jj < tl.bpc; jj++) {
          var macro = tl.bpc > 1 ? ((jj + b.variant) % 2 === 1) : (b.variant % 2 === 1); /* v8.8: com 1 plano por clipe, apresentações alternam órbita × macro (composições distintas) */
          mk(jj, dpp, stp + spanp * jj, stp + spanp * (jj + 1), macro ? [1.04, 1.12] : [1.03, 1.06], macro ? -lastSign * 12 : -lastSign * 22, /* v8.4: órbita de produto = zoom 3–6% + deslocamento lateral ~4,1% do quadro (±22 px em 1080) */
            { product: true, bpMove: macro ? "macro" : "orbit", useSfx: macro ? [["tap", 0.35]] : null },
            jj > 0, Object.assign(macro ? { macro: true, ramp: true } : {}, jj === 0 && b.variant % 2 === 0 ? { whip: { dir: (b.variant % 4 ? -1 : 1), dur: 0.18 } } : {}));
        }
      } else {
        // Hero: zoom progressivo 4%→8% + deslocamento lateral de ~3,7% do quadro (±20px em 1080), alternando o lado do plano anterior; estabiliza no final; margem lateral >= 2% (z>=1.04)
        mk(0, tl.hero, 1 - tl.hero / 5, 1, [1.03, 1.06], -lastSign * 24, /* v8.4: hero = zoom 3–6% + deslocamento lateral ~4,4% do quadro (±24 px em 1080) */ { heroFinal: true, product: true }, false, { settle: true });
      }
      prevKind = b.kind;
    });
    try { assignTransitions(out, sec, theme()); } catch (e) {}
    window.__nxV5Last = { sec: sec, items: out, urls: urls.slice(), keyframes: (keyframes || []).slice() };
    return out;
  }
  // tipo de demonstração real por categoria do produto (allowlist do servidor): pó/cápsula/líquido/creme/dispositivo/vestuário/ferramenta/alimento/pet/genérico
  function demoKey() {
    var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || "") : ""; };
    var t = (g("inlineProductName") + " " + g("productDetailHint")).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    if (/\b(creatina|whey|proteina|pre.?treino|bcaa|albumina|hipercalorico|po\b|em po|pozinho|colageno em po|glutamina|massa)\b/.test(t)) return "powder";
    if (/\b(capsula|capsulas|comprimido|vitamina|omega|cafeina|termogenic|multivitaminico|gummy|goma)\b/.test(t)) return "capsule";
    if (/\b(suco|bebida|isotonico|agua|energetico|cha|garrafa|squeeze)\b/.test(t)) return "liquid";
    if (/\b(creme|serum|hidratante|batom|perfume|body.?splash|colonia|maquiagem|esmalte|shampoo|condicionador|skincare|protetor solar|gel|locao)\b/.test(t)) return "cream";
    if (/\b(fone|bluetooth|carregador|cabo|smartwatch|celular|gamer|mouse|teclado|camera|caixa de som|notebook|tablet|eletronic|lanterna)\b/.test(t)) return "device";
    if (/\b(camiseta|vestido|calca|bolsa|bone|tenis|sapato|jaqueta|moda|legging|shorts|top|blusa|meia)\b/.test(t)) return "apparel";
    if (/\b(ferramenta|alicate|chave|furadeira|parafus|cortador|tesoura|pinca|martelo|trena|lixadeira)\b/.test(t)) return "tool";
    if (/\b(panela|cozinha|utensilio|airfryer|fritadeira|faca|tabua|molho|tempero|alimento|snack|barra)\b/.test(t)) return "food";
    if (/\b(pet|cachorro|gato|racao|coleira)\b/.test(t)) return "pet";
    var th = theme();
    return th === "sport" ? "powder" : th === "beauty" ? "cream" : th === "tech" ? "device" : th === "fashion" ? "apparel" : (th === "home" || th === "auto" || th === "tools" || th === "outdoor") ? "tool" : (th === "food" || th === "appliance") ? "food" : th === "pet" ? "pet" : "generic";
  }
  // % do tempo de tela em que o PRODUTO real está reconhecível (planos marcados product)
  function productShare(its, sec) {
    var tot = 0, prod = 0; (its || []).forEach(function (x) { tot += x.nxDur || 0; if (x.act && x.act.product) prod += x.nxDur || 0; });
    sec = Number(sec) || tot;
    return { seconds: prod, share: sec ? prod / sec : 0 };
  }

  // ---------------------------------------------------------------- AUDITORIA AUTOMÁTICA (plano) — sem custo
  // ---------------------------------------------------------------- V5.9: PLANO CINEMATOGRÁFICO ESTRUTURADO (precisão de quadro) + QUALITY GATE PRÉ-GERAÇÃO + MATRIZ DE QUALIDADE
  var WHOOSH_NAMES = ["rapido", "grave", "metalico", "ascendente", "reverso", "descendente", "lateral", "acelerado"], WHOOSH_DUR = [0.20, 0.28, 0.24, 0.30, 0.28, 0.28, 0.28, 0.22];
  var KIND_INFO = {
    b1: { tipo: "gancho_e_palco", objetivo: "supergancho visual + identificação antecipada do produto", modelo: "Kling 3.0 Pro (first-last-frame)" },
    b2: { tipo: "acao_real", objetivo: "contexto de uso com personagem em movimento real (produto é a estrela, a ação o valoriza)", modelo: "Kling 2.6 Pro (imagem→vídeo)" },
    bp: { tipo: "apresentacao_produto", objetivo: "produto reconhecível em ambiente premium (órbita/macro do rótulo)", modelo: "Kling 2.6 Pro (imagem→vídeo)" },
    ugc: { tipo: "acao_real", objetivo: "clipe UGC independente (gancho, prova, close-up ou objeção) com o produto fiel à referência", modelo: "Kling 2.6 Pro (imagem→vídeo)" },
    b3: { tipo: "hero_final", objetivo: "ápice comercial: marca legível + CTA até o último quadro", modelo: "Kling 2.6 Pro (imagem→vídeo)" }
  };
  function planoCinematografico(sec, urls, grid) {
    sec = Number(sec) || 15;
    var n = blocks(sec).length, us = urls && urls.length ? urls : Array.from({ length: n }, function (_, i) { return "plan:" + i; });
    var its = items(sec, us, []), total = Math.round((layoutFor(sec) === 3 ? ugcTotal(sec) : sec) * 30), t = 0, fi = 0, out = [], beats = grid && grid.ok ? grid.beats : null;
    its.forEach(function (it, k) {
      var dur = it.nxDur, f0 = fi, f1 = k === its.length - 1 ? total - 1 : Math.round((t + dur) * 30) - 1, mv = it.v5Move || {}, a = it.act || {}, K = typeof a.sfxKind === "number" ? a.sfxKind : 0, info = a.heroFinal ? KIND_INFO.b3 : (KIND_INFO[a.v5Kind] || KIND_INFO.b2);
      var wd = WHOOSH_DUR[K] || 0.25, lead = K === 4 ? wd : K === 3 ? wd * 0.85 : 0.10, cutMs = Math.round(f0 / 30 * 1000);
      var trans = mv.tr ? mv.tr.id : mv.whip ? "whip_pan" : mv.ramp ? "speed_ramp" : mv.punch ? "punch_zoom" : (mv.z1 > mv.z0 ? "push_in" : "zoom_out");
      var bd = null; if (beats && beats.length) { var cs = f0 / 30, b = beats.reduce(function (m, x) { return Math.abs(x - cs) < Math.abs(m - cs) ? x : m; }, beats[0]); bd = Math.round((cs - b) * 1000); }
      out.push({
        id: "P" + ("0" + (k + 1)).slice(-2), clipe: it.cutIdx, tipoCena: info.tipo, objetivoComercial: info.objetivo, modelo: info.modelo,
        quadros: [f0, f1], duracaoS: Number(dur.toFixed(3)), produtoReconhecivel: Boolean(a.product), macro: Boolean(mv.macro),
        camera: { escalaInicial: mv.z0, escalaFinal: mv.z1, deslocamentoPx1080: mv.pan, direcao: mv.pan < 0 ? "esquerda" : "direita", curva: "easeInOutCubic", punch: mv.punch || null, whipPan: mv.whip || null, speedRamp: Boolean(mv.ramp), estabiliza: Boolean(mv.settle) },
        transicaoDeEntrada: trans,
        whoosh: { nivel: typeof a.whooshLevel === "number" ? a.whooshLevel : 1, impacto: typeof a.impact === "boolean" ? a.impact : true, transicao: a.transitionId || trans, id: "W" + ("0" + (k + 1)).slice(-2), tipo: WHOOSH_NAMES[K], quadroDoCorte: f0, corteMs: cutMs, inicioMs: Math.max(0, cutMs - Math.round(lead * 1000)), impactoMs: cutMs, duracaoMs: Math.round(wd * 1000), pan: mv.pan < 0 ? "esq→dir" : "dir→esq" },
        distanciaBatidaMs: bd,
        criteriosAprovacao: ["movimento real mensurável", "sem congelamento (>0,4s)", a.product ? "rótulo/marca legíveis e sem deformação" : "sem produto adulterado/alucinado", "sem mão indevida na borda", "sem personagem estático"]
      });
      t += dur; fi = f1 + 1;
    });
    return { sec: sec, quadrosTotal: total, planos: out, cenasIndependentes: Object.keys(its.reduce(function (m, x) { m[x.cutIdx] = 1; return m; }, {})).length };
  }
  // quality gate ANTES de qualquer chamada paga: só o que o motor já sabe validar sem custo
  function gatePreGeracao(sec, ctx) {
    ctx = ctx || {}; var plano = planoCinematografico(sec), its = items(sec, Array.from({ length: blocks(sec).length }, function (_, i) { return "gate:" + i; }), []), au = auditPlan(sec, its), bl = [];
    var add = function (id, ok, info) { if (!ok) bl.push({ id: id, info: info }); };
    add("plano_auditado", au.ok, au.checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.id; }).join(", "));
    add("quadros_totais", plano.planos.length && plano.planos[plano.planos.length - 1].quadros[1] === plano.quadrosTotal - 1, "a timeline não fecha em " + plano.quadrosTotal + " quadros");
    add("whoosh_em_toda_troca", plano.planos.every(function (p) { return p.whoosh && p.whoosh.tipo; }), "troca sem whoosh planejado");
    add("movimento_em_todo_plano", plano.planos.every(function (p) { return p.camera.escalaFinal !== p.camera.escalaInicial || p.camera.deslocamentoPx1080 || p.camera.punch || p.camera.whipPan; }), "plano sem movimento planejado");
    add("hero_com_cta", plano.planos[plano.planos.length - 1].tipoCena === "hero_final", "último plano não é o Hero");
    if ("hero" in ctx) add("recorte_aprovado", Boolean(ctx.hero), "Hero PNG higienizado ausente (aprove o recorte antes das gerações pagas)");
    if ("nome" in ctx) add("produto_identificado", String(ctx.nome || "").trim().length >= 3, "nome comercial do produto ausente");
    var avisos = []; if (ctx.script) { var sa = auditScript(ctx.script, ctx.nome || "", ctx.productText || ctx.nome || "", sec); sa.rows.forEach(function (r) { if (r.ok) return; if (ctx.manual && /sem_cliche|nome_sem_repeticao/.test(r.id)) { avisos.push({ id: "roteiro_" + r.id, info: r.info }); return; } if (/sem_cliche|coerencia_semantica|sem_palavras_proibidas|sem_alegacao/.test(r.id)) add("roteiro_" + r.id, false, r.info); }); }
    return { ok: bl.length === 0, bloqueios: bl, avisos: avisos, plano: plano };
  }
  // matriz de 100 pontos: pontua SÓ o que é mensurável por código; o restante fica explicitamente pendente de revisão humana (nunca preenchido automaticamente)
  function matrizQualidade(ev) {
    ev = ev || {}; var linhas = [], add = function (cat, max, auto, nota, pend) { linhas.push({ categoria: cat, max: max, automatico: auto, pontos: auto ? Math.round(nota * max * 10) / 10 : null, pendenteHumano: pend }); };
    var pl = ev.plano, mp = ev.mp4;
    add("Fidelidade e identidade do produto", 18, false, 0, "comparar rótulo/marca com a foto original (OCR é só apoio)");
    add("Apresentação luxuosa e fotografia", 15, false, 0, "avaliar iluminação, reflexos, profundidade e sombras de contato");
    add("Dinamismo, movimento e câmera", 15, !!(ev.motion && ev.motion.length), ev.motion && ev.motion.length ? ev.motion.filter(function (m) { return m && m.ok; }).length / ev.motion.length : 0, "confirmar movimento corporal real e ausência de personagem estático");
    add("Cortes, zooms e transições", 12, !!pl, pl ? pl.checks.filter(function (c) { return c.ok; }).length / pl.checks.length : 0, "ver se os zooms são perceptíveis no vídeo renderizado");
    var som = mp && mp.achados ? mp.achados.filter(function (a) { return /^(loudness|true_peak|whoosh)/.test(a.id); }) : [];
    add("Trilha, whooshes e design sonoro", 12, som.length > 0, som.length ? som.filter(function (a) { return a.ok; }).length / som.length : 0, "escuta comparativa dos whooshes e da mixagem");
    var sr = ev.script ? ev.script.rows : [];
    add("Narração e persuasão", 10, sr.length > 0, sr.length ? sr.filter(function (r) { return r.ok; }).length / sr.length : 0, "avaliar interpretação vocal e energia");
    var hc = pl ? pl.checks.filter(function (c) { return /hero_final|zoom_produto|macro/.test(c.id); }) : [];
    add("Hero Shot e CTA", 8, hc.length > 0, hc.length ? hc.filter(function (c) { return c.ok; }).length / hc.length : 0, "ver legibilidade da CTA e composição do Hero");
    add("Originalidade e diversidade", 5, !!(ev.atividadesOk !== undefined), ev.atividadesOk ? 1 : 0, "conferir enquadramentos e ambientes diferentes");
    var tec = mp && mp.achados ? mp.achados.filter(function (a) { return /^(contêiner|h264|1080|30fps|aac|duracao|quadros)/.test(a.id); }) : [];
    add("Integridade técnica", 5, tec.length > 0, tec.length ? tec.filter(function (a) { return a.ok; }).length / tec.length : 0, "");
    var ganho = 0, maxAuto = 0, pend = []; linhas.forEach(function (l) { if (l.automatico) { ganho += l.pontos; maxAuto += l.max; } else pend.push(l.categoria + " (" + l.max + " pts)"); });
    return { linhas: linhas, pontosAutomaticos: Math.round(ganho * 10) / 10, maximoAutomatico: maxAuto, pendenteRevisaoHumana: pend, criticos: (mp && mp.criticos) || [], aviso: "estimativa técnica parcial; NÃO é a nota final nem prova de excelência artística" };
  }
  // V5.9: TRANSFORMAÇÃO DE CÂMERA (função PURA usada pelo renderizador e pelos testes): escala + deslocamento por plano, com rampa, estabilização, punch e whip
  // mv = plano.v5Move; tl = tempo decorrido no plano (s); ee = progresso suavizado 0..1 do plano; canvasW = largura do canvas
  function cameraAt(mv, tl, ee, canvasW, canvasH) {
    ee = Math.min(1, Math.max(0, ee));
    if (mv.ramp) ee = Math.pow(ee, 1.8); // speed-ramp: começa lento e acelera
    if (mv.settle) ee = 1 - Math.pow(1 - ee, 2.2); // estabiliza no final (leitura da marca)
    var scale = mv.z0 + (mv.z1 - mv.z0) * ee, panX = mv.pan * (ee * 2 - 1);
    if (mv.punch && mv.punch.amt > 0) scale *= 1 + mv.punch.amt * Math.pow(Math.max(0, 1 - tl / mv.punch.dur), 2);
    if (mv.whip) { var wd = Math.pow(Math.max(0, 1 - tl / mv.whip.dur), 2); panX += mv.whip.dir * canvasW * 0.03 * wd; scale *= 1 + 0.07 * wd; }
    // v7.5: zoom ANCORADO no ponto de apoio (TARGET_BASE): o produto cresce para cima e a base/sombra de contato não sobe nem desce — nunca "descola" da superfície
    var panY = (mv.anchorY != null && canvasH) ? (mv.anchorY - 0.5) * canvasH * (1 - scale) : 0;
    var angle = mv.rot ? (mv.rot * Math.PI / 180) * (ee * 2 - 1) : 0; // giro suave ±rot° ao longo do plano
    var blur = 0, sweep = -1;
    if (mv.whip) blur = 6 * Math.pow(Math.max(0, 1 - tl / mv.whip.dur), 2);
    if (mv.tr && mv.tr.dur > 0 && tl < mv.tr.dur) { /* v8.6: janela da transição (3–9 quadros) */
      var tp = tl / mv.tr.dur, inv = (1 - tp) * (1 - tp), T = mv.tr;
      if (T.id === "punch_in") scale *= 1 + T.amt * Math.sin(Math.PI * Math.pow(tp, 0.6));
      else if (T.id === "whip_v") { panY += T.dir * canvasH * 0.05 * inv; scale *= 1 + 0.05 * inv; blur = Math.max(blur, 5 * inv); }
      else if (T.id === "motion_blur") { blur = Math.max(blur, 9 * inv); scale *= 1 + 0.04 * inv; }
      else if (T.id === "macro_reveal") { scale *= 1 + 0.10 * inv; blur = Math.max(blur, 4 * inv); }
      else if (T.id === "cut_on_motion") panX += T.dir * canvasW * 0.035 * inv;
      else if (T.id === "beat_cut") scale *= 1 + 0.03 * inv;
      else if (T.id === "light_sweep") sweep = tp;
    }
    return { scale: scale, panX: panX, panY: panY, angle: angle, blur: blur, sweep: sweep };
  }
  // V5.10: GEOMETRIA DE DESENHO (pura): o mesmo cálculo de drawCroppedCover (cover 9:16, limites de pan 7,2%/6%, escala 1,0–1,9 com piso anti-borda)
  function coverGeometry(cw, ch, crop, scale, panX, panY, angleRad) {
    var sw = Math.max(1, Number(crop && crop.sw) || cw), sh = Math.max(1, Number(crop && crop.sh) || ch), sRatio = sw / sh, cRatio = cw / ch, baseW = cw, baseH = ch;
    if (sRatio > cRatio) { baseH = ch; baseW = baseH * sRatio; } else { baseW = cw; baseH = baseW / sRatio; }
    var ang = Math.max(-0.045, Math.min(0.045, Number(angleRad) || 0)), cosA = Math.abs(Math.cos(ang)), sinA = Math.abs(Math.sin(ang));
    var cs = Math.max(1.0, Math.min(1.9, Number(scale) || 1.0)), px = Math.max(-cw * 0.072, Math.min(cw * 0.072, Number(panX) || 0)), py = Math.max(-ch * 0.060, Math.min(ch * 0.060, Number(panY) || 0));
    var rx = (cw + Math.abs(px) * 2) / Math.max(1, baseW * cosA - baseH * sinA), ry = (ch + Math.abs(py) * 2) / Math.max(1, baseH * cosA - baseW * sinA);
    var sc = Math.min(1.95, Math.max(cs, Math.max(1.01, rx, ry)));
    return { dw: baseW * sc, dh: baseH * sc, tx: cw / 2 + px, ty: ch / 2 + py, angle: ang, scale: sc, panX: px, panY: py };
  }
  // ===== v8.5 — CAMADA DE PRODUTO INDEPENDENTE (cenário fixo + produto com movimento próprio) =====
  // O quadro do clipe é desenhado ESTÁTICO (câmera travada); o produto é segmentado por cor contra o recorte original, a região dele é "limpa" no cenário por interpolação horizontal das bordas
  // e o produto (cópia mascarada, com borda suave) é redesenhado com zoom ancorado na base + deslocamento lateral. Nenhuma transformação global no canvas. Sem máscara confiável => cenário estático, sem movimento (nunca balança o quadro).
  var PL = { cv: {} };
  function plCanvas(k, w, h) { var c = PL.cv[k]; if (!c || c.width !== w || c.height !== h) { c = document.createElement("canvas"); c.width = w; c.height = h; PL.cv[k] = c; } return c; }
  function productBins(dataUrl) {
    return new Promise(function (ok) {
      try { var im = new Image(); im.onload = function () { try { var W = 96, H = Math.max(24, Math.round(96 * (im.naturalHeight || 170) / Math.max(1, im.naturalWidth || 96))), c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); var d = x.getImageData(0, 0, W, H), b = refBins({ data: d.data, w: W, h: H }); ok(b && b.n >= 50 ? b : null); } catch (e) { ok(null); } }; im.onerror = function () { ok(null); }; im.src = dataUrl; setTimeout(function () { ok(null); }, 8000); } catch (e) { ok(null); }
    });
  }
  // máscara do produto (pura, testável): pertence ao conjunto de cores do recorte → suavização 3×3 (maioria) ×2 → maior componente → preenchimento por linha → dilatação
  function productMask(data, w, h, bins, opt) {
    opt = opt || {}; var n = w * h, m = new Uint8Array(n), i, x, y, it;
    for (i = 0; i < n; i++) m[i] = bins.set[(data[i * 4] >> 6) * 16 + (data[i * 4 + 1] >> 6) * 4 + (data[i * 4 + 2] >> 6)] ? 1 : 0;
    for (it = 0; it < 2; it++) { var t = new Uint8Array(n); for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { var s = 0; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) s += m[(y + dy) * w + x + dx]; t[y * w + x] = s >= 5 ? 1 : 0; } m = t; }
    var seen = new Uint8Array(n), best = null, stack;
    for (i = 0; i < n; i++) { if (!m[i] || seen[i]) continue; stack = [i]; seen[i] = 1; var comp = []; while (stack.length) { var u = stack.pop(); comp.push(u); var ux = u % w, uy = (u / w) | 0; if (ux > 0 && m[u - 1] && !seen[u - 1]) { seen[u - 1] = 1; stack.push(u - 1); } if (ux < w - 1 && m[u + 1] && !seen[u + 1]) { seen[u + 1] = 1; stack.push(u + 1); } if (uy > 0 && m[u - w] && !seen[u - w]) { seen[u - w] = 1; stack.push(u - w); } if (uy < h - 1 && m[u + w] && !seen[u + w]) { seen[u + w] = 1; stack.push(u + w); } } if (!best || comp.length > best.length) best = comp; }
    if (!best || best.length < n * 0.02) return { ok: false, reason: "produto não localizado" };
    var mm = new Uint8Array(n), x0 = w, x1 = -1, y0 = h, y1 = -1; best.forEach(function (u) { mm[u] = 1; var ux = u % w, uy = (u / w) | 0; if (ux < x0) x0 = ux; if (ux > x1) x1 = ux; if (uy < y0) y0 = uy; if (uy > y1) y1 = uy; });
    for (y = y0; y <= y1; y++) { var l = -1, r = -1; for (x = x0; x <= x1; x++) if (mm[y * w + x]) { if (l < 0) l = x; r = x; } if (l >= 0) for (x = l; x <= r; x++) mm[y * w + x] = 1; }
    var R = opt.dilate === undefined ? 2 : opt.dilate, dm = new Uint8Array(n); for (y = 0; y < h; y++) for (x = 0; x < w; x++) { if (!mm[y * w + x]) continue; for (var ey = -R; ey <= R; ey++) for (var ex = -R; ex <= R; ex++) { var yy = y + ey, xx = x + ex; if (yy >= 0 && yy < h && xx >= 0 && xx < w) dm[yy * w + xx] = 1; } }
    var area = 0; for (i = 0; i < n; i++) area += mm[i]; area /= n; var bw = x1 - x0 + 1, bh = y1 - y0 + 1, asp = bw / bh;
    var ok = area >= 0.03 && area <= 0.72 && bw < w * 0.97 && y0 > 0 && (!bins.aspect || Math.max(asp / bins.aspect, bins.aspect / asp) <= (opt.aspectTol || 1.9));
    return { ok: ok, reason: ok ? "" : "máscara inconsistente (área " + area.toFixed(2) + ", proporção " + asp.toFixed(2) + ")", mask: dm, w: w, h: h, area: area, box: [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h], aspect: asp };
  }
  // Desenha o produto com movimento próprio sobre o quadro JÁ desenhado (estático) em ctx. mv = { scale, panX } (px no canvas). st = estado por plano (âncora suavizada). Retorna { applied, reason, box }
  function drawProductLayer(ctx, W, H, bins, mv, st) {
    var out = { applied: false, reason: "" };
    try {
      if (!bins) { out.reason = "sem recorte de referência"; return out; }
      var sw = 270, sh = Math.round(270 * H / W), lo = plCanvas("lo", sw, sh), lx = lo.getContext("2d", { willReadFrequently: true }); lx.imageSmoothingEnabled = true; lx.drawImage(ctx.canvas, 0, 0, sw, sh);
      var id = lx.getImageData(0, 0, sw, sh), pm = productMask(id.data, sw, sh, bins, {});
      if (!pm.ok) { out.reason = pm.reason; return out; }
      st = st || {}; var cx = (pm.box[0] + pm.box[2]) / 2 * W, by = pm.box[3] * H; st.ax = st.ax === undefined ? cx : st.ax + (cx - st.ax) * 0.25; st.ay = st.ay === undefined ? by : st.ay + (by - st.ay) * 0.25; // âncora (centro/base) suavizada: sem tremor
      // limpa a região do produto no cenário (interpolação horizontal das bordas, em baixa resolução) e prepara a cópia mascarada
      var fillCv = plCanvas("fill", sw, sh), fx = fillCv.getContext("2d"), fd = fx.createImageData(sw, sh), md = plCanvas("msk", sw, sh), mx = md.getContext("2d"), mdat = mx.createImageData(sw, sh), s = id.data, y, x;
      for (y = 0; y < sh; y++) { x = 0; while (x < sw) { if (!pm.mask[y * sw + x]) { x++; continue; } var a = x; while (x < sw && pm.mask[y * sw + x]) x++; var b = x - 1, L = a > 0 ? a - 1 : -1, Rr = b < sw - 1 ? b + 1 : -1, span = b - a + 2;
        for (var k = a; k <= b; k++) { var o = (y * sw + k) * 4, t = (k - a + 1) / span, li = L >= 0 ? (y * sw + L) * 4 : (y * sw + Rr) * 4, ri = Rr >= 0 ? (y * sw + Rr) * 4 : li; fd.data[o] = s[li] + (s[ri] - s[li]) * t; fd.data[o + 1] = s[li + 1] + (s[ri + 1] - s[li + 1]) * t; fd.data[o + 2] = s[li + 2] + (s[ri + 2] - s[li + 2]) * t; fd.data[o + 3] = 255; mdat.data[o] = 255; mdat.data[o + 1] = 255; mdat.data[o + 2] = 255; mdat.data[o + 3] = 255; } } }
      fx.putImageData(fd, 0, 0); mx.putImageData(mdat, 0, 0);
      var snap = plCanvas("snap", W, H), sx = snap.getContext("2d"); sx.globalCompositeOperation = "copy"; sx.drawImage(ctx.canvas, 0, 0); sx.globalCompositeOperation = "source-over";
      var mfull = plCanvas("mfull", W, H), mf = mfull.getContext("2d"); mf.clearRect(0, 0, W, H); mf.imageSmoothingEnabled = true; try { mf.filter = "blur(2px)"; } catch (e) {} mf.drawImage(md, 0, 0, W, H); try { mf.filter = "none"; } catch (e) {}
      var pcv = plCanvas("prod", W, H), px = pcv.getContext("2d"); px.globalCompositeOperation = "copy"; px.drawImage(snap, 0, 0); px.globalCompositeOperation = "destination-in"; px.drawImage(mfull, 0, 0); px.globalCompositeOperation = "source-over";
      var cl = plCanvas("clean", W, H), cx2 = cl.getContext("2d"); cx2.globalCompositeOperation = "copy"; cx2.imageSmoothingEnabled = true; cx2.drawImage(fillCv, 0, 0, W, H); cx2.globalCompositeOperation = "destination-in"; cx2.drawImage(mfull, 0, 0); cx2.globalCompositeOperation = "source-over";
      ctx.drawImage(cl, 0, 0); // cenário limpo atrás do produto
      { var bwid = (pm.box[2] - pm.box[0]) * W, sg = ctx.createRadialGradient(st.ax + (Number(mv && mv.panX) || 0), st.ay, 2, st.ax + (Number(mv && mv.panX) || 0), st.ay, bwid * 0.62); sg.addColorStop(0, "rgba(0,0,0,0.34)"); sg.addColorStop(1, "rgba(0,0,0,0)"); ctx.save(); ctx.translate(0, 0); ctx.scale(1, 1); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(st.ax + (Number(mv && mv.panX) || 0), st.ay, bwid * 0.62, bwid * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } /* v8.5.1: sombra de contato suave sob a base, movendo junto com o produto */
      var sc = Math.max(0.9, Math.min(1.2, Number(mv && mv.scale) || 1)), tx = Number(mv && mv.panX) || 0;
      ctx.save(); ctx.translate(st.ax + tx, st.ay); ctx.scale(sc, sc); ctx.translate(-st.ax, -st.ay); ctx.drawImage(pcv, 0, 0); ctx.restore();
      out.applied = true; out.box = pm.box; out.area = pm.area; return out;
    } catch (e) { out.reason = "falha: " + (e && e.message); return out; }
  }
  // ===== V5.10 — MÓDULO DE ÁUDIO (síntese dos cues + 7 pistas independentes). Usado pela mixagem do index.html E pelos testes de navegador =====
  // 7 pistas: voz, música, whoosh, impacto, sfx de uso, ambiente (cama de ar) e assinatura sonora final. Ganhos só nos cues sintetizados; voz e música aprovadas ficam em 1,0.
  var STEM_LAYOUT = [
    { id: "voice", nome: "narracao", ganho: 1.0 }, { id: "music", nome: "musica", ganho: 1.0 }, { id: "whoosh", nome: "whooshes", ganho: 1.18 },
    { id: "impact", nome: "impactos", ganho: 1.0 }, { id: "sfx", nome: "sfx_uso", ganho: 1.0 }, { id: "ambient", nome: "ambiente", ganho: 1.0 }, { id: "signature", nome: "assinatura_sonora", ganho: 1.0 }
  ];
  var WH_DUR = [0.20, 0.28, 0.24, 0.30, 0.28, 0.28, 0.28, 0.22]; /* v8.6: whooshes curtos (150–300 ms) */
  function mulberry(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function createNoise(ctx, sr, seed) { var len = Math.floor(sr * 1.4), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), r = seed === undefined ? Math.random : mulberry(seed); for (var i = 0; i < len; i++) d[i] = r() * 2 - 1; return b; }
  function buildStemGraph(ctx, dest, gains) {
    var st = {}; STEM_LAYOUT.forEach(function (L) { var g = ctx.createGain(); g.gain.value = gains && typeof gains[L.id] === "number" ? gains[L.id] : L.ganho; g.connect(dest); st[L.id] = g; }); return st;
  }
  function auWhoosh(ctx, dest, noise, cutTime, gainScale, panDir, kind) {
    var K = ((kind % 8) + 8) % 8, dur = WH_DUR[K], start = Math.max(0, K === 4 ? cutTime - dur : K === 3 ? cutTime - dur * 0.85 : cutTime - 0.10), end = start + dur;
    var peakT = K === 4 ? cutTime : K === 3 ? Math.min(end - 0.03, cutTime) : Math.max(start + 0.02, Math.min(cutTime, end - 0.02));
    var src = ctx.createBufferSource(); src.buffer = noise;
    var bp = ctx.createBiquadFilter(); bp.type = "bandpass";
    var f = [[150, 4200, 200], [60, 900, 80], [2200, 6500, 2800], [300, 7000, 7000], [6000, 1800, 200], [5200, 1400, 140], [700, 5400, 900], [200, 7600, 3200]][K];
    bp.Q.value = [1.1, 0.8, 7, 1.4, 1.3, 1.2, 1.0, 1.7][K];
    bp.frequency.setValueAtTime(f[0], start); bp.frequency.exponentialRampToValueAtTime(f[1], start + dur * 0.5); bp.frequency.exponentialRampToValueAtTime(f[2], end);
    var g = ctx.createGain(), peak = 0.794 * (gainScale || 1) * (K === 1 ? 1.25 : K === 2 ? 0.95 : 1);
    g.gain.setValueAtTime(0.0001, start);
    if (K === 4) { g.gain.exponentialRampToValueAtTime(peak, peakT); g.gain.linearRampToValueAtTime(0.0001, peakT + 0.03); }
    else { g.gain.linearRampToValueAtTime(peak, peakT); g.gain.exponentialRampToValueAtTime(0.0001, end); }
    var node = g;
    try { var pn = ctx.createStereoPanner(), pw = K === 6 ? 0.95 : 0.6; pn.pan.setValueAtTime(-pw * panDir, start); pn.pan.linearRampToValueAtTime(pw * panDir, end); g.connect(pn); node = pn; } catch (e) { /* sem panner: mono */ }
    src.connect(bp); bp.connect(g); node.connect(dest); src.start(start); src.stop(end + 0.04);
  }
  function auSubDrop(ctx, dest, t, gainScale) {
    var start = Math.max(0, t), dur = 0.18;
    [[58, 28, "sine", 0.841], [110, 64, "triangle", 0.30]].forEach(function (o) {
      var os = ctx.createOscillator(), g = ctx.createGain(); os.type = o[2]; os.frequency.setValueAtTime(o[0], start); os.frequency.exponentialRampToValueAtTime(o[1], start + dur);
      g.gain.setValueAtTime(0.0001, start); g.gain.linearRampToValueAtTime(o[3] * (gainScale || 1), start + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.02);
      os.connect(g); g.connect(dest); os.start(start); os.stop(start + dur + 0.04);
    });
  }
  function auRiser(ctx, dest, startT, endT, gainScale) {
    var len = Math.max(0.3, endT - startT), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(600, startT); lp.frequency.exponentialRampToValueAtTime(6500, startT + len);
    var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, startT); g.gain.exponentialRampToValueAtTime(0.20 * (gainScale || 1), startT + len * 0.92); g.gain.linearRampToValueAtTime(0.0001, startT + len + 0.02);
    [1, 1.5, 2].forEach(function (h, i) { var o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(220 * h, startT); o.frequency.exponentialRampToValueAtTime(880 * h, startT + len); o.detune.value = (i - 1) * 6; var og = ctx.createGain(); og.gain.value = i === 0 ? 0.5 : 0.28; o.connect(og); og.connect(lp); o.start(startT); o.stop(startT + len + 0.04); });
    lp.connect(g); g.connect(dest);
  }
  function auUse(ctx, dest, noise, t, kind, gainScale) {
    var start = Math.max(0, t), gs = gainScale || 1, mkNoise = function (dur, f0, f1, q, peak, a0) {
      var s = ctx.createBufferSource(); s.buffer = noise; var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = q; bp.frequency.setValueAtTime(f0, start); bp.frequency.exponentialRampToValueAtTime(f1, start + dur);
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, start); g.gain.linearRampToValueAtTime(peak * gs, start + (a0 === undefined ? 0.02 : a0)); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      s.connect(bp); bp.connect(g); g.connect(dest); s.start(start); s.stop(start + dur + 0.03);
    };
    if (kind === "pour") { mkNoise(0.55, 2600, 3800, 0.9, 0.26, 0.08); mkNoise(0.45, 900, 1400, 1.2, 0.12, 0.05); }
    else if (kind === "shake") { for (var k = 0; k < 4; k++) { var tt = start + k * 0.11, s = ctx.createBufferSource(); s.buffer = noise; var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800 + k * 220; bp.Q.value = 1.6; var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.30 * gs, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.085); s.connect(bp); bp.connect(g); g.connect(dest); s.start(tt); s.stop(tt + 0.1); } }
    else { var o = ctx.createOscillator(), g2 = ctx.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(1500, start); o.frequency.exponentialRampToValueAtTime(620, start + 0.07); g2.gain.setValueAtTime(0.0001, start); g2.gain.linearRampToValueAtTime(0.30 * gs, start + 0.004); g2.gain.exponentialRampToValueAtTime(0.0001, start + 0.11); o.connect(g2); g2.connect(dest); o.start(start); o.stop(start + 0.13); mkNoise(0.05, 4200, 3000, 2, 0.16, 0.003); }
  }
  // cama de ar de estúdio: ruído rosado filtrado, ~-30 dB, só dá "sala" ao silêncio entre sons; nunca compete com voz/trilha
  function auAmbient(ctx, dest, noise, total, gainScale) {
    var src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 140; var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1100; lp.Q.value = 0.5;
    var g = ctx.createGain(), pk = 0.030 * (gainScale || 1); g.gain.setValueAtTime(0.0001, 0); g.gain.linearRampToValueAtTime(pk, 0.6); g.gain.linearRampToValueAtTime(pk * 0.7, total * 0.5); g.gain.linearRampToValueAtTime(pk, Math.max(0.7, total - 1.2)); g.gain.linearRampToValueAtTime(0.0001, total);
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(dest); src.start(0); src.stop(total + 0.05);
  }
  // assinatura sonora NEXORA: acorde de sinos (Mi6/Si5/Sol#6) em arpejo de 45 ms, ~0,5 s, baixa o suficiente para não encobrir a CTA falada
  function auSignature(ctx, dest, t, gainScale) {
    [987.77, 1318.51, 1661.22].forEach(function (fr, i) {
      var st = Math.max(0, t) + i * 0.045, o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, st); g.gain.linearRampToValueAtTime(0.11 * (gainScale || 1), st + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.46);
      o.connect(g); g.connect(dest); o.start(st); o.stop(st + 0.5);
    });
  }
  // agenda TODOS os cues sintetizados nas pistas certas. cues = [{t, kind, pan, strong, use:[[nome,fração]], dur}]
  function scheduleCues(ctx, st, noise, cues, total, scale) {
    cues.forEach(function (c) {
      var lv = typeof c.level === "number" ? c.level : 1, imp = typeof c.impact === "boolean" ? c.impact : true; /* v8.6: nem todo corte tem whoosh/impacto */
      if (lv > 0) auWhoosh(ctx, st.whoosh, noise, c.t, scale * 1.3 * lv, c.pan < 0 ? -1 : 1, c.kind);
      if (imp) auSubDrop(ctx, st.impact, c.t, (c.strong ? 1.15 : 0.80) * scale);
      (c.use || []).forEach(function (u) { auUse(ctx, st.sfx, noise, c.t + (c.dur || 0.8) * (Number(u[1]) || 0), u[0], 0.9 * scale); });
    });
    if (total >= 6) { auRiser(ctx, st.impact, total - 0.9, total - 0.25, scale * 0.8); auSubDrop(ctx, st.impact, total - 0.25, scale); auSignature(ctx, st.signature, total - 0.62, scale); }
    /* v8.6: cama de ruído contínua REMOVIDA (causa-raiz do 'whoosh o tempo todo'); só com opt explícito */
  }
  // renderiza UMA pista isolada (whoosh|impact|sfx|ambient|signature) em OfflineAudioContext e mede o pico de cada corte em ms (só navegador)
  function renderCueStem(which, sec, planos, opt) {
    opt = opt || {}; var OC = typeof OfflineAudioContext !== "undefined" ? OfflineAudioContext : null; if (!OC) return Promise.reject(new Error("sem OfflineAudioContext"));
    var sr = 48000, ctx = new OC(2, Math.round(sec * sr), sr), st = buildStemGraph(ctx, ctx.destination), noise = createNoise(ctx, sr, opt.seed === undefined ? 1234 : opt.seed);
    STEM_LAYOUT.forEach(function (L) { if (L.id !== which) st[L.id].gain.value = 0; });
    var cues = planos.map(function (p, i) { var ix = WHOOSH_NAMES.indexOf(p.whoosh.tipo); return { t: p.quadros[0] / 30, kind: ix < 0 ? 0 : ix, pan: p.camera.deslocamentoPx1080, strong: i === 0 || p.tipoCena !== (planos[i - 1] || {}).tipoCena, level: typeof p.whoosh.nivel === "number" ? p.whoosh.nivel : 1, impact: typeof p.whoosh.impacto === "boolean" ? p.whoosh.impacto : true, use: [], dur: p.duracaoS }; }).filter(function (c) { return c.level > 0 || c.impact; });
    scheduleCues(ctx, st, noise, cues, sec, 1.0);
    return ctx.startRendering().then(function (buf) {
      var a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a, w = 48, env = []; // janela de 1 ms
      for (var i = 0; i + w <= a.length; i += w) { var e = 0; for (var j = 0; j < w; j++) e += a[i + j] * a[i + j] + b[i + j] * b[i + j]; env.push(Math.sqrt(e / (2 * w))); }
      var sm = env.map(function (_, i) { var x = 0, n = 0; for (var k = -1; k <= 1; k++) if (env[i + k] !== undefined) { x += env[i + k]; n++; } return x / n; });
      var pk = 0, rms = 0; for (var q = 0; q < a.length; q++) { var m = Math.max(Math.abs(a[q]), Math.abs(b[q])); if (m > pk) pk = m; rms += a[q] * a[q]; }
      var picos = cues.filter(function (c) { return which === "whoosh" ? c.level > 0 : which === "impact" ? c.impact : true; }).map(function (c) { var lo = Math.max(0, Math.floor((c.t - 0.08) * 1000)), hi = Math.min(sm.length - 1, Math.ceil((c.t + 0.12) * 1000)), bi = lo; for (var i2 = lo; i2 <= hi; i2++) if (sm[i2] > sm[bi]) bi = i2; return { corteMs: Math.round(c.t * 1000 * 10) / 10, picoMs: bi + 0.5, defasagemMs: Math.round((bi + 0.5 - c.t * 1000) * 10) / 10, nivel: Number(sm[bi].toFixed(4)) }; });
      return { pista: which, picos: picos, picoAmostra: Number(pk.toFixed(4)), rms: Number(Math.sqrt(rms / a.length).toFixed(5)) };
    });
  }
  // V5.10: POSICIONAMENTO INTELIGENTE DA LEGENDA (função pura). Estima a zona do rótulo/marca no plano atual e escolhe a altura da legenda que não a cobre,
  // sempre dentro do limite inferior seguro (72,5%) e abaixo da área da interface superior do TikTok (18%). it = plano (act + v5Move); bandH = altura da faixa de texto (fração do quadro).
  var CAP_SAFE_BOTTOM = 0.725, CAP_SAFE_TOP = 0.18, CAP_MARGIN = 0.012, CAP_DEFAULT = 0.65;
  // v7.4 — SAFE ZONE ENGINE. Só entram margens com FONTE: TikTok = regra travada do projeto (CLAUDE.md: legenda dentro de 72,5% da altura; topo 18% do card/UI); Instagram Reels Ads = valores informados pelo usuário como referência oficial inicial (topo ~14%, base ~35%, laterais ~6%).
  // Shorts/Kwai/Facebook/Stories: SEM margem oficial verificada ⇒ listadas em naoVerificadas e tratadas com a interseção conservadora das conhecidas (nenhuma margem é inventada). Versão das máscaras registrada para auditoria.
  var SAFE_ZONES = { versao: "2026-12-11", plataformas: {
    tiktok: { top: 0.18, bottom: 0.275, side: 0.06, fonte: "CLAUDE.md (legenda ≤ 72,5% da altura; topo 18%); laterais assumidas = Reels", verificada: true },
    tiktok_shop: { top: 0.18, bottom: 0.275, side: 0.06, fonte: "CLAUDE.md + sacolinha/âncora comercial na base", verificada: true },
    instagram_reels_ads: { top: 0.14, bottom: 0.35, side: 0.06, fonte: "referência oficial inicial informada pelo usuário (269 px topo / 672 px base / 65 px laterais em 1080×1920)", verificada: true },
    youtube_shorts: { fonte: "consultar zonas seguras/prévias oficiais do Google Ads", verificada: false }, kwai: { fonte: "sem especificação oficial verificada", verificada: false },
    instagram_stories: { fonte: "sem especificação oficial verificada", verificada: false }, facebook_reels: { fonte: "sem especificação oficial verificada", verificada: false }, facebook_stories: { fonte: "sem especificação oficial verificada", verificada: false } } };
  function safeZone(list) {
    list = (list && list.length ? list : ["tiktok_shop"]); var z = { top: 0, bottom: 0, side: 0 }, usadas = [], naoVerificadas = [];
    list.forEach(function (k) { var p = SAFE_ZONES.plataformas[k]; if (!p) { naoVerificadas.push(k); return; } if (!p.verificada) { naoVerificadas.push(k); return; } usadas.push(k); z.top = Math.max(z.top, p.top); z.bottom = Math.max(z.bottom, p.bottom); z.side = Math.max(z.side, p.side); });
    if (!usadas.length) { z = { top: 0.18, bottom: 0.275, side: 0.06 }; }
    return { top: z.top, bottom: z.bottom, side: z.side, areaUtil: { y0: z.top, y1: 1 - z.bottom, x0: z.side, x1: 1 - z.side }, pixels1080x1920: { topo: Math.round(z.top * 1920), base: Math.round(z.bottom * 1920), lateral: Math.round(z.side * 1080) }, plataformasUsadas: usadas, naoVerificadas: naoVerificadas, versao: SAFE_ZONES.versao };
  }
  /* v8.5.1: zona segura CONFIGURÁVEL por plataforma (valores informados/verificados pelo usuário; nada é inventado). Persistida em localStorage nxSafeZones. */
  function setPlatformZone(key, z) { key = String(key || ""); if (!key || !z || !(z.top >= 0 && z.top < 0.5 && z.bottom >= 0 && z.bottom < 0.5 && z.side >= 0 && z.side < 0.3)) throw new Error("zona inválida (top/bottom < 0,5; side < 0,3)"); SAFE_ZONES.plataformas[key] = { top: Number(z.top), bottom: Number(z.bottom), side: Number(z.side), fonte: String(z.fonte || "configurado pelo usuário"), verificada: true }; try { var all = JSON.parse(localStorage.getItem("nxSafeZones") || "{}"); all[key] = SAFE_ZONES.plataformas[key]; localStorage.setItem("nxSafeZones", JSON.stringify(all)); } catch (e) {} return SAFE_ZONES.plataformas[key]; }
  try { var __sz = JSON.parse(localStorage.getItem("nxSafeZones") || "{}"); Object.keys(__sz).forEach(function (k) { SAFE_ZONES.plataformas[k] = __sz[k]; }); } catch (e) {}
  function setSafePlatforms(list) { var z = safeZone(list); CAP_SAFE_BOTTOM = Number((1 - z.bottom).toFixed(4)); CAP_SAFE_TOP = z.top; CAP_DEFAULT = Math.min(CAP_DEFAULT, CAP_SAFE_BOTTOM - 0.075); try { window.__nxSafeZone = z; } catch (e) {} return z; }
  // v7.5: zona protegida = PRODUTO INTEIRO (do topo da embalagem até a sombra de contato), não só o rótulo; segue o zoom ancorado na base. Plano sem o produto: nada a proteger.
  function labelZone(it) {
    var a = (it && it.act) || {}, mv = (it && it.v5Move) || {};
    if (!a.product) return null;
    var zmax = Math.max(mv.z0 || 1, mv.z1 || mv.z0 || 1) * (1 + ((mv.punch && mv.punch.amt) || 0)), base = mv.anchorY != null ? mv.anchorY : TARGET_BASE, hMax = PROD_H_MAX, medida = false;
    try { var mz = window.__nxV5Cache && window.__nxV5Cache.measuredZone && window.__nxV5Cache.measuredZone[it.cutIdx]; if (mz && mz.bottom > mz.top) { hMax = Math.min(0.55, Math.max(0.5 * PROD_H_MAX, (mz.bottom - mz.top) * 1.1)); medida = true; } } catch (e) {} /* v8.4: altura MEDIDA do produto no clipe (rastreamento por cor), limitada a [50% do teórico, 55% do quadro]; sem medida => teórico */
    var top = base - hMax * zmax, bottom = base + 0.012 * zmax;
    return { top: Math.max(0, top), bottom: Math.min(1, bottom), tipo: mv.macro ? "macro" : a.v5Kind === "b3" ? "hero" : "produto", produtoInteiro: true, medida: medida };
  }
  function captionPlacement(it, bandH) {
    bandH = Math.max(0.01, Number(bandH) || 0.03); var z = labelZone(it), half = bandH / 2;
    if (!z) return { center: CAP_DEFAULT, zona: null, lado: "padrao", maxBandH: CAP_SAFE_BOTTOM - CAP_SAFE_TOP, sobrepoe: false };
    var minTop = z.bottom + CAP_MARGIN, belowCenter = Math.max(CAP_DEFAULT, minTop + half);
    if (belowCenter + half <= CAP_SAFE_BOTTOM + 1e-9) return { center: Number(belowCenter.toFixed(4)), zona: z, lado: belowCenter > CAP_DEFAULT + 1e-9 ? "abaixo_deslocada" : "padrao", maxBandH: Math.max(0.02, (CAP_SAFE_BOTTOM - minTop)), sobrepoe: false };
    var fit = CAP_SAFE_BOTTOM - minTop; // faixa grande (CTA): prefere ficar ABAIXO do rótulo com a fonte reduzida a saltar para cima do produto
    if (fit >= 0.075 && bandH > fit) return { center: Number((minTop + fit / 2).toFixed(4)), zona: z, lado: "abaixo_reduzida", maxBandH: Number(fit.toFixed(4)), sobrepoe: false };
    var aboveCenter = Math.min(z.top - CAP_MARGIN - half, CAP_DEFAULT);
    if (aboveCenter - half >= CAP_SAFE_TOP - 1e-9) return { center: Number(aboveCenter.toFixed(4)), zona: z, lado: "acima", maxBandH: Math.max(0.02, (z.top - CAP_MARGIN - CAP_SAFE_TOP)), sobrepoe: false };
    var c = Math.min(CAP_SAFE_BOTTOM - half, Math.max(CAP_DEFAULT, minTop + half));
    return { center: Number(c.toFixed(4)), zona: z, lado: "melhor_esforco", maxBandH: Math.max(0.02, CAP_SAFE_BOTTOM - minTop), sobrepoe: c - half < z.bottom };
  }
  // V5.10: FIDELIDADE DE COR DO PRODUTO (função pura; consultiva). Compara o histograma de cor do recorte original (pixels opacos) com a região central de um quadro do clipe
  // (descartando o fundo escuro do palco). 1 = mesma paleta; < 0,35 = o produto do clipe provavelmente mudou de cor/rótulo. NÃO substitui OCR nem revisão humana.
  function colorHist(img, opt) {
    opt = opt || {}; var d = img.data, w = img.w, h = img.h, hist = new Float64Array(64), n = 0, x0 = opt.box ? Math.floor(w * opt.box[0]) : 0, x1 = opt.box ? Math.ceil(w * opt.box[2]) : w, y0 = opt.box ? Math.floor(h * opt.box[1]) : 0, y1 = opt.box ? Math.ceil(h * opt.box[3]) : h, x, y;
    for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) {
      var i = (y * w + x) * 4, a = d[i + 3];
      if (opt.alpha && a < 200) continue;
      var r = d[i], g = d[i + 1], b = d[i + 2], L = 0.299 * r + 0.587 * g + 0.114 * b;
      if (opt.skipDark && L < 34) continue;
      hist[(r >> 6) * 16 + (g >> 6) * 4 + (b >> 6)]++; n++;
    }
    if (n) for (var k = 0; k < 64; k++) hist[k] /= n;
    return { hist: hist, n: n };
  }
  function labelFidelity(ref, frame) {
    var a = colorHist(ref, { alpha: true }), b = colorHist(frame, { box: [0.2, 0.25, 0.8, 0.75], skipDark: true });
    if (a.n < 50 || b.n < 50) return { score: null, motivo: "amostra insuficiente" };
    var s = 0; for (var k = 0; k < 64; k++) s += Math.min(a.hist[k], b.hist[k]);
    return { score: Number(s.toFixed(3)), ok: s >= 0.35 };
  }

  // ---------------------------------------------------------------- v6.5: OCR local e gratuito do rótulo (Tesseract.js carregado sob demanda) — CONSULTIVO
  // Compara as palavras do nome comercial lido do rótulo da foto original com as palavras reconhecidas no quadro do clipe.
  // Nunca inventa palavras, nunca aprova sozinho: baixa confiança / OCR indisponível => "inconclusivo" + revisão visual obrigatória.
  // Não cobre (só revisão humana): tipografia exata, logotipo, proporções e deformações finas.
  var OCR_CFG = { script: "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js", langs: "por+eng", timeoutMs: 30000 };
  function ocrTokens(t) {
    var seen = {}, out = [];
    String(t == null ? "" : t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).forEach(function (w) { if (w.length >= 3 && !seen[w]) { seen[w] = 1; out.push(w); } });
    return out;
  }
  function lev1(a, b) { // distância de edição <= 1 (tolerância a 1 letra errada do OCR em palavras >= 5 letras)
    if (a === b) return true; if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a.charAt(i) === b.charAt(j)) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) <= 1;
  }
  function ocrCompare(expected, found, conf) {
    var exp = ocrTokens(expected), fnd = ocrTokens(found); conf = Number(conf);
    if (!exp.length) return { status: "inconclusivo", motivo: "sem texto esperado (o nome comercial não foi lido do rótulo)", ratio: null, revisaoVisual: true };
    if (!fnd.length) return { status: "inconclusivo", motivo: "OCR não reconheceu texto no quadro", ratio: 0, ausentes: exp, encontradas: [], confianca: isFinite(conf) ? conf : null, revisaoVisual: true };
    var hit = [], miss = [];
    exp.forEach(function (w) { (fnd.some(function (f) { return f === w || lev1(w, f); }) ? hit : miss).push(w); });
    var ratio = hit.length / exp.length, c = isFinite(conf) ? conf : null, status;
    if (ratio >= 0.6) status = "ok";
    else if (ratio <= 0.15 && c !== null && c >= 60 && fnd.length >= 3) status = "divergente";
    else status = "inconclusivo";
    return { status: status, ratio: Number(ratio.toFixed(2)), encontradas: hit, ausentes: miss, confianca: c, revisaoVisual: status !== "ok", motivo: status === "ok" ? "" : status === "divergente" ? "texto legível no quadro não corresponde ao nome esperado" : "confiança/legibilidade insuficiente para concluir" };
  }
  function loadTesseract(cfg) {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    return new Promise(function (ok, ko) { var sc = document.createElement("script"); sc.src = cfg.script; sc.async = true; sc.onload = function () { window.Tesseract ? ok(window.Tesseract) : ko(new Error("Tesseract ausente")); }; sc.onerror = function () { ko(new Error("falha ao carregar Tesseract")); }; document.head.appendChild(sc); });
  }
  // source: canvas/img/video já desenhado; expected: nome comercial. Nunca lança: erros viram "inconclusivo".
  async function labelOCR(source, expected, opts) {
    var cfg = Object.assign({}, OCR_CFG, window.NX_OCR_CFG || {}, opts || {}), t0 = Date.now();
    try {
      var T = await loadTesseract(cfg);
      var wopt = { logger: function () {} }; if (cfg.workerPath) wopt.workerPath = cfg.workerPath; if (cfg.corePath) wopt.corePath = cfg.corePath; if (cfg.langPath) wopt.langPath = cfg.langPath; if (cfg.gzip === false) wopt.gzip = false;
      var work = (async function () {
        var w = window.__nxOcrWorker && window.__nxOcrWorker.langs === cfg.langs ? window.__nxOcrWorker.w : null;
        if (!w) { w = await T.createWorker(cfg.langs, 1, wopt); window.__nxOcrWorker = { w: w, langs: cfg.langs }; }
        var r = await w.recognize(source);
        return r && r.data ? r.data : {};
      })();
      var data = await Promise.race([work, new Promise(function (_, ko) { setTimeout(function () { ko(new Error("tempo esgotado")); }, cfg.timeoutMs); })]);
      var res = ocrCompare(expected, data.text || "", data.confidence); res.ms = Date.now() - t0; res.texto = String(data.text || "").replace(/\s+/g, " ").trim().slice(0, 160); return res;
    } catch (e) { return { status: "inconclusivo", motivo: "OCR indisponível (" + String(e && e.message || e).slice(0, 60) + ")", ratio: null, revisaoVisual: true, ms: Date.now() - t0 }; }
  }

  // ---------------------------------------------------------------- v6.6: Product Identity Lock em SÉRIE TEMPORAL (cenas com personagem: vestir/manipular)
  // Rastreia o produto por cor dominante do recorte original (máscara + maior componente conexo em grade) e mede presença, deriva de proporção,
  // saltos de área (descontinuidade/morphing) e cor ao longo de TODOS os quadros amostrados. Consultivo: "aprovada" nunca vira prova de fidelidade
  // absoluta; sem evidência suficiente => "inconclusiva". OCR (opcional) pode reprovar/rebaixar. Não valida só o 1º quadro.
  function refBins(ref) {
    var h = colorHist(ref, { alpha: true }), idx = [], k;
    for (k = 0; k < 64; k++) idx.push(k); idx.sort(function (a, b) { return h.hist[b] - h.hist[a]; });
    var set = {}, acc = 0, i; for (i = 0; i < idx.length && acc < 0.75; i++) { set[idx[i]] = 1; acc += h.hist[idx[i]]; }
    var d = ref.data, minx = ref.w, miny = ref.h, maxx = -1, maxy = -1, x, y;
    for (y = 0; y < ref.h; y++) for (x = 0; x < ref.w; x++) if (d[(y * ref.w + x) * 4 + 3] >= 200) { if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
    return { set: set, hist: h.hist, n: h.n, aspect: maxx > minx && maxy > miny ? (maxx - minx + 1) / (maxy - miny + 1) : null };
  }
  function trackFrame(fr, bins) {
    var GW = 24, GH = 42, cw = Math.max(1, Math.floor(fr.w / GW)), ch = Math.max(1, Math.floor(fr.h / GH)), cell = new Float32Array(GW * GH), tot = new Float32Array(GW * GH), x, y;
    for (y = 0; y < fr.h; y++) for (x = 0; x < fr.w; x++) {
      var gi = Math.min(GH - 1, Math.floor(y / ch)) * GW + Math.min(GW - 1, Math.floor(x / cw)), i = (y * fr.w + x) * 4, r = fr.data[i], g = fr.data[i + 1], b = fr.data[i + 2];
      tot[gi]++; if (bins.set[(r >> 6) * 16 + (g >> 6) * 4 + (b >> 6)]) cell[gi]++;
    }
    var act = new Uint8Array(GW * GH), a; for (a = 0; a < act.length; a++) act[a] = tot[a] && cell[a] / tot[a] >= 0.5 ? 1 : 0;
    var seen = new Uint8Array(GW * GH), best = [], q, c;
    for (a = 0; a < act.length; a++) {
      if (!act[a] || seen[a]) continue; q = [a]; seen[a] = 1; c = [];
      while (q.length) { var u = q.pop(); c.push(u); var ux = u % GW, uy = (u / GW) | 0, nb = [ux > 0 ? u - 1 : -1, ux < GW - 1 ? u + 1 : -1, uy > 0 ? u - GW : -1, uy < GH - 1 ? u + GW : -1]; for (var t = 0; t < 4; t++) { var v = nb[t]; if (v >= 0 && act[v] && !seen[v]) { seen[v] = 1; q.push(v); } } }
      if (c.length > best.length) best = c;
    }
    if (!best.length) return { area: 0, aspect: null };
    var x0 = GW, x1 = -1, y0 = GH, y1 = -1; best.forEach(function (u) { var ux = u % GW, uy = (u / GW) | 0; if (ux < x0) x0 = ux; if (ux > x1) x1 = ux; if (uy < y0) y0 = uy; if (uy > y1) y1 = uy; });
    var bw = (x1 - x0 + 1) * cw, bh = (y1 - y0 + 1) * ch;
    return { area: best.length / (GW * GH), aspect: bw / bh, box: [x0 / GW, y0 / GH, (x1 + 1) / GW, (y1 + 1) / GH] };
  }
  function fidelitySeries(ref, frames, opts) {
    opts = opts || {}; var minArea = opts.minArea || 0.02, n = (frames || []).length;
    if (!ref || !ref.data || n < 4) return { status: "inconclusiva", motivo: "quadros insuficientes para análise temporal (" + n + ")", quadros: n, revisaoVisual: true };
    var bins = refBins(ref); if (bins.n < 50) return { status: "inconclusiva", motivo: "recorte de referência insuficiente", quadros: n, revisaoVisual: true };
    var rows = frames.map(function (f) { return trackFrame(f, bins); }), pres = rows.filter(function (r) { return r.area >= minArea && r.aspect; });
    var presence = pres.length / n, asp = pres.map(function (r) { return r.aspect; }).sort(function (a, b) { return a - b; }), med = asp.length ? asp[Math.floor(asp.length / 2)] : null, drift = 1, jump = 0, i;
    pres.forEach(function (r) { var d = Math.max(r.aspect / med, med / r.aspect); if (d > drift) drift = d; });
    for (i = 1; i < rows.length; i++) { var A = rows[i - 1].area, B = rows[i].area, m = Math.max(A, B); if (m >= minArea && Math.min(A, B) >= minArea) jump = Math.max(jump, Math.abs(A - B) / m); else if (m >= minArea && Math.min(A, B) < minArea) jump = Math.max(jump, 1); }
    var cs = [];
    frames.forEach(function (f, k) { var r = rows[k]; if (r.area < minArea) return; var hh = colorHist(f, { box: r.box }), s = 0, j; if (hh.n < 30) return; for (j = 0; j < 64; j++) s += Math.min(hh.hist[j], bins.hist[j]); cs.push(s); });
    var color = cs.length ? cs.reduce(function (a, b) { return a + b; }, 0) / cs.length : null;
    var out = { quadros: n, presenca: Number(presence.toFixed(2)), derivaProporcao: Number(drift.toFixed(2)), saltoDeArea: Number(jump.toFixed(2)), cor: color === null ? null : Number(color.toFixed(2)), aspectoRef: bins.aspect ? Number(bins.aspect.toFixed(2)) : null, aspectoMedio: med ? Number(med.toFixed(2)) : null };
    try { var ys0 = pres.map(function (r) { return r.box[1]; }), ys1 = pres.map(function (r) { return r.box[3]; }); out.caixa = pres.length ? { top: Math.min.apply(null, ys0), bottom: Math.max.apply(null, ys1) } : null; } catch (e) { out.caixa = null; } /* v8.4: caixa REAL do produto (união dos quadros amostrados) para posicionar legendas */
    var oc = opts.ocr && opts.ocr.status;
    if (presence < 0.5) { out.status = "reprovada"; out.motivo = "produto ausente em " + Math.round((1 - presence) * 100) + "% dos quadros"; }
    else if (drift > 1.6 || jump > 0.65) { out.status = "reprovada"; out.motivo = drift > 1.6 ? "deformação de proporção ao longo do vídeo (×" + out.derivaProporcao + ")" : "descontinuidade/morphing (salto de área " + out.saltoDeArea + ")"; }
    else if (color !== null && color < 0.45) { out.status = "reprovada"; out.motivo = "cor do produto diverge da referência (" + out.cor + ")"; }
    else if (oc === "divergente") { out.status = "reprovada"; out.motivo = "OCR: texto do rótulo diverge do esperado"; }
    else if (presence >= 0.8 && drift <= 1.35 && jump <= 0.45 && color !== null && color >= 0.55 && oc !== "inconclusivo") { out.status = "aprovada_consultiva"; out.motivo = "consistente nos quadros amostrados (não é prova de fidelidade absoluta)"; }
    else { out.status = "inconclusiva"; out.motivo = "evidência insuficiente para concluir" + (oc === "inconclusivo" ? " (OCR inconclusivo)" : ""); }
    out.revisaoVisual = out.status !== "aprovada_consultiva" ? true : true; // sempre exige revisão humana final
    out.acao = out.status === "reprovada" ? "REPROVAR a cena e usar a contingência (B + A/F/G); nunca publicar produto incorreto" : out.status === "inconclusiva" ? "não declarar fidelidade; revisar visualmente ou usar a contingência" : "seguir para revisão humana";
    return out;
  }
  // amostra N quadros de um vídeo (blob) e roda a série temporal contra o recorte original (data URL). Nunca lança.
  async function sampleClipFrames(blob, N) {
    var u = URL.createObjectURL(blob);
    try {
      var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
      await new Promise(function (ok, ko) { v.onloadedmetadata = ok; v.onerror = ko; setTimeout(ko, 15000); });
      var W = 96, H = 170, c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d", { willReadFrequently: true }), frames = [], k;
      for (k = 0; k < N; k++) { await new Promise(function (ok) { v.onseeked = ok; v.currentTime = Math.min(Math.max(0.05, v.duration * (0.04 + 0.92 * k / (N - 1))), Math.max(0.1, v.duration - 0.05)); setTimeout(ok, 3000); }); x.clearRect(0, 0, W, H); x.drawImage(v, 0, 0, W, H); var fd = x.getImageData(0, 0, W, H); frames.push({ data: fd.data, w: W, h: H }); }
      return frames;
    } finally { URL.revokeObjectURL(u); }
  }
  async function auditIntegrationClip(blob, refDataUrl, opts) {
    var u = URL.createObjectURL(blob);
    try {
      var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
      await new Promise(function (ok, ko) { v.onloadedmetadata = ok; v.onerror = ko; setTimeout(ko, 15000); });
      var im = await new Promise(function (ok, ko) { var I = new Image(); I.onload = function () { ok(I); }; I.onerror = ko; I.src = refDataUrl; setTimeout(ko, 8000); });
      var W = 96, H = 170, c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(im, 0, 0, W, H); var rd = x.getImageData(0, 0, W, H), ref = { data: rd.data, w: W, h: H }, frames = [], N = (opts && opts.amostras) || 10, k;
      for (k = 0; k < N; k++) { await new Promise(function (ok) { v.onseeked = ok; v.currentTime = Math.min(Math.max(0.05, v.duration * (0.04 + 0.92 * k / (N - 1))), Math.max(0.1, v.duration - 0.05)); setTimeout(ok, 3000); }); x.clearRect(0, 0, W, H); x.drawImage(v, 0, 0, W, H); var fd = x.getImageData(0, 0, W, H); frames.push({ data: fd.data, w: W, h: H }); }
      return fidelitySeries(ref, frames, opts);
    } catch (e) { return { status: "inconclusiva", motivo: "auditoria temporal indisponível", revisaoVisual: true }; }
    finally { URL.revokeObjectURL(u); }
  }
  // V5.10: hash curto e estável do recorte (FNV-1a em até ~1,5 M amostras). A chave de cache/jobs deixa de depender só do TAMANHO do arquivo: trocar a imagem invalida os clipes antigos.
  function heroHash(u) { u = String(u || ""); var h = 2166136261, n = u.length, step = n > 1500000 ? Math.ceil(n / 1500000) : 1, i; for (i = 0; i < n; i += step) { h ^= u.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return n + "-" + h.toString(36); }
  var STEP_CREDITS = { video_b1: 5, video_b2: 3, video_bp: 3, video_b3: 3 };
  function costReset() { window.__nxV5Cost = { totalCobrado: 0, porPasso: {}, envios: 0, reaproveitados: 0, creditosEconomizados: 0, regeneracoesSemCobranca: 0 }; return window.__nxV5Cost; }
  // v8.0 CONTROLE DE ORÇAMENTO EM US$ (conta fal.ai do dono): ativo quando localStorage.nxUsdCap > 0 (ex.: "7"). Estimativas CONSERVADORAS por passo (documentadas pela fal);
  // cada envio pago é recusado ANTES de sair se gasto + custo do passo > teto (nunca ultrapassa), e o gasto estimado entra na telemetria. Reaproveitar clipe/mockup não gasta.
  var USD_STEP = { hand: 0.03, cutout: 0.01, still_hook: 0.05, still_stage: 0.05, still_studio: 0.05, still_platform: 0.05, still_action: 0.05, mockup: 0.15, video_b1: 0.70, video_b2: 0.35, video_bp: 0.35, video_b3: 0.35, video_ugc: 0.35 };
  function usdCap() { if (window.__nxV5Admin) return 0; try { var v = Number(localStorage.getItem("nxUsdCap")); return v > 0 ? v : 0; } catch (e) { return 0; } }
  function usdLedger() { var l = window.__nxUsd; if (!l || l.cap !== usdCap()) { l = window.__nxUsd = { cap: usdCap(), spent: l && l.cap === usdCap() ? l.spent : 0, passos: l && l.cap === usdCap() ? l.passos : [] }; } return l; }
  function usdGuard(name) {
    var l = usdLedger(); if (!l.cap) return; var base = String(name).split(":")[0], c = USD_STEP[base] || 0.05;
    if (l.spent + c > l.cap + 1e-9) { var er = new Error("Orçamento de créditos protegido: o passo " + name + " ultrapassaria o teto de créditos. Nenhuma chamada paga foi enviada neste passo."); er.code = "USD_BUDGET"; throw er; }
  }
  function usdAdd(name) { var l = usdLedger(); if (!l.cap) return; var base = String(name).split(":")[0], c = USD_STEP[base] || 0.05; l.spent = Number((l.spent + c).toFixed(4)); l.passos.push({ passo: name, usd: c, acumulado: l.spent }); }
  // v8.3.2: custo estimado das etapas PENDENTES (mockups/stills só se ainda não existirem) + margem de 1 regeneração por clipe pendente (máx. 2)
  function usdMissing(bl, missing, cache) {
    var items = [], base = 0, vids = 0, add = function (nm, c) { items.push(nm); base += c; };
    if (missing && missing.length && !cache.cutData && !cache.cut) add("recorte", 0.04);
    (missing || []).forEach(function (i) {
      var b = bl[i]; if (!b) return; vids++;
      if (b.kind === "b1") { add("video_b1", USD_STEP.video_b1); if (!cache.hook) add("still_hook", USD_STEP.still_hook); if (!cache.endFrame) add("mockup:0", USD_STEP.mockup); }
      else if (b.kind === "b3") { add("video_b3", USD_STEP.video_b3); if (!cache.heroFrame) add("mockup:3", USD_STEP.mockup); }
      else if (b.kind === "ugc") { add("video_ugc:" + b.variant, USD_STEP.video_ugc); if (!cache["ugcFrame" + b.variant + "s0"]) add("mockup(ugc:" + b.variant + ")", USD_STEP.mockup); }
      else if (b.kind === "bp") { add("video_bp:" + b.variant, USD_STEP.video_bp); if (!cache["bpFrame" + b.variant + "s0"]) add("mockup(bp:" + b.variant + ")", USD_STEP.mockup); }
      else { add("video_b2:" + b.variant, USD_STEP.video_b2); add("still_action", USD_STEP.still_action); }
    });
    var margin = Math.min(2, vids) * 0.35; return { items: items, base: Number(base.toFixed(2)), margin: Number(margin.toFixed(2)), total: Number((base + margin).toFixed(2)), videos: vids };
  }
  function usdEstimate(sec) { var b = blocks(sec || 15), n = { b2: 0, bp: 0 }; if (b.length && b[0].kind === "ugc") return Number((0.04 + 0.15 * b.length + 0.35 * b.length).toFixed(2)); /* layout 3: 1 mockup + 1 clipe Kling por cena */ b.forEach(function (x) { if (x.kind === "b2") n.b2++; if (x.kind === "bp") n.bp++; }); var mock = 2 + n.bp; return Number((0.04 + 0.05 * (1 + n.b2 + n.bp) + 0.15 * mock + 0.70 + 0.35 * (n.b2 + n.bp + 1)).toFixed(2)); }
  // v8.4.2 CUSTO COMPLETO ESTIMADO de uma produção (US$). fal (pool controlado no servidor) + vozes (ElevenLabs) + OpenRouter (diretor/roteiro/SEO/auditorias de visão). A auditoria temporal de 10 quadros por clipe é 100% LOCAL (canvas, sem chamada paga).
  var EXT_USD = { voz_por_1000_caracteres: 0.30, openrouter_chamada: 0.004, openrouter_visao_chamada: 0.006 };
  function fullCost(sec, chars) {
    sec = Number(sec) || 15; var b = blocks(sec), nb2 = 0, nbp = 0; b.forEach(function (x) { if (x.kind === "b2") nb2++; if (x.kind === "bp") nbp++; });
    var fal = usdEstimate(sec), contingency = Number((Math.min(2, b.length) * 0.35).toFixed(2)), mock = 2 + nbp, ch = Number(chars) || ({ 10: 175, 15: 290, 20: 380, 30: 560 }[sec] || 290);
    var voice = Number((ch / 1000 * EXT_USD.voz_por_1000_caracteres * 2).toFixed(2)); /* ×2: uma re-síntese de contingência */
    var vis = mock * 2 + nb2 + nbp + 2 /* fidelidade (2 tentativas/mockup) + atividade das cenas + hero/hook */, txt = 4 /* diretor, roteiro, hook, SEO */;
    var orp = Number((vis * EXT_USD.openrouter_visao_chamada + txt * EXT_USD.openrouter_chamada).toFixed(2));
    var poolNeed = Number((fal + contingency).toFixed(2));
    return { sec: sec, fal: { base: fal, contingencia: contingency, totalPool: poolNeed, nanoBananaMockups: mock, klingClipes: b.length }, voz: voice, openrouter: orp, auditoriaTemporal: 0, auditoriaTemporalNota: "10 quadros/clipe analisados localmente (sem API paga); nenhuma chamada extra", total: Number((poolNeed + voice + orp).toFixed(2)), premissas: EXT_USD, observacao: "estimativa; o custo efetivo cobrado pela fal/ElevenLabs/OpenRouter não é lido de volta" };
  }
  // v8.5.1 CONTROLE FINANCEIRO: separa ESTIMADO × RESERVADO × COBRADO × NÃO CONCILIADO e por fornecedor. Reserva NÃO é cobrança confirmada; a fal não devolve o custo efetivo.
  function costBreakdown(sec, budget, cobrado) {
    var f = fullCost(sec), b = budget || {}, reservado = b.spentPool != null ? Number(b.spentPool) : (b.reservedPool != null ? Number(b.reservedPool) : null), c = cobrado && typeof cobrado.usd === "number" ? cobrado.usd : null;
    return { estimado: { total: f.total, porFornecedor: { fal_kling_nanoBanana_flux: f.fal.totalPool, elevenlabs: f.voz, openrouter: f.openrouter, auditoriaTemporal: 0 } },
      reservadoNoPool: reservado, reservaNota: "valor reservado no pool (estimativa); NÃO é cobrança confirmada",
      cobradoConfirmado: c, cobradoNota: c === null ? "sem comprovação (o fornecedor não devolve o custo efetivo)" : "informado externamente",
      naoConciliado: c === null ? f.total : Number(Math.max(0, f.total - c).toFixed(2)), creditosPlataforma: { debitoEstimado: (blocks(sec).reduce(function (s, x) { return s + (STEP_CREDITS["video_" + x.kind] || 0); }, 0)), nota: "créditos da plataforma são separados do custo em US$" } };
  }
  // v8.4.2 QUALITY LOCK: registra o padrão cinematográfico SÓ após aprovação humana explícita (nada é gravado automaticamente). Depois de travado, trocar modelo/reduzir cenas exige comparação objetiva registrada.
  var QL_KEY = "nxQualityLock", QL_MODELS = { video_b1: "fal-ai/kling-video/v3/pro (FLF)", video_b2_bp_b3: "fal-ai/kling-video/v2.6/pro/image-to-video", mockup: "fal-ai/nano-banana-pro/edit", recorte: "birefnet" };
  function qlSet(j) { try { localStorage.setItem(QL_KEY, j); } catch (e) { window.__nxQL = j; } }
  function qlDel() { try { localStorage.removeItem(QL_KEY); } catch (e) {} window.__nxQL = null; }
  function qualityLockGet() { try { return JSON.parse((typeof window.__nxQL === "string" && window.__nxQL) || localStorage.getItem(QL_KEY) || "null"); } catch (e) { try { return JSON.parse(window.__nxQL || "null"); } catch (e2) { return null; } } }
  function qualityLockApprove(nota, aprovador) {
    nota = String(nota || ""); if (!/^human:/.test(String(aprovador || ""))) throw new Error("Quality Lock exige aprovação HUMANA explícita (aprovador='human:<nome>') após ver o MP4 real.");
    var last = window.__nxV5Last || {}, sec = last.sec || 15, rec = { aprovadoEm: new Date().toISOString(), aprovador: aprovador, nota: nota, build: BUILD, sec: sec, modelos: QL_MODELS, clipes: blocks(sec).length, planos: last.items ? last.items.length : null, auditoriaPlano: (function () { try { return last.items ? auditPlan(sec, last.items).checks.map(function (c) { return (c.ok ? "OK " : "FALHA ") + c.id; }) : null; } catch (e) { return null; } })(), custoEstimado: fullCost(sec), custoRegistrado: costReport(), temposMs: tmReport(), metasExperimentais: { usd: [2.0, 1.0, 0.5] } };
    qlSet(JSON.stringify(rec)); return rec;
  }
  // consulta de política: { tipo:"modelo"|"cenas", de, para, comparacao:{notaAtual,notaNova,custoAtual,custoNovo} }. Sem comparação objetiva em que o novo NÃO seja pior em qualidade, recusa.
  function qualityLockCheck(ch) {
    var ql = qualityLockGet(); if (!ql) return { permitido: true, motivo: "sem Quality Lock registrado (padrão ainda não homologado)" };
    var c = ch && ch.comparacao; if (!c || typeof c.notaAtual !== "number" || typeof c.notaNova !== "number") return { permitido: false, motivo: "Quality Lock ativo: troca exige comparação objetiva (notaAtual, notaNova, custoAtual, custoNovo) com aprovação humana" };
    if (c.notaNova + 1e-9 < c.notaAtual) return { permitido: false, motivo: "alternativa inferior (" + c.notaNova + " < " + c.notaAtual + ") — recusada pelo Quality Lock" };
    return { permitido: true, motivo: "alternativa não inferior; economia de custo" };
  }
  // v8.5.1: demonstração de PÓ — mede a área de "nuvem" (pixels claros, pouco saturados) por quadro e o salto entre quadros; salto súbito/nuvem grande ⇒ reprovada (derramamento/explosão). Heurística local: sem prova de aprovação.
  function demoPlausibility(frames, key) {
    if (key !== "powder") return { status: "nao_aplicavel", motivo: "regra de pó só se aplica a demonstrações de pó" };
    if (!frames || frames.length < 4) return { status: "inconclusiva", motivo: "quadros insuficientes" };
    var areas = frames.map(function (f) { var n = f.w * f.h, c = 0, i; for (i = 0; i < n; i++) { var r = f.data[i * 4], g = f.data[i * 4 + 1], b = f.data[i * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx > 205 && (mx - mn) < 30) c++; } return c / n; });
    var jump = 0, k; for (k = 1; k < areas.length; k++) jump = Math.max(jump, areas[k] - areas[k - 1]); var peak = Math.max.apply(null, areas), mean = areas.reduce(function (a, b) { return a + b; }, 0) / areas.length;
    var out = { areas: areas.map(function (a) { return Number(a.toFixed(3)); }), salto: Number(jump.toFixed(3)), pico: Number(peak.toFixed(3)) };
    if (jump > 0.20 || peak > 0.55) { out.status = "reprovada"; out.motivo = "nuvem/derramamento súbito de pó (salto " + out.salto + ", pico " + out.pico + ")"; }
    else if (jump > 0.12 || mean > 0.40) { out.status = "inconclusiva"; out.motivo = "possível excesso de pó: revisão humana"; }
    else { out.status = "aprovada_consultiva"; out.motivo = "sem nuvem/derramamento súbito nos quadros amostrados (não prova a demonstração)"; }
    return out;
  }
  function costAdd(name, charged, o) { var c = window.__nxV5Cost || costReset(), base = String(name).split(":")[0]; o = o || {}; c.envios++; c.totalCobrado += Number(charged) || 0; c.porPasso[name] = (c.porPasso[name] || 0) + (Number(charged) || 0); if (o.regen && !charged) c.regeneracoesSemCobranca++; }
  function costReuse(name) { var c = window.__nxV5Cost || costReset(); c.reaproveitados++; c.creditosEconomizados += STEP_CREDITS[String(name).split(":")[0]] || 0; }
  function costReport() { var c = window.__nxV5Cost || costReset(); return JSON.parse(JSON.stringify(c)); }
  // triagem de correção: define o MENOR retrabalho que resolve cada falha de auditoria (áudio => re-mixar; edição => re-renderizar; só clipe => regerar aquele clipe). Custo em créditos explícito.
  var FIX_RULES = [
    { rx: /^(loudness|true_peak|whoosh|sincronia|mix|stems?)/, acao: "remixar_audio", creditos: 0, escopo: "Re-mixar áudio (sem GPU)" },
    { rx: /^(legenda|caption|cta|abertura_com_produto|hero_deslocamento|zoom_nos_cortes|movimento_em_todo_plano|orbita|macro|cortes?_|primeiro_corte|duracao|quadros|30fps|1080|aac|contêiner|h264)/, acao: "rerenderizar_edicao", creditos: 0, escopo: "Re-renderizar a edição com os clipes em cache (sem créditos)" },
    { rx: /^(sem_congelamento|sem_tela_preta|fidelidade|produto_|mao_|mão_|rotulo|rótulo)/, acao: "regerar_clipe", creditos: 3, escopo: "Regenerar SÓ o clipe afetado (até 2x; reprovado não cobra de novo com regenToken)" }
  ];
  function triagemCorrecao(falhas) {
    var plano = { remixar_audio: [], rerenderizar_edicao: [], regerar_clipe: [], desconhecido: [] }, custo = 0;
    (falhas || []).forEach(function (id) { var r = FIX_RULES.filter(function (x) { return x.rx.test(String(id)); })[0]; if (!r) plano.desconhecido.push(id); else plano[r.acao].push(id); });
    if (plano.regerar_clipe.length) custo = 3;
    var passos = []; if (plano.remixar_audio.length) passos.push(FIX_RULES[0].escopo); if (plano.rerenderizar_edicao.length) passos.push(FIX_RULES[1].escopo); if (plano.regerar_clipe.length) passos.push(FIX_RULES[2].escopo);
    return { plano: plano, creditosMax: custo, passos: passos, precisaGerarVideo: plano.regerar_clipe.length > 0 || plano.desconhecido.length > 0 };
  }
  // V5.11: RE-MIXAGEM SELETIVA (0 créditos, 0 GPU). Opções de mixagem aplicadas SOBRE os clipes/voz/trilha já em cache: ganho por pista, adiantar/atrasar whooshes (ms) e ducking.
  // remixPlan() converte medições (do MP4 ou da auditoria) nas correções mínimas; mergeMixOpts() acumula com limites seguros (nunca estoura a trilha aprovada nem a voz).
  var MIX_LIMITS = { whoosh: [0.5, 2.2], impact: [0.5, 1.8], music: [0.55, 1.35], voice: [0.8, 1.35], whooshOffsetMs: [-80, 80] };
  function clampOpt(k, v) { var L = MIX_LIMITS[k]; return Math.min(L[1], Math.max(L[0], v)); }
  function mergeMixOpts(cur, delta) {
    var o = { whoosh: 1, impact: 1, music: 1, voice: 1, whooshOffsetMs: 0 }; cur = cur || {}; delta = delta || {};
    ["whoosh", "impact", "music", "voice"].forEach(function (k) { o[k] = clampOpt(k, (typeof cur[k] === "number" ? cur[k] : 1) * (typeof delta[k] === "number" ? delta[k] : 1)); });
    o.whooshOffsetMs = Math.round(clampOpt("whooshOffsetMs", (cur.whooshOffsetMs || 0) + (delta.whooshOffsetMs || 0)));
    return o;
  }
  function remixPlan(m, cur) {
    m = m || {}; var d = {}, why = [];
    if (typeof m.whooshLagMs === "number" && Math.abs(m.whooshLagMs) > 17) { d.whooshOffsetMs = -Math.round(m.whooshLagMs); why.push("whoosh " + (m.whooshLagMs > 0 ? "atrasado " : "adiantado ") + Math.abs(Math.round(m.whooshLagMs)) + " ms → deslocar " + (-Math.round(m.whooshLagMs)) + " ms"); }
    if (typeof m.whooshPresence === "number") { if (m.whooshPresence < 3) { d.whoosh = 1.25; d.impact = 1.1; why.push("whoosh quase inaudível (" + m.whooshPresence + "x a média) → +25% whoosh, +10% impacto"); } else if (m.whooshPresence > 12) { d.whoosh = 0.85; why.push("whoosh agressivo demais (" + m.whooshPresence + "x) → −15%"); } }
    if (typeof m.voiceVsMusicDb === "number" && m.voiceVsMusicDb < 6) { d.music = 0.85; d.voice = 1.1; why.push("voz só " + m.voiceVsMusicDb + " dB acima da trilha → trilha −15%, voz +10%"); }
    if (typeof m.musicVsVoiceDb === "number" && m.musicVsVoiceDb > 14) { d.music = (d.music || 1) * 1.15; why.push("trilha " + m.musicVsVoiceDb + " dB abaixo da voz (apagada) → trilha +15%"); }
    var opts = mergeMixOpts(cur, d);
    return { delta: d, opts: opts, mudancas: why, creditos: 0, precisaGerarVideo: false, nada: why.length === 0 };
  }
  // ===== V5.11 — TELEMETRIA INDIVIDUAL DA PRODUÇÃO (relógio de parede; nada estimado) =====
  // fila fal.ai (IN_QUEUE) × geração Kling × FLUX/imagens × fotografia (higienização/composição/birefnet) × narração × montagem × auditoria × exportação × total × créditos × tentativas/falhas.
  var TELE = window.__nxV5Tele = window.__nxV5Tele || { t0: 0, t1: 0, jobs: [], tent: {}, falhas: {} };
  function teleHard() { TELE = window.__nxV5Tele = { t0: Date.now(), t1: 0, jobs: [], tent: {}, falhas: {} }; TM.length = 0; }
  window.NX_TELE_RESET = teleHard; /* início do pipeline (antes de voz/música) */
  function teleReset() { var t0 = TELE.t0 && !TELE.t1 && Date.now() - TELE.t0 < 3600000 ? TELE.t0 : Date.now(); TELE = window.__nxV5Tele = { t0: t0, t1: 0, jobs: [], tent: {}, falhas: {} }; } /* a geração mantém o relógio do pipeline e as marcas já feitas (ex.: Locução) */
  function teleCat(step) { step = String(step || ""); return /^video_/.test(step) ? "kling" : /^mockup/.test(step) ? "mockup" : /^(still_|hand)/.test(step) ? "flux" : /^cutout/.test(step) ? "fotografia" : "outro"; }
  function teleTry(step) { TELE.tent[step] = (TELE.tent[step] || 0) + 1; }
  function teleFail(step) { TELE.falhas[step] = (TELE.falhas[step] || 0) + 1; }
  function teleJob(step, fila, gen, tot, ok) { var fim = Date.now(); TELE.jobs.push({ passo: step, cat: teleCat(step), filaMs: Math.round(fila), geracaoMs: Math.round(gen), totalMs: Math.round(tot), ok: !!ok, iniMs: Math.round(fim - tot - (TELE.t0 || fim)), fimMs: Math.round(fim - (TELE.t0 || fim)) }); }
  // v7.9: CAMINHO CRÍTICO — une os intervalos [ini,fim] dos jobs (paralelos contam uma vez) e separa o que foi sequencial do que já corre em paralelo
  function criticalPath(jobs, totalMs) {
    var sp = (jobs || []).filter(function (j) { return typeof j.iniMs === "number" && j.fimMs > j.iniMs; }).map(function (j) { return { c: j.cat, p: j.passo, a: j.iniMs, b: j.fimMs }; }).sort(function (x, y) { return x.a - y.a; });
    var union = 0, end = -1, soma = 0, longest = null; sp.forEach(function (x) { soma += x.b - x.a; if (!longest || x.b - x.a > longest.b - longest.a) longest = x; if (x.a > end) { union += x.b - x.a; end = x.b; } else if (x.b > end) { union += x.b - end; end = x.b; } });
    var por = {}; sp.forEach(function (x) { por[x.c] = (por[x.c] || 0) + (x.b - x.a); });
    var lacunas = Math.max(0, (totalMs || 0) - union);
    return { jobs: sp.length, somaSequencialMs: soma, tempoDeParedeJobsMs: union, ganhoDeParalelismoMs: Math.max(0, soma - union), foraDeJobsMs: lacunas, jobMaisLongo: longest ? { passo: longest.p, ms: longest.b - longest.a } : null, somaPorCategoriaMs: por, obs: "tempo fora de jobs = identificação/higienização/narração/mixagem/render locais; candidatos a paralelismo: o que estiver em foraDeJobsMs e não depender do clipe" };
  }
  function teleEnd() { if (!TELE.t1) TELE.t1 = Date.now(); }
  function sumMs(re) { var t = 0; TM.forEach(function (x) { if (re.test(x.etapa)) t += x.ms; }); return t; }
  function statOf(a) { return { n: a.length, somaMs: a.reduce(function (x, y) { return x + y; }, 0), medianaMs: pct(a, 0.5), p95Ms: pct(a, 0.95), maxMs: a.length ? Math.max.apply(null, a) : 0 }; }
  function telemetria() {
    var J = TELE.jobs, by = function (c) { return J.filter(function (j) { return j.cat === c; }); }, kl = by("kling"), fx = by("flux"), ph = by("fotografia");
    var tent = 0, fal = 0, k; for (k in TELE.tent) tent += TELE.tent[k]; for (k in TELE.falhas) fal += TELE.falhas[k];
    var c = typeof costReport === "function" ? costReport() : {}, tot = (TELE.t1 || Date.now()) - (TELE.t0 || Date.now());
    return {
      build: BUILD, geradoEm: new Date().toISOString(), concluida: Boolean(TELE.t1),
      totalMs: TELE.t0 ? tot : null,
      filaFal: { kling: statOf(kl.map(function (j) { return j.filaMs; })), flux: statOf(fx.map(function (j) { return j.filaMs; })), fotografia: statOf(ph.map(function (j) { return j.filaMs; })) },
      geracaoKling: Object.assign(statOf(kl.map(function (j) { return j.geracaoMs; })), { porClipe: kl.map(function (j) { return { passo: j.passo, filaMs: j.filaMs, geracaoMs: j.geracaoMs, ok: j.ok }; }) }),
      processamentoFlux: statOf(fx.map(function (j) { return j.geracaoMs + j.filaMs; })),
      fotografia: { servidorBirefnetMs: statOf(ph.map(function (j) { return j.geracaoMs + j.filaMs; })).somaMs, higienizacaoLocalMs: sumMs(/^Higieniza/), composicaoLocalMs: sumMs(/^compose/) },
      narracaoMs: sumMs(/^Locu/), mixagemMs: sumMs(/^Mixagem/), montagemMs: sumMs(/^Montagem/), exportacaoMs: sumMs(/^Exporta/),
      auditoriaMs: sumMs(/^auditoria clipe/) + sumMs(/^Auditoria final/),
      geracaoParalelaMs: sumMs(/^Gera..o paralela/),
      usd: (function () { var l = usdLedger(); return { servidor: window.__nxUsdServer || null, teto: l.cap || null, gastoEstimado: l.spent, passos: l.passos.length, estimativaTipica15s: usdEstimate(15), custoCompleto15s: fullCost(15) }; })(),
      identificacaoMs: sumMs(/^(Identific|Analis|Diretor)/i), mockupPremiumMs: sumMs(/mockup/i), downloadMs: sumMs(/^(download|baix)/i),
      caminhoCritico: criticalPath(J, tot),
      creditos: { cobrados: c.totalCobrado || 0, envios: c.envios || 0, reaproveitados: c.reaproveitados || 0, poupados: c.creditosEconomizados || 0, regeneracoesSemCobranca: c.regeneracoesSemCobranca || 0 },
      tentativas: { total: tent, falhas: fal, porPasso: TELE.tent, falhasPorPasso: TELE.falhas },
      obs: "tempos em ms de relógio de parede; fila = tempo em IN_QUEUE na fal.ai; geração = IN_PROGRESS; 'não medido' = 0/n=0"
    };
  }
  // V5.11: RELATÓRIO DE HOMOLOGAÇÃO (evidências do APP para cruzar com a auditoria objetiva do MP4: tools/homologar-mp4.cjs). Só leitura; nada é gerado nem cobrado.
  // v6.5: plano do diretor universal para o produto atual (nicho, formato, conceito, cenas) — só leitura, sem rede
  function diretorPlano() {
    try {
      var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || "") : ""; };
      if (!window.NX_DIRECTOR) return null;
      var pl = window.NX_DIRECTOR.planCampaign({ title: g("inlineProductName"), description: g("productDetailHint") }, {});
      var ro = null; try { ro = window.NX_ROUTER ? window.NX_ROUTER.planProduction({ title: g("inlineProductName"), description: g("productDetailHint") }, 15, {}) : null; } catch (e2) {}
      return { integracao: ro ? { padrao: ro.padraoDeCenas, tipos: ro.tiposUsados, cenas: ro.cenas.map(function (c) { return { n: c.n, planejado: c.tipoPlanejado, efetivo: c.tipoEfetivo, status: c.status }; }) } : null, nicho: pl.classificacao, formato: pl.formato, conceito: pl.conceito, cenarios: pl.cenarios, musica: pl.musica, auditoria: pl.auditoria.ok, avisos: pl.avisos };
    } catch (e) { return null; }
  }
  function relatorioHomologacao() {
    var last = window.__nxV5Last || {}, its = last.items || [], sec = last.sec || 15, plano = planoCinematografico(sec), ps = its.length ? productShare(its, sec) : null, au = its.length ? auditPlan(sec, its) : null;
    var firstDur = its.length ? its[0].nxDur : null, ids = {}, acts = (window.__nxV5Cache && window.__nxV5Cache.activities) || {}; Object.keys(acts).forEach(function (k) { if (acts[k]) ids[acts[k]] = (ids[acts[k]] || 0) + 1; });
    var A = window.__nxV5LastAudit || null, fid = window.__nxV5Fidelity || [];
    return {
      build: BUILD, geradoEm: new Date().toISOString(), duracaoPlanejadaS: sec,
      plano: { planos: plano.planos.length, cenasIndependentes: plano.cenasIndependentes, heroDuracaoS: plano.planos[plano.planos.length - 1].duracaoS, quadros: plano.quadrosTotal, primeiroPlano: { duracaoS: firstDur, produto: Boolean(its[0] && its[0].act && its[0].act.product) },
        produtoSegundos: ps ? Number(ps.seconds.toFixed(2)) : null, produtoShare: ps ? Number(ps.share.toFixed(3)) : null, whooshTimbres: Object.keys(window.__nxV5WhooshKinds || {}).length },
      auditoriaPlano: au ? au.checks.map(function (c) { return { id: c.id, ok: c.ok, info: c.info }; }) : null,
      auditoriaApp: A ? { ok: A.ok, linhas: A.rows.map(function (r) { return { ok: r.ok, t: r.t, i: r.i }; }) } : null,
      atividades: { distintas: Object.keys(ids).length, repetidas: Object.keys(ids).filter(function (k) { return ids[k] > 1; }) },
      pistasAudio: window.__nxStems || null, legenda: window.__nxCapLast || null, fidelidadeCor: fid.filter(function (x) { return x && x.score !== null; }).map(function (x) { return x.score; }),
      remix: { opcoes: window.__nxMixOpts || null, historico: window.__nxRemixLog || [] }, triagem: window.__nxV5Triagem || null,
      custo: costReport(), telemetria: telemetria(), diretor: diretorPlano(), roteiroAprovado: window.__nxApprovedScript || null, locucaoAutomatica: window.__nxVoiceLoop || null, roteiroFalado: window.__nxFinalSpokenScript || null, ocrRotulo: (window.__nxV5Ocr || []).map(function (x) { return { status: x.status, ratio: x.ratio, confianca: x.confianca, motivo: x.motivo, revisaoVisual: x.revisaoVisual }; })
    };
  }
  /* v9.2 — auditoria do plano do layout 3 (sem custo): contagem/duração, cortes secos, whoosh em cada corte, zoom de entrada, hero com movimento contínuo, clipes reais distintos */
  function auditPlanUgc(sec, its) {
    its = its || []; var checks = [], add = function (id, ok, info) { checks.push({ id: id, ok: !!ok, info: info }); }, d = ugcDurs(sec), tot = its.reduce(function (s, x) { return s + (x.nxDur || 0); }, 0);
    add("clipes_independentes", its.length === d.length && new Set(its.map(function (x) { return x.cutIdx; })).size === d.length, its.length + " clipes independentes (exigido " + d.length + ")");
    add("duracao_de_cada_clipe_1.5_2.5", its.every(function (x) { return x.nxDur >= 1.5 - 1e-6 && x.nxDur <= 2.5 + 1e-6; }), "cada janela entre 1,5 e 2,5 s");
    add("duracao_total", Math.abs(tot - ugcTotal(sec)) < 0.05 && Math.abs(tot - (Number(sec) || tot)) < 2.6, tot.toFixed(2) + "s (plano de " + ugcTotal(sec) + "s)");
    add("cortes_secos", its.every(function (x) { return x.act && x.act.trans === "hardCut" && !(x.v5Move && (x.v5Move.whip || x.v5Move.ramp)); }), "todos os cortes secos (sem whip/rampa/dissolve)");
    add("whoosh_em_cada_corte", its.length > 1 && its.every(function (x, i) { return x.act && typeof x.act.sfxKind === "number" && (i === 0 || x.act.whooshLevel > 0); }), "whoosh cravado em cada um dos " + Math.max(0, its.length - 1) + " cortes");
    add("zoom_nos_cortes", its.length > 0 && its.every(function (x) { var pu = x.v5Move && x.v5Move.punch; return pu && pu.amt >= 0.05 - 1e-9 && pu.amt <= 0.12 + 1e-9 && pu.dur >= 0.1 - 1e-9 && pu.dur <= 0.27 + 1e-9; }), "zoom de entrada 5–12% em 0,10–0,27 s em todo clipe");
    var last = its[its.length - 1];
    add("hero_final_em_movimento", !!last && last.act.heroFinal === true && !(last.v5Move && last.v5Move.settle) && Math.abs(last.v5Move.z1 - last.v5Move.z0) > 0.005, "último plano é o hero com movimento contínuo (sem congelar/estabilizar)");
    add("movimento_em_todo_plano", its.every(function (x) { return x.v5Move && (Math.abs(x.v5Move.z1 - x.v5Move.z0) > 0.005 || x.v5Move.pan); }), "todo plano tem movimento planejado");
    add("sem_foto_animada", its.every(function (x) { return x.type === "video"; }), "todos os planos vêm de clipes de vídeo real");
    add("sem_repeticao_consecutiva", its.every(function (x, i) { return i === 0 || x.url !== its[i - 1].url; }), "nenhum clipe repetido em sequência");
    return { ok: checks.every(function (c) { return c.ok; }), checks: checks };
  }
  function auditPlan(sec, its) {
    its = its || [];
    if (layoutFor(sec) === 3) return auditPlanUgc(sec, its);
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
    /* v8.4.2: plano REAL distinto = janela de tempo própria do clipe de vídeo (sem sobrepor outra do mesmo clipe); zoom digital sobre os mesmos quadros NÃO conta como plano */
    var wins = {}, realN = 0, dig = 0;
    its.forEach(function (x) { var w = wins[x.cutIdx] = wins[x.cutIdx] || [], s0 = x.sliceStart, e0 = x.sliceEnd; if (w.some(function (q) { return s0 < q[1] - 1e-6 && e0 > q[0] + 1e-6; })) dig++; else realN++; w.push([s0, e0]); });
    add("planos_reais_distintos", dig === 0 && Object.keys(wins).length >= (sec <= 12 ? 4 : 7), realN + " planos reais (janelas próprias de " + Object.keys(wins).length + " clipes); " + dig + " apenas zoom digital (não contam)");
    var tot = its.reduce(function (s, x) { return s + (x.nxDur || 0); }, 0);
    add("duracao_total", Math.abs(tot - sec) < 0.05, tot.toFixed(2) + "s de " + sec + "s");
    var hero = its.filter(function (x) { return x.act && x.act.heroFinal; })[0];
    add("hero_final", !!hero && Math.abs(hero.nxDur - (sec <= 12 ? 3.0 : 3.2)) < 0.05, hero ? "Hero final " + hero.nxDur.toFixed(2) + "s" : "ausente");
    var ps = productShare(its, sec);
    add("produto_60pct", ps.share >= 0.72 && ps.share <= 0.88, "produto reconhecível em " + ps.seconds.toFixed(1) + "s de " + sec + "s (" + (ps.share * 100).toFixed(0) + "%; alvo 75–85%)"); /* v8.8: produto protagonista (id mantido por compatibilidade) */
    var prodKinds = {}; its.forEach(function (x) { if (x.act && x.act.product) prodKinds[x.act.v5Kind] = 1; });
    var dist = Object.keys(prodKinds); add("produto_distribuido", dist.indexOf("b1") >= 0 && dist.indexOf("bp") >= 0 && dist.indexOf("b3") >= 0, "produto na abertura (b1), no meio (" + (its.filter(function (x) { return x.act && x.act.v5Kind === "bp"; }).length) + " planos de produto) e no hero final");
    var prodPl = its.filter(function (x) { return x.act && x.act.product && !x.v5Move.macro; });
    var zbad = prodPl.filter(function (x) { var lo = Math.min(x.v5Move.z0, x.v5Move.z1), hi = Math.max(x.v5Move.z0, x.v5Move.z1); return lo < 1.03 - 1e-6 || hi > 1.08 + 1e-6; });
    add("zoom_produto_4a8", prodPl.length > 0 && zbad.length === 0, "planos de apresentação do produto entre 1.03x e 1.08x (zoom suave de 3% a 6%+)" + (zbad.length ? " — violado" : ""));
    var macros = its.filter(function (x) { return x.v5Move && x.v5Move.macro; });
    var mbad = macros.filter(function (x) { var d = x.v5Move.z1 - x.v5Move.z0; return d < 0.08 - 1e-6 || d > 0.15 + 1e-6; });
    add("macro_rotulo_8a15", macros.length > 0 ? mbad.length === 0 : (productCount(sec) === 1), macros.length ? macros.length + " aproximações macro do rótulo (+8% a +15%)" : "sem macro (clipe de produto único em 10s)");
    var orbs = its.filter(function (x) { return x.act && x.act.bpMove === "orbit"; });
    add("orbita_produto", orbs.length > 0 && its.some(function (x) { return x.v5Move && x.v5Move.settle; }), orbs.length + " planos de órbita 5°–12° (prompt do clipe) + estabilização final no Hero");
    add("sem_foto_animada", its.every(function (x) { return x.type === "video"; }), "todos os planos vêm de clipes de vídeo real (nenhuma foto com zoom/pan digital)");
    var pans = its.filter(function (x) { return x.act && x.act.product && x.v5Move && !x.v5Move.macro; });
    var panOk = pans.every(function (x) { var pc = Math.abs(x.v5Move.pan) * 2 / 1080; return pc >= 0.03 && pc <= 0.05; });
    var alt = true; for (var q = 1; q < pans.length; q++) { if (Math.sign(pans[q].v5Move.pan) === Math.sign(pans[q - 1].v5Move.pan)) alt = false; }
    add("hero_deslocamento_lateral", pans.length > 0 && panOk, "deslocamento lateral do produto " + (pans.length ? (Math.abs(pans[0].v5Move.pan) * 2 / 1080 * 100).toFixed(1) : "0") + "% do quadro (3%–5%)" + (alt ? ", alternando direita/esquerda" : ""));
    var punches = its.filter(function (x) { return x.v5Move && x.v5Move.punch; });
    var punchOkAll = its.length > 0 && its.every(function (x) { var pu = x.v5Move && x.v5Move.punch; if (!pu) return false; var micro = !!pu.micro, lo = micro ? 0.02 : 0.05, hi = micro ? 0.04 : (x.act && x.act.product ? 0.08 : 0.12); return pu.amt >= lo - 1e-9 && pu.amt <= hi + 1e-9 && pu.dur >= 0.10 && pu.dur <= 0.27; });
    add("zoom_nos_cortes", punchOkAll, punches.length + "/" + its.length + " planos com zoom de ENTRADA (principais 5–12%, produto ≤ 8%, microcortes 2–4%; 0,10–0,27s) • " + its.filter(function (x) { return x.v5Move && x.v5Move.whip; }).length + " whip-pans • " + its.filter(function (x) { return x.v5Move && x.v5Move.ramp; }).length + " speed-ramps");
    var kinds = {}; its.forEach(function (x) { if (x.act && typeof x.act.sfxKind === "number") kinds[x.act.sfxKind] = 1; });
    add("whooshes_direcionais", Object.keys(kinds).length >= 4, Object.keys(kinds).length + " timbres de whoosh planejados (rápido/grave/metálico/ascendente/reverso/descendente)");
    add("whoosh_em_cada_corte", its.length > 0 && its.every(function (x) { return x.act && typeof x.act.sfxKind === "number"; }), "whoosh cravado no frame de CADA troca de plano (" + its.length + " cortes, pico em t=corte)");
    add("movimento_em_todo_plano", its.every(function (x) { return x.v5Move && (Math.abs(x.v5Move.z1 - x.v5Move.z0) > 0.005 || x.v5Move.pan || x.v5Move.punch || x.v5Move.whip); }), "todo plano tem zoom/deslocamento/punch (nenhum corte seco sem reforço)");
    add("abertura_com_produto", its.length > 0 && !!(its[0].act && its[0].act.product) && its[0].nxDur <= 1.2 + 1e-6, its.length ? "1º plano " + its[0].nxDur.toFixed(2) + "s " + (its[0].act && its[0].act.product ? "com o produto" : "SEM produto") + " (exigido: produto reconhecível nos primeiros 1,2 s)" : "sem planos");
    var capBad = its.filter(function (x) { var n = captionPlacement(x, 0.035), c = captionPlacement(x, 0.085); return n.sobrepoe || c.sobrepoe || n.center + 0.0175 > CAP_SAFE_BOTTOM + 1e-6 || c.center + 0.0425 > CAP_SAFE_BOTTOM + 1e-6; });
    add("legenda_fora_do_rotulo", capBad.length === 0, capBad.length ? capBad.length + " plano(s) sem posição de legenda livre do rótulo" : "legenda e CTA sempre fora da zona do rótulo e dentro de 72,5%");
    var demo = its.filter(function (x) { return x.act && x.act.demo; });
    add("demonstracao_real", demo.length > 0, demo.length ? "demonstração real de uso (" + demo[0].act.demoKey + ") com sons de uso" : "ausente");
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
    pet: ["pet", "brinquedos", "universal"], generic: ["universal", "fitness"],
    luxury: ["universal", "beleza"], food: ["cozinha", "universal"], appliance: ["cozinha", "casa", "universal"], tools: ["ferramentas", "universal"], kids: ["brinquedos", "universal"], outdoor: ["fitness", "universal"]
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
    var tried = [], tracks = (await ensureCatalog()).filter(function(t){return t.license === "CC0" && !t.excluded && t.auto !== false;}), th = opts.theme || theme(), want = TRACK_NICHES[th] || TRACK_NICHES.generic;
    var cand = [];
    var push = function (t) { if (t && t.file && cand.indexOf(t) < 0) cand.push(t); };
    var byName = function (n) { return tracks.filter(function (t) { return trackName(t.file) === n; })[0]; };
    var hot = function (t) { return t.energetic === true && Number(t.bpm) >= 120 && t.auto !== false && !t.excluded; };
    // Fitness/suplementos: SOMENTE 135–155 BPM (rock industrial/trap/phonk/EDM) enquanto houver faixa; demais nichos: energética >= 120 BPM
    var strict = th === "sport", inRange = function (t) { return Number(t.bpm) >= 135 && Number(t.bpm) <= 155; };
    var pre = trackName(opts.preferred) || (th === "sport" ? "track-008.mp3" : ""); if (pre) { var pt = byName(pre); if (pt && hot(pt) && (!strict || inRange(pt))) push(pt); }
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
      return s >= 10 && s <= 30 && (Boolean(window.__nxHeroPngDataUrl) || window.__nxV5FinalizeActive === true); /* v8.3.7: FINALIZAR com 9/9 clipes usa SEMPRE o caminho V5 (sem Hero) — nunca o legado pago */
    } catch (e) { return Boolean(window.__nxHeroPngDataUrl); }
  }

  // v6.5: tipo de produto para a política de prompts de produto (allowlist do servidor): rigid | wear | timepiece | fragrance
  function productKind() {
    try {
      var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || "") : ""; };
      var dc = window.NX_DIRECTOR && window.NX_DIRECTOR.classify({ title: g("inlineProductName"), description: g("productDetailHint") });
      return dc && dc.status === "ok" ? window.NX_DIRECTOR.kindOf(dc.domain) : "rigid";
    } catch (e) { return "rigid"; }
  }
  // ---------------------------------------------------------------- tema do nicho (allowlist do servidor)
  function theme() {
    var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || "") : ""; };
    var txt = (g("inlineProductName") + " " + g("productDetailHint")).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    try { if (typeof window.NX_PRODUCT_IS_SPORT_SUPP === "function" && window.NX_PRODUCT_IS_SPORT_SUPP()) return "sport"; } catch (e) {}
    try { var dc = window.NX_DIRECTOR && window.NX_DIRECTOR.classify({ title: g("inlineProductName"), description: g("productDetailHint") }); if (dc && dc.status === "ok") return window.NX_DIRECTOR.themeOf(dc.domain); } catch (e) {} // v6.5: diretor universal (120 nichos); baixa confiança cai nas regex abaixo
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
  // ---------------------------------------------------------------- V5.5: FONTE ÚNICA DE VERDADE (áudio = legenda)
  // finalSpokenScript é a string EXATA enviada ao TTS e a mesma usada pela legenda do Canvas 2D (sincronizada pelos timestamps reais do áudio).
  function finalSpokenScript(raw) {
    var t = String(raw == null ? "" : raw).replace(/\s+/g, " ").trim();
    try { if (window.NEXORA_AUDIO_STUDIO && typeof window.NEXORA_AUDIO_STUDIO.fixPtAccents === "function") t = window.NEXORA_AUDIO_STUDIO.fixPtAccents(t) || t; } catch (e) {}
    try { if (typeof window.NX_SHIELD_TIKTOK_COPY === "function") t = window.NX_SHIELD_TIKTOK_COPY(t) || t; } catch (e) {}
    return t.replace(/\s{2,}/g, " ").trim();
  }
  function normWords(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean); }
  // v7.6: lista ÚNICA de clichês = a do diretor (o gerador e o auditor nunca divergem); "monohidratada em pó" saiu: é o NOME do produto, não clichê.
  var CLICHE_FALLBACK = /acabamento\s+firme|todo\s+dia\s+conta|sem\s+atalhos|cada\s+treino\s+conta|qualidade\s+que\s+impressiona|faz\s+diferen[çc]a|voc[êe]\s+merece\s+o\s+melhor/i;
  function clicheList() { try { return (window.NX_DIRECTOR && window.NX_DIRECTOR.CLICHE_RX) || CLICHE_FALLBACK; } catch (e) { return CLICHE_FALLBACK; } }
  function clicheHits(t, name) {
    var x = String(t || ""), n = String(name || "").trim(); if (n.length > 2) x = x.replace(new RegExp(n.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&"), "ig"), " ");
    var seen = {}, out = []; (x.match(new RegExp(clicheList().source, "gi")) || []).forEach(function (m) { m = m.toLowerCase().replace(/\s+/g, " "); if (!seen[m]) { seen[m] = 1; out.push(m); } }); return out;
  }
  var CART_FALLBACK = /(?:(?:adicion\w*|colo[cq]\w*|jog\w*|pon\w*|clic\w*|toqu\w*|aperte\w*|acess\w*|v[aá]|vai|ir|finaliz\w*|compr\w*|garant\w*)\s+(?:\S+\s+){0,3}?(?:no|ao|pelo|[àa]o)\s+carrinhos?(?!\s+(?:de|do|da|infantil|infantis|el[eé]tric\w*|autom\w*|rosa|azul|vermelho|preto|branco))|carrinhos?\s+(?:laranja|amarelo|abaixo|aqui\s+embaixo|do\s+tiktok|da\s+loja)|(?:bot[aã]o|[ií]cone)\s+(?:d[oe]\s+)?carrinho)/i;
  function cartIssue(t, name) { try { if (window.NX_DIRECTOR && window.NX_DIRECTOR.cartIssue) return window.NX_DIRECTOR.cartIssue(t, name); } catch (e) {} var x = String(t || ""), n = String(name || "").trim(); if (n.length > 2) x = x.replace(new RegExp(n.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&"), "ig"), " "); var m = x.match(CART_FALLBACK) || x.match(/link\s+(?:abaixo|na\s+bio)/i); return m ? m[0].toLowerCase() : ""; }
  function nameRepeats(t, name, sec) { var n = normWords(name).join(" "); if (!n || n.split(" ").length < 2) return 0; var c = (" " + normWords(t).join(" ") + " ").split(" " + n + " ").length - 1, mx = Number(sec) <= 17 ? 1 : Number(sec) <= 24 ? 2 : 3; return c > mx ? c : 0; }
  var CLAIM_RX = /(?:pura|muita|explos[ãa]o\s+de|dose\s+de)\s+energia|energia\s+(?:imediata|instant[âa]nea|na\s+hora)|efeito\s+(?:imediato|instant[âa]neo)|resultado\s+(?:garantido|imediato)|estimulante|queima\s+gordura|emagrece/i;
  // V5.8: COERÊNCIA SEMÂNTICA produto × argumento. Vocabulário "assinatura" por categoria: termo de OUTRA categoria que não aparece no anúncio/rótulo do produto reprova a frase;
  // alegações verificáveis (impermeável, potência, garantido...) só passam se constarem do texto do produto. Não é filtro de palavra isolada: depende do produto.
  var SEM_SIG = {
    supplement: "massa muscular|treino|dosador|shaker|whey|creatina|proteina|performance|suplement",
    tech: "bateria|conectividade|bluetooth|processador|autonomia|carregamento|tela|wi-?fi",
    fashion: "tecido|caimento|costura|modelagem|vestir|estilo|elegancia|pulseira|mostrador|relogio",
    beauty: "hidrata|fragrancia|aroma|perfume|maquiagem|cabelo|pele|skincare",
    home: "cozinha|limpeza|organiza|utensilio|antiaderente|decoracao",
    tool: "furadeira|ferramenta|resistencia do aco|torque|parafus",
    pet: "cachorro|gato|pet\b|racao"
  };
  var SEM_CLAIM = /impermeab|[àa]\s+prova\s+d.?\s*[áa]gua|resistente\s+[àa]\s+[áa]gua|pot[êe]ncia|garantid[oa]|certificad[oa]|aprovad[oa]\s+pel|cl[íi]nicamente|dermatologicamente|\d+\s*(?:g|mg|ml|w|watts|horas|h)\b/i;
  var SEM_GENERIC = /acabamento\s+(?:firme|de\s+alto\s+padr[ãa]o)|design\s+firme|praticidade\s+que\s+surpreende|pegada\s+firme|firmeza\s+e\s+precis[ãa]o|qualidade\s+que\s+impressiona|faz\s+diferen[çc]a/i;
  function semCategory(txt) {
    var t = String(txt || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(), best = "generic", bn = 0;
    Object.keys(SEM_SIG).forEach(function (k) { var m = t.match(new RegExp("\\b(?:" + SEM_SIG[k] + ")", "g")); if (m && m.length > bn) { bn = m.length; best = k; } });
    if (/\b(creatina|whey|suplement|proteina|pre.?treino|bcaa|termogenic|colageno)\b/.test(t)) return "supplement";
    if (/\b(relogio|smartwatch|pulseira)\b/.test(t)) return /smartwatch/.test(t) ? "tech" : "fashion";
    if (/\b(perfume|colonia|body.?splash|fragrancia)\b/.test(t)) return "beauty";
    return best;
  }
  // v7.6.1: a categoria semântica também respeita a classificação do DIRETOR (mesma fonte do gerador) — vitaminas, meias esportivas etc. não ficam "generic" e reprovam o próprio roteiro do diretor
  var DIR_CATS = { supplement: ["supplement"], fitness_eq: ["supplement"], activewear: ["fashion", "supplement"], apparel: ["fashion"], swim: ["fashion"], watch: ["fashion"], jewelry: ["fashion"], eyewear: ["fashion"], bags: ["fashion"], footwear: ["fashion"], fragrance: ["beauty"], beauty: ["beauty"], health: ["beauty"], tech: ["tech"], audio: ["tech"], music: ["tech"], home: ["home"], cleaning: ["home"], office: ["home"], appliance: ["home"], food: ["home"], coffee: ["home"], tools: ["tool"], auto: ["tool"], garden: ["tool"], outdoor: ["tool"], pet: ["pet"] };
  function dirCats(txt) { try { var D = window.NX_DIRECTOR, c = D && D.classify({ title: String(txt || "") }); return c && c.status === "ok" ? (DIR_CATS[c.domain] || []) : []; } catch (e) { return []; } }
  function semanticIssues(script, productText) {
    var cat = semCategory(productText), extraCats = dirCats(productText), pt = String(productText || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(), out = [];
    String(script || "").split(/(?<=[.!?])\s+/).forEach(function (sent, i) {
      var n = sent.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(), why = "";
      if (SEM_GENERIC.test(n)) why = "frase genérica de preenchimento";
      Object.keys(SEM_SIG).forEach(function (k) {
        if (why || k === cat || extraCats.indexOf(k) >= 0) return;
        var m = n.match(new RegExp("\\b(?:" + SEM_SIG[k] + ")"));
        if (m && pt.indexOf(m[0]) < 0) why = "argumento de outra categoria (" + k + ": \"" + m[0] + "\") em produto de " + cat;
      });
      var c = n.match(SEM_CLAIM); if (!why && c && pt.indexOf(c[0].trim()) < 0) why = "alegação sem respaldo no anúncio (\"" + c[0].trim() + "\")";
      if (why) out.push({ i: i, sent: sent, why: why });
    });
    return { category: cat, issues: out };
  }
  // remove só as frases reprovadas (preserva a abertura, o nome comercial e a CTA final)
  function sanitizeScript(script, productText) {
    var sents = String(script || "").split(/(?<=[.!?])\s+/), si = semanticIssues(script, productText), bad = {};
    si.issues.forEach(function (x) { bad[x.i] = 1; });
    var kept = sents.filter(function (x, i) { return !bad[i] || i === sents.length - 1 || /sacolinha/i.test(x); });
    return { text: kept.join(" ").replace(/\s{2,}/g, " ").trim(), removed: si.issues };
  }
  // auditoria da copy: nome comercial real citado, sem clichê, sem alegação sem respaldo, sem "carrinho"/"link abaixo", CTA completa no fim
  function auditScript(script, name, productText, sec) {
    var t = String(script || ""), rows = [];
    var toks = normWords(name).filter(function (w) { return w.length >= 3 && !/^(?:de|da|do|das|dos|em|com|para|por|sem|ou|po|pote|kg|sabor|original|oficial|novo|nova|kit|\d+[a-z]*)$/.test(w); }).slice(0, 3), ns = " " + normWords(t).join(" ") + " ";
    var hit = toks.filter(function (w) { return ns.indexOf(" " + w) >= 0; });
    rows.push({ id: "nome_comercial", ok: !toks.length || hit.length >= Math.min(2, toks.length), info: name ? "\"" + name + "\" → " + hit.length + "/" + toks.length + " termos citados" : "sem nome comercial" });
    var ch = clicheHits(t, name); rows.push({ id: "sem_cliche", ok: ch.length === 0, info: ch.length ? "clichê(s) no roteiro: “" + ch.join("”, “") + "”" : "sem clichês", hits: ch });
    var rp = nameRepeats(t, name, sec); rows.push({ id: "nome_sem_repeticao", ok: !rp, info: rp ? "o nome comercial aparece " + rp + "x (repetição desnecessária)" : "nome citado sem repetição" });
    rows.push({ id: "sem_alegacao_sem_respaldo", ok: !CLAIM_RX.test(t), info: "sem 'pura energia'/efeito imediato/estimulante" });
    var cw = cartIssue(t, name); rows.push({ id: "sem_palavras_proibidas", ok: !cw, info: cw ? "referência comercial proibida: “" + cw + "”" : "sem referência comercial a carrinho/link" });
    var sem = semanticIssues(t, productText || name || ""); rows.push({ id: "coerencia_semantica", ok: sem.issues.length === 0, info: sem.issues.length ? sem.issues.map(function (x) { return x.why; }).join("; ") : "argumentos coerentes com a categoria " + sem.category });
    rows.push({ id: "cta_final", ok: /clique\s+na\s+sacolinha\s+aqui\s+embaixo|toque\s+na\s+sacolinha/i.test(t.slice(-90)), info: t.slice(-44) });
    return { ok: rows.every(function (r) { return r.ok; }), rows: rows };
  }

  // v7.6: CORREÇÃO AUTOMÁTICA do roteiro gerado pela própria IA (máx. 3 passes + 1 substituição pelo diretor; nunca laço infinito; a auditoria NÃO é desligada).
  // ctx: { nome, productText, sec, input, seed }. Roteiro digitado pelo usuário NÃO passa por aqui (é respeitado).
  var HARD_ROWS = /sem_cliche|coerencia_semantica|sem_palavras_proibidas|sem_alegacao|nome_sem_repeticao/;
  function repairScript(script, ctx) {
    ctx = ctx || {}; var name = ctx.nome || "", pt = ctx.productText || name, sec = ctx.sec || 15, passos = [], t = finalSpokenScript(script), D = null;
    try { D = window.NX_DIRECTOR || null; } catch (e) {}
    var bad = function (x) { return auditScript(x, name, pt, sec).rows.filter(function (r) { return !r.ok && HARD_ROWS.test(r.id); }); };
    var sents = function (x) { return x.split(/(?<=[.!?])\s+/); };
    var first = bad(t), pass = 0;
    while (pass < 3) {
      var b = bad(t); if (!b.length) break; pass++; var before = t, cta = /sacolinha/i;
      if (b.some(function (r) { return r.id === "sem_cliche"; })) { var ss = sents(t); t = ss.filter(function (x, i) { return i === ss.length - 1 || cta.test(x) || !clicheHits(x, name).length; }).join(" "); passos.push("removida(s) frase(s) com clichê"); }
      if (b.some(function (r) { return r.id === "nome_sem_repeticao"; }) && D && D.limitNameMentions) { t = D.limitNameMentions(t, (ctx.input && D.productShort ? D.productShort(ctx.input) : name), Number(sec) <= 17 ? 1 : Number(sec) <= 24 ? 2 : 3); passos.push("menções repetidas do nome reduzidas"); }
      if (b.some(function (r) { return /coerencia_semantica|sem_alegacao/.test(r.id); })) { var sz = sanitizeScript(t, pt); if (sz.removed.length && sz.text.length > 40) { t = sz.text; passos.push("removida(s) " + sz.removed.length + " frase(s) incoerente(s)"); } }
      if (b.some(function (r) { return r.id === "sem_palavras_proibidas"; })) { var s3 = sents(t); t = s3.filter(function (x, i) { return i === s3.length - 1 || !cartIssue(x, name); }).join(" "); passos.push("removido termo proibido"); }
      t = t.replace(/\s{2,}/g, " ").trim(); if (t === before) break;
    }
    var short = false; try { var cr = D && D.charRange ? D.charRange(sec) : null; short = !!(cr && t.length < cr.min * 0.6 && !(D && D.isOwn && D.isOwn(t))); /* v8.7.2: texto curto do próprio diretor é aceito (sem preenchimento) */ } catch (e) {}
    if ((bad(t).length || short) && D && D.scriptFor && ctx.input) { try { var alt = D.scriptFor(ctx.input, sec, { seed: (ctx.seed || "r") + ":v76" }); if (alt && alt.text) { t = finalSpokenScript(alt.text); passos.push(short ? "texto curto demais após a limpeza: roteiro substituído pelo do diretor" : "substituído pelo roteiro aprovado do diretor"); } } catch (e) {} }
    var rest = bad(t);
    return { text: t, ok: rest.length === 0, passos: passos, inicial: first.map(function (r) { return r.id + ": " + r.info; }), restantes: rest.map(function (r) { return r.id + ": " + r.info; }), alterado: passos.length > 0 };
  }
  // sincronia voz/legenda: as palavras dos blocos de legenda (sem o bloco de reforço da CTA) precisam ser as MESMAS do roteiro falado, na mesma ordem
  function captionSync(script, blocks, voiceStart, voiceEnd, sec) {
    var sw = normWords(script), cw = [], first = Infinity, last = 0;
    (blocks || []).forEach(function (b) { if (b.hold) return; (b.words || []).forEach(function (w) { cw = cw.concat(normWords(w.text)); }); first = Math.min(first, b.start); last = Math.max(last, b.end); });
    var n = Math.max(sw.length, cw.length), same = 0; for (var i = 0; i < Math.min(sw.length, cw.length); i++) if (sw[i] === cw[i]) same++;
    var match = n ? same / n : 0, lo = Number(sec) - 1.4, hi = Number(sec) - 0.6;
    return { match: match, ok: match >= 0.97 && Number.isFinite(first) && Math.abs(first - 0.10) <= 0.12 && voiceEnd >= lo - 0.001 && voiceEnd <= hi + 0.001, scriptWords: sw.length, captionWords: cw.length, firstStart: Number.isFinite(first) ? first : null, lastEnd: last, voiceEnd: voiceEnd };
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
  // V5.6: espera via Web Worker (index.html: NX_WSLEEP) — sem throttling quando a aba fica em segundo plano
  function sleep(ms) { return typeof window.NX_WSLEEP === "function" ? window.NX_WSLEEP(ms) : new Promise(function (r) { setTimeout(r, ms); }); }
  function aborted(signal) { if (signal && signal.aborted) throw new Error("ABORTED_RUN"); }
  function fatal(e) { return e && (e.code === "INSUFFICIENT_CREDITS" || e.code === "V5_BAD_TOKEN" || e.code === "FAL_BALANCE_EXHAUSTED" || e.code === "USD_BUDGET" || e.code === "V5_USD_BUDGET" || e.code === "NX_RELEASE_LOCKED" || e.code === "NX_PILOT_STEP_BLOCKED" || e.code === "NX_PILOT_FORBIDDEN" || e.code === "NX_POLL_FORBIDDEN" || e.code === "NX_JOB_REVIEW_REQUIRED" || /(^|→ )ABORTED_RUN$/.test(String(e.message || ""))); } /* v5.11: o erro de cancelamento recebe o prefixo do passo (tagErr) — continua fatal e NÃO apaga o registro do job pendente */

  // Poll somente leitura; uma falha que precisa de conciliação é fatal e preserva o job.
  async function poll(r, signal, onState, tag) {
    if (r.imageUrl || r.videoUrl) return r;
    // V5.6: sessão de até 600s; job já IN_PROGRESS na fal.ai NUNCA é abortado (já está pago e rodando) — só jobs ainda na fila respondem ao cancelamento
    var t0 = Date.now(), errs = 0, i = 0, inProg = false, tProg = 0, teleDone = false, teleNote = function (ok) { if (tag && !teleDone) { teleDone = true; var now = Date.now(); teleJob(tag, (tProg || now) - t0, tProg ? now - tProg : 0, now - t0, ok); } };
    while (Date.now() - t0 < 600000) {
      if (!inProg) aborted(signal);
      try {
        var res = await api({ task: "poll", statusUrl: r.statusUrl, responseUrl: r.responseUrl }, inProg ? undefined : signal);
        errs = 0;
        var st = String(res.status || "").toUpperCase();
        inProg = st === "IN_PROGRESS"; if (inProg && !tProg) tProg = Date.now();
        if (st === "COMPLETED") { teleNote(true); return res; }
        if (onState) onState(st === "IN_QUEUE" ? "fila • " + Math.round((Date.now() - t0) / 1000) + "s" : "GPU • " + Math.round((Date.now() - t0) / 1000) + "s");
      } catch (e) {
        if (e.message === "ABORTED_RUN" || e.failed) { teleNote(false); throw e; }
        if (e.status && e.status >= 400 && e.status < 500 && !e.transient) throw e;
        if (++errs >= 8) throw new Error("Instabilidade na fila: " + e.message);
      }
      i++;
      await sleep(i < 12 ? 1200 : i < 40 ? 2000 : 3000); // V5.7: polling adaptativo (1,2s no início → 2s → 3s) na fila queue.fal.run
    }
    var te = new Error("Timeout: o fal.ai não concluiu o job em 600s (fila queue.fal.run, status_url " + String(r.statusUrl || "").slice(-60) + ")"); te.timeout = true; throw te;
  }

  // ---------------------------------------------------------------- V5.5: HIGIENIZAÇÃO + VALIDAÇÃO DE MÁSCARA (mão/dedos/unhas e rótulo)
  // Nenhuma cena de produto/Hero usa a foto original: só o recorte higienizado (FLUX.2 Edit + birefnet) APROVADO por esta validação.
  function skinPx(r, g, b) {
    var cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    return r > 95 && g > 40 && b > 20 && r > g && r > b && (mx - mn) > 15 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173;
  }
  // maior componente conexo de pele (4-vizinhos) em uma máscara w×h; devolve { size, touchesEdge }
  function largestBlob(mask, w, h, edgeBox) {
    var seen = new Uint8Array(w * h), best = 0, bestEdge = false, stack = [], i, p;
    for (i = 0; i < w * h; i++) {
      if (!mask[i] || seen[i]) continue;
      var size = 0, edge = false; stack.length = 0; stack.push(i); seen[i] = 1;
      while (stack.length) {
        p = stack.pop(); size++;
        var x = p % w, y = (p / w) | 0;
        if (x <= edgeBox.x0 + 1 || x >= edgeBox.x1 - 1 || y <= edgeBox.y0 + 1 || y >= edgeBox.y1 - 1) edge = true;
        if (x > 0 && mask[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
        if (x < w - 1 && mask[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
        if (y > 0 && mask[p - w] && !seen[p - w]) { seen[p - w] = 1; stack.push(p - w); }
        if (y < h - 1 && mask[p + w] && !seen[p + w]) { seen[p + w] = 1; stack.push(p + w); }
      }
      if (size > best) { best = size; bestEdge = edge; }
    }
    return { size: best, touchesEdge: bestEdge };
  }
  // mode "alpha": o produto é o que tem alfa > 128; mode "white": produto = tudo que não é branco puro (JPEG achatado)
  function analyzeProduct(src, mode) {
    var S = 192, sc = Math.min(1, S / Math.max(src.width, src.height)), w = Math.max(8, Math.round(src.width * sc)), h = Math.max(8, Math.round(src.height * sc));
    var c = document.createElement("canvas"); c.width = w; c.height = h; var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(src, 0, 0, w, h);
    var d = g.getImageData(0, 0, w, h).data, solid = new Uint8Array(w * h), skin = new Uint8Array(w * h), lum = new Float32Array(w * h), area = 0, x0 = w, y0 = h, x1 = -1, y1 = -1, i, x, y;
    for (i = 0; i < w * h; i++) {
      var r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3], al = a / 255, Y = 0.3 * r + 0.59 * gg + 0.11 * b;
      lum[i] = al * Y + (1 - al) * 255;
      var on = mode === "alpha" ? a > 128 : !(r > 238 && gg > 238 && b > 238);
      if (!on) continue;
      solid[i] = 1; area++; x = i % w; y = (i / w) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (skinPx(r, gg, b)) skin[i] = 1;
    }
    if (x1 < 0) return { w: w, h: h, area: 0, areaFrac: 0, fill: 0, skinLargest: 0, skinEdge: false, lum: new Float32Array(576), bbox: null };
    var blob = largestBlob(skin, w, h, { x0: x0, y0: y0, x1: x1, y1: y1 });
    // vetor de luminância 24×24 da região central (60%×60%) da caixa do produto: assinatura do rótulo
    var bw = x1 - x0 + 1, bh = y1 - y0 + 1, cx0 = x0 + bw * 0.2, cy0 = y0 + bh * 0.2, cw = bw * 0.6, ch = bh * 0.6, v = new Float32Array(576);
    for (y = 0; y < 24; y++) for (x = 0; x < 24; x++) {
      var sx = Math.min(w - 1, Math.max(0, Math.round(cx0 + cw * (x + 0.5) / 24))), sy = Math.min(h - 1, Math.max(0, Math.round(cy0 + ch * (y + 0.5) / 24)));
      v[y * 24 + x] = lum[sy * w + sx];
    }
    return { w: w, h: h, area: area, areaFrac: area / (w * h), fill: area / (bw * bh), skinLargest: blob.size / Math.max(1, area), skinEdge: blob.touchesEdge, lum: v, bbox: { x0: x0, y0: y0, x1: x1, y1: y1 } };
  }
  function pearson(a, b) {
    var n = Math.min(a.length, b.length), ma = 0, mb = 0, i; for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
    var num = 0, da = 0, db = 0; for (i = 0; i < n; i++) { var x = a[i] - ma, y = b[i] - mb; num += x * y; da += x * x; db += y * y; }
    return da > 0 && db > 0 ? num / Math.sqrt(da * db) : 0;
  }
  // v7.3 — CORRELAÇÃO DE RÓTULO ALINHADA E MASCARADA. A versão anterior comparava a luminância 24×24 do centro da CAIXA de cada imagem: se a foto original tinha fundo
  // colorido (caixa = imagem inteira), mão/braço dentro da caixa, ou o produto foi reenquadrado, as duas assinaturas cobriam regiões DIFERENTES e a correlação caía (0,19) mesmo com rótulo intacto.
  // Agora: ambas na MESMA grade; só pixels do produto (alfa do recorte), sem pele (mão) em nenhuma das imagens e longe da borda do recorte (halo de fundo removido); busca de deslocamento/escala pequena; limites de aprovação INALTERADOS.
  function labelCorrCore(cutLum, cutMask, origLum, w, h) {
    var x0 = w, y0 = h, x1 = -1, y1 = -1, i, x, y;
    for (i = 0; i < w * h; i++) if (cutMask[i]) { x = i % w; y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { corr: 0, n: 0 };
    var bw = x1 - x0 + 1, bh = y1 - y0 + 1, rx0 = Math.round(x0 + bw * 0.15), rx1 = Math.round(x1 - bw * 0.15), ry0 = Math.round(y0 + bh * 0.15), ry1 = Math.round(y1 - bh * 0.15);
    var pts = []; for (y = ry0; y <= ry1; y++) for (x = rx0; x <= rx1; x++) if (cutMask[y * w + x]) pts.push(y * w + x);
    if (pts.length < 300) return { corr: 0, n: pts.length };
    var best = { corr: -1, n: 0, dx: 0, dy: 0, s: 1 }, cx = w / 2, cy = h / 2, S = [0.92, 1, 1.08], D = [-6, -4, -2, 0, 2, 4, 6], si, dxi, dyi, k;
    for (si = 0; si < S.length; si++) for (dyi = 0; dyi < D.length; dyi++) for (dxi = 0; dxi < D.length; dxi++) {
      var sc = S[si], dx = D[dxi], dy = D[dyi], sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, n = 0;
      for (k = 0; k < pts.length; k++) {
        var p = pts[k], px = p % w, py = (p / w) | 0, ox = Math.round((px - cx) / sc + cx + dx), oy = Math.round((py - cy) / sc + cy + dy);
        if (ox < 0 || oy < 0 || ox >= w || oy >= h) continue;
        var ov = origLum[oy * w + ox]; if (ov < 0) continue; // < 0 = pixel inválido (pele na original)
        var a = cutLum[p]; n++; sa += a; sb += ov; saa += a * a; sbb += ov * ov; sab += a * ov;
      }
      if (n < pts.length * 0.6) continue;
      var va = saa - sa * sa / n, vb = sbb - sb * sb / n, cv = sab - sa * sb / n, r = va > 1e-6 && vb > 1e-6 ? cv / Math.sqrt(va * vb) : 0;
      if (r > best.corr) best = { corr: r, n: n, dx: dx, dy: dy, s: sc };
    }
    if (best.corr < -0.99) return { corr: 0, n: 0 };
    return best;
  }
  // wrapper de navegador: origSrc (imagem enviada ao FLUX, achatada) e cutSrc (recorte higienizado com alfa) → mesma grade 128 px de largura
  function labelAlign(origSrc, cutSrc) {
    try {
      var W = 128, H = Math.max(16, Math.round(W * cutSrc.height / cutSrc.width));
      var mk = function (src, flat) { var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d", { willReadFrequently: true }); if (flat) { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); } g.drawImage(src, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
      var cd = mk(cutSrc, false), od = mk(origSrc, true), cl = new Float32Array(W * H), ol = new Float32Array(W * H), cm = new Uint8Array(W * H), i;
      for (i = 0; i < W * H; i++) {
        var r = cd[i * 4], g2 = cd[i * 4 + 1], b = cd[i * 4 + 2], a = cd[i * 4 + 3]; cl[i] = 0.3 * r + 0.59 * g2 + 0.11 * b; cm[i] = a > 200 && !skinPx(r, g2, b) ? 1 : 0;
        var R = od[i * 4], G = od[i * 4 + 1], B = od[i * 4 + 2]; ol[i] = skinPx(R, G, B) ? -1 : 0.3 * R + 0.59 * G + 0.11 * B;
      }
      var er = new Uint8Array(W * H), x, y, dx, dy; // erosão de 2 px: descarta o halo de borda do recorte
      for (y = 2; y < H - 2; y++) for (x = 2; x < W - 2; x++) { var ok = cm[y * W + x] === 1; for (dy = -2; ok && dy <= 2; dy += 2) for (dx = -2; ok && dx <= 2; dx += 2) if (!cm[(y + dy) * W + x + dx]) ok = false; er[y * W + x] = ok ? 1 : 0; }
      var best = labelCorrCore(cl, er, ol, W, H);
      if (best.corr < 0.5) { // 2ª hipótese: o recorte foi reenquadrado (caixa justa) — mapeia a caixa do produto na original (não-branco, sem pele) sobre a caixa do recorte e refaz a busca fina
        var cx0 = W, cy0 = H, cx1 = -1, cy1 = -1, ox0 = W, oy0 = H, ox1 = -1, oy1 = -1;
        for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; if (er[i]) { if (x < cx0) cx0 = x; if (x > cx1) cx1 = x; if (y < cy0) cy0 = y; if (y > cy1) cy1 = y; } var R2 = od[i * 4], G2 = od[i * 4 + 1], B2 = od[i * 4 + 2]; if (!(R2 > 238 && G2 > 238 && B2 > 238) && ol[i] >= 0) { if (x < ox0) ox0 = x; if (x > ox1) ox1 = x; if (y < oy0) oy0 = y; if (y > oy1) oy1 = y; } }
        if (cx1 > cx0 && ox1 > ox0 && oy1 > oy0 && cy1 > cy0) {
          var mp = new Float32Array(W * H).fill(-1), fx = (ox1 - ox0 + 1) / (cx1 - cx0 + 1), fy = (oy1 - oy0 + 1) / (cy1 - cy0 + 1);
          for (y = cy0; y <= cy1; y++) for (x = cx0; x <= cx1; x++) { var qx = Math.round(ox0 + (x - cx0) * fx), qy = Math.round(oy0 + (y - cy0) * fy); if (qx >= 0 && qy >= 0 && qx < W && qy < H) mp[y * W + x] = ol[qy * W + qx]; }
          var alt = labelCorrCore(cl, er, mp, W, H); if (alt.corr > best.corr) { alt.reenquadrado = true; best = alt; }
        }
      }
      return best;
    } catch (e) { return { corr: 0, n: 0, erro: String(e && e.message || e) }; }
  }
  // cut = análise do recorte higienizado; orig = análise do Hero PNG original (pode ter mão). Reprova: recorte vazio/esburacado, rótulo comprometido, mão/dedos/unhas remanescentes.
  function validateCut(cut, orig, aligned) {
    var issues = [], warn = [], handOrig = orig.skinLargest >= 0.03;
    if (!cut.bbox || cut.areaFrac < 0.04) issues.push("recorte vazio ou minúsculo");
    else {
      if (cut.fill < 0.35) issues.push("máscara esburacada (preenchimento " + (cut.fill * 100).toFixed(0) + "%)");
      var ratio = orig.area && orig.areaFrac < 0.9 ? cut.area / orig.area : 1; // v7.3: original com fundo NÃO branco ocupa ~100% do quadro (fundo contado como produto): razão de área inválida, não reprova (rótulo/pele/máscara seguem validados)
      if (ratio < (handOrig ? 0.30 : 0.60)) issues.push("o recorte perdeu " + Math.round((1 - ratio) * 100) + "% da área do produto (rótulo comprometido)");
      if (handOrig ? cut.skinLargest >= Math.max(0.03, orig.skinLargest * 0.5) : (cut.skinLargest >= 0.18 && cut.skinEdge)) issues.push("mão/dedos/unhas ainda presentes no recorte (pele " + (cut.skinLargest * 100).toFixed(1) + "% do produto" + (handOrig ? " vs " + (orig.skinLargest * 100).toFixed(1) + "% na foto original" : "") + ")");
      var legacy = pearson(cut.lum, orig.lum), useAl = aligned && aligned.n >= 300, corr = useAl ? aligned.corr : legacy; // limites 0,2/0,5 INALTERADOS
      if (corr < 0.2) issues.push("rótulo alterado pela limpeza (correlação " + corr.toFixed(2) + (useAl ? " alinhada, " + aligned.n + " px comparados" : "") + ")"); else if (corr < 0.5) warn.push("rótulo com variação moderada (correlação " + corr.toFixed(2) + ")");
    }
    return { ok: issues.length === 0, issues: issues, warn: warn, metrics: { areaFrac: cut.areaFrac, fill: cut.fill, skinCut: cut.skinLargest, skinOrig: orig.skinLargest, handInOriginal: handOrig, labelCorr: aligned && aligned.n >= 300 ? Number(aligned.corr.toFixed(3)) : null, labelCorrLegacy: Number(pearson(cut.lum, orig.lum).toFixed(3)) } };
  }
  // ---------------------------------------------------------------- v10.0: DETECÇÃO DE MÃO/PELE HUMANA em clipes de produto — semântica + temporal + referência do produto + 2ª análise visual
  // A cor sozinha NUNCA reprova: embalagem vermelha/dourada, madeira, luz quente e reflexos têm matiz/saturação/textura de pele em alguns quadros. Critérios combinados:
  // (1) classificador de pele ESTRITO (matiz 0–38°, saturação 0,16–0,62, YCbCr) → exclui vermelho saturado, dourado/amarelo e laranja intenso;
  // (2) exclusão da paleta do PRÓPRIO produto (foto de referência/recorte original); (3) textura: pele é lisa (poucas bordas), madeira/rótulo têm alta densidade de bordas;
  // (4) tempo: mão ENTRA/MOVE (presente em quadros, fração/posição variando); objeto estático nas bordas (reflexo, embalagem) → inconclusivo; (5) inconclusivo/mão ⇒ 2ª análise visual independente (hand_presence_check); falha técnica ⇒ NÃO aprova (sem verificação).
  function skinPx2(r, g, b) {
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 82 || r !== mx || mx === mn) return false;
    var sat = (mx - mn) / mx, hue = 60 * ((g - b) / (mx - mn)); if (hue < 0) hue += 360;
    if (hue > 38 || sat < 0.16 || sat > 0.62) return false;
    return skinPx(r, g, b);
  }
  function palBin(r, g, b) { return ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4); }
  function paletteOf(rgba, w, h) { // paleta do produto (alfa > 128 quando houver): bins 4 bits/canal com ≥ 3 pixels
    var cnt = {}, i, a, k; for (i = 0; i < w * h; i++) { a = rgba[i * 4 + 3]; if (a < 128) continue; k = palBin(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]); cnt[k] = (cnt[k] || 0) + 1; }
    var set = {}; Object.keys(cnt).forEach(function (kk) { if (cnt[kk] >= 3) set[kk] = 1; }); return set;
  }
  function inPalette(set, r, g, b) { if (!set) return false; var k = palBin(r, g, b); if (set[k]) return true; return false; }
  function handFrame(rgba, w, h, pal) { // um quadro: maior blob de pele (fora da paleta do produto) tocando a borda externa; centro do produto ignorado
    var cx0 = Math.round(w * 0.14), cx1 = Math.round(w * 0.86), cy0 = Math.round(h * 0.08), cy1 = Math.round(h * 0.82), m = new Uint8Array(w * h), p, px, py, L = new Float32Array(w * h);
    for (p = 0; p < w * h; p++) L[p] = 0.3 * rgba[p * 4] + 0.59 * rgba[p * 4 + 1] + 0.11 * rgba[p * 4 + 2];
    for (p = 0; p < w * h; p++) { px = p % w; py = (p / w) | 0; if (px >= cx0 && px < cx1 && py >= cy0 && py < cy1) continue; var r = rgba[p * 4], g = rgba[p * 4 + 1], b = rgba[p * 4 + 2]; if (skinPx2(r, g, b) && !inPalette(pal, r, g, b)) m[p] = 1; }
    var seen = new Uint8Array(w * h), best = null, i, st = [];
    for (i = 0; i < w * h; i++) {
      if (!m[i] || seen[i]) continue; var pix = [], edge = false; st.length = 0; st.push(i); seen[i] = 1;
      while (st.length) { p = st.pop(); pix.push(p); var x = p % w, y = (p / w) | 0; if (x <= 1 || x >= w - 2 || y <= 1 || y >= h - 2) edge = true;
        if (x > 0 && m[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; st.push(p - 1); } if (x < w - 1 && m[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; st.push(p + 1); }
        if (y > 0 && m[p - w] && !seen[p - w]) { seen[p - w] = 1; st.push(p - w); } if (y < h - 1 && m[p + w] && !seen[p + w]) { seen[p + w] = 1; st.push(p + w); } }
      if (edge && (!best || pix.length > best.pix.length)) best = { pix: pix };
    }
    if (!best) return { frac: 0, cx: 0, cy: 0, tex: 0 };
    var sx = 0, sy = 0, ed = 0, q; for (q = 0; q < best.pix.length; q++) { p = best.pix[q]; sx += p % w; sy += (p / w) | 0; var gx = (p % w < w - 1) ? Math.abs(L[p + 1] - L[p]) : 0, gy = (p / w | 0) < h - 1 ? Math.abs(L[p + w] - L[p]) : 0; if (gx + gy > 22) ed++; }
    return { frac: best.pix.length / (w * h), cx: sx / best.pix.length / w, cy: sy / best.pix.length / h, tex: ed / best.pix.length };
  }
  // análise temporal PURA (testável): frames = [{ data, w, h }]; ref = paleta { bin: 1 } ou null
  function handAnalyze(frames, pal) {
    var fr = frames.map(function (f) { return handFrame(f.data, f.w, f.h, pal); }), n = fr.length;
    var worst = 0, present = 0, smooth = 0, i; fr.forEach(function (f) { if (f.frac > worst) worst = f.frac; if (f.frac > 0.012) { present++; if (f.tex < 0.22) smooth++; } });
    var cxs = fr.filter(function (f) { return f.frac > 0.012; }).map(function (f) { return f.cx; }), fs = fr.filter(function (f) { return f.frac > 0.012; }).map(function (f) { return f.frac; });
    var spread = cxs.length > 1 ? Math.max.apply(null, cxs) - Math.min.apply(null, cxs) : 0, fspread = fs.length > 1 ? (Math.max.apply(null, fs) - Math.min.apply(null, fs)) / Math.max.apply(null, fs) : 0;
    var isStatic = present >= Math.max(3, n - 1) && spread < 0.03 && fspread < 0.12; /* presente em quase todos os quadros, sem se mover nem mudar de tamanho: reflexo/embalagem/superfície */
    var verdict;
    if (worst < 0.012 || present === 0) verdict = "clean";
    else if (isStatic) verdict = "inconclusive";
    else if (worst >= 0.035 && present >= 2 && smooth >= 2) verdict = "hand";
    else verdict = "inconclusive";
    return { verdict: verdict, worst: worst, present: present, smooth: smooth, spread: Number(spread.toFixed(3)), isStatic: isStatic, frames: fr.length };
  }
  async function grabFrames(blob, n, w, h, keepJpeg) {
    var u = URL.createObjectURL(blob), out = [], jpg = [];
    try {
      var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
      await new Promise(function (ok, ko) { v.onloadedmetadata = ok; v.onerror = ko; setTimeout(ko, 15000); });
      for (var i = 0; i < n; i++) {
        v.currentTime = Math.min(Math.max(0.05, v.duration * (0.06 + 0.88 * i / Math.max(1, n - 1))), Math.max(0.1, v.duration - 0.1));
        await new Promise(function (ok) { v.onseeked = ok; setTimeout(ok, 4000); });
        var c = document.createElement("canvas"); c.width = w; c.height = h; var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(v, 0, 0, w, h);
        out.push({ data: g.getImageData(0, 0, w, h).data, w: w, h: h });
        if (keepJpeg && (i === 1 || i === Math.floor(n / 2) || i === n - 2)) { var c2 = document.createElement("canvas"); c2.width = 360; c2.height = 640; c2.getContext("2d").drawImage(v, 0, 0, 360, 640); jpg.push(c2.toDataURL("image/jpeg", 0.8)); }
      }
    } finally { URL.revokeObjectURL(u); }
    return { frames: out, jpg: jpg };
  }
  async function refPalette(src) { // paleta do produto a partir da foto de referência (recorte/hero)
    try { if (!src) return null; var im = await new Promise(function (ok, ko) { var x = new Image(); x.onload = function () { ok(x); }; x.onerror = ko; x.src = src; }); var s = 96, c = document.createElement("canvas"); c.width = s; c.height = s; var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, s, s); var d = g.getImageData(0, 0, s, s).data, hasA = false, i; for (i = 3; i < d.length; i += 4) if (d[i] < 250) { hasA = true; break; } if (!hasA) for (i = 3; i < d.length; i += 4) d[i] = 255; return paletteOf(d, s, s); } catch (e) { return null; }
  }
  // Decisão final: "clean" | "hand" (confirmada) | "unverified" (inconclusivo e sem 2ª análise — NÃO aprova automaticamente e NÃO regenera/destrói nada)
  async function handVerdict(blob, refSrc, opts) {
    opts = opts || {}; var heur, g;
    try { var pal = opts.pal || await refPalette(refSrc); g = opts.grab || await grabFrames(blob, 8, 90, 160, true); heur = handAnalyze(g.frames, pal); }
    catch (e) { return { ok: false, verdict: "unverified", worst: 0, note: "análise local falhou (" + ((e && e.message) || e) + ")" }; }
    if (heur.verdict === "clean") return { ok: true, verdict: "clean", worst: heur.worst, heur: heur };
    var m = null; try { m = await api({ task: "hand_presence_check", images: g.jpg }, opts.signal); } catch (e) { if (e && (e.code === "V5_USD_BUDGET" || e.code === "ABORTED_RUN")) throw e; }
    if (m && m.hand === false) return { ok: true, verdict: "clean", worst: heur.worst, heur: heur, model: m, note: "2ª análise visual: sem mão humana (embalagem/luz/reflexo)" };
    if (m && m.hand === true && heur.verdict === "hand") return { ok: false, verdict: "hand", worst: heur.worst, heur: heur, model: m, note: "mão humana confirmada por duas análises" };
    if (m && m.hand === true) return { ok: false, verdict: "hand", worst: heur.worst, heur: heur, model: m, note: "mão humana indicada pela análise visual" };
    return { ok: true, unverified: true, verdict: "unverified", worst: heur.worst, heur: heur, model: m, note: heur.verdict === "hand" ? "indício local de mão sem confirmação visual (análise indisponível) — revisão humana" : "inconclusivo (sem 2ª análise) — revisão humana" };
  }
  async function handInVideo(blob, baselineSkin, refSrc, opts) { return handVerdict(blob, refSrc, opts); }
  // movimento de câmera/produto nos clipes de produto (órbita, push-in, macro): deve haver deslocamento global ou zoom mensurável
  async function productMotion(blob) {
    var u = URL.createObjectURL(blob), W8 = 64, H8 = 112, sc = [];
    try {
      var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
      await new Promise(function (ok, ko) { v.onloadedmetadata = ok; v.onerror = ko; setTimeout(ko, 15000); });
      var d = v.duration || 5, seek = async function (t) { v.currentTime = Math.min(Math.max(0.02, t), Math.max(0.05, d - 0.05)); await new Promise(function (ok) { v.onseeked = ok; setTimeout(ok, 4000); }); return grayOf(v, W8, H8); };
      var an = [0.15, 0.4, 0.65], cam = [], res = [];
      for (var i = 0; i < an.length; i++) { var A = await seek(d * an[i]), B = await seek(d * an[i] + 0.25), f = flowPair(A, B, W8, H8); if (f) { sc.push(f.camera + Math.abs(f.zoom) * 40 + f.residual * 0.3); cam.push(f.camera + Math.abs(f.zoom) * 40); res.push(f.residual); } }
    } catch (e) { return { ok: false, inconclusive: true, skipped: true, score: 0, reason: "análise de movimento falhou" }; } /* v8.8: falha de análise nunca aprova */
    finally { URL.revokeObjectURL(u); }
    if (!sc.length) return { ok: false, inconclusive: true, skipped: true, score: 0, reason: "sem amostras de movimento" };
    var avg = sc.reduce(function (s, x) { return s + x; }, 0) / sc.length;
    return { ok: avg >= 0.12, skipped: false, score: avg, camera: cam.reduce(function (a, b) { return a + b; }, 0) / cam.length, independente: res.reduce(function (a, b) { return a + b; }, 0) / res.length };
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
  // compõe o recorte HIGIENIZADO (alfa) sobre a plataforma premium: sombra de contato dupla + reflexo suave na superfície -> JPEG 720x1280 opaco (rótulo = pixels do PNG, sem redesenho)
  // v7.5: ANCORAGEM NA SUPERFÍCIE REAL — nada de altura vertical fixa. A partir do perfil de luminância das linhas (faixa central do fundo gerado)
  // acha as bordas da superfície de apoio (pódio/bancada): 2 bordas = topo do pódio (base a 65% do caminho traseira→frontal); 1 borda = bancada (base logo à frente da borda).
  // Sem evidência segura => estúdio controlado com piso de posição conhecida (STUDIO_BASE). Função pura: testável sem DOM.
  var TARGET_BASE = 0.60, STUDIO_BASE = TARGET_BASE, PROD_H_MAX = 0.40; // base fixa SÓ do estúdio controlado; no fundo gerado o FUNDO é reenquadrado para a superfície detectada cair em TARGET_BASE (deixa 11% de respiro sob o produto p/ legenda)
  function anchorFromRows(rows, Hh) {
    var n = rows.length || Hh, lo = Math.round(n * 0.46), hi = Math.round(n * 0.88), d = [], y, k;
    var avg = function (a, b) { var t = 0, c = 0; for (var q = Math.max(0, a); q < Math.min(n, b); q++) { t += rows[q]; c++; } return c ? t / c : 0; };
    for (y = lo; y < hi; y++) d.push({ y: y, v: avg(y + 1, y + 5) - avg(y - 4, y) });
    var abs = d.map(function (e) { return Math.abs(e.v); }).sort(function (a, b) { return a - b; }), med = abs.length ? abs[Math.floor(abs.length / 2)] : 0;
    var peaks = [], thr = Math.max(9, med * 5), minGap = Math.round(n * 0.03);
    d.slice().sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }).forEach(function (e) { if (Math.abs(e.v) < thr) return; if (peaks.every(function (q) { return Math.abs(q.y - e.y) >= minGap; })) peaks.push(e); });
    peaks = peaks.slice(0, 2).sort(function (a, b) { return a.y - b.y; });
    if (!peaks.length) return { ok: false, mode: "studio", base: STUDIO_BASE, conf: 0, why: "sem borda de superfície confiável" };
    var conf = Math.abs(peaks[0].v) / (med + 2), base, mode;
    if (peaks.length === 2 && peaks[1].y - peaks[0].y >= n * 0.04) { mode = "podium"; base = (peaks[0].y + 0.65 * (peaks[1].y - peaks[0].y)) / n; }
    else { mode = "counter"; base = (peaks[0].y + n * 0.04) / n; }
    if (base < 0.52 || base > 0.86) return { ok: false, mode: "studio", base: STUDIO_BASE, conf: conf, why: "borda fora da faixa plausível (" + base.toFixed(2) + ")" };
    return { ok: true, mode: mode, base: Number(base.toFixed(4)), conf: Number(conf.toFixed(1)), edges: peaks.map(function (e) { return e.y / n; }) };
  }
  function rowsOf(g, w, h) { var x0 = Math.round(w * 0.30), cw = Math.round(w * 0.40), px = g.getImageData(x0, 0, cw, h).data, rows = new Array(h), y, x, t; for (y = 0; y < h; y++) { t = 0; for (x = 0; x < cw; x++) { var i = (y * cw + x) * 4; t += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; } rows[y] = t / cw; } return rows; }
  // piso de estúdio controlado (opaco, 720x1280): parede escura + bancada com borda nítida em STUDIO_BASE-0.04 e gradiente de profundidade
  function studioSurface() {
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d"), top = H * (STUDIO_BASE - 0.07);
    var wl = g.createLinearGradient(0, 0, 0, top); wl.addColorStop(0, "#0c0e13"); wl.addColorStop(1, "#1b1f27"); g.fillStyle = wl; g.fillRect(0, 0, W, top);
    var fl = g.createLinearGradient(0, top, 0, H); fl.addColorStop(0, "#6d737d"); fl.addColorStop(0.35, "#434850"); fl.addColorStop(1, "#16181d"); g.fillStyle = fl; g.fillRect(0, top, W, H - top);
    var rg = g.createRadialGradient(W / 2, top + H * 0.05, 10, W / 2, top + H * 0.05, W * 0.6); rg.addColorStop(0, "rgba(255,255,255,0.22)"); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(0, top, W, H - top);
    return c;
  }
  async function compose(bgBlob, cutDataUrl, heightFrac, baseFrac, side) { var t0 = Date.now(); try { return await composeRaw(bgBlob, cutDataUrl, heightFrac, baseFrac, side); } finally { tmMark("compose", Date.now() - t0); } }
  async function composeRaw(bgBlob, cutDataUrl, heightFrac, baseFrac, side) {
    var bg = await loadBitmap(bgBlob), cutBmp = await loadBitmap(await (await fetch(cutDataUrl)).blob());
    var cut = cropToAlpha(cutBmp, 0.01);
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
    var bc = document.createElement("canvas"); bc.width = W; bc.height = H; var bg2 = bc.getContext("2d"), s = Math.max(W / bg.width, H / bg.height); bg2.drawImage(bg, (W - bg.width * s) / 2, (H - bg.height * s) / 2, bg.width * s, bg.height * s);
    // v7.5: a base do produto vem da SUPERFÍCIE detectada (não de número fixo): o fundo é reenquadrado (escala/translação em torno da borda) p/ o ponto de apoio cair em TARGET_BASE
    var anc = null; try { anc = anchorFromRows(rowsOf(bg2, W, H), H); } catch (ae) { anc = null; }
    var hint = baseFrac;
    if (side) { baseFrac = (anc && anc.ok) ? anc.base : hint; g.drawImage(bc, 0, 0); anc = { ok: !!(anc && anc.ok), mode: anc && anc.ok ? anc.mode : "demo_hint", base: baseFrac, conf: anc ? anc.conf : 0 }; } // demonstração: cena humana intacta, o produto acompanha a bancada
    else {
      var kk = 1, ye = anc && anc.ok ? anc.base * H : 0, yt = TARGET_BASE * H;
      if (anc && anc.ok) kk = Math.max(1, yt / ye, (H - yt) / (H - ye));
      if (!anc || !anc.ok || kk > 1.45) { g.drawImage(studioSurface(), 0, 0); anc = { ok: false, mode: "studio", base: STUDIO_BASE, conf: anc ? anc.conf : 0, why: anc && anc.why || "reenquadramento excessivo" }; }
      else { g.save(); g.translate(W / 2, yt); g.scale(kk, kk); g.translate(-W / 2, -ye); g.drawImage(bc, 0, 0); g.restore(); anc = { ok: true, mode: anc.mode, base: TARGET_BASE, conf: anc.conf, detectada: anc.base, escalaFundo: Number(kk.toFixed(3)) }; }
      baseFrac = TARGET_BASE;
    }
    window.__nxV5Anchors = (window.__nxV5Anchors || []).concat([{ mode: anc.mode, base: anc.base, detectada: anc.detectada, escalaFundo: anc.escalaFundo, conf: anc.conf, hint: hint }]).slice(-12);
    var ch = H * Math.min(heightFrac, side ? heightFrac : PROD_H_MAX), cs = ch / cut.height; var capW = side ? W * (side.maxW || 0.3) : W * 0.7; if (cut.width * cs > capW) cs = capW / cut.width;
    var cw = cut.width * cs; ch = cut.height * cs;
    var x = side ? W * side.cx - cw / 2 : (W - cw) / 2, base = H * baseFrac, y = base - ch, mx = x + cw / 2;
    // reflexo (cópia espelhada com fade) na superfície polida logo abaixo da base
    g.save(); g.beginPath(); g.rect(0, base, W, ch * 0.30); g.clip(); g.globalAlpha = 0.20; g.translate(0, base * 2); g.scale(1, -1); g.drawImage(cut, x, y, cw, ch); g.restore();
    // sombras de contato: larga e suave + curta e densa (produto apoiado, nunca flutuando)
    g.save(); g.filter = "blur(18px)"; g.fillStyle = "rgba(0,0,0,0.42)"; g.beginPath(); g.ellipse(mx, base + 8, cw * 0.55, 22, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.save(); g.filter = "blur(6px)"; g.fillStyle = "rgba(0,0,0,0.70)"; g.beginPath(); g.ellipse(mx, base + 2, cw * 0.44, 8, 0, 0, Math.PI * 2); g.fill(); g.restore();
    if (side) { // V5.6.4: demonstração — produto INTEGRADO à bancada (nunca overlay 2D colado): luz/cor da cena, sombra projetada com perspectiva e oclusão de contato
      var ambient = [128, 128, 128], lum = 0.5;
      try { var sx0 = Math.max(0, Math.round(x - cw * 0.4)), sw0 = Math.min(W - sx0, Math.round(cw * 1.8)), sy0 = Math.max(0, Math.round(base - ch * 0.5)), sh0 = Math.min(H - sy0, Math.round(ch * 0.7)); var px = g.getImageData(sx0, sy0, Math.max(1, sw0), Math.max(1, sh0)).data, n = 0, ar = 0, ag = 0, ab = 0; for (var i = 0; i < px.length; i += 16) { ar += px[i]; ag += px[i + 1]; ab += px[i + 2]; n++; } if (n) { ambient = [ar / n, ag / n, ab / n]; lum = (0.2126 * ambient[0] + 0.7152 * ambient[1] + 0.0722 * ambient[2]) / 255; } } catch (e) {}
      var lit = document.createElement("canvas"); lit.width = Math.max(1, Math.round(cw)); lit.height = Math.max(1, Math.round(ch)); var lg = lit.getContext("2d");
      lg.drawImage(cut, 0, 0, lit.width, lit.height);
      lg.globalCompositeOperation = "source-atop";
      lg.fillStyle = "rgba(" + Math.round(ambient[0]) + "," + Math.round(ambient[1]) + "," + Math.round(ambient[2]) + ",0.10)"; lg.fillRect(0, 0, lit.width, lit.height); // luz ambiente da cena (leve: rótulo/tipografia preservados)
      var rim = lg.createLinearGradient(0, 0, lit.width, 0); rim.addColorStop(0, "rgba(0,0,0,0.14)"); rim.addColorStop(0.55, "rgba(0,0,0,0)"); rim.addColorStop(1, "rgba(255,255,255,0.10)"); lg.fillStyle = rim; lg.fillRect(0, 0, lit.width, lit.height); // sombra lateral + borda de luz
      var floorG = lg.createLinearGradient(0, lit.height * 0.82, 0, lit.height); floorG.addColorStop(0, "rgba(0,0,0,0)"); floorG.addColorStop(1, "rgba(0,0,0," + (0.10 + (1 - lum) * 0.10).toFixed(2) + ")"); lg.fillStyle = floorG; lg.fillRect(0, 0, lit.width, lit.height); // oclusão ambiente junto à base
      // sombra projetada com perspectiva: cópia achatada da silhueta, inclinada para o lado oposto à luz, sobre a bancada
      var sil = document.createElement("canvas"); sil.width = lit.width; sil.height = lit.height; var sg = sil.getContext("2d"); sg.drawImage(cut, 0, 0, sil.width, sil.height); sg.globalCompositeOperation = "source-in"; sg.fillStyle = "#000"; sg.fillRect(0, 0, sil.width, sil.height);
      g.save(); g.filter = "blur(9px)"; g.globalAlpha = 0.30 + (1 - lum) * 0.15; g.translate(x - cw * 0.15, base); g.transform(1, 0, -0.75, 0.22, 0, 0); g.scale(1, -1); g.drawImage(sil, 0, 0); g.restore();
      g.save(); g.filter = "blur(4px)"; g.fillStyle = "rgba(0,0,0,0.55)"; g.beginPath(); g.ellipse(mx, base + 1, cw * 0.46, 6, 0, 0, Math.PI * 2); g.fill(); g.restore(); // oclusão de contato
      g.drawImage(lit, x, y, cw, ch);
      return c.toDataURL("image/jpeg", 0.95);
    }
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
  // V5.10: GUARDA DE DUPLICIDADE — um 2º clique/chamada com o MESMO recorte/duração/tema enquanto a geração roda reaproveita a execução em curso (sem novo débito); recorte diferente é recusado
  function generate(o) {
    var key = (Number(o && o.sec) || 15) + "|" + ((o && o.theme) || theme()) + "|" + heroHash(o && o.hero), cur = window.__nxV5Inflight;
    if (cur) { if (cur.key === key) { console.warn("[V5.10] geração idêntica já em andamento — reaproveitando a execução atual (sem novo custo)"); return cur.p; } return Promise.reject(new Error("Já existe um comercial V5 em geração com outro produto/duração. Aguarde terminar ou cancele antes de iniciar outro (evita cobrança duplicada).")); }
    costReset(); teleReset();
    var p = generateInner(o).then(function (r) { window.__nxV5Inflight = null; snapSave(key, o.hero); lastProdSave(key); /* v8.6: recursos retidos (7 dias) para REEDITAR sem regerar */ return r; }, function (e) { window.__nxV5Inflight = null; snapSave(key, o.hero); throw e; });
    window.__nxV5Inflight = { key: key, p: p }; return p;
  }
  // v9.0.1: FONTE ÚNICA do cache da execução. Retomada explícita com snapshot (mesma produção) ADOTA o cache restaurado (recorte, mockups, quadros) mesmo que a chave difira; antes ele era descartado e o pré-voo exigia mais US$ que o painel (1,74 × 1,40).
  function resumeCache(cacheKey) {
    var c = window.__nxV5Cache, rr = window.__nxV5ResumeRun;
    if (c && c.key === cacheKey) return c;
    if (c && rr && rr.snap && (window.__nxV5PartialGo || window.__nxV5FinalizeGo)) { c.key = cacheKey; return c; }
    return (window.__nxV5Cache = { key: cacheKey });
  }
  // v9.0.1: VERIFICAÇÃO FINANCEIRA GRATUITA da retomada, usada ANTES de qualquer etapa paga (Hero PNG/2º ângulo = créditos, narração, vídeo). Mesmo cálculo do painel (pendingPlan) × saldo real do servidor.
  async function resumePreflight() {
    var rr = window.__nxV5ResumeRun; if (!rr) return { ok: true, skipped: true };
    var pl = pendingPlan(rr); if (!pl.pendentes.length) return { ok: true, pl: pl };
    var b = null; try { b = await api({ task: "v5_budget", token: await v82Token(rr.sec) }); } catch (e) { if (e && e.code === "V5_USD_BUDGET") b = null; else return { ok: true, pl: pl, unknown: true }; }
    if (!b || !b.enabled) return { ok: true, pl: pl, budget: b };
    var short = (b.remainingPool !== null && b.remainingPool !== undefined && b.remainingPool < pl.usd - 1e-9) || (b.remainingRun !== null && b.remainingRun !== undefined && b.remainingRun < pl.usd - 1e-9);
    return { ok: !short, pl: pl, budget: b, message: short ? "Orçamento insuficiente para concluir as etapas pendentes (" + pl.pendentes.join(", ") + "): o orçamento de créditos disponível não cobre o custo previsto. Nada foi gerado nem cobrado (nenhum crédito debitado)." : "" };
  }
  async function generateInner(o) {
    var sec = Number(o.sec) || 15, bl = blocks(sec), signal = o.signal, th = o.theme || theme(), dk = demoKey();
    var isUgc = layoutFor(sec) === 3, hHash = heroHash(o.hero), cacheKey = VERSION + ":" + hHash + ":" + sec + ":" + th + (isUgc ? ":ugc3" : "");
    var cache = resumeCache(cacheKey);
    cache.clipMeta = cache.clipMeta || {}; cache.activities = cache.activities || {}; cache.blocking = []; cache.purged = [];
    window.__nxV5ClipMeta = window.__nxV5ClipMeta || {};
    var isProdKind = function (k) { return k === "b1" || k === "bp" || k === "b3"; };
    // CACHE SELETIVO: clipes de produto sem selo V5.5 "higienizado" (podem ter mão da foto bruta) e clipes de layout antigo são descartados — só eles; os aprovados da V5.5 permanecem
    if (o.readyClipUrls) bl.forEach(function (b, i) {
      var u = o.readyClipUrls[i]; if (!u) return;
      var m = window.__nxV5ClipMeta[u], valid = m && m.v === VERSION && m.kind === b.kind && m.variant === b.variant && (!isProdKind(b.kind) || m.sanitized === true);
      if (!valid) { o.readyClipUrls[i] = null; if (cache.blobs) delete cache.blobs[i]; cache.purged.push(i); if (o.onStatus) o.onStatus(i, "cache limpo: clipe sem selo V5.5 (" + (isProdKind(b.kind) ? "produto sem higienização validada" : "layout/atividade anterior") + ") — será regerado só este"); }
    });
    var missing = bl.map(function (b, i) { return o.readyClipUrls && o.readyClipUrls[i] ? -1 : i; }).filter(function (i) { return i >= 0; });
    if (!missing.length) return;
    var st = function (i, m) { if (o.onStatus) o.onStatus(i, m); };
    var all = function (m) { missing.forEach(function (i) { st(i, m); }); };
    var clip = function (i, url, kf, extraMeta) {
      var b = bl[i], meta = Object.assign({ v: VERSION, kind: b.kind, variant: b.variant, idx: i, at: Date.now() }, extraMeta || {});
      if (isProdKind(b.kind)) { meta.sanitized = Boolean(cache.cutCheck && cache.cutCheck.ok); meta.cutMetrics = cache.cutCheck && cache.cutCheck.metrics; }
      cache.clipMeta[i] = meta; window.__nxV5ClipMeta[url] = meta;
      o.onClip(i, url, kf);
      if (progOn) progJobs.push(progAudit(i));
    };

    var progOn = true, progJobs = [], progAudit = function () { return Promise.resolve(); }, progTries = {};
    var gateR = gatePreGeracao(sec, {}); window.__nxV5Gate = gateR;
    if (!gateR.ok) throw new Error("Plano cinematográfico bloqueado ANTES de gastar créditos: " + gateR.bloqueios.map(function (b) { return b.id + (b.info ? " (" + b.info + ")" : ""); }).join("; "));
    var startSession = async function () { var run = await api({ task: "v5_start", durationSec: sec, plan: blocks(sec).map(function (b) { return b.kind + ":" + b.variant; }) }, signal); cache.token = run.token; window.__nxV5Admin = Boolean(run.admin); cache.tokenAt = Date.now(); cache.regen = {}; };
    if (!cache.token || Date.now() - (cache.tokenAt || 0) > 5 * 3600 * 1000) { all("autorizando créditos V5.5..."); await startSession(); }
    // v8.3.2: VERIFICAÇÃO PRÉVIA do orçamento para CONCLUIR esta produção (só as etapas pendentes + margem de regeneração) — recusa ANTES de qualquer chamada paga
    var preflightBudget = async function () {
      var need = usdMissing(bl, missing, cache); if (!need.total) return;
      var b; try { b = await api({ task: "v5_budget", token: cache.token }, signal); } catch (e) { if (e && e.code === "V5_USD_BUDGET") throw e; return; /* servidor sem controle ativo/indisponível: o controle por passo continua valendo */ }
      window.__nxV83Budget = { need: need, budget: b, at: Date.now() };
      try { window.__nxV84Cost = fullCost(o.sec || 15); } catch (ce) {}
      if (!b || !b.enabled) return;
      var shortPool = b.remainingPool !== null && b.remainingPool < need.total - 1e-9, shortRun = b.remainingRun !== null && b.remainingRun < need.total - 1e-9;
      if (shortPool || shortRun) {
        var er = new Error("Orçamento insuficiente para CONCLUIR esta produção — nada foi gasto. Consulte o administrador ou verifique seus créditos."); er.code = "V5_USD_BUDGET"; er.need = need; er.budget = b; throw er;
      }
    };
    await preflightBudget();
    var step = async function (name, extra) {
      var send = function () { return api(Object.assign({ task: "v5_step", step: name, token: cache.token, theme: th, demoKey: dk, kind: productKind() }, extra || {}), signal); };
      usdGuard(name); // v8.0: recusa o envio se ultrapassaria o teto em US$
      try { var rr0 = await send(); usdAdd(name); if (rr0 && rr0.usd) window.__nxUsdServer = rr0.usd; return rr0; }
      catch (e) {
        // sessão expirada/inválida: renova SEM custo (v5_start não cobra) e repete só este passo; clipes prontos nunca são reenviados
        if (e && e.code === "V5_BAD_TOKEN") { console.warn("[V5] sessão renovada automaticamente para o retry"); var ex = Object.assign({}, extra || {}); delete ex.regenToken; extra = ex; await startSession(); return await send(); }
        throw e;
      }
    };
    // concorrência GLOBAL máxima de 2 jobs no fal.ai (imagem + vídeo): cada job (submit + polling) ocupa 1 vaga
    var gs = window.__nxV5Sem || (window.__nxV5Sem = { active: 0, q: [] });
    if (!gs.limit) gs.limit = 10; /* v8.3: CSV de 12/12 provou 2 ondas (5 + 4 clipes: 02:16:40→02:21:35, depois 02:21:36→02:27:59) por causa do limite 5; com 9 clipes + imagens o limite 10 envia tudo de uma vez; recua em 429 */ /* v8.1: 5 jobs simultâneos (era 3) — com os 9 clipes em ondas de 3 o tempo de parede era o gargalo; recuo para 2 ao detectar 429 mantido */ // V5.7: concorrência adaptativa — começa em 3 jobs simultâneos; recua para 2 (permanente na sessão) ao detectar rate-limit/instabilidade
    var acquire = function () { return new Promise(function (res) { var go = function () { gs.active++; res(); }; if (gs.active < gs.limit) go(); else gs.q.push(go); }); };
    var release = function () { gs.active--; while (gs.q.length && gs.active < gs.limit) { var n = gs.q.shift(); n(); } };
    var noteLimit = function (e) { if (gs.limit > 2 && e && (e.status === 429 || /429|rate.?limit|too many|concurren|exhausted concurrent/i.test(String(e.message || "")))) { gs.limit = Math.max(2, Math.min(5, gs.active - 1)); console.warn("[V8.3] rate-limit detectado — concorrência reduzida para " + gs.limit + " jobs"); } };
    var timed = function (name, fn) { var t0 = Date.now(); return fn().then(function (r) { tmMark(name, Date.now() - t0); return r; }, function (e) { tmMark(name + " (falha)", Date.now() - t0); throw e; }); };
    var errLog = function (name, e) { console.error("[V5] ERRO REAL do passo " + name + ":", (e && e.status ? "HTTP " + e.status + " • " : "") + (e && e.message || e)); };
    var tagErr = function (name, e) { if (e && e.message && e.message.indexOf(name) !== 0 && !e.__tagged) { e.message = name + " → " + e.message; e.__tagged = true; } return e; };
    // passo de imagem (gratuito): fila assíncrona, até N tentativas; metaOut recebe a atividade escolhida pelo servidor
    var imgStep = async function (name, extra, label, idxs, tries, metaOut) {
      var last;
      for (var t = 0; t < (tries || 2); t++) {
        teleTry(name); await acquire();
        try {
          aborted(signal);
          (idxs || missing).forEach(function (i) { st(i, label + (t ? " (nova tentativa " + (t + 1) + ")" : "") + "..."); });
          var tT = Date.now(), r = await step(name, extra); tmMark("api submit " + name, Date.now() - tT);
          if (metaOut) { metaOut.activity = r.activity || metaOut.activity || ""; metaOut.demo = Boolean(r.demo); }
          var tP = Date.now(), out = await poll(r, signal, function (m) { (idxs || missing).forEach(function (i) { st(i, label + ": " + m); }); }, name); tmMark("fila+GPU " + name, Date.now() - tP);
          if (!out || !out.imageUrl) throw new Error("fal.ai concluiu sem devolver imagem");
          return out.imageUrl;
        } catch (e) { last = tagErr(name, e); errLog(name, e); noteLimit(e); teleFail(name); if (fatal(e)) throw e; }
        finally { release(); }
        if (t + 1 < (tries || 2)) await sleep(1500 * (t + 1));
      }
      throw last;
    };
    // vídeo: fila assíncrona; 2 tentativas (a falha na fila estorna os créditos do job; a nova tentativa cobra de novo)
    var runKey = sec + "|" + th + "|" + hHash;
    var syncOnce = function () { // v8.0: UMA promessa compartilhada — chamadas concorrentes esperam as linhas do servidor (antes a 2ª chamada seguia sem esperar e podia reenviar/cobrar de novo um clipe já pronto)
      if (cache.syncedRun === runKey && cache.syncP) return cache.syncP; cache.syncedRun = runKey; return (cache.syncP = syncOnceRun());
    };
    var syncOnceRun = async function () { // v5.10: jobs registrados no servidor (nx_v5_jobs) são trazidos para a fila local — retomada entre dispositivos/recargas; sem tabela/rota o fluxo segue igual
      try { saveManifest(cache.token, runKey, sec, th, hHash); } catch (me) {} try { var sr = await api({ task: "v5_jobs", token: cache.token, clientRun: runKey }, signal); ((sr && sr.jobs) || []).forEach(function (j) { if (j.step !== "manifest" && !jobsGet(runKey, j.step)) jobsPut(runKey, j.step, j.video_url ? { videoUrl: j.video_url } : { statusUrl: j.status_url, responseUrl: j.response_url, charged: j.charged || 0 }); }); } catch (e) { /* servidor antigo ou tabela ausente */ }
    };
    var markServer = function (name, state, url) { try { api({ task: "v5_job_mark", token: cache.token, clientRun: runKey, step: name, state: state, videoUrl: url || "" }, signal).catch(function () {}); } catch (e) {} };
    var vidStep = async function (blockIdx, name, extra, label) {
      var last, noRec = Boolean(extra && extra.salt); // regenerações (salt) nunca reaproveitam job antigo
      if (!noRec) { await syncOnce(); extra = Object.assign({ clientRun: runKey }, extra || {}); } else extra = Object.assign({ clientRun: runKey }, extra || {}); /* v8.2: o servidor grava a regeneração (salt) num livro separado, sem tocar no job original */
      for (var t = 0; t < 2; t++) {
        teleTry(name); await acquire();
        try {
          aborted(signal);
          var rec = noRec ? null : jobsGet(runKey, name);
          if (rec && rec.videoUrl) { window.__nxV5Recovered = (window.__nxV5Recovered || 0) + 1; costReuse(name); st(blockIdx, label + ": clipe já concluído antes — reaproveitado (0 créditos)"); return rec.videoUrl; }
          var r;
          if (rec && rec.statusUrl) { r = rec; window.__nxV5Recovered = (window.__nxV5Recovered || 0) + 1; st(blockIdx, label + ": retomando job ativo na fila (sem novo custo)..."); }
          else {
            st(blockIdx, label + (t ? " (nova tentativa)" : "") + ": enviando...");
            var tT = Date.now(); r = await step(name, extra); tmMark("api submit " + name, Date.now() - tT); costAdd(name, r.charged, { regen: Boolean(extra && extra.regenToken) });
            if (!noRec && r.statusUrl) jobsPut(runKey, name, { statusUrl: r.statusUrl, responseUrl: r.responseUrl, charged: r.charged || 0, regenToken: r.regenToken || "" });
          }
          if (r.regenToken) { cache.regen = cache.regen || {}; cache.regen[name] = r.regenToken; }
          var tP = Date.now(), out;
          try { out = await poll(r, signal, function (m) { st(blockIdx, label + ": " + m); }, name); }
          catch (pe) { if (!fatal(pe) && rec) jobsPut(runKey, name, null); throw pe; }
          tmMark("fila+GPU " + name, Date.now() - tP);
          if (!out || !out.videoUrl) throw new Error("fal.ai concluiu sem devolver vídeo");
          if (!noRec) { jobsPut(runKey, name, { videoUrl: out.videoUrl }); markServer(name, "done", out.videoUrl); }
          return out.videoUrl;
        } catch (e) { last = tagErr(name, e); errLog(name, e); noteLimit(e); teleFail(name); if (!fatal(e) && !noRec) { jobsPut(runKey, name, null); markServer(name, "failed"); } if (fatal(e)) throw e; }
        finally { release(); }
      }
      throw last;
    };
    var fail = function (i, e) { if (fatal(e)) throw e; st(i, "❌ " + String(e && e.message || e).slice(0, 320)); };

    var b1i = 0, b3i = bl.length - 1;
    var prodIdxs = []; bl.forEach(function (b, i) { if (isProdKind(b.kind) && missing.indexOf(i) >= 0) prodIdxs.push(i); });

    // ---- HIGIENIZAÇÃO OBRIGATÓRIA (uma única vez, compartilhada por Bloco 1, Produto e Hero): FLUX.2 Edit -> birefnet -> VALIDAÇÃO da máscara.
    // A foto original (com mão/fundo) NUNCA é usada como fallback: se não passar, os blocos de produto não são gerados e o render fica bloqueado.
    var cutP = null;
    var sanitize = async function () {
      aborted(signal);
      var heroBmp = await loadBitmap(await (await fetch(o.hero)).blob());
      var origAn = analyzeProduct(heroBmp, "alpha"); if (origAn.areaFrac > 0.97) origAn = analyzeProduct(heroBmp, "white");
      // V5.5.1: o Hero PNG já foi higienizado e aprovado no upload/importação (autoClean) — reaproveita sem repetir FLUX.2 Edit
      if (window.__nxHeroCleanOk === true && o.hero && o.hero === window.__nxHeroPngDataUrl && !(origAn.skinLargest >= 0.12)) {
        var chk0 = { ok: true, issues: [], warn: [], attempt: 0, precleaned: true, metrics: { areaFrac: origAn.areaFrac, fill: origAn.fill, skinCut: origAn.skinLargest, skinOrig: 0, handInOriginal: false } };
        cache.cutData = o.hero; cache.cutCheck = chk0; window.__nxV5CutoutCheck = chk0; return o.hero;
      }
      var flat = await flattenHero(o.hero), lastChk = null;
      for (var t = 0; t < 2; t++) {
        var cleaned = await imgStep("hand", { imageUrl: flat, salt: t, strict: t > 0 }, t ? "limpeza ESTRITA de mãos/dedos (FLUX.2 Edit)" : "limpando mãos/dedos (FLUX.2 Edit)", prodIdxs, 2);
        var cutUrl = await imgStep("cutout", { imageUrl: cleaned }, "recorte alfa (birefnet)", prodIdxs, 2);
        var cutData = await blobToDataUrl(await urlToBlob(cutUrl));
        var cutBmp = await loadBitmap(await (await fetch(cutData)).blob()), an = analyzeProduct(cutBmp, "alpha"), flatBmp = await loadBitmap(await (await fetch(flat)).blob()), chk = validateCut(an, origAn, labelAlign(flatBmp, cutBmp)); chk.attempt = t + 1;
        lastChk = chk; cache.cutCheck = chk; window.__nxV5CutoutCheck = chk;
        if (chk.ok) { cache.cutData = cutData; cache.cutCheck = chk; cache.mockSrc = cleaned; return cutData; } // v8.0: foto original higienizada (pixels reais) = entrada do mockup premium
        prodIdxs.forEach(function (i) { st(i, "máscara reprovada (" + chk.issues.join("; ").slice(0, 160) + ")" + (t ? "" : " — nova limpeza estrita") + "..."); });
      }
      cache.cutData = null;
      throw new Error("Imagem higienizada reprovada — " + lastChk.issues.join("; ") + ". O render foi bloqueado para não usar foto bruta; troque a foto frontal por uma sem mão/dedos.");
    };
    var getCut = function () {
      if (cache.cutData && cache.cutCheck && cache.cutCheck.ok) return Promise.resolve(cache.cutData);
      if (!cutP) { var endH = window.NX_STAGE ? window.NX_STAGE("Higienização") : function () {}; cutP = sanitize().then(function (v) { endH(); return v; }, function (e) { endH(); cutP = null; throw e; }); } return cutP;
    };

    // ---- v8.0 MOCKUP PREMIUM (Nano Banana Pro Edit, padrão aprovado 9,2/10): a foto ORIGINAL higienizada vira uma fotografia de campanha (luz, sombra de contato, reflexos), NUNCA um recorte colado.
    // 4 direções complementares (0 supergancho • 1 lateral • 2 detalhe • 3 hero final). Fidelidade auditada por visão (original × gerado); reprovou 2x ⇒ volta ao quadro composto protegido. Desligável: localStorage nxPremiumMockup = "0".
    var lazyP = function (fn) { var p = null; return function () { return p || (p = fn()); }; }; // v8.1: execução preguiçosa (só gasta se for realmente necessária)
    var premiumOn = function () { try { return window.__nxPremiumMockup !== false && localStorage.getItem("nxPremiumMockup") !== "0"; } catch (e) { return true; } };
    // Smart Cache: somente mockups com fidelidade explicitamente aprovada, fonte EXATA, conta e contexto.
    // Não importa nxMockCache legado: a chave antiga não tinha conta/contexto/digest completo.
    var mockOwner = function () { try { return (window.NX_ML_CONTEXT && window.NX_ML_CONTEXT() || {}).owner || ""; } catch (e) { return ""; } };
    var mockOwnerAtStart = mockOwner(), smartMock = null;
    try { if (window.NX_SMART_CACHE) smartMock = window.NX_SMART_CACHE.create(localStorage, mockOwner, window.crypto && window.crypto.subtle); } catch (e) {}
    var mockCachePut = async function (ctx, src, frame, final, evidence) { if (final !== "mockup_premium") return; if (smartMock) await smartMock.put(ctx, src, frame, evidence); };
    var MOCK_NAMES = ["supergancho luxuoso", "luz lateral", "detalhe", "hero final"];
    var getMockSrc = async function () { await getCut(); return cache.mockSrc || (cache.mockSrc = await flattenHero(cache.cutData)); };
    var toFrame = async function (url) { // cover 720x1280 opaco (RGB), como os demais quadros do motor
      var bmp = await loadBitmap(await urlToBlob(url)), c = document.createElement("canvas"); c.width = 720; c.height = 1280;
      var g = c.getContext("2d"), sc = Math.max(720 / bmp.width, 1280 / bmp.height), w = bmp.width * sc, h = bmp.height * sc;
      g.fillStyle = "#101010"; g.fillRect(0, 0, 720, 1280); g.drawImage(bmp, (720 - w) / 2, (1280 - h) / 2, w, h); return c.toDataURL("image/jpeg", 0.93);
    };
    var premiumFrame = async function (dir, idxs, salt) {
      if (!premiumOn()) return null;
      var ck = "mock" + dir + "s" + (salt || 0); if (cache[ck] !== undefined) return cache[ck];
      var rec = { dir: dir, nome: MOCK_NAMES[dir], tentativas: [], final: "composto_protegido" };
      window.__nxV5Mockups = (window.__nxV5Mockups || []).concat([rec]);
      try {
        var src = await getMockSrc(), res = null;
        var mcCtx = { owner: mockOwnerAtStart, theme: th, kind: productKind(), demo: dk, dir: dir, salt: salt || 0 };
        var pc = smartMock && await smartMock.get(mcCtx, src);
        if (pc) { cache[ck] = pc; rec.final = "reaproveitado_do_cache_aprovado"; costReuse("mockup"); return pc; }
        var evidence = null;
        for (var t = 0; t < 2 && !res; t++) {
          var u = await imgStep("mockup:" + dir, { imageUrl: src, salt: (salt || 0) + t * 3, strict: t > 0 }, "mockup premium " + MOCK_NAMES[dir] + " (Nano Banana Pro)" + (t ? " — identidade estrita" : ""), idxs, 2);
          var chk = null; gs.aux = (gs.aux || 0) + 1; /* v8.2: auditoria de fidelidade conta como trabalho ativo (o teto global não dispara no intervalo entre jobs) */ try { chk = await api({ task: "mockup_fidelity_check", original: src, result: u }, signal); } catch (ce) { if (fatal(ce)) throw ce; } finally { gs.aux--; }
          rec.tentativas.push({ ok: !chk || chk.ok !== false, inconclusivo: !chk || chk.ok !== true || chk.inconclusive !== false, problemas: chk && chk.issues || [], textoOriginal: chk && chk.originalText || "", textoGerado: chk && chk.resultText || "" });
          if (!chk || chk.ok !== false) { res = u; evidence = chk; } else idxs.forEach(function (i) { st(i, "mockup reprovado na fidelidade (" + (chk.issues || []).join("; ").slice(0, 140) + ")" + (t ? "" : " — nova tentativa estrita")); });
        }
        if (res) { rec.final = rec.tentativas[rec.tentativas.length - 1].inconclusivo ? "mockup_premium_inconclusivo_revisar" : "mockup_premium"; var fr = await toFrame(res); await mockCachePut(mcCtx, src, fr, rec.final, evidence); return (cache[ck] = fr); }
      } catch (e) { if (fatal(e)) throw e; console.warn("[v8.0] mockup premium indisponível — usando quadro composto protegido:", e && e.message); }
      return (cache[ck] = null);
    };

    // ---- Bloco 1 (impacto -> palco com o produto higienizado) e Hero (plataforma premium)
    var heroChain = async function () {
      var wantB1 = missing.indexOf(b1i) >= 0, wantB3 = missing.indexOf(b3i) >= 0;
      if (!wantB1 && !wantB3) return;
      var idxs = [b1i, b3i].filter(function (i) { return missing.indexOf(i) >= 0; });
      try {
        await getCut();
        // Bloco 1 resiliente: 4 tentativas por imagem; se o quadro de impacto/palco falhar, usa fallback HD seguro (nunca bloqueia a montagem)
        var hookP = wantB1 ? (cache.hook ? Promise.resolve(cache.hook) : imgStep("still_hook", {}, "quadro de impacto do nicho", [b1i], 4).then(function (u) { return (cache.hook = u); }, function (e) {
          if (fatal(e)) throw e;
          console.warn("[V5] quadro de impacto 4K falhou — fallback HD:", e && e.message);
          st(b1i, "quadro 4K indisponível — usando quadro HD de impacto (fallback)...");
          var alt = cache.act0s0 || cache.act1s0;
          cache.hookFallback = true;
          return (cache.hook = alt || backdrop("hook"));
        })) : null;
        var stageP = wantB1 ? (cache.stage ? function () { return Promise.resolve(cache.stage); } : lazyP(function () { return imgStep("still_stage", {}, "palco do produto", [b1i], 4).then(function (u) { return (cache.stage = u); }, function (e) {
          if (fatal(e)) throw e;
          console.warn("[V5] palco 4K falhou — fallback HD:", e && e.message);
          st(b1i, "palco 4K indisponível — usando palco HD de estúdio (fallback)...");
          cache.stageFallback = true;
          return (cache.stage = backdrop("stage"));
        }); })) : null;
        var studioP = wantB3 ? (cache.studio ? function () { return Promise.resolve(cache.studio); } : lazyP(function () { return imgStep("still_studio", {}, "plataforma premium do hero", [b3i]).then(function (u) { return (cache.studio = u); }); })) : null;
        var tasks = [];
        if (wantB1) tasks.push((async function () {
          try {
            var hook = await hookP;
            if (!cache.endFrame) cache.endFrame = (await premiumFrame(0, [b1i], 0)) || await compose(await dataOrUrlToBlob(await stageP()), cache.cutData, 0.40, 0.72); // v8.1: palco T2I só se o mockup premium falhar
            var u = await vidStep(b1i, "video_b1", { firstFrameUrl: hook, lastFrameUrl: cache.endFrame }, "Bloco 1 (Kling 3.0 FLF)");
            clip(b1i, u, hook);
          } catch (e) { fail(b1i, e); }
        })());
        if (wantB3) tasks.push((async function () {
          try {
            if (!cache.heroFrame) cache.heroFrame = (await premiumFrame(3, [b3i], 0)) || await compose(await urlToBlob(await studioP()), cache.cutData, 0.46, 0.66); // v8.1: estúdio T2I só se o mockup premium falhar
            var u = await vidStep(b3i, "video_b3", { imageUrl: cache.heroFrame }, "Bloco 3 (Kling 2.6 Hero)");
            clip(b3i, u, cache.heroFrame);
          } catch (e) { fail(b3i, e); }
        })());
        await Promise.all(tasks);
      } catch (e) { if (fatal(e)) throw e; idxs.forEach(function (i) { st(i, "❌ " + String(e && e.message || e).slice(0, 320)); }); }
    };

    // ---- cadeias de PRODUTO (clipes de plataforma premium): recorte higienizado aprovado -> plataforma T2I sem produto -> composição com sombra/reflexo -> Kling 2.6 (órbita ou macro do rótulo)
    var productChain = function (i, salt, regenToken) {
      var b = bl[i];
      return (async function () {
        try {
          salt = salt || 0;
          await getCut();
          var pk = "plat" + b.variant + "s" + salt;
          var fk = "bpFrame" + b.variant + "s" + salt;
          if (!cache[fk] && salt && cache["bpFrame" + b.variant + "s0"]) cache[fk] = cache["bpFrame" + b.variant + "s0"]; /* v8.3: regeneração reaproveita o mockup JÁ APROVADO (fidelidade ok) e só muda a semente do vídeo — economiza 1 mockup () + auditoria + ~1 min por regeneração (CSV: 2 mockups às 02:27 antes dos 2 bp extras) */
          if (!cache[fk]) cache[fk] = await premiumFrame(1 + (b.variant % 2), [i], salt + 2 * Math.floor(b.variant / 2)); // v8.0: direção 2 (lateral) / 3 (detalhe) alternadas
          if (!cache[fk]) { var plat = cache[pk] || (cache[pk] = await imgStep("still_platform:" + b.variant, salt ? { salt: salt } : {}, "plataforma premium " + (b.variant + 1), [i])); cache[fk] = await compose(await urlToBlob(plat), cache.cutData, 0.44, 0.67); }
          var extra = { imageUrl: cache[fk], salt: salt }; if (regenToken) extra.regenToken = regenToken;
          var u = await vidStep(i, "video_bp:" + b.variant, extra, "Produto premium (Kling 2.6 " + (b.variant % 2 ? "macro do rótulo" : "órbita") + ")");
          clip(i, u, cache[fk]);
        } catch (e) { fail(i, e); }
      })();
    };

    // ---- cadeias de ação (Bloco 2): T2I puro sem produto -> Kling 2.6 Pro; atividade distinta por cena; 1 cena de demonstração real
    var actionChain = function (i, salt, regenToken) {
      var b = bl[i];
      return (async function () {
        try {
          salt = salt || 0;
          var key = "act" + b.variant + "s" + salt, meta = {}, avoid = [];
          Object.keys(cache.activities).forEach(function (k) { if (Number(k) !== i && cache.activities[k]) avoid.push(cache.activities[k]); });
          var still = cache[key];
          if (!still) { still = cache[key] = await imgStep("still_action:" + b.variant, { salt: salt, avoid: avoid }, b.demo ? "demonstração real de uso" : (salt ? "nova cena independente (regeneração seletiva)" : "cena humana sem produto"), [i], 2, meta); if (meta.activity) cache["actId" + key] = meta.activity; }
          // V5.6: na DEMONSTRAÇÃO a embalagem original (recorte higienizado, rótulo intacto) entra no quadro, apoiada na bancada, ao lado da ação
          if (b.demo) {
            var dkey = key + "_pack";
            if (!cache[dkey]) {
              try { var cutD = await getCut(); cache[dkey] = await compose(await dataOrUrlToBlob(still), cutD, 0.30, 0.80, { cx: 0.78, maxW: 0.30 }); }
              catch (ce) { if (fatal(ce)) throw ce; console.warn("[V5] demo sem embalagem integrada:", ce && ce.message); cache[dkey] = still; }
            }
            still = cache[dkey];
          }
          // v7.8: AUDITORIA VISUAL do still (a imagem, não o prompt): luvas/boxe fora do combate ou anatomia deformada ⇒ 1 nova geração do still (centavos; 0 créditos NEXORA) antes de gastar o vídeo
          if (!b.demo && !cache[key + "_chk"]) {
            cache[key + "_chk"] = 1;
            try {
              var ck = await api({ task: "scene_activity_check", image: still, activityId: cache["actId" + key] || "" }, signal);
              window.__nxV5StillChecks = (window.__nxV5StillChecks || []).concat([{ bloco: i, ok: !ck || ck.ok !== false, issues: ck && ck.issues || [], activity: ck && ck.activity || "" }]);
              if (ck && ck.ok === false) {
                var meta2 = {}, avoid2 = avoid.concat([cache["actId" + key] || ""]).filter(Boolean);
                st(i, "auditoria visual reprovou o still (" + (ck.issues || []).join("; ") + ") — gerando outra cena");
                var still2 = await imgStep("still_action:" + b.variant, { salt: (salt || 0) + 11, avoid: avoid2 }, "nova cena (reprovada na auditoria visual)", [i], 2, meta2);
                if (still2) { still = cache[key] = still2; if (meta2.activity) cache["actId" + key] = meta2.activity; }
              }
            } catch (ce) { if (fatal(ce)) throw ce; console.warn("[v7.8] auditoria visual do still indisponível:", ce && ce.message); }
          }
          var actId = cache["actId" + key] || "";
          if (actId) cache.activities[i] = actId;
          var extra = { imageUrl: still, salt: salt, activity: actId, avoid: avoid };
          if (regenToken) extra.regenToken = regenToken; // regeração do bloco reprovado: sem cobrança duplicada
          var u = await vidStep(i, "video_b2:" + b.variant, extra, b.demo ? "Demonstração (Kling 2.6)" : "Bloco 2 (Kling 2.6 ação)");
          clip(i, u, still, { activity: actId, demo: Boolean(b.demo) });
        } catch (e) { fail(i, e); }
      })();
    };
    // ---- v9.2 LAYOUT 3: cadeia de UM clipe UGC independente: mockup premium (Nano Banana Pro, foto original higienizada; fidelidade auditada) → video_ugc:i (Kling 2.6 Pro, 5 s; a montagem usa a janela de 1,5–2,5 s)
    var UGC_DIR = [0, 1, 2, 1, 3, 3], UGC_SALT = [0, 0, 0, 2, 0, 1];
    var ugcChain = function (i, salt, regenToken) {
      var b = bl[i];
      return (async function () {
        try {
          salt = salt || 0;
          await getCut();
          var fk = "ugcFrame" + b.variant + "s" + salt;
          if (!cache[fk] && salt && cache["ugcFrame" + b.variant + "s0"]) cache[fk] = cache["ugcFrame" + b.variant + "s0"]; /* regeneração reaproveita o mockup JÁ APROVADO e muda só a semente do vídeo */
          if (!cache[fk]) cache[fk] = await premiumFrame(UGC_DIR[b.variant % 6], [i], UGC_SALT[b.variant % 6]);
          if (!cache[fk]) cache[fk] = await compose(await dataOrUrlToBlob(backdrop("stage")), cache.cutData, 0.42, 0.70); /* opaco RGB; nunca recorte transparente/fundo preto */
          var extra = { imageUrl: cache[fk], salt: salt }; if (regenToken) extra.regenToken = regenToken;
          var u = await vidStep(i, "video_ugc:" + b.variant, extra, "Cena " + (b.variant + 1) + " UGC (" + b.role + ")");
          clip(i, u, cache[fk]);
        } catch (e) { fail(i, e); }
      })();
    };
    var regenOne = function (i, salt) {
      if (o.noRegen) { st(i, "auditoria apontou problema — regeneração BLOQUEADA no modo retomada (sem novos gastos); clipe já pago mantido"); (cache.noRegenSkipped = cache.noRegenSkipped || []).push(i); return Promise.resolve(); } /* v8.3.2 */
      var b = bl[i], name = b.kind === "ugc" ? "video_ugc:" + b.variant : b.kind === "bp" ? "video_bp:" + b.variant : "video_b2:" + b.variant;
      return (b.kind === "ugc" ? ugcChain : b.kind === "bp" ? productChain : actionChain)(i, salt, cache.regen && cache.regen[name]);
    };

    // V5.7.1: AUDITORIA PROGRESSIVA — cada clipe é baixado e auditado assim que conclui (enquanto os demais ainda estão na fila); reprovado => regenera SÓ ele (até 2x)
    window.__nxV5ProgAudit = window.__nxV5ProgAudit || { ok: 0, bad: 0, regen: 0 };
    progAudit = function (i) {
      var b = bl[i];
      return (async function () {
        try {
          var url = o.readyClipUrls && o.readyClipUrls[i]; if (!url) return;
          cache.blobs = cache.blobs || {}; cache.progAudit = cache.progAudit || {};
          var blob = cache.blobs[i] || (cache.blobs[i] = await urlToBlob(url)), t0 = Date.now(), r = await auditClip(blob, isProdKind(b.kind));
          if (r.ok && isProdKind(b.kind) && cache.mockSrc) { // v8.4: IDENTIDADE TEMPORAL — rastreia o produto nos quadros (cor/proporção/continuidade) e mede a caixa real para as legendas
            try { var tf = await auditIntegrationClip(blob, cache.mockSrc, { amostras: 10 }); cache.integ = cache.integ || {}; cache.integ[i] = tf; cache.measuredZone = cache.measuredZone || {}; if (tf && tf.caixa && tf.presenca >= 0.5) cache.measuredZone[i] = tf.caixa;
              if (tf && tf.status === "reprovada" && !(progTries[i] >= 1)) r = { ok: false, issues: ["identidade do produto: " + tf.motivo], info: r.info }; } catch (te) { console.warn("[V8.4] identidade temporal indisponível:", te && te.message); }
          }
          if (r.ok && b.kind === "b2" && b.demo && dk === "powder") { try { var dm = await sampleClipFrames(blob, 8); var dp = demoPlausibility(dm, dk); cache.demoAudit = cache.demoAudit || {}; cache.demoAudit[i] = dp; if (dp.status === "reprovada" && !(progTries[i] >= 1)) r = { ok: false, issues: ["demonstração de pó: " + dp.motivo], info: r.info }; } catch (de) { console.warn("[v8.5.1] plausibilidade da demonstração indisponível:", de && de.message); } }
          tmMark("auditoria clipe " + (i + 1), Date.now() - t0); cache.progAudit[i] = r;
          if (r.ok && typeof window.NX_PREP_CLIP === "function") { try { var pp = window.NX_PREP_CLIP(blob); if (pp) pp.catch(function () {}); } catch (pe) {} } /* v8.4.2: preparo progressivo (decodifica+enquadra) assim que o clipe passa na auditoria */
          if (r.ok) { window.__nxV5ProgAudit.ok++; st(i, "3D PRONTO ✓ • auditado (" + r.info + ")"); return; }
          window.__nxV5ProgAudit.bad++;
          progTries[i] = (progTries[i] || 0) + 1;
          if (progTries[i] > 2 || (b.kind !== "b2" && b.kind !== "bp" && b.kind !== "ugc")) { st(i, "auditoria: " + r.issues.join("; ") + " — mantido (limite de tentativas ou bloco tratado pela auditoria final)"); return; }
          st(i, "auditoria reprovou (" + r.issues.join("; ") + ") — regenerando só este clipe (tentativa " + progTries[i] + "/2)...");
          var old = { url: o.readyClipUrls[i], blob: cache.blobs[i], meta: cache.clipMeta[i] };
          o.readyClipUrls[i] = null; delete cache.blobs[i]; window.__nxV5ProgAudit.regen++;
          try { await regenOne(i, progTries[i]); } catch (re) { if (!o.readyClipUrls[i] && old.url) { o.readyClipUrls[i] = old.url; if (old.blob) cache.blobs[i] = old.blob; if (old.meta) { cache.clipMeta[i] = old.meta; window.__nxV5ClipMeta[old.url] = old.meta; } if (o.onClip) o.onClip(i, old.url, ""); } throw re; } /* v8.3.2: falha FATAL (ex.: 402 de orçamento) durante a regeneração restaura o clipe já pago — antes ele ficava nulo e a interface mostrava 7/9 "salvos" com 9/9 concluídos no banco */
          if (!o.readyClipUrls[i]) { o.readyClipUrls[i] = old.url; if (old.blob) cache.blobs[i] = old.blob; if (old.meta) { cache.clipMeta[i] = old.meta; window.__nxV5ClipMeta[old.url] = old.meta; } if (o.onClip) o.onClip(i, old.url, ""); }
        } catch (e) { if (fatal(e)) throw e; console.warn("[V5.7.1] auditoria progressiva do clipe " + (i + 1) + " indisponível:", e && e.message); }
      })();
    };
    var jobs = isUgc ? [] : [heroChain()];
    bl.forEach(function (b, i) {
      if (missing.indexOf(i) < 0) return;
      if (b.kind === "ugc") jobs.push(ugcChain(i));
      else if (b.kind === "b2") jobs.push(actionChain(i));
      else if (b.kind === "bp") jobs.push(productChain(i));
    });
    var endPar = window.NX_STAGE ? window.NX_STAGE("Geração paralela") : function () {};
    try { await Promise.all(jobs); while (progJobs.length) { await Promise.all(progJobs.splice(0)); } } finally { endPar(); progOn = false; }

    // ---- download único dos clipes (reaproveitado pela montagem)
    cache.blobs = cache.blobs || {};
    var loadBlobs = async function () {
      for (var i = 0; i < bl.length; i++) {
        var u = o.readyClipUrls && o.readyClipUrls[i];
        if (u && !cache.blobs[i]) { try { cache.blobs[i] = await urlToBlob(u); } catch (e) { console.warn("[V5] download do bloco", i + 1, e && e.message); } }
      }
    };
    await loadBlobs();
    // tenta nova geração de UM clipe; se falhar mantém o aprovado anterior (cache seletivo)
    var regenKeep = async function (i, salt, why) {
      var oldUrl = o.readyClipUrls[i], oldBlob = cache.blobs[i], oldMeta = cache.clipMeta[i];
      st(i, "auditoria: " + why + " — regenerando só este clipe...");
      o.readyClipUrls[i] = null; delete cache.blobs[i];
      try { await regenOne(i, salt); } catch (re) { if (!o.readyClipUrls[i] && oldUrl) { o.readyClipUrls[i] = oldUrl; if (oldBlob) cache.blobs[i] = oldBlob; if (oldMeta) { cache.clipMeta[i] = oldMeta; window.__nxV5ClipMeta[oldUrl] = oldMeta; } if (o.onClip) o.onClip(i, oldUrl, ""); } throw re; }
      if (!o.readyClipUrls[i]) { o.readyClipUrls[i] = oldUrl; if (oldBlob) cache.blobs[i] = oldBlob; if (oldMeta) { cache.clipMeta[i] = oldMeta; if (oldUrl) window.__nxV5ClipMeta[oldUrl] = oldMeta; } if (o.onClip) o.onClip(i, oldUrl, ""); return false; }
      await loadBlobs(); return true;
    };
    // V5.6.1: nova tentativa de Bloco 1 / Hero (mesmo quadro validado; sem cobrança duplicada via regenToken)
    var regenHero = async function (pi, why) {
      var oldUrl = o.readyClipUrls[pi], oldBlob = cache.blobs[pi], oldMeta = cache.clipMeta[pi], b = bl[pi];
      st(pi, "auditoria: " + why + " — nova tentativa só neste clipe...");
      o.readyClipUrls[pi] = null; delete cache.blobs[pi];
      try {
        if (b.kind === "b3" && cache.heroFrame) { var u3 = await vidStep(pi, "video_b3", { imageUrl: cache.heroFrame, salt: 2, regenToken: cache.regen && cache.regen.video_b3 }, "Bloco 3 (Kling 2.6 Hero) — nova tentativa"); clip(pi, u3, cache.heroFrame); }
        else if (b.kind === "b1" && cache.hook && cache.endFrame) { var u1 = await vidStep(pi, "video_b1", { firstFrameUrl: cache.hook, lastFrameUrl: cache.endFrame, salt: 2, regenToken: cache.regen && cache.regen.video_b1 }, "Bloco 1 (Kling 3.0 FLF) — nova tentativa"); clip(pi, u1, cache.hook); }
      } catch (e) { if (fatal(e)) throw e; }
      if (!o.readyClipUrls[pi]) { o.readyClipUrls[pi] = oldUrl; if (oldBlob) cache.blobs[pi] = oldBlob; if (oldMeta) { cache.clipMeta[pi] = oldMeta; if (oldUrl) window.__nxV5ClipMeta[oldUrl] = oldMeta; } if (o.onClip) o.onClip(pi, oldUrl, ""); return false; }
      await loadBlobs(); return true;
    };
    cache.regened = cache.regened || {}; cache.audit = { activityDup: [], hands: {}, productMotion: {}, notes: [] };
    var actionAuditStage = window.NX_ACTION_AUDIT_STAGING === true; cache.actionQuality = null;

    // ---- AUDITORIA 1: ATIVIDADE REPETIDA (mesma atividade em cenas diferentes) -> regenera só a cena repetida com atividade nova
    try {
      var seenAct = {}, dups = [];
      for (var ai = 0; ai < bl.length; ai++) {
        if (bl[ai].kind !== "b2" || !o.readyClipUrls[ai]) continue;
        var aid = (cache.clipMeta[ai] && cache.clipMeta[ai].activity) || cache.activities[ai] || "";
        if (!aid || /^demo_/.test(aid)) continue;
        if (seenAct[aid] !== undefined) dups.push(ai); else seenAct[aid] = ai;
      }
      cache.audit.activityDup = dups.slice();
      for (var di = 0; !actionAuditStage && di < dups.length; di++) {
        var bi0 = dups[di]; if (cache.regened["a" + bi0]) continue; cache.regened["a" + bi0] = true;
        delete cache.activities[bi0];
        await regenKeep(bi0, 3, "atividade repetida (" + ((cache.clipMeta[bi0] && cache.clipMeta[bi0].activity) || "?") + ")");
      }
    } catch (e) { if (fatal(e)) throw e; console.warn("[V5] auditoria de atividades indisponível:", e && e.message); }

    // ---- AUDITORIA 2: quadros repetidos entre cenas de ação (aHash) -> regenera só a cena parecida
    cache.regened = cache.regened || {};
    if (!actionAuditStage) try {
      var aud = await auditFrames(cache.blobs, sec);
      for (var q = 0; q < aud.similar.length; q++) {
        var bi = aud.similar[q];
        if (cache.regened[bi] || !bl[bi]) continue; // no máximo 1 regeneração por cena
        cache.regened[bi] = true;
        await regenKeep(bi, 1, "cena parecida com outra");
      }
      await loadBlobs();
      cache.frameAudit = await auditFrames(cache.blobs, sec);
    } catch (e) { if (fatal(e)) throw e; console.warn("[V5] auditoria de quadros indisponível:", e && e.message); }

    // ---- AUDITORIA 3: MÃO INDEVIDA / MOVIMENTO nos clipes de PRODUTO (b1/bp/b3): regenera só o clipe com pele entrando no quadro ou sem movimento de câmera; reprovado de novo => render bloqueado
    cache.motion = cache.motion || {}; cache.motionRegen = cache.motionRegen || {};
    try {
      var base = cache.cutCheck && cache.cutCheck.metrics ? cache.cutCheck.metrics.skinCut * (cache.cutCheck.metrics.areaFrac || 0.25) : 0, pis = [], pq, refSrc = cache.cutData || cache.mockSrc || window.__nxHeroPngDataUrl || null, refPal = await refPalette(refSrc);
      cache.quarantine = cache.quarantine || {};
      for (pq = 0; pq < bl.length; pq++) if (isProdKind(bl[pq].kind) && cache.blobs[pq]) pis.push(pq);
      // v8.8: análises locais dos clipes de produto em PARALELO (antes: um clipe por vez, com seek sequencial); movimento ausente/inconclusivo nunca aprova
      var pmOf = async function (i) { if (bl[i].kind === "b1") return { ok: true, skipped: true, score: 0, nota: "b1: movimento do morph FLF auditado em etapa própria" }; var r = await productMotion(cache.blobs[i]); if (r.inconclusive) r = await productMotion(cache.blobs[i]); return r; };
      pis.forEach(function (i) { st(i, "auditoria de produto (mão indevida + movimento)..."); });
      var an8 = await Promise.all(pis.map(async function (i) { return { pi: i, hv: await handInVideo(cache.blobs[i], base, refSrc, { pal: refPal, signal: signal }), pm: await pmOf(i) }; }));
      cache.unverified = cache.unverified || {};
      for (pq = 0; pq < an8.length; pq++) {
        var pi = an8[pq].pi, hv = an8[pq].hv, pm = an8[pq].pm;
        cache.audit.hands[pi] = hv; cache.audit.productMotion[pi] = pm;
        var verdict = function () { return hv.verdict === "hand" ? "mão humana no quadro do produto (" + (hv.worst * 100).toFixed(1) + "%; " + (hv.note || "") + ")" : (!pm.ok && !pm.inconclusive) ? "sem movimento de câmera/órbita no produto (" + (pm.score || 0).toFixed(2) + ")" : ""; };
        var why = verdict();
        if (why && !cache.regened["p" + pi]) {
          cache.regened["p" + pi] = true; // exatamente 1 retentativa automática
          var okRegen = await (bl[pi].kind === "bp" ? regenKeep(pi, 2, why) : regenHero(pi, why));
          if (okRegen) { // v8.8: o clipe regenerado é REAUDITADO por inteiro (mão + movimento), não só pela mão
            hv = await handInVideo(cache.blobs[pi], base, refSrc, { pal: refPal, signal: signal }); cache.audit.hands[pi] = hv;
            pm = await pmOf(pi); cache.audit.productMotion[pi] = pm;
            why = verdict(); if (why) why = "após regeneração: " + why;
          }
        }
        if (hv.unverified && !why) { cache.unverified[pi] = hv.note || "mão/pele não verificável"; st(pi, "pele/mão NÃO verificada (" + cache.unverified[pi] + ") — sem aprovação automática; clipe PRESERVADO"); }
        if (pm.inconclusive && !why) { cache.unverified[pi] = pm.reason || "movimento não verificável"; st(pi, "movimento do produto NÃO verificado (" + cache.unverified[pi] + ") — sem aprovação automática"); }
        else delete cache.unverified[pi];
        // V5.7.2: SEM fallback de foto animada — vídeo reprovado após a retentativa bloqueia a montagem (só este clipe fica pendente; os demais são preservados)
        if (why) { cache.blocking.push({ idx: pi, reason: why }); cache.quarantine[pi] = { url: o.readyClipUrls[pi] || null, reason: why, at: Date.now() }; try { var qz = JSON.parse(localStorage.getItem("nxV5Quarantine") || "{}"); qz[(window.__nxV5ResumeRun && window.__nxV5ResumeRun.runKey) || "atual"] = Object.assign(qz[(window.__nxV5ResumeRun && window.__nxV5ResumeRun.runKey) || "atual"] || {}, (function () { var q = {}; q[pi] = cache.quarantine[pi]; return q; })()); localStorage.setItem("nxV5Quarantine", JSON.stringify(qz)); } catch (eq) {} }
      }
    } catch (e) { if (fatal(e)) throw e; console.warn("[V5] auditoria de produto indisponível:", e && e.message); }

    // Modo opt-in de homologação: evidência por sequência e por múltiplas janelas locais.
    // Nunca chama regenKeep, não invalida / apaga clipes e não promete prova de anatomia ou ação real.
    if (actionAuditStage) {
      var actionIndices = [];
      bl.forEach(function (b, i) { if (b.kind === "b2" || b.kind === "ugc") actionIndices.push(i); });
      try {
        cache.actionQuality = await window.NX_ACTION_AUDIT.auditBlobs(cache.blobs, actionIndices, flowPair);
        cache.actionQuality.activityDup = cache.audit.activityDup.slice();
        if (cache.actionQuality.activityDup.length) cache.actionQuality.reviewRequired = true;
        cache.actionQuality.clips.forEach(function (c) { if (c.motion.status !== "indicio_movimento_independente") st(c.idx, "Movimento inconclusivo/suspeito — revisão visual; clipe preservado"); });
      } catch (e) {
        cache.actionQuality = { mode: "local_consultivo", clips: [], pairs: [], reviewRequired: true, unavailable: true };
      }
    // ---- AUDITORIA 4: fluxo legado preservado quando o modo experimental está desligado.
    } else try {
      for (var mi = 0; mi < bl.length; mi++) {
        if ((bl[mi].kind !== "b2" && bl[mi].kind !== "ugc") || !cache.blobs[mi]) continue;
        if (!cache.motion[mi]) { st(mi, "auditoria de movimento (fluxo óptico)..."); cache.motion[mi] = await motionAudit(cache.blobs[mi]); }
        if (!cache.motion[mi].ok && !cache.motionRegen[mi]) {
          cache.motionRegen[mi] = true;
          var oldM = cache.motion[mi]; delete cache.motion[mi];
          var okM = await regenKeep(mi, 2, "movimento corporal insuficiente (" + oldM.residual.toFixed(2) + "px)");
          if (!okM) cache.motion[mi] = oldM; else cache.motion[mi] = await motionAudit(cache.blobs[mi]);
        }
      }
    } catch (e) { if (fatal(e)) throw e; console.warn("[V5] auditoria de movimento indisponível:", e && e.message); }

    // bloqueio: clipes de produto reprovados na auditoria de mão são removidos (cache seletivo: os demais seguem aprovados)
    cache.blocking.forEach(function (bk) { var u = o.readyClipUrls[bk.idx]; if (u) { o.readyClipUrls[bk.idx] = null; delete cache.blobs[bk.idx]; st(bk.idx, "❌ " + bk.reason); } });
  }
  // blocos de produto que faltam (render bloqueado enquanto Bloco 1, Produto e Hero não estiverem prontos com recorte higienizado aprovado)
  function productBlocksReady(sec, readyClipUrls) {
    var bl = blocks(sec), missingIdx = [], reasons = [];
    bl.forEach(function (b, i) { if ((b.kind === "b1" || b.kind === "bp" || b.kind === "b3") && !(readyClipUrls && readyClipUrls[i])) missingIdx.push(i); });
    var c = window.__nxV5Cache || {}, chk = c.cutCheck;
    if (missingIdx.length) reasons.push("blocos de produto ausentes: " + missingIdx.map(function (i) { return "#" + (i + 1); }).join(", "));
    if (chk && !chk.ok) reasons.push("recorte higienizado reprovado: " + chk.issues.join("; "));
    if (c.blocking && c.blocking.length) c.blocking.forEach(function (bk) { reasons.push("clipe #" + (bk.idx + 1) + ": " + bk.reason); });
    return { ok: reasons.length === 0, missing: missingIdx, reasons: reasons };
  }

  // ---------------------------------------------------------------- V5.5.1: HIGIENIZAÇÃO AUTOMÁTICA NO UPLOAD/IMPORTAÇÃO
  // Sequência única e automática: FLUX.2 Edit (remove mão/dedos/unhas/braços/objetos) -> birefnet (recorte alfa) -> validação de máscara/rótulo.
  // Devolve { ok, cleaned (JPEG opaco sem mão), cutData (PNG alfa sem mão), check }. A foto original NUNCA é devolvida como "limpa".
  // Os passos "hand"/"cutout" não cobram crédito; a sessão de preparo (v5_start, 10s) só autoriza. Limite global: máx. 2 jobs simultâneos no fal.ai.
  async function autoClean(srcDataUrl, o) {
    o = o || {};
    var signal = o.signal, say = function (m) { if (o.onStatus) o.onStatus(m); };
    var prep = window.__nxV5Prep || (window.__nxV5Prep = {});
    if (!prep.token || Date.now() - (prep.at || 0) > 5 * 3600 * 1000) { var run = await api({ task: "v5_start", durationSec: 10 }, signal); prep.token = run.token; prep.at = Date.now(); }
    var gs = window.__nxV5Sem || (window.__nxV5Sem = { active: 0, q: [] });
    // V5.5.2: cada passo tem AbortController PRÓPRIO (timeout generoso de 150s). Só o cancelamento explícito do chamador (signal) é definitivo;
    // AbortError por timeout/disparo concorrente é retentado automaticamente (até 3x) sem derrubar a higienização.
    var userAborted = function () { return Boolean(signal && signal.aborted); };
    var isAbortLike = function (e) { return e && (e.name === "AbortError" || e.message === "ABORTED_RUN" || /aborted/i.test(String(e.message || ""))); };
    var step = async function (name, extra) {
      await new Promise(function (res) { var go = function () { gs.active++; res(); }; if (gs.active < 2) go(); else gs.q.push(go); });
      var ctl = new AbortController(), link = function () { try { ctl.abort(); } catch (e) {} }, to = setTimeout(link, o.stepTimeoutMs || 150000);
      if (signal) signal.addEventListener("abort", link);
      try {
        aborted(ctl.signal);
        var send = function () { return api(Object.assign({ task: "v5_step", step: name, token: prep.token, theme: theme(), kind: productKind() }, extra), ctl.signal); };
        var r;
        try { r = await send(); }
        catch (e) { if (e && e.code === "V5_BAD_TOKEN") { var rn = await api({ task: "v5_start", durationSec: 10 }, ctl.signal); prep.token = rn.token; prep.at = Date.now(); r = await send(); } else throw e; }
        var out = await poll(r, ctl.signal, null);
        if (!out || !out.imageUrl) throw new Error("fal.ai concluiu sem devolver imagem");
        return out.imageUrl;
      } finally { clearTimeout(to); if (signal) signal.removeEventListener("abort", link); gs.active--; var n = gs.q.shift(); if (n) n(); }
    };
    var retry = async function (name, extra) {
      var last;
      for (var t = 0; t < 3; t++) {
        try { return await step(name, extra); }
        catch (e) {
          last = e;
          if (userAborted()) throw new Error("ABORTED_RUN");
          if (e && (e.code === "INSUFFICIENT_CREDITS" || e.code === "V5_BAD_TOKEN" || e.code === "FAL_BALANCE_EXHAUSTED")) throw e;
          if (isAbortLike(e)) console.warn("[V5] AbortError em " + name + " (timeout/concorrência) — retentando automaticamente (" + (t + 1) + "/3)");
          await sleep(1500 * (t + 1));
        }
      }
      throw last;
    };
    var heroBmp = await loadBitmap(await (await fetch(srcDataUrl)).blob());
    var origAn = analyzeProduct(heroBmp, "alpha"); if (origAn.areaFrac > 0.97) origAn = analyzeProduct(heroBmp, "white");
    var flat = await flattenHero(srcDataUrl), lastChk = null;
    for (var t = 0; t < 2; t++) {
      say(t ? "Reforçando a remoção de mãos (limpeza estrita)..." : "Higienizando embalagem e removendo mãos...");
      var cleanedUrl = await retry("hand", { imageUrl: flat, salt: t, strict: t > 0 });
      say("Recortando o fundo da embalagem limpa...");
      var cutUrl = await retry("cutout", { imageUrl: cleanedUrl });
      var cleaned = await blobToDataUrl(await urlToBlob(cleanedUrl)), cutData = await blobToDataUrl(await urlToBlob(cutUrl));
      var cutBmp = await loadBitmap(await (await fetch(cutData)).blob()), an = analyzeProduct(cutBmp, "alpha"), flatBmp = await loadBitmap(await (await fetch(flat)).blob()), chk = validateCut(an, origAn, labelAlign(flatBmp, cutBmp)); chk.attempt = t + 1; lastChk = chk;
      if (chk.ok) { window.__nxV5CutoutCheck = chk; return { ok: true, cleaned: cleaned, cutData: cutData, check: chk }; }
    }
    window.__nxV5CutoutCheck = lastChk;
    return { ok: false, cleaned: "", cutData: "", check: lastChk };
  }
  // limpa TODO cache residual que possa conter a foto com mão (clipes/quadros V5 e sinalizadores): força o uso exclusivo do ativo higienizado
  function purgeHandCaches() {
    try { window.__nxV5Cache = null; window.__nxV5ClipMeta = {}; window.__nxAuditCache = new Map(); } catch (e) {}
    try { window.__nxHeroPngDataUrl = ""; window.__nxHeroPngRemoteUrl = ""; window.__nxSideAnglePngDataUrl = ""; window.__nxSideAngleRemoteUrl = ""; window.nexora3Angles = []; window.nexora6Angles = []; window.__nxHeroCleanOk = false; } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("nx-hand-caches-purged")); } catch (e) {}
  }

  // ---------------------------------------------------------------- UI: chave liga/desliga ao lado do botão principal
  function mount() {
    if (document.getElementById("nxV5Toggle")) return;
    var anchor = document.getElementById("btnBuild");
    if (!anchor || !anchor.parentNode) return;
    var on = true; try { on = localStorage.getItem("nxV5Engine") !== "0"; } catch (e) {}
    var row = document.createElement("label");
    row.style.cssText = "display:flex;gap:8px;align-items:flex-start;margin:8px 0;font-size:12px;line-height:1.45;color:#cbd5e1;cursor:pointer;";
    row.innerHTML = '<input type="checkbox" id="nxV5Toggle" ' + (on ? "checked" : "") + ' style="margin-top:2px"> <span><b style="color:#fde047">Modo Cinema Premium</b> — gancho de impacto, produto em destaque e finalização profissional, com revisão automática de qualidade.</span>';
    anchor.parentNode.insertBefore(row, anchor);
    row.querySelector("input").addEventListener("change", function (e) { try { localStorage.setItem("nxV5Engine", e.target.checked ? "1" : "0"); } catch (err) {} });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  // ---------------------------------------------------------------- catálogo: TRILHA APROVADA (track-008 / 140 BPM) — registrada como referência, NUNCA substituída
  var APPROVED_TRACK = { id: "track-008", file: "tracks/track-008.mp3", title: "Hit and Run", bpm: 140, energetic: true, punch: 8.8, rmsDb: -11.5, duration: 40, category: "Sport & Gym", approvedIn: "V5.4", note: "Trilha aprovada: nenhuma versão pode substituí-la; o catálogo guarda BPM/energia/punch como referência." };
  try { window.NX_V5_APPROVED_TRACK = APPROVED_TRACK; } catch (e) {}

  // ---------------------------------------------------------------- V8.2: RETOMAR PRODUÇÃO INTERROMPIDA × CRIAR NOVO COMERCIAL ORIGINAL (sem custo; só clipes 'done' do MESMO usuário e da MESMA produção, janela de 7 dias)
  // V8.3: manifesto persistente (texto, ≤14 KB) — sobrevive a desligar o computador; NÃO contém binários (locução/mockups exigem armazenamento de arquivos, não contratado)
  function saveManifest(token, runKey, sec, th, hHash) {
    var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || "") : ""; };
    var man = { v: 1, at: Date.now(), sec: sec, theme: th, hHash: hHash, nome: String(window.NX_COMMERCIAL_NAME || g("inlineProductName") || "").slice(0, 120), roteiro: String(window.__nxFinalSpokenScript || "").slice(0, 2500), voz: g("studioVoiceStyle") || g("inlineVoiceStyle"), plano: blocks(sec).map(function (b) { return b.kind + ":" + b.variant; }), layout: layoutFor(sec), build: BUILD, cache: VERSION };
    return api({ task: "v5_manifest", token: token, clientRun: runKey, manifest: man }).catch(function () {});
  }
  // V8.3.4: restaura na interface o que o manifesto guardou (duração, produto/nicho, roteiro, voz, legendas) e informa o que NÃO existe mais
  function applyResumeToUI(rr) {
    var g = function (id) { return document.getElementById(id); }, fire = function (e, t) { try { e.dispatchEvent(new Event(t, { bubbles: true })); } catch (x) {} };
    var rep = { restaurado: [], ausente: [] }, man = rr && rr.manifest || null, md = g("minDuration");
    if (md && rr && rr.sec) { if (![].some.call(md.options, function (o) { return String(o.value) === String(rr.sec); })) { var op = document.createElement("option"); op.value = String(rr.sec); op.textContent = rr.sec + "s"; md.appendChild(op); } md.value = String(rr.sec); fire(md, "change"); rep.restaurado.push("duração " + rr.sec + " s"); }
    if (man) {
      var nm = g("inlineProductName"); if (nm && man.nome) { nm.value = man.nome; fire(nm, "input"); fire(nm, "change"); rep.restaurado.push("produto/nicho: " + man.nome + (man.theme ? " (" + man.theme + ")" : "")); }
      var sc = g("inlineVoiceScript"); if (sc && man.roteiro) { sc.value = man.roteiro; sc.dataset.autoGen = "0"; sc.dataset.nxManual = "1"; /* v8.7: texto aprovado do manifesto é imutável (nunca reescrito por roteiro automático) */ fire(sc, "input"); rep.restaurado.push("roteiro (" + man.roteiro.length + " caracteres)"); } else if (!man.roteiro) rep.ausente.push("roteiro (manifesto sem texto)");
      var vz = false; ["studioVoiceStyle", "inlineVoiceStyle"].forEach(function (id) { var sel = g(id); if (sel && man.voz && [].some.call(sel.options, function (o) { return o.value === man.voz; })) { sel.value = man.voz; fire(sel, "change"); vz = true; } });
      if (vz) rep.restaurado.push("voz " + man.voz); else rep.ausente.push("voz do manifesto indisponível no seletor");
    } else rep.ausente.push("manifesto (produto, roteiro, voz) — não encontrado no servidor");
    var sub = g("nxToggleEmbeddedSubs"); if (sub) { sub.checked = true; fire(sub, "change"); rep.restaurado.push("legendas na zona segura"); }
    rep.ausente.push("foto do produto (dispensável: os 9 clipes já foram gerados)", "locução original (não foi guardada: precisa ser sintetizada de novo — serviço pago, só com sua autorização)");
    return rep;
  }
  async function v82Token(sec) { var r = await api({ task: "v5_start", durationSec: sec }); window.__nxV5Admin = Boolean(r.admin); return r.token; }
  async function listRecoverable() { var tk = await v82Token(15), r = await api({ task: "v5_runs", token: tk }); return (r && r.runs) || []; }
  async function resumeRun(runKey, noArm) {
    var sec = Number(String(runKey).split("|")[0]) || 15, tk = await v82Token(sec);
    var r = await api({ task: "v5_jobs", token: tk, clientRun: runKey, resume: true }), mf = null; try { mf = (await api({ task: "v5_manifest", token: tk, clientRun: runKey })).manifest || null; } catch (e) {}
    var layout = (mf && mf.layout) || layoutOfPlan(sec, mf && mf.plano, ((r && r.jobs) || []).map(function (j) { return j.step; })) || layoutOfPlan(sec, null, ((r && r.jobs) || []).map(function (j) { return j.step; }));
    var bl = withLayout(layout, function () { return blocks(sec); }), urls = new Array(bl.length).fill(null), n = 0;
    ((r && r.jobs) || []).forEach(function (j) {
      if (!j.video_url || !/^https:\/\/[a-z0-9.-]*fal\.(media|run|ai)\//i.test(j.video_url)) return;
      bl.forEach(function (b, i) { var nm = b.kind === "b1" ? "video_b1" : b.kind === "b3" ? "video_b3" : "video_" + b.kind + ":" + b.variant; if (nm === j.step && !urls[i]) { urls[i] = j.video_url; n++; window.__nxV5ClipMeta = window.__nxV5ClipMeta || {}; window.__nxV5ClipMeta[j.video_url] = { v: VERSION, kind: b.kind, variant: b.variant, sanitized: true, resumed: true }; } });
    });
    var rr0 = { runKey: runKey, sec: sec, urls: urls, count: n, total: bl.length, at: Date.now(), manifest: mf, layout: layout };
    if (noArm) { try { var sn0 = await snapGet(runKey); if (sn0 && sn0.hero) { rr0._hero = sn0.hero; rr0.snap = { at: sn0.at, campos: Object.keys(sn0.cache || {}) }; rr0.snapCache = Object.assign({ key: sn0.cacheKey }, sn0.cache || {}, sn0.cutCheck ? { cutCheck: sn0.cutCheck } : {}); } } catch (e) {} return rr0; } /* v8.5.3: varredura sem efeitos colaterais (não arma a retomada) */
    window.__nxV5ResumeRun = rr0;
    try { localStorage.setItem(RESUME_KEY, JSON.stringify({ runKey: runKey, at: Date.now() })); } catch (e) {} /* v8.5.2: a retomada sobrevive a atualização/402/novo deploy; só é limpa na conclusão ou em 'Criar novo comercial' */
    try { var sn = await snapGet(runKey); if (sn && sn.hero) { window.__nxHeroPngDataUrl = sn.hero; window.__nxV5Cache = Object.assign({ key: sn.cacheKey }, sn.cache || {}, sn.cutCheck ? { cutCheck: sn.cutCheck } : {}); /* cutCheck ok = recorte já validado: evita refazer higienização (hand/cutout pagos) */ window.__nxV5ResumeRun.snap = { at: sn.at, campos: Object.keys(sn.cache || {}) }; } } catch (e) {}
    return window.__nxV5ResumeRun;
  }
  // ---------------------------------------------------------------- v8.5.2: RETOMADA PARCIAL (somente etapas pendentes) com recursos persistidos localmente (IndexedDB) e plano/custo antes de qualquer chamada paga
  var RESUME_KEY = "nxV5ResumePersist";
  function idb() { return new Promise(function (ok, ko) { try { var r = indexedDB.open("rsm_v5_snap", 1); r.onupgradeneeded = function () { r.result.createObjectStore("s"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); }; } catch (e) { ko(e); } }); }
  function snapPut(key, val) { return idb().then(function (db) { return new Promise(function (ok) { var t = db.transaction("s", "readwrite"); t.objectStore("s").put(val, key); t.oncomplete = function () { ok(true); }; t.onerror = function () { ok(false); }; }); }).catch(function () { return false; }); }
  /* NOTA: o nome do banco NÃO pode casar /nexora|nx|prod|vault/i — o index.html apaga esses bancos a cada carregamento (limpeza de produto antigo). Este snapshot é local, só do navegador do usuário e só é usado por retomada explícita (≤ 7 dias). */
  function snapGet(key) { return idb().then(function (db) { return new Promise(function (ok) { var r = db.transaction("s", "readonly").objectStore("s").get(key); r.onsuccess = function () { ok(r.result || null); }; r.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
  function snapSave(runKey, hero) { try { var c = window.__nxV5Cache; if (!c || !hero) return; var o = {}; Object.keys(c).forEach(function (k) { var v = c[k]; if (typeof v === "string" && v.length < 6000000 && /^(data:|https:)/.test(v)) o[k] = v; }); snapPut(runKey, { hero: hero, cacheKey: c.key, cache: o, cutCheck: (c.cutCheck && c.cutCheck.ok) ? c.cutCheck : null, at: Date.now() }); } catch (e) {} }
  function withLayout(l, fn) { var o = LAYOUT, f0 = FORCE_L, r0 = window.__nxV5ResumeRun; if (Number(l) === 3) FORCE_L = 3; else { LAYOUT = l || LAYOUT; FORCE_L = Number(l) || 0; } window.__nxV5ResumeRun = null; try { return fn(); } finally { LAYOUT = o; FORCE_L = f0; window.__nxV5ResumeRun = r0; } }
  function pendingPlan(rr) { return rr && rr.layout ? withLayout(rr.layout, function () { return pendingPlan0(rr); }) : pendingPlan0(rr); }
  function pendingPlan0(rr) {
    var bl = blocks(rr.sec), rec = [], pen = [], i; for (i = 0; i < bl.length; i++) (rr.urls[i] ? rec : pen).push({ i: i, label: bl[i].kind + ":" + bl[i].variant, kind: bl[i].kind });
    var snapOk = Boolean(rr.snap), cache = snapOk ? (rr.snapCache || window.__nxV5Cache || {}) : (window.__nxV5PartialGo && window.__nxV5Cache && rr === window.__nxV5ResumeRun ? window.__nxV5Cache : {}), need = pen.length ? usdMissing(bl, pen.map(function (x) { return x.i; }), cache) : { total: 0, items: [], base: 0, margin: 0 };
    var hig = (snapOk || !pen.length) ? 0 : 0.05, usd = Number((need.total + hig).toFixed(2)), cred = pen.reduce(function (s, x) { return s + (STEP_CREDITS["video_" + x.kind] || 0); }, 0) + ((snapOk || !pen.length) ? 0 : 1);
    var man = rr.manifest || {}, recursos = ["clipes concluídos (" + rec.length + "/" + bl.length + ")"]; if (man.nome) recursos.push("produto: " + man.nome); if (man.roteiro) recursos.push("roteiro (" + man.roteiro.length + " caracteres)"); if (man.voz) recursos.push("voz " + man.voz); if (snapOk) recursos.push("foto higienizada/Hero PNG e mockups salvos neste navegador");
    var aus = []; if (!snapOk && pen.length) aus.push("foto higienizada/Hero PNG e mockups (não foram persistidos nesta produção): será preciso reenviar a MESMA foto e refazer higienização (FLUX.2 Edit), recorte (birefnet) e o mockup do clipe pendente"); if (!man.roteiro) aus.push("roteiro"); aus.push("locução original (não guardada)");
    return { recuperados: rec.map(function (x) { return x.label; }), pendentes: pen.map(function (x) { return x.label; }), recursos: recursos, ausentes: aus, usd: usd, creditos: cred, itens: need.items.concat(snapOk || !pen.length ? [] : ["higienização FLUX.2 + recorte (estimativa)"]), snap: snapOk };
  }
  function afterArm(rr, msg) {
    var fb = document.getElementById("nxV83BtnFinalize"), okAll = rr.count === rr.total; if (fb) { fb.disabled = !okAll; fb.style.opacity = okAll ? "1" : ".55"; }
    var pl = pendingPlan(rr);
    msg("<b>Retomada armada e salva (persiste após atualizar a página):</b> " + rr.count + "/" + rr.total + " clipes recuperados (0 créditos).<br><b>Recuperados:</b> " + (pl.recuperados.join(", ") || "nenhum") + "<br><b>Pendentes:</b> " + (pl.pendentes.join(", ") || "nenhum") + "<br><b>Recursos recuperados:</b> " + pl.recursos.join("; ") + "<br><b>Ausentes indispensáveis:</b> " + pl.ausentes.join("; ") + "<br><b>Consumo adicional previsto:</b> " + pl.creditos + " créditos" + (pl.itens.length ? " (" + pl.itens.join(", ") + ")" : "") + ". Nada é cobrado até você confirmar." +
      (pl.pendentes.length ? '<br><button type="button" id="nxV85BtnPartial" style="margin-top:6px;width:100%;padding:8px;border-radius:8px;border:1px solid #22c55e;background:#052e16;color:#bbf7d0;font-weight:800;cursor:pointer">▶ RETOMAR SOMENTE ETAPAS PENDENTES</button>' : '<br>Todos os clipes estão prontos: use FINALIZAR MONTAGEM MP4.'));
    var pb = document.getElementById("nxV85BtnPartial"); if (pb) pb.addEventListener("click", function () {
      var cur = window.__nxV5ResumeRun; if (!cur) return; var p2 = pendingPlan(cur);
      if (!window.confirm("Retomar SOMENTE as etapas pendentes (" + p2.pendentes.join(", ") + ").\nClipes já prontos NÃO serão gerados nem cobrados de novo.\nConsumo adicional previsto: " + p2.creditos + " créditos.\n" + (p2.snap ? "" : "Será pedido reenviar a mesma foto (higienização/recorte/mockup do pendente).\n") + "Continuar?")) { msg("Retomada parcial cancelada — nada foi gerado nem cobrado."); return; }
      try { applyResumeToUI(cur); } catch (e) {}
      window.__nxV5PartialGo = true; var bb = document.getElementById("btnBuild"); if (bb) bb.click();
    });
  }
  function lastProdSave(k) { try { if (k) localStorage.setItem("nxV86LastProd", JSON.stringify({ runKey: k, at: Date.now() })); } catch (e) {} }
  function lastProdGet() { try { var z = JSON.parse(localStorage.getItem("nxV86LastProd") || "null"); return z && z.runKey && Date.now() - z.at < 7 * 864e5 ? z.runKey : null; } catch (e) { return null; } }
  function resumeComplete() { try { lastProdSave(window.__nxV5ResumeRun && window.__nxV5ResumeRun.runKey); } catch (e) {} REC.state = "done"; REC.reedit = false; REC.cand = null; window.__nxV5ResumeRun = null; window.__nxV5PartialGo = false; window.__nxV5FinalizeGo = false; window.__nxV5FinalizeActive = false; try { localStorage.removeItem("nxV5RecState"); } catch (e) {} try { recRender(); } catch (e) {} try { localStorage.removeItem(RESUME_KEY); } catch (e) {} return true; }
  function newOriginal() { window.__nxV5PartialGo = false; window.__nxV5FinalizeGo = false; try { localStorage.removeItem("nxV5RecState"); } catch (e) {} try { localStorage.removeItem(RESUME_KEY); } catch (e) {} window.__nxV5ResumeRun = null; try { localStorage.removeItem(JOBS_KEY); } catch (e) {} window.__nxV5Cache = null; return true; }
  function resumeUI() {
    if (document.getElementById("nxV82Resume")) return;
    var host = document.getElementById("nxV5TimePanel"); if (!host || !host.parentNode) return;
    var box = document.createElement("div"); box.id = "nxV82Resume";
    box.style.cssText = "display:block;width:100%;box-sizing:border-box;margin-top:8px;background:rgba(8,12,20,.94);border:1px solid #334155;border-radius:10px;padding:8px 12px;font:11px/1.55 system-ui,sans-serif;color:#cbd5e1";
    box.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:6px"><button type="button" id="nxV82BtnResume" style="flex:1 1 150px;padding:6px 8px;border-radius:8px;border:1px solid #22c55e;background:#052e16;color:#bbf7d0;font-weight:700;cursor:pointer">♻ Retomar produção interrompida</button><button type="button" id="nxV83BtnFinalize" disabled title="Arme a retomada primeiro" style="flex:1 1 100%;padding:8px;border-radius:8px;border:1px solid #facc15;background:#422006;color:#fef08a;font-weight:800;cursor:pointer;opacity:.55">🎬 FINALIZAR MONTAGEM MP4</button><button type="button" id="nxV82BtnNew" style="flex:1 1 150px;padding:6px 8px;border-radius:8px;border:1px solid #38bdf8;background:#082f49;color:#bae6fd;font-weight:700;cursor:pointer">✨ Criar novo comercial original</button></div><div id="nxV82Msg" style="margin-top:6px;opacity:.9"></div>';
    host.parentNode.insertBefore(box, host.nextSibling);
    var msg = function (h) { document.getElementById("nxV82Msg").innerHTML = h; };
    document.getElementById("nxV83BtnFinalize").addEventListener("click", function () {
      var rr = window.__nxV5ResumeRun; if (!rr) { msg("Arme a retomada primeiro (Retomar produção interrompida)."); return; }
      if (rr.count < rr.total) { var falt = rr.urls.map(function (u, i) { return u ? null : blocks(rr.sec)[i].kind + ":" + blocks(rr.sec)[i].variant; }).filter(Boolean); msg("Faltam " + falt.length + " clipe(s): " + falt.join(", ") + ". A montagem só é liberada com todos os clipes obrigatórios — gerar os faltantes custa créditos (clique em Gerar Vídeo para concluir)."); return; }
      var rep = applyResumeToUI(rr), voz = window.confirm("Locução: a original não foi guardada. Sintetizar de novo é um serviço PAGO (ElevenLabs/créditos da plataforma, fora do orçamento fal).\n\nOK = montar COM locução (paga)\nCancelar = montar SEM locução (sem custo)");
      var vt = document.getElementById("enableVideoVoiceover"); if (vt) { vt.checked = voz; try { vt.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {} }
      window.__nxV5FinalizeGo = true;
      msg("Restaurado: " + rep.restaurado.join("; ") + ".<br>Ausente: " + rep.ausente.join("; ") + ".<br>Locução: " + (voz ? "será sintetizada (paga, autorizada por você)" : "DESATIVADA (sem custo)") + ". Montando os " + rr.total + " clipes — nenhum clipe, mockup ou higienização será gerado de novo.");
      var bb = document.getElementById("btnBuild"); if (bb) bb.click();
    });
    try { var pz = JSON.parse(localStorage.getItem(RESUME_KEY) || "null"); if (pz && pz.runKey && Date.now() - pz.at < 7 * 864e5) { resumeRun(pz.runKey).then(function (r) { afterArm(r, msg); }).catch(function () {}); } } catch (e) {}
    document.getElementById("nxV82BtnNew").addEventListener("click", function () { newOriginal(); msg("Novo comercial original: nenhum clipe antigo será reutilizado."); });
    document.getElementById("nxV82BtnResume").addEventListener("click", async function () {
      msg("Procurando produções recuperáveis (7 dias, sem custo)...");
      try {
        var runs = await listRecoverable();
        if (!runs.length) { msg("Nenhuma produção com clipes concluídos nos últimos 7 dias."); return; }
        msg(runs.map(function (x, k) { return '<button type="button" data-run="' + String(x.clientRun).replace(/"/g, "") + '" style="margin:2px 4px 2px 0;padding:4px 8px;border-radius:6px;border:1px solid #475569;background:#0f172a;color:#e2e8f0;cursor:pointer">' + x.clientRun.split("|").slice(0, 2).join(" • ") + " — " + x.clips + " clipes — " + new Date(x.updatedAt).toLocaleString() + "</button>"; }).join(""));
        document.getElementById("nxV82Msg").querySelectorAll("button[data-run]").forEach(function (b) { b.addEventListener("click", async function () { try { var r = await resumeRun(b.getAttribute("data-run")); var fb = document.getElementById("nxV83BtnFinalize"); if (fb) { var okAll = r.count === r.total; fb.disabled = !okAll; fb.style.opacity = okAll ? "1" : ".55"; } afterArm(r, msg); } catch (e) { msg("Falha ao armar a retomada: " + (e && e.message || e)); } }); });
      } catch (e) { msg("Não foi possível listar (" + (e && e.message || e) + ")."); }
    });
  }
  // ---------------------------------------------------------------- v8.5.3: PAINEL PERMANENTE DE RECUPERAÇÃO + MOTOR DE RETOMADA (independente do painel de tempos/preview e do seletor de duração)
  // Estados: scanning → ready | none | blocked | error → running (somente após confirmação explícita com custo) → done (só após o MP4 exportado). Varredura = 0 chamadas pagas (v5_start/v5_runs/v5_jobs/v5_manifest/v5_budget).
  var REC = { state: "idle", cand: null, budget: null, msg: "", log: [], tries: 0, scanning: false, lastClick: 0 };
  function armRun(rr) {
    window.__nxV5ResumeRun = rr;
    try { localStorage.setItem(RESUME_KEY, JSON.stringify({ runKey: rr.runKey, at: Date.now() })); } catch (e) {}
    if (rr._hero) { window.__nxHeroPngDataUrl = rr._hero; window.__nxV5Cache = rr.snapCache || window.__nxV5Cache; }
    return rr;
  }
  function recBudgetOk(pl) { var b = REC.budget; if (!b || !b.enabled) return true; return !((b.remainingPool !== null && b.remainingPool !== undefined && b.remainingPool < pl.usd - 1e-9) || (b.remainingRun !== null && b.remainingRun !== undefined && b.remainingRun < pl.usd - 1e-9)); }
  function recEl() {
    var el = document.getElementById("nxRecBar"); if (el) return el;
    el = document.createElement("section"); el.id = "nxRecBar"; el.setAttribute("aria-live", "polite");
    el.style.cssText = "display:block;width:100%;box-sizing:border-box;margin:0;padding:10px 14px;background:#0b1220;border-bottom:2px solid #f59e0b;color:#e2e8f0;font:12px/1.55 system-ui,sans-serif;position:relative;z-index:5";
    var hd = document.querySelector("header.navbar, header"), mn = document.querySelector("main.shell, main");
    if (hd && hd.parentNode) hd.parentNode.insertBefore(el, hd.nextSibling); else if (mn && mn.parentNode) mn.parentNode.insertBefore(el, mn); else document.body.insertBefore(el, document.body.firstChild);
    el.addEventListener("click", function (ev) { var b = ev.target && ev.target.closest && ev.target.closest("button[data-rec]"); if (!b || b.disabled) return; var a = b.getAttribute("data-rec"); if (a === "resume") recResume(); else if (a === "finalize") recFinalize(); else if (a === "new") recNew(); else if (a === "reedit") recReedit(); else if (a === "pick") recPick(b.getAttribute("data-run")); else if (a === "rescan") { REC.tries = 0; recScan(); } });
    return el;
  }
  var BTN = "padding:7px 12px;border-radius:8px;border:1px solid #22c55e;background:#052e16;color:#bbf7d0;font-weight:800;cursor:pointer;margin:4px 6px 0 0";
  function recReeditBtn() { return ""; } /* v8.6.1: o botão é permanente (rodapé do painel), sem depender de registro local */
  // v8.6.1: lista GRATUITA (v5_start/v5_runs) as produções do usuário no servidor com TODOS os clipes (inclui as anteriores à V8.6); o usuário escolhe qual reeditar
  async function recReedit() {
    if (REC.state === "running") return; recSet("scanning");
    try {
      var runs = await listRecoverable(), full = runs.filter(function (x) { var s2 = Number(String(x.clientRun).split("|")[0]) || 15; return x.clips >= blocks(s2).length; });
      if (!full.length) { REC.picker = null; recSet(REC.cand ? "ready" : "none", "Nenhuma produção com todos os clipes disponíveis nos últimos 7 dias (os clipes ficam retidos por 7 dias)."); return; }
      REC.picker = full; recSet("pick");
    } catch (e) { recSet("error", "Não foi possível listar as produções (" + ((e && e.message) || e) + ")."); }
  }
  async function recPick(key) {
    recSet("scanning");
    try {
      var rr = await resumeRun(key, true); if (rr.count < rr.total) { REC.cand = rr; recSet("ready", "Esta produção não tem todos os clipes acessíveis (" + rr.count + "/" + rr.total + ")."); return; }
      REC.cand = rr; REC.reedit = true; REC.picker = null; armRun(rr); applyResumeToUI(rr); /* restaura duração, produto, roteiro, voz e legendas UMA vez; a partir daqui o usuário edita e as edições NÃO são sobrescritas */
      await recBudget(rr.sec); recSet("ready", "Reedição carregada: duração " + rr.sec + " s, roteiro e voz restaurados. Edite narração, voz, trilha, legendas, efeitos e transições na página e clique em FINALIZAR REEDIÇÃO MP4. Nenhum clipe, imagem ou mockup será gerado; só uma nova locução é cobrada, com confirmação.");
    } catch (e) { recSet("error", "Não foi possível carregar a produção (" + ((e && e.message) || e) + ")."); }
  }
  function recRender() {
    var el = recEl(), rr = REC.cand, h = '<b style="color:#fbbf24">♻ RECUPERAÇÃO DE PRODUÇÃO</b> <span style="color:#94a3b8">(consulta gratuita — nada é gerado nem cobrado sem a sua confirmação)</span><br>';
    if (REC.state === "done") h = '<b style="color:#4ade80">✔ Produção recuperada: MP4 montado e exportado.</b> <span style="color:#94a3b8">A retomada foi encerrada.</span>' + recReeditBtn();
    else if (REC.state === "scanning" || REC.state === "idle") h += "Verificando produções interrompidas…";
    else if (REC.state === "none") h += "Nenhuma produção interrompida nos últimos 7 dias." + recReeditBtn();
    else if (REC.state === "error") h += '<span style="color:#fca5a5">' + REC.msg + '</span> <button type="button" data-rec="rescan" style="' + BTN + '">Tentar de novo</button>';
    else if (rr) {
      var pl = pendingPlan(rr), man = rr.manifest || {}, running = REC.state === "running";
      h += "<b>" + (man.nome || String(rr.runKey).split("|").slice(0, 2).join(" • ")) + "</b> — duração original <b>" + rr.sec + " s</b> — <b>" + rr.count + "/" + rr.total + "</b> clipes concluídos" + (pl.pendentes.length ? ", pendente(s): <b>" + pl.pendentes.join(", ") + "</b>" : " (todos prontos)") + ".<br>";
      h += "<b>Recuperados:</b> " + (pl.recuperados.join(", ") || "nenhum") + " · <b>Recursos:</b> " + pl.recursos.join("; ") + "<br><b>Ausentes indispensáveis:</b> " + pl.ausentes.join("; ") + "<br>";
      h += "<b>Custo adicional previsto:</b> " + pl.creditos + " crédito(s)" + (REC.budget && REC.budget.enabled ? " · orçamento de créditos" + (recBudgetOk(pl) ? " (suficiente)" : " (INSUFICIENTE — não será iniciado)") : "") + "<br>";
      if (REC.msg) h += '<span style="color:#fde68a">' + REC.msg + "</span><br>";
      if (pl.pendentes.length) h += '<button type="button" data-rec="resume" style="' + BTN + '">▶ RETOMAR SOMENTE ETAPAS PENDENTES</button>';
      else h += '<button type="button" data-rec="finalize" style="' + BTN + '">🎬 ' + (REC.reedit ? "FINALIZAR REEDIÇÃO MP4" : "FINALIZAR MONTAGEM MP4") + "</button>";
      h += '<button type="button" data-rec="new" style="' + BTN.replace("#22c55e", "#475569").replace("#052e16", "#0f172a").replace("#bbf7d0", "#cbd5e1") + '">Criar novo comercial</button>';
      h += ' <span style="color:#64748b">estado: ' + REC.state + (running ? " — se parou (402/erro), os clipes prontos continuam salvos: clique de novo para continuar" : "") + "</span>";
    }
    if (REC.state === "pick" && REC.picker) h = '<b style="color:#fbbf24">✎ REEDITAR COMERCIAL EXISTENTE</b> — escolha a produção (todos os clipes disponíveis):<br>' + REC.picker.map(function (x) { var p = String(x.clientRun).split("|"); return '<button type="button" data-rec="pick" data-run="' + String(x.clientRun).replace(/"/g, "") + '" style="' + BTN + '">' + p[0] + " s • " + (p[1] || "") + " • " + x.clips + " clipes • " + String(x.updatedAt || "").slice(0, 16).replace("T", " ") + "</button>"; }).join("");
    if (REC.state !== "running" && REC.state !== "scanning") h += '<br><button type="button" data-rec="reedit" style="' + BTN + '">✎ REEDITAR COMERCIAL EXISTENTE (sem regerar clipes)</button>';
    el.innerHTML = h; el.style.display = "block";
    el.classList.toggle("nx-rec-idle", !(rr && (REC.state === "ready" || REC.state === "running" || REC.state === "error")) && !(REC.state === "pick" && REC.picker)); // só aparece quando há produção interrompida de fato
  }
  function recSet(st, msg) { REC.state = st; if (msg !== undefined) REC.msg = msg; REC.log.push(st); try { if (REC.cand && st === "running") localStorage.setItem("nxV5RecState", JSON.stringify({ runKey: REC.cand.runKey, state: st, at: Date.now() })); } catch (e) {} recRender(); }
  async function recBudget(sec) { try { var tk = await v82Token(sec || 15); REC.budget = await api({ task: "v5_budget", token: tk }); } catch (e) { REC.budget = null; } return REC.budget; }
  async function recScan() {
    if (REC.scanning) return; REC.scanning = true; recSet("scanning");
    try {
      var key = null; try { var pz = JSON.parse(localStorage.getItem(RESUME_KEY) || "null"); if (pz && pz.runKey && Date.now() - pz.at < 7 * 864e5) key = pz.runKey; } catch (e) {}
      var runs = await listRecoverable();
      if (!key) { var inc = runs.filter(function (x) { var s2 = Number(String(x.clientRun).split("|")[0]) || 15; return x.clips < blocks(s2).length; })[0]; key = inc && inc.clientRun; }
      if (!key) { REC.cand = null; recSet("none"); return; }
      var rr = await resumeRun(key, true); REC.cand = rr; await recBudget(rr.sec); recSet("ready", "");
    } catch (e) {
      var st = e && e.status; REC.tries++;
      if ((!st || st === 401 || st === 403 || st >= 500) && REC.tries < 40) { REC.scanning = false; recSet("scanning"); setTimeout(recScan, 4000); return; } /* ainda sem login/rede: tenta de novo sozinho (somente leituras gratuitas) */
      recSet("error", "Não foi possível consultar as produções (" + ((e && e.message) || e) + ").");
    } finally { REC.scanning = false; }
  }
  async function recResume() {
    var rr = REC.cand; if (!rr || Date.now() - REC.lastClick < 3000 || window.__nxV5Inflight) return; REC.lastClick = Date.now();
    var pl = pendingPlan(rr); if (!pl.pendentes.length) { REC.lastClick = 0; return recFinalize(); }
    await recBudget(rr.sec); recRender(); /* verificação de TODAS as etapas pendentes antes de iniciar qualquer uma */
    if (!recBudgetOk(pl)) { recSet("blocked", "Orçamento insuficiente para concluir TODAS as etapas pendentes — nada foi iniciado nem cobrado."); return; }
    if (!window.confirm("Retomar SOMENTE as etapas pendentes (" + pl.pendentes.join(", ") + ") da produção de " + rr.sec + " s.\nClipes já prontos (" + rr.count + ") NÃO serão gerados nem cobrados de novo.\nConsumo adicional previsto: " + pl.creditos + " créditos.\n" + (pl.snap ? "" : "Será preciso reenviar a MESMA foto (higienização/recorte/mockup do clipe pendente).\n") + "Continuar?")) { recSet("ready", "Cancelado — nada foi gerado nem cobrado."); return; }
    var vozR = window.confirm("Locução: a original não foi guardada. Sintetizar de novo é um serviço PAGO (créditos de voz).\n\nOK = com locução (paga)\nCancelar = sem locução (sem custo)");
    if (window.NX_PAID && window.NX_PAID.explicit) window.NX_PAID.explicit(45);
    armRun(rr); try { applyResumeToUI(rr); } catch (e) {}
    { var vtR = document.getElementById("enableVideoVoiceover"); if (vtR) { vtR.checked = vozR; try { vtR.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {} } }
    window.__nxV5PartialGo = true; recSet("running", "Autorizado. Gerando apenas: " + pl.pendentes.join(", ") + ".");
    var bb = document.getElementById("btnBuild"); if (bb) bb.click();
  }
  function recFinalize() {
    var rr = REC.cand; if (!rr || rr.count < rr.total || Date.now() - REC.lastClick < 3000) return; REC.lastClick = Date.now();
    var ed = document.getElementById("inlineVoiceScript"), alt = ed && rr.manifest && rr.manifest.roteiro && String(ed.value || "").trim() && String(ed.value).trim() !== String(rr.manifest.roteiro).trim();
    var voz = window.confirm("Montar o MP4 de " + rr.sec + " s com os " + rr.total + " clipes salvos (nenhum clipe será gerado)." + (alt ? "\nO roteiro foi ALTERADO: uma nova locução (paga, ~1–3 créditos) é necessária para refletir o novo texto." : "") + "\nLocução: a original não foi guardada. Sintetizar de novo é um serviço PAGO.\n\nOK = montar COM locução (paga)\nCancelar = montar SEM locução (sem custo)");
    armRun(rr); if (!REC.reedit) applyResumeToUI(rr); /* v8.6.1: na reedição as edições do usuário (roteiro/voz/legendas) nunca são sobrescritas pelo manifesto */ var vt = document.getElementById("enableVideoVoiceover"); if (vt) { vt.checked = voz; try { vt.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {} }
    if (voz && window.NX_PAID && window.NX_PAID.explicit) window.NX_PAID.explicit(45);
    window.__nxV5FinalizeGo = true; window.__nxV5PartialGo = false; recSet("running", "Montando os " + rr.total + " clipes (locução " + (voz ? "paga, autorizada" : "desativada") + ").");
    var bb = document.getElementById("btnBuild"); if (bb) bb.click();
  }
  function recNew() { REC.reedit = false; newOriginal(); REC.cand = null; recSet("none", ""); }
  window.NX_V5_REC = { state: function () { return REC.state; }, cand: function () { return REC.cand; }, budget: function () { return REC.budget; }, log: function () { return REC.log.slice(); }, scan: recScan, resume: recResume, finalize: recFinalize };
  function recBoot() { try { recEl(); recRender(); setTimeout(recScan, 600); } catch (e) {} }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", recBoot); else recBoot();

  // ---------------------------------------------------------------- V8.3: política ÚNICA de aborto (pura, testável) e validação de clipe por chegada
  var ABORT_RX = /(^|→ )ABORTED_RUN$/;
  function classifyAbort(err, st) { // st: { userCancelled, deadlineReached, finishEarly, ready: [urls obrigatórios] }
    var msg = String(err && err.message || ""); if (!ABORT_RX.test(msg)) return { aborted: false, fatal: true };
    var ready = (st && st.ready) || [], all = ready.length > 0 && ready.every(Boolean), step = msg.replace(/\s*→?\s*ABORTED_RUN$/, "");
    if (st && st.userCancelled) return { aborted: true, fatal: false, user: true, step: step, allReady: all };
    if (all || (st && (st.finishEarly || st.deadlineReached))) return { aborted: true, fatal: false, step: step, allReady: all, proceed: true };
    return { aborted: true, fatal: true, step: step, allReady: all };
  }
  function clipMetaOk(m, secExpected) { m = m || {}; var d = Number(m.duration) || 0; return Boolean(m.w >= 360 && m.h >= 640 && m.h > m.w && d >= 0.8 * (secExpected || 5) && d <= 1.6 * (secExpected || 5)); }
  function validateClipBlob(blob, secExpected) { // valida cada clipe assim que chega (metadados reais do vídeo: 9:16, duração plausível); 0 custo
    return new Promise(function (res) {
      try {
        var u = URL.createObjectURL(blob), v = document.createElement("video"), done = false, fin = function (ok, m) { if (done) return; done = true; try { URL.revokeObjectURL(u); } catch (e) {} res({ ok: ok, meta: m || null }); };
        v.preload = "metadata"; v.muted = true; v.onloadedmetadata = function () { var m = { w: v.videoWidth, h: v.videoHeight, duration: v.duration }; fin(clipMetaOk(m, secExpected), m); }; v.onerror = function () { fin(false, null); };
        setTimeout(function () { fin(true, null); }, 8000); /* indeterminado ≠ reprovado: nunca bloqueia a montagem */ v.src = u;
      } catch (e) { res({ ok: true, meta: null }); }
    });
  }
  window.NX_V5 = {
    scriptSync: scriptSync, spTagWord: spTagWord,
    TR_LIB: TR_LIB, assignTransitions: assignTransitions, cueTimeline: cueTimeline, whooshStats: whooshStats,
    pendingPlan: pendingPlan, curLayout: curLayout, layoutFor: layoutFor, ugcDurs: ugcDurs, ugcTotal: ugcTotal, ugcAllowed: ugcAllowed, ugcOptIn: ugcOptIn, auditPlan: auditPlan, layoutOfPlan: layoutOfPlan, productCountL: productCountL, resumeComplete: resumeComplete, snapGet: snapGet, snapPut: snapPut,
    setPlatformZone: setPlatformZone, demoPlausibility: demoPlausibility, costBreakdown: costBreakdown,
    productBins: productBins, productMask: productMask, drawProductLayer: drawProductLayer,
    qualityLockApprove: qualityLockApprove, qualityLockReset: qlDel, qualityLockGet: qualityLockGet, qualityLockCheck: qualityLockCheck, fullCost: fullCost, mark: tmMark, version: BUILD, cacheVersion: VERSION, applyResumeToUI: applyResumeToUI, usdMissing: usdMissing, classifyAbort: classifyAbort, clipMetaOk: clipMetaOk, validateClipBlob: validateClipBlob, listRecoverable: listRecoverable, resumeRun: resumeRun, newOriginal: newOriginal, resumeUI: resumeUI, mark: tmMark, timings: function () { return TM.slice(); }, timingReport: tmReport, cameraAt: cameraAt, coverGeometry: coverGeometry, relatorioHomologacao: relatorioHomologacao, diretorPlano: diretorPlano, fidelitySeries: fidelitySeries, auditIntegrationClip: auditIntegrationClip, labelOCR: labelOCR, ocrCompare: ocrCompare, ocrTokens: ocrTokens, productKind: productKind, telemetria: telemetria, teleEnd: teleEnd, remixPlan: remixPlan, mergeMixOpts: mergeMixOpts, MIX_LIMITS: MIX_LIMITS, heroHash: heroHash, costReport: costReport, triagemCorrecao: triagemCorrecao, labelFidelity: labelFidelity, captionPlacement: captionPlacement, labelZone: labelZone, audio: { STEM_LAYOUT: STEM_LAYOUT, createNoise: createNoise, buildStemGraph: buildStemGraph, whoosh: auWhoosh, subDrop: auSubDrop, riser: auRiser, useSfx: auUse, ambient: auAmbient, signature: auSignature, scheduleCues: scheduleCues }, renderCueStem: renderCueStem, planoCinematografico: planoCinematografico, gatePreGeracao: gatePreGeracao, matrizQualidade: matrizQualidade, auditClip: auditClip, clearJobs: function () { try { localStorage.removeItem(JOBS_KEY); } catch (e) {} }, beatGrid: beatGrid, relatorioTecnico: relatorio, approvedTrack: APPROVED_TRACK, productCount: productCount, productShare: productShare, demoKey: demoKey, demoVariant: demoVariant,
    finalSpokenScript: finalSpokenScript, auditScript: auditScript, repairScript: repairScript, clicheHits: clicheHits, semanticIssues: semanticIssues, sanitizeScript: sanitizeScript, captionSync: captionSync, productBlocksReady: productBlocksReady, validateCut: validateCut, safeZone: safeZone, setSafePlatforms: setSafePlatforms, SAFE_ZONES: SAFE_ZONES, labelAlign: labelAlign, labelCorrCore: labelCorrCore, analyzeProduct: analyzeProduct, autoClean: autoClean, purgeHandCaches: purgeHandCaches,
    handVerdict: handVerdict, handAnalyze: handAnalyze, skinPx2: skinPx2, paletteOf: paletteOf, quarantine: function () { try { return JSON.parse(localStorage.getItem("nxV5Quarantine") || "{}"); } catch (e) { return {}; } },
    resumeCache: resumeCache, resumePreflight: resumePreflight, usdMissing: usdMissing, pendingPlan: pendingPlan,
    cutCheck: function () { return window.__nxV5CutoutCheck || (window.__nxV5Cache && window.__nxV5Cache.cutCheck) || null; },
    audit: function () { return (window.__nxV5Cache && window.__nxV5Cache.audit) || null; },
    compose: compose, criticalPath: criticalPath, usdEstimate: usdEstimate, usdLedger: usdLedger, usdGuard: usdGuard, anchorFromRows: anchorFromRows, STUDIO_BASE: STUDIO_BASE, enabled: enabled, blocks: blocks, items: items, generate: generate, theme: theme, actionCount: actionCount,
    resolveTrack: resolveTrack, trackName: trackName, motionAudit: motionAudit, motion: function () { return (window.__nxV5Cache && window.__nxV5Cache.motion) || {}; }, voiceRate: voiceRate, cleanCommercialName: cleanCommercialName, applyCommercialName: applyCommercialName, tightenVoice: tightenVoice, stillCount: stillCount, timeline: timeline, planRange: planRange, auditPlan: auditPlan, auditFrames: auditFrames,
    blobs: function () { return (window.__nxV5Cache && window.__nxV5Cache.blobs) || {}; },
    actionQuality: function () { return (window.__nxV5Cache && window.__nxV5Cache.actionQuality) || null; },
    frameAudit: function () { return (window.__nxV5Cache && window.__nxV5Cache.frameAudit) || null; }
  };
  try { document.addEventListener("DOMContentLoaded", function () { try { stgRender(); } catch (e) {} }); if (document.readyState !== "loading") stgRender(); } catch (e) {} // v8.2: seção de tempos/retomada visível desde o carregamento
})();
