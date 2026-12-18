/* NEXORA ADVERTISING DESIGN ENGINE V1.0 — renderização Canvas 2D.
 * Prévia e exportação usam ESTA mesma função. A fotografia é só lida (recorte "cover").
 * Camadas de texto, CTA, marca e logotipo são desenhadas por cima e não são gravadas na imagem-base.
 * Sem chamadas de rede. */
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
    return (layer.italic ? "italic " : "") + (layer.weight === "bold" ? "bold " : "") + Math.round(px) + "px " + (layer.font || "Arial, sans-serif");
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

  // Ajusta o tamanho para caber em maxLines dentro de maxW (reduz em passos até 55%).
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

  function shade(hex, amt) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return hex;
    var n = parseInt(m[1], 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt)))); };
    return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
  }

  // Bloco de texto alinhado: x é âncora (esquerda, centro ou direita) conforme align.
  function lineX(align, anchorX, lineW) {
    if (align === "center") return anchorX - lineW / 2;
    if (align === "right") return anchorX - lineW;
    return anchorX;
  }

  // Preenchimento metálico (dourado) ao longo do bloco.
  function metalFill(ctx, x, y, w, h) {
    var g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "#8C6A1F"); g.addColorStop(0.35, "#F7E3A1"); g.addColorStop(0.55, "#D4A437"); g.addColorStop(0.72, "#FFF4C2"); g.addColorStop(1, "#A8791E");
    return g;
  }

  // Ícones vetoriais simples da CTA (desenhados, sem imagens externas).
  function drawIcon(ctx, kind, cx, cy, s, color) {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = s * 0.16; ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (kind === "arrow") {
      ctx.beginPath(); ctx.moveTo(cx - s * 0.35, cy - s * 0.45); ctx.lineTo(cx + s * 0.25, cy); ctx.lineTo(cx - s * 0.35, cy + s * 0.45); ctx.stroke();
    } else if (kind === "bag") {
      roundRect(ctx, cx - s * 0.42, cy - s * 0.25, s * 0.84, s * 0.75, s * 0.1); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy - s * 0.25, s * 0.25, Math.PI, 0); ctx.stroke();
    }
    ctx.restore();
  }

  // Desenha a composição. img = fotografia (somente leitura). opts.logoImg opcional. opts.clean = só fotografia.
  function renderAd(canvas, img, state, opts) {
    opts = opts || {};
    var f = A.sizeFor(state.format);
    var W = f.w, H = f.h;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var report = { boxes: {}, overflow: [], format: state.format, size: [W, H], design: state.design || null };

    // A. fotografia cinematográfica (somente leitura)
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    if (img) { var c = cover(img.naturalWidth || img.width, img.naturalHeight || img.height, W, H); ctx.drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, W, H); }
    if (opts.clean) return report;

    // Sobreposição de legibilidade (camada separada, desligável)
    if (state.layers.overlay && state.layers.overlay.enabled) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, state.layers.overlay.color); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, state.layers.overlay.color);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    var safe = f.safe, maxBottom = H * (1 - safe.bottom), minTop = H * safe.top;
    var L = state.layers, h = L.headline;

    // B. pincelada/brilho atrás da headline (somente família brush-glow)
    // C. headline com hierarquia e destaque seletivo
    if (h && h.enabled && h.text) {
      var text = h.upper ? String(h.text).toUpperCase() : String(h.text);
      var mw = h.maxWidth * W;
      ctx.save(); ctx.textBaseline = "top";
      var r = fit(ctx, h, text, W, mw, 4);
      if (r.overflow) report.overflow.push("headline");
      ctx.font = font(h, r.px);
      var lh = r.px * 1.12, hy = H * h.y, anchorX = W * h.x;
      var widths = r.lines.map(function (ln) { return ctx.measureText(ln).width; });
      var bw = Math.max.apply(null, widths.concat([1])), bh = r.lines.length * lh;
      var bx = lineX(h.align, anchorX, bw);
      var hl = (h.highlights || []).map(function (w) { return String(w).toLowerCase(); });
      var effect = h.effect || "solid";

      if (effect === "brush-glow") {
        var rg = ctx.createRadialGradient(bx + bw / 2, hy + bh / 2, 0, bx + bw / 2, hy + bh / 2, Math.max(bw, bh) * 0.75);
        rg.addColorStop(0, hexA(h.hl, 0.42)); rg.addColorStop(1, hexA(h.hl, 0));
        ctx.fillStyle = rg; ctx.fillRect(bx - bw * 0.4, hy - bh * 0.4, bw * 1.8, bh * 1.8);
        // área do brilho declarada no relatório (elemento de design, restrito a esta área)
        report.boxes.glow = { x: bx - bw * 0.4, y: hy - bh * 0.4, w: bw * 1.8, h: bh * 1.8 };
      }

      var fillFor = function () {
        if (effect === "metal-gold") return metalFill(ctx, bx, hy, bw, bh);
        return null;
      };
      ctx.shadowColor = effect === "neon-glow" ? hexA(h.hl, 0.9) : "rgba(0,0,0,0.45)";
      ctx.shadowBlur = effect === "neon-glow" ? r.px * 0.42 : r.px * 0.18;
      ctx.shadowOffsetY = effect === "neon-glow" ? 0 : r.px * 0.04;

      r.lines.forEach(function (ln, i) {
        ctx.font = font(h, r.px);
        var x = lineX(h.align, anchorX, widths[i]), words = ln.split(" ");
        var gradFill = fillFor();
        words.forEach(function (w) {
          var key = w.toLowerCase().replace(/[^\p{L}\d]/gu, "");
          var isHl = hl.indexOf(key) >= 0;
          var fillStyle = isHl ? (effect === "metal-gold" ? "#F2D27A" : h.hl) : (gradFill || h.color);
          ctx.fillStyle = fillStyle;
          if (effect === "metal-gold") { ctx.strokeStyle = "rgba(70,44,6,0.85)"; ctx.lineWidth = r.px * 0.02; ctx.strokeText(w, x, hy + i * lh); }
          ctx.fillText(w, x, hy + i * lh);
          x += ctx.measureText(w + " ").width;
        });
      });
      if (effect === "brush-glow") {
        // pincelada: traço curvo com extremidades suaves sob a última linha
        var ly = hy + bh - lh * 0.1, sx = bx - bw * 0.02;
        ctx.shadowBlur = 0;
        var sg = ctx.createLinearGradient(sx, ly, sx + bw, ly);
        sg.addColorStop(0, hexA(h.hl, 0)); sg.addColorStop(0.2, hexA(h.hl, 0.95)); sg.addColorStop(0.85, hexA(h.hl, 0.9)); sg.addColorStop(1, hexA(h.hl, 0));
        ctx.strokeStyle = sg; ctx.lineWidth = r.px * 0.1; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(sx, ly); ctx.bezierCurveTo(sx + bw * 0.3, ly + r.px * 0.14, sx + bw * 0.6, ly - r.px * 0.08, sx + bw, ly + r.px * 0.05); ctx.stroke();
      }
      report.boxes.headline = { x: bx, y: hy, w: bw, h: bh };
      if (hy + bh > maxBottom || hy < minTop) report.overflow.push("headline_zona_segura");
      ctx.restore();
    }

    // D. complemento
    var c2 = L.complement;
    if (c2 && c2.enabled && c2.text) {
      ctx.save(); ctx.textBaseline = "top";
      var rr = fit(ctx, c2, String(c2.text), W, c2.maxWidth * W, 2);
      if (rr.overflow) report.overflow.push("complement");
      ctx.font = font(c2, rr.px); ctx.fillStyle = c2.color;
      ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = rr.px * 0.2;
      var cy = H * c2.y, cax = W * c2.x, maxLw = 0;
      rr.lines.forEach(function (ln, i) {
        var lw = ctx.measureText(ln).width; maxLw = Math.max(maxLw, lw);
        ctx.fillText(ln, lineX(c2.align, cax, lw), cy + i * rr.px * 1.3);
      });
      report.boxes.complement = { x: lineX(c2.align, cax, maxLw), y: cy, w: maxLw, h: rr.lines.length * rr.px * 1.3 };
      ctx.restore();
    }

    // E. CTA premium: gradiente, borda de luz, sombra de profundidade e ícone
    var k = L.cta;
    if (k && k.enabled && k.text) {
      ctx.save();
      var cpx = k.size * W;
      ctx.font = font({ weight: "bold", font: k.font || "Arial, sans-serif" }, cpx);
      var tw = ctx.measureText(String(k.text)).width;
      var icon = k.icon && k.icon !== "none";
      var pad = cpx * 0.9, iconW = icon ? cpx * 1.3 : 0;
      var bwk = tw + pad * 2 + iconW, bhk = cpx * 2.1;
      var bxk = lineX(k.align, W * k.x, bwk);
      var byk = Math.min(H * k.y, maxBottom - bhk);
      if (byk < minTop) report.overflow.push("cta_zona_segura");
      var gr = ctx.createLinearGradient(bxk, byk, bxk, byk + bhk);
      var stops = k.grad || [k.bg, shade(k.bg, -0.12)];
      gr.addColorStop(0, stops[0]); gr.addColorStop(1, stops[1]);
      ctx.shadowColor = "rgba(0,0,0,0.42)"; ctx.shadowBlur = bhk * 0.28; ctx.shadowOffsetY = bhk * 0.1;
      roundRect(ctx, bxk, byk, bwk, bhk, bhk / 2); ctx.fillStyle = gr; ctx.fill();
      ctx.shadowColor = "transparent";
      // brilho superior (luz) e borda
      var hg = ctx.createLinearGradient(0, byk, 0, byk + bhk * 0.5);
      hg.addColorStop(0, "rgba(255,255,255,0.45)"); hg.addColorStop(1, "rgba(255,255,255,0)");
      roundRect(ctx, bxk + 2, byk + 2, bwk - 4, bhk - 4, bhk / 2); ctx.fillStyle = hg; ctx.fill();
      ctx.lineWidth = Math.max(2, cpx * 0.05); ctx.strokeStyle = k.border || "rgba(255,255,255,0.6)";
      roundRect(ctx, bxk, byk, bwk, bhk, bhk / 2); ctx.globalAlpha = 0.7; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.textBaseline = "middle"; ctx.fillStyle = k.fg;
      ctx.fillText(String(k.text), bxk + pad, byk + bhk / 2);
      if (icon) drawIcon(ctx, k.icon, bxk + bwk - pad - cpx * 0.25, byk + bhk / 2, cpx * 0.9, k.fg);
      report.boxes.cta = { x: bxk, y: byk, w: bwk, h: bhk };
      ctx.restore();
    }

    // F. contato WhatsApp (somente com número informado pelo cliente)
    var wa = L.whatsapp;
    if (wa && wa.enabled && wa.number) {
      ctx.save(); ctx.font = font({ weight: "bold", font: "Arial, sans-serif" }, W * 0.03); ctx.fillStyle = "#FFFFFF"; ctx.textBaseline = "top";
      ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = W * 0.01;
      ctx.fillText("WhatsApp: " + wa.number, W * 0.07, H * 0.86); ctx.restore();
    }

    // G. marca e logotipo
    var br = L.brand;
    if (br && br.enabled && br.name) {
      ctx.save(); ctx.font = font({ weight: "bold", font: "Arial, sans-serif" }, W * br.size); ctx.fillStyle = br.color; ctx.textBaseline = "top";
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

  function hexA(hex, a) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return "rgba(255,255,255," + a + ")";
    var n = parseInt(m[1], 16);
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
  }

  // Exportação PNG ou JPEG a partir do MESMO render da prévia.
  function exportCanvas(canvas, kind) {
    var mime = kind === "jpeg" ? "image/jpeg" : "image/png";
    return canvas.toDataURL(mime, 0.95);
  }

  return { renderAd: renderAd, exportCanvas: exportCanvas, cover: cover, fit: fit };
});
