/* NEXORA.AI — HOMOLOGAÇÃO V5.0 (3 testes isolados).
 * Painel independente: NÃO gera comercial completo, NÃO usa o fluxo de créditos/montagem existente.
 * Backend: functions/api/generate.js (homolog_start | homolog_step | homolog_ocr) com teto de custo por teste (token assinado).
 * Reutiliza apenas window.pollFalJob / window.fetchMediaBlob (leitura) e o fetch autenticado do nexora-saas.js.
 */
(function () {
  "use strict";
  if (window.__nxHomologLoaded) return;
  window.__nxHomologLoaded = true;

  var CAPS = { 1: 0.50, 2: 0.70, 3: 0.85 };
  var W = 720, H = 1280;
  var S = (window.__nxHomolog = window.__nxHomolog || { t1: null, t2: null, t3: null });
  var running = false, ctrl = null;

  // ---------------------------------------------------------------- UI
  function el(tag, css, html) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; }
  var panel = el("section", "margin-top:18px;padding:16px;border:1px solid rgba(250,204,21,.45);border-radius:14px;background:rgba(15,23,42,.7);color:#e2e8f0;font-size:13px;line-height:1.55;");
  panel.id = "nxHomologPanel";
  panel.innerHTML =
    '<div style="font-weight:800;font-size:15px;color:#fde047;">🧪 HOMOLOGAÇÃO V5.0 — 3 Testes Isolados</div>' +
    '<div style="color:#94a3b8;margin:4px 0 10px;">Não gera comercial completo e não mexe no fluxo atual. Cada teste tem teto de custo travado no servidor (token assinado) e <b>não debita créditos do usuário</b>. Restrito aos e-mails de <code>HOMOLOG_ADMIN_EMAILS</code>.</div>' +
    '<div style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));margin-bottom:10px;">' +
    '<label>Remoção de mão (T1)<select id="nxHmHand" style="width:100%"><option value="flux2">FLUX 2 Edit (~$0,03) — cabe no teto</option><option value="nbp">Nano Banana Pro (~$0,15) — excede o teto de $0,50</option></select></label>' +
    '<label>Vídeo T1 / T2<select id="nxHmVid" style="width:100%"><option value="kling26">Kling 2.6 Pro (5s ~$0,35)</option><option value="kling3">Kling 3.0 Pro (5s ~$0,70)</option></select></label>' +
    '<label>Transição T3<select id="nxHmFlf" style="width:100%"><option value="kling3">Kling 3.0 Pro FLF (5s ~$0,70)</option><option value="veo31fast">Veo 3.1 Fast FLF (4s ~$0,60)</option><option value="kling26">Kling 2.6 Pro FLF (5s ~$0,35)</option></select></label>' +
    '</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
    '<button type="button" id="nxHmBtn1" class="btn-generate" style="flex:1;min-width:210px;">TESTE 01 — Produto Original Protegido (≤ $0,50)</button>' +
    '<button type="button" id="nxHmBtn2" class="btn-generate" style="flex:1;min-width:210px;">TESTE 02 — Ação Esportiva Real (≤ $0,70)</button>' +
    '<button type="button" id="nxHmBtn3" class="btn-generate" style="flex:1;min-width:210px;">TESTE 03 — Transição Imersiva (≤ $0,85)</button>' +
    '<button type="button" id="nxHmCancel" style="padding:8px 14px;border-radius:10px;border:1px solid #ef4444;background:transparent;color:#fca5a5;display:none;">Cancelar</button>' +
    '</div>' +
    '<div id="nxHmMeter" style="margin-top:10px;font-weight:700;color:#86efac;"></div>' +
    '<pre id="nxHmLog" style="margin-top:8px;max-height:170px;overflow:auto;white-space:pre-wrap;background:rgba(0,0,0,.35);padding:8px;border-radius:8px;font-size:12px;"></pre>' +
    '<div id="nxHmOut" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:10px;"></div>';

  function mount() {
    var anchor = document.getElementById("btnBuild");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(panel, anchor.nextSibling);
    else document.body.appendChild(panel);
    [1, 2, 3].forEach(function (n) { document.getElementById("nxHmBtn" + n).addEventListener("click", function () { runTest(n); }); });
    document.getElementById("nxHmCancel").addEventListener("click", function () { if (ctrl) ctrl.abort(); log("⛔ Cancelado pelo usuário (jobs já enviados continuam cobrados na fal.ai)."); });
  }
  function q(id) { return document.getElementById(id); }
  function log(m) { var p = q("nxHmLog"); if (!p) return; p.textContent += "[" + new Date().toLocaleTimeString() + "] " + m + "\n"; p.scrollTop = p.scrollHeight; }
  function meter(spent, cap) { q("nxHmMeter").textContent = "Gasto estimado: US$ " + Number(spent).toFixed(2) + " / teto US$ " + Number(cap).toFixed(2); }
  function setRunning(on) { running = on; [1, 2, 3].forEach(function (n) { q("nxHmBtn" + n).disabled = on; }); q("nxHmCancel").style.display = on ? "inline-block" : "none"; }
  function card(title) { var c = el("div", "width:230px;"); c.appendChild(el("div", "font-weight:700;color:#cbd5e1;margin-bottom:4px;", title)); q("nxHmOut").appendChild(c); return c; }
  function showImg(title, src, checker) { var c = card(title); var i = el("img", "width:230px;border-radius:8px;" + (checker ? "background:repeating-conic-gradient(#374151 0% 25%,#1f2937 0% 50%) 50%/16px 16px;" : "background:#111;")); i.src = src; c.appendChild(i); return c; }
  function showVideo(title, src) { var c = card(title); var v = el("video", "width:230px;border-radius:8px;background:#000;"); v.src = src; v.controls = true; v.loop = true; v.muted = true; v.playsInline = true; c.appendChild(v); c.appendChild(el("div", "margin-top:4px;", '<a href="' + src + '" download="homologacao.mp4" style="color:#93c5fd;">baixar MP4</a>')); return v; }

  // ---------------------------------------------------------------- API
  async function api(payload) {
    var res = await fetch("/api/generate", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined });
    var txt = await res.text(), data;
    try { data = JSON.parse(txt); } catch (e) { throw new Error("Resposta inválida (HTTP " + res.status + ")"); }
    if (!res.ok || data.error) { var er = new Error(String(data.error || "HTTP " + res.status)); er.code = data.code || ""; throw er; }
    return data;
  }
  // um passo = submit (valida teto no servidor) + poll da fila fal
  async function step(run, name, extra, label) {
    log("▶ " + label);
    var r = await api(Object.assign({ task: "homolog_step", step: name, token: run.token, test: run.test }, extra || {}));
    run.token = r.token; run.spent = r.spentUsd; meter(run.spent, run.cap);
    log("  enviado (custo estimado do passo US$ " + Number(r.stepCostUsd).toFixed(2) + ") — aguardando GPU...");
    var out = await window.pollFalJob(r, function (st) { if (st) log("  " + st); }, ctrl ? ctrl.signal : null);
    return out;
  }
  async function startRun(test) {
    var r = await api({ task: "homolog_start", test: test });
    meter(0, r.capUsd);
    return { test: test, token: r.token, cap: r.capUsd, spent: 0 };
  }

  // ---------------------------------------------------------------- imagens
  function loadBitmap(blob) { return typeof createImageBitmap === "function" ? createImageBitmap(blob) : new Promise(function (ok, ko) { var u = URL.createObjectURL(blob), i = new Image(); i.onload = function () { ok(i); }; i.onerror = ko; i.src = u; }); }
  async function urlToBlob(url) { if (typeof window.fetchMediaBlob === "function") return window.fetchMediaBlob(url); var r = await fetch(url); return r.blob(); }
  function blobToDataUrl(b) { return new Promise(function (ok, ko) { var f = new FileReader(); f.onload = function () { ok(String(f.result || "")); }; f.onerror = ko; f.readAsDataURL(b); }); }
  async function sourcePhoto() {
    var t = q("thumbPreview"), src = t && t.src ? String(t.src) : "";
    if (!src || src === location.href || t.style.display === "none") throw new Error("Carregue a foto frontal do produto no painel antes do Teste 01.");
    var bmp = await loadBitmap(await (await fetch(src)).blob());
    var sc = Math.min(1, 1280 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    var g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.92); // opaco: nunca envia alfa ao editor
  }
  // compõe o Hero PNG (alfa) sobre o cenário com sombra de contato -> JPEG 720x1280 opaco (rótulo = pixels do PNG, sem redesenho)
  async function compose(bgBlob, cutoutDataUrl, heightFrac, baseFrac) {
    var bg = await loadBitmap(bgBlob), cut = await loadBitmap(await (await fetch(cutoutDataUrl)).blob());
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
    var s = Math.max(W / bg.width, H / bg.height); g.drawImage(bg, (W - bg.width * s) / 2, (H - bg.height * s) / 2, bg.width * s, bg.height * s);
    var ch = H * heightFrac, cs = ch / cut.height; if (cut.width * cs > W * 0.7) cs = (W * 0.7) / cut.width;
    var cw = cut.width * cs; ch = cut.height * cs;
    var x = (W - cw) / 2, base = H * baseFrac, y = base - ch;
    g.save(); g.filter = "blur(14px)"; g.fillStyle = "rgba(0,0,0,0.55)"; g.beginPath(); g.ellipse(W / 2, base + 4, cw * 0.46, 16, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.drawImage(cut, x, y, cw, ch);
    return c.toDataURL("image/jpeg", 0.95);
  }
  async function frames(videoBlob, fracs) {
    var u = URL.createObjectURL(videoBlob);
    try {
      var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.src = u;
      await new Promise(function (ok, ko) { v.onloadedmetadata = ok; v.onerror = ko; setTimeout(ko, 15000); });
      var out = [];
      for (var i = 0; i < fracs.length; i++) {
        v.currentTime = Math.min(Math.max(0.02, v.duration * fracs[i]), Math.max(0.05, v.duration - 0.08));
        await new Promise(function (ok) { v.onseeked = ok; setTimeout(ok, 4000); });
        var c = document.createElement("canvas"); c.width = 540; c.height = 960; c.getContext("2d").drawImage(v, 0, 0, 540, 960); out.push(c.toDataURL("image/jpeg", 0.85));
      }
      return out;
    } finally { URL.revokeObjectURL(u); }
  }
  function norm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(function (w) { return w.length >= 3; }); }
  function similarity(a, b) { var A = new Set(norm(a)), B = new Set(norm(b)); if (!A.size) return null; var hit = 0; A.forEach(function (w) { if (B.has(w)) hit++; }); return Math.round((hit / A.size) * 100); }

  async function ocrCheck(run, refDataUrl, videoBlob) {
    try {
      log("▶ OCR do rótulo (visão Gemini) — foto original vs frames 0% / 50% / 97% do vídeo");
      var fr = await frames(videoBlob, [0.02, 0.5, 0.97]);
      var r = await api({ task: "homolog_ocr", token: run.token, test: run.test, images: [refDataUrl].concat(fr) });
      run.token = r.token; run.spent = r.spentUsd; meter(run.spent, run.cap);
      var ref = (r.images.find(function (x) { return x.index === 1; }) || {}).text || "";
      var c = card("OCR do rótulo");
      var html = "<div style='font-size:12px'><b>Original:</b> " + (ref.replace(/</g, "&lt;") || "(ilegível)") + "</div>";
      [2, 3, 4].forEach(function (idx, k) {
        var t = (r.images.find(function (x) { return x.index === idx; }) || {}).text || "", sim = similarity(ref, t);
        var col = sim == null ? "#94a3b8" : sim >= 70 ? "#86efac" : sim >= 40 ? "#fde047" : "#fca5a5";
        html += "<div style='font-size:12px;margin-top:4px;color:" + col + "'><b>Frame " + ["0%", "50%", "97%"][k] + ":</b> " + (sim == null ? "n/d" : sim + "% das palavras do rótulo") + "<br><span style='color:#94a3b8'>" + t.replace(/</g, "&lt;").slice(0, 160) + "</span></div>";
      });
      c.insertAdjacentHTML("beforeend", html);
      log("  OCR concluído. Compare visualmente: OCR por IA é indicativo, a decisão é a inspeção humana.");
    } catch (e) { log("  OCR indisponível: " + e.message); }
  }

  // ---------------------------------------------------------------- testes
  function precheck(n) { // barra ANTES de gastar: o servidor também bloqueia, mas só depois dos passos baratos
    var hand = q("nxHmHand").value, vid = q("nxHmVid").value;
    if (n === 1 && hand === "nbp") throw new Error("Nano Banana Pro (~$0,15) + restante do Teste 01 (~$0,41) excede o teto de US$ 0,50. Use FLUX 2 Edit, ou ajuste HOMOLOG_PRICES_JSON se o preço real for menor.");
    if ((n === 1 || n === 2) && vid === "kling3") throw new Error("Kling 3.0 (5s ~$0,70) excede o teto do Teste " + n + " (US$ " + CAPS[n].toFixed(2) + "). Use Kling 2.6, ou ajuste HOMOLOG_PRICES_JSON com o preço real (algumas fontes citam $0,112/s sem áudio).");
  }
  async function test1() {
    precheck(1);
    var run = await startRun(1);
    var photo = await sourcePhoto();
    showImg("Foto original (achatada, opaca)", photo);
    var hand = await step(run, "t1_hand", { engine: q("nxHmHand").value, imageUrl: photo }, "T1.1 remover APENAS mão/dedos (" + q("nxHmHand").value + ")");
    showImg("Sem mão/dedos", hand.imageUrl);
    var cut = await step(run, "t1_cutout", { imageUrl: hand.imageUrl }, "T1.2 recorte alfa (birefnet)");
    var cutData = await blobToDataUrl(await urlToBlob(cut.imageUrl));
    showImg("Hero PNG (alfa)", cutData, true);
    var bg = await step(run, "t1_bg", {}, "T1.3 estúdio fotorrealista vazio (FLUX pro T2I, sem produto)");
    var bgBlob = await urlToBlob(bg.imageUrl);
    var composed = await compose(bgBlob, cutData, 0.46, 0.66);
    showImg("Composição estúdio (frame inicial)", composed);
    var vid = await step(run, "t1_video", { engine: q("nxHmVid").value, imageUrl: composed }, "T1.4 vídeo 5s órbita leve + luz (" + q("nxHmVid").value + ")");
    var vBlob = await urlToBlob(vid.videoUrl);
    showVideo("T1 — MP4", URL.createObjectURL(vBlob));
    S.t1 = { cutoutDataUrl: cutData, composedDataUrl: composed, videoUrl: vid.videoUrl, photoDataUrl: photo };
    await ocrCheck(run, photo, vBlob);
    log("✅ TESTE 01 concluído. Inspecione: dedo/unha removidos, rótulo legível e idêntico, órbita sem deformar. Gasto final US$ " + run.spent.toFixed(2));
  }
  async function test2() {
    precheck(2);
    var run = await startRun(2);
    var fr = await step(run, "t2_frame", {}, "T2.1 frame inicial fotorrealista (T2I puro — NENHUMA foto do produto é enviada)");
    showImg("Frame inicial", fr.imageUrl);
    var vid = await step(run, "t2_video", { engine: q("nxHmVid").value, imageUrl: fr.imageUrl }, "T2.2 vídeo 5s tracking real (" + q("nxHmVid").value + ")");
    var vBlob = await urlToBlob(vid.videoUrl);
    showVideo("T2 — MP4", URL.createObjectURL(vBlob));
    S.t2 = { frameUrl: fr.imageUrl, videoUrl: vid.videoUrl };
    log("✅ TESTE 02 concluído. Inspecione: anatomia, 5 dedos, movimento contínuo, tracking e profundidade. Gasto final US$ " + run.spent.toFixed(2));
  }
  async function test3() {
    if (!S.t1 || !S.t1.cutoutDataUrl) throw new Error("Rode o TESTE 01 antes: o Teste 03 usa o Hero PNG limpo (alfa) gerado nele.");
    var run = await startRun(3);
    var a = await step(run, "t3_start", {}, "T3.1 quadro inicial (ação/energia, T2I puro)");
    showImg("Quadro inicial", a.imageUrl);
    var stage = await step(run, "t3_stage", {}, "T3.2 palco metálico vazio com holofotes (T2I puro)");
    var stageBlob = await urlToBlob(stage.imageUrl);
    var endFrame = await compose(stageBlob, S.t1.cutoutDataUrl, 0.40, 0.72);
    showImg("Quadro final (palco + Hero PNG do Teste 01)", endFrame);
    var vid = await step(run, "t3_video", { engine: q("nxHmFlf").value, firstFrameUrl: a.imageUrl, lastFrameUrl: endFrame }, "T3.3 first-last-frame (" + q("nxHmFlf").value + ")");
    var vBlob = await urlToBlob(vid.videoUrl);
    showVideo("T3 — MP4", URL.createObjectURL(vBlob));
    S.t3 = { videoUrl: vid.videoUrl };
    if (S.t1.photoDataUrl) await ocrCheck(run, S.t1.photoDataUrl, vBlob);
    log("✅ TESTE 03 concluído. Inspecione: elo entre cenários, partículas/luz sem flicker, rótulo do Hero intacto no final. Gasto final US$ " + run.spent.toFixed(2));
  }
  async function runTest(n) {
    if (running) return;
    setRunning(true); ctrl = new AbortController();
    q("nxHmLog").textContent = ""; q("nxHmOut").innerHTML = "";
    try { await (n === 1 ? test1() : n === 2 ? test2() : test3()); }
    catch (e) {
      var m = String(e && e.message || e);
      if (e && e.code === "HOMOLOG_CAP") log("🛑 TETO DE CUSTO: " + m);
      else log("❌ " + (e && e.code ? "[" + e.code + "] " : "") + m);
    } finally { setRunning(false); ctrl = null; }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
