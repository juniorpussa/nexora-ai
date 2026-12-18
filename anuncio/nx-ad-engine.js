/* NEXORA ADVERTISING DESIGN ENGINE V1.0 — camada INDEPENDENTE de composição publicitária.
 * Não toca no NEXORA CINEMATIC CORE (nexora-cinematic-core/). Não faz nenhuma chamada de rede e não gera imagens.
 * Conteúdo: formatos e zonas seguras, sugestões de copy por regras locais (marcadas SUGERIDO PELA IA),
 * controle de qualidade e estado editável com desfazer/refazer. Renderização fica em nx-ad-render.js. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NXAd = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var FORMATS = {
    "9:16": { w: 1080, h: 1920, safe: { top: 0.14, bottom: 0.275 } },
    "4:5": { w: 1080, h: 1350, safe: { top: 0.08, bottom: 0.12 } },
    "1:1": { w: 1080, h: 1080, safe: { top: 0.08, bottom: 0.1 } },
    "16:9": { w: 1280, h: 720, safe: { top: 0.08, bottom: 0.1 } }
  };

  // Estilos gráficos. Fontes são do sistema (Windows): nenhuma fonte externa é baixada.
  var STYLES = {
    "luxo-dourado": { label: "Luxo dourado", font: "Georgia", weight: "bold", italic: true, upper: false, color: "#F7E3A1", hl: "#E8B94A", overlay: "rgba(8,6,2,0.55)", cta: { bg: "#D4A437", fg: "#1A1305" } },
    "editorial": { label: "Editorial sofisticado", font: "Georgia", weight: "bold", italic: false, upper: false, color: "#FFFFFF", hl: "#F2D7A0", overlay: "rgba(0,0,0,0.42)", cta: { bg: "#FFFFFF", fg: "#111111" } },
    "cinematografico": { label: "Cinematográfico escuro", font: "Arial", weight: "bold", italic: false, upper: true, color: "#FFFFFF", hl: "#FF8A3D", overlay: "rgba(0,0,0,0.5)", cta: { bg: "#FF8A3D", fg: "#0B0B0B" } },
    "tropical": { label: "Tropical premium", font: "Verdana", weight: "bold", italic: false, upper: false, color: "#FFFFFF", hl: "#FFD23F", overlay: "rgba(0,70,70,0.35)", cta: { bg: "#FFD23F", fg: "#00332F" } },
    "tecnologia": { label: "Tecnologia futurista", font: "Arial", weight: "bold", italic: false, upper: true, color: "#E6FBFF", hl: "#27E1FF", overlay: "rgba(2,10,20,0.5)", cta: { bg: "#27E1FF", fg: "#00121A" } },
    "minimalismo": { label: "Minimalismo elegante", font: "Arial", weight: "normal", italic: false, upper: false, color: "#1C1C1C", hl: "#1C1C1C", overlay: "rgba(255,255,255,0.35)", cta: { bg: "#1C1C1C", fg: "#FFFFFF" } },
    "esportivo": { label: "Esportivo energético", font: "Arial", weight: "bold", italic: false, upper: true, color: "#FFFFFF", hl: "#FFE000", overlay: "rgba(0,0,0,0.45)", cta: { bg: "#E10600", fg: "#FFFFFF" } },
    "artesanal": { label: "Artesanal", font: "Georgia", weight: "bold", italic: true, upper: false, color: "#FFF6E5", hl: "#E9B872", overlay: "rgba(40,20,8,0.45)", cta: { bg: "#E9B872", fg: "#2B1A0B" } },
    "beleza": { label: "Beleza premium", font: "Georgia", weight: "normal", italic: true, upper: false, color: "#FFF1F4", hl: "#F7B7C8", overlay: "rgba(40,6,16,0.4)", cta: { bg: "#F7B7C8", fg: "#3A0A18" } },
    "varejo": { label: "Varejo de alta conversão", font: "Arial", weight: "bold", italic: false, upper: true, color: "#FFFFFF", hl: "#FFD400", overlay: "rgba(0,0,0,0.4)", cta: { bg: "#FFD400", fg: "#111111" } }
  };

  var PLATFORMS = ["tiktok", "tiktok_shop", "instagram", "facebook", "youtube", "whatsapp", "site", "loja"];

  // Expressões proibidas (falsa escassez, falsa promoção, depoimento, superlativo, cura e referências de link/carrinho comercial).
  var BANNED = [
    /[úu]ltim[ao]s?\s+(unidades|pe[cç]as|dias|vagas)/i, /s[óo]\s+hoje/i, /promo[cç][ãa]o/i, /desconto/i, /oferta\s+(imperd[ií]vel|rel[âa]mpago)/i,
    /depoimento/i, /cliente\s+(diz|disse|aprovou)/i, /melhor\s+do\s+mundo/i, /\bnúmero\s+1\b/i, /\b100\s?%/i, /resultado\s+garantido/i, /\bcura\b/i, /milagr/i,
    /link\s+(da\s+bio|abaixo|na\s+bio)/i, /carrinho/i
  ];

  // Palavras que só podem aparecer se estiverem sustentadas pelos dados do produto.
  var CLAIM_WORDS = [/artesanal|artesanais|artesanato/i, /feito\s+[àa]\s+m[ãa]o/i, /exclusiv/i, /conforto/i, /original/i, /importado/i, /premium/i];

  // Erros comuns de grafia/acentuação (heurística de revisão; não corrige sozinho).
  var SPELL = [/\bvoce\b/i, /\bsao\b/i, /\bnao\b/i, /\bja\b/i, /\bate\b(?!\s+(o|a)\b)/i, /\bcoleçao\b/i, /\bvc\b/i];

  function clean(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  function norm(s) { return clean(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }

  function bannedHits(text) {
    var t = clean(text), out = [];
    BANNED.forEach(function (rx) { var m = t.match(rx); if (m) out.push(m[0]); });
    return out;
  }

  // Alegações que aparecem no texto mas não estão nos dados do produto.
  function unsupportedClaims(text, product) {
    var base = norm((product.productName || "") + " " + (product.benefits || []).join(" ") + " " + (product.niche || ""));
    var t = clean(text), out = [];
    CLAIM_WORDS.forEach(function (rx) {
      var m = t.match(rx);
      if (m) {
        var key = norm(m[0]).replace(/[^a-z]/g, "");
        var supported = base.indexOf(key.slice(0, Math.max(5, key.length - 2))) >= 0;
        if (!supported) out.push(m[0]);
      }
    });
    return out;
  }

  function spellIssues(text) {
    var t = clean(text), out = [];
    SPELL.forEach(function (rx) { var m = t.match(rx); if (m) out.push(m[0]); });
    if (/\s{2,}/.test(String(text))) out.push("espaço duplo");
    return out;
  }

  // Sugestões de copy (regras locais, sem IA paga). Marcadas como SUGERIDO PELA IA na interface.
  function suggest(product, opts) {
    opts = opts || {};
    var seed = Number(opts.seed || 0);
    var name = clean(product.productName) || "seu produto";
    var benefits = (product.benefits || []).map(clean).filter(Boolean);
    var platform = PLATFORMS.indexOf(opts.platform) >= 0 ? opts.platform : "instagram";
    var framework = benefits.length >= 2 ? "FAB" : (/problema|dor|cansad|sem\s/i.test((product.audience || "") + " " + benefits.join(" ")) ? "PAS" : "AIDA");
    var first = benefits[0] || name;
    var heads = [
      "Sofisticação que se percebe de longe",
      "Um detalhe que muda a sua presença",
      "Feito para quem não passa despercebido"
    ];
    var complement = benefits.length ? benefits.slice(0, 2).join(" · ") : name;
    var ctas = {
      whatsapp: ["Chame no WhatsApp", "Peça pelo WhatsApp"],
      tiktok_shop: ["Clique na sacolinha aqui embaixo"],
      instagram: ["Garanta o seu hoje", "Saiba mais no perfil"],
      facebook: ["Garanta o seu hoje", "Conheça agora"],
      youtube: ["Conheça agora"],
      site: ["Conheça o produto", "Garanta o seu hoje"],
      loja: ["Garanta o seu hoje", "Encomende o seu"],
      tiktok: ["Garanta o seu hoje"]
    };
    var cta = ctas[platform] || ["Garanta o seu hoje"];
    var highlights = [];
    benefits.forEach(function (b) { clean(b).split(" ").forEach(function (w) { if (w.length > 4 && highlights.indexOf(w) < 0) highlights.push(w); }); });
    var hl = highlights.slice(0, 2);
    var rot = seed % heads.length;
    var headlines = [heads[rot], heads[(rot + 1) % heads.length], heads[(rot + 2) % heads.length]];
    headlines = headlines.map(function (h) { return h; });
    return {
      framework: framework,
      headlines: headlines,
      complement: complement,
      ctas: cta.slice(),
      highlights: hl,
      styleSuggestion: opts.styleSuggestion || "editorial",
      platform: platform,
      sugeridoPelaIA: true
    };
  }

  // Controle de qualidade. Retorna lista de problemas (vazia = aprovado nas checagens automáticas).
  function qualityIssues(state, product) {
    var issues = [];
    var L = state.layers;
    ["headline", "complement", "cta"].forEach(function (k) {
      var layer = L[k];
      if (!layer || !layer.enabled) return;
      var txt = layer.text;
      if (!clean(txt)) issues.push({ layer: k, type: "vazio", detail: "texto vazio" });
      bannedHits(txt).forEach(function (b) { issues.push({ layer: k, type: "proibido", detail: b }); });
      unsupportedClaims(txt, product).forEach(function (c) { issues.push({ layer: k, type: "alegacao_nao_sustentada", detail: c }); });
      spellIssues(txt).forEach(function (s) { issues.push({ layer: k, type: "ortografia", detail: s }); });
    });
    if (L.whatsapp && L.whatsapp.enabled && !/\d{10,13}/.test(String(L.whatsapp.number || "").replace(/\D/g, ""))) {
      issues.push({ layer: "whatsapp", type: "cta_incompativel", detail: "WhatsApp sem número informado pelo cliente" });
    }
    if (L.cta && L.cta.enabled && L.cta.kind === "tiktok_shop" && state.platform !== "tiktok_shop") {
      issues.push({ layer: "cta", type: "cta_incompativel", detail: "sacolinha só no modo TikTok Shop" });
    }
    if (L.complement && L.complement.enabled && product.benefits) {
      var known = norm(product.benefits.join(" "));
      clean(L.complement.text).split(/\s*[·,]\s*/).forEach(function (part) {
        var p = norm(part); if (p && known.indexOf(p.slice(0, Math.max(6, p.length - 3))) < 0 && p.length > 6) {
          issues.push({ layer: "complement", type: "beneficio_nao_informado", detail: clean(part) });
        }
      });
    }
    return issues;
  }

  // Layout: posições em fração da imagem (x, y do canto/centro conforme align). Respeita zonas seguras.
  function defaultLayers(sugg, style, platform) {
    var st = STYLES[style] || STYLES.editorial;
    return {
      headline: { enabled: true, text: sugg.headlines[0], highlights: sugg.highlights, font: st.font, weight: st.weight, italic: st.italic, upper: st.upper, color: st.color, hl: st.hl, size: 0.085, align: "left", x: 0.07, y: 0.17, maxWidth: 0.82, edited: false },
      complement: { enabled: true, text: sugg.complement, font: st.font, color: st.color, size: 0.034, align: "left", x: 0.07, y: 0.37, maxWidth: 0.7, edited: false },
      cta: { enabled: true, text: sugg.ctas[0], kind: platform, font: "Arial", weight: "bold", size: 0.036, align: "left", x: 0.07, y: 0.6, bg: st.cta.bg, fg: st.cta.fg, edited: false },
      whatsapp: { enabled: false, number: "" },
      brand: { enabled: false, name: "", x: 0.07, y: 0.9, size: 0.03, color: st.color, edited: false },
      logo: { enabled: false, dataUrl: null, x: 0.82, y: 0.05, w: 0.16 },
      overlay: { enabled: true, color: st.overlay }
    };
  }

  function createState(product, opts) {
    opts = opts || {};
    var fmt = FORMATS[opts.format] ? opts.format : "9:16";
    var style = STYLES[opts.style] ? opts.style : "editorial";
    var platform = PLATFORMS.indexOf(opts.platform) >= 0 ? opts.platform : "instagram";
    var sugg = suggest(product, { seed: opts.seed || 0, platform: platform, styleSuggestion: style });
    var st = { format: fmt, style: style, platform: platform, product: { productName: clean(product.productName), benefits: (product.benefits || []).map(clean), niche: clean(product.niche), audience: clean(product.audience) }, suggestions: sugg, layers: defaultLayers(sugg, style, platform) };
    return st;
  }

  // Edição não destrutiva: cada alteração cria um novo estado (imutável) para desfazer/refazer.
  function clone(s) { return JSON.parse(JSON.stringify(s)); }
  function editLayer(state, layerName, patch) {
    var next = clone(state);
    var layer = next.layers[layerName];
    if (!layer) throw new Error("CAMADA_INVALIDA");
    Object.keys(patch).forEach(function (k) { layer[k] = patch[k]; });
    if (Object.prototype.hasOwnProperty.call(patch, "text")) layer.edited = true; // texto manual nunca é substituído automaticamente
    return next;
  }
  function regenerateSuggestions(state, seed) {
    var next = clone(state);
    var s = suggest(next.product, { seed: seed, platform: next.platform, styleSuggestion: next.style });
    next.suggestions = s;
    ["headline", "complement", "cta"].forEach(function (k) {
      var layer = next.layers[k];
      if (layer.edited) return; // preserva edição manual
      if (k === "headline") layer.text = s.headlines[seed % 3];
      if (k === "complement") layer.text = s.complement;
      if (k === "cta") layer.text = s.ctas[0];
      layer.highlights = k === "headline" ? s.highlights : layer.highlights;
    });
    return next;
  }
  function restoreSuggestions(state) {
    var base = createState(state.product, { format: state.format, style: state.style, platform: state.platform, seed: 0 });
    base.layers.whatsapp = clone(state.layers.whatsapp);
    base.layers.brand = clone(state.layers.brand);
    base.layers.logo = clone(state.layers.logo);
    return base;
  }

  function History(initial) {
    var past = [], future = [], present = initial;
    return {
      get: function () { return present; },
      push: function (next) { past.push(present); present = next; future = []; return present; },
      undo: function () { if (!past.length) return present; future.push(present); present = past.pop(); return present; },
      redo: function () { if (!future.length) return present; past.push(present); present = future.pop(); return present; },
      canUndo: function () { return past.length > 0; },
      canRedo: function () { return future.length > 0; }
    };
  }

  function sizeFor(fmt) { return FORMATS[fmt] || FORMATS["9:16"]; }

  return {
    FORMATS: FORMATS, STYLES: STYLES, PLATFORMS: PLATFORMS, BANNED: BANNED,
    bannedHits: bannedHits, unsupportedClaims: unsupportedClaims, spellIssues: spellIssues,
    suggest: suggest, qualityIssues: qualityIssues, createState: createState,
    editLayer: editLayer, regenerateSuggestions: regenerateSuggestions, restoreSuggestions: restoreSuggestions,
    History: History, sizeFor: sizeFor, clone: clone
  };
});
