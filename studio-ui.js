/* NEXORA CREATIVE STUDIO V1.0 — interface (somente studio.html). Motor de regras: studio-engine.js (window.NXStudio).
 * Composição final SEMPRE com pixels reais do produto (recorte da Biblioteca ou BiRefNet); o fundo gerado nunca substitui o produto.
 * Edição de texto/cores/logo/CTA é local (Canvas) e não chama nenhuma API paga.
 * Cache: IndexedDB "crst_studio" (nome fora do padrão de limpeza de bancos do app principal: nexora/nx/prod/vault). */
(function () {
  "use strict";
  var E = window.NXStudio;
  if (!E) { document.body.insertAdjacentHTML("afterbegin", "<p class='err'>Motor do Studio não carregou (studio-engine.js).</p>"); return; }
  var $ = function (id) { return document.getElementById(id); };
  var API = "/api/cinematic-core/v8"; // NEXORA CINEMATIC CORE V1.0 (padrão protegido, rota exclusiva)
  var HYBRID_ENABLED = false; // motor híbrido reprovado: isolado, nunca automático
  var CORE_PURE = true; // núcleo aprovado: imagem cinematográfica pura, sem texto/CTA/botões/selos

  var st = {
    runId: uuid(), product: null, productSig: "", refDataUrl: "", cutDataUrl: "", cutImg: null, cutAspect: 1,
    logoImg: null, formats: { "9:16": true }, engine: "openai", style: "solido", dirs: [], seed: 0, salt: 0,
    headlineOverride: "", backdrops: {}, boxes: {}, plans: {}, hybrid: {}, hybridHB: {}, quote: null, premiumEnabled: false, sessionUsd: 0, selFmt: "9:16", copyError: "", ctaError: ""
  };

  function uuid() { try { return crypto.randomUUID(); } catch (_) { return "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); } }
  function say(id, text, cls) { var el = $(id); el.textContent = text || ""; el.className = "msg " + (cls || ""); }
  function fmtUsd(x) { return "US$ " + Number(x || 0).toFixed(4).replace(".", ","); }
  function token() {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (/^sb-.*-auth-token$/.test(k)) { try { return JSON.parse(localStorage.getItem(k)).access_token || ""; } catch (_) {} }
    }
    return "";
  }

  /* ───── IndexedDB (cache de recortes, fundos e histórico) ───── */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open("crst_studio", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("kv"); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function kvGet(k) { return db().then(function (d) { return new Promise(function (res) { var q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; }); }).catch(function () { return null; }); }
  function kvPut(k, v) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = function () { res(true); }; t.onerror = function () { res(false); }; }); }).catch(function () { return false; }); }

  /* ───── rede ───── */
  function apiPost(path, body, paid) {
    var h = { "Content-Type": "application/json", Authorization: "Bearer " + token() };
    if (paid) h["x-nx-intent"] = "user";
    return fetch(path, { method: "POST", headers: h, body: JSON.stringify(body) }).then(function (r) {
      return r.json().catch(function () { return { ok: false, code: "RESPOSTA_INVALIDA" }; }).then(function (j) { j._status = r.status; return j; });
    });
  }
  function blobToDataUrl(b) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsDataURL(b); }); }
  function urlToDataUrl(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.blob(); }).then(blobToDataUrl); }
  function flatten(src) {
    return loadImg(src).then(function (im) {
      var c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
      var x = c.getContext("2d"); x.fillStyle = "#e5e7eb"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
      return c.toDataURL("image/png");
    });
  }
  function loadImg(src) { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error("imagem inválida")); }; im.src = src; }); }

  /* ───── formatos e direção ───── */
  function buildFormats() {
    var box = $("formats"); box.innerHTML = "";
    E.FORMAT_KEYS.forEach(function (k) {
      var f = E.FORMATS[k];
      var lab = document.createElement("label"); lab.className = "chk";
      lab.innerHTML = "<input type=checkbox value='" + k + "'" + (st.formats[k] ? " checked" : "") + "> " + f.label + " — " + f.w + "×" + f.h;
      lab.querySelector("input").addEventListener("change", function (e) { st.formats[k] = e.target.checked; refreshAll(); });
      box.appendChild(lab);
    });
  }
  function buildDirections() {
    var box = $("directions"); if (!box) return; // bloco removido da interface: direção fica automática pelo nicho (st.dirs vazio)
    box.innerHTML = "";
    E.DIRECTIONS.forEach(function (d) {
      var lab = document.createElement("label"); lab.className = "chk";
      lab.innerHTML = "<input type=checkbox value='" + d + "'" + (st.dirs.indexOf(d) >= 0 ? " checked" : "") + "> " + E.DIRECTION_LABELS[d];
      lab.querySelector("input").addEventListener("change", function (e) {
        if (e.target.checked) { if (st.dirs.length >= 3) { e.target.checked = false; return; } st.dirs.push(d); }
        else st.dirs = st.dirs.filter(function (x) { return x !== d; });
        refreshAll();
      });
      box.appendChild(lab);
    });
  }
  // comandos cinematográficos. AUTOMÁTICO: rotação entre a biblioteca inteira (por criação, usando o histórico do produto).
  // MANUAL: somente o que o usuário marcou; conflitos e mais de 5 bloqueiam a geração (nada é trocado em silêncio).
  function commandIds() {
    if ($("cmdMode").value !== "manual") return E.autoCommandIds(nicheVal(), photoHist());
    return manualCommandIds();
  }
  function manualCommandIds() {
    return Array.prototype.map.call(document.querySelectorAll("#cmdList input[name=cmdChk]:checked"), function (i) { return i.value; });
  }
  function cmdStatus() {
    var manual = $("cmdMode").value === "manual", ids = manualCommandIds(), conf = E.commandConflicts(ids);
    var box = $("cmdManual"); if (box) box.style.display = manual ? "" : "none";
    var cnt = $("cmdCount"); if (cnt) cnt.textContent = ids.length + " de 5 selecionados" + (ids.length > 5 ? " (limite excedido)" : "");
    var warn = $("cmdWarn"); if (warn) warn.textContent = manual && conf.length ? "Combinações incompatíveis: " + conf.join("; ") + ". Remova um dos comandos para gerar; nada é trocado automaticamente." : "";
  }
  // monta as 5 categorias recolhíveis com os 50 comandos (nomes e descrições em português)
  function renderCommands() {
    var box = $("cmdList"); if (!box || box.dataset.built) { cmdStatus(); return; }
    box.dataset.built = "1";
    var cats = {};
    E.CINE_COMMANDS.forEach(function (c) { (cats[c.cat] = cats[c.cat] || []).push(c); });
    Object.keys(cats).forEach(function (cat) {
      var det = document.createElement("details"); det.style.margin = "4px 0";
      var sum = document.createElement("summary"); sum.textContent = E.commandCatPt(cat) + " (" + cats[cat].length + ")"; det.appendChild(sum);
      cats[cat].forEach(function (c) {
        var lab = document.createElement("label"); lab.title = c.id; lab.style.cssText = "display:flex;gap:6px;font-size:12px;margin:3px 0;align-items:flex-start";
        var cb = document.createElement("input"); cb.type = "checkbox"; cb.name = "cmdChk"; cb.value = c.id;
        cb.addEventListener("change", function () { cmdStatus(); refreshAll(); });
        var tx = document.createElement("span"); tx.textContent = E.commandPt(c.id);
        lab.appendChild(cb); lab.appendChild(tx); det.appendChild(lab);
      });
      box.appendChild(det);
    });
    var clr = $("cmdClear");
    if (clr) clr.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll("#cmdList input[name=cmdChk]"), function (i) { i.checked = false; });
      cmdStatus(); refreshAll();
    });
    cmdStatus();
  }
  // token escolhido por direção de forma determinística (muda só quando o usuário pede outra variação)
  function directionIds() {
    // sem direção escolhida: família adaptativa ao nicho (nunca um estúdio escuro/dourado fixo)
    var dirs = st.dirs.length ? st.dirs : [E.adaptiveDirection(nicheVal(), st.seed + st.salt)];
    return dirs.map(function (d) { var t = E.tokensFor(d); return t[(st.seed + st.salt) % t.length].id; });
  }
  function selectedFormats() { return E.FORMAT_KEYS.filter(function (k) { return st.formats[k]; }); }
  // variação de paleta/direção: muda só quando o usuário pede outra variação (botão Outra ou seed)
  function paletteSeed() { return st.seed + st.salt; }
  function nicheVal() { return $("niche").value.trim().slice(0, 80); }
  function audienceVal() { return $("audience").value.trim().slice(0, 80); }
  function platformVal() { return $("platform").value; }
  // a imagem OpenAI já contém o produto; a composição NÃO desenha recorte por cima (evita produto duplicado)
  function subjectReady() { return st.engine === "openai" || !!st.cutImg; }
  function hasArt(fk) { return !!st.backdrops[fk] || (st.engine !== "openai" && !!st.cutImg); }

  /* ───── copy e CTA ───── */
  function readCopy() {
    var base = E.buildCopy({ productName: $("productName").value, benefits: $("benefits").value.split("\n"), audience: $("audience").value }, st.seed);
    if (!base.ok) { st.copyError = base.issues.join(", "); return null; }
    st.copyError = "";
    var headline = st.headlineOverride || base.headline;
    if (E.claimIssues(headline).length) { st.copyError = "headline com alegação proibida"; return null; }
    return { headline: headline, benefits: base.benefits, productName: base.productName };
  }
  function readCta() {
    var t = $("ctaType").value;
    var r = E.buildCta({ type: t, whatsapp: $("ctaWhats").value, text: $("ctaCustom").value, commercialSupport: $("ctaSupport").checked });
    if (["telefone", "site", "rede"].indexOf(t) >= 0) {
      r = E.buildContact({ type: t, phone: $("ctaPhone").value, site: $("ctaSite").value, network: $("ctaNetwork").value, handle: $("ctaHandle").value });
      if (r) { if (r.ok) r.look = $("ctaLook") ? $("ctaLook").value : "solido"; } else r = { ok: false, issue: "CTA_INVALIDO" };
    }
    $("ctaPhone").style.display = t === "telefone" ? "" : "none";
    $("ctaSite").style.display = t === "site" ? "" : "none";
    $("ctaNetwork").style.display = t === "rede" ? "" : "none";
    $("ctaHandle").style.display = t === "rede" ? "" : "none";
    if (r.ok) r.look = $("ctaLook") ? $("ctaLook").value : "solido";
    $("ctaWhats").style.display = t === "whatsapp" ? "" : "none";
    $("ctaCustom").style.display = t === "custom" ? "" : "none";
    $("ctaSupport").parentNode.style.display = t === "sacolinha" ? "" : "none";
    st.ctaError = r.ok ? "" : (r.issue || "CTA inválido");
    return r.ok ? r : null;
  }
  function refreshCopy() {
    var c = readCopy();
    say("msgCopy", c ? "Copy válida: somente o que você informou." : st.copyError.replace("NOME_AUSENTE", "Informe o nome do produto.").replace("BENEFICIO_AUSENTE", "Informe ao menos 1 benefício verificável.").replace(/ALEGACAO_PROIBIDA:/g, "Alegação proibida (remova): "), c ? "ok" : "err");
    if (!$("headline").matches(":focus")) $("headline").value = c ? c.headline : "";
    var cta = readCta();
    say("msgCta", cta ? "CTA: " + cta.text : "CTA: " + (st.ctaError === "SACOLINHA_SEM_SUPORTE" ? "sacolinha exige suporte comercial marcado" : st.ctaError === "WHATSAPP_INVALIDO" ? "WhatsApp inválido (DDD + número)" : st.ctaError), cta ? "ok" : "err");
    return { copy: c, cta: cta };
  }

  /* ───── produto (Biblioteca ou upload) ───── */
  function setProduct(p) {
    st.product = p; st.productSig = p.sig; st.refDataUrl = p.refDataUrl; st.cutDataUrl = p.cutDataUrl || "";
    st.cutImg = null; st.backdrops = {}; st.hybrid = {}; st.hybridHB = {};
    if (p.name && !$("productName").value) $("productName").value = p.name;
    var prep = st.cutDataUrl ? loadImg(st.cutDataUrl).then(function (im) { st.cutImg = im; st.cutAspect = im.width / im.height; }) : Promise.resolve();
    prep.then(refreshAll);
    say("msgProduct", "Produto pronto: " + (p.name || "upload") + (st.cutDataUrl ? " · recorte transparente disponível (sem custo)" : " · sem recorte transparente: produto rígido exige PNG com fundo transparente ou item da Biblioteca"), "ok");
  }
  // PNG com alfa real (transparência de verdade, não xadrez pintado) = recorte original utilizável pelo motor híbrido
  function hasAlpha(dataUrl) {
    return loadImg(dataUrl).then(function (im) {
      var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, c = document.createElement("canvas");
      c.width = w; c.height = h; var x = c.getContext("2d"); x.drawImage(im, 0, 0);
      var d = x.getImageData(0, 0, w, h).data;
      for (var i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
      return false;
    }).catch(function () { return false; });
  }
  // tinta do texto pela luminância média da placa atrás da área (branco sobre escuro; quase-preto sobre claro)
  function inkFor(src, r) {
    var c = document.createElement("canvas"); c.width = 8; c.height = 8; var x = c.getContext("2d");
    x.drawImage(src, Math.max(0, Math.round(r.x)), Math.max(0, Math.round(r.y)), Math.max(1, Math.round(r.w)), Math.max(1, Math.round(r.h)), 0, 0, 8, 8);
    var d = x.getImageData(0, 0, 8, 8).data, s = 0;
    for (var i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    return s / 64 > 150 ? "#111111" : "#ffffff";
  }
  // referência neutra (cinza sem produto) enviada ao motor híbrido: o modelo não tem pixels do produto para copiar
  function neutralRef() { var c = document.createElement("canvas"); c.width = 1024; c.height = 1536; var x = c.getContext("2d"); x.fillStyle = "#d6d2ce"; x.fillRect(0, 0, 1024, 1536); return c.toDataURL("image/png"); }
  async function pickLibrary(id) {
    say("msgProduct", "Carregando produto da Biblioteca…");
    var tok = token();
    var r = await fetch("/api/library", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ action: "get", id: id }) }).then(function (x) { return x.json(); });
    if (!r || !r.ok) { say("msgProduct", "Não consegui abrir o produto: " + ((r && r.code) || "erro"), "err"); return; }
    var im = r.item.images || {};
    var refKind = ["clean", "original", "transparent"].filter(function (k) { return im[k] && im[k].available; })[0];
    var cutKind = im.transparent && im.transparent.available ? "transparent" : null;
    if (!refKind) { say("msgProduct", "Produto sem imagem disponível na Biblioteca.", "err"); return; }
    var cache = "lib:" + id;
    // referência ao motor de geração NUNCA é recorte transparente (CLAUDE.md): RGBA é achatado sobre cinza neutro
    var ref = await kvGet(cache + ":ref:" + refKind) || await urlToDataUrl(im[refKind].url).then(function (d) { return refKind === "transparent" ? flatten(d) : d; }).then(function (d) { kvPut(cache + ":ref:" + refKind, d); return d; });
    var cut = "";
    if (cutKind) cut = await kvGet(cache + ":transparent") || await urlToDataUrl(im.transparent.url).then(function (d) { kvPut(cache + ":transparent", d); return d; });
    setProduct({ sig: "lib-" + id, name: r.item.name, refDataUrl: ref, cutDataUrl: cut });
  }
  async function loadLibraryGrid() {
    say("msgProduct", "Carregando Biblioteca…");
    var r = await fetch("/api/library", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: JSON.stringify({ action: "list", limit: 24 }) }).then(function (x) { return x.json(); }).catch(function () { return null; });
    var g = $("libGrid"); g.innerHTML = "";
    if (!r || !r.ok) { say("msgProduct", "Entre na sua conta para acessar a Biblioteca (" + ((r && r.code) || "sem sessão") + ").", "err"); return; }
    if (!r.items.length) { say("msgProduct", "Sua Biblioteca está vazia. Envie uma foto ou salve um produto no app principal.", ""); return; }
    r.items.forEach(function (it) {
      var b = document.createElement("button"); b.type = "button";
      b.innerHTML = (it.thumb ? "<img alt='' src='" + it.thumb + "'>" : "") + "<div>" + (it.name || "Produto").slice(0, 28) + "</div>";
      b.addEventListener("click", function () { pickLibrary(it.id).catch(function (e) { say("msgProduct", "Falha ao abrir produto: " + e.message, "err"); }); });
      g.appendChild(b);
    });
    say("msgProduct", r.items.length + " produto(s) na sua Biblioteca.", "ok");
  }
  $("fileProduct").addEventListener("change", async function (e) {
    var f = e.target.files[0]; if (!f) return;
    if (f.size > 8 * 1024 * 1024) { say("msgProduct", "Arquivo acima de 8 MB.", "err"); return; }
    var d = await blobToDataUrl(f);
    // referência ao motor de geração nunca é RGBA transparente (CLAUDE.md): achatada sobre cinza neutro
    var ref = await flatten(d);
    var cut = /^data:image\/png/.test(d) && await hasAlpha(d) ? d : "";
    setProduct({ sig: "up-" + f.size + "-" + f.name.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 80), name: "", refDataUrl: ref, cutDataUrl: cut });
  });

  /* ───── logotipo ───── */
  $("fileLogo").addEventListener("change", async function (e) {
    var f = e.target.files[0]; if (!f) { st.logoImg = null; refreshAll(); return; }
    st.logoImg = await loadImg(await blobToDataUrl(f)); refreshAll();
  });

  /* ───── composição (Canvas, pixels reais do produto) ───── */
  function coverDraw(ctx, im, W, H, blur) {
    var s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
    if (blur) ctx.filter = "blur(" + blur + "px)";
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    ctx.filter = "none";
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wrap(ctx, text, maxW) {
    var words = String(text).split(" "), lines = [], cur = "";
    words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines;
  }
  /* V3 · compositor do modo OpenAI: a placa já contém o produto. O app só desenha texto e CTA, nas áreas
   * reservadas pelo planejador (sem sobrepor o produto detectado). CTA editável sem nova geração. */
  function detectBox(im) {
    var cols = 24, rows = 40, cv = document.createElement("canvas"); cv.width = cols; cv.height = rows;
    var x = cv.getContext("2d"); x.drawImage(im, 0, 0, cols, rows);
    var d = x.getImageData(0, 0, cols, rows).data, i, r, c;
    var rs = [], gs = [], bs = [];
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
      if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) { i = (r * cols + c) * 4; rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]); }
    }
    var med = function (a) { a = a.slice().sort(function (p, q) { return p - q; }); return a[a.length >> 1]; };
    var mr = med(rs), mg = med(gs), mb = med(bs), values = [];
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
      i = (r * cols + c) * 4;
      values.push(Math.sqrt((d[i] - mr) * (d[i] - mr) + (d[i + 1] - mg) * (d[i + 1] - mg) + (d[i + 2] - mb) * (d[i + 2] - mb)) / 441.7);
    }
    var gridBox = E.productBoxFromGrid(values, cols, rows), segBox = null;
    try {
      var fw = im.naturalWidth || im.width, fh = im.naturalHeight || im.height;
      var fc = document.createElement("canvas"); fc.width = fw; fc.height = fh;
      var fcx = fc.getContext("2d"); fcx.drawImage(im, 0, 0);
      var seg = E.segmentPlate(fcx.getImageData(0, 0, fw, fh).data, fw, fh);
      if (seg.ok) segBox = seg.bbox;
    } catch (_) { segBox = null; }
    // sem presunção: só usa caixas medidas; com as duas, a união (mais conservadora para evitar sobreposição)
    if (gridBox && segBox) return { x0: Math.min(gridBox.x0, segBox.x0), y0: Math.min(gridBox.y0, segBox.y0), x1: Math.max(gridBox.x1, segBox.x1), y1: Math.max(gridBox.y1, segBox.y1) };
    return gridBox || segBox || null;
  }
  /* V4 · compositor: 1) placa original; 2) reenquadramento local (produto preservado, sem redesenho);
   * 3) camada do PNG transparente da biblioteca em cenário novo; 4) rejeição. Texto, CTA e selo são camadas
   * editáveis em tempo real (sem chamadas pagas). Nada é colocado sobre o produto. */
  // histórico antirrepetição por produto (localStorage: sobrevive a recarregar, fechar o navegador e nova sessão)
  function photoKey() { return "nxPhotoHist:" + (st.productSig || "anon"); }
  function photoHist() { try { return JSON.parse(localStorage.getItem(photoKey()) || "[]"); } catch (_) { return []; } }
  function photoHistAdd(sceneId, poseId, cmdIds) { var h = photoHist(); h.push({ sceneId: sceneId, poseId: poseId, commandIds: cmdIds || [], at: Date.now() }); try { localStorage.setItem(photoKey(), JSON.stringify(h.slice(-300))); } catch (_) {} }
  var iconCache = {};
  function loadIcon(key) {
    if (!key) return null;
    if (iconCache[key] === undefined) {
      var im = new Image(); iconCache[key] = { img: im, ok: false };
      im.onload = function () { iconCache[key].ok = true; refreshAll(); };
      im.onerror = function () { iconCache[key].ok = false; };
      im.src = "studio-assets/icons/" + key + ".png";
    }
    return iconCache[key].ok ? iconCache[key].img : null;
  }
  // traço de pincel decorativo atrás do título (determinístico pela semente; opcional)
  function brushUnder(ctx, x, y, w, h, color, seed) {
    var r = Math.abs(Number(seed) || 1), jit = function (k) { r = (r * 9301 + 49297) % 233280; return (r / 233280 - 0.5) * k; };
    ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x, y + jit(h * 0.3)); ctx.quadraticCurveTo(x + w * 0.5, y + jit(h * 0.6), x + w, y + jit(h * 0.3));
    ctx.lineTo(x + w + jit(h * 0.2), y + h + jit(h * 0.2)); ctx.quadraticCurveTo(x + w * 0.5, y + h + jit(h * 0.5), x, y + h + jit(h * 0.2)); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // paleta extraída da placa (pixels reais), com swatches clicáveis para o CTA
  function paletteFromPlate() {
    var bd = st.backdrops[st.selFmt] || st.backdrops["9:16"] || null;
    if (!bd) { say("msgRun", "Gere ou carregue a placa para extrair a paleta do produto.", "err"); return; }
    var c = document.createElement("canvas"), w = 240, h = Math.round(240 * (bd.height / bd.width)); c.width = w; c.height = h;
    var x = c.getContext("2d"); x.drawImage(bd, 0, 0, w, h);
    var pal = E.extractPalette(x.getImageData(0, 0, w, h).data, w, h), out = $("paletteOut"); out.innerHTML = "";
    pal.forEach(function (p) {
      var b = document.createElement("button"); b.type = "button"; b.title = p.hex + " (" + p.share + "% da imagem)";
      b.style.cssText = "width:34px;height:34px;border-radius:17px;border:2px solid #fff;margin:2px;cursor:pointer;background:" + p.hex;
      b.onclick = function () { $("ctaColor").value = p.hex.toLowerCase(); $("ctaCustomColor").checked = true; refreshAll(); };
      out.appendChild(b);
    });
    var sug = E.suggestCtaColor(pal); $("ctaColor").value = sug.toLowerCase(); $("ctaCustomColor").checked = true;
    say("msgRun", "Paleta extraída do produto. Cor sugerida para o CTA: " + sug + ".", "ok"); refreshAll();
  }
  function chk(id) { var e = $(id); return e ? !!e.checked : true; }
  function editorVal() {
    var g = function (id, d) { var e = $(id); return e && e.value !== "" ? e.value : d; };
    return {
      size: Number(g("hdSize", 100)) / 100, color: g("textColor", "#ffffff"), ctaAlpha: Number(g("ctaAlpha", 100)) / 100,
      ctaColor: $("ctaCustomColor") && $("ctaCustomColor").checked ? g("ctaColor", "#FACC15") : "",
      fx: g("fxSelect", ""), typo: g("typoSelect", ""), family: g("familySelect", ""), seal: g("sealText", ""),
      dx: Number(g("posX", 0)) / 100, dy: Number(g("posY", 0)) / 100,
      show: { head: chk("showHead"), ben: chk("showBen"), cta: chk("showCta"), seal: chk("showSeal"), logo: chk("showLogo"), icon: chk("showIcon"), deco: chk("showDeco") }
    };
  }
  function fracOverlap(a, b) { return E.overlapArea(a, b) > 0; }
  // Caixa do produto da camada da biblioteca (bbox do alfa), calculada uma vez.
  function libBox() {
    if (!st.libCut) return null;
    if (st.libCut.box) return st.libCut.box;
    var im = st.libCut.img, c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
    var x = c.getContext("2d"); x.drawImage(im, 0, 0);
    var d = x.getImageData(0, 0, c.width, c.height).data, x0 = c.width, x1 = -1, y0 = c.height, y1 = -1;
    for (var y = 0; y < c.height; y++) for (var xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] > 8) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    st.libCut.box = { x0: x0 / c.width, y0: y0 / c.height, x1: (x1 + 1) / c.width, y1: (y1 + 1) / c.height };
    return st.libCut.box;
  }
  // Layout da camada da biblioteca: altura e lado tentados em ordem; devolve a caixa final (frações) ou null.
  function layerCandidate(fmt) {
    var lb = libBox(); if (!lb) return null;
    var f = E.FORMATS[fmt], aw = lb.x1 - lb.x0, ah = lb.y1 - lb.y0, ratio = (aw * st.libCut.img.width) / (ah * st.libCut.img.height);
    var heights = [0.5, 0.42, 0.34], sides = [0.5, 0.08, 0.92];
    for (var i = 0; i < heights.length; i++) for (var j = 0; j < sides.length; j++) {
      var hF = heights[i], wF = hF * f.h * ratio / f.w, top = 0.24, left = sides[j] === 0.5 ? 0.5 - wF / 2 : (sides[j] === 0.08 ? 0.08 : 0.92 - wF);
      var box = { x0: left, y0: top, x1: left + wF, y1: top + hF };
      if (box.x0 < 0.02 || box.x1 > 0.98) continue;
      return { box: box, h: hF, left: left, top: top, wF: wF };
    }
    return null;
  }
  function edgeGradient(im, ctx, W, H) {
    var c = document.createElement("canvas"), w = 8, h = 16; c.width = w; c.height = h;
    var x = c.getContext("2d"); x.drawImage(im, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data;
    var rowAvg = function (r) { var R = 0, G = 0, B = 0; for (var i = 0; i < w; i++) { var k = (r * w + i) * 4; R += d[k]; G += d[k + 1]; B += d[k + 2]; } return [Math.round(R / w), Math.round(G / w), Math.round(B / w)]; };
    var t = rowAvg(0), b = rowAvg(h - 1), g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgb(" + t.join(",") + ")"); g.addColorStop(1, "rgb(" + b.join(",") + ")");
    return g;
  }
  function composeAi(fmt, cv) {
    var f = E.FORMATS[fmt];
    var c = cv || document.createElement("canvas"); c.width = f.w; c.height = f.h;
    var ctx = c.getContext("2d"), W = f.w, H = f.h;
    var cr = readCopy(), ct = readCta(), ed = editorVal();
    var seed = paletteSeed(), pal = E.paletteFor(seed);
    var mdl = st.model ? E.modelById(st.model) : null;
    var fam = E.familyFor(nicheVal(), seed, ed.family || (mdl ? mdl.family : ""));
    var typo = (ed.typo && E.typoById(ed.typo)) || E.typoById(mdl ? mdl.typo : fam.typo) || E.typoFor(seed);
    var fx = ed.fx || (mdl ? mdl.fx : fam.fx);
    var bd = st.backdrops[fmt];
    if (CORE_PURE) { // núcleo aprovado: recorte central 9:16 + ampliação para 1080x1920 (sem camadas de texto, CTA, botões ou selos)
      if (bd) { var pSh = bd.height, pSw = Math.round(pSh * W / H), pSx = Math.round((bd.width - pSw) / 2); ctx.drawImage(bd, pSx, 0, pSw, pSh, 0, 0, W, H); }
      return c;
    }
    if (bd && st.boxes[fmt] === undefined) st.boxes[fmt] = detectBox(bd);
    var hasBen = !!(cr && cr.benefits && cr.benefits.length), box = st.boxes[fmt] || null, mode = null, plan = null, reframe = null, layer = null;
    var planFor = function (pb) { return E.planAdLayout(fmt, { seed: seed, productBox: pb, hasBenefits: hasBen }); };
    // V14 · híbrido: a placa é só o CENÁRIO; o produto é o RECORTE ORIGINAL (pixels reais, sem redesenho). Os passos 0–1 abaixo ficam desligados.
    var hyb = !!(bd && st.hybrid[fmt] && st.cutImg), slot = null, hc = null;
    if (hyb) {
      // busca conjunta texto × produto (mesma função do prompt): sem composição livre ⇒ rejeitado, nada é sobreposto
      hc = E.hybridComposition(fmt, seed, st.cutAspect, st.hybridHB[fmt] !== undefined ? st.hybridHB[fmt] : hasBen); // mesma decisão da geração
      slot = hc ? hc.slot : E.hybridSlot(fmt, E.compositionFor(seed).placement.id, st.cutAspect);
      box = slot.box; mode = "hibrido";
      plan = hc ? hc.plan : { fmt: fmt, rejected: true, reason: "SEM_ESPACO_PARA_TEXTO", tried: E.AD_COMPOSITIONS.length };
    }
    // 0) formato paisagem com placa retrato: encaixa pela altura e completa as laterais (o produto não é cortado)
    var cont = null;
    if (!hyb && bd && box && W > H && bd.width < bd.height) {
      var dw = Math.round(H * bd.width / bd.height), dx0 = Math.round((W - dw) / 2);
      cont = { dx: dx0, dw: dw };
      var boxF = { x0: (dx0 + box.x0 * dw) / W, y0: box.y0, x1: (dx0 + box.x1 * dw) / W, y1: box.y1 };
      plan = planFor(boxF); if (!plan.rejected) { mode = "contain"; box = boxF; }
    }
    // 1) placa original (quando o produto detectado já deixa espaço)
    if (!hyb && bd && box) { plan = planFor(box); if (!plan.rejected) mode = "placa"; }
    // 2) reenquadramento local do próprio plate (o produto não é redesenhado)
    if (!mode && bd && box) {
      for (var r = 0; r < E.REFRAME_OPTS.length && !mode; r++) {
        var o = E.REFRAME_OPTS[r], tb = E.transformBox(box, o.s, o.dx), p2 = planFor(tb);
        if (!p2.rejected) { mode = "reenquadramento"; plan = p2; reframe = o; }
      }
    }
    // 3) PNG transparente da biblioteca em cenário novo (pixels do produto preservados)
    if (!mode && st.libCut) {
      var lc = layerCandidate(fmt);
      if (lc) { var p3 = planFor(lc.box); if (!p3.rejected) { mode = "biblioteca"; plan = p3; layer = lc; } }
    }
    if (!mode) {
      plan = plan || { rejected: true, reason: box ? "SEM_ESPACO_PARA_TEXTO" : "PRODUTO_NAO_DETECTADO", tried: 0 };
      plan.mode = null; st.plans[fmt] = plan;
      ctx.fillStyle = "#111111"; ctx.fillRect(0, 0, W, H); if (bd) coverDraw(ctx, bd, W, H, 0);
      return c; // rejeitado: nenhuma camada de texto é desenhada
    }
    // ── desenho da imagem ──
    ctx.fillStyle = "#111111"; ctx.fillRect(0, 0, W, H);
    if (mode === "hibrido") {
      // cenário gerado (sem produto) + sombra de contato + RECORTE ORIGINAL na caixa calculada (escala uniforme, sem deformar)
      ctx.drawImage(bd, 0, 0, W, H);
      var sb = slot.box, sx0 = sb.x0 * W, sy1 = sb.y1 * H, sw = (sb.x1 - sb.x0) * W, shh = (sb.y1 - sb.y0) * H;
      ctx.save(); ctx.globalAlpha = 0.34; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(sx0 + sw / 2, sy1, sw * 0.46, Math.max(4, shh * 0.03), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.drawImage(st.cutImg, sx0, sb.y0 * H, sw, shh);
      if (plan.rejected) { plan.mode = null; st.plans[fmt] = plan; return c; } // produto desenhado; texto sem espaço ⇒ rejeitado (sem texto sobre o produto)
    }
    if (mode === "placa") coverDraw(ctx, bd, W, H, 0);
    if (mode === "contain") { ctx.fillStyle = edgeGradient(bd, ctx, W, H); ctx.fillRect(0, 0, W, H); ctx.drawImage(bd, cont.dx, 0, cont.dw, H); }
    if (mode === "reenquadramento") {
      var eg = edgeGradient(bd, ctx, W, H); ctx.fillStyle = eg; ctx.fillRect(0, 0, W, H);
      var sw = Math.round(W * reframe.s), sh = Math.round(H * reframe.s), sx = Math.round((W - sw) / 2 + reframe.dx * W), sy = H - sh;
      var off = document.createElement("canvas"); off.width = W; off.height = H; var oc = off.getContext("2d");
      oc.drawImage(bd, sx, sy, sw, sh);
      var mk = document.createElement("canvas"); mk.width = W; mk.height = H; var mc = mk.getContext("2d");
      mc.clearRect(0, 0, W, H); mc.filter = "blur(30px)"; mc.fillStyle = "#fff"; mc.fillRect(sx + 40, sy + 40, sw - 80, H - sy); mc.filter = "none";
      oc.globalCompositeOperation = "destination-in"; oc.drawImage(mk, 0, 0);
      ctx.drawImage(off, 0, 0);
    }
    if (mode === "biblioteca") {
      var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#F3EDE9"); g.addColorStop(1, "#D8CCC6");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var px = layer.left * W, py = layer.top * H, pw = layer.wF * W, ph = layer.h * H;
      ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(px + pw / 2, py + ph + 6, pw * 0.42, ph * 0.02, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      var lb = libBox();
      ctx.drawImage(st.libCut.img, lb.x0 * st.libCut.img.width, lb.y0 * st.libCut.img.height, (lb.x1 - lb.x0) * st.libCut.img.width, (lb.y1 - lb.y0) * st.libCut.img.height, px, py, pw, ph);
    }
    // ── camadas de texto (somente se a composição foi aceita) ──
    var productBox = mode === "placa" || mode === "contain" || mode === "hibrido" ? box : (mode === "reenquadramento" ? E.transformBox(box, reframe.s, reframe.dx) : layer.box);
    plan.mode = mode; plan.reframe = reframe; plan.productBox = productBox;
    var fs = Math.round(Math.min(W, H) * 0.068 * ed.size), lh = 0, headH = 0;
    var headRect = { x0: plan.head.x / W, y0: plan.head.y / H, x1: (plan.head.x + plan.head.w) / W, y1: (plan.head.y + plan.head.h) / H };
    headRect = { x0: headRect.x0 + ed.dx, y0: headRect.y0 + ed.dy, x1: headRect.x1 + ed.dx, y1: headRect.y1 + ed.dy };
    var ctaRect = { x0: plan.cta.x / W + ed.dx, y0: plan.cta.y / H + ed.dy, x1: (plan.cta.x + plan.cta.w) / W + ed.dx, y1: (plan.cta.y + plan.cta.h) / H + ed.dy };
    var prodR = { x0: productBox.x0, y0: productBox.y0, x1: productBox.x1, y1: productBox.y1 };
    if (fracOverlap(headRect, prodR) || (ct && ct.ok !== false && ct.text && fracOverlap(ctaRect, prodR))) {
      plan.rejected = true; plan.reason = "EDICAO_SOBREPOE_PRODUTO"; st.plans[fmt] = plan; return c;
    }
    var hx = Math.round(headRect.x0 * W), hy = Math.round(headRect.y0 * H), hw = Math.round((headRect.x1 - headRect.x0) * W), hh = Math.round((headRect.y1 - headRect.y0) * H);
    var ink = ed.color || "#ffffff";
    // híbrido: cor padrão (branca) só se a área do título for escura; cor escolhida pelo usuário sempre prevalece
    if (hyb && ink.toLowerCase() === "#ffffff" && plan.head) ink = inkFor(bd, plan.head);
    // com tinta escura, o efeito metálico (gradiente branco-prateado) some sobre o cenário claro: usa sombra
    if (hyb && ink === "#111111" && fx === "metalico") fx = "sombra";
    ctx.textBaseline = "top";
    if (cr && cr.headline && ed.show.head) {
      var headText = typo.upper ? cr.headline.toUpperCase() : cr.headline, lines = [];
      for (var t = 0; t < 6; t++) {
        ctx.font = typo.headFont.replace("{px}", fs);
        lines = wrap(ctx, headText, hw);
        lh = Math.round(fs * 1.12);
        if (lines.length * lh <= hh || fs < 22) break;
        fs = Math.round(fs * 0.9);
      }
      if (lines.length * lh > hh + 2) { plan.rejected = true; plan.reason = "TEXTO_NAO_CABE"; st.plans[fmt] = plan; return c; }
      ctx.save();
      ctx.fillStyle = ink;
      if (fx === "metalico") { var mg = ctx.createLinearGradient(0, hy, 0, hy + hh); mg.addColorStop(0, "#ffffff"); mg.addColorStop(0.5, "#9ca3af"); mg.addColorStop(1, "#f5f5f5"); ctx.fillStyle = mg; }
      if (fx === "gradiente") { var gg = ctx.createLinearGradient(hx, hy, hx + hw, hy); gg.addColorStop(0, pal.accent); gg.addColorStop(1, ink); ctx.fillStyle = gg; }
      if (fx === "sombra" || fx === "metalico" || fx === "gradiente") { ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = Math.round(fs * 0.25); ctx.shadowOffsetY = Math.round(fs * 0.05); }
      if (fx === "contorno") { ctx.lineWidth = Math.max(2, Math.round(fs * 0.06)); ctx.strokeStyle = "#111111"; }
      if (ed.show.deco && lines.length) { var fw = Math.min(hw, ctx.measureText(lines[0]).width + fs * 0.4); brushUnder(ctx, hx - fs * 0.2, hy + lh * 0.7, fw, lh * 0.32, pal.accent, seed + 7); }
      lines.forEach(function (line, i) {
        if (fx === "contorno") ctx.strokeText(line, hx, hy + i * lh);
        ctx.fillText(line, hx, hy + i * lh);
      });
      ctx.restore();
      headH = lines.length * lh;
    }
    if (cr && cr.benefits && cr.benefits.length && ed.show.ben) {
      var bf = Math.round(fs * 0.42), by = hy + headH + Math.round(fs * 0.3);
      ctx.font = "600 " + bf + "px 'Montserrat', sans-serif"; ctx.fillStyle = ink;
      cr.benefits.forEach(function (b, i) { ctx.fillText("• " + b, hx, by + i * Math.round(bf * 1.4)); });
    }
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    if (cr && cr.benefits && cr.benefits.length && ed.show.ben && ct && ct.ok !== false && ct.text && ed.show.cta) {
      var bfH = Math.round(fs * 0.42), benBottom = (hy + headH + Math.round(fs * 0.3)) + cr.benefits.length * Math.round(bfH * 1.4);
      var gap = Math.round(fs * 0.2);
      if (ctaRect.y0 * H < benBottom + gap) {
        var ctaHf = ctaRect.y1 - ctaRect.y0, newY0 = (benBottom + gap) / H;
        if (newY0 + ctaHf > 0.725) { plan.rejected = true; plan.reason = "SEM_ESPACO_PARA_CTA"; st.plans[fmt] = plan; return c; }
        ctaRect = { x0: ctaRect.x0, y0: newY0, x1: ctaRect.x1, y1: newY0 + ctaHf };
        if (fracOverlap(ctaRect, prodR)) { plan.rejected = true; plan.reason = "EDICAO_SOBREPOE_PRODUTO"; st.plans[fmt] = plan; return c; }
      }
    }
    if (ct && ct.ok !== false && ct.text && ed.show.cta) {
      var cx = Math.round(ctaRect.x0 * W), cy = Math.round(ctaRect.y0 * H), cw = Math.round((ctaRect.x1 - ctaRect.x0) * W), ch = Math.round((ctaRect.y1 - ctaRect.y0) * H);
      var label = ct.text, isWa = ct.type === "whatsapp", base = ed.ctaColor || (isWa ? "#25D366" : pal.accent), txt = isWa && !ed.ctaColor ? "#FFFFFF" : pal.accentText, look = ct.look || "solido";
      ctx.save(); ctx.globalAlpha = ed.ctaAlpha;
      if (plan.ctaStyle === "faixa") { ctx.fillStyle = base; ctx.fillRect(0, cy, W, ch); label = label.toUpperCase(); }
      else if (look === "transparente") { ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = Math.max(3, Math.round(ch * 0.05)); roundRect(ctx, cx, cy, cw, ch, ch / 2); ctx.stroke(); txt = "#FFFFFF"; }
      else if (look === "luxo") { var lg = ctx.createLinearGradient(cx, cy, cx + cw, cy); lg.addColorStop(0, "#F6E7A1"); lg.addColorStop(0.5, "#D4AF37"); lg.addColorStop(1, "#8A6A1F"); ctx.fillStyle = lg; roundRect(ctx, cx, cy, cw, ch, ch / 2); ctx.fill(); txt = "#2B1B00"; }
      else if (look === "glass") { ctx.fillStyle = "rgba(255,255,255,0.22)"; roundRect(ctx, cx, cy, cw, ch, ch / 2); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = Math.max(2, Math.round(ch * 0.04)); ctx.stroke(); txt = "#FFFFFF"; }
      else if (look === "3d") { ctx.fillStyle = "rgba(0,0,0,0.35)"; roundRect(ctx, cx, cy + Math.round(ch * 0.12), cw, ch, ch / 2); ctx.fill(); ctx.fillStyle = base; roundRect(ctx, cx, cy, cw, ch, ch / 2); ctx.fill(); }
      else { ctx.fillStyle = base; roundRect(ctx, cx, cy, cw, ch, ch / 2); ctx.fill(); }
      ctx.fillStyle = txt; ctx.textBaseline = "middle";
      var ico = ct.icon && ed.show.icon ? loadIcon(ct.icon) : null, isz = Math.round(ch * 0.8), ipad = ico ? isz + Math.round(ch * 0.25) : 0;
      if (ico) ctx.drawImage(ico, cx + Math.round(ch * 0.12), cy + (ch - isz) / 2, isz, isz);
      var cf = Math.round(ch * 0.42);
      ctx.font = "800 " + cf + "px 'Montserrat', sans-serif";
      while (ctx.measureText(label).width > (cw - ipad) * 0.86 && cf > 12) { cf = Math.round(cf * 0.92); ctx.font = "800 " + cf + "px 'Montserrat', sans-serif"; }
      ctx.fillText(label, cx + ipad + (cw - ipad) / 2 - ctx.measureText(label).width / 2, cy + ch / 2);
      ctx.restore();
    }
    // selo comercial: somente com texto informado pelo usuário (prova dele), fora do produto
    var seal = ed.seal ? E.buildSeal(ed.seal) : null;
    plan.seal = seal && seal.ok ? seal.text : (seal ? seal.issue : null);
    if (seal && seal.ok && ed.show.seal) {
      var sr = { x0: 0.72, y0: 0.14, x1: 0.94, y1: 0.14 + 0.1 * W / H * 1.0 };
      if (!fracOverlap(sr, prodR)) {
        ctx.save(); var sd = Math.round(W * 0.2), scx = Math.round(W * 0.83), scy = Math.round(H * 0.19);
        ctx.fillStyle = pal.accent; ctx.beginPath(); ctx.arc(scx, scy, sd / 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.accentText; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "800 " + Math.round(sd * 0.16) + "px 'Montserrat', sans-serif";
        wrap(ctx, seal.text, sd * 0.8).slice(0, 3).forEach(function (ln, i, arr) { ctx.fillText(ln, scx, scy + (i - (arr.length - 1) / 2) * sd * 0.18); });
        ctx.restore();
      } else { plan.seal = "SELO_SOBREPOE_PRODUTO"; }
    }
    if (st.logoImg && ed.show.logo) {
      var lw = Math.round(W * 0.16), s2 = Math.min(lw / st.logoImg.width, (H * 0.07) / st.logoImg.height);
      ctx.drawImage(st.logoImg, W - Math.round(W * 0.05) - st.logoImg.width * s2, Math.round(H * 0.035), st.logoImg.width * s2, st.logoImg.height * s2);
    }
    st.plans[fmt] = plan;
    return c;
  }


  /* V4 · editor, listas e biblioteca (somente leitura: nenhuma chamada paga) */
  function populateSelects() {
    var fill = function (id, items) { var sel = $(id); items.forEach(function (it) { var o = document.createElement("option"); o.value = it[0]; o.textContent = it[1]; sel.appendChild(o); }); };
    fill("familySelect", E.AD_FAMILIES.map(function (f) { return [f.id, f.label]; }));
    fill("typoSelect", E.AD_TYPO.map(function (t) { return [t.id, t.id]; }));
    fill("fxSelect", E.AD_EFFECTS.map(function (x) { return [x, x]; }));
  }
  function loadImageUrl(url) {
    return new Promise(function (res, rej) { var im = new Image(); im.crossOrigin = "anonymous"; im.onload = function () { res(im); }; im.onerror = function () { rej(new Error("IMG")); }; im.src = url; });
  }
  function loadLibraryList() {
    if (!token()) return;
    apiPost("/api/library", { action: "list", limit: 50 }, false).then(function (r) {
      if (!r || !r.ok || !Array.isArray(r.items)) return;
      r.items.forEach(function (it) { var o = document.createElement("option"); o.value = it.id; o.textContent = it.name || it.id; $("libSelect").appendChild(o); });
    }).catch(function () {});
  }
  function selectLibraryItem(id) {
    st.libCut = null;
    if (!id) { refreshAll(); return; }
    apiPost("/api/library", { action: "get", id: id }, false).then(function (r) {
      var t = r && r.ok && r.item && r.item.images && r.item.images.transparent;
      if (!t || !t.url || !t.alpha) { $("libSelect").value = ""; say("msgRun", "Este produto não tem PNG transparente na biblioteca; usando a placa gerada.", "err"); refreshAll(); return; }
      return loadImageUrl(t.url).then(function (im) { st.libCut = { img: im, id: id }; refreshAll(); });
    }).catch(function () { $("libSelect").value = ""; say("msgRun", "Não consegui abrir o PNG transparente da biblioteca agora.", "err"); refreshAll(); });
  }
  /* V5 · galeria de 50 modelos: amostras DEMONSTRATIVAS (tipografia/efeito/paleta do modelo sobre a placa; marca-d'água; não são exportáveis) */
  function sampleInto(cv, m) {
    var ctx = cv.getContext("2d"), W = cv.width, H = cv.height, bd = st.backdrops["9:16"];
    if (bd) coverDraw(ctx, bd, W, H, 0); else { ctx.fillStyle = "#E5E7EB"; ctx.fillRect(0, 0, W, H); }
    var typo = E.typoById(m.typo) || E.typoById("limpa"), fs = Math.round(W * 0.12);
    ctx.font = typo.headFont.replace("{px}", fs); ctx.fillStyle = "#FFFFFF"; ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 6; ctx.textBaseline = "top";
    ctx.fillText(typo.upper ? "EXEMPLO" : "Exemplo", 10, Math.round(H * 0.2));
    ctx.shadowBlur = 0; ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = "#FFFFFF"; ctx.font = "bold " + Math.round(W * 0.12) + "px sans-serif"; ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 6); ctx.textAlign = "center"; ctx.fillText("NEXORA", 0, 0); ctx.restore();
  }
  function renderGallery(cat) {
    var tabs = $("galCats"); tabs.innerHTML = "";
    E.AD_MODEL_CATEGORIES.forEach(function (c) { var b = document.createElement("button"); b.textContent = c.label; if (c.id === cat) b.style.fontWeight = "700"; b.onclick = function () { renderGallery(c.id); }; tabs.appendChild(b); });
    var grid = $("galGrid"); grid.innerHTML = "";
    E.AD_MODELS.filter(function (m) { return m.cat === cat; }).forEach(function (m) {
      var card = document.createElement("div"); card.style.cssText = "display:inline-block;width:150px;margin:6px;vertical-align:top;cursor:pointer;";
      var cv = document.createElement("canvas"); cv.width = 150; cv.height = 266; cv.style.width = "150px"; sampleInto(cv, m);
      var t = document.createElement("div"); t.textContent = m.name; t.style.cssText = "font-size:12px;margin-top:4px;";
      card.appendChild(cv); card.appendChild(t);
      card.onclick = function () { st.model = m.id; $("modelGallery").style.display = "none"; say("msgRun", "Modelo aplicado: " + m.name + ". Direção artística automática; nenhuma chamada paga.", "ok"); refreshAll(); };
      grid.appendChild(card);
    });
  }
  function openGallery() { $("modelGallery").style.display = "flex"; renderGallery("iluminacao"); }
  function composeCanvas(fmt, cv) {
    if (st.engine === "openai") return composeAi(fmt, cv);
    var f = E.FORMATS[fmt];
    var c = cv || document.createElement("canvas"); c.width = f.w; c.height = f.h;
    var ctx = c.getContext("2d"), W = f.w, H = f.h;
    var cr = readCopy(), ct = readCta();
    var copy = cr || { headline: "", benefits: [] };
    var lay = E.computeLayout(fmt, copy, st.cutImg ? st.cutAspect : 1);
    var bd = st.backdrops[fmt];
    ctx.fillStyle = $("brand").value; ctx.fillRect(0, 0, W, H);
    if (bd) coverDraw(ctx, bd, W, H, 0);
    // estilo gráfico
    var fam = $("font").value, txt = $("textColor").value, brand = $("brand").value;
    if (st.style === "glass" && bd) {
      var p = lay.headline; ctx.save(); roundRect(ctx, p.x - 20, p.y - 20, p.w + 40, lay.cta.y + lay.cta.h - p.y + 40, 36); ctx.clip(); coverDraw(ctx, bd, W, H, 22); ctx.restore();
      ctx.save(); roundRect(ctx, p.x - 20, p.y - 20, p.w + 40, lay.cta.y + lay.cta.h - p.y + 40, 36); ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.38)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
    var isAi = st.engine === "openai";
    if (st.style === "solido" && !isAi) {
      ctx.fillStyle = "rgba(0,0,0,0.42)"; var hd = lay.headline; ctx.fillRect(0, hd.y - 24, W, (lay.cta.y + lay.cta.h) - hd.y + 48);
    }
    if (st.style === "3d" && !isAi) {
      // pedestal 3D sob o produto (somente no motor de recorte legado)
      var g = ctx.createRadialGradient(W / 2, lay.product.baseY, 10, W / 2, lay.product.baseY, W * 0.42);
      g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(W / 2, lay.product.baseY, W * 0.42, H * 0.028, 0, 0, Math.PI * 2); ctx.fill();
    }
    // sombra de contato + produto (pixels reais) — apenas no motor de recorte legado
    if (st.cutImg && !isAi) {
      var pr = lay.product, pw = pr.w, ph = pr.h;
      ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.beginPath(); ctx.ellipse(pr.cx, pr.baseY, pw * 0.42, Math.max(6, ph * 0.035), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.drawImage(st.cutImg, pr.cx - pw / 2, pr.baseY - ph, pw, ph);
    }
    // headline e benefícios
    var hd2 = lay.headline;
    ctx.textBaseline = "top";
    ctx.font = "800 " + hd2.fontPx + "px '" + fam + "', sans-serif";
    var hl = copy.headline ? wrap(ctx, copy.headline, hd2.w) : [];
    var lh = Math.round(hd2.fontPx * 1.15);
    // texto sobre imagem gerada: sombra suave para legibilidade (sem faixa que escureça o produto)
    if (isAi) { ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = Math.round(hd2.fontPx * 0.3); ctx.shadowOffsetY = Math.round(hd2.fontPx * 0.06); }
    hl.forEach(function (line, i) {
      var x = hd2.x, y = hd2.y + i * lh;
      if (st.style === "3d") { ctx.fillStyle = "rgba(0,0,0,0.45)"; for (var k = 6; k >= 1; k--) ctx.fillText(line, x + k * 2, y + k * 2); }
      ctx.fillStyle = txt; ctx.fillText(line, x, y);
    });
    if (lay.benefits && copy.benefits && copy.benefits.length) {
      ctx.font = "600 " + lay.benefits.fontPx + "px '" + fam + "', sans-serif"; ctx.fillStyle = txt;
      copy.benefits.forEach(function (b, i) { ctx.fillText("• " + b, lay.benefits.x, lay.benefits.y + i * Math.round(lay.benefits.fontPx * 1.35)); });
    }
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    // logotipo (lado esquerdo do rodapé) + CTA (direita)
    var cb = lay.cta;
    if (st.logoImg) {
      var lw = Math.round(cb.w * 0.34), lhh = cb.h, s2 = Math.min(lw / st.logoImg.width, lhh / st.logoImg.height);
      ctx.drawImage(st.logoImg, cb.x, cb.y + (cb.h - st.logoImg.height * s2) / 2, st.logoImg.width * s2, st.logoImg.height * s2);
    }
    if (ct && ct.ok !== false && ct.text) {
      var bx = st.logoImg ? cb.x + Math.round(cb.w * 0.38) : cb.x, bw = cb.x + cb.w - bx;
      ctx.fillStyle = brand; roundRect(ctx, bx, cb.y, bw, cb.h, cb.h / 2); ctx.fill();
      var cf = Math.round(cb.h * 0.42);
      ctx.font = "800 " + cf + "px '" + fam + "', sans-serif"; ctx.fillStyle = txt; ctx.textBaseline = "middle";
      ctx.fillText(ct.text, bx + bw / 2 - ctx.measureText(ct.text).width / 2, cb.y + cb.h / 2);
      ctx.textBaseline = "top";
    }
    return c;
  }

  function refreshAll() {
    buildFormats();
    var rc = refreshCopy();
    $("engine").value = st.engine;
    $("btnGenerate").disabled = !(st.refDataUrl && selectedFormats().length);
    $("btnVision").disabled = !(subjectReady() && rc.copy && rc.cta && Object.keys(st.backdrops).length);
    var fmts = selectedFormats();
    if (fmts.indexOf(st.selFmt) < 0) st.selFmt = fmts[0] || "9:16";
    var box = $("thumbs"); box.innerHTML = "";
    fmts.forEach(function (fk) {
      var fig = document.createElement("figure"); var cv = document.createElement("canvas");
      var f = E.FORMATS[fk]; cv.width = 140; cv.height = Math.round(140 * f.h / f.w);
      if (hasArt(fk)) { var full = composeCanvas(fk); cv.getContext("2d").drawImage(full, 0, 0, cv.width, cv.height); }
      else { var ctx = cv.getContext("2d"); ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 0, cv.width, cv.height); }
      if (fk === st.selFmt) cv.className = "sel";
      cv.addEventListener("click", function () { st.selFmt = fk; refreshAll(); });
      fig.appendChild(cv); fig.appendChild(document.createElement("figcaption")); fig.lastChild.textContent = fk + " · " + f.w + "×" + f.h;
      box.appendChild(fig);
    });
    var pv = $("preview"), fp = E.FORMATS[st.selFmt] || E.FORMATS["9:16"];
    pv.width = fp.w; pv.height = fp.h;
    // a pré-visualização aparece assim que há produto ou fundo; exportação e Vision exigem copy e CTA válidos
    if (hasArt(st.selFmt)) composeCanvas(st.selFmt, pv);
    else { var pc = pv.getContext("2d"); pc.fillStyle = "#111827"; pc.fillRect(0, 0, pv.width, pv.height); }
    var can = !!(subjectReady() && rc.copy && rc.cta && st.backdrops[st.selFmt]);
    var vok = !!(can && st.visualOk); $("btnPng").disabled = !vok; $("btnJpg").disabled = !vok; $("btnVisualOk").disabled = !can || !!st.visualOk;
    $("exportInfo").textContent = can ? "Exporta " + fp.w + "×" + fp.h + " exatos" : "Gere o fundo e confirme copy/CTA para exportar";
  }

  /* ───── custos e ações pagas ───── */
  function budgetLine(extra) {
    var b = st.quote && st.quote.budget;
    var pool = b && b.spentPoolUsd != null ? " · pool gasto: " + fmtUsd(b.spentPoolUsd) + " de " + fmtUsd(b.capUsd) : "";
    say("msgBudget", "Custo registrado nesta sessão: " + fmtUsd(st.sessionUsd) + pool + (extra ? " · " + extra : ""));
  }
  async function quote(paidCutout, vision) {
    var r = await apiPost(API, { action: "quote", formats: selectedFormats(), engine: st.engine, cutout: paidCutout, vision: !!vision, runId: st.runId });
    if (!r.ok) { say("msgRun", "Estimativa indisponível: " + (r.code || "erro"), "err"); return null; }
    st.quote = r; st.premiumEnabled = !!r.premiumEnabled; refreshAll();
    var lines = r.quote.lines.map(function (l) { return l.step + ": " + fmtUsd(l.usd) + (l.note ? " (" + l.note + ")" : ""); });
    say("msgRun", lines.join("\n") + "\nTOTAL estimado: " + fmtUsd(r.quote.totalUsd), "");
    budgetLine();
    return r;
  }
  $("btnQuote").addEventListener("click", function () { quote(false, false); });

  // Imagem OpenAI (tamanho de requisição) → recorte centralizado na proporção do formato → escala exata W×H (sem deformar).
  function plateFromApi(dataUrl, fk) {
    return loadImg(dataUrl).then(function (im) {
      var f = E.FORMATS[fk], r = E.adCropRect(im.width, im.height, E.AD_SIZES[fk].crop);
      var c = document.createElement("canvas"); c.width = f.w; c.height = f.h;
      c.getContext("2d").drawImage(im, r.sx, r.sy, r.sw, r.sh, 0, 0, f.w, f.h);
      return c.toDataURL("image/png");
    });
  }

  $("btnGenerate").addEventListener("click", async function () {
    var rc = refreshCopy();
    var fmts = selectedFormats();
    if (!fmts.length) return;
    if (!rc.copy || !rc.cta) { say("msgRun", "Corrija a copy e o CTA antes de gerar. A imagem usa somente o que você informou.", "err"); return; }
    // V8 manual: conflito ou mais de 5 comandos bloqueiam ANTES de qualquer cobrança (nenhuma troca silenciosa)
    if ($("cmdMode").value === "manual") {
      var mIds = manualCommandIds(), mConf = E.commandConflicts(mIds);
      if (mIds.length > 5 || mConf.length) { say("msgRun", mIds.length > 5 ? "Escolha no máximo 5 comandos antes de gerar." : "Comandos incompatíveis escolhidos: " + mConf.join("; ") + ". Remova um deles (nada foi trocado automaticamente).", "err"); return; }
    }
    // V14 · produto rígido usa o motor híbrido (recorte transparente real). Sem recorte ⇒ bloqueio ANTES de qualquer cobrança.
    if (HYBRID_ENABLED && !st.cutImg && E.chooseTechnique({ niche: nicheVal(), commandIds: commandIds() }).tecnica === "original") {
      say("msgRun", "Produto rígido: envie um PNG com fundo transparente ou use um item da Biblioteca para preservar os pixels originais. Nada foi cobrado.", "err"); return;
    }
    st.style = $("style").value;
    var q = await quote(false, false);
    if (!q) return;
    if (!window.confirm("Gerar " + fmts.length + " imagem(ns) com OpenAI gpt-image? Custo estimado (teto de planejamento): " + fmtUsd(q.quote.totalUsd) + ". O custo real é o da fatura de tokens informada pela OpenAI. Headline e CTA podem ser editados depois sem nova geração.")) return;
    var dirs = directionIds().join(",");
    var failed = false;
    st.visualOk = false; // nova geração ⇒ nova validação visual humana
    for (var i = 0; i < fmts.length; i++) {
      var fk = fmts[i];
      var cmdUsed = commandIds(); // comandos desta imagem (automáticos rotacionam; manuais = escolha do usuário)
      var hyb = HYBRID_ENABLED && E.chooseTechnique({ niche: nicheVal(), commandIds: cmdUsed }).tecnica === "original"; // produto rígido ⇒ motor híbrido
      if (hyb && !st.cutImg) { say("msgRun", "Produto rígido sem recorte transparente. Nada foi cobrado.", "err"); failed = true; break; }
      // chave preservada para os plates já existentes (sem campos novos); só o híbrido acrescenta a sua marca
      var kobj = { p: st.productSig, f: fk, s: st.style, d: dirs, c: manualCommandIds(), pal: paletteSeed(), n: nicheVal(), a: audienceVal(), pl: platformVal() };
      var hb = rc.copy.benefits.length > 0; // a presença de benefícios altera a zona de título ⇒ parte da chave
      if (hyb) { kobj.hy = 1; kobj.ca = Number(st.cutAspect).toFixed(3); kobj.hb = hb ? 1 : 0; }
      var key = E.hashKey(kobj);
      var cached = await kvGet((hyb ? "adh:" : "ad:") + key);
      if (cached) { st.hybrid[fk] = hyb; st.hybridHB[fk] = hb; st.backdrops[fk] = await loadImg(cached); continue; }
      say("msgRun", "Gerando " + fk + (hyb ? " (cenário; produto = recorte original)" : "") + " com OpenAI gpt-image… pode levar alguns minutos.");
      var stepKey = "ad" + key + "s" + st.salt + st.runId.replace(/-/g, "").slice(0, 12);
      // V7: cenário e posição novos para este produto (histórico no navegador); bloqueio ANTES de qualquer cobrança
      var pick = E.pickPhotoScene({ history: photoHist(), seed: st.seed + st.salt + i, people: E.humanFor(nicheVal()) === "adult", niche: nicheVal() });
      if (pick.blocked) { say("msgRun", "Geração bloqueada antes da cobrança: " + pick.reason, "err"); failed = true; break; }
      var r = await apiPost(API, {
        action: "ad", stepKey: stepKey, runId: st.runId, fmt: fk, style: st.style, directionIds: directionIds(), commandIds: cmdUsed,
        productSig: st.productSig, sceneId: pick.scene.id, poseId: pick.pose.id, history: photoHist(),
        paletteSeed: paletteSeed(), niche: nicheVal(), audience: audienceVal(), platform: platformVal(),
        // híbrido: o modelo recebe só um cinza neutro (nenhum pixel do produto); o produto é o recorte original
        refDataUrl: hyb ? neutralRef() : st.refDataUrl, hybrid: hyb, cutAspect: hyb ? st.cutAspect : undefined,
        hasBenefits: hb,
        productName: rc.copy.productName, benefits: rc.copy.benefits, headline: rc.copy.headline,
        ctaType: $("ctaType").value, ctaText: rc.cta.text, whatsapp: $("ctaWhats").value, commercialSupport: $("ctaSupport").checked
      }, true);
      if (!r.ok) {
        failed = true;
        var detail = [r.providerStatus ? "HTTP " + r.providerStatus : "", r.providerError || "", r.providerMessage || ""].filter(Boolean).join(" · ");
        say("msgRun", "Falha em " + fk + ": " + (r.code || "erro") + (detail ? " (" + detail + ")" : "") + (r._status === 409 ? " — passo já cobrado; não repetir automaticamente" : " — nenhuma repetição automática foi feita."), "err");
        budgetLine("falha: " + fk + " (custo reservado conta até conciliação)");
        break;
      }
      st.sessionUsd += Number(r.charged || 0);
      photoHistAdd(pick.scene.id, pick.pose.id, cmdUsed);
      var plate = await plateFromApi(r.imageDataUrl, fk);
      await kvPut((hyb ? "adh:" : "ad:") + key, plate);
      st.hybrid[fk] = hyb; st.hybridHB[fk] = hb;
      st.backdrops[fk] = await loadImg(plate);
      budgetLine("último: " + fk + " " + fmtUsd(r.charged) + " (" + r.chargedKind + ")");
      refreshAll();
    }
    if (!failed) {
      var rej = Object.keys(st.plans).filter(function (k) { return st.plans[k] && st.plans[k].rejected; });
      if (rej.length) say("msgRun", "Placa gerada, mas composição REJEITADA (" + rej.map(function (k) { return k + ": " + st.plans[k].reason; }).join("; ") + "). Nenhum texto foi colocado sobre o produto. Não há regeneração automática.", "err");
      else say("msgRun", "Imagens prontas. Edite headline, benefícios, cores e CTA sem nova geração.", "ok");
    }
    refreshAll();
    addHistory(rc);
  });

  $("btnVision").addEventListener("click", async function () {
    var rc = refreshCopy();
    if (!rc.copy || !rc.cta || !st.backdrops[st.selFmt]) return;
    var est = E.PRICE.visionEst;
    if (!window.confirm("Verificar fidelidade com Vision AI (custo estimado " + fmtUsd(est) + ")?")) return;
    var comp = composeCanvas(st.selFmt).toDataURL("image/jpeg", 0.92);
    var key = E.hashKey({ c: comp.length, f: st.selFmt, n: rc.copy.headline });
    var r = await apiPost(API, { action: "vision", stepKey: "vs" + key + "s" + st.salt + st.runId.replace(/-/g, "").slice(0, 12), runId: st.runId, compositeDataUrl: comp, productName: rc.copy.productName, benefits: rc.copy.benefits, ctaText: rc.cta.text }, true);
    if (!r.ok) { say("msgRun", "Verificação falhou: " + (r.code || "erro"), "err"); return; }
    st.sessionUsd += Number(r.charged || 0); budgetLine("Vision: " + fmtUsd(r.charged) + " (" + r.chargedKind + ")");
    if (!r.verdict) { say("msgRun", "Resposta fora do formato — revisão humana obrigatória. " + (r.note || ""), "err"); return; }
    var d = r.verdict.detalhes || {};
    say("msgRun", (r.verdict.aprovado ? "APROVADO na checagem automática" : "REPROVADO na checagem automática") + "\n" + ((d.motivos || []).join("\n") || "sem motivos"), r.verdict.aprovado ? "ok" : "err");
  });

  /* ───── exportação exata ───── */
  function exportAs(type) {
    var rc = refreshCopy(); if (!rc.copy || !rc.cta || !st.backdrops[st.selFmt]) return;
    // V9.2: exportação comercial exige validação visual HUMANA explícita (imagem não validada não sai)
    if (!st.visualOk) { say("msgRun", "Exportação BLOQUEADA: validação visual humana pendente. Avalie a imagem e marque como aprovada.", "err"); return; }
    // V4: exportação bloqueada enquanto a composição estiver rejeitada (sem espaço para texto ou sem produto detectado)
    var c = composeCanvas(st.selFmt);
    var pl = st.plans[st.selFmt];
    if (pl && pl.rejected) { say("msgRun", "Exportação BLOQUEADA: composição rejeitada (" + pl.reason + "). Ajuste o produto/fundo ou gere outra placa.", "err"); return; }
    var f = E.FORMATS[st.selFmt];
    var mime = type === "jpg" ? "image/jpeg" : "image/png";
    c.toBlob(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(b);
      a.download = "nexora-studio-" + st.selFmt.replace(":", "x") + "-" + f.w + "x" + f.h + "." + type;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, mime, 0.95);
  }
  $("btnVisualOk").addEventListener("click", function () { st.visualOk = true; say("msgRun", "Validação visual registrada pelo usuário. Exportação liberada.", "ok"); refreshAll(); });
  $("btnPng").addEventListener("click", function () { exportAs("png"); });
  $("btnJpg").addEventListener("click", function () { exportAs("jpg"); });

  /* ───── variações sem custo e histórico ───── */
  $("btnHeadline").addEventListener("click", function () { st.seed++; st.headlineOverride = ""; refreshAll(); });
  ["productName", "benefits", "headline", "ctaType", "ctaWhats", "ctaCustom", "ctaSupport", "brand", "textColor", "font", "familySelect", "typoSelect", "fxSelect", "hdSize", "posX", "posY", "ctaCustomColor", "ctaColor", "ctaAlpha", "sealText", "ctaPhone", "ctaSite", "ctaNetwork", "ctaHandle", "showIcon", "showDeco"].forEach(function (id) {
    $(id).addEventListener("input", function () { if (id === "headline") st.headlineOverride = $("headline").value; refreshAll(); });
    $(id).addEventListener("change", function () { refreshAll(); });
  });
  $("style").addEventListener("change", function (e) { st.style = e.target.value; refreshAll(); });
  $("engine").addEventListener("change", function (e) { st.engine = e.target.value; refreshAll(); });
  $("btnLibRefresh").addEventListener("click", loadLibraryGrid);

  function addHistory(rc) {
    var rec = { ts: new Date().toISOString(), headline: rc && rc.copy ? rc.copy.headline : "", formats: selectedFormats().join(" "), engine: st.engine, style: st.style, usd: st.sessionUsd };
    kvGet("hist").then(function (list) {
      list = Array.isArray(list) ? list : []; list.unshift(rec); list = list.slice(0, 30);
      kvPut("hist", list); renderHist(list);
    });
  }
  function renderHist(list) {
    $("hist").innerHTML = (list || []).map(function (h) {
      return "<div>" + h.ts.slice(0, 16).replace("T", " ") + " · " + (h.formats || "") + " · " + h.engine + " · " + h.style + " · " + (h.headline || "").replace(/</g, "&lt;") + "</div>";
    }).join("") || "<span class='muted'>Sem gerações ainda.</span>";
  }
  kvGet("hist").then(function (l) { renderHist(l); });

  /* ───── inicialização ───── */
  document.fonts && document.fonts.load && document.fonts.load("800 40px 'Montserrat'").catch(function () {});
  apiPost(API, { action: "quote", formats: ["9:16"], engine: "openai" }, false).then(function (r) {
    st.premiumEnabled = !!(r && r.premiumEnabled); if (r && r.ok) st.quote = r; buildDirections(); refreshAll();
  });
  populateSelects();
  (function () { renderCommands(); $("cmdMode").addEventListener("change", function () { cmdStatus(); refreshAll(); }); })();
  $("btnPalette").addEventListener("click", paletteFromPlate);
  if (document.fonts && document.fonts.load) Promise.all(["400 40px Pacifico", "400 40px 'Bebas Neue'", "italic 700 40px 'Playfair Display'", "800 40px Montserrat"].map(function (f) { return document.fonts.load(f); })).then(function () { refreshAll(); }).catch(function () {});
  $("btnModels").addEventListener("click", openGallery);
  $("galClose").addEventListener("click", function () { $("modelGallery").style.display = "none"; });
  ['showHead','showBen','showCta','showSeal','showLogo'].forEach(function (id) { $(id).addEventListener('change', refreshAll); });
  $("hdSize").addEventListener("input", function () { $("hdSizeOut").textContent = $("hdSize").value; });
  $("libSelect").addEventListener("change", function () { selectLibraryItem($("libSelect").value); });
  loadLibraryList();
  buildDirections();
  refreshAll();
})();
