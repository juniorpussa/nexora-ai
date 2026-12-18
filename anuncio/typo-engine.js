// NEXORA Premium Typography Engine (V23) — composição tipográfica DETERMINÍSTICA da faixa superior.
// Recursos: inclinação (−3° a −7°), arco por caractere, duas cores (dourado + champanhe), frase principal
// em destaque (até 112% do corpo de apoio), metal em gradiente, sombras em camadas, pincelada procedural
// e sublinhado em curva. Não depende de IA para escrever o texto. Margens: laterais ≥ 6%, superior ≥ 10%.
// Limitação: usa a pilha de fontes do sistema/navegador; NÃO há biblioteca de famílias licenciadas embutida.
(function (root) {
  var FONT_HEAD = "'Bodoni Moda', 'Playfair Display', Georgia, 'Times New Roman', serif";
  var FONT_SUB = "'Cormorant Garamond', 'Playfair Display', Georgia, serif";
  var MARGIN = { lat: 0.06, top: 0.10, band: 0.30 };
  var PALETTE = {
    gold: ["#fff4cf", "#e7c46a", "#a9781f"],
    champagne: ["#ffffff", "#d9e2ec", "#8fa3b8"],
    brush: ["#0e5a63", "#0a3b44", "#1b7480"],
    cream: "#fff3d6"
  };
  var CAP = 0.72; // altura aproximada de maiúsculas em fração do corpo

  // pseudo-aleatório determinístico (mesma peça → mesma pincelada)
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function setFont(ctx, weight, size, family) { ctx.font = (weight ? weight + " " : "") + Math.round(size) + "px " + family; }
  function textW(ctx, t, size, weight, family) { setFont(ctx, weight, size, family); return ctx.measureText(t).width; }
  function vgrad(ctx, y0, y1, stops) { var g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(function (c, i) { g.addColorStop(i / (stops.length - 1), c); }); return g; }

  // quebra em no máximo 2 linhas equilibradas; o gancho fica na 2ª linha
  function splitLines(ctx, text, maxW, size) {
    var words = String(text).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    var one = words.join(" ");
    if (words.length <= 3 && textW(ctx, one, size, "bold", FONT_HEAD) <= maxW) return [one];
    var best = null;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
      var wa = textW(ctx, a, size, "bold", FONT_HEAD), wb = textW(ctx, b, size, "bold", FONT_HEAD);
      if (wa <= maxW && wb <= maxW) { var worst = Math.max(wa, wb); if (!best || worst < best.worst) best = { lines: [a, b], worst: worst }; }
    }
    return best ? best.lines : null;
  }

  // linha com arco: cada caractere é girado sobre um arco de flecha "sag" (px)
  function arcLine(ctx, text, size, sagPx, fill, shadow) {
    var total = textW(ctx, text, size, "bold", FONT_HEAD);
    var R = sagPx > 0.5 ? ((total * total) / 4 + sagPx * sagPx) / (2 * sagPx) : 1e9;
    var acc = 0;
    setFont(ctx, "bold", size, FONT_HEAD);
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], cw = ctx.measureText(ch).width;
      var x = acc + cw / 2 - total / 2; acc += cw;
      if (ch === " ") continue;
      var th = x / R;
      var px = R * Math.sin(th), py = -(R * (1 - Math.cos(th)));
      ctx.save();
      ctx.translate(px, py); ctx.rotate(th);
      setFont(ctx, "bold", size, FONT_HEAD); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      if (shadow) shadow(size);
      ctx.fillStyle = fill; ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
    return total;
  }

  // Desenha título + subheadline. opts: { headline, subheadline, tiltDeg?, seed? }
  // Valida TUDO antes de pintar: ok=false ⇒ o canvas não foi alterado.
  function drawHeadline(canvas, opts) {
    opts = opts || {};
    var W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
    var head = String(opts.headline || "").trim();
    var sub = String(opts.subheadline || "").trim();
    if (!head) return { ok: false, motivo: "headline vazia" };
    if (sub && sub.split(/\s+/).filter(Boolean).length > 12) return { ok: false, motivo: "subheadline com mais de 12 palavras" };
    // largura útil de 80% (margem lateral ≥ 10%): folga para o arco e a inclinação, que deslocam as pontas
    var maxW = W * 0.80;
    var bandTop = MARGIN.top * H, bandBottom = MARGIN.band * H;

    // 1) maior corpo S que cabe em até 2 linhas
    var S = 0, lines = null;
    for (var s = Math.floor(W * 0.16); s >= Math.floor(W * 0.04); s -= 2) {
      var L = splitLines(ctx, head, maxW / 1.12, s); // linha de destaque = 1,12·S
      if (L && L.length <= 2) { S = s; lines = L; break; }
    }
    if (!lines) return { ok: false, motivo: "headline não cabe em 2 linhas dentro das margens" };
    var two = lines.length === 2;
    var s1 = two ? S * 0.80 : S, s2 = two ? S * 1.12 : S;
    var emph = two ? lines[1] : lines[0], apoio = two ? lines[0] : null;
    var gap = S * 0.12;

    // 2) subheadline: cabe em uma linha com corpo entre 30% e 45% do S
    var subSize = 0;
    if (sub) {
      for (var z = Math.round(S * 0.45); z >= Math.round(W * 0.03); z -= 2) {
        if (textW(ctx, sub, z, "italic", FONT_SUB) <= maxW) { subSize = z; break; }
      }
      if (!subSize) return { ok: false, motivo: "subheadline não cabe em uma linha dentro das margens" };
    }

    // 3) layout em coordenadas locais (linha de base da frase principal = y=0)
    var yB = 0;
    var yA = two ? yB - CAP * s2 - gap - 0 : null; // base da linha de apoio
    var topLocal = two ? yA - CAP * s1 : yB - CAP * s2;
    var underY = yB + s2 * 0.30;
    var bottomLocal = underY + s2 * 0.12;
    var blockH = bottomLocal - topLocal;
    var tilt = (opts.tiltDeg != null ? opts.tiltDeg : -4) * Math.PI / 180;
    var cx = W / 2;
    var tiltRad = (opts.tiltDeg != null ? opts.tiltDeg : -4) * Math.PI / 180;
    // folga para o arco (pontas sobem sag2) e para a inclinação (uma ponta sobe sin(tilt)·metade da linha)
    var allowance = Math.max(10, S * 0.32) + Math.sin(Math.abs(tiltRad)) * (maxW / 2) + S * 0.05;
    var oy = bandTop + allowance - topLocal; // tinta real começa abaixo da margem superior de 10%
    var subTop = oy + bottomLocal + S * 0.22;
    if (sub && subTop + subSize * 1.25 > bandBottom) return { ok: false, motivo: "bloco não cabe na faixa superior de 30%" };

    var rand = rng(opts.seed || 20260101);
    var geo = { cx: cx, oy: oy, tiltDeg: tilt * 180 / Math.PI, S: S, s1: s1, s2: s2, linhas: lines.length,
      pincelada: true, sublinhado: true, subSize: subSize, subTop: subTop };

    // 4) pintura do bloco inclinado
    ctx.save();
    ctx.translate(cx, oy); ctx.rotate(tilt);

    // 4a) pincelada procedural atrás da frase principal (bordas irregulares, azul-petróleo, dupla camada)
    var pw = W * 0.80, pBase = yB - s2 * 0.09, N = 22;
    var topPts = [], botPts = [];
    for (var k = 0; k <= N; k++) {
      var t = k / N, x = -pw / 2 + pw * t;
      topPts.push([x, pBase - s2 * 0.62 + (rand() - 0.5) * s2 * 0.18 + Math.sin(t * Math.PI) * s2 * 0.08]);
      botPts.push([x, pBase + s2 * 0.44 + (rand() - 0.5) * s2 * 0.22 - Math.sin(t * Math.PI) * s2 * 0.05]);
    }
    ctx.save();
    ctx.beginPath(); ctx.moveTo(topPts[0][0], topPts[0][1]);
    topPts.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
    for (var q = botPts.length - 1; q >= 0; q--) ctx.lineTo(botPts[q][0], botPts[q][1]);
    ctx.closePath();
    var gb = ctx.createLinearGradient(-pw / 2, 0, pw / 2, 0);
    gb.addColorStop(0, "rgba(14,90,99,0)"); gb.addColorStop(0.2, "rgba(14,90,99,0.85)");
    gb.addColorStop(0.8, "rgba(27,116,128,0.85)"); gb.addColorStop(1, "rgba(27,116,128,0)");
    ctx.fillStyle = gb; ctx.fill();
    ctx.restore();

    // 4b) sombra em camadas (duas passadas: contato escuro + difusa)
    function shadow(sz) {
      ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = sz * 0.10; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = sz * 0.03;
    }
    // 4c) linha de apoio (dourado metálico)
    if (two) {
      ctx.save(); ctx.translate(0, yA);
      arcLine(ctx, apoio, s1, Math.max(6, S * 0.22), vgrad(ctx, -CAP * s1, s1 * 0.12, PALETTE.gold), shadow);
      ctx.restore();
      ctx.shadowColor = "transparent";
    }
    // 4d) frase principal (champanhe/prata, maior destaque)
    arcLine(ctx, emph, s2, Math.max(10, S * 0.32), vgrad(ctx, -CAP * s2, s2 * 0.12, PALETTE.champagne), shadow);
    ctx.shadowColor = "transparent";

    // 4e) sublinhado curvo (bézier) sob a frase principal
    var uw = pw * 0.56;
    ctx.beginPath(); ctx.moveTo(-uw / 2, underY);
    ctx.bezierCurveTo(-uw / 4, underY + s2 * 0.10, uw / 4, underY + s2 * 0.10, uw / 2, underY - s2 * 0.02);
    var gu = ctx.createLinearGradient(-uw / 2, 0, uw / 2, 0);
    gu.addColorStop(0, "rgba(233,196,106,0)"); gu.addColorStop(0.5, "#e7c46a"); gu.addColorStop(1, "rgba(233,196,106,0)");
    ctx.strokeStyle = gu; ctx.lineWidth = Math.max(3, s2 * 0.05); ctx.lineCap = "round"; ctx.stroke();
    ctx.restore();

    // 5) subheadline horizontal, creme, itálico
    if (sub) {
      ctx.save();
      setFont(ctx, "italic", subSize, FONT_SUB); ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = subSize * 0.2; ctx.shadowOffsetY = subSize * 0.05;
      ctx.fillStyle = PALETTE.cream; ctx.fillText(sub, cx, subTop);
      ctx.restore();
    }
    geo.bloco = { top: oy + topLocal, bottom: sub ? subTop + subSize * 1.25 : oy + bottomLocal };
    geo.dentroDaFaixa = geo.bloco.top >= bandTop - 1 && geo.bloco.bottom <= bandBottom + 1;
    return { ok: true, geometria: geo };
  }

  root.NXTypoEngine = { drawHeadline: drawHeadline, PALETTE: PALETTE, MARGIN: MARGIN };
})(typeof window !== "undefined" ? window : globalThis);
