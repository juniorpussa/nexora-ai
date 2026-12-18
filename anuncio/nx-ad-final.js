/* NEXORA AD STUDIO — saída final no tamanho do formato (ex.: 1080x1920) SEM deformar e SEM cortar.
 * A imagem gerada (ex.: 1024x1536) entra inteira, em escala uniforme, centralizada na largura do quadro.
 * A faixa que sobra é preenchida com a própria imagem ampliada e desfocada (sem recorte de conteúdo). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NXAdFinal = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Retângulos de desenho. Nenhum pixel da origem é descartado (escala uniforme, sem recorte).
  function fitRects(srcW, srcH, W, H) {
    if (!(srcW > 0 && srcH > 0 && W > 0 && H > 0)) throw new Error("DIMENSAO_INVALIDA");
    var s = Math.min(W / srcW, H / srcH);
    var dw = Math.round(srcW * s), dh = Math.round(srcH * s);
    var dx = Math.round((W - dw) / 2), dy = Math.round((H - dh) / 2);
    // fundo: a mesma imagem preenchendo o quadro (cover), desfocada na renderização
    var c = Math.max(W / srcW, H / srcH), cw = srcW * c, ch = srcH * c;
    return {
      scale: s, fg: { x: dx, y: dy, w: dw, h: dh }, bg: { x: (W - cw) / 2, y: (H - ch) / 2, w: cw, h: ch },
      covered: dw === W || dh === H
    };
  }

  // Desenha no canvas (W×H). img = imagem gerada. Retorna os retângulos usados (para verificação).
  function renderFinal(canvas, img, W, H) {
    var srcW = img.naturalWidth || img.width, srcH = img.naturalHeight || img.height;
    var r = fitRects(srcW, srcH, W, H);
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.filter = "blur(36px) saturate(1.1)";
    ctx.drawImage(img, r.bg.x, r.bg.y, r.bg.w, r.bg.h);
    ctx.restore();
    ctx.drawImage(img, 0, 0, srcW, srcH, r.fg.x, r.fg.y, r.fg.w, r.fg.h);
    return r;
  }

  return { fitRects: fitRects, renderFinal: renderFinal };
});
