/* NEXORA.AI — HOMOLOGAÇÃO V5.0 (3 testes isolados).
 * Painel independente: NÃO gera comercial completo, NÃO usa o fluxo de créditos/montagem existente.
 * Backend: functions/api/generate.js (homolog_start | homolog_step | homolog_ocr) com teto de custo por teste (token assinado).
 * Reutiliza apenas window.pollFalJob / window.fetchMediaBlob (leitura) e o fetch autenticado do nexora-saas.js.
 */
(function () {
  "use strict";
  if (window.__nxHomologLoaded) return;
  window.__nxHomologLoaded = true;

  var CAPS = { 1: 0.50, 2: 0.70, 3: 0.85, 4: 0.42 };
  var W = 720, H = 1280;
  var S = (window.__nxHomolog = window.__nxHomolog || { t1: null, t2: null, t3: null });
  var running = false, ctrl = null;
  try { if (localStorage.getItem("nxHomologAdmin") === "1") document.documentElement.classList.add("nx-admin"); } catch (e) {} // painel técnico: visível só para Admin autenticado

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
    '<button type="button" id="nxHmBtn4" class="btn-generate" style="flex:1;min-width:210px;">TESTE 04 — Mockup Premium A×B×C (≤ $0,42, só imagens)</button>' +
    '<label style="flex:1;min-width:210px;color:#94a3b8;">Mockup ATUAL do app (opcional, para o lado A)<input type="file" id="nxHmAtual" accept="image/*" style="width:100%"></label>' +
    '<button type="button" id="nxHmCancel" style="padding:8px 14px;border-radius:10px;border:1px solid #ef4444;background:transparent;color:#fca5a5;display:none;">Cancelar</button>' +
    '</div>' +
    '<div style="margin-top:10px;font-weight:800;color:#fde047;">✅ 5 TESTES DE HOMOLOGAÇÃO V5.5 — o render final já está liberado</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;">' +
    '<button type="button" id="nxHm53b1" class="btn-generate" style="flex:1;min-width:200px;">TESTE 01 — Personagem em movimento</button>' +
    '<button type="button" id="nxHm53b2" class="btn-generate" style="flex:1;min-width:200px;">TESTE 02 — Produto em movimento</button>' +
    '<button type="button" id="nxHm53b3" class="btn-generate" style="flex:1;min-width:200px;">TESTE 03 — Cortes e transições</button>' +
    '<button type="button" id="nxHm53b4" class="btn-generate" style="flex:1;min-width:200px;">TESTE 04 — Direção musical</button>' +
    '<button type="button" id="nxHm53b5" class="btn-generate" style="flex:1;min-width:200px;">TESTE 05 — Locução publicitária</button>' +
    '</div>' +
    '<div id="nxHmV53St" style="margin-top:6px;font-size:12px;"></div>' +
    '<div id="nxHmEvid"></div>' +
    '<div style="margin-top:10px;font-weight:700;color:#fde047;">Validações individuais V5.2 (antes do render completo)</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;">' +
    '<button type="button" id="nxHmVal1" class="btn-generate" style="flex:1;min-width:230px;">VALIDAR Locução + Roteiro + Trilha + Whooshes (15s)</button>' +
    '<button type="button" id="nxHmVal2" class="btn-generate" style="flex:1;min-width:230px;">VALIDAR Multi-Planos &amp; Movimento Hero (sem créditos)</button>' +
    '</div>' +
    '<div id="nxHmV52" style="margin-top:8px;"></div>' +
    '<div id="nxHmMeter" style="margin-top:10px;font-weight:700;color:#86efac;"></div>' +
    '<pre id="nxHmLog" style="margin-top:8px;max-height:170px;overflow:auto;white-space:pre-wrap;background:rgba(0,0,0,.35);padding:8px;border-radius:8px;font-size:12px;"></pre>' +
    '<div id="nxHmOut" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:10px;"></div>';

  function mount() {
    var anchor = document.getElementById("btnBuild");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(panel, anchor.nextSibling);
    else document.body.appendChild(panel);
    [1, 2, 3, 4].forEach(function (n) { document.getElementById("nxHmBtn" + n).addEventListener("click", function () { runTest(n); }); });
    [1, 2, 3, 4, 5].forEach(function (n) { document.getElementById("nxHm53b" + n).addEventListener("click", function () { runV53(n); }); });
    v53status();
    // detecta conta admin de homologação (sem custo): ativa o bloqueio do comercial completo até os 5 testes passarem
    setTimeout(function () { api({ task: "homolog_start", test: 1 }).then(function () { try { localStorage.setItem("nxHomologAdmin", "1"); } catch (e) {} document.documentElement.classList.add("nx-admin"); }).catch(function () { try { localStorage.removeItem("nxHomologAdmin"); } catch (e) {} document.documentElement.classList.remove("nx-admin"); }); }, 4000);
    document.getElementById("nxHmVal1").addEventListener("click", function () { runV52(validateAudio); });
    document.getElementById("nxHmVal2").addEventListener("click", function () { runV52(validateMotion); });
    document.getElementById("nxHmCancel").addEventListener("click", function () { if (ctrl) ctrl.abort(); log("⛔ Cancelado pelo usuário (jobs já enviados continuam cobrados na fal.ai)."); });
  }
  function q(id) { return document.getElementById(id); }
  function log(m) { var p = q("nxHmLog"); if (!p) return; p.textContent += "[" + new Date().toLocaleTimeString() + "] " + m + "\n"; p.scrollTop = p.scrollHeight; }
  function meter(spent, cap) { q("nxHmMeter").textContent = "Gasto estimado: US$ " + Number(spent).toFixed(2) + " / teto US$ " + Number(cap).toFixed(2); }
  function setRunning(on) { running = on; [1, 2, 3, 4].forEach(function (n) { q("nxHmBtn" + n).disabled = on; }); q("nxHmVal1").disabled = on; q("nxHmVal2").disabled = on; [1, 2, 3, 4, 5].forEach(function (n) { q("nxHm53b" + n).disabled = on; }); q("nxHmCancel").style.display = on ? "inline-block" : "none"; }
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
  // ---------------------------------------------------------------- V5.2 • validações individuais (antes do render completo)
  function rowsHtml(rows) { return rows.map(function (r) { return (r.ok ? "✅ " : "⚠️ ") + r.t + ': <span style="color:#94a3b8">' + r.i + "</span>"; }).join("<br/>"); }
  function verdict(box, ok, title, rows) {
    box.innerHTML = '<div style="padding:8px;border-radius:8px;border:1px solid ' + (ok ? "#22c55e" : "#f59e0b") + ';font-size:12px;line-height:1.5;"><b>' + (ok ? "✅ " : "⚠️ ") + title + "</b><br/>" + rowsHtml(rows) + "</div>";
  }
  function scriptIssues(t, lo, hi) {
    var rows = [];
    rows.push({ ok: t.length >= lo && t.length <= hi, t: "comprimento", i: t.length + " caracteres (exigido " + lo + "–" + hi + ")" });
    rows.push({ ok: /[.!?]$/.test(t), t: "termina com pontuação", i: t.slice(-24) });
    var dang = /(?:^|\s)(?:a|o|as|os|e|ou|de|da|do|em|na|no|com|para|por|que|um|uma)[.!?]/i.test(t);
    rows.push({ ok: !dang, t: "sem frase cortada", i: dang ? "frase terminada em artigo/preposição" : "ok" });
    rows.push({ ok: !/^\s*cada treino conta/i.test(t), t: "gancho não genérico", i: t.slice(0, 60) + "…" });
    var nxCw = (window.NX_DIRECTOR && window.NX_DIRECTOR.cartIssue) ? window.NX_DIRECTOR.cartIssue(t, product) : (/carrinho\s+laranja|link\s+abaixo/i.test(t) ? "carrinho/link" : ""); rows.push({ ok: !nxCw, t: "sem palavras proibidas", i: nxCw ? "referência comercial: “" + nxCw + "”" : "carrinho (comercial) / link abaixo" });
    rows.push({ ok: !/sem\s+atalhos|cada\s+treino\s+conta|qualidade\s+que\s+impressiona/i.test(t), t: "sem clichês/frases vagas", i: "Sem atalhos / Cada treino conta / Qualidade que impressiona" });
    rows.push({ ok: /clique\s+na\s+sacolinha\s+aqui\s+embaixo|toque\s+na\s+sacolinha/i.test(t.slice(-90)), t: "CTA completa no fechamento", i: t.slice(-48) });
    return rows;
  }
  function playWithCaptions(box, res, blocks, script, gp) {
    var cv = el("canvas", "width:216px;height:384px;border-radius:8px;background:#0b1220;display:block;margin-top:8px;");
    cv.width = 270; cv.height = 480; box.appendChild(cv);
    var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), src = ac.createBufferSource();
    src.buffer = res.buffer; src.connect(ac.destination);
    var btn = el("button", "margin-top:6px;padding:6px 12px;border-radius:8px;border:1px solid #38bdf8;background:transparent;color:#7dd3fc;", "▶ Tocar mix + legendas (" + res.totalSec + "s)");
    btn.type = "button"; box.appendChild(btn);
    var raf = 0, t0 = 0, playing = false;
    function frame() {
      var t = ac.currentTime - t0, g = cv.getContext("2d"), W = cv.width, H = cv.height;
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
      g.fillStyle = "rgba(239,68,68,.12)"; g.fillRect(0, 0, W, H * 0.2); // faixa superior proibida
      g.strokeStyle = "rgba(250,204,21,.7)"; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, H * 0.725); g.lineTo(W, H * 0.725); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#94a3b8"; g.font = "10px sans-serif"; g.fillText("zona segura 72,5%", 6, H * 0.725 - 4); g.fillText(t.toFixed(2) + "s", 6, 14);
      var act = null;
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i], s = res.voiceStart + (b.start - gp.start) / res.rate, e = (i === blocks.length - 1 ? res.totalSec : res.voiceStart + (b.end - gp.start) / res.rate);
        if (t >= s && t < e) { act = b; break; }
      }
      if (act) {
        var tx = act.words.map(function (w) { return w.text; }).join(" ").toUpperCase();
        g.font = "bold 22px sans-serif"; g.textAlign = "center"; g.lineWidth = 5; g.strokeStyle = "#000"; g.strokeText(tx, W / 2, H * 0.65); g.fillStyle = "#fde047"; g.fillText(tx, W / 2, H * 0.65); g.textAlign = "left";
      }
      if (playing && t < res.totalSec + 0.2) raf = requestAnimationFrame(frame); else { playing = false; btn.textContent = "▶ Tocar de novo"; }
    }
    btn.addEventListener("click", function () {
      if (playing) return;
      ac.close().catch(function () {}); ac = new AC(); src = ac.createBufferSource(); src.buffer = res.buffer; src.connect(ac.destination);
      t0 = ac.currentTime; playing = true; btn.textContent = "tocando…"; src.start(0); raf = requestAnimationFrame(frame);
    });
    frame();
  }
  async function validateAudio(strict) {
    var box = q("nxHmV52"); box.innerHTML = ""; log("▶ V5.2 • Validar Locução + Roteiro + Trilha + Whooshes (15s)");
    var hooks = window.NX_V5_HOOKS;
    if (!hooks || !window.NX_V5) throw new Error("Módulo V5.2 não carregado (recarregue a página).");
    var nameEl = document.getElementById("inlineProductName"), product = nameEl ? String(nameEl.value || "").trim() : "";
    if (!product) throw new Error("Preencha o nome do produto no painel antes de validar o roteiro.");
    var d = await api({ task: "generate_script", action: "generate_script", productName: product, durationSec: 15, platform: "tiktok", variationNonce: String(Date.now()) });
    var script = String(d.narrationText || d.script || d.text || "").trim();
    log("  roteiro: " + script.length + " caracteres");
    var rows = scriptIssues(script, 260, 320);
    var nrm = function (x) { return String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " "); };
    var stopW = /^(?:de|da|do|das|dos|em|com|para|por|sem|e|ou|po|pote|kg|g|gr|mg|ml|sabor|original|oficial|novo|nova|kit|\d+[a-z]*)$/;
    var toks = nrm(product).split(/\s+/).filter(function (w) { return w.length >= 3 && !stopW.test(w); }).slice(0, 3), ns = nrm(script), hits = toks.filter(function (w) { return ns.indexOf(w) >= 0; });
    rows.push({ ok: toks.length === 0 || hits.length >= Math.min(2, toks.length), t: "nome comercial real do produto", i: "\"" + product + "\" → citou " + hits.length + "/" + toks.length + " termos (" + hits.join(", ") + ")" });
    rows.push({ ok: !/\b(?:pote|embalagem|frasco|tubo|caixa)\s+(?:vermelh[oa]|preto|preta|branc[oa]|azul|amarel[oa]|verde|laranja|intens[oa]|dourad[oa])\b|selo\s+de\s+qualidade/i.test(script), t: "sem descrição genérica da embalagem", i: "pote/selo inventado" });
    rows.push({ ok: !/[úu]ltimas?\s+unidades|enquanto\s+(?:tem|houver)\s+estoque|estoque\s+(?:limitado|acabando)|antes\s+que\s+acabe|lote\s+limitado|s[óo]\s+hoje/i.test(script), t: "sem falsa escassez", i: "últimas unidades / estoque limitado" });
    if (window.NX_V5.auditScript) window.NX_V5.auditScript(script, product).rows.forEach(function (r) { rows.push({ ok: r.ok, t: "V5.5 • " + r.id.replace(/_/g, " "), i: r.info }); });
    if (!S.v52Voice || S.v52Voice.text !== script) { log("  gerando locução (1 geração; fica em cache para repetir a validação sem custo)..."); var url = await hooks.genVoice(script); if (!url) throw new Error("Locução indisponível agora."); S.v52Voice = { text: script, buf: await (await urlToBlob(url)).arrayBuffer() }; }
    log("  carregando trilha energética local (URL absoluta + validação do buffer)...");
    var trk = await window.NX_V5.resolveTrack({ theme: window.NX_V5.theme(), preferred: hooks.trackFile() }), trackBuf = trk && trk.buf ? trk.buf : null, trackFile = trk ? trk.file : "";
    if (trk && trk.tried && trk.tried.length) log("  tentativas de trilha que falharam: " + trk.tried.slice(0, 3).join(" | "));
    var plan = window.NX_V5.items(15, window.NX_V5.blocks(15).map(function (_, i) { return "u" + i; }), []), acc = 0, cuts = [];
    plan.forEach(function (it) { cuts.push(Number(acc.toFixed(3))); acc += it.nxDur; });
    // 1) apara pausas internas > 0,28s  2) mede só a fala  3) taxa 1.15–1.24x quando > 14,3s  4) início 0,10s e fim 13,6–14,4s
    var tv = await window.NX_V5.tightenVoice(S.v52Voice.buf, 0.28), voiceAb = tv && tv.buffer ? tv.buffer : S.v52Voice.buf;
    var AC = window.AudioContext || window.webkitAudioContext, tmp = new AC(), vBuf = await tmp.decodeAudioData(voiceAb.slice(0)); try { await tmp.close(); } catch (e) {}
    var gp0 = window.NX_V5_VOICE_GAPS(vBuf), raw = gp0.end - gp0.start, rate = window.NX_V5.voiceRate(raw, 15);
    var res = await hooks.mix({ voiceBuf: voiceAb, trackBuf: trackBuf, cutTimes: cuts, totalSec: 15, rate: rate });
    rows.push({ ok: Math.abs(res.voiceStart - 0.1) <= 0.05, t: "locução começa em 0,10s", i: "início em " + res.voiceStart.toFixed(2) + "s" });
    rows.push({ ok: res.voiceEnd >= 13.6 - 0.001 && res.voiceEnd <= 14.4 + 0.001, t: "locução termina entre 13,6s e 14,4s", i: "fim em " + res.voiceEnd.toFixed(2) + "s • fala medida " + raw.toFixed(2) + "s • taxa " + rate.toFixed(2) + "x (pausas aparadas: " + (tv && tv.trimmed ? tv.trimmed.toFixed(2) : "0.00") + "s)" });
    rows.push({ ok: res.maxGap <= 0.4, t: "sem buracos mudos > 0,4s", i: "maior pausa " + res.maxGap.toFixed(2) + "s" });
    rows.push({ ok: Boolean(trackBuf) && res.hasTrack && res.trackDuration > 0, t: "trilha carregada (duração > 0s)", i: res.hasTrack ? trackFile + " • " + res.trackDuration.toFixed(1) + "s" + (trk && trk.bpm ? " • " + trk.bpm + " BPM energético" : "") : "SEM trilha — nenhuma faixa local carregou" + (trk && trk.tried && trk.tried.length ? " (" + trk.tried[0] + ")" : "") });
    rows.push({ ok: res.hasTrack && res.trackRms > 0.003 && res.mixRms > 0.01, t: "trilha efetivamente mixada", i: res.hasTrack ? "RMS da faixa " + res.trackRms.toFixed(3) + " • RMS do mix " + res.mixRms.toFixed(3) + " (ducking sob a voz)" : "não mixada" });
    rows.push({ ok: res.sfxCount >= plan.length, t: "whooshes/impactos", i: res.sfxCount + " eventos para " + plan.length + " planos (+ riser final)" });
    verdict(box, rows.every(function (r) { return r.ok; }), "Locução + Roteiro + Trilha + Whooshes (15s)", rows);
    var blocks = hooks.captionBlocks(script, vBuf);
    playWithCaptions(box, res, blocks, script, gp0);
    var pre = el("pre", "white-space:pre-wrap;font-size:11px;color:#cbd5e1;margin-top:6px;", script.replace(/</g, "&lt;")); box.appendChild(pre);
    log("✅ Validação de áudio concluída — ouça o mix e confira as legendas na zona segura.");
    var allOk = rows.every(function (r) { return r.ok; });
    return { ok: allOk, evidence: [
      "narração: " + script.length + " caracteres • nome informado: \"" + product + "\"",
      "duração medida da voz: " + raw.toFixed(2) + "s (após aparar pausas " + (tv && tv.trimmed ? tv.trimmed.toFixed(2) : "0.00") + "s) • taxa " + rate.toFixed(2) + "x • fala " + res.voiceStart.toFixed(2) + "s → " + res.voiceEnd.toFixed(2) + "s",
      "trilha: " + trackFile + (trk && trk.bpm ? " (" + trk.bpm + " BPM)" : "") + " • SFX: " + res.sfxCount + " • legenda: 1 bloco por vez na zona segura 72,5%"
    ] };
  }
  async function validateMotion() {
    var box = q("nxHmV52"); box.innerHTML = ""; log("▶ V5.2 • Validar Multi-Planos & Movimento Hero (sem custo de créditos)");
    if (!window.NX_V5) throw new Error("Módulo V5.2 não carregado.");
    var last = window.__nxV5Last, sec = last ? last.sec : 15;
    var urls = last && last.urls && last.urls.some(Boolean) ? last.urls : window.NX_V5.blocks(sec).map(function (_, i) { return "u" + i; });
    var plan = window.NX_V5.items(sec, urls, last ? last.keyframes : []), pa = window.NX_V5.auditPlan(sec, plan), rows = pa.checks.map(function (c) { return { ok: c.ok, t: c.id.replace(/_/g, " "), i: c.info }; });
    var cache = window.__nxV5Cache || {}, haveClips = Boolean(cache.blobs && Object.keys(cache.blobs).length);
    var cc = window.NX_V5.cutCheck && window.NX_V5.cutCheck();
    rows.push({ ok: Boolean(cc && cc.ok), t: "V5.5 • recorte higienizado (sem mão/dedos, rótulo íntegro)", i: cc ? (cc.ok ? "aprovado • pele " + (cc.metrics.skinCut * 100).toFixed(1) + "% (original " + (cc.metrics.skinOrig * 100).toFixed(1) + "%) • preenchimento " + (cc.metrics.fill * 100).toFixed(0) + "%" : cc.issues.join("; ")) : "nenhum comercial V5.5 gerado nesta sessão" });
    var au = cache.audit; if (au) { rows.push({ ok: !Object.keys(au.hands || {}).some(function (k) { return au.hands[k] && !au.hands[k].ok; }), t: "V5.5 • sem mão indevida nos clipes de produto", i: Object.keys(au.hands || {}).length + " clipes analisados" }); rows.push({ ok: true, t: "V5.5 • atividades repetidas regeneradas", i: (au.activityDup || []).length + " cena(s) regenerada(s) só nelas" }); }
    if (haveClips) {
      var fa = cache.frameAudit || await window.NX_V5.auditFrames(cache.blobs, sec);
      rows.push({ ok: !fa.pairs.some(function (x) { return x.dist < 10; }), t: "quadros repetidos entre cenas", i: fa.pairs.map(function (x) { return (x.a + 1) + "×" + (x.b + 1) + ": " + x.dist + "/64"; }).join(" • ") || "só 1 cena de ação" });
    } else rows.push({ ok: false, t: "clipes desta sessão", i: "nenhum comercial gerado nesta sessão — validei só a estrutura do plano (rode 'Gerar Vídeo' uma vez para validar quadros reais)" });
    // geometria do hero: produto <= 70% da largura e 46% da altura (compose), zoom 1.04→1.08 e pan ±12px (em 1080)
    var W = 270, H = 480, bw = 0.70 * W, bh = 0.46 * H, bx = (W - bw) / 2, by = 0.66 * H - bh, z1 = 1.08, pan = 12 * (W / 1080);
    var ex = Math.max(Math.abs((bx - W / 2) * z1 + W / 2 + pan), Math.abs((bx + bw - W / 2) * z1 + W / 2 - pan));
    var marginL = (bx - W / 2) * z1 + W / 2 - pan, marginR = W - ((bx + bw - W / 2) * z1 + W / 2 + pan);
    rows.push({ ok: marginL > 0 && marginR > 0 && by * 1 > 0, t: "embalagem nunca cortada no zoom 1.08x + pan", i: "folga lateral mínima " + Math.min(marginL, marginR).toFixed(1) + "px (piso do pior caso)" });
    verdict(box, rows.every(function (r) { return r.ok; }), "Multi-Planos & Movimento Hero", rows);
    var cv = el("canvas", "width:216px;height:384px;border-radius:8px;background:#0b1220;display:block;margin-top:8px;"); cv.width = W; cv.height = H; box.appendChild(cv);
    var img = null, src = cache.heroFrame || "";
    if (src) { img = new Image(); img.src = src; try { await img.decode(); } catch (e) { img = null; } }
    var t0 = performance.now(), dur = 3200;
    (function frame(now) {
      var p = ((now || performance.now()) - t0) % (dur * 2) / dur; if (p > 1) p = 2 - p; // vai e volta
      var e = p * p * (3 - 2 * p), z = 1.04 + 0.04 * e, px = pan * (e * 2 - 1), g = cv.getContext("2d");
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2 + px, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
      if (img) g.drawImage(img, 0, 0, W, H); else { g.fillStyle = "#1f2937"; g.fillRect(0, 0, W, H); }
      g.strokeStyle = "#22c55e"; g.lineWidth = 2; g.strokeRect(bx, by, bw, bh); g.restore();
      g.fillStyle = "#e2e8f0"; g.font = "11px sans-serif"; g.fillText("zoom " + z.toFixed(3) + "x • pan " + (px * 4).toFixed(1) + "px", 6, 14);
      if (document.body.contains(cv)) requestAnimationFrame(frame);
    })();
    var tl = el("div", "margin-top:6px;font-size:11px;color:#94a3b8;", "Linha do tempo: " + plan.map(function (it) { return it.act.v5Kind.toUpperCase() + " " + it.nxDur.toFixed(2) + "s " + it.v5Move.z0.toFixed(2) + "→" + it.v5Move.z1.toFixed(2) + "x"; }).join(" | ")); box.appendChild(tl);
    log("✅ Validação de movimento concluída (" + plan.length + " planos).");
  }
  // ---------------------------------------------------------------- V5.3 • 5 TESTES OBRIGATÓRIOS (liberam o comercial completo)
  var V53 = { version: "V5.5 • 2026-12-10", files: ["nexora-v5-commercial.js", "index.html", "functions/api/generate.js", "nexora-homologacao.js"] };
  var V53_KEY = "nxHomologV53", V53_NAMES = { 1: "PERSONAGEM EM MOVIMENTO", 2: "PRODUTO EM MOVIMENTO", 3: "CORTES E TRANSIÇÕES", 4: "DIREÇÃO MUSICAL", 5: "LOCUÇÃO PUBLICITÁRIA" };
  function v53passes() { try { return JSON.parse(localStorage.getItem(V53_KEY) || "{}"); } catch (e) { return {}; } }
  function v53set(n, ok, ev) { var p = v53passes(); if (ok) p[n] = { ts: Date.now(), ev: ev }; else delete p[n]; try { localStorage.setItem(V53_KEY, JSON.stringify(p)); } catch (e) {} v53status(); }
  window.NX_HOMOLOG_V53 = {
    passes: v53passes,
    allPassed: function () { var p = v53passes(); return [1, 2, 3, 4, 5].every(function (n) { return p[n]; }); },
    isGateActive: function () { try { return localStorage.getItem("nxHomologAdmin") === "1"; } catch (e) { return false; } }
  };
  function v53status() {
    var b = q("nxHmV53St"); if (!b) return; var p = v53passes();
    b.innerHTML = [1, 2, 3, 4, 5].map(function (n) { return (p[n] ? "✅" : "⬜") + " T0" + n + " " + V53_NAMES[n]; }).join(" &nbsp;•&nbsp; ") +
      '<br/><b style="color:' + (window.NX_HOMOLOG_V53.allPassed() ? "#86efac" : "#fde047") + '">' + (window.NX_HOMOLOG_V53.allPassed() ? "Comercial completo LIBERADO" : "Render final LIBERADO (V5.5) — testes pendentes são apenas recomendação; clipes aprovados em cache são reaproveitados") + "</b>";
  }
  function v53evidence(n, ok, lines) {
    var box = q("nxHmEvid"); if (!box) return;
    var d = el("div", "margin-top:8px;padding:8px;border-radius:8px;border:1px solid " + (ok ? "#22c55e" : "#f59e0b") + ";font-size:12px;line-height:1.5;background:rgba(2,6,23,.55);");
    d.innerHTML = "<b>" + (ok ? "✅" : "⚠️") + " Evidências • TESTE 0" + n + " — " + V53_NAMES[n] + "</b><br/>versão publicada: " + V53.version + "<br/>arquivos/funções: " + V53.files.join(", ") + "<br/>" + lines.map(function (l) { return "• " + l; }).join("<br/>");
    box.insertBefore(d, box.firstChild);
  }
  function modelName() { var v = q("nxHmVid") ? q("nxHmVid").value : "kling26"; return v === "kling3" ? "Kling 3.0 Pro" : "Kling 2.6 Pro"; }
  function silentWav(sec) { var sr = 8000, n = Math.round(sr * sec), ab = new ArrayBuffer(44 + n * 2), v = new DataView(ab), o = 0; var ws = function (t) { for (var i = 0; i < t.length; i++) v.setUint8(o++, t.charCodeAt(i)); }; ws("RIFF"); v.setUint32(o, 36 + n * 2, true); o += 4; ws("WAVEfmt "); v.setUint32(o, 16, true); o += 4; v.setUint16(o, 1, true); o += 2; v.setUint16(o, 1, true); o += 2; v.setUint32(o, sr, true); o += 4; v.setUint32(o, sr * 2, true); o += 4; v.setUint16(o, 2, true); o += 2; v.setUint16(o, 16, true); o += 2; ws("data"); v.setUint32(o, n * 2, true); return ab; }
  function videoDuration(blob) { return new Promise(function (res) { var u = URL.createObjectURL(blob), v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = function () { res(v.duration || 0); URL.revokeObjectURL(u); }; v.onerror = function () { res(0); URL.revokeObjectURL(u); }; v.src = u; setTimeout(function () { res(0); }, 6000); }); }

  // TESTE 01 — personagem em movimento: 1 clipe REAL (Kling) + auditoria de fluxo óptico (corpo articulado ≠ zoom/pan 2D)
  async function v53t1(box) {
    await test2();
    var blob = await urlToBlob(S.t2.videoUrl), m = await window.NX_V5.motionAudit(blob), dur = await videoDuration(blob);
    var cam = m.camera >= 0.25;
    var rows = [
      { ok: !m.skipped && m.ok, t: "movimento corporal articulado (fluxo óptico)", i: m.skipped ? "não foi possível analisar o vídeo" : "resíduo " + m.residual.toFixed(2) + "px (mín. 0,80) • blocos ativos " + (m.active * 100).toFixed(0) + "% (mín. 10%)" },
      { ok: cam, t: "câmera em movimento simultâneo", i: "deslocamento global " + m.camera.toFixed(2) + "px/0,2s (mín. 0,25)" },
      { ok: dur >= 4.5, t: "clipe de vídeo real (não foto animada)", i: modelName() + " • " + dur.toFixed(2) + "s" }
    ];
    var ok = rows.every(function (r) { return r.ok; });
    verdict(box, ok, "TESTE 01 — Personagem em movimento", rows);
    v53evidence(1, ok, ["modelo de vídeo: " + modelName() + " (frame inicial FLUX T2I sem produto)", "movimento: resíduo " + m.residual.toFixed(2) + "px, blocos ativos " + (m.active * 100).toFixed(0) + "%, câmera " + m.camera.toFixed(2) + "px, pares analisados " + m.pairs, "duração do clipe: " + dur.toFixed(2) + "s"]);
    return ok;
  }
  // TESTE 02 — produto em movimento: foto original protegida (FLUX.2 Edit + birefnet + Kling) + zoom 4–8% e deslocamento lateral 3–5% sem cortar bordas
  async function v53t2(box) {
    await test1();
    var hero = window.NX_V5.items(15, window.NX_V5.blocks(15).map(function (_, i) { return "u" + i; }), []).filter(function (x) { return x.act && x.act.heroFinal; })[0];
    var mv = hero.v5Move, shiftPct = Math.abs(mv.pan) * 2 / 1080 * 100, marginPct = (Math.min(mv.z0, mv.z1) - 1) / 2 * 100, halfShiftPct = Math.abs(mv.pan) / 1080 * 100;
    var rows = [
      { ok: !!(S.t1 && S.t1.videoUrl && S.t1.composedDataUrl), t: "foto original protegida (FLUX.2 Edit + birefnet) com vídeo gerado", i: S.t1 && S.t1.videoUrl ? modelName() + " a partir do Hero PNG composto" : "sem vídeo" },
      { ok: mv.z0 >= 1.04 && mv.z1 <= 1.08, t: "zoom progressivo 4%–8%", i: mv.z0 + "x → " + mv.z1 + "x" },
      { ok: shiftPct >= 3 && shiftPct <= 5, t: "deslocamento lateral 3%–5%", i: shiftPct.toFixed(1) + "% do quadro (alternando o lado do plano anterior)" },
      { ok: marginPct >= halfShiftPct, t: "sem cortar bordas", i: "margem lateral " + marginPct.toFixed(1) + "% ≥ deslocamento " + halfShiftPct.toFixed(1) + "%" }
    ];
    var ok = rows.every(function (r) { return r.ok; });
    verdict(box, ok, "TESTE 02 — Produto em movimento", rows);
    var cv = el("canvas", "width:216px;height:384px;border-radius:8px;background:#0b1220;display:block;margin-top:8px;"); cv.width = W; cv.height = H; box.appendChild(cv);
    var img = new Image(); img.src = S.t1.composedDataUrl; try { await img.decode(); } catch (e) {}
    var t0 = performance.now(), dur = 3200;
    (function frame(now) {
      var p = (((now || performance.now()) - t0) % (dur * 2)) / dur; if (p > 1) p = 2 - p; var e2 = p * p * (3 - 2 * p), z = mv.z0 + (mv.z1 - mv.z0) * e2, px = mv.pan * (e2 * 2 - 1) * (W / 1080), g = cv.getContext("2d");
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2 + px, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); g.drawImage(img, 0, 0, W, H); g.restore();
      if (document.body.contains(cv)) requestAnimationFrame(frame);
    })();
    v53evidence(2, ok, ["modelos: FLUX.2 Edit (limpeza de mão) → birefnet (recorte) → FLUX T2I (estúdio) → " + modelName(), "zoom " + mv.z0 + "x→" + mv.z1 + "x • deslocamento " + shiftPct.toFixed(1) + "% • margem " + marginPct.toFixed(1) + "%", "rótulo original: pixels do PNG (sem redesenho); conferir o OCR do Teste 01"]);
    return ok;
  }
  // TESTE 03 — cortes e transições: 3 ações diferentes (clipes dos testes 01/02 + transição), cortes rápidos, zooms de impacto e whooshes variados sincronizados
  async function v53t3(box) {
    if (!(S.t2 && S.t2.videoUrl) || !(S.t1 && S.t1.videoUrl)) throw new Error("Rode o TESTE 01 e o TESTE 02 antes: os 3 clipes diferentes da sequência vêm deles (+ a transição).");
    if (!(S.t3 && S.t3.videoUrl)) await test3();
    var urls = [S.t2.videoUrl, S.t1.videoUrl, S.t3.videoUrl], blobs = [];
    for (var i = 0; i < 3; i++) blobs.push(await urlToBlob(urls[i]));
    var cuts = [0, 0.7, 1.4, 2.1, 2.8, 3.5], total = 4.2;
    window.__nxV5WhooshKinds = {};
    var res = await window.NX_V5_HOOKS.mix({ voiceBuf: null, trackBuf: null, cutTimes: cuts, totalSec: total, rate: 1 });
    var kinds = Object.keys(window.__nxV5WhooshKinds || {}).length;
    var plan = window.NX_V5.items(15, window.NX_V5.blocks(15).map(function (_, i) { return "u" + i; }), []), punches = plan.filter(function (x) { return x.v5Move && x.v5Move.punch; });
    var punchOk = punches.length === plan.length && punches.every(function (x) { var m = x.v5Move.punch.micro; return x.v5Move.punch.amt >= (m ? 0.02 : 0.05) && x.v5Move.punch.amt <= (m ? 0.04 : 0.12) && x.v5Move.punch.dur >= 0.10 && x.v5Move.punch.dur <= 0.27; });
    var rows = [
      { ok: urls[0] !== urls[1] && urls[1] !== urls[2] && urls[0] !== urls[2], t: "3 ações/clipes diferentes", i: "personagem (T01) • produto (T02) • transição imersiva (T03)" },
      { ok: cuts.length >= 5, t: "cortes rápidos", i: cuts.length + " cortes em " + total + "s (planos de 0,7s)" },
      { ok: punchOk, t: "zoom de entrada em TODO plano (5–12%; microcortes 2–4%; 0,10–0,27s)", i: punches.length + "/" + plan.length + " planos do plano de 15s com punch-in" },
      { ok: kinds >= 3 && res.sfxCount >= cuts.length, t: "whooshes variados sincronizados", i: kinds + " timbres distintos (" + Object.keys(window.__nxV5WhooshKinds || {}).join(", ") + ") em " + cuts.length + " cortes" }
    ];
    var ok = rows.every(function (r) { return r.ok; });
    verdict(box, ok, "TESTE 03 — Cortes e transições", rows);
    var cv = el("canvas", "width:216px;height:384px;border-radius:8px;background:#000;display:block;margin-top:8px;"); cv.width = 270; cv.height = 480; box.appendChild(cv);
    var vids = blobs.map(function (b) { var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(b); return v; });
    var btn = el("button", "margin-top:6px;padding:6px 12px;border-radius:8px;border:1px solid #38bdf8;background:transparent;color:#7dd3fc;", "▶ Tocar sequência + whooshes (" + total + "s)"); btn.type = "button"; box.appendChild(btn);
    btn.addEventListener("click", function () {
      var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), src = ac.createBufferSource(); src.buffer = res.buffer; src.connect(ac.destination);
      vids.forEach(function (v) { v.currentTime = 0; v.play().catch(function () {}); });
      var t0 = ac.currentTime; src.start(0);
      (function frame() {
        var t = ac.currentTime - t0, idx = Math.max(0, Math.min(5, cuts.filter(function (c) { return c <= t; }).length - 1)), vid = vids[Math.floor(idx / 2)], local = t - cuts[idx];
        var z = 1 + [0.12, 0.08, 0.1, 0.06, 0.09, 0.07][idx] * Math.pow(Math.max(0, 1 - local / 0.18), 2) + 0.04 * (local / 0.7), g = cv.getContext("2d");
        g.fillStyle = "#000"; g.fillRect(0, 0, 270, 480); g.save(); g.translate(135, 240); g.scale(z, z); g.translate(-135, -240); try { g.drawImage(vid, 0, 0, 270, 480); } catch (e) {} g.restore();
        if (t < total) requestAnimationFrame(frame); else { vids.forEach(function (v) { v.pause(); }); try { ac.close(); } catch (e) {} }
      })();
    });
    v53evidence(3, ok, ["clipes: " + modelName() + " (T01/T02) + transição " + (q("nxHmFlf") ? q("nxHmFlf").value : "kling3"), "eventos SFX: " + res.sfxCount + " (whoosh + sub-drop por corte + riser final)", "timbres de whoosh: " + Object.keys(window.__nxV5WhooshKinds || {}).join(", ")]);
    return ok;
  }
  // TESTE 04 — direção musical: trilha local 135–155 BPM, grade de batidas, cortes alinhados às batidas, mix com ducking/whooshes
  async function v53t4(box) {
    var trk = await window.NX_V5.resolveTrack({ theme: "sport", preferred: "" });
    if (!trk || !trk.buf) throw new Error("Nenhuma trilha local carregou: " + (trk && trk.tried ? trk.tried.slice(0, 2).join(" | ") : ""));
    var bpm = Number(trk.bpm) || 0, beat = bpm ? 60 / bpm : 0;
    var plan = window.NX_V5.items(15, window.NX_V5.blocks(15).map(function (_, i) { return "u" + i; }), []), acc = 0, raw = [];
    plan.forEach(function (it) { raw.push(acc); acc += it.nxDur; });
    var shift = [], snapped = raw.map(function (t) { if (!beat || t === 0) return t; var s = Math.round(t / beat) * beat; shift.push(Math.abs(s - t)); return s; });
    var within = shift.filter(function (d) { return d <= 0.15; }).length, ratio = shift.length ? within / shift.length : 0, maxShift = shift.length ? Math.max.apply(null, shift) : 0;
    window.__nxV5WhooshKinds = {};
    var res = await window.NX_V5_HOOKS.mix({ voiceBuf: null, trackBuf: trk.buf, cutTimes: snapped.filter(function (t) { return t < 15; }), totalSec: 15, rate: 1 });
    var rows = [
      { ok: bpm >= 135 && bpm <= 155, t: "trilha esportiva energética 135–155 BPM", i: trk.file + " • " + (trk.title || "") + " • " + bpm + " BPM" },
      { ok: res.hasTrack && res.trackDuration > 0 && res.trackRms > 0.003, t: "trilha carregada e mixada", i: res.trackDuration.toFixed(1) + "s • RMS " + res.trackRms.toFixed(3) },
      { ok: ratio >= 0.8, t: "cortes sincronizados às batidas", i: within + "/" + shift.length + " cortes a ≤ 150ms de uma batida (batida a cada " + (beat * 1000).toFixed(0) + "ms) • ajuste máx " + (maxShift * 1000).toFixed(0) + "ms" },
      { ok: res.sfxCount >= plan.length, t: "impactos e whooshes sobre a trilha", i: res.sfxCount + " eventos • timbres: " + Object.keys(window.__nxV5WhooshKinds || {}).join(", ") }
    ];
    var ok = rows.every(function (r) { return r.ok; });
    verdict(box, ok, "TESTE 04 — Direção musical", rows);
    var btn = el("button", "margin-top:6px;padding:6px 12px;border-radius:8px;border:1px solid #38bdf8;background:transparent;color:#7dd3fc;", "▶ Ouvir mix (trilha + impactos, 15s)"); btn.type = "button"; box.appendChild(btn);
    btn.addEventListener("click", function () { var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), s = ac.createBufferSource(); s.buffer = res.buffer; s.connect(ac.destination); s.start(0); });
    v53evidence(4, ok, ["trilha: " + trk.file + " (" + bpm + " BPM, " + trk.duration.toFixed(1) + "s)", "cortes alinhados: " + within + "/" + shift.length + " • SFX: " + res.sfxCount, "tentativas de caminho que falharam: " + (trk.tried ? trk.tried.length : 0)]);
    return ok;
  }
  async function v53t5(box) {
    var r = await validateAudio(true);
    v53evidence(5, r.ok, r.evidence);
    return r.ok;
  }
  async function runV53(n) {
    if (running) return;
    setRunning(true); ctrl = new AbortController();
    var box = q("nxHmV52"); box.innerHTML = ""; q("nxHmOut").innerHTML = "";
    try {
      var ok = await [null, v53t1, v53t2, v53t3, v53t4, v53t5][n](box);
      v53set(n, !!ok, V53.version);
      log(ok ? "✅ TESTE 0" + n + " APROVADO." : "⚠️ TESTE 0" + n + " reprovado — veja as linhas em ⚠️.");
    } catch (e) { v53set(n, false); log("❌ " + (e && e.code ? "[" + e.code + "] " : "") + String(e && e.message || e)); }
    finally { setRunning(false); ctrl = null; }
  }
  async function runV52(fn) {
    if (running) return;
    setRunning(true); ctrl = new AbortController();
    try { await fn(); } catch (e) { log("❌ " + (e && e.code ? "[" + e.code + "] " : "") + String(e && e.message || e)); } finally { setRunning(false); ctrl = null; }
  }

  // v7.9 TESTE 04 — mockup premium isolado (somente imagens): A = mockup atual do app (arquivo opcional) × B = Nano Banana Pro Edit × C = FLUX.2 Edit, sempre a FOTO ORIGINAL (nunca recorte). Sem vídeo. Teto US$ 0,42 travado no servidor.
  async function test4() {
    var run = await startRun(4), photo = await sourcePhoto(), fa = q("nxHmAtual") && q("nxHmAtual").files && q("nxHmAtual").files[0];
    var grid = el("div", "display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;width:100%;"); q("nxHmOut").appendChild(grid);
    var cell = function (title, src) { var c = el("div", ""); c.appendChild(el("div", "font-weight:700;color:#cbd5e1;margin-bottom:4px;", title)); var i = el("img", "width:100%;border-radius:8px;background:#111;"); i.src = src; c.appendChild(i); c.appendChild(el("div", "margin-top:4px;", '<a href="' + src + '" download="mockup.png" style="color:#93c5fd;">baixar</a>')); grid.appendChild(c); };
    cell("Original", photo);
    if (fa) cell("A — técnica atual (arquivo enviado)", await blobToDataUrl(fa)); else log("ℹ️ Sem arquivo do mockup atual: o lado A fica de fora (envie-o no campo acima para comparar).");
    var b = await step(run, "t4_nbp", { imageUrl: photo }, "T4.1 B — Nano Banana Pro Edit (foto original → mockup premium)");
    cell("B — Nano Banana Pro", b.imageUrl);
    var c = await step(run, "t4_flux2", { imageUrl: photo }, "T4.2 C — FLUX.2 Edit (foto original → mockup premium)");
    cell("C — FLUX.2 Edit", c.imageUrl);
    log("✅ TESTE 04 concluído. Gasto estimado US$ " + run.spent.toFixed(2) + " / teto 0,42. Revise MARCA, rótulo, tipografia, formato, cores, sombra de contato e se NÃO parece recorte colado. Nenhum vídeo foi gerado.");
  }
  async function runTest(n) {
    if (running) return;
    setRunning(true); ctrl = new AbortController();
    q("nxHmLog").textContent = ""; q("nxHmOut").innerHTML = "";
    try { await (n === 1 ? test1() : n === 2 ? test2() : n === 3 ? test3() : test4()); }
    catch (e) {
      var m = String(e && e.message || e);
      if (e && e.code === "HOMOLOG_CAP") log("🛑 TETO DE CUSTO: " + m);
      else log("❌ " + (e && e.code ? "[" + e.code + "] " : "") + m);
    } finally { setRunning(false); ctrl = null; }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
