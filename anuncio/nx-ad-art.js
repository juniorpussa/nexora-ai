/* NEXORA ADVERTISING DESIGN ENGINE V1.0 — direção de arte (análise espacial, paleta, famílias, layout).
 * Lê a fotografia (somente leitura) e escolhe: família tipográfica, layout com área livre, paleta e acabamento.
 * Não altera a imagem. Sem rede e sem IA paga. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./nx-ad-engine.js"));
  else root.NXAdArt = factory(root.NXAd);
})(typeof self !== "undefined" ? self : this, function (A) {
  "use strict";

  // Famílias tipográficas e acabamentos. Fontes são as do Windows (sem download).
  var FAMILIES = {
    "luxo-dourado": { label: "Luxo dourado", head: "Georgia, serif", weight: "bold", italic: true, upper: false, tracking: 0, size: 0.085, effect: "metal-gold", cta: "gold-pill", icon: "arrow", body: "Georgia, serif", bodyItalic: true },
    "editorial-serif": { label: "Editorial serifado", head: "Georgia, serif", weight: "bold", italic: false, upper: false, tracking: 0, size: 0.082, effect: "solid", cta: "light-pill", icon: "arrow", body: "Georgia, serif", bodyItalic: false },
    "cinematic-sans": { label: "Cinematográfico sans", head: "Bahnschrift, Arial Narrow, Arial, sans-serif", weight: "bold", italic: false, upper: true, tracking: 0, size: 0.095, effect: "solid", cta: "orange-pill", icon: "arrow", body: "Arial, sans-serif", bodyItalic: false },
    "script-sans": { label: "Cursivo + sans", head: "Segoe Script, Brush Script MT, cursive", weight: "bold", italic: true, upper: false, tracking: 0, size: 0.094, effect: "brush-glow", cta: "rose-pill", icon: "bag", body: "Arial, sans-serif", bodyItalic: false },
    "minimal-sans": { label: "Minimalista sans", head: "Arial, sans-serif", weight: "normal", italic: false, upper: false, tracking: 0, size: 0.076, effect: "solid", cta: "ink-pill", icon: "none", body: "Arial, sans-serif", bodyItalic: false },
    "tech-neon": { label: "Tecnologia neon", head: "Bahnschrift, Arial, sans-serif", weight: "bold", italic: false, upper: true, tracking: 0, size: 0.09, effect: "neon-glow", cta: "neon-pill", icon: "arrow", body: "Arial, sans-serif", bodyItalic: false },
    "esportivo-impacto": { label: "Esportivo impacto", head: "Impact, Arial Black, Arial, sans-serif", weight: "bold", italic: false, upper: true, tracking: 0, size: 0.1, effect: "solid", cta: "red-pill", icon: "arrow", body: "Arial, sans-serif", bodyItalic: false }
  };

  // Preferências por categoria (a variação entre as três sugestões vem da ordem).
  var FAMILY_BY_CAT = {
    moda: ["script-sans", "editorial-serif", "cinematic-sans"],
    perfume: ["luxo-dourado", "editorial-serif", "minimal-sans"],
    acessorio: ["luxo-dourado", "minimal-sans", "editorial-serif"],
    eletronico: ["tech-neon", "cinematic-sans", "minimal-sans"],
    ferramenta: ["esportivo-impacto", "cinematic-sans", "minimal-sans"],
    beleza: ["script-sans", "editorial-serif", "minimal-sans"],
    decoracao: ["editorial-serif", "minimal-sans", "luxo-dourado"],
    alimento: ["script-sans", "esportivo-impacto", "editorial-serif"],
    generico: ["editorial-serif", "cinematic-sans", "minimal-sans"]
  };

  // Layouts. Coordenadas em fração do quadro (y do topo; x conforme align).
  var LAYOUTS = {
    "topo-esquerda": { head: { x: 0.07, y: 0.17, align: "left", maxW: 0.86 }, comp: { x: 0.07, dy: 0.19, align: "left", maxW: 0.72 }, cta: { x: 0.07, y: 0.62, align: "left" } },
    "base-esquerda": { head: { x: 0.07, y: 0.42, align: "left", maxW: 0.86 }, comp: { x: 0.07, dy: 0.16, align: "left", maxW: 0.72 }, cta: { x: 0.07, y: 0.655, align: "left" } },
    "centro": { head: { x: 0.5, y: 0.34, align: "center", maxW: 0.82 }, comp: { x: 0.5, dy: 0.19, align: "center", maxW: 0.7 }, cta: { x: 0.5, y: 0.6, align: "center" } },
    "direita": { head: { x: 0.93, y: 0.18, align: "right", maxW: 0.8 }, comp: { x: 0.93, dy: 0.19, align: "right", maxW: 0.66 }, cta: { x: 0.93, y: 0.62, align: "right" } },
    "topo-centro": { head: { x: 0.5, y: 0.16, align: "center", maxW: 0.9 }, comp: { x: 0.5, dy: 0.18, align: "center", maxW: 0.7 }, cta: { x: 0.5, y: 0.52, align: "center" } },
    // canto compacto: para fotos com produto ocupando o quadro (texto em canto livre, bloco estreito)
    "canto-compacto": { head: { x: 0.07, y: 0.15, align: "left", maxW: 0.46 }, comp: { x: 0.07, dy: 0.27, align: "left", maxW: 0.42 }, cta: { x: 0.07, y: 0.66, align: "left" } }
  };
  var LAYOUT_PREF = {
    "luxo-dourado": ["centro", "topo-esquerda", "base-esquerda"],
    "editorial-serif": ["topo-esquerda", "centro", "topo-centro"],
    "cinematic-sans": ["base-esquerda", "topo-esquerda", "direita"],
    "script-sans": ["centro", "topo-centro", "topo-esquerda"],
    "minimal-sans": ["topo-esquerda", "direita", "topo-centro"],
    "tech-neon": ["direita", "base-esquerda", "topo-esquerda"],
    "esportivo-impacto": ["base-esquerda", "topo-esquerda", "direita"]
  };

  var GOLD = ["#8C6A1F", "#F7E3A1", "#D4A437", "#FFF4C2", "#A8791E"];

  // ---------- Análise da fotografia (somente leitura) ----------
  function cover(iw, ih, W, H) {
    var s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
    return { sx: (dw - W) / 2 / s, sy: (dh - H) / 2 / s, sw: W / s, sh: H / s };
  }

  // Grade de saliência (bordas + saturação) do enquadramento do formato. Retorna grade normalizada.
  function grid(img, fmt, cols) {
    var f = A.sizeFor(fmt);
    var c = cover(img.naturalWidth || img.width, img.naturalHeight || img.height, f.w, f.h);
    var rows = Math.max(8, Math.round(cols * f.h / f.w));
    var cv = document.createElement("canvas"); cv.width = cols; cv.height = rows;
    var ctx = cv.getContext("2d");
    ctx.drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, cols, rows);
    var d = ctx.getImageData(0, 0, cols, rows).data;
    var lum = new Float32Array(cols * rows), sat = new Float32Array(cols * rows), rgb = new Float32Array(cols * rows * 3), r = 0, g = 0, b = 0;
    for (var i = 0; i < cols * rows; i++) {
      var R = d[i * 4] / 255, G = d[i * 4 + 1] / 255, B = d[i * 4 + 2] / 255;
      lum[i] = 0.2126 * R + 0.7152 * G + 0.0722 * B;
      var mx = Math.max(R, G, B), mn = Math.min(R, G, B);
      sat[i] = mx ? (mx - mn) / mx : 0;
      rgb[i * 3] = R; rgb[i * 3 + 1] = G; rgb[i * 3 + 2] = B;
      r += R; g += G; b += B;
    }
    var edge = new Float32Array(cols * rows), mxE = 0;
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var k = y * cols + x;
      var dx = Math.abs(lum[k] - lum[y * cols + Math.min(cols - 1, x + 1)]);
      var dy = Math.abs(lum[k] - lum[Math.min(rows - 1, y + 1) * cols + x]);
      edge[k] = dx + dy; if (edge[k] > mxE) mxE = edge[k];
    }
    // suavização 3x3 e normalização
    var sal = new Float32Array(cols * rows);
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) {
      var s = 0, n = 0;
      for (var j = -1; j <= 1; j++) for (var q = -1; q <= 1; q++) {
        var yy = y + j, xx = x + q; if (yy < 0 || xx < 0 || yy >= rows || xx >= cols) continue;
        s += edge[yy * cols + xx]; n++;
      }
      sal[y * cols + x] = mxE ? Math.min(1, (s / n) / (mxE * 0.6)) : 0;
    }
    var n2 = cols * rows;
    return { cols: cols, rows: rows, sal: sal, lum: lum, sat: sat, rgb: rgb, avg: [r / n2, g / n2, b / n2] };
  }

  // Paleta harmonizada com a fotografia: tom do texto pelo fundo da área superior; destaque pela média das cores saturadas.
  function palette(gr) {
    var top = 0, bot = 0, nt = 0, nb = 0;
    for (var y = 0; y < gr.rows; y++) for (var x = 0; x < gr.cols; x++) {
      var v = gr.lum[y * gr.cols + x];
      if (y < gr.rows * 0.3) { top += v; nt++; } else if (y > gr.rows * 0.6) { bot += v; nb++; }
    }
    var lumTop = top / Math.max(1, nt);
    var sr = 0, sg = 0, sb = 0, ns = 0;
    for (var i = 0; i < gr.cols * gr.rows; i++) {
      if (gr.sat[i] > 0.3 && gr.lum[i] > 0.1) { sr += gr.rgb[i * 3]; sg += gr.rgb[i * 3 + 1]; sb += gr.rgb[i * 3 + 2]; ns++; }
    }
    var base = ns ? [sr / ns, sg / ns, sb / ns] : gr.avg;
    var tone = lumTop < 0.45 ? "light" : "dark";
    var accent = tone === "light" ? lighten(base, 0.45) : darken(base, 0.25);
    var warm = gr.avg[0] - gr.avg[2];
    return { tone: tone, accent: accent, warm: warm > 0 ? "quente" : "frio", bottomLum: nb ? bot / nb : 0.5 };
  }

  function toHex(c) { return "#" + c.map(function (v) { return ("0" + Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16)).slice(-2); }).join("").toUpperCase(); }
  function lighten(c, t) { return toHex(c.map(function (v) { return v + (1 - v) * t; })); }
  function darken(c, t) { return toHex(c.map(function (v) { return v * (1 - t); })); }

  // Retângulos estimados (fração do quadro) para o layout escolhido.
  function estimateRects(L, fam, state, W, H, sf) {
    var px = fam.size * (sf || 1) * W, rects = {};
    var hl = L.head.maxW * W, lineH = px * 1.12;
    var hw = state.layers.headline.text.length * px * (fam.upper ? 0.62 : 0.52);
    var hLines = Math.max(1, Math.min(4, Math.ceil(hw / hl)));
    rects.head = { x0: L.head.align === "center" ? L.head.x * W - Math.min(hw, hl) / 2 : L.head.align === "right" ? L.head.x * W - Math.min(hw, hl) : L.head.x * W, y0: L.head.y * H, w: Math.min(hw, hl), h: hLines * lineH };
    var cpx = 0.034 * W, cl = L.comp.maxW * W, cw = state.layers.complement.text.length * cpx * 0.5;
    var cLines = Math.max(1, Math.min(2, Math.ceil(cw / cl)));
    rects.comp = { x0: L.comp.align === "center" ? L.comp.x * W - Math.min(cw, cl) / 2 : L.comp.align === "right" ? L.comp.x * W - Math.min(cw, cl) : L.comp.x * W, y0: (L.head.y + L.comp.dy) * H, w: Math.min(cw, cl), h: cLines * cpx * 1.3 };
    var kpx = 0.036 * W, kw = state.layers.cta.text.length * kpx * 0.6 + kpx * 1.8;
    rects.cta = { x0: L.cta.align === "center" ? L.cta.x * W - kw / 2 : L.cta.align === "right" ? L.cta.x * W - kw : L.cta.x * W, y0: L.cta.y * H, w: kw, h: kpx * 2.1 };
    return rects;
  }

  // Penalidade = saliência média coberta pelos textos + pontos de rosto. Menor é melhor.
  function scoreRects(gr, rects, W, H, faces) {
    var worst = 0, total = 0, cells = 0;
    Object.keys(rects).forEach(function (k) {
      var r = rects[k];
      var c0 = Math.floor(Math.max(0, r.x0) / W * gr.cols), c1 = Math.ceil(Math.min(W, r.x0 + r.w) / W * gr.cols);
      var r0 = Math.floor(Math.max(0, r.y0) / H * gr.rows), r1 = Math.ceil(Math.min(H, r.y0 + r.h) / H * gr.rows);
      for (var y = r0; y < r1; y++) for (var x = c0; x < c1; x++) {
        if (y < 0 || x < 0 || y >= gr.rows || x >= gr.cols) continue;
        var v = gr.sal[y * gr.cols + x]; total += v; cells++; if (v > worst) worst = v;
      }
    });
    var mean = cells ? total / cells : 0;
    var faceHit = 0;
    (faces || []).forEach(function (f) {
      Object.keys(rects).forEach(function (k) {
        var r = rects[k];
        if (r.x0 < f.x + f.w && r.x0 + r.w > f.x && r.y0 < f.y + f.h && r.y0 + r.h > f.y) faceHit++;
      });
    });
    return { score: mean + faceHit * 0.5, worst: worst, faceHit: faceHit };
  }

  // Aplica a direção de arte ao estado (retorna novo estado). Textos editados e posições manuais são preservados.
  function applyDesign(state, gr, opts) {
    opts = opts || {};
    var next = A.clone(state);
    var cat = next.category || "generico";
    var setIdx = next.setIndex || 0;
    var famList = FAMILY_BY_CAT[cat] || FAMILY_BY_CAT.generico;
    var famId = opts.family && FAMILIES[opts.family] ? opts.family : famList[setIdx % famList.length];
    var fam = FAMILIES[famId];
    var pal = palette(gr);
    var f = A.sizeFor(next.format), W = f.w, H = f.h;

    // layout: o de menor sobreposição entre as preferências da família (ou o escolhido pelo cliente)
    var prefs = LAYOUT_PREF[famId] || ["topo-esquerda"];
    var layoutId = opts.layout && LAYOUTS[opts.layout] ? opts.layout : null;
    // Busca: todos os layouts (ou só o escolhido pelo cliente) × escala de texto. Menor sobreposição vence;
    // a ordem de preferência da família e a redução de corpo entram como penalidade leve.
    var order = prefs.concat(Object.keys(LAYOUTS).filter(function (id) { return prefs.indexOf(id) < 0; }));
    var best = null;
    (layoutId ? [layoutId] : order).forEach(function (id, i) {
      [1, 0.88, 0.76].forEach(function (sf) {
        var L2 = LAYOUTS[id];
        var rects = estimateRects(L2, fam, next, W, H, sf);
        var sc = scoreRects(gr, rects, W, H, opts.faces);
        var total = sc.score + (prefs.indexOf(id) >= 0 ? prefs.indexOf(id) : prefs.length) * 0.012 + (1 - sf) * 0.05;
        var cand = { id: id, sf: sf, sc: sc, total: total };
        if (!best || total < best.total) best = cand;
      });
    });
    var L = LAYOUTS[best.id];
    fam = Object.assign({}, fam, { size: fam.size * best.sf });
    var manualPos = next.layers.headline.manualPos === true;

    var st = FAMILIES[famId];
    var tone = pal.tone;
    var textColor = tone === "light" ? "#FFFFFF" : "#141414";
    if (famId === "luxo-dourado") textColor = "#F7E3A1";
    if (famId === "tech-neon") textColor = "#E6FBFF";
    var accent = famId === "minimal-sans" ? (tone === "light" ? "#FFFFFF" : "#141414") : pal.accent;
    if (famId === "esportivo-impacto") accent = "#FFE000";
    if (famId === "script-sans") accent = pal.accent;
    var words = highlightWords(next);

    var H_ = next.layers.headline;
    H_.font = H_.fontOverride || st.head; H_.weight = st.weight; H_.italic = st.italic; H_.upper = st.upper;
    H_.effect = st.effect; H_.color = textColor; H_.hl = accent; H_.highlights = words; H_.size = fam.size;
    H_.align = L.head.align; H_.x = L.head.x; H_.maxWidth = L.head.maxW;
    if (!manualPos) { H_.y = L.head.y; }

    var C = next.layers.complement;
    C.font = st.body; C.italic = st.bodyItalic; C.color = textColor; C.align = L.comp.align; C.x = L.comp.x; C.maxWidth = L.comp.maxW; C.size = 0.034;
    if (!manualPos) C.y = L.head.y + L.comp.dy;

    var K = next.layers.cta;
    var pillStyle = ctaStyle(st.cta, accent, tone);
    K.bg = pillStyle.bg; K.fg = pillStyle.fg; K.grad = pillStyle.grad; K.border = pillStyle.border;
    K.style = st.cta; K.icon = st.icon; K.font = "Arial, sans-serif"; K.align = L.cta.align; K.x = L.cta.x;
    if (!manualPos) K.y = L.cta.y;

    // Sinalização conservadora: sem máscara do sujeito, qualquer texto que entre na faixa central
    // (onde estão produto e rosto na maioria das fotos de anúncio) ou que tenha saliência alta é marcado para revisão.
    var rectsFinal = estimateRects(L, fam, next, W, H, 1);
    var centralHit = Object.keys(rectsFinal).some(function (k) {
      var r = rectsFinal[k];
      return r.x0 < W * 0.8 && r.x0 + r.w > W * 0.2 && r.y0 < H * 0.75 && r.y0 + r.h > H * 0.12;
    });
    var warnings = [];
    if (best.sc.score > 0.22) warnings.push("saliencia_alta_sob_texto");
    if (best.sc.faceHit > 0) warnings.push("texto_sobre_rosto");
    if (centralHit) warnings.push("texto_na_faixa_central_do_produto");
    next.design = {
      family: famId, familyLabel: st.label, layout: best.id, tone: tone, accent: accent, textColor: textColor,
      score: round(best.sc.score), worst: round(best.sc.worst), faceHits: best.sc.faceHit,
      sobreposicao: warnings.length > 0, warnings: warnings,
      analysis: { warm: pal.warm, bottomLum: round(pal.bottomLum) }
    };
    return next;
  }

  function round(v) { return Math.round(v * 1000) / 1000; }

  function ctaStyle(kind, accent, tone) {
    switch (kind) {
      case "gold-pill": return { bg: "#D4A437", fg: "#1A1305", grad: ["#FFF1B8", "#C8952E"], border: "#FFF4C2" };
      case "light-pill": return { bg: "#FFFFFF", fg: "#111111", grad: ["#FFFFFF", "#E4E4E4"], border: "#FFFFFF" };
      case "orange-pill": return { bg: "#FF8A3D", fg: "#0B0B0B", grad: ["#FFB27A", "#E8642A"], border: "#FFD2B0" };
      case "rose-pill": return { bg: "#F7B7C8", fg: "#3A0A18", grad: ["#FFD3DE", "#E58FA8"], border: "#FFE8EE" };
      case "ink-pill": return { bg: "#141414", fg: "#FFFFFF", grad: ["#2B2B2B", "#0A0A0A"], border: "#C9A45A" };
      case "neon-pill": return { bg: "#27E1FF", fg: "#00121A", grad: ["#8BF3FF", "#0AA9C7"], border: "#E6FBFF" };
      case "red-pill": return { bg: "#E10600", fg: "#FFFFFF", grad: ["#FF3B30", "#9E0500"], border: "#FFD0CC" };
      default: return { bg: "#FFFFFF", fg: "#111111", grad: ["#FFFFFF", "#E4E4E4"], border: "#FFFFFF" };
    }
  }

  // Palavras de destaque: benefícios reais (sem artigos); se não houver, palavras longas da própria headline.
  function highlightWords(state) {
    var stop = { "para": 1, "com": 1, "que": 1, "uma": 1, "pelo": 1, "pela": 1, "seu": 1, "sua": 1, "você": 1, "voce": 1, "mais": 1, "todo": 1, "todos": 1, "cada": 1, "isso": 1 };
    var src = (state.product.benefits || []).join(" ") || state.layers.headline.text;
    var out = [];
    src.split(/\s+/).forEach(function (w) {
      var k = w.toLowerCase().replace(/[^\p{L}\d]/gu, "");
      if (k.length >= 5 && !stop[k] && out.indexOf(k) < 0 && out.length < 2) out.push(k);
    });
    return out;
  }

  // Faces (quando o navegador oferece detecção nativa). Sem suporte, a lista fica vazia e isso é informado.
  function detectFaces(img, fmt) {
    if (typeof window === "undefined" || !window.FaceDetector) return Promise.resolve({ supported: false, faces: [] });
    var f = A.sizeFor(fmt);
    var c = cover(img.naturalWidth || img.width, img.naturalHeight || img.height, f.w, f.h);
    var cv = document.createElement("canvas"); cv.width = f.w; cv.height = f.h;
    cv.getContext("2d").drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, f.w, f.h);
    return new window.FaceDetector({ fastMode: true }).detect(cv).then(function (list) {
      return { supported: true, faces: list.map(function (b) { return { x: b.boundingBox.x, y: b.boundingBox.y, w: b.boundingBox.width, h: b.boundingBox.height }; }) };
    }).catch(function () { return { supported: false, faces: [] }; });
  }

  return {
    FAMILIES: FAMILIES, FAMILY_BY_CAT: FAMILY_BY_CAT, LAYOUTS: LAYOUTS,
    grid: grid, palette: palette, applyDesign: applyDesign, scoreRects: scoreRects,
    estimateRects: estimateRects, detectFaces: detectFaces, highlightWords: highlightWords, cover: cover
  };
});
