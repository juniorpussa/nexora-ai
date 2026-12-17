/* NEXORA CREATIVE STUDIO V1.0 — interface (somente studio.html). Motor de regras: studio-engine.js (window.NXStudio).
 * Composição final SEMPRE com pixels reais do produto (recorte da Biblioteca ou BiRefNet); o fundo gerado nunca substitui o produto.
 * Edição de texto/cores/logo/CTA é local (Canvas) e não chama nenhuma API paga.
 * Cache: IndexedDB "crst_studio" (nome fora do padrão de limpeza de bancos do app principal: nexora/nx/prod/vault). */
(function () {
  "use strict";
  var E = window.NXStudio;
  if (!E) { document.body.insertAdjacentHTML("afterbegin", "<p class='err'>Motor do Studio não carregou (studio-engine.js).</p>"); return; }
  var $ = function (id) { return document.getElementById(id); };
  var API = "/api/creative-studio";

  var st = {
    runId: uuid(), product: null, productSig: "", refDataUrl: "", cutDataUrl: "", cutImg: null, cutAspect: 1,
    logoImg: null, formats: { "9:16": true }, engine: "openai", style: "solido", dirs: [], seed: 0, salt: 0,
    headlineOverride: "", backdrops: {}, boxes: {}, plans: {}, quote: null, premiumEnabled: false, sessionUsd: 0, selFmt: "9:16", copyError: "", ctaError: ""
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
    var box = $("directions"); box.innerHTML = "";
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
    st.cutImg = null; st.backdrops = {};
    if (p.name && !$("productName").value) $("productName").value = p.name;
    var prep = st.cutDataUrl ? loadImg(st.cutDataUrl).then(function (im) { st.cutImg = im; st.cutAspect = im.width / im.height; }) : Promise.resolve();
    prep.then(refreshAll);
    say("msgProduct", "Produto pronto: " + (p.name || "upload") + (st.cutDataUrl ? " · recorte disponível (sem custo)" : " · recorte será feito via BiRefNet (estimativa US$ 0,01)"), "ok");
  }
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
    setProduct({ sig: "lib:" + id, name: r.item.name, refDataUrl: ref, cutDataUrl: cut });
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
    setProduct({ sig: "up:" + f.size + ":" + f.name, name: "", refDataUrl: ref, cutDataUrl: "" });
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
    return E.productBoxFromGrid(values, cols, rows);
  }
  function composeAi(fmt, cv) {
    var f = E.FORMATS[fmt];
    var c = cv || document.createElement("canvas"); c.width = f.w; c.height = f.h;
    var ctx = c.getContext("2d"), W = f.w, H = f.h;
    var cr = readCopy(), ct = readCta();
    var seed = paletteSeed(), pal = E.paletteFor(seed), typo = E.typoFor(seed);
    var bd = st.backdrops[fmt];
    ctx.fillStyle = "#111111"; ctx.fillRect(0, 0, W, H);
    if (bd) coverDraw(ctx, bd, W, H, 0);
    if (bd && st.boxes[fmt] === undefined) st.boxes[fmt] = detectBox(bd);
    var plan = E.planAdLayout(fmt, { seed: seed, productBox: st.boxes[fmt] || null, hasBenefits: !!(cr && cr.benefits && cr.benefits.length) });
    st.plans[fmt] = plan;
    if (plan.rejected) return c; // sem caixa real do produto ou sem espaço: nenhum texto é colocado sobre o produto
    var ink = "#ffffff", fs = Math.round(Math.min(W, H) * 0.068), lh = 0, headH = 0;
    ctx.textBaseline = "top";
    if (cr && cr.headline) {
      var headText = typo.upper ? cr.headline.toUpperCase() : cr.headline, lines = [];
      for (var t = 0; t < 6; t++) {
        ctx.font = typo.headFont.replace("{px}", fs);
        lines = wrap(ctx, headText, plan.head.w);
        lh = Math.round(fs * 1.12);
        if (lines.length * lh <= plan.head.h || fs < 22) break;
        fs = Math.round(fs * 0.9);
      }
      if (lines.length * lh > plan.head.h + 2) { plan.rejected = true; plan.reason = "TEXTO_NAO_CABE"; st.plans[fmt] = plan; return c; }
      ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = Math.round(fs * 0.25); ctx.shadowOffsetY = Math.round(fs * 0.05);
      ctx.fillStyle = ink;
      lines.forEach(function (line, i) { ctx.fillText(line, plan.head.x, plan.head.y + i * lh); });
      headH = lines.length * lh;
    }
    if (cr && cr.benefits && cr.benefits.length) {
      var bf = Math.round(fs * 0.42), by = plan.head.y + headH + Math.round(fs * 0.3);
      ctx.font = "600 " + bf + "px 'Montserrat', sans-serif"; ctx.fillStyle = ink;
      cr.benefits.forEach(function (b, i) { ctx.fillText("• " + b, plan.head.x, by + i * Math.round(bf * 1.4)); });
    }
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    if (ct && ct.ok !== false && ct.text) {
      var cb = plan.cta, label = ct.text;
      ctx.save();
      // V4: WhatsApp usa o verde oficial como prioridade; estilos sólido, glassmorphism e 3D
      var isWa = ct.type === "whatsapp", base = isWa ? "#25D366" : pal.accent, look = ct.look || "solido", txt = isWa ? "#FFFFFF" : pal.accentText;
      if (plan.ctaStyle === "faixa") { ctx.fillStyle = base; ctx.fillRect(0, cb.y, W, cb.h); label = label.toUpperCase(); }
      else if (look === "glass") { ctx.fillStyle = "rgba(255,255,255,0.22)"; roundRect(ctx, cb.x, cb.y, cb.w, cb.h, cb.h / 2); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = Math.max(2, Math.round(cb.h * 0.04)); ctx.stroke(); txt = "#FFFFFF"; }
      else if (look === "3d") { ctx.fillStyle = "rgba(0,0,0,0.35)"; roundRect(ctx, cb.x, cb.y + Math.round(cb.h * 0.12), cb.w, cb.h, cb.h / 2); ctx.fill(); ctx.fillStyle = base; roundRect(ctx, cb.x, cb.y, cb.w, cb.h, cb.h / 2); ctx.fill(); }
      else { ctx.fillStyle = base; roundRect(ctx, cb.x, cb.y, cb.w, cb.h, cb.h / 2); ctx.fill(); }
      ctx.fillStyle = txt; ctx.textBaseline = "middle";
      var cf = Math.round(cb.h * 0.42);
      ctx.font = "800 " + cf + "px 'Montserrat', sans-serif";
      ctx.fillText(label, cb.x + cb.w / 2 - ctx.measureText(label).width / 2, cb.y + cb.h / 2);
      ctx.restore();
    }
    if (st.logoImg) {
      var lw = Math.round(W * 0.16), s2 = Math.min(lw / st.logoImg.width, (H * 0.07) / st.logoImg.height);
      ctx.drawImage(st.logoImg, W - Math.round(W * 0.05) - st.logoImg.width * s2, Math.round(H * 0.035), st.logoImg.width * s2, st.logoImg.height * s2);
    }
    return c;
  }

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
    $("btnPng").disabled = !can; $("btnJpg").disabled = !can;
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
    st.style = $("style").value;
    var q = await quote(false, false);
    if (!q) return;
    if (!window.confirm("Gerar " + fmts.length + " imagem(ns) com OpenAI gpt-image? Custo estimado (teto de planejamento): " + fmtUsd(q.quote.totalUsd) + ". O custo real é o da fatura de tokens informada pela OpenAI. Headline e CTA podem ser editados depois sem nova geração.")) return;
    var dirs = directionIds().join(",");
    var failed = false;
    for (var i = 0; i < fmts.length; i++) {
      var fk = fmts[i];
      var key = E.hashKey({ p: st.productSig, f: fk, s: st.style, d: dirs, pal: paletteSeed(), n: nicheVal(), a: audienceVal(), pl: platformVal() });
      var cached = await kvGet("ad:" + key);
      if (cached) { st.backdrops[fk] = await loadImg(cached); continue; }
      say("msgRun", "Gerando " + fk + " com OpenAI gpt-image… pode levar alguns minutos.");
      var stepKey = "ad" + key + "s" + st.salt + st.runId.replace(/-/g, "").slice(0, 12);
      var r = await apiPost(API, {
        action: "ad", stepKey: stepKey, runId: st.runId, fmt: fk, style: st.style, directionIds: directionIds(),
        paletteSeed: paletteSeed(), niche: nicheVal(), audience: audienceVal(), platform: platformVal(),
        refDataUrl: st.refDataUrl, productName: rc.copy.productName, benefits: rc.copy.benefits, headline: rc.copy.headline,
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
      var plate = await plateFromApi(r.imageDataUrl, fk);
      await kvPut("ad:" + key, plate);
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
  $("btnPng").addEventListener("click", function () { exportAs("png"); });
  $("btnJpg").addEventListener("click", function () { exportAs("jpg"); });

  /* ───── variações sem custo e histórico ───── */
  $("btnHeadline").addEventListener("click", function () { st.seed++; st.headlineOverride = ""; refreshAll(); });
  ["productName", "benefits", "headline", "ctaType", "ctaWhats", "ctaCustom", "ctaSupport", "brand", "textColor", "font"].forEach(function (id) {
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
  buildDirections();
  refreshAll();
})();
