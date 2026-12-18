/* NEXORA CREATIVE STUDIO V1.0 — motor puro (sem rede, sem DOM).
 * Usado pelo navegador (studio-ui.js, via window.NXStudio), pelo servidor (functions/api/creative-studio.js)
 * e pelos testes (tests/studio.cjs, via require). Não contém chaves nem chamadas pagas. */
(function (root) {
  "use strict";

  // ───────── formatos (dimensões exatas de exportação) ─────────
  var FORMATS = {
    "9:16": { w: 1080, h: 1920, label: "9:16 · Stories / Reels / TikTok" },
    "4:5": { w: 1080, h: 1350, label: "4:5 · Feed" },
    "1:1": { w: 1080, h: 1080, label: "1:1 · Quadrado" },
    "16:9": { w: 1280, h: 720, label: "16:9 · Horizontal" }
  };
  var FORMAT_KEYS = Object.keys(FORMATS);

  // ───────── zonas seguras ─────────
  // 9:16 (TikTok): texto/CTA só até 72,5% da altura (regra v7.4/v7.6). Demais formatos: sem especificação oficial verificada
  // ⇒ margens conservadoras marcadas como "não verificadas" (nada é inventado).
  function safeZone(fmt) {
    var f = FORMATS[fmt];
    if (!f) throw new Error("FORMATO_INVALIDO");
    if (fmt === "9:16") return { top: 0.14, bottom: 0.725, side: 0.06, verified: true, platform: "TikTok (72,5%)" };
    return { top: 0.08, bottom: 0.92, side: 0.06, verified: false, platform: "não verificada" };
  }

  // ───────── tokens de direção artística (50) ─────────
  // Agrupados em 6 direções. Cada token é uma instrução de cena/luz/câmera para o motor de fundo (sem produto, sem texto).
  var DIRECTION_TOKENS = [
    // estúdio de luxo (10)
    ["LX01", "luxo", "white Carrara marble slab with soft specular reflections"],
    ["LX02", "luxo", "pale glossy acrylic surface with a clean cool rim light"],
    ["LX03", "luxo", "warm champagne silk drape softly out of focus"],
    ["LX04", "luxo", "soft blush gradient seamless backdrop with a cool teal accent light"],
    ["LX05", "luxo", "light taupe velvet backdrop with a single soft key light"],
    ["LX06", "luxo", "pale travertine slab with subtle veins and a glossy floor reflection"],
    ["LX07", "luxo", "ivory stone surface and diffused window light"],
    ["LX08", "luxo", "soft sky-blue studio with teal edge light haze"],
    ["LX09", "luxo", "frosted glass shelf over a soft blush gradient"],
    ["LX10", "luxo", "light oak table with brushed metal accents"],
    // lifestyle (9)
    ["LS01", "lifestyle", "sunlit wooden shelf in a calm modern living room"],
    ["LS02", "lifestyle", "marble kitchen counter with blurred morning window"],
    ["LS03", "lifestyle", "linen tablecloth and ceramic tray in soft daylight"],
    ["LS04", "lifestyle", "bathroom vanity with folded towels and warm lamp"],
    ["LS05", "lifestyle", "beige sofa corner with out-of-focus plants"],
    ["LS06", "lifestyle", "bedroom nightstand with linen and warm late-afternoon glow"],
    ["LS07", "lifestyle", "cafe table with wood grain and bokeh street light"],
    ["LS08", "lifestyle", "outdoor terrace stone ledge with soft shade"],
    ["LS09", "lifestyle", "clean workspace desk with paper and plant blur"],
    // demonstração (9) — ambiente de uso, SEM mãos e sem ação física (a ação real não é gerada pela IA)
    ["DM01", "demonstracao", "clean bench with a neat tray ready for use"],
    ["DM02", "demonstracao", "vanity station with organized accessories around the central area"],
    ["DM03", "demonstracao", "gym bench with rubber mat and soft directional light"],
    ["DM04", "demonstracao", "kitchen island with a wooden board and diffused light"],
    ["DM05", "demonstracao", "workshop table with a neutral grey mat"],
    ["DM06", "demonstracao", "bathroom shelf with stone tile and clean highlights"],
    ["DM07", "demonstracao", "office desk with a minimal blotter and soft shadow"],
    ["DM08", "demonstracao", "outdoor picnic board in warm side light"],
    ["DM09", "demonstracao", "studio table with a seamless light grey sweep"],
    // macro (8) — fundo desfocado para leitura de detalhe
    ["MC01", "macro", "extreme shallow depth of field, bokeh of warm lights"],
    ["MC02", "macro", "soft gradient background with a specular streak"],
    ["MC03", "macro", "brushed aluminium surface, narrow highlight band"],
    ["MC04", "macro", "matte warm grey field with a single rim light"],
    ["MC05", "macro", "pastel colour gradient, very soft focus"],
    ["MC06", "macro", "water-like glossy reflection on pale glass"],
    ["MC07", "macro", "fabric weave texture out of focus, raking light"],
    ["MC08", "macro", "cool blue studio haze with fine light grain"],
    // minimalismo (7)
    ["MN01", "minimalista", "single solid tone seamless backdrop with generous negative space"],
    ["MN02", "minimalista", "pale stone floor and plain wall with one soft shadow"],
    ["MN03", "minimalista", "off-white paper sweep and gentle gradient"],
    ["MN04", "minimalista", "terracotta plain backdrop with clean geometry"],
    ["MN05", "minimalista", "sage green plain background with calm light"],
    ["MN06", "minimalista", "soft grey concrete plane and flat even light"],
    ["MN07", "minimalista", "pure white cyclorama with long soft shadow"],
    // publicidade de alto impacto (7)
    ["IM01", "impacto", "bold saturated colour block split with dramatic contrast"],
    ["IM02", "impacto", "dynamic diagonal light beams over a bright clean stage"],
    ["IM03", "impacto", "vivid gradient spotlight with strong directional shadows"],
    ["IM04", "impacto", "high contrast rim light and smoke haze in the background"],
    ["IM05", "impacto", "geometric block stack with confident colour accent"],
    ["IM06", "impacto", "electric colour gradient with crisp hard shadow"],
    ["IM07", "impacto", "bright stage floor with a warm sweeping light"]
  ];
  var DIRECTIONS = ["luxo", "lifestyle", "demonstracao", "macro", "minimalista", "impacto"];
  var DIRECTION_LABELS = {
    luxo: "Estúdio de luxo", lifestyle: "Lifestyle", demonstracao: "Demonstração",
    macro: "Macro", minimalista: "Minimalismo", impacto: "Alto impacto comercial"
  };
  var STYLES = {
    solido: { label: "Sólido", prompt: "clean solid colour backdrop" },
    glass: { label: "Glassmorphism", prompt: "frosted glass panels and soft translucent reflections in the background" },
    "3d": { label: "3D", prompt: "three-dimensional rendered stage with geometric stage and soft global illumination" }
  };
  function tokensFor(direction) {
    return DIRECTION_TOKENS.filter(function (t) { return t[1] === direction; }).map(function (t) { return { id: t[0], dir: t[1], text: t[2] }; });
  }

  // ───────── alegações proibidas (nunca inventadas) ─────────
  var BLOCK_RX = /(desconto|promo[çc][ãa]o|\bpromo\b|\boferta|\boff\b|frete\s*gr[áa]tis|\bgr[áa]tis\b|cupom|estoque|[úu]ltimas?\s+unidades|garantia|depoimento|avalia[çc][ãa]o|mais\s+vendid|melhor\s+do\s+mundo|n[º°o]\s*1\b|\bcura\b|milagr|emagrece|resultado\s+garantido|%|R\$|\bdias?\s+gr[áa]tis)/i;
  function claimIssues(text) {
    var s = String(text || "");
    var m = BLOCK_RX.exec(s);
    return m ? [m[0]] : [];
  }

  // ───────── copy: headlines só com dados fornecidos pelo usuário ─────────
  // Headlines AIDA (atenção → interesse → desejo). Usam SOMENTE nome, benefício e público informados pelo usuário.
  var HEADLINE_TEMPLATES = [
    function (p, b) { return p + ": " + b; },
    function (p, b, a) { return a ? "Pensado para " + a + ": " + b.charAt(0).toLowerCase() + b.slice(1) + "." : b + " com " + p + "."; },
    function (p) { return "Por que escolher o " + p + "?"; },
    function (p, b) { return p + " — " + b; },
    function (p, b) { return "Seu " + p.toLowerCase() + " com " + b.charAt(0).toLowerCase() + b.slice(1) + "."; },
    function (p, b) { return p + ": o detalhe que faz diferença — " + b.charAt(0).toLowerCase() + b.slice(1) + "."; },
    // AIDA: atenção (pergunta sobre a necessidade informada), interesse e desejo (sem benefício inventado)
    function (p, b) { return "Precisa de " + b.charAt(0).toLowerCase() + b.slice(1) + "?"; },
    function (p, b) { return p + " que entrega " + b.charAt(0).toLowerCase() + b.slice(1) + "."; },
    // modelos curtos (cabem em 45 caracteres mesmo com nomes longos)
    function (p, b) { return b + "."; },
    function (p, b, a) { return a ? "Feito para " + a + "." : p + "."; }
  ];
  function cap(s) { s = String(s || "").trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function trimTo(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }

  function buildCopy(input, seed) {
    var name = trimTo(input && input.productName, 60);
    var benefits = (input && Array.isArray(input.benefits) ? input.benefits : [])
      .map(function (b) { return trimTo(b, 80); }).filter(Boolean).slice(0, 3);
    var issues = [];
    if (!name) issues.push("NOME_AUSENTE");
    if (!benefits.length) issues.push("BENEFICIO_AUSENTE");
    [name].concat(benefits).forEach(function (t) { claimIssues(t).forEach(function (i) { issues.push("ALEGACAO_PROIBIDA:" + i); }); });
    if (issues.length) return { ok: false, issues: issues };
    var idx = Math.abs(Number(seed) || 0) % HEADLINE_TEMPLATES.length;
    var aud = trimTo(input && input.audience, 40).replace(/[.!?]+$/, "");
    // V4: headline magnética de até 45 caracteres (escolhe o primeiro modelo que cabe, a partir da semente)
    var bcap = cap(benefits[0]).replace(/[.!?]+$/, "");
    var fitting = HEADLINE_TEMPLATES.map(function (t) { return t(name, bcap, aud); }).filter(function (h) { return h.length <= 45; });
    var headline = fitting.length ? fitting[idx % fitting.length] : trimTo(HEADLINE_TEMPLATES[idx](name, bcap, aud), 45);
    // subheadline persuasiva: primeiro benefício informado, até 85 caracteres
    var subheadline = trimTo(benefits[0] || "", 85);
    return { ok: true, headline: headline, subheadline: subheadline, benefits: benefits, productName: name };
  }

  // ───────── CTA ─────────
  function onlyDigits(s) { return String(s || "").replace(/\D+/g, ""); }
  function buildCta(opts) {
    opts = opts || {};
    var type = String(opts.type || "");
    if (type === "whatsapp") {
      var d = onlyDigits(opts.whatsapp);
      if (d.length === 10 || d.length === 11) d = "55" + d;
      if (!/^55\d{10,11}$/.test(d)) return { ok: false, issue: "WHATSAPP_INVALIDO" };
      var ddd = d.slice(2, 4), rest = d.slice(4);
      var num = rest.length === 9 ? rest.slice(0, 5) + "-" + rest.slice(5) : rest.slice(0, 4) + "-" + rest.slice(4);
      return { ok: true, type: type, text: "Chame no WhatsApp: (" + ddd + ") " + num, href: "https://wa.me/" + d };
    }
    if (type === "link_bio") return { ok: true, type: type, text: "Clique no link da bio" };
    if (type === "sacolinha") {
      // exclusivamente com suporte comercial correspondente (ex.: produto com sacolinha ativa no TikTok Shop)
      if (opts.commercialSupport !== true) return { ok: false, issue: "SACOLINHA_SEM_SUPORTE" };
      return { ok: true, type: type, text: "Toque na sacolinha e garanta a sua!" };
    }
    if (type === "custom") {
      var t = trimTo(opts.text, 40);
      if (!t) return { ok: false, issue: "TEXTO_VAZIO" };
      var ci = claimIssues(t);
      if (ci.length) return { ok: false, issue: "ALEGACAO_PROIBIDA:" + ci[0] };
      return { ok: true, type: type, text: t };
    }
    return { ok: false, issue: "CTA_INVALIDO" };
  }

  // ───────── layout (matemática pura, em pixels do formato) ─────────
  function estLines(text, fontPx, maxW) {
    var charW = fontPx * 0.56, perLine = Math.max(1, Math.floor(maxW / charW));
    var words = String(text || "").split(" "), lines = 1, cur = 0;
    words.forEach(function (w) {
      var add = (cur ? 1 : 0) + w.length;
      if (cur + add > perLine) { lines++; cur = w.length; } else cur += add;
    });
    return lines;
  }
  function computeLayout(fmt, copy, productAspect) {
    var f = FORMATS[fmt], z = safeZone(fmt), W = f.w, H = f.h;
    var x0 = Math.round(W * z.side), x1 = Math.round(W * (1 - z.side));
    var top = Math.round(H * z.top), bottom = Math.round(H * z.bottom);
    var aspect = productAspect > 0 ? productAspect : 1;
    if (W / H > 1.2) {
      // horizontal: texto à esquerda, produto à direita (zona segura vertical inteira)
      var colW = Math.round(W * 0.42), prodX = Math.round(W * 0.52), prodW = x1 - prodX;
      var prodH = Math.min(bottom - top, Math.round(prodW / aspect));
      var fsH = Math.round(H * 0.10);
      return {
        W: W, H: H, zone: z,
        headline: { x: x0, y: top, w: colW, fontPx: fsH, lines: estLines(copy.headline, fsH, colW) },
        product: { cx: prodX + prodW / 2, baseY: Math.round((top + bottom) / 2 + prodH / 2), w: prodW, h: prodH },
        cta: { x: x0, y: bottom - Math.round(H * 0.11), w: colW, h: Math.round(H * 0.09) },
        benefitsFontPx: Math.round(H * 0.05)
      };
    }
    var fs = Math.round(W * 0.062), benefitsFs = Math.round(W * 0.038);
    var headLines = estLines(copy.headline, fs, x1 - x0);
    var headH = headLines * Math.round(fs * 1.15);
    var benH = (copy.benefits || []).length * Math.round(benefitsFs * 1.35);
    var ctaH = Math.round(W * 0.088), ctaY = bottom - ctaH;
    var textBottom = top + headH + 12 + benH + 14;
    var prodTop = textBottom + Math.round(H * 0.01), prodBottom = ctaY - Math.round(H * 0.02);
    var maxH = Math.max(1, prodBottom - prodTop), maxW = Math.round(W * 0.78);
    var prodH = Math.min(maxH, Math.round(maxW / aspect)), prodW = Math.round(prodH * aspect);
    return {
      W: W, H: H, zone: z,
      headline: { x: x0, y: top, w: x1 - x0, fontPx: fs, lines: headLines, h: headH },
      benefits: { x: x0, y: top + headH + 12, w: x1 - x0, fontPx: benefitsFs, h: benH },
      product: { cx: Math.round(W / 2), baseY: prodTop + prodH, w: prodW, h: prodH },
      cta: { x: x0, y: ctaY, w: x1 - x0, h: ctaH },
      benefitsFontPx: benefitsFs
    };
  }

  // ───────── prompts do fundo (sem produto, sem texto) ─────────
  var NEGATIVE = "no product, no text, no letters, no logos, no watermark, no price, no labels, no people, no hands, no extra objects in the centre";
  function backdropPrompt(opt) {
    var toks = (opt.directionIds || []).map(function (id) {
      var t = DIRECTION_TOKENS.filter(function (x) { return x[0] === id; })[0];
      return t ? t[2] : null;
    }).filter(Boolean).slice(0, 3);
    var st = STYLES[opt.style] || STYLES.solido;
    var f = FORMATS[opt.fmt] || FORMATS["9:16"];
    return "Empty premium studio set for commercial product photography, " + st.prompt + ". " +
      (toks.length ? toks.join(", ") + ". " : "") +
      "Clear empty area in the centre at about 60% of the height reserved for a product placed later; soft key light from the top, gentle rim light, realistic contact surface. " +
      "Shot like a Sony A7 IV with 85mm f/1.4 lens, shallow depth of field, high dynamic range, premium look. " +
      "Composition for " + f.w + "x" + f.h + " frame. Negative: " + NEGATIVE + ".";
  }

  // ───────── V2.0 · motor publicitário OpenAI (gpt-image) ─────────
  // O modelo cria a peça inteira (cena, produto, tipografia, CTA). Tamanhos de REQUISIÇÃO são tamanhos suportados
  // conhecidos; o recorte final até a proporção exata e a escala para 1080×1920 (etc.) são feitos no navegador
  // (sem deformação). Nenhum tamanho exato de 9:16 é afirmado como suportado pelo fornecedor.
  var AD_SIZES = {
    "9:16": { req: "1024x1536", crop: [9, 16] },
    "4:5": { req: "1024x1536", crop: [4, 5] },
    "1:1": { req: "1024x1024", crop: [1, 1] },
    "16:9": { req: "1536x1024", crop: [16, 9] }
  };
  function adRequestSize(fmt) {
    var s = AD_SIZES[fmt];
    if (!s) throw new Error("FORMATO_INVALIDO");
    var p = s.req.split("x");
    return { req: s.req, w: Number(p[0]), h: Number(p[1]), crop: s.crop };
  }
  // Recorte centralizado até a proporção do formato (sem esticar). Retorna o retângulo de origem.
  function adCropRect(srcW, srcH, crop) {
    var target = crop[0] / crop[1], sw = srcW, sh = srcH;
    if (srcW / srcH > target) sw = Math.round(srcH * target); else sh = Math.round(srcW / target);
    return { sx: Math.round((srcW - sw) / 2), sy: Math.round((srcH - sh) / 2), sw: sw, sh: sh };
  }
  function pct(x) { return String(Math.round(x * 1000) / 10).replace(/\.0$/, ""); }
  var AD_HUMAN = {
    none: "",
    adult: "One real adult person naturally interacting with the product in a functional way, natural skin texture, no text on clothes."
  };
  // Pessoas por nicho (não é mais proibição global): moda, praia e lingerie usam modelo adulto; os demais, nenhum.
  function humanFor(niche) {
    return /moda|praia|biqu[ií]|mai[oô]|lingerie|roupa|vestido|sunga|saída de praia|resort/i.test(String(niche || "")) ? "adult" : "none";
  }
  // ───────── V3 · biblioteca universal de direção publicitária (aplicação para qualquer produto/nicho) ─────────
  // Paletas: cor de destaque (CTA/títulos) + tons da cena. Nenhuma paleta padrão ouro/pedestal escuro.
  var AD_PALETTES = [
    { id: "rubi-solar", label: "Vermelho rubi e amarelo solar", scene: "warm ruby red and sunflower yellow accents on a neutral base", accent: "#FACC15", accentText: "#1A0A0A" },
    { id: "coral-areia", label: "Coral e areia", scene: "coral pink, sand and cream tones", accent: "#F472B6", accentText: "#2B0B18" },
    { id: "petroleo-menta", label: "Azul-petróleo e menta", scene: "deep teal, white and mint highlights", accent: "#5EEAD4", accentText: "#042F2E" },
    { id: "salvia-marfim", label: "Verde-sálvia e marfim", scene: "sage green, ivory and soft beige", accent: "#D9F99D", accentText: "#1A2E05" },
    { id: "grafite-laranja", label: "Grafite e laranja", scene: "graphite grey, white and vivid orange accents", accent: "#FB923C", accentText: "#1C1917" },
    { id: "lilas-branco", label: "Lilás e branco", scene: "lilac, soft violet and clean white", accent: "#C4B5FD", accentText: "#1E1B4B" }
  ];
  // Cenários por família. A família é escolhida pelo nicho (regex) e, se não casar, pela semente.
  var AD_SCENARIOS = [
    { id: "lifestyle", prompt: "lifestyle scene in a real everyday setting that fits how the product is used, natural daylight, lived-in details, no people" },
    { id: "demonstracao", prompt: "real use context: clean functional counter or workspace with the product ready to use, no hands" },
    { id: "editorial", prompt: "fashion editorial set on a seamless coloured paper sweep, magazine-quality light, no people" },
    { id: "estudio", prompt: "minimal studio set, soft gradient backdrop, single controlled key light" },
    { id: "macro", prompt: "macro commercial photography, shallow depth of field, crisp product edges, soft coloured bokeh" },
    { id: "praia", prompt: "bright outdoor seaside or poolside setting in warm natural light, sand or stone surface, no people" },
    { id: "cinematografico", prompt: "cinematic scene with atmospheric light, subtle haze, natural colour grading" },
    { id: "minimalismo", prompt: "minimalist composition, one solid tone surface, long soft shadow, generous negative space" },
    { id: "luxo", prompt: "luxury environment: polished stone or wood surface, refined reflections, restrained elegance" },
    { id: "esportivo", prompt: "dynamic sports environment, gym or outdoor texture, energetic directional light, no people" },
    { id: "tecnologico", prompt: "clean technology environment, brushed metal and glass surfaces, cool neutral light, precise highlights" }
  ];
  var AD_SCENARIO_RULES = [
    [/(biqu|mai[oô]|moda praia|praia|ver[aã]o|piscina|surf)/i, "praia"],
    [/(esport|academia|fitness|treino|suplement|corrida|bike)/i, "esportivo"],
    [/(tech|eletr|gadget|celular|fone|smart|inform[aá]t|ferramenta)/i, "tecnologico"],
    [/(joia|rel[oó]gio|perfume|cosm[eé]t|luxo|premium|bolsa)/i, "luxo"],
    [/(cozinha|casa|decor|utens[ií]li|banheiro|limpeza|organiz)/i, "demonstracao"],
    [/(unha|manicure|esmalt|nail)/i, "macro"],
    [/(beleza|cabelo|maquiag|skincare|est[eé]tica|cosm[eé]t)/i, "estudio"],
    [/(moda|roupa|vestu|cal[cç]ad|acess[oó]ri)/i, "editorial"]
  ];
  // Família de direção (tokens) derivada do cenário: a direção padrão é adaptativa ao nicho, nunca "luxo" fixo.
  var SCENARIO_TO_DIRECTION = { estudio: "minimalista", macro: "macro", lifestyle: "lifestyle", demonstracao: "demonstracao", editorial: "lifestyle", praia: "lifestyle", esportivo: "impacto", tecnologico: "minimalista", luxo: "luxo", minimalismo: "minimalista", cinematografico: "impacto" };
  function adaptiveDirection(niche, seed) {
    var sc = scenarioFor(niche, seed);
    return SCENARIO_TO_DIRECTION[sc.id] || "minimalista";
  }
  function scenarioFor(niche, seed) {
    var n = String(niche || ""), s = Math.abs(Number(seed) || 0);
    for (var i = 0; i < AD_SCENARIO_RULES.length; i++) {
      if (AD_SCENARIO_RULES[i][0].test(n)) {
        // a cada 3ª variação o cenário sai da família do nicho (variedade sem perder a coerência)
        if (s % 3 !== 2) return AD_SCENARIOS.filter(function (x) { return x.id === AD_SCENARIO_RULES[i][1]; })[0];
        break;
      }
    }
    return AD_SCENARIOS[s % AD_SCENARIOS.length];
  }
  // Composição = posição do produto × zona de texto × estilo de CTA. 5 × 5 × 2 = 50 padrões (fração do quadro).
  var AD_PLACEMENTS = [
    { id: "centro", prompt: "product centred as the hero, eye-level camera", box: [0.5, 0.55] },
    { id: "direita", prompt: "product on the right third of the frame, camera slightly low", box: [0.66, 0.55] },
    { id: "esquerda", prompt: "product on the left third of the frame, camera slightly high", box: [0.34, 0.55] },
    { id: "diagonal", prompt: "product on a diagonal axis with dynamic leading lines", box: [0.55, 0.5] },
    { id: "alto", prompt: "three-quarter top-down view of the product with generous foreground", box: [0.5, 0.62] }
  ];
  var AD_TEXT_ZONES = [
    // todas as zonas ficam dentro da faixa segura 14%–72,5% (9:16 TikTok) — o CTA nunca cai na área da interface
    { id: "topo", head: [0.07, 0.15, 0.86, 0.2], cta: [0.1, 0.62, 0.8, 0.06] },
    { id: "base", head: [0.07, 0.42, 0.86, 0.2], cta: [0.1, 0.65, 0.8, 0.06] },
    { id: "lado-esq", head: [0.06, 0.2, 0.44, 0.3], cta: [0.06, 0.6, 0.4, 0.06] },
    { id: "lado-dir", head: [0.5, 0.2, 0.44, 0.3], cta: [0.54, 0.6, 0.4, 0.06] },
    { id: "topo-dividido", head: [0.07, 0.15, 0.86, 0.15], cta: [0.3, 0.64, 0.4, 0.06] }
  ];
  var AD_CTA_STYLES = ["pill", "faixa"];
  var AD_COMPOSITIONS = [];
  AD_PLACEMENTS.forEach(function (p) {
    AD_TEXT_ZONES.forEach(function (z) {
      AD_CTA_STYLES.forEach(function (c) {
        AD_COMPOSITIONS.push({ id: p.id + "/" + z.id + "/" + c, placement: p, zone: z, ctaStyle: c, prompt: p.prompt });
      });
    });
  });
  // Tipografia publicitária: três famílias de hierarquia (fontes disponíveis no app; sem fontes externas)
  var AD_TYPO = [
    { id: "caixa-alta", headFont: "800 {px}px 'Montserrat', sans-serif", upper: true, accentWord: true },
    { id: "editorial", headFont: "italic 700 {px}px 'Playfair Display', Georgia, serif", upper: false, accentWord: false },
    { id: "limpa", headFont: "800 {px}px 'Montserrat', sans-serif", upper: false, accentWord: false }
  ];
  function paletteFor(seed) { return AD_PALETTES[Math.abs(Number(seed) || 0) % AD_PALETTES.length]; }
  function compositionFor(seed) { return AD_COMPOSITIONS[Math.abs(Number(seed) || 0) % AD_COMPOSITIONS.length]; }
  function typoFor(seed) { return AD_TYPO[Math.abs(Number(seed) || 0) % AD_TYPO.length]; }

  // Prompt de PLACA VISUAL (sem texto). Headline, benefícios e CTA são desenhados pelo app, editáveis sem nova geração.
  // Vale para qualquer produto, nicho, público e plataforma.
  // Cláusula com coordenadas (% do quadro) das áreas de texto: o produto deve ficar FORA delas.
  // ───────── V9 · auditoria de obediência e repetição (PURA, sem chamada paga, sem regeneração) ─────────
  // Entrada: itens com o PEDIDO (sceneId, poseId, commandIds) e o OBSERVADO na imagem (sceneId reconhecido ou null,
  // angle = família de ângulo observada, people, textVisible, fidelity[] = notas de fidelidade). Os IDs diferentes ou hashes
  // isolados NÃO são prova de diversidade: a decisão usa o que foi observado na imagem.
  // Saída: reprovada (desobediência ou repetição) | atencao (revisão humana) | sem_pendencias_tecnicas (NÃO é aprovação).
  function auditBatch(items) {
    var list = Array.isArray(items) ? items : [];
    var seen = {}; // por produto: cenários e ângulos já observados
    var results = list.map(function (it) {
      var rq = it.requested || {}, ob = it.observed || {}, key = String(it.product || ""), motivos = [], atencao = [];
      seen[key] = seen[key] || { scenes: [], angles: [], lights: [] };
      var sc = photoSceneById(rq.sceneId || ""), pz = photoPoseById(rq.poseId || "");
      if (sc && ob.sceneId !== sc.id) motivos.push("DESOBEDIENCIA_CENARIO: pedido " + sc.id + ", observado " + (ob.sceneId || "outro cenário"));
      if (pz && !pz.people && ob.angle !== poseFamily(pz.id)) motivos.push("DESOBEDIENCIA_POSE: pedido ângulo " + poseFamily(pz.id) + ", observado " + (ob.angle || "outro"));
      if (pz && pz.people && ob.people !== true) motivos.push("DESOBEDIENCIA_POSE: pose com pessoa pedida, sem pessoa observada");
      if (ob.sceneId && seen[key].scenes.indexOf(ob.sceneId) >= 0) motivos.push("REPETICAO_CENARIO: " + ob.sceneId + " já usado neste produto");
      if (!ob.people && ob.angle && seen[key].angles.indexOf(ob.angle) >= 0) motivos.push("REPETICAO_ANGULO: ângulo " + ob.angle + " já usado neste produto");
      if (Array.isArray(ob.fidelity) && ob.fidelity.length) atencao = atencao.concat(ob.fidelity.map(function (f) { return "FIDELIDADE: " + f; }));
      if (ob.textVisible) atencao.push("TEXTO_VISIVEL: conferir se é do produto original (nunca texto inventado)");
      var lightFam = (rq.commandIds || []).filter(function (id) { return lightIds().indexOf(id) >= 0; })[0] || null;
      if (lightFam && seen[key].lights.indexOf(lightFam) >= 0) atencao.push("ILUMINACAO_REPETIDA: " + lightFam + " já usado neste produto (alerta, não bloqueia)");
      if (lightFam) seen[key].lights.push(lightFam);
      if (ob.sceneId) seen[key].scenes.push(ob.sceneId);
      if (!ob.people && ob.angle) seen[key].angles.push(ob.angle);
      var verdict = motivos.length ? "reprovada" : atencao.length ? "atencao" : "sem_pendencias_tecnicas";
      return { id: it.id, product: key, verdict: verdict, motivos: motivos, atencao: atencao };
    });
    return { results: results, reprovadas: results.filter(function (r) { return r.verdict === "reprovada"; }).length, atencao: results.filter(function (r) { return r.verdict === "atencao"; }).length, regeneracaoAutomatica: false, nota: "Sem pendências técnicas NÃO é aprovação: a homologação exige aprovação visual humana." };
  }
  // ───────── V9.2 · escolha automática da técnica (pura). Hoje só DECIDE; a montagem com pixels originais ainda não está ligada. ─────────
  var RIGID_RX = /rel[óo]g|eletr|tecnolog|ferrament|alicate|chave|perfume|frasco|cosm[eé]tic|batom|suplement|whey|creatina|pote|decora|vaso|caneca|garrafa|fone|caixa|cabo|carregador|livro|caneta/i;
  var WEAR_RX = /moda|roupa|biqu[ií]|bikini|lingerie|vestido|camiseta|cal[çc]a|t[êe]nis|sapato|bolsa|acess[óo]rio|praia|sport|fitness|esporte|mochila|[óo]culos/i;
  // opts: { niche, commandIds, choice: 'auto'|'original'|'contextual' }. Escolha manual do usuário SEMPRE prevalece.
  function chooseTechnique(opts) {
    opts = opts || {};
    if (opts.choice === "original" || opts.choice === "contextual") return { tecnica: opts.choice, motivo: "escolha manual do usuário", manual: true };
    var n = String(opts.niche || ""), ids = Array.isArray(opts.commandIds) ? opts.commandIds : [];
    var ctx = ids.some(function (id) { return /UGC|POV|Lifestyle|Unboxing|SocialProof|Contextual/i.test(id); });
    if (WEAR_RX.test(n)) return { tecnica: "contextual", motivo: "produto vestido ou em uso: geração contextual com referência visual e validação de fidelidade", manual: false };
    if (ctx) return { tecnica: "contextual", motivo: "comandos de lifestyle/uso selecionados", manual: false };
    if (RIGID_RX.test(n)) return { tecnica: "original", motivo: "produto rígido: preservar a fotografia original recortada (rótulos, logotipos, cores e detalhes) com cenário, sombra e reflexo", manual: false };
    return { tecnica: "contextual", motivo: "sem regra específica para o nicho: geração contextual", manual: false };
  }
  // ───────── V14 · motor híbrido (produto RÍGIDO): a IA cria só o CENÁRIO; o produto entra como o RECORTE ORIGINAL (pixels reais).
  // Causa-raiz da perda de fidelidade: o prompt antigo pedia ao modelo "reproduzir o produto exato" — o modelo redesenha o produto a
  // cada geração (ornamentos, textos e peças mudam). Aqui o modelo nunca desenha o produto. Geometria ÚNICA: prompt e compositor usam hybridSlot.
  var HYB = { baseY: 0.70, hMax: 0.46, xMin: 0.04, xMax: 0.96 };
  // aspect = largura / altura do recorte. Retorna a caixa do produto em frações do quadro (sem deformar; dentro da faixa segura).
  function hybridSlot(fmt, placementId, cutAspect, hMax, cxOverride) {
    var f = FORMATS[fmt];
    if (!f) throw new Error("FORMATO_INVALIDO");
    var a = Number(cutAspect) > 0 ? Number(cutAspect) : 1;
    var pl = AD_PLACEMENTS.filter(function (p) { return p.id === placementId; })[0] || AD_PLACEMENTS[0];
    var h = Number(hMax) > 0 ? Number(hMax) : HYB.hMax, w = h * f.h * a / f.w;
    if (w > HYB.xMax - HYB.xMin) { w = HYB.xMax - HYB.xMin; h = w * f.w / (f.h * a); }
    var cxWanted = Number.isFinite(Number(cxOverride)) && cxOverride !== null ? Number(cxOverride) : pl.box[0];
    var cx = Math.min(HYB.xMax - w / 2, Math.max(HYB.xMin + w / 2, cxWanted));
    return { box: { x0: cx - w / 2, y0: HYB.baseY - h, x1: cx + w / 2, y1: HYB.baseY }, cx: cx, baseY: HYB.baseY, placement: pl.id, aspect: a };
  }
  // Busca CONJUNTA (texto × produto): a 1ª composição (a partir da semente) cuja zona de título/CTA não toca um produto
  // do maior tamanho possível. Mesma função no prompt (zona vazia) e no compositor (onde o recorte é desenhado).
  // Sem composição livre ⇒ null (rejeitado: nenhum texto sobre o produto).
  var HYB_HEIGHTS = [0.46, 0.42, 0.38, 0.34, 0.30, 0.26, 0.24, 0.22];
  // centro horizontal: o da composição primeiro; depois os lados (o produto pode ocupar o lado livre oposto ao texto)
  var HYB_CX = [null, 0.72, 0.28, 0.76, 0.24];
  function hybridComposition(fmt, seed, cutAspect, hasBenefits) {
    var f = FORMATS[fmt];
    if (!f) throw new Error("FORMATO_INVALIDO");
    var start = Math.abs(Number(seed) || 0) % AD_COMPOSITIONS.length, extra = hasBenefits ? 0.1 : 0;
    var px = function (r) { return { x: Math.round(r.x0 * f.w), y: Math.round(r.y0 * f.h), w: Math.round((r.x1 - r.x0) * f.w), h: Math.round((r.y1 - r.y0) * f.h) }; };
    for (var k = 0; k < AD_COMPOSITIONS.length; k++) {
      var comp = AD_COMPOSITIONS[(start + k) % AD_COMPOSITIONS.length];
      var head = rectFrac(comp.zone.head), headAll = { x0: head.x0, y0: head.y0, x1: head.x1, y1: head.y1 + extra };
      var cta = rectFrac(comp.zone.cta);
      for (var j = 0; j < HYB_HEIGHTS.length; j++) for (var c = 0; c < HYB_CX.length; c++) {
        var sl = hybridSlot(fmt, comp.placement.id, cutAspect, HYB_HEIGHTS[j], HYB_CX[c]), b = sl.box;
        var prod = { x0: b.x0 - 0.02, y0: b.y0 - 0.02, x1: b.x1 + 0.02, y1: b.y1 + 0.02 };
        if (overlapArea(headAll, prod) === 0 && overlapArea(cta, prod) === 0) {
          return { slot: sl, comp: comp, plan: { fmt: fmt, comp: comp, ctaStyle: comp.ctaStyle, rejected: false, head: px(headAll), cta: px(cta), product: px(b), conflict: false, overlap: 0, tried: k + 1 } };
        }
      }
    }
    return null;
  }
  function textRect(a) { var pc = function (v) { return Math.round(v * 100); }; return "x " + pc(a[0]) + "%-" + pc(a[0] + a[2]) + "%, y " + pc(a[1]) + "%-" + pc(a[1] + a[3]) + "%"; }
  function hybridPlateRule(slot) {
    var b = slot.box;
    return "PLATE ONLY (hybrid pipeline, highest priority): create ONLY the empty advertising SCENE. The attached image is a neutral grey canvas with no product. The real product will be composited afterwards from its original photograph, so do NOT draw any product, bottle, watch, garment, object or item anywhere. PRODUCT ZONE (leave EMPTY): x " + pct(b.x0) + "%-" + pct(b.x1) + "%, y " + pct(b.y0) + "%-" + pct(b.y1) + "%, with a real, lit contact surface at y " + pct(slot.baseY) + "% (same light and perspective as the scene). No shadow, reflection or object inside the product zone.";
  }
  function lightIds() { return CINE_COMMANDS.filter(function (c) { return c.cat === "luz"; }).map(function (c) { return c.id; }); }
  function zoneClause(comp, keepPlacement) {
    var pc = function (v) { return Math.round(v * 100); };
    var r = function (a) { return "x " + pc(a[0]) + "%-" + pc(a[0] + a[2]) + "%, y " + pc(a[1]) + "%-" + pc(a[1] + a[3]) + "%"; };
    return "TEXT AREAS MUST STAY EMPTY (no product, no shadow of the product, no bright element): headline area " + r(comp.zone.head) + "; call-to-action area " + r(comp.zone.cta) + ". The product sits entirely in the remaining space " + (keepPlacement === false ? "in the position defined by PRODUCT POSITION." : "(" + comp.placement.prompt + ").");
  }
  function adPlatePrompt(b) {
    b = b || {};
    var f = FORMATS[b.fmt];
    if (!f) throw new Error("FORMATO_INVALIDO");
    var st = STYLES[b.style] || STYLES.solido;
    var pal = paletteFor(b.paletteSeed);
    // híbrido: composição e produto vêm da busca conjunta (mesma função usada pelo compositor)
    var hcx = b.plateOnly === true ? hybridComposition(b.fmt, b.paletteSeed, b.cutAspect, !!b.hasBenefits) : null;
    var comp = hcx ? hcx.comp : compositionFor(b.paletteSeed);
    var scen = scenarioFor(b.niche, b.paletteSeed);
    var toks = (b.directionIds || []).map(function (id) {
      var t = DIRECTION_TOKENS.filter(function (x) { return x[0] === id; })[0];
      return t ? t[2] : null;
    }).filter(Boolean).slice(0, 3);
    var z = safeZone(b.fmt);
    var hyb = b.plateOnly === true;
    var hk = hyb ? "none" : (b.human && Object.prototype.hasOwnProperty.call(AD_HUMAN, b.human) ? b.human : humanFor(b.niche));
    var human = AD_HUMAN[hk] || "";
    var cmd = commandPrompt(b.commandIds && b.commandIds.length ? b.commandIds : commandsFor(b.niche));
    // híbrido: a regra "keep the supplied product exactly" some do cenário (o produto é o recorte original, não é desenhado pelo modelo)
    if (hyb) cmd = cmd.split(" " + FIDELITY_RULE).join("");
    var scn = b.sceneId ? photoSceneById(b.sceneId) : null, pz = b.poseId ? photoPoseById(b.poseId) : null;
    var slot = hyb ? (hcx ? hcx.slot : hybridSlot(b.fmt, comp.placement.id, b.cutAspect)) : null;
    var photoTxt = scn ? "PHOTO SCENE (" + scn.id + "): " + scn.text : "", poseTxt = pz && !hyb ? "PRODUCT POSITION (" + pz.id + "): " + pz.text : "";
    return [
      "ROLE: senior international advertising art director and commercial photographer. Create ONE finished, photorealistic advertising photograph for a " + (b.platform || "social media") + " ad, " + f.w + "x" + f.h + " aspect (" + b.fmt + ").",
      hyb ? hybridPlateRule(slot) : "PRODUCT FIDELITY (highest priority): the attached photograph is the ONLY reference for the product. Reproduce the exact product: same shape, proportions, colours, materials, finish, logo, label and component count. Show EXACTLY ONE unit of the product. Do not duplicate, mirror, ghost, float, morph, add parts or deform it. The product rests on a real contact surface with a natural contact shadow.",
      "PRODUCT CATEGORY: " + (b.niche || "general consumer product") + ". Audience: " + (b.audience || "general consumers") + (scn ? ". The PHOTO SCENE below is the only setting: do not invent another location, studio sweep or backdrop." : ". Build a believable, contextual scene that fits this category and audience."),
      (scn ? "ART DIRECTION: premium commercial advertising photography, no generic backdrop. Colour palette: " : "SCENE (" + scen.id + "): " + scen.prompt + ". ART DIRECTION: " + st.prompt + ". Colour palette: ") + pal.scene + ". " + (toks.length ? toks.join("; ") + ". " : "") + "Premium commercial lighting: soft key light, gentle rim light, controlled shadows, high dynamic range, realistic colour. Shot like a Sony A7 IV with an 85mm f/1.4 lens, shallow depth of field. Never a dark pedestal or gold trim unless the scene calls for it.",
      "QUALITY BAR: premium commercial advertising photography at the level of top fashion and beauty campaigns: realistic materials and skin-like textures where present, controlled specular highlights, clean and believable shadows, rich but natural colour, sharp focus on the product, restrained and persuasive mood, no clutter.",
      cmd,
      [photoTxt, poseTxt].filter(Boolean).join(" ") || null,
      human ? "HUMAN MODEL: " + human : "NO PEOPLE, NO HANDS in this image.",
      "NO TEXT: do not render any text, letters, numbers, prices, labels, logos or watermarks anywhere in the image. Leave clean, uncluttered areas: the upper part of the frame (about " + pct(z.top) + "% from the top) and the lower part (below " + pct(z.bottom) + "%) must stay simple so that headline and call-to-action can be placed there later.",
      hyb ? "COMPOSITION (hybrid): TEXT AREAS MUST STAY EMPTY (no bright element): headline area " + textRect(comp.zone.head) + "; call-to-action area " + textRect(comp.zone.cta) + ". The product zone above is the only product position." : (scn && pz ? "COMPOSITION: defined by PRODUCT POSITION (" + pz.id + "), not by a default centred hero. " : "COMPOSITION (" + comp.id + "): " + comp.prompt + ". ") + "Never crop the product; no element touching the frame edges. " + zoneClause(comp, !(scn && pz)),
      (hyb ? "NEGATIVE: any product, bottle, watch, garment or object inside the product zone. " : "NEGATIVE: ") + "duplicate product, extra product units, floating product, deformed product, wrong colours, any text or letters, watermark, price tag, stock-photo look, dark pedestal, gold podium, blurry image, low resolution, extra fingers, unrealistic reflections, cropped product."
    ].filter(Boolean).join("\n\n");
  }

  // ───────── V3 · planejamento ANTES do desenho: reserva áreas de texto/CTA e evita sobreposição com o produto ─────────
  // Frações do quadro: {x0,y0,x1,y1}. O produto é detectado da placa gerada (grade de saliência) pela UI.
  function rectFrac(r) { return { x0: r[0], y0: r[1], x1: r[0] + r[2], y1: r[1] + r[3] }; }
  function overlapArea(a, b) {
    var w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    return w > 0 && h > 0 ? w * h : 0;
  }
  // Grade de saliência → caixa do produto (fração). Usa SOMENTE o maior componente conexo de células salientes
  // (reflexos do piso e fitas de luz ficam de fora). Retorna null (sem presunção) se o componente for pequeno,
  // fragmentado ou ocupar mais de 55% do quadro. Não há caixa "típica" de reserva.
  function productBoxFromGrid(values, cols, rows) {
    if (!values || values.length !== cols * rows || cols < 4 || rows < 4) return null;
    var sum = 0, max = 0, i;
    for (i = 0; i < values.length; i++) { sum += values[i]; if (values[i] > max) max = values[i]; }
    var mean = sum / values.length, th = mean + 0.5 * (max - mean);
    if (!(max - mean > 0.05)) return null;
    var seen = new Uint8Array(cols * rows), best = null;
    for (var s = 0; s < cols * rows; s++) {
      if (seen[s] || values[s] < th) continue;
      var stack = [s], cells = [], c0 = cols, c1 = -1, r0 = rows, r1 = -1;
      seen[s] = 1;
      while (stack.length) {
        var p = stack.pop(), pr = Math.floor(p / cols), pc = p % cols;
        cells.push(p);
        if (pc < c0) c0 = pc; if (pc > c1) c1 = pc; if (pr < r0) r0 = pr; if (pr > r1) r1 = pr;
        var nb = [[pr - 1, pc], [pr + 1, pc], [pr, pc - 1], [pr, pc + 1]];
        for (var k = 0; k < 4; k++) {
          var nr = nb[k][0], nc = nb[k][1];
          if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
          var q = nr * cols + nc;
          if (!seen[q] && values[q] >= th) { seen[q] = 1; stack.push(q); }
        }
      }
      if (!best || cells.length > best.n) best = { n: cells.length, c0: c0, c1: c1, r0: r0, r1: r1 };
    }
    if (!best || best.n < 0.04 * cols * rows) return null;
    var bw = best.c1 - best.c0 + 1, bh = best.r1 - best.r0 + 1;
    if (best.n / (bw * bh) < 0.3) return null; // componente fragmentado: não é um objeto único
    var box = { x0: best.c0 / cols, y0: best.r0 / rows, x1: (best.c1 + 1) / cols, y1: (best.r1 + 1) / rows };
    if ((box.x1 - box.x0) * (box.y1 - box.y0) > 0.55) return null;
    return box;
  }
  // ───────── V4 · 10 famílias artísticas, tipografia/efeitos, selo, reenquadramento e camada de produto ─────────
  // Famílias (cada uma com cenário, direção, tipografia e efeito padrão). Os 50 tokens continuam em DIRECTION_TOKENS.
  var AD_FAMILIES = [
    { id: "luxury-editorial", label: "Luxury Editorial", scen: "editorial", dir: "luxo", typo: "editorial", fx: "metalico", prompt: "luxury editorial magazine set: refined neutral surfaces, controlled specular highlights, restrained elegance" },
    { id: "lifestyle-aspiracional", label: "Lifestyle Aspiracional", scen: "lifestyle", dir: "lifestyle", typo: "limpa", fx: "sombra", prompt: "aspirational lifestyle setting in a real home or daily context, warm daylight, lived-in but tidy" },
    { id: "beauty-glamour", label: "Beauty Glamour", scen: "estudio", dir: "minimalista", typo: "editorial", fx: "gradiente", prompt: "beauty glamour studio: soft blush and pearl gradients, glossy highlights, gentle glow, no people" },
    { id: "cinematic-product", label: "Cinematic Product", scen: "cinematografico", dir: "impacto", typo: "caixa-alta", fx: "contorno", prompt: "cinematic product scene with atmospheric haze, directional light, shallow depth of field" },
    { id: "cyber-tech", label: "Cyber Technology", scen: "tecnologico", dir: "minimalista", typo: "esportiva", fx: "gradiente", prompt: "cyber technology environment: graphite surface with cool edge light, brushed metal and glass, precise highlights" },
    { id: "sport-performance", label: "Sport Performance", scen: "esportivo", dir: "impacto", typo: "esportiva", fx: "contorno", prompt: "sport performance environment: dynamic directional light, textured gym or outdoor surface, energetic contrast, no people" },
    { id: "minimalist-premium", label: "Minimalist Premium", scen: "minimalismo", dir: "minimalista", typo: "limpa", fx: "sombra", prompt: "minimalist premium: one solid tone surface, long soft shadow, generous negative space" },
    { id: "real-demonstration", label: "Real Demonstration", scen: "demonstracao", dir: "demonstracao", typo: "limpa", fx: "sombra", prompt: "real use context: clean functional counter or workspace with the product ready to use, no hands" },
    { id: "sensory-advertising", label: "Sensory Advertising", scen: "macro", dir: "macro", typo: "cursiva", fx: "gradiente", prompt: "sensory macro advertising: soft coloured bokeh, close-up texture feel, warm inviting light" },
    { id: "direct-response", label: "Direct Response", scen: "estudio", dir: "impacto", typo: "caixa-alta", fx: "contorno", prompt: "direct response advertising: bright clean colour block background, high contrast, strong simple composition" }
  ];
  // Escolhe a família: override explícito (id válido) ou pelo cenário do nicho; a semente alterna entre as da mesma família.
  function familyFor(niche, seed, override) {
    if (override) { var o = AD_FAMILIES.filter(function (f) { return f.id === override; })[0]; if (o) return o; }
    var sc = scenarioFor(niche, seed), s = Math.abs(Number(seed) || 0);
    var cands = AD_FAMILIES.filter(function (f) { return f.scen === sc.id; });
    return cands.length ? cands[s % cands.length] : AD_FAMILIES[s % AD_FAMILIES.length];
  }
  // Tipografia ampliada para cinco famílias (fontes do sistema com pilha de reserva; só Montserrat e Georgia vêm no app)
  AD_TYPO.push({ id: "cursiva", headFont: "400 {px}px Pacifico, 'Segoe Script', cursive", upper: false, accentWord: false });
  AD_TYPO.push({ id: "esportiva", headFont: "400 {px}px 'Bebas Neue', Impact, 'Arial Black', sans-serif", upper: true, accentWord: true });
  function typoById(id) { return AD_TYPO.filter(function (t) { return t.id === id; })[0] || null; }
  // Efeitos gráficos premium (aplicados ao título e ao CTA pelo compositor)
  var AD_EFFECTS = ["nenhum", "sombra", "contorno", "metalico", "gradiente"];
  // Selo comercial: SÓ o texto informado pelo usuário (prova dele); passa pela mesma auditoria de alegações.
  function buildSeal(text) {
    var t = trimTo(text, 24);
    if (!t) return { ok: false, issue: "SELO_VAZIO" };
    var ci = claimIssues(t);
    if (ci.length) return { ok: false, issue: "ALEGACAO_PROIBIDA:" + ci[0] };
    return { ok: true, text: t };
  }
  // Reenquadramento LOCAL do plate: o conteúdo (produto incluso) é reduzido e deslocado; nada é redesenhado.
  // Escala em torno da base (y=1) e deslocamento horizontal dx (frações do quadro).
  var REFRAME_OPTS = [
    { s: 0.82, dx: 0 }, { s: 0.82, dx: -0.12 }, { s: 0.82, dx: 0.12 },
    { s: 0.72, dx: 0 }, { s: 0.72, dx: -0.15 }, { s: 0.72, dx: 0.15 }, { s: 0.62, dx: -0.2 }, { s: 0.62, dx: 0.2 }
  ];
  function transformBox(box, s, dx) {
    return { x0: 0.5 + (box.x0 - 0.5) * s + dx, y0: 1 + (box.y0 - 1) * s, x1: 0.5 + (box.x1 - 0.5) * s + dx, y1: 1 + (box.y1 - 1) * s };
  }
  // Segmentação LOCAL (sem serviço pago): cor de fundo pela borda, distância de cor e maior componente conexo.
  // Retorna alpha (0–255) do produto e bbox em fração, ou ok:false com o motivo quando não é confiável.
  function segmentPlate(data, w, h) {
    var n = w * h, i, x, y;
    var med = function (a) { a = a.slice().sort(function (p, q) { return p - q; }); return a[a.length >> 1]; };
    var bgR = [], bgG = [], bgB = [], k;
    for (x = 0; x < w; x++) for (var e = 0; e < 2; e++) { k = ((e ? h - 1 : 0) * w + x) * 4; bgR.push(data[k]); bgG.push(data[k + 1]); bgB.push(data[k + 2]); }
    for (y = 1; y < h - 1; y++) for (var f = 0; f < 2; f++) { k = (y * w + (f ? w - 1 : 0)) * 4; bgR.push(data[k]); bgG.push(data[k + 1]); bgB.push(data[k + 2]); }
    var mr = med(bgR), mg = med(bgG), mb = med(bgB);
    var dist = new Float32Array(n);
    for (i = 0; i < n; i++) {
      k = i * 4;
      dist[i] = Math.sqrt((data[k] - mr) * (data[k] - mr) + (data[k + 1] - mg) * (data[k + 1] - mg) + (data[k + 2] - mb) * (data[k + 2] - mb)) / 441.7;
    }
    var bdist = [];
    for (x = 0; x < w; x++) { bdist.push(dist[x]); bdist.push(dist[(h - 1) * w + x]); }
    for (y = 1; y < h - 1; y++) { bdist.push(dist[y * w]); bdist.push(dist[y * w + w - 1]); }
    var t = Math.max(0.12, med(bdist) * 2.5 + 0.06);
    var fg = new Uint8Array(n);
    for (i = 0; i < n; i++) fg[i] = dist[i] > t ? 1 : 0;
    // maior componente conexo (4-vizinhança)
    var seen = new Uint8Array(n), best = null, stack = [];
    for (var s0 = 0; s0 < n; s0++) {
      if (!fg[s0] || seen[s0]) continue;
      var cells = [], c0 = w, c1 = -1, r0 = h, r1 = -1, touch = 0;
      stack.length = 0; stack.push(s0); seen[s0] = 1;
      while (stack.length) {
        var p = stack.pop(), px = p % w, py = (p - px) / w;
        cells.push(p);
        if (px < c0) c0 = px; if (px > c1) c1 = px; if (py < r0) r0 = py; if (py > r1) r1 = py;
        if (px === 0 || py === 0 || px === w - 1 || py === h - 1) touch++;
        if (px > 0 && fg[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
        if (px < w - 1 && fg[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
        if (py > 0 && fg[p - w] && !seen[p - w]) { seen[p - w] = 1; stack.push(p - w); }
        if (py < h - 1 && fg[p + w] && !seen[p + w]) { seen[p + w] = 1; stack.push(p + w); }
      }
      if (!best || cells.length > best.cells.length) best = { cells: cells, c0: c0, c1: c1, r0: r0, r1: r1, touch: touch };
    }
    if (!best) return { ok: false, reason: "SEM_PRODUTO_SEGMENTADO" };
    var cov = best.cells.length / n;
    if (cov < 0.02) return { ok: false, reason: "PRODUTO_PEQUENO_DEMAIS" };
    if (cov > 0.6) return { ok: false, reason: "FUNDO_NAO_SEPARAVEL" };
    if (best.touch > 0.02 * 2 * (w + h)) return { ok: false, reason: "PRODUTO_TOCA_A_BORDA" };
    var alpha = new Uint8ClampedArray(n);
    for (i = 0; i < best.cells.length; i++) alpha[best.cells[i]] = 255;
    return { ok: true, alpha: alpha, w: w, h: h, coverage: cov, threshold: t, bbox: { x0: best.c0 / w, y0: best.r0 / h, x1: (best.c1 + 1) / w, y1: (best.r1 + 1) / h } };
  }

  // ───────── V5 · galeria de 50 modelos publicitários (cinco categorias de dez) ─────────
  // Base: os 50 tokens de DIRECTION_TOKENS. Cada modelo define automaticamente família, tipografia e efeito.
  // O cliente não escreve prompts: escolher o modelo aplica a direção de arte.
  var AD_MODEL_CATEGORIES = [
    { id: "iluminacao", label: "Iluminação cinematográfica e atmosfera de luxo" },
    { id: "direcao", label: "Direção de arte, cenários e texturas" },
    { id: "foto", label: "Fotografia profissional de produto" },
    { id: "comercial", label: "Estética comercial, lifestyle e UGC" },
    { id: "estilo", label: "Estilos artísticos e acabamento premium" }
  ];
  var AD_MODEL_NAMES = {
    LX01: "Mármore Carrara", LX02: "Acrílico cristalino", LX03: "Seda champanhe", LX04: "Gradiente blush", LX05: "Veludo taupe",
    LX06: "Travertino pálido", LX07: "Pedra marfim", LX08: "Azul céu com névoa", LX09: "Vidro fosco rosado", LX10: "Carvalho claro",
    LS01: "Prateleira de madeira", LS02: "Bancada de mármore", LS03: "Linho e cerâmica", LS04: "Banheiro com toalhas", LS05: "Sofá bege",
    LS06: "Criado-mudo com linho", LS07: "Mesa de café", LS08: "Terraço com sombra", LS09: "Mesa de trabalho limpa", MN01: "Fundo liso com espaço negativo",
    DM01: "Bancada limpa", DM02: "Penteadeira organizada", DM03: "Banco de academia", DM04: "Ilha de cozinha", DM05: "Bancada de oficina",
    DM06: "Prateleira de banheiro", DM07: "Mesa de escritório", DM08: "Piquenique ao ar livre", DM09: "Mesa de estúdio cinza", MC01: "Bokeh quente",
    MC02: "Gradiente com reflexo", MC03: "Alumínio escovado", MC04: "Campo fosco com contraluz", MC05: "Gradiente pastel", MC06: "Vidro com reflexo líquido",
    MC07: "Textura de tecido", MC08: "Névoa azul de estúdio", IM01: "Blocos de cor contrastantes", IM02: "Feixes de luz diagonais", IM03: "Spotlight com sombras fortes",
    MN02: "Pedra clara e sombra", MN03: "Papel off-white", MN04: "Terracota limpa", MN05: "Verde-sálvia liso", MN06: "Concreto cinza",
    MN07: "Ciclorama branco", IM04: "Contraluz com névoa", IM05: "Blocos geométricos", IM06: "Gradiente elétrico", IM07: "Palco escuro com luz quente"
  };
  var AD_MODEL_CAT_OF = {};
  ["LX01","LX02","LX03","LX04","LX05","LX06","LX07","LX08","LX09","LX10"].forEach(function (t) { AD_MODEL_CAT_OF[t] = "iluminacao"; });
  ["LS01","LS02","LS03","LS04","LS05","LS06","LS07","LS08","LS09","MN01"].forEach(function (t) { AD_MODEL_CAT_OF[t] = "direcao"; });
  ["DM01","DM02","DM03","DM04","DM05","DM06","DM07","DM08","DM09","MC01"].forEach(function (t) { AD_MODEL_CAT_OF[t] = "foto"; });
  ["MC02","MC03","MC04","MC05","MC06","MC07","MC08","IM01","IM02","IM03"].forEach(function (t) { AD_MODEL_CAT_OF[t] = "comercial"; });
  ["MN02","MN03","MN04","MN05","MN06","MN07","IM04","IM05","IM06","IM07"].forEach(function (t) { AD_MODEL_CAT_OF[t] = "estilo"; });
  var DIR_TO_FAMILY = { luxo: "luxury-editorial", lifestyle: "lifestyle-aspiracional", demonstracao: "real-demonstration", macro: "sensory-advertising", minimalista: "minimalist-premium", impacto: "direct-response" };
  var AD_MODELS = DIRECTION_TOKENS.map(function (tk) {
    var fam = DIR_TO_FAMILY[tk[1]] || "minimalist-premium";
    var f = AD_FAMILIES.filter(function (x) { return x.id === fam; })[0];
    return { id: tk[0], cat: AD_MODEL_CAT_OF[tk[0]], name: AD_MODEL_NAMES[tk[0]] || tk[0], family: fam, typo: f.typo, fx: f.fx, direction: tk[1] };
  });
  function modelById(id) { return AD_MODELS.filter(function (m) { return m.id === id; })[0] || null; }

  // ───────── V5 · contatos premium, ícones por tipo e paleta extraída do produto ─────────
  // Ícones oficiais de referência estilizada (arquivos aprovados em studio-assets/icons). Chave → arquivo.
  var AD_ICONS = {
    whatsapp: "whatsapp", telefone: "telefone", "link-na-bio": "link-na-bio", sacolinha: "sacolinha", seta: "seta",
    "loja-virtual": "loja-virtual", carrinho: "carrinho", instagram: "instagram", facebook: "facebook", tiktok: "tiktok", youtube: "youtube", telegram: "telegram"
  };
  var AD_NETWORKS = ["instagram", "facebook", "tiktok", "youtube", "telegram"];
  // Ícone escolhido automaticamente pelo tipo de CTA (o cliente pode desativar ou trocar)
  var CTA_ICON = { whatsapp: "whatsapp", telefone: "telefone", link_bio: "link-na-bio", sacolinha: "sacolinha", site: "loja-virtual", custom: null };
  function buildContact(opts) {
    opts = opts || {};
    var type = String(opts.type || "");
    if (type === "telefone") {
      var d = onlyDigits(opts.phone);
      if (d.length === 10 || d.length === 11) d = "55" + d;
      if (!/^55\d{10,11}$/.test(d)) return { ok: false, issue: "TELEFONE_INVALIDO" };
      var rest = d.slice(4), num = rest.length === 9 ? rest.slice(0, 5) + "-" + rest.slice(5) : rest.slice(0, 4) + "-" + rest.slice(4);
      return { ok: true, type: type, text: "Ligue: (" + d.slice(2, 4) + ") " + num, href: "tel:+" + d, icon: CTA_ICON.telefone };
    }
    if (type === "site") {
      var host = String(opts.site || "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "").toLowerCase();
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[a-z0-9._~\/-]*)?$/.test(host)) return { ok: false, issue: "SITE_INVALIDO" };
      return { ok: true, type: type, text: host, href: "https://" + host, icon: CTA_ICON.site };
    }
    if (type === "rede") {
      var net = String(opts.network || "").toLowerCase(), h = String(opts.handle || "").trim().replace(/^@/, "");
      if (AD_NETWORKS.indexOf(net) < 0) return { ok: false, issue: "REDE_INVALIDA" };
      if (!/^[A-Za-z0-9._]{2,30}$/.test(h)) return { ok: false, issue: "PERFIL_INVALIDO" };
      return { ok: true, type: type, text: "@" + h, href: "", icon: net };
    }
    return null; // tipos já cobertos por buildCta
  }
  // Paleta extraída dos pixels do produto/placa: cores de maior presença e saturação, sem fundo neutro.
  function extractPalette(data, w, h) {
    var bins = {}, n = w * h, step = 16;
    for (var i = 0; i < n; i += 3) {
      var k = i * 4, a = data[k + 3];
      if (a < 200) continue;
      var r = data[k], g = data[k + 1], b = data[k + 2];
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx === 0 ? 0 : (mx - mn) / mx;
      if (mx < 40 || mn > 235) continue; // evita preto e branco puros (fundo/sombra/brilho)
      var key = (Math.floor(r / step) * 16 + Math.floor(g / step)) * 16 + Math.floor(b / step);
      if (!bins[key]) bins[key] = { n: 0, r: 0, g: 0, b: 0, sat: 0 };
      var bin = bins[key]; bin.n++; bin.r += r; bin.g += g; bin.b += b; bin.sat += sat;
    }
    var list = Object.keys(bins).map(function (key) {
      var bn = bins[key], c = bn.n;
      var rr = Math.round(bn.r / c), gg = Math.round(bn.g / c), bb = Math.round(bn.b / c);
      var s = bn.sat / c;
      return { hex: "#" + [rr, gg, bb].map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join("").toUpperCase(), share: c / n, sat: s, score: c * (0.4 + s) };
    });
    list.sort(function (p, q) { return q.score - p.score; });
    var out = [];
    list.forEach(function (c) { if (out.length < 5 && !out.some(function (o) { return colorDist(o.hex, c.hex) < 60; })) out.push(c); });
    return out.map(function (c) { return { hex: c.hex, share: Math.round(c.share * 1000) / 10, sat: Math.round(c.sat * 100) / 100 }; });
  }
  function colorDist(a, b) {
    var pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); }), pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
    return Math.sqrt((pa[0] - pb[0]) * (pa[0] - pb[0]) + (pa[1] - pb[1]) * (pa[1] - pb[1]) + (pa[2] - pb[2]) * (pa[2] - pb[2]));
  }
  // Cor sugerida para o CTA: o acento mais saturado da paleta do produto que contrasta com o texto escuro/claro.
  function suggestCtaColor(palette) {
    var best = null;
    (palette || []).forEach(function (c) { if (!best || c.sat > best.sat) best = c; });
    return best ? best.hex : "#FACC15";
  }

  // ───────── V6 · 50 comandos cinematográficos (descrição semântica completa, conectados ao prompt do gerador) ─────────
  var FIDELITY_RULE = "PRODUCT FIDELITY IS ABSOLUTE: keep the supplied product exactly as in the original photo (shape, proportions, label, logo, colours, materials, finish, text and count of parts). Do not redraw, deform, duplicate or replace the product. Do not add ingredients, accessories, badges, certifications, claims, prices or invented text. Leave the text areas free of product and shadows.";
  var CINE_COMMANDS = [
    { id: "LuxuryStudioLighting", cat: "luz", text: "Commercial studio lighting: a large soft key softbox from front-upper, two bounce cards for even fill, and a champagne or platinum rim light outlining the product edges; controlled speculars, no harsh hotspots." },
    { id: "ChiaroscuroGlow", cat: "luz", text: "Dramatic chiaroscuro: deep shadow falloff over most of the frame and a focused warm golden light that reveals the texture of one side of the product only; the silhouette stays readable." },
    { id: "GoldenHourRimLight", cat: "luz", text: "Natural golden-hour sunlight from behind and to the side, a warm rim light tracing the product, long soft shadows on the surface and an aspirational warm haze at the edges." },
    { id: "CinematicVolumetricDust", cat: "luz", text: "Visible volumetric light shafts crossing the scene with a few suspended golden micro-particles drifting in the beam; particles are sparse, out of focus and never drawn over the label." },
    { id: "NeonNoirGlow", cat: "luz", text: "Electric blue and violet neon light grazing dark reflective surfaces; cool colour edges on the product against dark negative space; no neon signs, letters or logos in the scene." },
    { id: "SpecularHighlights", cat: "luz", text: "Precise specular highlights on glossy parts (metal, glass, varnish, chrome) describing the real form; highlight shapes follow the true geometry of the product." },
    { id: "AnamorphicLensFlare", cat: "luz", text: "Subtle horizontal anamorphic lens flare, blue or amber, a single streak from one light source; it never covers the label or the text areas." },
    { id: "SubtleBacklitMist", cat: "luz", text: "Soft backlit mist behind the product for depth and separation of planes; the mist is thin and never veils the front of the product." },
    { id: "MoodyWarmEditorial", cat: "luz", text: "Deep blacks with warm shadows and bronze or champagne tones, a moody editorial exposure; the product stays the brightest clear element in the frame." },
    { id: "AtmosphericDepthOfField", cat: "luz", text: "Cinematic shallow depth of field: the product fully sharp, the background softly blurred into bokeh, the product visually isolated from the scene." },
    { id: "MonolithicPedestal", cat: "cenario", text: "A single monolithic pedestal in marble, travertine, slate or architectural concrete, with the product standing on its top surface and a real contact shadow. Use only for a physical product that stands on its own base." },
    { id: "LiquidGlassReflection", cat: "cenario", text: "Smoked glass or still water under the product with clean crystalline reflections and a faint mirrored shadow; the reflection matches the real base of the product." },
    { id: "BrushedTitaniumFinish", cat: "cenario", text: "Brushed titanium, dark steel or oxidised bronze surface with fine directional grain and cool metallic tones; the product rests firmly on it with a contact shadow." },
    { id: "OrganicBotanicalLuxury", cat: "cenario", text: "Restrained botanical elements: one or two leaves or dried stems placed away from the product and the text areas, under soft natural light." },
    { id: "ArchitecturalBrutalistLuxury", cat: "cenario", text: "Contemporary architecture: pigmented concrete wall, dark wood plane and natural window light in clean geometric lines; no people." },
    { id: "CrushedVelvetAndSilk", cat: "cenario", text: "Heavy silk or crushed velvet in noble tones (deep burgundy, emerald, champagne) as a soft drape under the product; gentle folds that never hide the label." },
    { id: "RawGeodeStone", cat: "cenario", text: "Natural crystal, raw stone, volcanic rock or fine gold-line kintsugi detail as an accent beside the product; the product stays on a clean area." },
    { id: "WaterSplashMacro", cat: "cenario", text: "Frozen droplets, condensation or a splash caught mid-air around the base of the product; only for products compatible with liquids; droplets never cover the label." },
    { id: "MoltenGoldVeins", cat: "cenario", text: "Fine metallic gold veins running through a dark noble surface beneath the product; thin lines only, no large gold areas." },
    { id: "AtmosphericSmokeAndIce", cat: "cenario", text: "Low rolling mist or dry-ice vapour at the base for a dramatic cold atmosphere; the vapour stays below the product and off the label and text areas." },
    { id: "100mmMacroCinematic", cat: "produto", text: "100mm macro framing with extreme precision on label texture, edges, finish and materials; the product fills most of the frame; no invented micro-text." },
    { id: "LowAngleHeroShot", cat: "produto", text: "Low-angle hero shot from below the product base line: monumental presence, the product rises into the frame, structurally correct and upright." },
    { id: "DutchAngleDynamic", cat: "produto", text: "Controlled Dutch tilt of about 8 degrees for energy; the product remains upright in its own frame, rigid and undeformed." },
    { id: "HighSpeedActionFreeze", cat: "produto", text: "Frozen action of particles, water or small elements around a stable resting product; the product itself does not move, tip, float or balance on a point." },
    { id: "DeconstructedLayering", cat: "produto", text: "Layered, artful arrangement of real components or ingredients already proven for the product, placed in front of and beside it; nothing invented." },
    { id: "UltraSharpFocusStacking", cat: "produto", text: "Focus stacking look: the entire product tack-sharp from the nearest edge to the farthest, with the scene softly defocused behind it; crisp edges, faithful label and material detail, no halo or over-sharpening artefacts." },
    { id: "TiltShiftAesthetic", cat: "produto", text: "Tilt-shift editorial look: a narrow focus band runs horizontally across the product while the top and bottom of the frame fall softly out of focus; controlled perspective, miniature-like clarity, the product stays structurally correct." },
    { id: "DutchCommercial35mm", cat: "produto", text: "European commercial 35mm look: natural fine grain, refined contrast, slightly warm highlights and a clean editorial frame." },
    { id: "SymmetricalComposition", cat: "produto", text: "Geometric symmetry: the product centred on a vertical axis, leading lines converging toward it, balanced negative space for the text." },
    { id: "DynamicPanAndMotionBlur", cat: "produto", text: "Horizontal motion blur applied only to the background and surface reflections, suggesting a camera pan; the product itself is perfectly sharp and static, with a clean contact shadow beneath it and no smearing on its edges." },
    { id: "UGCAuthenticLux", cat: "ugc", text: "Natural premium creator aesthetic: a real-life setting with soft window daylight, an unposed handheld-feeling composition, slightly imperfect framing, true colours and no CGI-looking artefacts, surfaces with believable wear and texture." },
    { id: "POVHandsOnLuxury", cat: "ugc", text: "First-person view of a human hand with five anatomically correct fingers holding or placing the product with a realistic functional grip. Use only when the product is handled in that way." },
    { id: "LifestyleAspirational", cat: "ugc", text: "The product in a credible aspirational everyday situation with minimal people or props; no fabricated results or testimonials." },
    { id: "BeforeAndAfterSplit", cat: "ugc", text: "Split comparison frame, only when a real and proven before-and-after exists for this product; otherwise this command must not be used." },
    { id: "UnboxingReveal", cat: "ugc", text: "Premium opening moment with the packaging partly open and the product emerging; do not add accessories that are not part of the product." },
    { id: "TextureSwatchMacro", cat: "ugc", text: "Extreme close-up on the real texture and consistency of the product (cream, fabric, metal, grain); no invented features." },
    { id: "SocialProofContext", cat: "ugc", text: "Natural usage context that suggests everyday benefit through the setting alone: a lived-in, credible place with the product placed where it would be used; never fabricate testimonials, reviews, ratings, star icons or user faces." },
    { id: "HighEndRetailDisplay", cat: "ugc", text: "Sophisticated boutique display: the product on a refined shelf or plinth under soft spot lighting; no third-party logos." },
    { id: "FlatLayEditorial", cat: "ugc", text: "Top-down flat lay shot straight overhead: the product placed on a clean surface with two or three relevant, genuine accessories arranged in an orderly editorial grid; generous margins, even soft light, no props that imply claims." },
    { id: "HyperDetailProductCallout", cat: "ugc", text: "Refined close-up highlighting the product's real seals, holograms, embossing or finishing details; no callout text added." },
    { id: "CyberpunkLuxury", cat: "arte", text: "Cyberpunk-luxury styling: dark chrome, carbon fibre and brushed steel surfaces with cool cyan or magenta edge light; the product remains the most luxurious and clearly defined element, and the neon accents stay away from its label." },
    { id: "MinimalistQuietLuxury", cat: "arte", text: "Quiet luxury: a neutral stone, linen or warm grey palette with restrained contrast, minimal props at most one, elegant negative space around the product, soft even key light and a gentle contact shadow for a calm premium mood." },
    { id: "DarkModeHighContrast", cat: "arte", text: "Textured near-black background with focused key light on the product edges, high contrast between a bright rim and rich blacks; a clean dark surface beneath the product with a precise contact shadow; no visible light sources in frame." },
    { id: "CommercialCampaignVogue", cat: "arte", text: "High-fashion editorial campaign look: sophisticated, deliberate styling with a refined palette, a bold but uncluttered composition and luxury magazine framing; the product is treated as the hero object with controlled highlights and clean edges." },
    { id: "FuturisticBioTech", cat: "arte", text: "Optical glass, precise technological surfaces and scientific lighting; no health, efficacy or performance claims implied." },
    { id: "HighFashionSportsLuxury", cat: "arte", text: "High-fashion styling combined with sporty energy: a dynamic low or diagonal angle, athletic materials such as technical fabric or brushed metal, a luxurious finish and crisp directional light; the product stays upright, intact and undistorted." },
    { id: "MonochromaticLuxury", cat: "arte", text: "Tonal monochrome composition built from one colour family in several values, from deep shadow to pale highlight; the product is set apart by value contrast and a precise edge light rather than by a second hue." },
    { id: "HyperrealRayTraced", cat: "arte", text: "Physically plausible lighting with realistic reflections and refraction on glossy surfaces. Describe the look only; it is not a claim of real ray-traced rendering." },
    { id: "EditorialStillLife", cat: "arte", text: "Editorial still life: sculptural balance, side lighting and a considered arrangement of two or three objects around the product." },
    { id: "HyperContrastWarmGlow", cat: "arte", text: "Deep shadow falloff across most of the frame with intense warm golden highlights concentrated on the product's edges and upper planes; a dark surface, controlled bloom and a crisp contact shadow beneath the product, nothing added that alters its look." }
  ];
  var CINE_IDS = CINE_COMMANDS.map(function (c) { return c.id; });
  var CINE_EXCL = {
    MonolithicPedestal: ["LiquidGlassReflection", "WaterSplashMacro", "AtmosphericSmokeAndIce"],
    UGCAuthenticLux: ["HighEndRetailDisplay", "CyberpunkLuxury", "FuturisticBioTech"],
    POVHandsOnLuxury: ["100mmMacroCinematic", "LowAngleHeroShot"],
    NeonNoirGlow: ["MinimalistQuietLuxury", "GoldenHourRimLight", "MoodyWarmEditorial"],
    MinimalistQuietLuxury: ["CyberpunkLuxury", "HyperContrastWarmGlow", "NeonNoirGlow"],
    BeforeAndAfterSplit: ["UnboxingReveal", "FlatLayEditorial"]
  };
  // Combinações automáticas por nicho (referências, não regras fixas; o motor aceita qualquer nicho)
  var CINE_NICHE = [
    { re: /perfum|fragr/i, ids: ["ChiaroscuroGlow", "LiquidGlassReflection", "SpecularHighlights", "EditorialStillLife", "HyperContrastWarmGlow"] },
    { re: /cosm|beleza|skin|maquia|makeup|creme/i, ids: ["LuxuryStudioLighting", "OrganicBotanicalLuxury", "TextureSwatchMacro", "AtmosphericDepthOfField", "MinimalistQuietLuxury"] },
    { re: /rel[oó]gio|joia|jóia|anel|colar|pulseira/i, ids: ["SpecularHighlights", "BrushedTitaniumFinish", "100mmMacroCinematic", "UltraSharpFocusStacking", "DarkModeHighContrast"] },
    { re: /suplement|whey|prote[ií]n|creatina|vitamin/i, ids: ["LowAngleHeroShot", "DutchAngleDynamic", "HighSpeedActionFreeze", "HighFashionSportsLuxury"] },
    { re: /eletr[oô]n|gadget|fone|celular|tech/i, ids: ["NeonNoirGlow", "BrushedTitaniumFinish", "UltraSharpFocusStacking", "CyberpunkLuxury"] },
    { re: /moda|praia|biqu[ií]ni|roupa|vestido/i, ids: ["GoldenHourRimLight", "LifestyleAspirational", "AtmosphericDepthOfField", "CommercialCampaignVogue"] },
    { re: /ferrament|alicate|chave|furadeira|parafus/i, ids: ["BrushedTitaniumFinish", "LowAngleHeroShot", "HyperDetailProductCallout", "DarkModeHighContrast"] },
    { re: /caf[eé]|bebida|ch[aá]|suco/i, ids: ["MoodyWarmEditorial", "EditorialStillLife", "AtmosphericDepthOfField", "HyperContrastWarmGlow"] },
    { re: /energ[eé]tic|refrigerant|isot[oô]nic|[aá]gua/i, ids: ["WaterSplashMacro", "LiquidGlassReflection", "HighSpeedActionFreeze", "SpecularHighlights"] }
  ];
  var CINE_DEFAULT = ["LuxuryStudioLighting", "MinimalistQuietLuxury", "AtmosphericDepthOfField"];
  // Escolha automática a partir do nicho (ou do nome/categoria do produto)
  function commandsFor(niche) {
    var s = String(niche || "");
    for (var i = 0; i < CINE_NICHE.length; i++) if (CINE_NICHE[i].re.test(s)) return CINE_NICHE[i].ids.slice();
    return CINE_DEFAULT.slice();
  }
  // Remove ids inválidos e combinações incompatíveis; no máximo 5 comandos (o prompt continua legível).
  function cleanCommandIds(ids) {
    var out = [];
    (ids || []).forEach(function (id) {
      id = String(id || "");
      if (CINE_IDS.indexOf(id) < 0 || out.indexOf(id) >= 0 || out.length >= 5) return;
      var clash = out.some(function (o) { return (CINE_EXCL[o] || []).indexOf(id) >= 0 || (CINE_EXCL[id] || []).indexOf(o) >= 0; });
      if (!clash) out.push(id);
    });
    return out;
  }
  // Expande os comandos escolhidos em instruções semânticas completas para o gerador de imagem
  function commandPrompt(ids) {
    var picked = cleanCommandIds(ids);
    if (!picked.length) return "";
    var parts = picked.map(function (id) { return CINE_COMMANDS.filter(function (c) { return c.id === id; })[0]; });
    return "CINEMATIC DIRECTION (" + picked.join(" + ") + "): " + parts.map(function (c) { return c.text; }).join(" ") + " " + FIDELITY_RULE;
  }

  // ───────── V7 · motor fotográfico: catálogo de cenários e posições + histórico antirrepetição por produto ─────────
  // Cenários e posições são semânticos (ambiente, superfície, arquitetura, atmosfera, contexto de uso, ângulo, distância).
  // Mudar só cor de fundo, brilho ou objeto decorativo NÃO cria cenário novo: cada entrada tem ambiente próprio.
  var PHOTO_SCENES = [
    { id: "titanio-escovado", cat: "estudio", text: "Brushed titanium studio surface with fine directional grain, a single large north-window key light and a graphite backdrop that falls off into deep shadow; sculpted metallic reflections, no props." },
    { id: "travertino-editorial", cat: "estudio", text: "Honed travertine slab with natural pitted texture and soft warm daylight from one side; a quiet editorial still-life setting with generous negative space and a gentle contact shadow." },
    { id: "concreto-aparente", cat: "estudio", text: "Pigmented raw concrete wall and matching floor in warm grey, lit by a hard directional spot that rakes across the surface and reveals the pores of the material; austere and architectural." },
    { id: "veludo-noturno", cat: "estudio", text: "Midnight-blue crushed velvet draped over a hard edge, with the velvet's pile catching a cool rim light; low key, deep blacks and a sense of intimate luxury." },
    { id: "seda-champagne", cat: "estudio", text: "Champagne silk falling in soft folds across a satin surface, warm diffuse light from above and a gentle bloom of highlights along the fabric; elegant and tactile." },
    { id: "ardosia-molhada", cat: "estudio", text: "Wet dark slate with fine water film and small reflections of a cool overhead light; the surface mirrors the product faintly and the atmosphere is crisp and mineral." },
    { id: "madeira-atelier", cat: "estudio", text: "Dark walnut workbench in a craftsman atelier, grain visible under warm tungsten side light, with soft out-of-focus tools far in the background and no legible labels." },
    { id: "linho-natural", cat: "estudio", text: "Natural undyed linen cloth with a soft wrinkle texture and bright, airy window daylight; a calm, minimal, organic setting with clean shadows." },
    { id: "papel-texturizado", cat: "estudio", text: "Heavy textured art paper in warm ivory, lit obliquely so the fibres show; a tactile graphic-design studio mood with precise shadows and no printed marks." },
    { id: "marmore-branco-veios", cat: "estudio", text: "White marble with fine grey veining on a polished plinth-free surface, cool soft key light and a clean reflection that gives the product a crisp premium base." },
    { id: "boutique-luxo", cat: "arquitetura", text: "Interior of a high-end boutique with a long brass-trimmed glass display ledge, soft spot lights in the ceiling and a blurred warm background of carefully arranged shelves." },
    { id: "arquitetura-concreto", cat: "arquitetura", text: "Contemporary architectural space with a board-formed concrete wall, a slot of natural light falling across the floor and a dark wood plane; clean lines and calm volume." },
    { id: "loft-industrial", cat: "arquitetura", text: "Converted industrial loft with exposed brick, steel beams and tall factory windows casting long golden light; the scene feels lived-in and authentic, not staged." },
    { id: "hotel-cinco-estrelas", cat: "arquitetura", text: "Lobby of a five-star hotel with a marble console, a softly lit arched mirror behind it and warm ambient light; discreet luxury with depth of field keeping the setting in soft focus." },
    { id: "biblioteca-classica", cat: "arquitetura", text: "Classic private library with dark leather spines in blurred shelves, a brass desk lamp glowing warm and an open window adding a cool edge of daylight." },
    { id: "galeria-arte", cat: "arquitetura", text: "Minimal art gallery with a bare white wall, a single long skylight and a polished concrete floor; the product is staged like a museum piece with careful spacing." },
    { id: "praia-por-do-sol", cat: "natureza", text: "Sandy beach at golden hour with soft surf in the distance and a warm low sun; relaxed aspirational leisure, the sand textured in the foreground and the sea softly blurred." },
    { id: "dunas-douradas", cat: "natureza", text: "Desert dunes with smooth wind-carved sand ridges in amber light, a clean horizon and long soft shadows; the scene is vast, quiet and cinematic." },
    { id: "floresta-bruma", cat: "natureza", text: "Misty pine forest at dawn with cool blue-green light filtering through trunks and a thin layer of mist close to the ground; fresh, calm and natural." },
    { id: "cachoeira-rochas", cat: "natureza", text: "Wet river rocks beside a gentle waterfall, cool spray in the air and soft diffused daylight; natural texture, vivid greens and crisp water highlights." },
    { id: "montanha-neve", cat: "natureza", text: "Snowy mountain ridge under clear winter sun, fresh powder on rock and a deep blue sky; crisp contrast, cold light and a sense of adventure." },
    { id: "jardim-botanico", cat: "natureza", text: "Botanical garden terrace with large leaves and soft dappled shade, warm natural light and a stone ledge; fresh, lush and sophisticated without props that imply claims." },
    { id: "lago-reflexo", cat: "natureza", text: "Still lake at blue hour with a mirror-smooth surface reflecting the sky, a few dark rocks on the shore and a faint cool glow; serene and cinematic." },
    { id: "rua-noturna-chuva", cat: "urbano", text: "Rain-wet city street at night with soft bokeh from street lights and warm reflections on the asphalt; moody, urban and aspirational, with the product lit cleanly in the foreground." },
    { id: "rooftop-cidade", cat: "urbano", text: "Rooftop terrace overlooking a city skyline at dusk, a low wooden table and warm lantern light; social, sophisticated and open." },
    { id: "garagem-neon", cat: "urbano", text: "Dark parking garage with concrete columns and a single cyan neon strip on the wall; cinematic, cool and modern, the product sharply lit against a moody backdrop." },
    { id: "estacao-metro", cat: "urbano", text: "Modern metro station platform with clean tiles, a long perspective and warm overhead light; urban, precise and quietly stylish." },
    { id: "cafe-manha", cat: "urbano", text: "Sunlit café table by a large window in the morning, soft warm light across a light wood surface and a blurred street outside; relaxed and everyday." },
    { id: "laboratorio-azul", cat: "tecnologia", text: "Clean laboratory counter in cool blue-white light with a precise glass surface and a faint reflection; scientific and technical, the product staged with exact composition." },
    { id: "pista-atletismo", cat: "esporte", text: "Running track in the early morning, the red surface glowing under low sun, a blurred lane line and cool air; energetic and athletic." },
    { id: "ginasio-premium", cat: "esporte", text: "Premium training gym with dark rubber flooring, a steel rack in soft focus and a single strong overhead light; focused, powerful and clean." },
    { id: "cockpit-esporte", cat: "tecnologia", text: "Sports car interior with carbon fibre trim, red ambient light on the dashboard and a leather steering wheel out of focus; performance and precision." },
    { id: "oficina-metal", cat: "trabalho", text: "Professional workshop with a steel bench, a lathe in soft focus behind and hard directional light; precise, honest and built to last." },
    { id: "cozinha-moderna", cat: "domestico", text: "Modern kitchen with a pale stone counter, a window with soft daylight and a blurred plant on the sill; calm, everyday and warm." }
  ];
  var PHOTO_POSES = [
    { id: "frontal-centrado", text: "Front-on, centred, eye-level view with the product's main face fully visible and symmetrical." },
    { id: "perfil-lateral", text: "Pure side profile at eye level showing the silhouette and depth of the product." },
    { id: "tres-quartos", text: "Three-quarter angle around 45 degrees, showing the front and one side with natural perspective." },
    { id: "plongee-superior", text: "Shot from directly above (top-down) so the product's top surface and layout are clearly visible." },
    { id: "contrapicado", text: "Low angle from below the product's base line, giving presence while keeping the product upright and stable." },
    { id: "diagonal-inclinado", text: "Diagonal composition with the product angled in its own base, physically coherent and resting on a real surface." },
    { id: "macro-detalhe", text: "Close macro framing on a functional detail of the product, filling most of the frame with shallow depth of field." },
    { id: "flat-lay-topo", text: "Overhead flat-lay arrangement with the product placed on the surface, lying flat, with clean even light." },
    { id: "deitado-horizontal", text: "Product lying horizontally on its side on a real surface, with a natural contact shadow along its length." },
    { id: "perspectiva-profunda", text: "Deep perspective with the product in the foreground and the scene receding behind it, lens compression giving depth." },
    { id: "meia-altura-apoio", text: "Product standing at mid-height on a real support surface, camera level with its centre, showing its full height." },
    { id: "traseira", text: "Rear view showing the back side and the construction of the product, lit so its material reads clearly." },
    { id: "angulo-30", text: "Shallow 30-degree angle with the front face slightly turned away from the camera, the product's depth visible." },
    { id: "detalhe-base", text: "Macro close-up of the product's base and its real contact with the surface, showing the shadow at the joint." },
    { id: "encostado-borda", text: "Product resting upright against a real surface edge, shown from a low camera height and physically stable." },
    { id: "compressao-teleobjetiva", text: "Telephoto compression at eye level, the product isolated against a softly blurred background." },
    { id: "topo-30-graus", text: "Top three-quarter angle looking down at about 30 degrees across the product's upper surface." },
    { id: "contraluz-silhueta", text: "Backlit view with the product's edges outlined by light while its form stays readable and not silhouetted away." },
    { id: "close-acabamento", text: "Close-up on the finish texture (surface, grain or polish) filling most of the frame." },
    { id: "frontal-baixa", text: "Front view from a slightly low camera height, product centred and upright on its base." },
    { id: "lateral-alto-contraste", text: "High-contrast side view with a single hard light sculpting the product's profile." },
    { id: "em-uso-funcional", people: true, text: "A real adult hand holding the product in a functional, natural grip, with five anatomically correct fingers and the product's real features clearly visible." },
    { id: "vestido-em-uso", people: true, text: "An adult model wearing the garment naturally in a relaxed pose, the garment's cut, seams and colour faithfully reproduced, no invented details." },
    { id: "interacao-caminhando", people: true, text: "An adult person in motion using or carrying the product naturally, with a soft motion sense and the product remaining sharp and undistorted." }
  ];
  // Adequação cenário ↔ nicho: o motor prioriza cenários que combinam com o produto (ex.: praia para moda praia).
  var PHOTO_FIT = {
    "praia-por-do-sol": /moda|praia|biqu|roupa|vestido|lingerie|saída|resort/i,
    "dunas-douradas": /moda|praia|roupa|vestido|resort|perfume|cosm/i,
    "cachoeira-rochas": /bebida|energ|[áa]gua|suplement|esporte|natural/i,
    "montanha-neve": /esporte|outdoor|aventura|bebida|relógio|roupa/i,
    "floresta-bruma": /cosm|beleza|perfume|natural|bebida|suplement/i,
    "jardim-botanico": /cosm|beleza|perfume|natural|bebida|caf/i,
    "lago-reflexo": /relógio|joia|perfume|cosm|moda/i,
    "rua-noturna-chuva": /relógio|eletr|moda|perfume|tênis|urban/i,
    "rooftop-cidade": /bebida|caf|relógio|moda|perfume|social/i,
    "garagem-neon": /eletr|tecnolog|relógio|ferrament|carro|automotiv/i,
    "estacao-metro": /relógio|eletr|moda|mochila|urban/i,
    "cafe-manha": /caf|bebida|cosm|doméstic|cozinha|alimento/i,
    "laboratorio-azul": /cosm|beleza|suplement|eletr|tecnolog|skin/i,
    "pista-atletismo": /esporte|suplement|tênis|fitness|bebida|energ/i,
    "ginasio-premium": /esporte|suplement|fitness|academia|whey|creatina/i,
    "cockpit-esporte": /relógio|automotiv|carro|eletr|esporte/i,
    "oficina-metal": /ferrament|alicate|chave|oficina|construç|relógio/i,
    "cozinha-moderna": /doméstic|cozinha|casa|utens|limpeza|caf/i,
    "titanio-escovado": /relógio|eletr|ferrament|tecnolog|joia|perfume/i,
    "veludo-noturno": /joia|relógio|perfume|cosm|moda|acess/i,
    "seda-champagne": /joia|perfume|cosm|moda|lingerie|acess/i,
    "marmore-branco-veios": /joia|relógio|perfume|cosm|acess/i,
    "boutique-luxo": /joia|relógio|perfume|moda|acess/i,
    "hotel-cinco-estrelas": /perfume|relógio|joia|moda|cosm/i,
    "biblioteca-classica": /relógio|perfume|caneta|livro|joia/i,
    "galeria-arte": /relógio|joia|perfume|eletr|design/i,
    "loft-industrial": /ferrament|eletr|relógio|tênis|urban/i,
    "arquitetura-concreto": /relógio|eletr|design|perfume|móvel/i,
    "madeira-atelier": /artesan|ferrament|caneta|relógio|perfume|joia/i,
    "linho-natural": /cosm|natural|moda|bebida|doméstic/i,
    "papel-texturizado": /papel|caderno|livro|cosm|perfume/i,
    "concreto-aparente": /eletr|relógio|ferrament|design|tênis/i,
    "ardosia-molhada": /bebida|cosm|perfume|relógio|joia/i,
    "travertino-editorial": /cosm|perfume|joia|relógio|suplement/i
  };
  function photoFit(scene, niche) { var re = PHOTO_FIT[scene.id]; return !!(re && niche && re.test(String(niche))); }
  function photoSceneById(id) { return allPhotoScenes().filter(function (s) { return s.id === id; })[0] || null; }
  function photoPoseById(id) { return PHOTO_POSES.filter(function (p) { return p.id === id; })[0] || null; }
  // Famílias de ângulo/perspectiva: duas poses da mesma família são o mesmo ângulo para o produto (V9).
  var POSE_FAMILY = {
    "frontal-centrado": "frontal", "frontal-baixa": "frontal", "meia-altura-apoio": "frontal",
    "perfil-lateral": "lateral", "lateral-alto-contraste": "lateral",
    "tres-quartos": "tres-quartos", "angulo-30": "tres-quartos", "diagonal-inclinado": "tres-quartos",
    "plongee-superior": "topo", "topo-30-graus": "topo", "flat-lay-topo": "topo",
    "contrapicado": "contrapicado", "encostado-borda": "contrapicado",
    "macro-detalhe": "macro", "detalhe-base": "macro", "close-acabamento": "macro",
    "traseira": "traseira", "perspectiva-profunda": "perspectiva", "compressao-teleobjetiva": "perspectiva",
    "contraluz-silhueta": "contraluz", "deitado-horizontal": "deitado"
  };
  function poseFamily(id) { return POSE_FAMILY[id] || (id ? "outra:" + id : ""); }
  // Bloqueia repetição de cenário ou posição para o MESMO produto (history: [{sceneId, poseId}])
  function photoRepeatIssue(history, scene, pose) {
    var h = Array.isArray(history) ? history : [];
    if (scene && h.some(function (x) { return x && x.sceneId === scene.id; })) return "CENARIO_REPETIDO";
    if (pose && h.some(function (x) { return x && x.poseId === pose.id; })) return "POSICAO_REPETIDA";
    if (pose && !pose.people && h.some(function (x) { var hp = x && photoPoseById(x.poseId); return hp && !hp.people && poseFamily(hp.id) === poseFamily(pose.id); })) return "ANGULO_REPETIDO";
    return null;
  }
  // Escolhe cenário e posição ainda não usados para o produto. Sem opção disponível ⇒ bloqueado (nada é cobrado).
  function pickPhotoScene(opts) {
    opts = opts || {};
    var hist = Array.isArray(opts.history) ? opts.history : [];
    var usedS = hist.map(function (x) { return x && x.sceneId; }), usedP = hist.map(function (x) { return x && x.poseId; });
    var people = !!opts.people, start = Math.abs(Math.floor(Number(opts.seed) || 0));
    var scenes = allPhotoScenes().filter(function (s) { return usedS.indexOf(s.id) < 0; });
    var usedFam = usedP.map(function (id) { var up = photoPoseById(id); return up && !up.people ? poseFamily(up.id) : null; }).filter(Boolean);
    var poses = PHOTO_POSES.filter(function (p) { return usedP.indexOf(p.id) < 0 && (!p.people || people) && (p.people || usedFam.indexOf(poseFamily(p.id)) < 0); });
    if (!scenes.length) return { blocked: true, reason: "CENARIOS_ESGOTADOS: todos os " + allPhotoScenes().length + " cenários já foram usados para este produto. Crie um novo ambiente antes de gerar." };
    if (!poses.length) return { blocked: true, reason: "POSICOES_ESGOTADAS: todas as posições disponíveis já foram usadas para este produto." };
    // pontuação: quantas palavras do nicho o cenário combina (ex.: "moda praia" pontua mais em praia-por-do-sol)
    var words = String(opts.niche || "").toLowerCase().split(/\s+/).filter(function (w) { return w.length > 2; });
    var score = function (sc) { var re = PHOTO_FIT[sc.id]; if (!re) return 0; return words.filter(function (w) { return re.test(w); }).length; };
    var best = scenes.map(score).reduce(function (m, v) { return Math.max(m, v); }, 0);
    var fit = best > 0 ? scenes.filter(function (sc) { return score(sc) === best; }) : [];
    var pool = fit.length ? fit : scenes;
    var usedCat = usedS.map(function (id) { var sc = photoSceneById(id); return sc ? sc.cat : null; });
    var fresh = pool.filter(function (sc) { return usedCat.indexOf(sc.cat) < 0; });
    if (fresh.length) pool = fresh; // contexto: prefere categoria de cenário ainda não usada para este produto
    return { blocked: false, scene: pool[start % pool.length], pose: poses[start % poses.length], fit: fit.length > 0 };
  }

  // ───────── V8 · nomes/descrições em português dos 50 comandos (interface), catálogo dinâmico e modo automático com rotação ─────────
  var CINE_CAT_PT = { luz: "Iluminação cinematográfica", cenario: "Cenários e texturas", produto: "Câmera e fotografia de produto", ugc: "Publicidade e lifestyle", arte: "Direção artística" };
  var CINE_PT = {
    LuxuryStudioLighting: "Iluminação de estúdio comercial com softbox e contraluz champanhe", ChiaroscuroGlow: "Contraste dramático com sombras profundas e luz dourada focada",
    GoldenHourRimLight: "Luz dourada de fim de tarde com contorno aspiracional", CinematicVolumetricDust: "Feixes de luz volumétrica com micropartículas suspensas",
    NeonNoirGlow: "Neon azul e violeta sobre superfícies escuras e reflexivas", SpecularHighlights: "Reflexos precisos em metal, vidro, verniz e cromo",
    AnamorphicLensFlare: "Flare anamórfico horizontal sutil, azul ou âmbar", SubtleBacklitMist: "Névoa retroiluminada para profundidade e separação de planos",
    MoodyWarmEditorial: "Pretos profundos com sombras quentes, bronze e champanhe", AtmosphericDepthOfField: "Profundidade de campo cinematográfica com bokeh e isolamento",
    MonolithicPedestal: "Pedestal monolítico de mármore, travertino ou concreto", LiquidGlassReflection: "Vidro fumê e reflexos cristalinos sobre superfície espelhada",
    BrushedTitaniumFinish: "Superfície de titânio escovado, aço escuro ou bronze oxidado", OrganicBotanicalLuxury: "Elementos botânicos sofisticados e minimalistas",
    ArchitecturalBrutalistLuxury: "Arquitetura contemporânea com concreto pigmentado e madeira escura", CrushedVelvetAndSilk: "Seda pesada e veludo em tons nobres",
    RawGeodeStone: "Cristais, pedras naturais e detalhes em linhas douradas", WaterSplashMacro: "Gotas, condensação e respingos congelados",
    MoltenGoldVeins: "Veios metálicos dourados sobre superfície nobre", AtmosphericSmokeAndIce: "Névoa rasteira e atmosfera fria com gelo seco",
    "100mmMacroCinematic": "Macro de 100 mm com precisão em texturas e acabamento", LowAngleHeroShot: "Ângulo inferior de presença monumental",
    DutchAngleDynamic: "Inclinação controlada para dinamismo", HighSpeedActionFreeze: "Partículas ou água congeladas ao redor do produto parado",
    DeconstructedLayering: "Componentes reais organizados em camadas artísticas", UltraSharpFocusStacking: "Nitidez total do produto com cenário suavemente desfocado",
    TiltShiftAesthetic: "Estética tilt-shift com foco seletivo editorial", DutchCommercial35mm: "Estética comercial europeia de 35 mm com grão fino",
    SymmetricalComposition: "Composição simétrica com linhas de fuga", DynamicPanAndMotionBlur: "Desfoque de movimento só no fundo, produto nítido",
    UGCAuthenticLux: "Estética natural de criador premium, sem aparência artificial", POVHandsOnLuxury: "Primeira pessoa com mãos anatomicamente corretas em uso",
    LifestyleAspirational: "Produto em situação real e aspiracional", BeforeAndAfterSplit: "Comparação antes e depois, só quando comprovada",
    UnboxingReveal: "Abertura premium da embalagem, sem acessórios inventados", TextureSwatchMacro: "Close extremo da textura e consistência reais",
    SocialProofContext: "Contexto natural de uso, sem depoimentos fabricados", HighEndRetailDisplay: "Exposição sofisticada de boutique premium",
    FlatLayEditorial: "Composição superior organizada com acessórios relevantes", HyperDetailProductCallout: "Destaque de lacres, relevos e acabamentos reais",
    CyberpunkLuxury: "Neon, cromo escuro, fibra de carbono e estética tecnológica", MinimalistQuietLuxury: "Luxo silencioso com tons neutros e espaço negativo",
    DarkModeHighContrast: "Fundo escuro texturizado com luz focalizada", CommercialCampaignVogue: "Estética de campanha editorial de alta moda",
    FuturisticBioTech: "Vidro óptico e iluminação científica, sem alegações", HighFashionSportsLuxury: "Alta moda combinada com energia esportiva",
    MonochromaticLuxury: "Composição tonal em uma família de cor", HyperrealRayTraced: "Iluminação fisicamente plausível com reflexos realistas (descrição de estilo)",
    EditorialStillLife: "Natureza-morta editorial com iluminação lateral", HyperContrastWarmGlow: "Sombras profundas e realces dourados intensos"
  };
  function commandPt(id) { return CINE_PT[id] || id; }
  function commandCatPt(cat) { return CINE_CAT_PT[cat] || cat; }
  // Incompatíveis com algum dos escolhidos (para o aviso da interface, sem trocar a escolha do usuário)
  function commandConflicts(ids) {
    var out = [];
    (ids || []).forEach(function (a) { (ids || []).forEach(function (b) { if (a < b && ((CINE_EXCL[a] || []).indexOf(b) >= 0 || (CINE_EXCL[b] || []).indexOf(a) >= 0)) out.push(a + " × " + b); }); });
    return out;
  }
  // Modo automático: rotação entre a biblioteca inteira. Prioriza comandos do nicho pouco usados; explora os demais.
  function autoCommandIds(niche, history) {
    var usage = {};
    (Array.isArray(history) ? history : []).forEach(function (h) { (h && h.commandIds || []).forEach(function (id) { usage[id] = (usage[id] || 0) + 1; }); });
    var base = commandsFor(niche);
    var ranked = CINE_IDS.map(function (id, i) { return { id: id, use: usage[id] || 0, rel: base.indexOf(id) >= 0 ? 0 : 1, i: i }; });
    ranked.sort(function (a, b) { return (a.use - b.use) || (a.rel - b.rel) || (a.i - b.i); });
    var pick = [];
    ranked.forEach(function (r) { if (pick.length < 4) { var t = pick.concat([r.id]); if (cleanCommandIds(t).length === t.length) pick.push(r.id); } });
    return pick;
  }
  // Catálogo dinâmico: combinações fisicamente coerentes de superfície × luz × atmosfera (além dos 34 cenários fixos)
  var DYN_SURFACES = [
    { id: "marmore", cat: "estudio", t: "polished white marble slab with fine grey veining", lights: ["janela", "softbox", "dourada"] },
    { id: "madeira", cat: "estudio", t: "oiled dark oak board with visible grain", lights: ["janela", "softbox", "dourada"] },
    { id: "vidro", cat: "estudio", t: "frosted glass plane over a soft gradient", lights: ["janela", "softbox", "dourada"] },
    { id: "tecido", cat: "estudio", t: "matte cotton fabric with soft natural creases", lights: ["janela", "softbox", "dourada"] },
    { id: "cimento", cat: "arquitetura", t: "polished concrete floor with a clean seam", lights: ["janela", "softbox"] },
    { id: "areia", cat: "natureza", t: "fine dry sand with gentle ripples", lights: ["janela", "dourada", "nublado"] },
    { id: "pedra", cat: "natureza", t: "weathered river stone with smooth wet patches", lights: ["janela", "dourada", "nublado"] },
    { id: "aluminio", cat: "tecnologia", t: "anodised aluminium plate with a fine brushed finish", lights: ["neon", "softbox"] }
  ];
  var DYN_LIGHTS = {
    janela: { t: "soft window daylight from one side" }, softbox: { t: "a large softbox key with a gentle fill card" },
    dourada: { t: "low golden-hour sun raking across the surface" }, nublado: { t: "overcast diffused sky light" },
    neon: { t: "a cool neon accent light from a single strip" }
  };
  var DYN_ATMOS = [
    { id: "limpa", t: "clean air with no haze" }, { id: "nevoa", t: "a faint low mist close to the surface" },
    { id: "poeira", t: "a few suspended dust particles catching the light" }, { id: "vapor", t: "a thin layer of cool vapour near the base" }
  ];
  var PHOTO_SCENES_DYN = [];
  DYN_SURFACES.forEach(function (s) {
    s.lights.forEach(function (lk) {
      DYN_ATMOS.forEach(function (a) {
        PHOTO_SCENES_DYN.push({ id: "dyn-" + s.id + "-" + lk + "-" + a.id, cat: s.cat, dyn: true,
          text: "Photographic set built on " + s.t + ", lit by " + DYN_LIGHTS[lk].t + ", with " + a.t + ". A physically coherent surface and atmosphere for the product, with no props that imply claims and no text." });
      });
    });
  });
  // catálogo ampliado: 34 fixos + dinâmicos (usado por seleção, validação e antirrepetição)
  function allPhotoScenes() { return PHOTO_SCENES.concat(PHOTO_SCENES_DYN); }
  // Escolhe a composição (entre as 50) cuja zona de texto e CTA NÃO tocam o produto detectado (com margem de 2%).
  // Sem caixa detectada ⇒ rejeitado (nunca usa caixa presumida). Sem composição livre ⇒ rejeitado (sem texto sobre o produto).
  function planAdLayout(fmt, opts) {
    opts = opts || {};
    var f = FORMATS[fmt];
    if (!f) throw new Error("FORMATO_INVALIDO");
    var start = Math.abs(Number(opts.seed) || 0) % AD_COMPOSITIONS.length, pb = opts.productBox || null;
    var extra = opts.hasBenefits ? 0.1 : 0; // altura reservada aos benefícios sob o título
    var px = function (r) { return { x: Math.round(r.x0 * f.w), y: Math.round(r.y0 * f.h), w: Math.round((r.x1 - r.x0) * f.w), h: Math.round((r.y1 - r.y0) * f.h) }; };
    if (!pb) return { fmt: fmt, rejected: true, reason: "PRODUTO_NAO_DETECTADO", tried: 0 };
    var prod = { x0: pb.x0 - 0.02, y0: pb.y0 - 0.02, x1: pb.x1 + 0.02, y1: pb.y1 + 0.02 };
    for (var k = 0; k < AD_COMPOSITIONS.length; k++) {
      var comp = AD_COMPOSITIONS[(start + k) % AD_COMPOSITIONS.length];
      var head = rectFrac(comp.zone.head), headAll = { x0: head.x0, y0: head.y0, x1: head.x1, y1: head.y1 + extra };
      var cta = rectFrac(comp.zone.cta);
      if (overlapArea(headAll, prod) === 0 && overlapArea(cta, prod) === 0) {
        return {
          fmt: fmt, comp: comp, ctaStyle: comp.ctaStyle, rejected: false,
          head: px(headAll), cta: px(cta), product: px(pb), conflict: false, overlap: 0, tried: k + 1
        };
      }
    }
    return { fmt: fmt, rejected: true, reason: "SEM_ESPACO_PARA_TEXTO", tried: AD_COMPOSITIONS.length };
  }

  // ───────── custos (USD) ─────────
  // FLUX.2 Edit: US$ 0,012 por megapixel de ENTRADA (redimensionada a 1 MP) + SAÍDA (fal.ai/models/fal-ai/flux-2/edit, verificado em 2026-12-17).
  // Nano Banana Pro Edit: US$ 0,15 por imagem (fal.ai/pricing, verificado em 2026-12-17).
  // OpenAI gpt-image-2.6-sunburst (developers.openai.com/api/docs/pricing, Standard): imagem de entrada US$ 8,00 / 1M tokens;
  // imagem de saída US$ 30,00 / 1M tokens. O custo real é calculado pelo `usage` devolvido pela própria API.
  var OPENAI_RATES = { imageInPerM: 8.0, imageOutPerM: 30.0 };
  // Teto de PLANEJAMENTO por imagem (reserva antes do envio). Não é preço: o gasto real vem do usage.
  var AD_PLAN_CEILING_USD = 0.15;
  var AD_NOTE = "Custo calculado pelos tokens reais (usage) da OpenAI com a tabela pública; reserva de planejamento de US$ 0,15 por imagem (conciliada pelo custo real após cada chamada).";
  var PRICE = { flux2PerMp: 0.012, nbpPerImage: 0.15, birefnetEst: 0.01, visionEst: 0.01, openaiImageCeil: AD_PLAN_CEILING_USD };
  function adUsd() { return PRICE.openaiImageCeil; }
  // Custo conservador a partir do usage: todos os tokens de entrada à taxa de imagem e todos os de saída à taxa de saída.
  function adCostFromUsage(usage) {
    var i = Number(usage && usage.input_tokens), o = Number(usage && usage.output_tokens);
    if (!(i >= 0) || !(o >= 0)) return null;
    return Math.round((i * OPENAI_RATES.imageInPerM + o * OPENAI_RATES.imageOutPerM) / 1e6 * 1e6) / 1e6;
  }
  function fluxUsd(w, h) { return Math.round((PRICE.flux2PerMp * ((w * h) / 1e6 + 1)) * 10000) / 10000; }
  function backdropUsd(engine, fmt) {
    var f = FORMATS[fmt];
    if (!f) throw new Error("FORMATO_INVALIDO");
    if (engine === "openai") return adUsd();
    return engine === "premium" ? PRICE.nbpPerImage : fluxUsd(f.w, f.h);
  }
  function quote(opts) {
    var lines = [];
    (opts.formats || []).forEach(function (fmt) {
      lines.push({ step: "Fundo " + fmt, engine: opts.engine, usd: backdropUsd(opts.engine, fmt) });
    });
    if (opts.cutout) lines.push({ step: "Recorte BiRefNet", usd: PRICE.birefnetEst, note: "estimativa; só se não houver recorte na Biblioteca" });
    if (opts.vision) lines.push({ step: "Vision AI (fidelidade)", usd: PRICE.visionEst, note: "estimativa; reconciliada com o custo real retornado" });
    var total = Math.round(lines.reduce(function (s, l) { return s + l.usd; }, 0) * 10000) / 10000;
    return { lines: lines, totalUsd: total };
  }

  // Decisão de orçamento (pura). spent/* são somas já registradas; est é o custo do passo.
  function budgetDecision(o) {
    var cap = Number(o.capUsd), perRun = Number(o.perRunUsd || 0), est = Number(o.estUsd);
    if (!(cap > 0)) return { ok: false, code: "BUDGET_NOT_CONFIGURED", status: 402 };
    if (!(est >= 0)) return { ok: false, code: "EST_INVALIDO", status: 400 };
    if (Number(o.spentPoolUsd || 0) + est > cap + 1e-9) return { ok: false, code: "BUDGET_POOL_EXCEEDED", status: 402 };
    if (perRun > 0 && Number(o.spentRunUsd || 0) + est > perRun + 1e-9) return { ok: false, code: "BUDGET_RUN_EXCEEDED", status: 402 };
    return { ok: true };
  }

  // Chave de cache determinística (FNV-1a 32 em duas sementes) — idêntica no navegador e no servidor.
  function hashKey(obj) {
    var s = JSON.stringify(obj, Object.keys(obj).sort());
    var h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0;
    }
    return ("00000000" + h1.toString(16)).slice(-8) + ("00000000" + h2.toString(16)).slice(-8);
  }

  var api = {
    FORMATS: FORMATS, FORMAT_KEYS: FORMAT_KEYS, safeZone: safeZone,
    adaptiveDirection: adaptiveDirection, DIRECTION_TOKENS: DIRECTION_TOKENS, DIRECTIONS: DIRECTIONS, DIRECTION_LABELS: DIRECTION_LABELS, STYLES: STYLES, tokensFor: tokensFor,
    claimIssues: claimIssues, buildCopy: buildCopy, buildCta: buildCta,
    computeLayout: computeLayout, estLines: estLines,
    backdropPrompt: backdropPrompt, NEGATIVE: NEGATIVE,
    AD_SIZES: AD_SIZES, adRequestSize: adRequestSize, adCropRect: adCropRect, adPlatePrompt: adPlatePrompt,
    AD_PALETTES: AD_PALETTES, paletteFor: paletteFor, AD_COMPOSITIONS: AD_COMPOSITIONS, compositionFor: compositionFor,
    familyFor: familyFor, AD_FAMILIES: AD_FAMILIES, typoById: typoById, AD_EFFECTS: AD_EFFECTS, buildSeal: buildSeal, REFRAME_OPTS: REFRAME_OPTS, transformBox: transformBox, segmentPlate: segmentPlate,
    AD_MODELS: AD_MODELS, AD_MODEL_CATEGORIES: AD_MODEL_CATEGORIES, modelById: modelById, humanFor: humanFor,
    poseFamily: poseFamily, POSE_FAMILY: POSE_FAMILY, auditBatch: auditBatch, chooseTechnique: chooseTechnique, hybridSlot: hybridSlot, hybridComposition: hybridComposition, HYB: HYB, PHOTO_SCENES: PHOTO_SCENES, PHOTO_SCENES_DYN: PHOTO_SCENES_DYN, allPhotoScenes: allPhotoScenes, PHOTO_FIT: PHOTO_FIT,
    CINE_PT: CINE_PT, CINE_CAT_PT: CINE_CAT_PT, commandPt: commandPt, commandCatPt: commandCatPt, commandConflicts: commandConflicts, autoCommandIds: autoCommandIds, CINE_EXCL: CINE_EXCL, PHOTO_POSES: PHOTO_POSES, photoSceneById: photoSceneById, photoPoseById: photoPoseById, photoRepeatIssue: photoRepeatIssue, pickPhotoScene: pickPhotoScene,
    CINE_COMMANDS: CINE_COMMANDS, CINE_IDS: CINE_IDS, commandsFor: commandsFor, cleanCommandIds: cleanCommandIds, commandPrompt: commandPrompt,
    AD_ICONS: AD_ICONS, AD_NETWORKS: AD_NETWORKS, CTA_ICON: CTA_ICON, buildContact: buildContact, extractPalette: extractPalette, suggestCtaColor: suggestCtaColor,
    rectFrac: rectFrac, overlapArea: overlapArea, productBoxFromGrid: productBoxFromGrid, planAdLayout: planAdLayout,
    AD_SCENARIOS: AD_SCENARIOS, scenarioFor: scenarioFor, AD_TYPO: AD_TYPO, typoFor: typoFor, AD_PLACEMENTS: AD_PLACEMENTS, AD_TEXT_ZONES: AD_TEXT_ZONES, AD_CTA_STYLES: AD_CTA_STYLES, AD_NOTE: AD_NOTE, AD_PLAN_CEILING_USD: AD_PLAN_CEILING_USD, adUsd: adUsd, adCostFromUsage: adCostFromUsage,
    PRICE: PRICE, fluxUsd: fluxUsd, backdropUsd: backdropUsd, quote: quote, budgetDecision: budgetDecision,
    hashKey: hashKey
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NXStudio = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
