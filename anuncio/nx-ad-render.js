/* NEXORA ADVERTISING DESIGN ENGINE V1.0 — renderização Canvas 2D (prévia e exportação usam ESTA mesma função).
 * A fotografia de fundo é lida, nunca alterada: é desenhada com recorte "cover" sobre o quadro do formato.
 * Camadas de texto, CTA, marca e logotipo são desenhadas por cima. Sem chamadas de rede. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./nx-ad-engine.js"));
  else root.NXAdRender = factory(root.NXAd);
})(typeof self !== "undefined" ? self : this, function (A) {
  "use strict";

  function cover(iw, ih, W, H) {
    var s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
    return { sx: (dw - W) / 2 / s, sy: (dh - H) / 2 / s, sw: W / s, sh: H / s };
  }

  function font(layer, px) {
    return (layer.italic ? "italic " : "") + (layer.weight === "bold" ? "bold " : "") + Math.round(px) + "px " + (layer.font || "Arial");
  }

  function wrapWords(ctx, words, maxW) {
    var lines = [], cur = "";
    words.forEach(function (w) {
      var t = cur ? cur + " " + w : w;
      if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  // Ajusta o tamanho para caber em no máximo maxLines dentro de maxW. Retorna {px, lines}.
  function fit(ctx, layer, text, W, maxW, maxLines) {
    var px = layer.size * W, minPx = px * 0.55, lines = [];
    var words = String(text).split(" ");
    for (; px >= minPx; px -= 2) {
      ctx.font = font(layer, px);
      lines = wrapWords(ctx, words, maxW);
      if (lines.length <= maxLines) return { px: px, lines: lines, overflow: false };
    }
    return { px: px, lines: lines.slice(0, maxLines), overflow: true };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // Desenha a composição. opts: { scale } (para exportação em resolução maior, mesma proporção).
  function renderAd(canvas, img, state, opts) {
    opts = opts || {};
    var f = A.sizeFor(state.format);
    var W = f.w, H = f.h;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var report = { boxes: {}, overflow: [], format: state.format, size: [W, H] };

    // A. fotografia cinematográfica (somente leitura)
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    if (img) { var c = cover(img.naturalWidth || img.width, img.naturalHeight || img.height, W, H); ctx.drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, W, H); }

    // Sobreposição para legibilidade (camada separada, desligável)
    if (state.layers.overlay && state.layers.overlay.enabled) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, state.layers.overlay.color); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, state.layers.overlay.color);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    var st = A.STYLES[state.style] || A.STYLES.editorial;
    var safe = f.safe, maxBottom = H * (1 - safe.bottom), minTop = H * safe.top;

    // B. headline (com palavras destacadas)
    var L = state.layers, h = L.headline;
    if (h && h.enabled && h.text) {
      var text = h.upper ? String(h.text).toUpperCase() : String(h.text);
      var mw = h.maxWidth * W;
      ctx.save(); ctx.textBaseline = "top";
      var r = fit(ctx, h, text, W, mw, 3);
      if (r.overflow) report.overflow.push("headline");
      var hy = H * h.y, lh = r.px * 1.12, hx = W * h.x;
      var hl = (h.highlights || []).map(function (w) { return String(w).toLowerCase(); });
      ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = r.px * 0.18; ctx.shadowOffsetY = r.px * 0.04;
      r.lines.forEach(function (ln, i) {
        ctx.font = font(h, r.px);
        var x = hx, words = ln.split(" ");
        words.forEach(function (w, wi) {
          var isHl = hl.indexOf(w.toLowerCase().replace(/[^\p{L}\d]/gu, "")) >= 0;
          ctx.fillStyle = isHl ? h.hl : h.color;
          ctx.fillText(w, x, hy + i * lh);
          x += ctx.measureText(w + " ").width;
        });
      });
      report.boxes.headline = { x: hx, y: hy, w: mw, h: r.lines.length * lh };
      ctx.restore();
    }

    // C. complemento
    var c2 = L.complement;
    if (c2 && c2.enabled && c2.text) {
      ctx.save(); ctx.textBaseline = "top";
      var rr = fit(ctx, c2, String(c2.text), W, c2.maxWidth * W, 2);
      if (rr.overflow) report.overflow.push("complement");
      ctx.font = font(c2, rr.px); ctx.fillStyle = c2.color;
      ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = rr.px * 0.2;
      var cy = H * c2.y;
      rr.lines.forEach(function (ln, i) { ctx.fillText(ln, W * c2.x, cy + i * rr.px * 1.3); });
      report.boxes.complement = { x: W * c2.x, y: cy, w: c2.maxWidth * W, h: rr.lines.length * rr.px * 1.3 };
      ctx.restore();
    }

    // D. CTA (elemento gráfico; não é um botão funcional no arquivo exportado)
    var k = L.cta;
    if (k && k.enabled && k.text) {
      ctx.save();
      var cpx = k.size * W;
      ctx.font = font({ weight: "bold", font: k.font || "Arial" }, cpx);
      var tw = ctx.measureText(String(k.text)).width, pad = cpx * 0.9, bw = tw + pad * 2, bh = cpx * 2.1;
      var bx = W * k.x, by = Math.min(H * k.y, maxBottom - bh);
      if (by < minTop) report.overflow.push("cta_zona_segura");
      var gr = ctx.createLinearGradient(bx, by, bx, by + bh);
      gr.addColorStop(0, k.bg); gr.addColorStop(1, shade(k.bg, -0.12));
      ctx.shadowColor = "rgba(0,0,0,0.4)"; ctx.shadowBlur = bh * 0.25; ctx.shadowOffsetY = bh * 0.08;
      roundRect(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = gr; ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.textBaseline = "middle"; ctx.fillStyle = k.fg; ctx.fillText(String(k.text), bx + pad, by + bh / 2);
      report.boxes.cta = { x: bx, y: by, w: bw, h: bh };
      ctx.restore();
    }

    // E. contato WhatsApp (somente com número informado pelo cliente)
    var wa = L.whatsapp;
    if (wa && wa.enabled && wa.number) {
      ctx.save(); ctx.font = font({ weight: "bold", font: "Arial" }, W * 0.03); ctx.fillStyle = st.color; ctx.textBaseline = "top";
      ctx.fillText("WhatsApp: " + wa.number, W * 0.07, H * 0.86); ctx.restore();
    }

    // F. marca e logotipo
    var br = L.brand;
    if (br && br.enabled && br.name) {
      ctx.save(); ctx.font = font({ weight: "bold", font: "Arial" }, W * br.size); ctx.fillStyle = br.color; ctx.textBaseline = "top";
      ctx.fillText(String(br.name), W * br.x, H * br.y); ctx.restore();
    }
    var lg = L.logo;
    if (lg && lg.enabled && opts.logoImg) {
      var lw = W * lg.w, lh2 = lw * (opts.logoImg.naturalHeight / opts.logoImg.naturalWidth || 1);
      ctx.drawImage(opts.logoImg, W * lg.x, H * lg.y, lw, lh2);
      report.boxes.logo = { x: W * lg.x, y: H * lg.y, w: lw, h: lh2 };
    }
    return report;
  }

  function shade(hex, amt) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return hex;
    var n = parseInt(m[1], 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt)))); };
    return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
  }

  // Exportação PNG ou JPEG a partir do MESMO render da prévia.
  function exportCanvas(canvas, kind) {
    var mime = kind === "jpeg" ? "image/jpeg" : "image/png";
    return canvas.toDataURL(mime, 0.95);
  }

  return { renderAd: renderAd, exportCanvas: exportCanvas, cover: cover, fit: fit };
});
