// NEXORA AD Studio V2.1 — CTA determinística (texto e número desenhados pelo sistema).
// Universal: a faixa do botão é LOCALIZADA na própria peça (a IA nem sempre respeita a posição pedida);
// sem localização segura usa a geometria relativa ao quadro (fallback, marcado no retorno).
// Nenhum número é fixo: o texto vem das configurações do cliente.
(function (root) {
  // Fallback (fração do quadro): pílula de 12% a 88% da largura e de 76% a 84% da altura.
  var PILL = { x0: 0.12, x1: 0.88, y0: 0.76, y1: 0.84 };
  var FONT = "Georgia, 'Times New Roman', serif";

  // Vermelho profundo do botão (tolerante a sombra/brilho).
  function isDeepRed(d, i) { var r = d[i], g = d[i + 1], b = d[i + 2]; return r > 90 && r > g * 1.9 && r > b * 1.9; }

  // Localiza o botão vermelho na peça. Retorna { x0, x1, y0, y1, detectado: true } ou null.
  function locatePill(canvas) {
    var W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
    var d = ctx.getImageData(0, 0, W, H).data, cx = Math.round(W / 2);
    // 1) linhas do botão: a maioria dos pontos amostrados entre 12% e 88% da largura é vermelho profundo
    var rows = [];
    for (var y = Math.round(H * 0.55); y < Math.round(H * 0.97); y++) {
      var n = 0, t = 0;
      for (var x = Math.round(W * 0.12); x < Math.round(W * 0.88); x += 4) { t++; if (isDeepRed(d, (y * W + x) * 4)) n++; }
      // limiar baixo: a linha do texto dourado cobre boa parte do botão; o entorno (mármore) não é vermelho
      rows.push({ y: y, on: n / t > 0.2 });
    }
    // maior agrupamento de linhas "on": tolera lacunas de até 10% da altura (a linha do texto dourado
    // ocupa uma faixa dentro do botão; a parede vermelha fica a >12% de distância, então não se funde)
    var tol = Math.round(H * 0.10);
    var best = null, start = -1, gap = 0;
    for (var i = 0; i <= rows.length; i++) {
      var on = i < rows.length && rows[i].on;
      if (on) { if (start < 0) start = i; gap = 0; }
      else if (start >= 0) {
        gap++;
        if (gap > tol || i === rows.length) {
          var end = i - gap;
          if (!best || rows[end].y - rows[start].y > best.y1 - best.y0) best = { y0: rows[start].y, y1: rows[end].y };
          start = -1; gap = 0;
        }
      }
    }
    if (!best || best.y1 - best.y0 < H * 0.04) return null;
    // 2) largura: na faixa superior do botão (acima do texto), varre à esquerda e à direita do centro
    var tolX = Math.round(W * 0.14); // atravessa o logotipo (≈110 px) dentro do botão
    var yt = Math.round(best.y0 + (best.y1 - best.y0) * 0.2), x0 = cx, x1 = cx, miss = 0;
    for (var xl = cx; xl > 0; xl--) { if (isDeepRed(d, (yt * W + xl) * 4)) { x0 = xl; miss = 0; } else if (++miss > tolX) break; }
    miss = 0;
    for (var xr = cx; xr < W; xr++) { if (isDeepRed(d, (yt * W + xr) * 4)) { x1 = xr; miss = 0; } else if (++miss > tolX) break; }
    if (x1 - x0 < W * 0.4) return null;
    return { x0: x0, x1: x1, y0: best.y0, y1: best.y1, detectado: true };
  }

  // Tamanho máximo de fonte (px) para o texto caber na largura e na altura permitidas.
  function fitSize(ctx, text, maxW, maxH, bold) {
    var size = Math.floor(maxH);
    while (size > 8) {
      ctx.font = (bold ? "bold " : "") + size + "px " + FONT;
      if (ctx.measureText(text).width <= maxW) return size;
      size -= 2;
    }
    return size;
  }

  // Desenha a CTA sobre o botão. opts: { line1 (chamada), line2 (contato, opcional) }.
  // Retorna a geometria usada (inclui `detectado`: false = fallback fixo, para revisão humana).
  function draw(canvas, opts) {
    opts = opts || {};
    var line1 = String(opts.line1 || "").trim(), line2 = String(opts.line2 || "").trim();
    if (!line1) return null;
    var W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
    var box = locatePill(canvas) || { x0: PILL.x0 * W, x1: PILL.x1 * W, y0: PILL.y0 * H, y1: PILL.y1 * H, detectado: false };
    var bw = box.x1 - box.x0, bh = box.y1 - box.y0;
    // texto fora da área do logotipo (à esquerda do botão)
    var tx0 = box.x0 + bw * 0.26, tx1 = box.x1 - bw * 0.05, maxW = tx1 - tx0, cx = (tx0 + tx1) / 2;
    var yLine1 = box.y0 + bh * 0.36, yLine2 = box.y0 + bh * 0.78;
    var size1 = fitSize(ctx, line1, maxW, bh * 0.36, true);
    var size2 = line2 ? fitSize(ctx, line2, maxW, bh * 0.28, false) : 0;
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = Math.round(size1 * 0.12); ctx.shadowOffsetY = Math.round(size1 * 0.05);
    // dourado metálico sobre o botão escuro (acabamento da peça)
    var g = ctx.createLinearGradient(0, yLine1 - size1 / 2, 0, yLine1 + size1 / 2);
    g.addColorStop(0, "#fff1c2"); g.addColorStop(0.5, "#d4af37"); g.addColorStop(1, "#8a6a1f");
    ctx.font = "bold " + size1 + "px " + FONT; ctx.fillStyle = g;
    ctx.fillText(line1, cx, yLine1);
    if (line2) {
      ctx.font = size2 + "px " + FONT; ctx.fillStyle = "#fff6dc";
      ctx.fillText(line2, cx, yLine2);
    }
    ctx.restore();
    return { detectado: !!box.detectado, x0: tx0, x1: tx1, size1: size1, size2: size2, pillY0: box.y0, pillY1: box.y1 };
  }

  root.NXCtaOverlay = { draw: draw, locatePill: locatePill, PILL: PILL };
})(typeof window !== "undefined" ? window : globalThis);
