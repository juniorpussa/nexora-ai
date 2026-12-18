// NEXORA AD Studio — exportação da peça GERADA pela IA, sem faixas.
// Padrão aprovado: escala UNIFORME que cobre o quadro + corte centralizado (ex.: 1024×1536 → 1280×1920 → 1080×1920,
// cortando 100 px em cada lateral). Não usa fundo desfocado nem letterbox. Módulo separado: nx-ad-final.js
// (protegido por hash em tests/ad-regression.cjs) permanece intacto para os demais fluxos.
(function (root) {
  function renderFinalCover(canvas, img, W, H) {
    var srcW = img.naturalWidth || img.width, srcH = img.naturalHeight || img.height;
    var s = Math.max(W / srcW, H / srcH), dw = srcW * s, dh = srcH * s;
    var sx = (dw - W) / 2 / s, sy = (dh - H) / 2 / s;
    canvas.width = W; canvas.height = H;
    canvas.getContext("2d").drawImage(img, sx, sy, W / s, H / s, 0, 0, W, H);
    return { cover: true, scale: s, crop: { x: sx, y: sy }, fg: { x: 0, y: 0, w: W, h: H } };
  }
  root.NXAdCover = { renderFinalCover: renderFinalCover };
})(typeof window !== "undefined" ? window : globalThis);
