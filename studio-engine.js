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
    ["LX01", "luxo", "dark marble plinth with soft specular reflections"],
    ["LX02", "luxo", "black glossy surface with a fine gold rim light"],
    ["LX03", "luxo", "warm champagne silk drape softly out of focus"],
    ["LX04", "luxo", "polished brass pedestal with a gradient of deep teal"],
    ["LX05", "luxo", "velvet charcoal backdrop with a single key spotlight"],
    ["LX06", "luxo", "onyx slab with subtle vein texture and mirror floor"],
    ["LX07", "luxo", "ivory stone podium and diffused window light"],
    ["LX08", "luxo", "midnight navy studio with teal edge light haze"],
    ["LX09", "luxo", "frosted glass plinth over deep bordeaux gradient"],
    ["LX10", "luxo", "dark walnut table with brushed metal accents"],
    // lifestyle (9)
    ["LS01", "lifestyle", "sunlit wooden shelf in a calm modern living room"],
    ["LS02", "lifestyle", "marble kitchen counter with blurred morning window"],
    ["LS03", "lifestyle", "linen tablecloth and ceramic tray in soft daylight"],
    ["LS04", "lifestyle", "bathroom vanity with folded towels and warm lamp"],
    ["LS05", "lifestyle", "beige sofa corner with out-of-focus plants"],
    ["LS06", "lifestyle", "bedroom nightstand with linen and golden hour glow"],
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
    ["MC04", "macro", "matte black field with a single rim light"],
    ["MC05", "macro", "pastel colour gradient, very soft focus"],
    ["MC06", "macro", "water-like glossy reflection on dark glass"],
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
    ["IM02", "impacto", "dynamic diagonal light beams over a dark stage"],
    ["IM03", "impacto", "vivid gradient spotlight with strong directional shadows"],
    ["IM04", "impacto", "high contrast rim light and smoke haze in the background"],
    ["IM05", "impacto", "geometric podium stack with confident colour accent"],
    ["IM06", "impacto", "electric colour gradient with crisp hard shadow"],
    ["IM07", "impacto", "dark arena stage with a warm sweeping light"]
  ];
  var DIRECTIONS = ["luxo", "lifestyle", "demonstracao", "macro", "minimalista", "impacto"];
  var DIRECTION_LABELS = {
    luxo: "Estúdio de luxo", lifestyle: "Lifestyle", demonstracao: "Demonstração",
    macro: "Macro", minimalista: "Minimalismo", impacto: "Alto impacto comercial"
  };
  var STYLES = {
    solido: { label: "Sólido", prompt: "clean solid colour backdrop" },
    glass: { label: "Glassmorphism", prompt: "frosted glass panels and soft translucent reflections in the background" },
    "3d": { label: "3D", prompt: "three-dimensional rendered stage with geometric podium and soft global illumination" }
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
  var HEADLINE_TEMPLATES = [
    function (p, b) { return p + ": " + b; },
    function (p, b) { return b + ". Conheça o " + p + "."; },
    function (p, b) { return "Descubra o " + p + ". " + b + "."; },
    function (p, b) { return p + " — " + b; },
    function (p, b) { return "Seu " + p.toLowerCase() + " com " + b.charAt(0).toLowerCase() + b.slice(1) + "."; },
    function (p, b) { return p + ": o detalhe que faz diferença — " + b.charAt(0).toLowerCase() + b.slice(1) + "."; }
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
    var headline = trimTo(HEADLINE_TEMPLATES[idx](name, cap(benefits[0]).replace(/[.!?]+$/, "")), 64);
    return { ok: true, headline: headline, benefits: benefits, productName: name };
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
    if (type === "link_bio") return { ok: true, type: type, text: "Link na bio" };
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
  // Paletas de cor (variam a cada geração; escolhidas pelo UI/seed). Nunca tiram a fidelidade do produto.
  var AD_PALETTES = [
    { id: "ouro-preto", label: "Ouro e preto", prompt: "black, charcoal and warm gold accents" },
    { id: "rosa-areia", label: "Rosa coral e areia", prompt: "coral pink, sand and cream tones" },
    { id: "petroleo-branco", label: "Azul-petróleo e branco", prompt: "deep teal, white and pale aqua accents" },
    { id: "salvia-marfim", label: "Verde-sálvia e marfim", prompt: "sage green, ivory and soft beige" },
    { id: "vermelho-grafite", label: "Vermelho vivo e grafite", prompt: "bold red, graphite grey and white highlights" }
  ];
  // Composições variadas (escolhidas pela semente, sem perder a fidelidade do produto)
  var AD_COMPOSITIONS = [
    { id: "hero-centro", prompt: "product centred as the hero, camera at eye level, symmetrical balanced frame" },
    { id: "hero-direita", prompt: "product placed right of centre on a third, camera slightly low, open negative space on the left" },
    { id: "hero-esquerda", prompt: "product placed left of centre on a third, camera slightly high, open negative space on the right" },
    { id: "plano-alto", prompt: "three-quarter top-down view of the product on a surface, diagonal leading lines, generous empty foreground" }
  ];
  function compositionFor(seed) { return AD_COMPOSITIONS[Math.abs(Number(seed) || 0) % AD_COMPOSITIONS.length]; }
  function paletteFor(seed) { return AD_PALETTES[Math.abs(Number(seed) || 0) % AD_PALETTES.length]; }

  // Prompt de PLACA VISUAL (sem texto). Headline, benefícios e CTA são desenhados pelo app, editáveis sem nova geração.
  // Vale para qualquer produto, nicho, público e plataforma.
  function adPlatePrompt(b) {
    b = b || {};
    var f = FORMATS[b.fmt];
    if (!f) throw new Error("FORMATO_INVALIDO");
    var st = STYLES[b.style] || STYLES.solido;
    var pal = paletteFor(b.paletteSeed);
    var comp = compositionFor(b.paletteSeed);
    var toks = (b.directionIds || []).map(function (id) {
      var t = DIRECTION_TOKENS.filter(function (x) { return x[0] === id; })[0];
      return t ? t[2] : null;
    }).filter(Boolean).slice(0, 3);
    var z = safeZone(b.fmt);
    var human = AD_HUMAN[b.human] || "";
    return [
      "ROLE: senior international advertising art director and commercial photographer. Create ONE finished, photorealistic advertising photograph for a " + (b.platform || "social media") + " ad, " + f.w + "x" + f.h + " aspect (" + b.fmt + ").",
      "PRODUCT FIDELITY (highest priority): the attached photograph is the ONLY reference for the product. Reproduce the exact product: same shape, proportions, colours, materials, finish, logo, label and component count. Show EXACTLY ONE unit of the product. Do not duplicate, mirror, ghost, float, morph, add parts or deform it. The product rests on a real contact surface with a natural contact shadow.",
      "PRODUCT CATEGORY: " + (b.niche || "general consumer product") + ". Audience: " + (b.audience || "general consumers") + ". Build a believable, contextual scene that fits this category and audience.",
      "ART DIRECTION: " + st.prompt + ". Colour palette: " + pal.prompt + ". " + (toks.length ? toks.join("; ") + ". " : "") + "Premium commercial lighting: soft key light from the top, gentle rim light, controlled shadows, high dynamic range, realistic colour. Shot like a Sony A7 IV with an 85mm f/1.4 lens, shallow depth of field.",
      "QUALITY BAR: premium commercial advertising photography at the level of top fashion and beauty campaigns: realistic materials and skin-like textures where present, controlled specular highlights, clean and believable shadows, rich but natural colour, sharp focus on the product, restrained and persuasive mood, no clutter.",
      human ? "HUMAN MODEL: " + human : "NO PEOPLE, NO HANDS in this image.",
      "NO TEXT: do not render any text, letters, numbers, prices, labels, logos or watermarks anywhere in the image. Leave clean, uncluttered areas: the upper part of the frame (about " + pct(z.top) + "% from the top) and the lower part (below " + pct(z.bottom) + "%) must stay simple so that headline and call-to-action can be placed there later.",
      "COMPOSITION (" + comp.id + "): " + comp.prompt + ". Never crop the product; no element touching the frame edges.",
      "NEGATIVE: duplicate product, extra product units, floating product, deformed product, wrong colours, any text or letters, watermark, price tag, stock-photo look, blurry image, low resolution, extra fingers, unrealistic reflections, cropped product."
    ].join("\n\n");
  }

  // ───────── custos (USD) ─────────
  // FLUX.2 Edit: US$ 0,012 por megapixel de ENTRADA (redimensionada a 1 MP) + SAÍDA (fal.ai/models/fal-ai/flux-2/edit, verificado em 2026-12-17).
  // Nano Banana Pro Edit: US$ 0,15 por imagem (fal.ai/pricing, verificado em 2026-12-17).
  // OpenAI gpt-image-2.6-sunburst (developers.openai.com/api/docs/pricing, Standard): imagem de entrada US$ 8,00 / 1M tokens;
  // imagem de saída US$ 30,00 / 1M tokens. O custo real é calculado pelo `usage` devolvido pela própria API.
  var OPENAI_RATES = { imageInPerM: 8.0, imageOutPerM: 30.0 };
  // Teto de PLANEJAMENTO por imagem (reserva antes do envio). Não é preço: o gasto real vem do usage.
  var AD_PLAN_CEILING_USD = 0.5;
  var AD_NOTE = "Custo calculado pelos tokens reais (usage) da OpenAI com a tabela pública; reserva de planejamento de US$ 0,50 por imagem.";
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
    DIRECTION_TOKENS: DIRECTION_TOKENS, DIRECTIONS: DIRECTIONS, DIRECTION_LABELS: DIRECTION_LABELS, STYLES: STYLES, tokensFor: tokensFor,
    claimIssues: claimIssues, buildCopy: buildCopy, buildCta: buildCta,
    computeLayout: computeLayout, estLines: estLines,
    backdropPrompt: backdropPrompt, NEGATIVE: NEGATIVE,
    AD_SIZES: AD_SIZES, adRequestSize: adRequestSize, adCropRect: adCropRect, adPlatePrompt: adPlatePrompt,
    AD_PALETTES: AD_PALETTES, paletteFor: paletteFor, AD_COMPOSITIONS: AD_COMPOSITIONS, compositionFor: compositionFor, AD_NOTE: AD_NOTE, AD_PLAN_CEILING_USD: AD_PLAN_CEILING_USD, adUsd: adUsd, adCostFromUsage: adCostFromUsage,
    PRICE: PRICE, fluxUsd: fluxUsd, backdropUsd: backdropUsd, quote: quote, budgetDecision: budgetDecision,
    hashKey: hashKey
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NXStudio = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
