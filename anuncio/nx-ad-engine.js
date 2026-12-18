/* NEXORA ADVERTISING DESIGN ENGINE V1.0 — motor de copy e estado (sem IA paga, sem rede).
 * Camada independente: nunca altera a fotografia cinematográfica aprovada.
 * Copy: bancos por categoria de produto, estruturas AIDA/PAS/FAB, histórico anti-repetição,
 * alegações só quando sustentadas pelos dados do produto. */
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

  // Estilos de base (cor e sobreposição). A tipografia e o efeito vêm das "famílias" em nx-ad-art.js.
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

  // Plataformas e destinos comerciais da CTA (o cliente escolhe o destino).
  var PLATFORMS = ["tiktok", "tiktok_shop", "instagram", "facebook", "youtube", "whatsapp", "site", "loja"];
  var DESTINATIONS = ["whatsapp", "loja", "link", "perfil", "tiktok_shop"];

  // Expressões proibidas (falsa escassez, falsa promoção, depoimento, superlativo, cura e referências de link/carrinho comercial).
  var BANNED = [
    /[úu]ltim[ao]s?\s+(unidades|pe[cç]as|dias|vagas)/i, /s[óo]\s+hoje/i, /promo[cç][ãa]o/i, /desconto/i, /oferta\s+(imperd[ií]vel|rel[âa]mpago)/i,
    /depoimento/i, /cliente\s+(diz|disse|aprovou)/i, /melhor\s+do\s+mundo/i, /\bnúmero\s+1\b/i, /\b100\s?%/i, /resultado\s+garantido/i, /\bcura\b/i, /milagr/i,
    /link\s+(da\s+bio|abaixo|na\s+bio)/i, /carrinho/i
  ];

  // Palavras que só podem aparecer se estiverem sustentadas pelos dados do produto.
  var CLAIM_WORDS = [/artesanal|artesanais|artesanato/i, /feito\s+[àa]\s+m[ãa]o/i, /exclusiv/i, /conforto/i, /original/i, /importado/i, /premium/i];

  // Descrição técnica de catálogo (medidas/peso) não substitui argumento de venda.
  var TECH_RX = /\b\d+([.,]\d+)?\s?(g|kg|mg|ml|l|cm|mm|m|w|v|gb|tb)\b/i;

  // Vocabulário genérico de desejo/conexão (não é alegação de produto).
  var GENERIC = ["merece", "abrir", "mao", "pensado", "repara", "detalhes", "detalhe", "forma", "muda", "momento", "cada", "quem", "voce", "sente", "cuida", "apresenta", "sem", "para", "mais", "bem", "ainda", "todo", "todos", "vira", "ponto", "encontro", "estilo", "presenca", "sempre", "dia"];

  var SPELL = [/\bvoce\b/i, /\bsao\b/i, /\bnao\b/i, /\bja\b/i, /\bate\b(?!\s+(o|a)\b)/i, /\bcoleçao\b/i, /\bvc\b/i];

  function clean(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  function norm(s) { return clean(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function letters(s) { return norm(s).replace(/[^a-z]/g, ""); }

  function bannedHits(text) {
    var t = clean(text), out = [];
    BANNED.forEach(function (rx) { var m = t.match(rx); if (m) out.push(m[0]); });
    return out;
  }

  // Alegações que aparecem no texto mas não estão nos dados do produto.
  function unsupportedClaims(text, product) {
    var base = letters((product.productName || "") + " " + (product.benefits || []).join(" ") + " " + (product.niche || "") + " " + (product.audience || ""));
    var t = clean(text), out = [];
    CLAIM_WORDS.forEach(function (rx) {
      var m = t.match(rx);
      if (m) {
        var key = letters(m[0]);
        var supported = base.indexOf(key.slice(0, Math.max(5, key.length - 2))) >= 0;
        // sinônimos: "feito à mão" é sustentado por "artesanal/artesanais" nos dados
        if (key.indexOf("feitoamao") === 0 && base.indexOf("artesan") >= 0) supported = true;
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

  // ---------- Categorias de produto (detecção por dados informados; nada é fixo por produto) ----------
  var CATEGORIES = [
    { id: "moda", rx: /biqu|roupa|vestid|camis|moda|praia|lingerie|blusa|saia|bermuda|short|conjunto/ },
    { id: "perfume", rx: /perfum|fragranc|colonia|essenc/ },
    { id: "acessorio", rx: /relogi|joia|bolsa|oculos|pulseira|anel|colar|acessori|carteira|brinco/ },
    { id: "eletronico", rx: /fone|celular|smart|carregador|tablet|notebook|eletron|caixa de som|camera|teclado|mouse/ },
    { id: "ferramenta", rx: /ferrament|furadeir|parafusad|serra|alicate|martelo|chave de|lixadeir/ },
    { id: "beleza", rx: /maquia|batom|creme|skin|cabelo|shampoo|hidratant|cosmet|serum|esmalte|pele/ },
    { id: "decoracao", rx: /vaso|luminari|decor|almofada|quadro|tapete|cortina|sousplat|espelho/ },
    { id: "alimento", rx: /cafe|chocolate|tempero|suplement|bebida|snack|alimento|doce|cha\b|biscoit/ }
  ];

  function categoryOf(product) {
    var t = norm((product.productName || "") + " " + (product.niche || "") + " " + (product.benefits || []).join(" "));
    for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].rx.test(t)) return CATEGORIES[i].id;
    return "generico";
  }

  // ---------- Bancos de copy (referências de qualidade; não são frases fixas para todos os produtos) ----------
  // req = expressões normalizadas que PRECISAM existir nos dados do produto para a frase ser usada.
  var HEADLINES = {
    moda: [
      { id: "m1", t: "O DESTAQUE DA PRAIA É VOCÊ.", ap: "identificacao", st: "AIDA" },
      { id: "m2", t: "CONFORTO E ELEGÂNCIA NO SOL.", ap: "desejo", st: "FAB", req: ["conforto"] },
      { id: "m3", t: "PARA QUEM NÃO PASSA DESPERCEBIDA.", ap: "identificacao", st: "AIDA" },
      { id: "m4", t: "A PEÇA QUE FAZ OLHAREM DUAS VEZES.", ap: "curiosidade", st: "AIDA" },
      { id: "m5", t: "SEU ESTILO, SEM ESFORÇO.", ap: "transformacao", st: "PAS" }
    ],
    perfume: [
      { id: "p1", t: "TODO MUNDO VAI PERGUNTAR ONDE COMPROU.", ap: "curiosidade", st: "AIDA" },
      { id: "p2", t: "UM RASTRO QUE FICA NA MEMÓRIA.", ap: "desejo", st: "AIDA" },
      { id: "p3", t: "A ASSINATURA QUE CHEGA ANTES DE VOCÊ.", ap: "identificacao", st: "AIDA" },
      { id: "p4", t: "ELEGÂNCIA QUE SE SENTE A DISTÂNCIA.", ap: "transformacao", st: "FAB" }
    ],
    acessorio: [
      { id: "a1", t: "SOFISTICAÇÃO EM CADA PONTO.", ap: "desejo", st: "AIDA" },
      { id: "a2", t: "O DETALHE QUE DEFINE O SEU ESTILO.", ap: "identificacao", st: "PAS" },
      { id: "a3", t: "FEITO À MÃO PARA VOCÊ BRILHAR.", ap: "desejo", st: "AIDA", req: ["artesanal", "feito a mao"] },
      { id: "a4", t: "PRESENÇA QUE NÃO PRECISA DE PALAVRAS.", ap: "transformacao", st: "AIDA" }
    ],
    eletronico: [
      { id: "e1", t: "A TECNOLOGIA QUE CABE NO SEU DIA.", ap: "identificacao", st: "PAS" },
      { id: "e2", t: "MENOS COMPLICAÇÃO. MAIS CONTROLE.", ap: "transformacao", st: "PAS" },
      { id: "e3", t: "O SEU MUNDO, COM MAIS PRÁTICA.", ap: "desejo", st: "FAB" },
      { id: "e4", t: "FEITO PARA QUEM NÃO ABRE MÃO DO ESSENCIAL.", ap: "desejo", st: "AIDA" }
    ],
    ferramenta: [
      { id: "f1", t: "A FERRAMENTA CERTA DEIXA TUDO MAIS FÁCIL.", ap: "transformacao", st: "PAS" },
      { id: "f2", t: "TRABALHO BEM FEITO COMEÇA AQUI.", ap: "identificacao", st: "AIDA" },
      { id: "f3", t: "MENOS ESFORÇO. MAIS PRECISÃO.", ap: "desejo", st: "FAB" }
    ],
    beleza: [
      { id: "b1", t: "A PELE QUE TODO MUNDO NOTA.", ap: "curiosidade", st: "AIDA" },
      { id: "b2", t: "SEU MOMENTO DE BRILHAR COMEÇA AQUI.", ap: "identificacao", st: "AIDA" },
      { id: "b3", t: "CUIDADO QUE SE VÊ NO DIA A DIA.", ap: "transformacao", st: "PAS" }
    ],
    decoracao: [
      { id: "d1", t: "A CASA QUE CONTA A SUA HISTÓRIA.", ap: "identificacao", st: "AIDA" },
      { id: "d2", t: "UM CANTO QUE VIRA PONTO DE ENCONTRO.", ap: "desejo", st: "AIDA" },
      { id: "d3", t: "ACOLHIMENTO EM CADA DETALHE.", ap: "transformacao", st: "FAB" }
    ],
    alimento: [
      { id: "l1", t: "O SABOR QUE VOCÊ VAI LEMBRAR.", ap: "desejo", st: "AIDA" },
      { id: "l2", t: "AQUELE GOSTINHO QUE PEDE REPETIÇÃO.", ap: "curiosidade", st: "AIDA" }
    ],
    generico: [
      { id: "g1", t: "SUA ESCOLHA CERTA COMEÇA AQUI.", ap: "identificacao", st: "AIDA" },
      { id: "g2", t: "FEITO PARA QUEM ESCOLHE COM CRITÉRIO.", ap: "desejo", st: "AIDA" },
      { id: "g3", t: "O QUE VOCÊ PROCURAVA, ENFIM.", ap: "curiosidade", st: "PAS" }
    ]
  };

  // Complementos: usam os benefícios reais do produto como argumento (sem catálogo técnico).
  var COMPLEMENTS = [
    { id: "c1", t: "Você merece {b1}, sem abrir mão de {b2}.", n: 2, st: "FAB" },
    { id: "c2", t: "{b1}, pensado para quem repara nos detalhes.", n: 1, st: "AIDA" },
    { id: "c3", t: "Mais do que um produto: {b1}.", n: 1, st: "AIDA" },
    { id: "c4", t: "Um detalhe que muda a forma como você se apresenta.", n: 0, st: "AIDA" },
    { id: "c5", t: "Para quem quer se sentir bem em cada momento.", n: 0, st: "PAS" }
  ];

  // CTAs por destino comercial. Sacolinha só no modo TikTok Shop.
  var CTAS = {
    whatsapp: [{ id: "w1", t: "Chame no WhatsApp" }, { id: "w2", t: "Peça o seu agora pelo WhatsApp" }],
    loja: [{ id: "s1", t: "Garanta o seu agora" }, { id: "s2", t: "Quero o meu" }],
    link: [{ id: "k1", t: "Garanta o seu agora" }, { id: "k2", t: "Descubra agora" }],
    perfil: [{ id: "r1", t: "Saiba mais no perfil" }, { id: "r2", t: "Descubra no perfil" }],
    tiktok_shop: [{ id: "t1", t: "Clique na sacolinha aqui embaixo" }]
  };

  // Benefício no meio da frase começa em minúscula (ex.: "Mais do que um produto: aço inoxidável preto.").
  function lowerFirst(s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function fill(tpl, benefits) {
    var b1 = benefits[0] || "", b2 = benefits[1] || "";
    if (tpl.indexOf("{b1}") > 0) b1 = lowerFirst(b1);
    if (tpl.indexOf("{b2}") > 0) b2 = lowerFirst(b2);
    return clean(tpl.replace("{b1}", b1).replace("{b2}", b2));
  }

  function hasReq(req, base) {
    if (!req) return true;
    return req.some(function (r) { return base.indexOf(letters(r)) >= 0; });
  }

  // Escolhe o item menos usado no histórico (anti-repetição) e, em empate, o da posição `rot`.
  function pickLeastUsed(list, usage, rot) {
    var min = Infinity;
    list.forEach(function (it) { min = Math.min(min, usage[it.id] || 0); });
    var pool = list.filter(function (it) { return (usage[it.id] || 0) === min; });
    return pool[rot % pool.length];
  }

  // Gera 3 sugestões independentes (abordagens e estruturas diferentes entre si).
  // history = { usage: { id: n } } — atualizado a cada geração para alternar textos, estruturas e CTAs.
  function generateSets(product, opts) {
    opts = opts || {};
    var history = opts.history ? clone(opts.history) : { usage: {}, round: 0 };
    var base = letters((product.productName || "") + " " + (product.benefits || []).join(" ") + " " + (product.niche || ""));
    var benefits = (product.benefits || []).map(clean).filter(Boolean);
    var cat = categoryOf(product);
    var platform = PLATFORMS.indexOf(opts.platform) >= 0 ? opts.platform : "instagram";
    var dest = opts.destination && DESTINATIONS.indexOf(opts.destination) >= 0 ? opts.destination : defaultDestination(platform, opts.whatsapp);
    var sets = [];
    var structures = ["AIDA", "PAS", "FAB"];
    var approaches = ["desejo", "identificacao", "curiosidade"];
    var rot = history.round || 0;

    for (var i = 0; i < 3; i++) {
      var want = structures[(i + rot) % 3];
      var pool = (HEADLINES[cat] || HEADLINES.generico).filter(function (h) { return hasReq(h.req, base); });
      if (!pool.length) pool = HEADLINES.generico;
      var preferred = pool.filter(function (h) { return h.st === want; });
      var cand = preferred.length ? preferred : pool;
      var hd = pickLeastUsed(cand, history.usage, rot + i);
      history.usage[hd.id] = (history.usage[hd.id] || 0) + 1;

      var compPool = COMPLEMENTS.filter(function (c) { return c.n <= benefits.length; });
      var cp = pickLeastUsed(compPool.filter(function (c) { return c.st === hd.st; }).length ? compPool.filter(function (c) { return c.st === hd.st; }) : compPool, history.usage, rot + i);
      history.usage[cp.id] = (history.usage[cp.id] || 0) + 1;

      var ctaDest = dest;
      var ctaPool = CTAS[ctaDest] || CTAS.loja;
      var ck = pickLeastUsed(ctaPool, history.usage, rot + i);
      history.usage[ck.id] = (history.usage[ck.id] || 0) + 1;

      sets.push({
        id: "s" + (rot * 3 + i),
        approach: approaches[(i + rot) % 3],
        structure: hd.st,
        category: cat,
        headline: { id: hd.id, text: hd.t },
        complement: { id: cp.id, text: fill(cp.t, benefits) },
        cta: { id: ck.id, text: ck.t, dest: ctaDest },
        sugeridoPelaIA: true
      });
    }
    history.round = rot + 1;
    return { sets: sets, history: history, category: cat };
  }

  function defaultDestination(platform, whatsappNumber) {
    if (platform === "tiktok_shop" || platform === "tiktok") return platform === "tiktok_shop" ? "tiktok_shop" : "loja";
    if (platform === "whatsapp" && whatsappNumber) return "whatsapp";
    return "loja";
  }

  // Compatibilidade: sugestão única (primeiro conjunto).
  function suggest(product, opts) {
    var g = generateSets(product, opts);
    var s = g.sets[0];
    return { framework: s.structure, headlines: [s.headline.text], complement: s.complement.text, ctas: [s.cta.text], sugeridoPelaIA: true, category: g.category };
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
      var t = TECH_RX.exec(clean(txt));
      if (t && k !== "cta") issues.push({ layer: k, type: "descricao_tecnica", detail: t[0] });
    });
    if (L.headline && L.headline.enabled && clean(L.headline.text).split(" ").length > 8) {
      issues.push({ layer: "headline", type: "titulo_longo", detail: "mais de 8 palavras" });
    }
    // Complemento EDITADO à mão: palavras de conteúdo que não existem nos dados do produto são sinalizadas.
    // (Textos gerados pelo motor usam só benefícios reais e vocabulário de desejo genérico.)
    if (L.complement && L.complement.enabled && L.complement.edited && product.benefits && product.benefits.length) {
      var dataWords = letters(product.benefits.join(" ") + " " + (product.productName || "") + " " + (product.niche || ""));
      clean(L.complement.text).split(/\s*[·,.;]\s*/).forEach(function (part) {
        var unknown = norm(part).split(/[^a-z]+/).filter(function (w) {
          return w.length >= 4 && GENERIC.indexOf(w) < 0 && dataWords.indexOf(w) < 0;
        });
        if (unknown.length) issues.push({ layer: "complement", type: "beneficio_nao_informado", detail: unknown.join(", ") });
      });
    }
    if (L.whatsapp && L.whatsapp.enabled && !/\d{10,13}/.test(String(L.whatsapp.number || "").replace(/\D/g, ""))) {
      issues.push({ layer: "whatsapp", type: "cta_incompativel", detail: "WhatsApp sem número informado pelo cliente" });
    }
    if (L.cta && L.cta.enabled && L.cta.dest === "tiktok_shop" && state.platform !== "tiktok_shop" && state.platform !== "tiktok") {
      issues.push({ layer: "cta", type: "cta_incompativel", detail: "sacolinha só no modo TikTok Shop" });
    }
    if (L.cta && L.cta.enabled && L.cta.dest === "whatsapp" && !(L.whatsapp && L.whatsapp.number)) {
      issues.push({ layer: "cta", type: "cta_incompativel", detail: "destino WhatsApp sem número informado" });
    }
    return issues;
  }

  // Estado inicial: primeiro conjunto de sugestões. Camadas são independentes e editáveis.
  function defaultLayers(s, style, platform) {
    var st = STYLES[style] || STYLES.editorial;
    return {
      headline: { enabled: true, text: s.headline.text, highlights: [], font: st.font, weight: st.weight, italic: st.italic, upper: st.upper, color: st.color, hl: st.hl, size: 0.085, align: "left", effect: "solid", x: 0.07, y: 0.17, maxWidth: 0.82, edited: false },
      complement: { enabled: true, text: s.complement.text, font: st.font, color: st.color, size: 0.034, align: "left", x: 0.07, y: 0.37, maxWidth: 0.7, edited: false },
      cta: { enabled: true, text: s.cta.text, dest: s.cta.dest, kind: platform, font: "Arial", weight: "bold", size: 0.036, align: "left", x: 0.07, y: 0.6, bg: st.cta.bg, fg: st.cta.fg, style: "pill", icon: "arrow", edited: false },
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
    var g = generateSets(product, { platform: platform, whatsapp: opts.whatsapp, destination: opts.destination, history: opts.history });
    var idx = Math.max(0, Math.min(2, opts.setIndex || 0));
    var chosen = g.sets[idx];
    var layers = defaultLayers(chosen, style, platform);
    layers.cta.dest = chosen.cta.dest;
    layers.cta.text = chosen.cta.text;
    layers.whatsapp.number = opts.whatsapp ? String(opts.whatsapp).replace(/\D/g, "") : "";
    return {
      format: fmt, style: style, platform: platform,
      product: { productName: clean(product.productName), benefits: (product.benefits || []).map(clean), niche: clean(product.niche), audience: clean(product.audience) },
      category: g.category,
      sets: g.sets, setIndex: idx, history: g.history,
      suggestions: { sugeridoPelaIA: true, sets: g.sets },
      design: null,
      layers: layers
    };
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

  // Nova rodada de sugestões (anti-repetição pelo histórico). Textos editados são preservados.
  function regenerateSuggestions(state, _seedIgnored) {
    var next = clone(state);
    var g = generateSets(next.product, { platform: next.platform, whatsapp: next.layers.whatsapp.number, destination: next.layers.cta.dest, history: next.history });
    next.history = g.history;
    next.sets = g.sets;
    next.suggestions = { sugeridoPelaIA: true, sets: g.sets };
    applySet(next, next.setIndex || 0);
    return next;
  }

  // Aplica um dos três conjuntos (textos não editados manualmente).
  function applySet(state, idx) {
    var s = state.sets[idx];
    if (!s) return state;
    state.setIndex = idx;
    var L = state.layers;
    if (!L.headline.edited) { L.headline.text = s.headline.text; }
    if (!L.complement.edited) { L.complement.text = s.complement.text; }
    if (!L.cta.edited) { L.cta.text = s.cta.text; L.cta.dest = s.cta.dest; }
    return state;
  }

  function chooseSet(state, idx) { return applySet(clone(state), idx); }

  function restoreSuggestions(state) {
    var base = createState(state.product, { format: state.format, style: state.style, platform: state.platform, setIndex: 0, whatsapp: state.layers.whatsapp.number, destination: state.layers.cta.dest });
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
    FORMATS: FORMATS, STYLES: STYLES, PLATFORMS: PLATFORMS, DESTINATIONS: DESTINATIONS, BANNED: BANNED,
    CATEGORIES: CATEGORIES.map(function (c) { return c.id; }).concat(["generico"]),
    bannedHits: bannedHits, unsupportedClaims: unsupportedClaims, spellIssues: spellIssues,
    categoryOf: categoryOf, generateSets: generateSets, suggest: suggest,
    qualityIssues: qualityIssues, createState: createState,
    editLayer: editLayer, regenerateSuggestions: regenerateSuggestions, restoreSuggestions: restoreSuggestions,
    chooseSet: chooseSet, applySet: applySet,
    History: History, sizeFor: sizeFor, clone: clone
  };
});
