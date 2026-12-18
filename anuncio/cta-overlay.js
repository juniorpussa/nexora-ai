// NEXORA AD Studio V2.1 — CTA determinística (texto e número desenhados pelo sistema).
// Universal: a geometria é relativa ao quadro (qualquer formato/plataforma); nenhum número é fixo.
// A IA gera apenas o botão VAZIO (com o logotipo oficial); este módulo escreve a chamada e o contato
// dentro da faixa do botão. Não altera imagem fora dessa faixa.
(function (root) {
  // Faixa do botão (fração do quadro): pílula de 12% a 88% da largura e de 76% a 84% da altura.
  // O logotipo fica à esquerda (12%–26%); o texto ocupa 30%–84% da largura.
  var PILL = { x0: 0.12, x1: 0.88, y0: 0.76, y1: 0.84 };
  var TEXT = { x0: 0.30, x1: 0.84, yLine1: 0.79, yLine2: 0.825 };
  var FONT = "Georgia, 'Times New Roman', serif";

  // Tamanho máximo de fonte (px) para o texto caber na largura disponível.
  function fitSize(ctx, text, maxW, maxH, weight, style) {
    var size = maxH;
    while (size > 8) {
      ctx.font = (style || "") + " " + (weight || "") + " " + size + "px " + FONT;
      if (ctx.measureText(text).width <= maxW) return size;
      size -= 2;
    }
    return size;
  }

  // Desenha a CTA sobre o botão vazio. opts: { line1 (chamada), line2 (contato, opcional) }.
  // Retorna a geometria usada (para o teste/relatório) ou null se não houver texto.
  function draw(canvas, opts) {
    opts = opts || {};
    var line1 = String(opts.line1 || "").trim(), line2 = String(opts.line2 || "").trim();
    if (!line1) return null;
    var W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
    var tx0 = TEXT.x0 * W, tx1 = TEXT.x1 * W, maxW = tx1 - tx0, cx = (tx0 + tx1) / 2;
    var pillH = (PILL.y1 - PILL.y0) * H;
    var size1 = fitSize(ctx, line1, maxW, pillH * 0.30, "bold", "");
    var size2 = line2 ? fitSize(ctx, line2, maxW, pillH * 0.26, "", "") : 0;
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = Math.round(size1 * 0.12); ctx.shadowOffsetY = Math.round(size1 * 0.05);
    // dourado metálico sobre o botão escuro (acabamento preservado da peça gerada)
    var g = ctx.createLinearGradient(0, TEXT.yLine1 * H - size1 / 2, 0, TEXT.yLine1 * H + size1 / 2);
    g.addColorStop(0, "#fff1c2"); g.addColorStop(0.5, "#d4af37"); g.addColorStop(1, "#8a6a1f");
    ctx.font = "bold " + size1 + "px " + FONT; ctx.fillStyle = g;
    ctx.fillText(line1, cx, TEXT.yLine1 * H);
    if (line2) {
      ctx.font = size2 + "px " + FONT; ctx.fillStyle = "#fff6dc";
      ctx.fillText(line2, cx, TEXT.yLine2 * H);
    }
    ctx.restore();
    return { x0: tx0, x1: tx1, size1: size1, size2: size2, pillY0: PILL.y0 * H, pillY1: PILL.y1 * H };
  }

  root.NXCtaOverlay = { draw: draw, PILL: PILL, TEXT: TEXT };
})(typeof window !== "undefined" ? window : globalThis);
