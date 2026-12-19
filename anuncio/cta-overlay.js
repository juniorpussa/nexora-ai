// NEXORA AD Studio V2.1 — CTA determinística: pílula, logotipo oficial e texto desenhados pelo sistema.
// Geometria FIXA em frações do quadro (independe do botão que a IA desenhar, de sua cor, formato ou estilo).
// Universal: nenhum número, cor ou produto fixo; cor e logotipo vêm das configurações do cliente.
(function (root) {
  // Faixa da CTA (fração do quadro 9:16): x 12%–88%, y 77%–85%. Acima dela fica a comunicação; abaixo, margem.
  var GEO = { x0: 0.12, x1: 0.88, y0: 0.77, y1: 0.85 };
  var FONT = "Georgia, 'Times New Roman', serif";
  // Acabamento padrão (bordô premium). Cliente pode passar outras cores em opts.cor.
  var COR_PADRAO = { top: "#8e1d2e", bottom: "#4a0813" };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  // Maior tamanho de fonte que cabe na largura e na altura.
  function fit(ctx, text, maxW, maxH, bold) {
    var size = Math.floor(maxH);
    while (size > 8) { ctx.font = (bold ? "bold " : "") + size + "px " + FONT; if (ctx.measureText(text).width <= maxW) return size; size -= 2; }
    return size;
  }

  // Desenha a pílula, o logotipo (HTMLImageElement já carregado, opcional) e o texto. Retorna a geometria usada.
  // opts: { line1 (chamada), line2 (contato, opcional), logo (imagem, opcional), cor: {top, bottom} (opcional) }
  function draw(canvas, opts) {
    opts = opts || {};
    var line1 = String(opts.line1 || "").trim(), line2 = String(opts.line2 || "").trim();
    if (!line1) return null;
    var W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
    var cor = opts.cor || COR_PADRAO;
    var G = opts.geo || GEO; // V28: geometria opcional (layouts horizontais); padrão = GEO V21 inalterado
    var px = G.x0 * W, pw = (G.x1 - G.x0) * W, py = G.y0 * H, ph = (G.y1 - G.y0) * H, r = ph / 2;
    ctx.save();
    // sombra de contato e corpo da pílula (gradiente vertical)
    ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = ph * 0.22; ctx.shadowOffsetY = ph * 0.10;
    var g = ctx.createLinearGradient(0, py, 0, py + ph);
    g.addColorStop(0, cor.top); g.addColorStop(1, cor.bottom);
    roundRect(ctx, px, py, pw, ph, r); ctx.fillStyle = g; ctx.fill();
    ctx.shadowColor = "transparent";
    // aro dourado metálico
    var ga = ctx.createLinearGradient(0, py, 0, py + ph);
    ga.addColorStop(0, "#fff1c2"); ga.addColorStop(0.5, "#d4af37"); ga.addColorStop(1, "#7a5a16");
    ctx.lineWidth = Math.max(2, ph * 0.035); ctx.strokeStyle = ga;
    roundRect(ctx, px + ctx.lineWidth / 2, py + ctx.lineWidth / 2, pw - ctx.lineWidth, ph - ctx.lineWidth, r - ctx.lineWidth / 2); ctx.stroke();
    // brilho superior (acabamento tridimensional)
    var gh = ctx.createLinearGradient(0, py, 0, py + ph * 0.5);
    gh.addColorStop(0, "rgba(255,255,255,0.22)"); gh.addColorStop(1, "rgba(255,255,255,0)");
    roundRect(ctx, px + ph * 0.12, py + ph * 0.08, pw - ph * 0.24, ph * 0.44, ph * 0.22); ctx.fillStyle = gh; ctx.fill();
    // logotipo oficial à esquerda, sem alterar proporções
    var tx0 = px + pw * 0.05, tx1 = px + pw * 0.95;
    if (opts.logo && opts.logo.naturalWidth) {
      var lh = ph * 0.66, lw = lh * (opts.logo.naturalWidth / opts.logo.naturalHeight);
      var lx = px + pw * 0.05, ly = py + (ph - lh) / 2;
      ctx.drawImage(opts.logo, lx, ly, lw, lh);
      tx0 = lx + lw + pw * 0.04;
    }
    // texto: chamada (linha 1) e contato (linha 2), centralizados na área restante
    var maxW = tx1 - tx0, cx = (tx0 + tx1) / 2;
    var s1 = fit(ctx, line1, maxW, ph * 0.36, true), s2 = line2 ? fit(ctx, line2, maxW, ph * 0.28, false) : 0;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = s1 * 0.12; ctx.shadowOffsetY = s1 * 0.05;
    var gt = ctx.createLinearGradient(0, py + ph * 0.3, 0, py + ph * 0.45);
    gt.addColorStop(0, "#fff1c2"); gt.addColorStop(0.5, "#d4af37"); gt.addColorStop(1, "#9c7a24");
    ctx.font = "bold " + s1 + "px " + FONT; ctx.fillStyle = gt;
    ctx.fillText(line1, cx, py + ph * (line2 ? 0.36 : 0.5));
    if (line2) { ctx.font = s2 + "px " + FONT; ctx.fillStyle = "#fff6dc"; ctx.fillText(line2, cx, py + ph * 0.74); }
    ctx.restore();
    return { x0: px, x1: px + pw, y0: py, y1: py + ph, textoX0: tx0, textoX1: tx1, size1: s1, size2: s2, logo: !!(opts.logo && opts.logo.naturalWidth) };
  }

  /* ───── V22: texto SUPERIOR determinístico (headline + subheadline) ─────
     Regras universais: margem lateral mínima 6%; margem superior mínima 10%; headline centralizada,
     dimensionamento automático, máximo de 2 linhas; subheadline de até 12 palavras, uma linha;
     tudo dentro da faixa superior (10%–30% da altura). Nada é cortado: se não couber, checkTop recusa. */
  var TOP = { mx: 0.06, my: 0.10, band: 0.30, maxHeadWords: 8 };
  var HEAD_MIN = 0.04, HEAD_MAX = 0.15, SUB_MIN_PX_RATIO = 0.035;
  var LINE_H = 1.06;

  function measure(ctx, text, size, bold) { ctx.font = (bold ? "bold " : "") + size + "px " + FONT; return ctx.measureText(text).width; }

  // Quebra em no máximo 2 linhas equilibradas; retorna null se não couber em 2 linhas na largura dada.
  function wrapTwo(ctx, text, maxW, size) {
    var words = String(text).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    if (measure(ctx, words.join(" "), size, true) <= maxW) return [words.join(" ")];
    var best = null;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
      var wa = measure(ctx, a, size, true), wb = measure(ctx, b, size, true);
      if (wa <= maxW && wb <= maxW) { var worst = Math.max(wa, wb); if (!best || worst < best.worst) best = { lines: [a, b], worst: worst }; }
    }
    return best ? best.lines : null;
  }

  // Maior tamanho de headline que cabe em ≤2 linhas dentro da largura e da faixa superior.
  function fitHeadline(ctx, text, W, H) {
    var maxW = W * (1 - 2 * TOP.mx), bandH = (TOP.band - TOP.my) * H;
    for (var s = Math.floor(W * HEAD_MAX); s >= Math.floor(W * HEAD_MIN); s -= 2) {
      var lines = wrapTwo(ctx, text, maxW, s);
      if (lines && lines.length * s * LINE_H <= bandH * 0.66) return { size: s, lines: lines };
    }
    return null;
  }

  // Subheadline: até 12 palavras, uma linha, dentro da largura.
  function fitSub(ctx, text, W, headSize) {
    var maxW = W * (1 - 2 * TOP.mx), words = String(text).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return { size: 0, text: "" };
    for (var s = Math.floor(headSize * 0.46); s >= Math.floor(W * SUB_MIN_PX_RATIO); s -= 2) {
      if (measure(ctx, words.join(" "), s, false) <= maxW) return { size: s, text: words.join(" ") };
    }
    return null;
  }

  // Verificação gratuita (antes de qualquer geração paga). Retorna { ok, motivo?, headSize, subSize }.
  function checkTop(headline, subheadline) {
    var words = String(subheadline || "").trim().split(/\s+/).filter(Boolean);
    if (words.length > 12) return { ok: false, motivo: "subheadline com mais de 12 palavras (" + words.length + ")" };
    if (!String(headline || "").trim()) return { ok: false, motivo: "headline vazia" };
    var c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
    var ctx = c.getContext("2d");
    var fh = fitHeadline(ctx, headline, 1080, 1920);
    if (!fh) return { ok: false, motivo: "headline não cabe em 2 linhas dentro das margens; encurte o texto" };
    var fs = fitSub(ctx, subheadline || "", 1080, fh.size);
    if (fs === null) return { ok: false, motivo: "subheadline não cabe em uma linha dentro das margens; encurte o texto" };
    return { ok: true, headSize: fh.size, subSize: fs.size, linhas: fh.lines.length };
  }

  // Desenha headline e subheadline centralizadas na faixa superior. Retorna a geometria usada.
  function drawTop(canvas, opts) {
    opts = opts || {};
    var W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
    var chk = checkTop(opts.headline, opts.subheadline);
    if (!chk.ok) return { ok: false, motivo: chk.motivo };
    var fh = fitHeadline(ctx, opts.headline, W, H);
    var lineH = fh.size * LINE_H, subSize = chk.subSize, subGap = fh.size * 0.22;
    var blockH = fh.lines.length * lineH + (subSize ? subGap + subSize : 0);
    var top = TOP.my * H, cx = W / 2;
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = fh.size * 0.10; ctx.shadowOffsetY = fh.size * 0.04;
    var g = ctx.createLinearGradient(0, top, 0, top + blockH);
    g.addColorStop(0, "#fff1c2"); g.addColorStop(0.5, "#d4af37"); g.addColorStop(1, "#9c7a24");
    ctx.font = "bold " + fh.size + "px " + FONT; ctx.fillStyle = g;
    fh.lines.forEach(function (ln, i) { ctx.fillText(ln, cx, top + i * lineH); });
    if (subSize) {
      ctx.font = subSize + "px " + FONT; ctx.fillStyle = "#fff6dc";
      ctx.fillText(fitSub(ctx, opts.subheadline, W, fh.size).text, cx, top + fh.lines.length * lineH + subGap);
    }
    ctx.restore();
    return { ok: true, top: top, bottom: top + blockH, headSize: fh.size, subSize: subSize, linhas: fh.lines.length, limiteInferior: TOP.band * H, margemLateral: TOP.mx * W };
  }

  /* ───── V22 opção 1: limpeza determinística da faixa superior ─────
     Pinta a faixa do topo (0 até `ate`, fração da altura) com um fundo sólido na cor do próprio cenário,
     apagando qualquer texto ou pincelada gerados pela IA. Segurança do produto: se o produto (pixels azuis
     de cristal, ou qualquer cor muito distinta do cenário) aparecer dentro da faixa, a limpeza é RECUSADA.
     Não toca a faixa inferior nem a CTA. Retorna { ok, motivo?, ate }. */
  function clearTopBand(canvas, opts) {
    opts = opts || {};
    var W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
    var ate = Math.round(H * (opts.ate || 0.245));
    var d = ctx.getImageData(0, 0, W, H).data;
    // cor média do cenário logo abaixo da faixa (referência do fundo)
    var rr = 0, gg = 0, bb = 0, n = 0, yRef = Math.min(H - 1, ate + 12);
    for (var x = 0; x < W; x += 4) { var i = (yRef * W + x) * 4; rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++; }
    var ref = [rr / n, gg / n, bb / n];
    // produto dentro da faixa? cristal azul (b alto e dominante) ou cor fora do cenário
    var intrusos = 0;
    for (var y = 0; y < ate; y++) for (var x2 = 0; x2 < W; x2 += 3) {
      var j = (y * W + x2) * 4, r = d[j], g = d[j + 1], b = d[j + 2];
      var blue = b > 150 && b - r > 90 && b - g > 40;
      if (blue) intrusos++;
    }
    if (intrusos > W * ate * 0.001) return { ok: false, motivo: "produto invade a faixa superior; limpeza recusada (nada foi alterado)", ate: ate };
    // preenchimento: cor do cenário escurecida no topo, clareando até a cor real do cenário na base da faixa,
    // com transição suave de 40 px que funde a faixa ao cenário (sem costura horizontal).
    var FEATHER = 40;
    var gF = ctx.createLinearGradient(0, 0, 0, ate);
    var cTop = "rgb(" + Math.round(ref[0] * 0.55) + "," + Math.round(ref[1] * 0.55) + "," + Math.round(ref[2] * 0.55) + ")";
    var cRef = "rgb(" + Math.round(ref[0]) + "," + Math.round(ref[1]) + "," + Math.round(ref[2]) + ")";
    gF.addColorStop(0, cTop); gF.addColorStop(1, cRef);
    ctx.save(); ctx.fillStyle = gF; ctx.fillRect(0, 0, W, ate); ctx.restore();
    var gT = ctx.createLinearGradient(0, ate, 0, ate + FEATHER);
    gT.addColorStop(0, "rgba(" + Math.round(ref[0]) + "," + Math.round(ref[1]) + "," + Math.round(ref[2]) + ",1)");
    gT.addColorStop(1, "rgba(" + Math.round(ref[0]) + "," + Math.round(ref[1]) + "," + Math.round(ref[2]) + ",0)");
    ctx.save(); ctx.fillStyle = gT; ctx.fillRect(0, ate, W, FEATHER); ctx.restore();
    return { ok: true, ate: ate, transicao: FEATHER, referencia: ref.map(Math.round) };
  }

  root.NXCtaOverlay = { draw: draw, drawTop: drawTop, checkTop: checkTop, clearTopBand: clearTopBand, GEO: GEO, TOP: TOP, COR_PADRAO: COR_PADRAO };
})(typeof window !== "undefined" ? window : globalThis);
