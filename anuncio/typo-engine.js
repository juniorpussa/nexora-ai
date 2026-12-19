// NEXORA Premium Typography Engine (V24) — composição tipográfica DETERMINÍSTICA da faixa superior.
// • Fontes reais (WOFF2 locais, Fontsource/OFL) carregadas via FontFace e VERIFICADAS antes de desenhar.
//   Sem fonte carregada, drawHeadline recusa (ok:false) — nunca cai silenciosamente em Georgia.
// • Pincelada com cerdas (dezenas de traços com opacidade variável e falhas de tinta), nunca polígono sólido.
// • Metal com faixas de reflexo, sombra em duas camadas, arco por caractere, sublinhado em bézier.
// • Cinco direções artísticas (DIRECTIONS). A escolha é determinística por tags; a IA não entra aqui.
// • Margens: laterais ≥ 6% (o conteúdo usa 80% da largura, centrado), topo ≥ 10%, texto dentro de 30% da altura.
// • Não detecta produto por cor. A margem do produto é responsabilidade da composição (ver anuncio/typo-compose.js).
(function (root) {
  var MARGIN = { lat: 0.06, top: 0.10, band: 0.30 };
  var CAP = 0.72; // altura de maiúsculas em fração do corpo
  // V25: arco UNIVERSAL ∩ — centro elevado em 1,5% da largura de cada linha (faixa aprovada 1%–2%)
  var ARC_FRAC = 0.015;

  // Famílias reais. "fam" é o nome CSS; "file" é o WOFF2 em fonts/.
  var FACES = [
    { fam: "NX Bodoni", file: "bodoni-moda-latin-700-normal.woff2", weight: 700, style: "normal" },
    { fam: "NX Bodoni", file: "bodoni-moda-latin-800-normal.woff2", weight: 800, style: "normal" },
    { fam: "NX Bodoni", file: "bodoni-moda-latin-400-italic.woff2", weight: 400, style: "italic" },
    { fam: "NX Cormorant", file: "cormorant-garamond-latin-500-italic.woff2", weight: 500, style: "italic" },
    { fam: "NX Cormorant", file: "cormorant-garamond-latin-600-italic.woff2", weight: 600, style: "italic" },
    { fam: "NX Playfair", file: "playfair-display-latin-700-normal.woff2", weight: 700, style: "normal" },
    { fam: "NX Playfair", file: "playfair-display-latin-900-normal.woff2", weight: 900, style: "normal" },
    { fam: "NX Montserrat", file: "montserrat-latin-800-normal.woff2", weight: 800, style: "normal" },
    { fam: "NX Oswald", file: "oswald-latin-700-normal.woff2", weight: 700, style: "normal" },
    { fam: "NX Pinyon", file: "pinyon-script-latin-400-normal.woff2", weight: 400, style: "normal" },
    { fam: "NX Cinzel", file: "cinzel-latin-700-normal.woff2", weight: 700, style: "normal" },
    { fam: "NX Dancing", file: "dancing-script-latin-700-normal.woff2", weight: 700, style: "normal" }
  ];

  // Metais: faixas de reflexo (escuro-claro-escuro) em vez de um degradê único.
  var METAL = {
    gold: ["#4a2e08", "#b98a33", "#fff1b8", "#d9a94a", "#f7dc8a", "#6b430f", "#e9c46a"],
    champagne: ["#7f8a96", "#ffffff", "#e6ecf2", "#aab6c3", "#ffffff"],
    cream: "#fff3d6"
  };

  // Cinco direções artísticas. Cada uma define família, pesos, cores, inclinação, arco e pincelada.
  var DIRECTIONS = {
    luxo_dourado: { titulo: "Luxo dourado", apoio: { fam: "NX Bodoni", w: 700, metal: "champagne", caps: true },
      gancho: { fam: "NX Bodoni", w: 800, metal: "gold", caps: true }, sub: { fam: "NX Cormorant", w: 600 },
      tilt: -4, pincelada: { rgb: [40, 6, 14], alpha: 0.55, h: 0.9 }, sublinhado: true, ratioApoio: 0.68 },
    editorial_classico: { titulo: "Editorial clássico", apoio: { fam: "NX Playfair", w: 700, metal: "champagne", caps: true },
      gancho: { fam: "NX Playfair", w: 900, metal: "champagne", caps: true }, sub: { fam: "NX Cormorant", w: 500 },
      tilt: -2, pincelada: null, sublinhado: false, ratioApoio: 0.70 },
    esportivo_impacto: { titulo: "Esportivo de impacto", apoio: { fam: "NX Oswald", w: 700, metal: "champagne", caps: true },
      gancho: { fam: "NX Montserrat", w: 800, metal: "gold", caps: true }, sub: { fam: "NX Oswald", w: 700 },
      tilt: -6, pincelada: { rgb: [10, 10, 10], alpha: 0.7, h: 0.8 }, sublinhado: false, ratioApoio: 0.55 },
    moderno_tecnologia: { titulo: "Moderno tecnológico", apoio: { fam: "NX Montserrat", w: 800, metal: "champagne", caps: true },
      gancho: { fam: "NX Montserrat", w: 800, metal: "champagne", caps: true }, sub: { fam: "NX Montserrat", w: 800 },
      tilt: 0, pincelada: null, sublinhado: false, ratioApoio: 0.75 },
    delicado_manuscrito: { titulo: "Delicado manuscrito", apoio: { fam: "NX Cinzel", w: 700, metal: "champagne", caps: true },
      gancho: { fam: "NX Pinyon", w: 400, metal: "gold", caps: false }, sub: { fam: "NX Cormorant", w: 500 },
      tilt: -5, pincelada: null, sublinhado: true, ratioApoio: 0.72 }
  };

  // Seleção determinística por tags do produto/nicho (a IA não decide tipografia aqui).
  function pickDirection(tags) {
    var t = " " + String(tags || "").toLowerCase() + " ";
    if (/esport|fitness|suplement|academia|treino|boxe/.test(t)) return "esportivo_impacto";
    if (/tecnolog|eletron|gadget|software|celular|fone/.test(t)) return "moderno_tecnologia";
    if (/infantil|brinquedo|bebe|bebê|kids|criança/.test(t)) return "delicado_manuscrito";
    if (/editorial|livro|educa|servi[çc]o|sa[úu]de|cl[ií]nica/.test(t)) return "editorial_classico";
    return "luxo_dourado";
  }

  // ---- carregamento e verificação de fontes -------------------------------------------------
  var fontsOk = false, fontsErr = null;
  // urlOf(file) -> URL do WOFF2 (padrão: pasta fonts/ relativa). Testes podem passar data URLs.
  function loadFonts(urlOf) {
    if (typeof document === "undefined" || !document.fonts || typeof FontFace === "undefined") {
      fontsErr = "ambiente sem FontFace"; return Promise.resolve(false);
    }
    var resolve = urlOf || function (f) { return "fonts/" + f; };
    var jobs = FACES.map(function (f) {
      var face = new FontFace(f.fam, "url(" + resolve(f.file) + ") format('woff2')", { weight: String(f.weight), style: f.style });
      return face.load().then(function (loaded) { document.fonts.add(loaded); return true; });
    });
    return Promise.all(jobs).then(function () {
      fontsOk = FACES.every(function (f) { return document.fonts.check(f.style + " " + f.weight + " 40px '" + f.fam + "'"); });
      if (!fontsOk) fontsErr = "verificação document.fonts.check falhou";
      return fontsOk;
    }).catch(function (e) { fontsErr = String(e && e.message || e); fontsOk = false; return false; });
  }

  function font(w, style, size, fam) { return (style === "italic" ? "italic " : "") + w + " " + Math.round(size) + "px '" + fam + "'"; }
  function setFont(ctx, f, size) { ctx.font = f.style === "italic" ? "italic " + f.w + " " + Math.round(size) + "px '" + f.fam + "'" : f.w + " " + Math.round(size) + "px '" + f.fam + "'"; }
  function textW(ctx, t, f, size) { setFont(ctx, f, size); return ctx.measureText(t).width; }

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // quebra em até 2 linhas equilibradas; gancho sempre na 2ª linha
  function autoSplit(ctx, text, maxW, fApoio, sizeApoio) {
    var words = String(text).trim().split(/\s+/).filter(Boolean);
    if (words.length <= 2) return [words.join(" ")];
    var best = null;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
      var wb = textW(ctx, b, fApoio, sizeApoio), wa = textW(ctx, a, fApoio, sizeApoio);
      if (wa <= maxW && wb <= maxW) { var w = Math.max(wa, wb); if (!best || w < best.w) best = { lines: [a, b], w: w }; }
    }
    return best ? best.lines : null;
  }

  // ---- pincelada com cerdas -----------------------------------------------------------------
  // Dezenas de traços finos com opacidade variável, falhas de tinta (dry brush) e bordas que se
  // desfazem. Não é um polígono preenchido.
  function bristleBrush(ctx, x0, x1, yc, h, rnd, cfg) {
    var r = cfg.rgb, n = 150;
    for (var i = 0; i < n; i++) {
      var yy = yc + (rnd() - 0.5) * h;
      var edge = Math.abs((yy - yc) / (h / 2)); // 0 no centro, 1 na borda
      var fadeY = Math.pow(Math.max(0, 1 - edge * edge), 0.7);
      var lw = 0.6 + rnd() * 2.2;
      var a = cfg.alpha * fadeY * (0.25 + rnd() * 0.75);
      if (a < 0.02) continue;
      var segs = 3 + Math.floor(rnd() * 4), x = x0 + rnd() * (x1 - x0) * 0.05;
      var bow = (rnd() - 0.5) * h * 0.25;
      for (var s = 0; s < segs; s++) {
        var len = (x1 - x0) / segs * (0.55 + rnd() * 0.5);
        var gap = rnd() < 0.28; // falha de tinta
        if (!gap) {
          var t = (x - x0) / (x1 - x0), tp = Math.sin(Math.PI * Math.min(1, Math.max(0, t))); // afina nas pontas
          ctx.beginPath();
          ctx.strokeStyle = "rgba(" + r[0] + "," + r[1] + "," + r[2] + "," + (a * (0.35 + 0.65 * tp)).toFixed(3) + ")";
          ctx.lineWidth = lw;
          ctx.moveTo(x, yy);
          ctx.quadraticCurveTo(x + len / 2, yy + bow, x + len, yy + (rnd() - 0.5) * 2);
          ctx.stroke();
        }
        x += len;
      }
    }
    // corpo de tinta suave por baixo dos traços (evita aspecto de rabisco)
    var g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, "rgba(" + r + ",0)"); g.addColorStop(0.18, "rgba(" + r + "," + (cfg.alpha * 0.5) + ")");
    g.addColorStop(0.82, "rgba(" + r + "," + (cfg.alpha * 0.5) + ")"); g.addColorStop(1, "rgba(" + r + ",0)");
    ctx.fillStyle = g; ctx.fillRect(x0, yc - h * 0.32, x1 - x0, h * 0.64);
  }

  // ---- texto com arco, metal e sombra em camadas --------------------------------------------
  function metalFill(ctx, stops, y0, y1) {
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(function (c, i) { g.addColorStop(i / (stops.length - 1), c); });
    return g;
  }
  function shadowPass(ctx, size, pass) {
    if (pass === 1) { ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = size * 0.35; ctx.shadowOffsetY = size * 0.07; }
    else { ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = size * 0.05; ctx.shadowOffsetY = size * 0.02; }
  }
  function arcLine(ctx, text, f, size, arcFrac, fillFor) {
    setFont(ctx, f, size);
    var total = ctx.measureText(text).width;
    var sag = arcFrac * total;
    var R = sag > 0.5 ? ((total * total) / 4 + sag * sag) / (2 * sag) : 1e9;
    var fill = fillFor(size);
    for (var pass = 1; pass <= 2; pass++) {
      var acc = 0;
      for (var i = 0; i < text.length; i++) {
        var ch = text[i], cw = (setFont(ctx, f, size), ctx.measureText(ch).width);
        var x = acc + cw / 2 - total / 2; acc += cw;
        if (ch === " ") continue;
        var th = x / R, px = R * Math.sin(th), py = R * (1 - Math.cos(th)); // pontas descem: arco ∩
        ctx.save();
        ctx.translate(px, py); ctx.rotate(th);
        setFont(ctx, f, size); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
        shadowPass(ctx, size, pass);
        ctx.fillStyle = fill; ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
    }
    ctx.shadowColor = "transparent";
    return { total: total, R: R };
  }

  // ---- desenho principal --------------------------------------------------------------------
  // opts: { headline, subheadline, direcao?, tags?, linhas? ["PRIMEIRA", "DOMINANTE"], seed? }
  // ok=false ⇒ nada foi pintado (canvas intacto).
  function drawHeadline(canvas, opts) {
    opts = opts || {};
    if (!fontsOk) return { ok: false, motivo: "fontes não carregadas (" + (fontsErr || "pendente") + ")" };
    var W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
    var dirKey = opts.direcao && DIRECTIONS[opts.direcao] ? opts.direcao : pickDirection(opts.tags);
    var D = DIRECTIONS[dirKey];
    var head = String(opts.headline || "").trim();
    var sub = String(opts.subheadline || "").trim();
    if (!head && !(opts.linhas && opts.linhas.length)) return { ok: false, motivo: "headline vazia" };
    if (sub && sub.split(/\s+/).filter(Boolean).length > 12) return { ok: false, motivo: "subheadline com mais de 12 palavras" };
    if (D.apoio.caps) head = head.toUpperCase();
    // V26: largura útil 87% (margem lateral 6,5%, acima do mínimo de 6%) para a headline maior
    // V28: área opcional (layouts horizontais): {x0,x1,y0,y1} em frações; sem área ⇒ comportamento V26 idêntico
    var A = opts.area || null;
    var maxW = A ? (A.x1 - A.x0) * W : W * 0.87;
    // faixa de texto: 30% no 9:16 e 4:5; formatos quadrados/horizontais podem pedir faixa maior (opts.faixa)
    var bandTop = A ? A.y0 * H : MARGIN.top * H, bandBottom = A ? A.y1 * H : (opts.faixa || MARGIN.band) * H;
    var fGancho = D.gancho, fApoio = D.apoio, fSub = D.sub;
    var explicit = opts.linhas && opts.linhas.length ? opts.linhas.map(function (l) { return String(l).toUpperCase(); }) : null;
    if (explicit && explicit.length > 2) return { ok: false, motivo: "no máximo 2 linhas" };
    var layout = null;
    // procura o maior corpo S que cabe em largura E altura (sem reduzir a headline por tentativa e erro)
    for (var S = Math.floor(W * 0.16); S >= Math.floor(W * 0.035); S -= 2) {
      var sG = S, sA = Math.round(S * D.ratioApoio);
      var lines = explicit;
      if (!lines) { var t0 = autoSplit(ctx, head, maxW, fApoio, sA); lines = t0; }
      if (!lines || lines.length > 2) continue;
      var two = lines.length === 2;
      var widthOk = lines.every(function (l, idx) { return textW(ctx, l, two && idx === 0 ? fApoio : fGancho, two && idx === 0 ? sA : sG) <= maxW; });
      if (!widthOk) continue;
      // V26: respiro entre linhas proporcional ao corpo (≈ +18 px em 9:16; medido sem encostar)
      var gap = S * 0.49;
      var topLocal = two ? -(CAP * sG + gap + CAP * sA) : -CAP * sG;
      var bottomLocal = (D.sublinhado ? S * 0.30 + S * 0.12 : S * 0.10);
      var tiltRad = D.tilt * Math.PI / 180;
      // V26: folga do topo medida (a inclinação já sobe só metade da largura útil; o restante vira respiro)
      var allowance = Math.max(4, ARC_FRAC * maxW) + Math.sin(Math.abs(tiltRad)) * (maxW / 2) * 0.4 + S * 0.05;
      var blockH = allowance + (bottomLocal - topLocal) + allowance * 0.2;
      var subSize = 0;
      if (sub) {
        for (var z = Math.round(S * 0.42); z >= 16; z -= 2) {
          if (textW(ctx, sub, fSub, z) <= maxW) { subSize = z; break; }
        }
        if (!subSize) continue;
      }
      var subH = sub ? S * 0.12 + subSize * 1.25 : 0;
      if (bandTop + blockH + subH > bandBottom) continue; // não cabe na faixa: tenta menor S
      layout = { S: S, sA: sA, sG: sG, lines: lines, two: two, gap: gap, topLocal: topLocal, bottomLocal: bottomLocal,
        allowance: allowance, subSize: subSize, subH: subH, tiltRad: tiltRad };
      break;
    }
    if (!layout) return { ok: false, motivo: "headline não cabe nas margens da faixa superior (com corpo mínimo)" };

    var L = layout, cx = A ? ((A.x0 + A.x1) / 2) * W : W / 2;
    var oy = bandTop + L.allowance - L.topLocal; // tinta real começa abaixo da margem de 10%
    var seed = opts.seed || 20260101, rnd = rng(seed);
    var geo = { direcao: dirKey, linhas: L.lines, S: L.S, tamanhos: L.two ? [L.sA, L.sG] : [L.sG], tiltDeg: D.tilt, cx: cx, oy: oy };

    ctx.save();
    ctx.translate(cx, oy); ctx.rotate(L.tiltRad);
    var yBaseGancho = 0;
    var yBaseApoio = L.two ? -(CAP * L.sG + L.gap) : null;
    // 1) pincelada com cerdas atrás do bloco (só se a direção pedir)
    if (D.pincelada) {
      var pw = A ? maxW * 0.92 : W * 0.80, cy = yBaseGancho - L.sG * 0.20;
      bristleBrush(ctx, -pw / 2, pw / 2, cy, L.sG * D.pincelada.h * 1.6, rnd, { rgb: D.pincelada.rgb, alpha: D.pincelada.alpha });
    }
    // 2) linha de apoio
    if (L.two) {
      var metalA = METAL[D.apoio.metal];
      ctx.save(); ctx.translate(0, yBaseApoio);
      arcLine(ctx, L.lines[0], fApoio, L.sA, ARC_FRAC, function (sz) { return metalFill(ctx, metalA, -CAP * sz, sz * 0.12); });
      ctx.restore();
    }
    // 3) frase de maior impacto comercial (gancho), com maior destaque
    var gancho = L.two ? L.lines[1] : L.lines[0];
    var metalG = METAL[D.gancho.metal];
    var gBase = L.two ? yBaseGancho : yBaseGancho;
    ctx.save(); ctx.translate(0, gBase);
    arcLine(ctx, gancho, fGancho, L.sG, ARC_FRAC, function (sz) { return metalFill(ctx, metalG, -CAP * sz, sz * 0.12); });
    ctx.restore();
    // 4) sublinhado em bézier (direções que pedem)
    if (D.sublinhado) {
      var uy = yBaseGancho + L.sG * 0.30, uw = W * 0.56;
      ctx.beginPath(); ctx.moveTo(-uw / 2, uy);
      ctx.bezierCurveTo(-uw / 4, uy + L.sG * 0.10, uw / 4, uy + L.sG * 0.10, uw / 2, uy - L.sG * 0.02);
      var gu = ctx.createLinearGradient(-uw / 2, 0, uw / 2, 0);
      gu.addColorStop(0, "rgba(233,196,106,0)"); gu.addColorStop(0.5, "#e9c46a"); gu.addColorStop(1, "rgba(233,196,106,0)");
      ctx.strokeStyle = gu; ctx.lineWidth = Math.max(3, L.sG * 0.05); ctx.lineCap = "round"; ctx.stroke();
    }
    ctx.restore();

    // 5) subheadline horizontal
    var subTop = oy + (L.bottomLocal) + L.S * 0.12;
    if (sub) {
      ctx.save();
      setFont(ctx, fSub, L.subSize); ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = L.subSize * 0.22; ctx.shadowOffsetY = L.subSize * 0.05;
      ctx.fillStyle = METAL.cream; ctx.fillText(sub, cx, subTop);
      ctx.restore();
    }
    var bottom = sub ? subTop + L.subSize * 1.25 : oy + L.bottomLocal;
    geo.bloco = { top: Math.round(oy + L.topLocal - L.allowance), bottom: Math.round(bottom) };
    geo.subSize = L.subSize;
    geo.dentroDaFaixa = bottom <= bandBottom + 1;
    return { ok: true, geometria: geo };
  }

  root.NXTypoEngine = {
    FACES: FACES, DIRECTIONS: DIRECTIONS, MARGIN: MARGIN,
    loadFonts: loadFonts, fontsReady: function () { return fontsOk; }, fontsError: function () { return fontsErr; },
    pickDirection: pickDirection, drawHeadline: drawHeadline
  };
})(typeof window !== "undefined" ? window : globalThis);
