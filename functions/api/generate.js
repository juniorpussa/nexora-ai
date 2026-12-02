import {
  selecionarMelhorPrompt,
  selecionarMelhorTrilha,
  gerarPacoteMultiContas,
  listarOpcoesInterface,
  NEGATIVE_PROMPT_PADRAO,
} from "./prompts-database.js";

// ============================================================================
// ███ ESCADA DE CUSTO DE VÍDEO — MUDE APENAS ESTE NÚMERO ███
// 1 = Ultra Econômico   → LTX 2.5   (fallback: Wan 3.0 → Wan 2.2 A14B)
// 2 = Custo-Benefício   → Wan 3.0   (fallback: Wan 2.2 A14B)
// 3 = Alta Fidelidade   → MiniMax H3 (fallback: Wan 2.2 A14B)
// (Opcional, sem redeploy: env VIDEO_TIER_OVERRIDE=1|2|3. Teste pelo front: env ALLOW_CLIENT_VIDEO_TIER=true + body.videoTier)
// ============================================================================
const VIDEO_TIER = 1;

const FAL_QUEUE_BASE = "https://queue.fal.run";
const FAL_SYNC_BASE = "https://fal.run";

const ALLOWED_SCENE_MODELS = new Set([
  "fal-ai/nano-banana/edit",
  "fal-ai/nano-banana",
  "fal-ai/flux-pro/v1.1",
  "fal-ai/flux-pro/kontext",
  "fal-ai/flux/dev",
  "fal-ai/flux/schnell",
]);

// ============================================================================
// CATÁLOGO DE MODELOS DE CLIPE (endpoints sobrescrevíveis por env, sem mexer no código)
// durations = durações MAIS CURTAS aceitas, em ordem de tentativa (o index.html corta 1.2s–1.5s)
// estCostUsd = ESTIMATIVA por clipe — confira no painel fal.ai e ajuste via env FAL_CLIP_COSTS_JSON
//   ex: {"ltx25":0.10,"wan30":0.20,"minimaxH3":0.28,"wan22":0.09}
// ============================================================================
const CLIP_MODEL_LTX25 = "fal-ai/ltx-2.5/image-to-video";
const CLIP_MODEL_WAN30 = "fal-ai/wan/v3.0/image-to-video";
const CLIP_MODEL_MINIMAX_H3 = "fal-ai/minimax/h3/image-to-video";
const CLIP_MODEL_WAN22_A14B = "fal-ai/wan/v2.2-a14b/image-to-video";

const VIDEO_MODELS = {
  ltx25: {
    label: "LTX 2.5",
    family: "ltx",
    tier: 1,
    defaultEndpoint: CLIP_MODEL_LTX25,
    envEndpoint: "VIDEO_ENDPOINT_TIER1",
    durations: [5, 6],
    estCostUsd: 0.1,
  },
  wan30: {
    label: "Wan 3.0",
    family: "wan_modern",
    tier: 2,
    defaultEndpoint: CLIP_MODEL_WAN30,
    envEndpoint: "VIDEO_ENDPOINT_TIER2",
    durations: ["3", "5"],
    estCostUsd: 0.2,
  },
  minimaxH3: {
    label: "MiniMax H3",
    family: "minimax",
    tier: 3,
    defaultEndpoint: CLIP_MODEL_MINIMAX_H3,
    envEndpoint: "VIDEO_ENDPOINT_TIER3",
    durations: ["6"],
    estCostUsd: 0.28,
  },
  wan22: {
    label: "Wan 2.2 A14B",
    family: "wan22",
    tier: 0, // rede de segurança final (endpoint comprovado)
    defaultEndpoint: CLIP_MODEL_WAN22_A14B,
    envEndpoint: "VIDEO_ENDPOINT_SAFETY",
    durations: [],
    estCostUsd: 0.09,
  },
};

const VIDEO_TIER_LADDER = {
  1: ["ltx25", "wan30", "wan22"],
  2: ["wan30", "wan22"],
  3: ["minimaxH3", "wan22"],
};

// Créditos cobrados do usuário por clipe (mantido 3 para não alterar o modelo de negócio)
const VIDEO_CLIP_CREDITS = 3;

// TETOS POR VÍDEO COMPLETO (informativos; só bloqueiam se CLIP_ENFORCE_BUDGET=true)
const BUDGET_BRL_10S = 2.77;
const BUDGET_BRL_30S = 5.5;
const CLIP_ENFORCE_BUDGET = false;
const NON_CLIP_RESERVE_USD = 0.05; // cena-base (Nano Banana ~US$ 0,04) + margem de narração
const USD_TO_BRL_DEFAULT = 5.47;

const DEFAULT_SCENE_MODEL_EDIT = "fal-ai/nano-banana/edit";
const DEFAULT_SCENE_MODEL_T2I = "fal-ai/flux-pro/v1.1";

// Wan 2.2 A14B (rede de segurança): 49 frames @ 16 fps ≈ 3,06s (mínimo útil p/ cortes de 1.2–1.5s)
// override: env WAN22_FRAMES (17–161, ajustado para 4k+1)
const WAN22_FPS = 16;
const WAN22_FRAMES_DEFAULT = 49;
const VIDEO_RESOLUTION_DEFAULT = "480p"; // env VIDEO_RESOLUTION ou WAN22_RESOLUTION (480p | 580p | 720p)
const MINIMAX_RESOLUTION_DEFAULT = "512P"; // env MINIMAX_RESOLUTION

// ============================================================================
// BLINDAGEM ANTI-TEXTO DISTORCIDO / ANTI-MARCA (imagem e vídeo)
// ============================================================================
const ANTI_TEXT_WATCH =
  "clean unmarked surfaces, minimalist blank watch dial without gibberish text, no distorted letters, no brand logos";
const ANTI_TEXT_PRODUCT =
  "clean unmarked surfaces, no gibberish text, no distorted letters, no invented lettering, no brand logos";
// Usado apenas se o front enviar keepBrandOnProduct: true (marca própria do lojista)
const ANTI_TEXT_SOFT =
  "no gibberish text, no distorted letters, no extra invented logos, existing label kept crisp and unchanged";

function antiTextClause(isWatch, debrand) {
  if (!debrand) return ANTI_TEXT_SOFT;
  return isWatch ? ANTI_TEXT_WATCH : ANTI_TEXT_PRODUCT;
}

// Regra de roteiro PT-BR (enviada ao LLM e devolvida ao front para geração de roteiro)
const ROTEIRO_REGRAS_PT =
  "REGRA ANTI-MARCA OBRIGATÓRIA: nunca escreva marcas registradas nem nomes de modelos (ex.: Invicta, Rolex, Casio, G-Shock, Nike, Adidas, Apple, iPhone, AirPods, Samsung, JBL, Xiaomi, Dior, Chanel). " +
  "Sempre substitua pelo nome genérico da categoria, por exemplo: 'este relógio cronógrafo', 'este fone Bluetooth', 'este tênis', 'este perfume', 'este suplemento'. " +
  "Não invente siglas, códigos ou textos que imitem logotipos.";

// ============================================================================
// TRAVAS DE FIDELIDADE (geometria do produto idêntica em TODOS os cortes)
// ============================================================================
const PRODUCT_GEOMETRY_LOCK =
  "Exact same product geometry, case shape, bezel, dial layout and strap as the reference image — zero redesign, zero model substitution.";

const WATCH_GEOMETRY_DETAIL_LOCK =
  "The watch keeps its exact case outline (an octagonal case stays octagonal, a round case stays round), the same bezel and bezel screws, the same number and position of chronograph subdials, the same hands, indices, crown, pushers and bracelet links as the reference.";

const WATCH_DEBRAND_CLAUSE =
  "Dial, bezel, case and strap surfaces are clean and unbranded: no brand names, no logos, no wordmarks or lettering anywhere on the watch — keep only indices, hands and subdial markings.";

const PRODUCT_DEBRAND_CLAUSE =
  "All brand names, logos, wordmarks and printed lettering are removed from the product surface; keep the exact same shape, colors, materials and label layout as clean blank areas.";

// Enquadramento seguro (sem zoom, sem corte de bordas — o index.html monta em escala 1.0)
const FRAMING_SAFE_CLAUSE =
  "Fixed framing at a constant scale: the entire product stays fully inside the frame with a generous safe margin on all sides, no zoom-in, no push-in, no cropping of its edges. Visible motion starts immediately in the first second.";

// ============================================================================
// CENÁRIO ÉPICO POR NICHO
// ============================================================================
const EPIC_NICHE_SETS = {
  watch: {
    dry: "standing on a dark volcanic rock pedestal topped with a brushed carbon-fiber plate, tiny golden sparks drifting subtly in the air around it, dramatic volumetric studio light beams cutting through thin haze from above, deep charcoal background with warm amber bokeh, low-key cinematic lighting with a crisp rim light tracing the case edges",
    wet: "fine water droplets beaded on the dark rock surface",
  },
  supplement: {
    dry: "standing on a dark basalt rock pedestal, a subtle cloud of fine powder particles suspended in the air behind the product, hard volumetric light beams through thin haze, deep black background with cool teal rim light and warm amber accents",
    wet: "cold water droplets and a light condensation sheen on the rock",
  },
  beauty: {
    dry: "standing on a polished black marble pedestal, soft volumetric light beams through light mist, delicate floating micro-sparkles, warm champagne bokeh background, elegant soft rim light",
    wet: "a shallow still water surface around the pedestal with fine droplets and gentle ripples",
  },
  tech: {
    dry: "standing on a matte carbon-fiber pedestal with a thin glowing edge light, subtle drifting haze, sharp cyan and warm amber light beams, tiny floating dust sparkles, dark gradient tech background with soft bokeh",
    wet: "",
  },
  default: {
    dry: "standing on a dark rock pedestal, subtle golden sparks drifting in the air, dramatic volumetric studio light beams through thin haze, deep dark background with warm bokeh, crisp rim light",
    wet: "fine water droplets on the pedestal surface",
  },
};

const EPIC_SET_SAFETY =
  "all effects stay behind and around the product, never covering it; the product is the sharpest and best-lit element in frame";

function buildEpicNicheSet(nicheKey, dryOnly) {
  const s = EPIC_NICHE_SETS[nicheKey] || EPIC_NICHE_SETS.default;
  return [s.dry, !dryOnly && s.wet ? s.wet : "", EPIC_SET_SAFETY].filter(Boolean).join(", ");
}

function nicheKeyFromCtx(ctx) {
  if (ctx.isWatch) return "watch";
  if (ctx.isSupplement) return "supplement";
  if (ctx.isBeauty) return "beauty";
  if (ctx.isTech) return "tech";
  return "default";
}

function neutralizePlainBackground(text) {
  return String(text || "")
    .replace(
      /\b(?:on\s+an?\s+|against\s+an?\s+|with\s+an?\s+)?(?:plain|clean|seamless|solid|pure|simple|blank|empty)\s+(?:white\s+|grey\s+|gray\s+|neutral\s+|light\s+|beige\s+)?(?:studio\s+)?(?:background|backdrop|sweep)\b/gi,
      "within a cinematic environment"
    )
    .replace(/\s{2,}/g, " ")
    .trim();
}

// ============================================================================
// SANITIZADOR DE MARCAS REGISTRADAS (anti-punição TikTok Shop)
// marca(+modelo) → nome genérico da categoria ("este relógio cronógrafo", "este fone Bluetooth")
// Extras via env BRAND_BLOCKLIST_EXTRA="Marca1,Marca2"
// ============================================================================
const TRADEMARK_RULES_BASE = [
  // ---- Relógios ----
  { brand: "invicta", models: "zeus|bolt|pro\\s*diver|reserve|subaqua|venom|speedway|russian\\s+diver|excursion|aviator|specialty|lupah|coalition\\s+forces|s1\\s+rally|magnum|grand\\s+diver|marvel|dc\\s+comics", pt: "relógio", en: "watch", bare: true },
  { brand: "rolex", models: "submariner|daytona|datejust|gmt[\\s-]?master(?:\\s*ii)?|yacht[\\s-]?master|day[\\s-]?date|oyster(?:\\s+perpetual)?|explorer|sea[\\s-]?dweller|milgauss|sky[\\s-]?dweller|cosmograph", pt: "relógio", en: "watch", bare: true },
  { brand: "omega(?!\\s*-?\\s*\\d)", models: "speedmaster|seamaster|constellation|de\\s+ville|aqua\\s+terra|moonwatch|planet\\s+ocean", pt: "relógio", en: "watch", bare: true },
  { brand: "tag[\\s-]?heuer", models: "carrera|monaco|aquaracer|formula\\s*1|autavia", pt: "relógio", en: "watch", bare: true },
  { brand: "audemars(?:\\s+piguet)?", models: "royal\\s+oak|offshore", pt: "relógio", en: "watch", bare: true },
  { brand: "patek(?:\\s+philippe)?", models: "nautilus|aquanaut|calatrava", pt: "relógio", en: "watch", bare: true },
  { brand: "hublot", models: "big\\s+bang|classic\\s+fusion", pt: "relógio", en: "watch", bare: true },
  { brand: "cartier", models: "santos|tank|ballon\\s+bleu|panth[eè]re|pasha", pt: "relógio", en: "watch", bare: true },
  { brand: "breitling", models: "navitimer|superocean|chronomat|avenger|premier", pt: "relógio", en: "watch", bare: true },
  { brand: "richard\\s+mille", models: "rm\\s*\\d+", pt: "relógio", en: "watch", bare: true },
  { brand: "casio", models: "g[\\s-]?shock|edifice|vintage|pro\\s*trek|baby[\\s-]?g", pt: "relógio", en: "watch", bare: true },
  { brand: "g[\\s-]?shock", models: "", pt: "relógio", en: "watch", bare: true },
  { brand: "seiko|citizen|tissot|technos|bulova|fossil|swatch|longines|iwc|panerai|tudor|mondaine", models: "", pt: "relógio", en: "watch", bare: true },
  // ---- Apple / Samsung / áudio ----
  { brand: "apple\\s+watch", models: "series\\s*\\d+|ultra(?:\\s*\\d)?|se", pt: "smartwatch", en: "smartwatch", bare: true },
  { brand: "(?:apple\\s+)?airpods", models: "pro(?:\\s*\\d)?|max|\\d", pt: "fone Bluetooth", en: "wireless earbuds", bare: true },
  { brand: "(?:apple\\s+)?iphone(?:\\s*\\d+)?", models: "pro|max|plus|mini|se", pt: "celular", en: "smartphone", bare: true },
  { brand: "(?:apple\\s+)?ipad", models: "pro|air|mini", pt: "tablet", en: "tablet", bare: true },
  { brand: "(?:apple\\s+)?macbook", models: "pro|air", pt: "notebook", en: "laptop", bare: true },
  { brand: "apple", models: "", pt: "", en: "", bare: false },
  { brand: "(?:samsung\\s+)?galaxy\\s+watch(?:\\s*\\d+)?", models: "classic|ultra|active|pro", pt: "smartwatch", en: "smartwatch", bare: true },
  { brand: "(?:samsung\\s+)?galaxy\\s+buds(?:\\s*\\d+)?", models: "pro|live|fe|plus", pt: "fone Bluetooth", en: "wireless earbuds", bare: true },
  { brand: "samsung(?:\\s+galaxy)?", models: "", pt: "", en: "", bare: false },
  { brand: "jbl|bose|beats\\s+by\\s+dre|beats\\s+(?:studio|solo|fit|flex)|sony|xiaomi|redmi|huawei|garmin|amazfit|lenovo|qcy|haylou|edifier|baseus", models: "", pt: "", en: "", bare: false },
  // ---- Tênis ----
  { brand: "(?:nike\\s+)?air\\s+(?:max|force(?:\\s*1)?|jordan|zoom)(?:\\s*\\d+)?", models: "", pt: "tênis", en: "sneakers", bare: true },
  { brand: "nike\\s+dunk", models: "low|high", pt: "tênis", en: "sneakers", bare: true },
  { brand: "(?:adidas\\s+)?yeezy", models: "boost(?:\\s*\\d+)?", pt: "tênis", en: "sneakers", bare: true },
  { brand: "adidas", models: "superstar|samba|ultraboost|forum|campus|gazelle|stan\\s+smith", pt: "tênis", en: "sneakers", bare: false },
  { brand: "nike|puma|new\\s+balance|asics|mizuno|reebok|under\\s+armour|vans|converse|olympikus|fila", models: "", pt: "", en: "", bare: false },
  // ---- Perfumes ----
  { brand: "dior", models: "sauvage|j[’']?adore|homme|fahrenheit|miss\\s+dior|poison|hypnotic\\s+poison", pt: "perfume", en: "perfume", bare: false },
  { brand: "chanel", models: "n[º°o.]?\\s*5|bleu(?:\\s+de\\s+chanel)?|coco(?:\\s+mademoiselle)?|chance|allure", pt: "perfume", en: "perfume", bare: false },
  { brand: "paco\\s+rabanne|rabanne", models: "1\\s*million|one\\s+million|invictus|phantom|lady\\s+million|olymp[eé]a|fame", pt: "perfume", en: "perfume", bare: false },
  { brand: "carolina\\s+herrera", models: "good\\s+girl|212(?:\\s+vip)?(?:\\s+men)?|bad\\s+boy", pt: "perfume", en: "perfume", bare: false },
  { brand: "yves\\s+saint\\s+laurent|saint\\s+laurent|ysl", models: "y|libre|black\\s+opium|l[’']homme|myslf", pt: "perfume", en: "perfume", bare: false },
  { brand: "lanc[oô]me", models: "la\\s+vie\\s+est\\s+belle|id[oô]le|tr[eé]sor", pt: "perfume", en: "perfume", bare: false },
  { brand: "jean\\s+paul\\s+gaultier", models: "le\\s+male|le\\s+beau|scandal|la\\s+belle", pt: "perfume", en: "perfume", bare: false },
  { brand: "azzaro", models: "wanted|chrome|the\\s+most\\s+wanted", pt: "perfume", en: "perfume", bare: false },
  { brand: "giorgio\\s+armani", models: "acqua\\s+di\\s+gi[oò]|my\\s+way|code", pt: "perfume", en: "perfume", bare: false },
  { brand: "dolce\\s*(?:&|e|and)\\s*gabbana", models: "light\\s+blue|the\\s+one", pt: "perfume", en: "perfume", bare: false },
  // ---- Moda / luxo (remove ou troca pelo genérico da categoria) ----
  { brand: "gucci|louis\\s+vuitton|prada|versace|herm[eè]s|balenciaga|fendi|burberry|givenchy|michael\\s+kors|calvin\\s+klein|tommy\\s+hilfiger|polo\\s+ralph\\s+lauren|ralph\\s+lauren|hugo\\s+boss|emporio\\s+armani|armani\\s+exchange|armani|ray[\\s-]?ban|oakley|victoria[’']?s\\s+secret|lacoste|bvlgari|bulgari|tiffany\\s*&\\s*co\\.?|pandora|swarovski|montblanc|mont\\s+blanc", models: "", pt: "", en: "", bare: false },
];

// Palavras genéricas que, se vierem logo antes da marca, fazem a marca ser apenas removida
const GENERIC_CATEGORY_NOUNS = [
  "relógio", "relogio", "relógio cronógrafo", "cronógrafo", "cronografo", "smartwatch",
  "fone", "fones", "fone bluetooth", "fone de ouvido", "fones de ouvido", "headset", "caixa de som",
  "tênis", "tenis", "perfume", "celular", "tablet", "notebook", "produto", "suplemento",
  "óculos", "oculos", "bolsa", "mochila", "carteira",
  "watch", "chronograph watch", "earbuds", "wireless earbuds", "sneakers", "smartphone", "laptop", "product", "headphones",
];

const DETERMINERS_PT_EN = new Set([
  "o", "a", "os", "as", "um", "uma", "este", "esta", "esse", "essa", "aquele", "aquela",
  "seu", "sua", "meu", "minha", "teu", "tua", "nosso", "nossa",
  "do", "da", "dos", "das", "no", "na", "nos", "nas", "pelo", "pela", "ao", "à", "dum", "num",
  "deste", "desta", "desse", "dessa", "neste", "nesta", "nesse", "nessa",
  "the", "an", "this", "that", "my", "your", "its", "our", "their",
]);

const MARCA_PREP_RE = /^(?:da\s+marca|do\s+modelo|by|from)\s+$/i;

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compileTrademarkRule(rule) {
  const modelsPart = rule.models ? `((?:[\\s-]+(?:${rule.models}))*)` : "()";
  const src = `(?<![\\p{L}\\p{N}])((?:da\\s+marca|do\\s+modelo|d[aoe]s?|by|from|of)\\s+)?(?:${rule.brand})${modelsPart}(?![\\p{L}\\p{N}])`;
  return { ...rule, src };
}

const TRADEMARK_RULES_COMPILED = TRADEMARK_RULES_BASE.map(compileTrademarkRule);
let TRADEMARK_EXTRA_KEY = "";
let TRADEMARK_EXTRA_RULES = [];

function configureTrademarkExtras(env) {
  const raw = String(env?.BRAND_BLOCKLIST_EXTRA || "").trim();
  if (raw === TRADEMARK_EXTRA_KEY) return;
  TRADEMARK_EXTRA_KEY = raw;
  TRADEMARK_EXTRA_RULES = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .map((name) =>
      compileTrademarkRule({
        brand: escapeRegex(name).replace(/\s+/g, "[\\s-]?"),
        models: "",
        pt: "",
        en: "",
        bare: false,
      })
    );
}

function getTrademarkRules() {
  return TRADEMARK_EXTRA_RULES.length ? [...TRADEMARK_RULES_COMPILED, ...TRADEMARK_EXTRA_RULES] : TRADEMARK_RULES_COMPILED;
}

function hasTrademark(text) {
  const s = String(text || "");
  if (!s.trim()) return false;
  return getTrademarkRules().some((r) => new RegExp(r.src, "iu").test(s));
}

function endsWithGenericNoun(beforeLower, extraNouns) {
  const all = [...GENERIC_CATEGORY_NOUNS, ...extraNouns.filter(Boolean).map((n) => n.toLowerCase())];
  return all.some((n) => {
    if (!beforeLower.endsWith(n)) return false;
    const prev = beforeLower.slice(0, beforeLower.length - n.length);
    return !/\p{L}$/u.test(prev);
  });
}

/**
 * Remove/substitui marcas registradas.
 * opts.fallbackNoun → nome genérico da categoria (ex.: "relógio cronógrafo", "fone Bluetooth")
 * opts.determiner   → prefixa "este"/"this" quando a marca aparece sem artigo (padrão: true em PT, false em EN)
 */
function sanitizeTrademarks(input, lang = "pt", opts = {}) {
  let text = String(input ?? "");
  if (!text.trim()) return { text: "", removed: [] };
  const removed = [];
  const isEn = lang === "en";
  const useDet = typeof opts.determiner === "boolean" ? opts.determiner : !isEn;
  const fallbackNoun = String(opts.fallbackNoun || "").trim();
  text = text.replace(/[®™©]/g, "");

  for (const rule of getTrademarkRules()) {
    const re = new RegExp(rule.src, "giu");
    text = text.replace(re, (match, prep, models, offset, whole) => {
      removed.push(match.trim());
      const p = prep || "";
      if (MARCA_PREP_RE.test(p)) return " ";

      const hasModel = Boolean(models && models.trim());
      const ruleNoun = hasModel || rule.bare ? (isEn ? rule.en : rule.pt) || "" : "";
      let noun = ruleNoun;
      if (fallbackNoun) {
        if (!noun) noun = fallbackNoun;
        else if (fallbackNoun.toLowerCase().startsWith(noun.toLowerCase())) noun = fallbackNoun;
      }
      if (!noun) return " ";

      const before = String(whole).slice(Math.max(0, offset - 40), offset).toLowerCase().replace(/\s+$/u, "");
      if (endsWithGenericNoun(before, [rule.pt, rule.en, fallbackNoun])) return " ";

      if (p) {
        if (useDet && /^de\s+$/i.test(p)) return `deste ${noun}`;
        if (useDet && /^of\s+$/i.test(p)) return `of this ${noun}`;
        return `${p}${noun}`;
      }
      if (useDet) {
        const lastWord = (before.match(/(\p{L}+)$/u) || [])[1] || "";
        if (!DETERMINERS_PT_EN.has(lastWord)) return `${isEn ? "this" : "este"} ${noun}`;
      }
      return noun;
    });
  }

  if (removed.length === 0) return { text: String(input ?? "").replace(/[®™©]/g, ""), removed };

  text = text
    .replace(/\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    .replace(/([,;:])\s*(?=[,;:.!?])/g, "")
    .replace(/(?<!\p{L})(\p{L}+)(?:\s+\1)+(?!\p{L})/giu, "$1")
    .replace(/^[\s,;:.-]+/, "")
    .replace(/(^|[.!?]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase())
    .trim();

  return { text, removed: [...new Set(removed)] };
}

// Nome genérico da categoria a partir do contexto do produto (usado na troca de marcas)
function deriveGenericNoun(body, lang = "pt", extraText = "") {
  const isEn = lang === "en";
  const explicit = String(body?.genericName || body?.nomeGenerico || "").trim();
  if (explicit) {
    const clean = sanitizeTrademarks(explicit, lang, { determiner: false }).text;
    if (clean) return clean.slice(0, 40);
  }
  const cat = String(body?.productCategory || body?.categoriaForcada || body?.categoria || "").toLowerCase();
  const txt = `${body?.nomeProduto || ""} ${body?.productName || ""} ${body?.detalhesProduto || ""} ${body?.productDetails || ""} ${extraText}`.toLowerCase();

  if (/\bsmartwatch\b|apple\s+watch|galaxy\s+watch/.test(txt)) return "smartwatch";
  if (cat === "watch" || /\b(rel[oó]gio|watch|cron[oó]grafo|chronograph)\b/.test(txt)) {
    const chrono = /cron[oó]grafo|chronograph|subdial|subdiais/.test(txt);
    if (isEn) return chrono ? "chronograph watch" : "watch";
    return chrono ? "relógio cronógrafo" : "relógio";
  }
  if (cat === "audio" || /\b(fone|fones|earbuds?|earphones?|airpods?|headphones?|tws|buds)\b/.test(txt)) {
    return isEn ? "wireless earbuds" : "fone Bluetooth";
  }
  if (cat === "footwear" || /\b(t[eê]nis|sneakers?)\b/.test(txt)) return isEn ? "sneakers" : "tênis";
  if (cat === "perfume" || /\b(perfume|parfum|fragr[aâ]ncia|fragrance|col[oô]nia)\b/.test(txt)) return "perfume";
  if (cat === "supplement" || /\b(whey|creatina|suplemento|supplement)\b/.test(txt)) return isEn ? "supplement" : "suplemento";
  if (/\b(celular|smartphone|iphone)\b/.test(txt)) return isEn ? "smartphone" : "celular";
  if (cat === "sunglasses" || /\b([oó]culos|sunglasses)\b/.test(txt)) return isEn ? "sunglasses" : "óculos";
  return "";
}

// Limpa campos de roteiro/prompt vindos do banco de prompts (select_prompt)
const SCRIPT_KEY_RE = /(roteiro|script|narra|legenda|caption|hook|cta|fala|copy|titulo|title|nomeProduto|productName)/i;
const PROMPT_KEY_RE = /prompt/i;
const SKIP_KEY_RE = /(url|arquivo|mp3|mp4|preview|assinatura|negative|^id$|Id$)/i;

function sanitizeScriptFieldsDeep(value, key = "", depth = 0, fallbackNoun = "") {
  if (depth > 6 || value == null) return value;
  if (typeof value === "string") {
    if (!key || SKIP_KEY_RE.test(key)) return value;
    if (PROMPT_KEY_RE.test(key)) return sanitizeTrademarks(value, "en").text;
    if (SCRIPT_KEY_RE.test(key)) return sanitizeTrademarks(value, "pt", { fallbackNoun }).text;
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => sanitizeScriptFieldsDeep(v, key, depth + 1, fallbackNoun));
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = sanitizeScriptFieldsDeep(v, k, depth + 1, fallbackNoun);
    return out;
  }
  return value;
}

// Legendas palavra-a-palavra (Whisper): bloqueia marcas mesmo se o modelo "alucinar" uma
function sanitizeWordChunks(chunks, fallbackNoun = "") {
  if (!Array.isArray(chunks)) return chunks;
  return chunks
    .map((c) => {
      if (!c || typeof c.text !== "string" || !hasTrademark(c.text)) return c;
      const t = sanitizeTrademarks(c.text, "pt", { fallbackNoun, determiner: false }).text;
      return { ...c, text: t ? ` ${t}` : "" };
    })
    .filter((c) => !c || typeof c.text !== "string" || c.text.trim());
}

function sanitizeResultTexts(resJson, fallbackNoun = "") {
  if (!resJson || typeof resJson !== "object") return resJson;
  const out = { ...resJson };
  for (const k of ["output", "text", "results"]) {
    if (typeof out[k] === "string" && hasTrademark(out[k])) {
      out[k] = sanitizeTrademarks(out[k], "pt", { fallbackNoun }).text;
    }
  }
  if (Array.isArray(out.chunks)) out.chunks = sanitizeWordChunks(out.chunks, fallbackNoun);
  return out;
}

// ============================================================================
// PROMPTS DE VÍDEO (curtos, afirmativos, 1 ação + 1 movimento SEM ZOOM por clipe)
// ============================================================================
const CAMERA_MOVES_PRODUCT = [
  "The camera makes a short, slow arc from left to right around the product at a constant distance, creating natural background parallax.",
  "The camera stays locked off at a fixed distance while bright light glints sweep across the product.",
  "The camera slides slowly sideways (truck right) at a constant distance, keeping the whole product centered.",
  "The camera makes a short, slow arc from right to left around the product at a constant distance with gentle parallax.",
  "The camera rises slightly in a smooth pedestal move at a constant distance, keeping the whole product centered.",
  "The camera tilts gently upward at a fixed distance, ending on the front of the product with the full product in frame.",
];

const CAMERA_MOVES_HUMAN = [
  "The camera tracks smoothly in front of the person at chest height at a constant distance.",
  "The camera glides slowly sideways alongside the person at a constant distance, keeping them centered in frame.",
  "The camera holds a steady medium shot at a fixed distance with a subtle sideways drift.",
];

const CLIP_NEG_BASE =
  "static image, still frame, frozen, no motion, slideshow, stutter, jitter, flicker, blurry, low quality, worst quality, jpeg artifacts, overexposed, oversaturated, color shift, subtitles, captions, text overlay, watermark, morphing, warping, melting, deformed, distorted, changing shape, duplicate product, extra objects, cropped product, scene cut, transition";
const CLIP_NEG_FRAMING = "zoom in, push in, crash zoom, extreme close-up, product cut off by frame edge, cropped edges";
const CLIP_NEG_TEXT =
  "gibberish text, distorted letters, misspelled text, random characters, warped typography, fake logo, brand logo, brand name, wordmark";
const CLIP_NEG_PRODUCT =
  "warped label, garbled text, changing logo, extra lid, stacked lids, bent container, stretched product, fast spinning product, floating extra parts, different product model, redesigned product";
const CLIP_NEG_WATCH =
  "different watch model, round case replacing angular case, octagonal case turning round, redesigned bezel, missing subdials, extra subdials, changed dial layout, changed strap, model substitution, melting bracelet, fast spinning watch, text on dial";
const CLIP_NEG_HUMAN =
  "deformed hands, extra fingers, fused fingers, missing fingers, extra limbs, distorted face, face morphing, identity change, walking backwards, crowd in background, dropping the product";

const OPEN_LENS_TRACKING_CLAUSE =
  "completely open unobstructed full-bleed camera lens view edge to edge across wide clear empty foreground air directly in front of the person, smooth steady direct tracking glide";

function buildProductSoloPrefix(set) {
  return `SOLO PRODUCT HERO SHOT (VERTICAL 9:16): The single product from Reference Image 1, centered in the middle of the frame and occupying about 42% of the frame width, fully visible with comfortable space above its cap and on both sides, ${
    set || "standing on a matte studio plinth inside a rich full-bleed commercial environment that fills all four corners with soft depth-of-field background"
  }.`;
}

function buildTechSoloPrefix(set) {
  return `SOLO HARDWARE HERO SHOT (VERTICAL 9:16): Only the single main assembled device from Reference Image 1, centered and occupying about 40% of the frame width, fully visible with clear margins, exact casing shape and colors, crisp specular highlights, ${
    set || "on a clean dry matte studio plinth with a softly blurred studio background filling the whole frame"
  }.`;
}

function buildWatchSoloPrefix(set) {
  return `SOLO WATCH HERO SHOT (VERTICAL 9:16): The single watch from Reference Image 1, centered and occupying about 45% of the frame width, dial facing the camera at a slight three-quarter angle, fully visible with clear margins, ${
    set || "displayed on a matte stand in a softly blurred premium studio environment"
  }.`;
}

const PRODUCT_SCENE_CENTERPIECE_LOCK =
  "FIDELITY LOCK: exact original shape, proportions, cap/lid color, single front label and typography identical to Reference Image 1; sharp focus on the product, soft even key light with a gentle rim light.";

const PRODUCT_SCENE_CENTERPIECE_LOCK_DEBRAND =
  "FIDELITY LOCK: exact original shape, proportions, cap/lid color and label layout identical to Reference Image 1, with every brand name, logo and wordmark removed as clean blank surfaces; sharp focus on the product, soft even key light with a gentle rim light.";

const ACTION_CREDIT_COSTS = {
  get_options: 0,
  select_prompt: 0,
  sanitize_script: 0,
  submit_scene: 1,
  generate_angle: 1,
  describe_product: 0,
  submit_clip: VIDEO_CLIP_CREDITS,
  submit_music: 1,
  clone_voice: 3,
  submit_tts: 1,
  transcribe_words: 0,
  remove_bg: 1,
};

const ACTION_DESCRIPTIONS = {
  get_options: "Listagem de modelos de conversão e trilhas",
  select_prompt: "Seleção inteligente de prompt e prévia de exemplo",
  sanitize_script: "Remoção de marcas registradas do roteiro",
  submit_scene: "Geração de cena visual 9:16",
  generate_angle: "Geração de ângulo 3D do produto",
  describe_product: "Descrição visual automática do produto",
  submit_clip: "Geração de clipe de vídeo cinematográfico",
  submit_music: "Geração de trilha sonora cinematográfica (Lyria 2)",
  clone_voice: "Clonagem de voz de referência",
  submit_tts: "Narração de voz (TTS)",
  transcribe_words: "Sincronização de legendas",
  remove_bg: "Remoção de fundo de imagem",
};

const ACTION_ALIASES = {
  get_options: "get_options",
  list_options: "get_options",
  opcoes_interface: "get_options",
  catalog: "get_options",
  select_prompt: "select_prompt",
  preview_prompt: "select_prompt",
  escolher_prompt: "select_prompt",
  gerar_pacote: "select_prompt",
  sanitize_script: "sanitize_script",
  sanitize_brands: "sanitize_script",
  limpar_marcas: "sanitize_script",
  remove_bg: "remove_bg",
  removebg: "remove_bg",
  remove_background: "remove_bg",
  bg_remove: "remove_bg",
  submit_scene: "submit_scene",
  generate_image: "submit_scene",
  image: "submit_scene",
  scene: "submit_scene",
  generate_angle: "generate_angle",
  describe_product: "describe_product",
  submit_clip: "submit_clip",
  generate_video: "submit_clip",
  video: "submit_clip",
  clip: "submit_clip",
  submit_tts: "submit_tts",
  tts: "submit_tts",
  voice: "submit_tts",
  transcribe_words: "transcribe_words",
  transcribe: "transcribe_words",
  subtitles: "transcribe_words",
  submit_music: "submit_music",
  music: "submit_music",
  clone_voice: "clone_voice",
  poll: "poll",
  status: "poll",
  check_status: "poll",
};

// Conversor PT-BR de unidades p/ TTS
function expandPtBrUnitsForSpeech(rawText) {
  let out = String(rawText || "").replace(/\s+/g, " ").trim();
  if (!out) return "";
  out = out
    .replace(/(\d+(?:[.,]\d+)?)\s*mcg\b/gi, (_, n) => `${n} ${n === "1" ? "micrograma" : "microgramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*mg\b/gi, (_, n) => `${n} ${n === "1" ? "miligrama" : "miligramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*kg\b/gi, (_, n) => `${n} ${n === "1" ? "quilo" : "quilos"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*ml\b/gi, (_, n) => `${n} ${n === "1" ? "mililitro" : "mililitros"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*mah\b/gi, (_, n) => `${n} miliampères hora`)
    .replace(/(\d+(?:[.,]\d+)?)\s*g\b/gi, (_, n) => `${n} ${n === "1" ? "grama" : "gramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*l\b/gi, (_, n) => `${n} ${n === "1" ? "litro" : "litros"}`)
    .replace(/(\d+)\s*c[aá]ps(?:ulas)?\.?\b/gi, (_, n) => `${n} ${n === "1" ? "cápsula" : "cápsulas"}`)
    .replace(/(\d+)\s*comp(?:rimidos)?\.?\b/gi, (_, n) => `${n} ${n === "1" ? "comprimido" : "comprimidos"}`)
    .replace(/(\d+)\s*un(?:id(?:ades)?)?\.?\b/gi, (_, n) => `${n} ${n === "1" ? "unidade" : "unidades"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*cm\b/gi, (_, n) => `${n} ${n === "1" ? "centímetro" : "centímetros"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*mm\b/gi, (_, n) => `${n} ${n === "1" ? "milímetro" : "milímetros"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*w\b/gi, (_, n) => `${n} ${n === "1" ? "watt" : "watts"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*hz\b/gi, (_, n) => `${n} hertz`);
  return out.replace(/\s+/g, " ").trim();
}

function sanitizeLiteralLetterMarkings(text) {
  const src = String(text || "").trim();
  if (!src) return "";
  return src
    .replace(/,?\s*(?:and\s+)?(?:interior\s+|internal\s+)?[RL]\s*\/\s*[RL](?:\s+(?:markings?|letters?|labels?|indicators?))?/gi, "")
    .replace(/\bmatching\s+Scene\s+1(?:'s)?\s+exact\s+minimal\s+composition\s+with\b/gi, "with")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,+/g, ",")
    .replace(/,\s*(?=[.)—–-])/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function sanitizeProductScenePrompt(text, isSecondProductScene = false, isTechHardwareScene = false) {
  let out = String(text || "").trim();
  if (!out) return "";

  const targetScaleStr = isTechHardwareScene ? "~40% frame width" : "~42% frame width";

  out = out
    .replace(
      /(?:,\s*|\s+e\s+|\s+com\s+|\s+and\s+|\s+with\s+)(?:4\s+|quatro\s+|pares?\s+de\s+|extra\s+|spare\s+|loose\s+)?(?:borrachinhas?|ponteiras?(?:\s+de\s+silicone)?|ear\s*tips?|silicone\s+tips?|cabo(?:\s+de\s+carregamento|\s+usb(?:-c)?)?|usb(?:-c)?\s+cable|charging\s+cable|manual(?:\s+de\s+instrucoes)?|acessorios?\s+extras?|loose\s+accessories?)(?:\s+(?:extras?|avulsas?|soltas?|de\s+reposicao|usb(?:-c)?|de\s+carregamento))?/gi,
      ""
    )
    .replace(/\s*Highlight\s+real\s+craftsmanship\s+detail:[^.]{1,180}\.?/gi, "")
    .replace(/\s+showcasing\s+crisp\s+(?:(?!\b(?:positioned|resting|angled|photographed|suspended|floating|levitating|placed|in\s+a|inside|above|on\s+a)\b)[^.;]){2,140}/gi, "")
    .replace(/~\d{2}%\s*(?:of\s+the\s+)?(?:frame\s*)?(?:scale|width)/gi, targetScaleStr);

  if (isSecondProductScene && isTechHardwareScene) {
    out = out.replace(
      /\bthe\s+exact\s+(?:"[^"]{2,220}"|product\s+from\s+the\s+reference\s+photo)/i,
      "ONLY the single main assembled device from Reference Image 1 "
    );
  }

  return out
    .replace(/\s+,/g, ",")
    .replace(/,\s*,+/g, ",")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizeSingleImage(item, fallbackMime = "image/jpeg") {
  if (!item) return "";
  if (typeof item === "string") {
    const trimmed = item.trim();
    if (!trimmed) return "";
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("data:image/")
    ) {
      return trimmed;
    }
    const cleanB64 = trimmed.replace(/\s+/g, "");
    if (/^[A-Za-z0-9+/=]{100,}$/.test(cleanB64)) {
      return `data:${fallbackMime};base64,${cleanB64}`;
    }
    return "";
  }
  if (typeof item === "object") {
    const mime =
      typeof item.mimeType === "string" && item.mimeType.startsWith("image/")
        ? item.mimeType
        : fallbackMime;
    const nested =
      item.url ||
      item.image_url ||
      item.imageUrl ||
      item.dataUrl ||
      item.base64 ||
      "";
    return normalizeSingleImage(nested, mime);
  }
  return "";
}

function extractImageInput(body) {
  if (!body || typeof body !== "object") return "";
  const mime =
    typeof body.mimeType === "string" && body.mimeType.startsWith("image/")
      ? body.mimeType
      : "image/jpeg";

  const candidates = [
    body.image_url,
    body.imageUrl,
    body.image,
    body.file,
    body.imageBase64,
    body.image_base64,
    body.dataUrl,
    body.data_url,
  ];
  for (const item of candidates) {
    const norm = normalizeSingleImage(item, mime);
    if (norm) return norm;
  }
  return "";
}

function extractImageInputList(body) {
  const list = [];
  const mime =
    typeof body?.mimeType === "string" && body.mimeType.startsWith("image/")
      ? body.mimeType
      : "image/jpeg";

  const arrCandidates = [body?.referenceImages, body?.imageUrls, body?.image_urls];
  for (const arr of arrCandidates) {
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      const norm = normalizeSingleImage(item, mime);
      if (norm && !list.includes(norm)) list.push(norm);
    }
  }

  const single = extractImageInput(body);
  if (single && !list.includes(single)) {
    list.unshift(single);
  }

  return list.slice(0, 4);
}

function extractMediaUrls(obj) {
  const empty = { imageUrl: "", videoUrl: "", audioUrl: "", url: "" };
  if (!obj || typeof obj !== "object") return empty;

  let imageUrl = "";
  let videoUrl = "";
  let audioUrl = "";

  if (obj.image && typeof obj.image === "object" && typeof obj.image.url === "string") {
    imageUrl = obj.image.url.trim();
  } else if (typeof obj.image === "string" && obj.image.trim()) {
    imageUrl = obj.image.trim();
  } else if (Array.isArray(obj.images) && obj.images.length > 0) {
    const first = obj.images[0];
    if (typeof first === "string" && first.trim()) imageUrl = first.trim();
    else if (first && typeof first.url === "string" && first.url.trim()) imageUrl = first.url.trim();
  }
  if (!imageUrl && typeof obj.imageUrl === "string" && obj.imageUrl.trim()) imageUrl = obj.imageUrl.trim();
  if (!imageUrl && typeof obj.image_url === "string" && obj.image_url.trim()) imageUrl = obj.image_url.trim();

  if (obj.video && typeof obj.video === "object" && typeof obj.video.url === "string") {
    videoUrl = obj.video.url.trim();
  } else if (typeof obj.video === "string" && obj.video.trim()) {
    videoUrl = obj.video.trim();
  } else if (Array.isArray(obj.videos) && obj.videos.length > 0) {
    const firstV = obj.videos[0];
    if (typeof firstV === "string" && firstV.trim()) videoUrl = firstV.trim();
    else if (firstV && typeof firstV.url === "string" && firstV.url.trim()) videoUrl = firstV.url.trim();
  }
  if (!videoUrl && typeof obj.videoUrl === "string" && obj.videoUrl.trim()) videoUrl = obj.videoUrl.trim();
  if (!videoUrl && typeof obj.video_url === "string" && obj.video_url.trim()) videoUrl = obj.video_url.trim();

  if (obj.audio_file && typeof obj.audio_file === "object" && typeof obj.audio_file.url === "string") {
    audioUrl = obj.audio_file.url.trim();
  } else if (obj.audio && typeof obj.audio === "object" && typeof obj.audio.url === "string") {
    audioUrl = obj.audio.url.trim();
  } else if (typeof obj.audio === "string" && obj.audio.trim()) {
    audioUrl = obj.audio.trim();
  }
  if (!audioUrl && typeof obj.audioUrl === "string" && obj.audioUrl.trim()) audioUrl = obj.audioUrl.trim();
  if (!audioUrl && typeof obj.audio_url === "string" && obj.audio_url.trim()) audioUrl = obj.audio_url.trim();

  if (!imageUrl && !videoUrl && !audioUrl) {
    if (obj.result && typeof obj.result === "object") return extractMediaUrls(obj.result);
    if (obj.data && typeof obj.data === "object") return extractMediaUrls(obj.data);
  }

  const fallbackUrl =
    videoUrl ||
    imageUrl ||
    audioUrl ||
    (typeof obj.url === "string" ? obj.url.trim() : "");

  return { imageUrl, videoUrl, audioUrl, url: fallbackUrl };
}

function extractTextOutput(obj) {
  if (!obj || typeof obj !== "object") return "";
  if (typeof obj.output === "string" && obj.output.trim()) return obj.output.trim();
  if (typeof obj.results === "string" && obj.results.trim()) return obj.results.trim();
  if (typeof obj.text === "string" && obj.text.trim()) return obj.text.trim();
  if (obj.result && typeof obj.result === "object") return extractTextOutput(obj.result);
  if (obj.data && typeof obj.data === "object") return extractTextOutput(obj.data);
  return "";
}

function normalizeFalQueueUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const s = rawUrl.trim();
  if (!s) return "";
  if (s.startsWith("https://queue.fal.run/")) return s;
  if (s.startsWith("http://queue.fal.run/")) return s.replace("http://", "https://");
  if (s.startsWith("https://fal.run/")) return s.replace("https://fal.run/", "https://queue.fal.run/");
  if (s.startsWith("http://fal.run/")) return s.replace("http://fal.run/", "https://queue.fal.run/");
  if (s.startsWith("/")) return `${FAL_QUEUE_BASE}${s}`;
  return "";
}

function buildQueueUrlFromRequestId(endpoint, requestId) {
  const cleanEp = String(endpoint || "").trim().replace(/^\/+/, "");
  const cleanId = String(requestId || "").trim().replace(/^\/+/, "");
  if (!cleanEp || !cleanId) return "";
  return `${FAL_QUEUE_BASE}/${cleanEp}/requests/${cleanId}/status`;
}

function formatFalError(json, fallback = "Falha na geração fal.ai.") {
  if (!json || typeof json !== "object") return fallback;
  if (typeof json.error === "string" && json.error.trim()) return json.error.trim();
  if (typeof json.detail === "string" && json.detail.trim()) return json.detail.trim();
  if (Array.isArray(json.detail) && json.detail.length > 0) {
    return json.detail
      .map((d) => {
        const loc = Array.isArray(d?.loc) ? d.loc.join(".") : "";
        const msg = d?.msg || JSON.stringify(d);
        return loc ? `${loc}: ${msg}` : msg;
      })
      .join(" | ");
  }
  if (typeof json.raw === "string" && json.raw.trim()) return json.raw.trim().slice(0, 300);
  return fallback;
}

// ============================================================================
// CONFIGURAÇÃO EM TEMPO DE EXECUÇÃO + ESCADA DE MODELOS
// ============================================================================
function clampNum(raw, min, max, fallback) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function getClipCostTable(env) {
  const table = {};
  for (const [key, spec] of Object.entries(VIDEO_MODELS)) table[key] = spec.estCostUsd;
  try {
    const overrides = JSON.parse(env?.FAL_CLIP_COSTS_JSON || "{}");
    for (const [k, v] of Object.entries(overrides || {})) {
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0) continue;
      const key = VIDEO_MODELS[k]
        ? k
        : Object.keys(VIDEO_MODELS).find(
            (mk) =>
              VIDEO_MODELS[mk].defaultEndpoint === k ||
              String(env?.[VIDEO_MODELS[mk].envEndpoint] || "").trim() === k
          );
      if (key) table[key] = n;
    }
  } catch (_) {}
  return table;
}

function resolveVideoTier(env, body) {
  let tier = Number(VIDEO_TIER);
  const envTier = Number(env?.VIDEO_TIER_OVERRIDE);
  if ([1, 2, 3].includes(envTier)) tier = envTier;
  const allowClient = String(env?.ALLOW_CLIENT_VIDEO_TIER || "").trim().toLowerCase() === "true";
  const bodyTier = Number(body?.videoTier);
  if (allowClient && [1, 2, 3].includes(bodyTier)) tier = bodyTier;
  return [1, 2, 3].includes(tier) ? tier : 1;
}

function resolveVideoModel(key, env, cfg) {
  const spec = VIDEO_MODELS[key];
  const envEp = String(env?.[spec.envEndpoint] || "").trim().replace(/^\/+/, "");
  const clipSeconds =
    spec.family === "wan22"
      ? Math.round((cfg.wan22Frames / WAN22_FPS) * 100) / 100
      : Number(spec.durations[0]) || 5;
  return { key, ...spec, endpoint: envEp || spec.defaultEndpoint, clipSeconds };
}

function getRuntimeConfig(env, body = null) {
  const num = (v, fb) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : fb;
  };
  const enforceRaw = String(env?.CLIP_ENFORCE_BUDGET ?? "").trim().toLowerCase();
  const res = String(env?.VIDEO_RESOLUTION || env?.WAN22_RESOLUTION || "").trim().toLowerCase();
  const mmRes = String(env?.MINIMAX_RESOLUTION || "").trim().toUpperCase();
  const framesRaw = Math.round(clampNum(env?.WAN22_FRAMES, 17, 161, WAN22_FRAMES_DEFAULT));
  const wan22Frames = Math.max(17, framesRaw - ((framesRaw - 1) % 4));

  const cfg = {
    usdToBrl: num(env?.USD_TO_BRL, USD_TO_BRL_DEFAULT),
    budgetBrl10s: num(env?.BUDGET_BRL_10S, BUDGET_BRL_10S),
    budgetBrl30s: num(env?.BUDGET_BRL_30S, BUDGET_BRL_30S),
    enforceBudget: enforceRaw ? enforceRaw === "true" || enforceRaw === "1" : CLIP_ENFORCE_BUDGET,
    resolution: ["480p", "580p", "720p"].includes(res) ? res : VIDEO_RESOLUTION_DEFAULT,
    minimaxResolution: ["512P", "768P", "1080P"].includes(mmRes) ? mmRes : MINIMAX_RESOLUTION_DEFAULT,
    wan22Frames,
    costTable: getClipCostTable(env),
    videoTier: resolveVideoTier(env, body),
  };
  cfg.ladder = (VIDEO_TIER_LADDER[cfg.videoTier] || VIDEO_TIER_LADDER[1]).map((k) => resolveVideoModel(k, env, cfg));
  return cfg;
}

function budgetBrlForSeconds(sec, cfg) {
  if (sec <= 10) return cfg.budgetBrl10s;
  if (sec <= 30) return cfg.budgetBrl10s + ((sec - 10) / 20) * (cfg.budgetBrl30s - cfg.budgetBrl10s);
  return cfg.budgetBrl30s * (sec / 30);
}

function resolveTotalVideoSeconds(body) {
  const raw = Number(
    body?.totalDuration ??
      body?.videoDuration ??
      body?.targetDuration ??
      body?.duracaoTotal ??
      body?.totalSeconds
  );
  if (!Number.isFinite(raw) || raw <= 0) return 30;
  return Math.min(60, Math.max(5, raw));
}

// Estimativa informativa (o número real de clipes é decidido pelo index.html)
function planClip(totalSeconds, cfg, model, body = null, clipSecondsOverride = null) {
  const r2 = (n) => Math.round(n * 100) / 100;
  const r4 = (n) => Math.round(n * 10000) / 10000;
  const clipSeconds = Number(clipSecondsOverride) || model.clipSeconds;
  const perClipUsd = Number(cfg.costTable[model.key] ?? model.estCostUsd);
  const planned = Number(body?.clipsPlanned ?? body?.totalClips ?? body?.numClips);
  const clipsNeeded =
    Number.isFinite(planned) && planned >= 1
      ? Math.floor(planned)
      : Math.max(1, Math.ceil(totalSeconds / clipSeconds - 0.01));
  const clipsUsd = perClipUsd * clipsNeeded;
  const videoUsd = clipsUsd + NON_CLIP_RESERVE_USD;
  const videoBrl = videoUsd * cfg.usdToBrl;
  const budgetBrl = budgetBrlForSeconds(totalSeconds, cfg);
  return {
    modelKey: model.key,
    model: model.endpoint,
    label: model.label,
    frames: model.family === "wan22" ? cfg.wan22Frames : undefined,
    clipSeconds,
    clipsNeeded,
    perClipUsd: r4(perClipUsd),
    perClipBrl: r2(perClipUsd * cfg.usdToBrl),
    totalClipsUsd: r4(clipsUsd),
    totalClipsBrl: r2(clipsUsd * cfg.usdToBrl),
    estVideoUsd: r4(videoUsd),
    estVideoBrl: r2(videoBrl),
    budgetBrl: r2(budgetBrl),
    fits: videoBrl <= budgetBrl + 1e-9,
  };
}

function stableSeed(str) {
  let h = 0x811c9dc5;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h % 2147483646) + 1;
}

function resolveClipSeed(body, userId) {
  const explicit = Number(body?.seed);
  if (Number.isFinite(explicit) && explicit >= 0) return Math.floor(explicit);
  const videoKey = body?.videoId || body?.projectId || body?.sessionId || body?.generationId || "";
  const productKey = body?.nomeProduto || body?.productName || "";
  return stableSeed(`${userId}|${videoKey}|${productKey}`);
}

// ============================================================================
// COSTURA (stitchMode "reanchor" = cada corte parte da imagem-base)
// ============================================================================
async function extractLastFrameUrl(falKey, videoUrl) {
  if (!/^https?:\/\//i.test(String(videoUrl || ""))) return "";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45000);
  try {
    const resp = await fetch(`${FAL_SYNC_BASE}/fal-ai/ffmpeg-api/extract-frame`, {
      method: "POST",
      headers: {
        Authorization: `Key ${falKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ video_url: videoUrl, frame_type: "last" }),
      signal: ctrl.signal,
    });
    if (!resp.ok) return "";
    const json = await resp.json().catch(() => ({}));
    return extractMediaUrls(json).imageUrl || "";
  } catch (_) {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

async function resolveClipSourceImage(body, falKey, fallbackImageUrl) {
  const cutIndex = Number(body?.cutIndex ?? body?.clipIndex ?? body?.segmentIndex ?? 0) || 0;
  const forceReanchor = String(body?.stitchMode || "").toLowerCase() === "reanchor";

  if (!forceReanchor) {
    const explicitLast = normalizeSingleImage(
      body?.lastFrameUrl || body?.last_frame_url || body?.previousLastFrame || body?.prevLastFrameUrl || ""
    );
    if (explicitLast) {
      return { imageUrl: explicitLast, source: "last_frame_explicit", isContinuation: true, cutIndex };
    }

    const prevVideo = String(
      body?.previousClipUrl ||
        body?.prevClipUrl ||
        body?.previousVideoUrl ||
        body?.continueFromVideoUrl ||
        body?.prev_video_url ||
        ""
    ).trim();
    if (prevVideo) {
      const extracted = await extractLastFrameUrl(falKey, prevVideo);
      if (extracted) {
        return { imageUrl: extracted, source: "last_frame_extracted", isContinuation: true, cutIndex };
      }
    }
  }

  const isContinuation = !forceReanchor && (body?.isContinuation === true || cutIndex > 0);
  return {
    imageUrl: fallbackImageUrl || "",
    source: forceReanchor ? "reanchor_reference" : isContinuation ? "frame_from_client" : "reference_image",
    isContinuation,
    cutIndex,
  };
}

// ============================================================================
// CONSTRUÇÃO DE PROMPT DE CLIPE
// ============================================================================
function cleanInlineText(text, max = 120) {
  return String(text || "")
    .replace(/["“”`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function sanitizeCustomMotion(text) {
  let s = String(text || "").replace(/\s+/g, " ").trim();
  if (!s || s.length > 320) return "";
  s = s
    .replace(/\b(?:cut|corte|scene|cena)\s*\d+\s*[:\-–]?/gi, "")
    .replace(/\b(?:whip-?pan|crash-?zoom|fpv)\b[^.,;]*/gi, "")
    .replace(/\b(?:zoom(?:s|ing)?(?:\s+in|\s+out)?|push(?:es|ing)?[\s-]?in|dolly[\s-]?(?:in|out)|pull(?:s|ing)?\s+back|ken\s+burns)\b[^.,;]*/gi, "")
    .replace(/\b\d+\s*(?:-?\s*degrees?|°|graus)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return sanitizeTrademarks(s, "en").text.slice(0, 260);
}

function detectClipContext(body, promptText) {
  const role = String(body?.sceneRole || "").toLowerCase();
  const cat = String(body?.productCategory || body?.categoriaForcada || body?.categoria || "").toLowerCase();
  const txt = `${body?.nomeProduto || ""} ${body?.productName || ""} ${body?.motionPrompt || ""} ${promptText || ""}`;

  const isWatch =
    cat === "watch" ||
    role === "person_watch_check" ||
    /\b(watch|relogio|relógio|cronografo|cronógrafo|smartwatch)\b/i.test(txt);
  const isWatchWear = role === "person_watch_check" || role === "person_reaction";
  const isPersonAfter = !isWatchWear && role === "person_action_2";
  const isPersonAction = !isWatchWear && !isPersonAfter && role.startsWith("person_action");
  const isHuman = isWatchWear || isPersonAfter || isPersonAction;

  const isSupplement =
    !isWatch &&
    (cat === "supplement" ||
      /\b(whey|creatina|creatine|suplemento|supplement|pre.?treino|pre.?workout|glutamina|bcaa|termogenico|hipercalorico|albumina)\b/i.test(txt));
  const isBeauty =
    !isSupplement &&
    (cat === "beauty" ||
      cat === "perfume" ||
      /\b(serum|sérum|creme|hidratante|protetor|skincare|beauty|perfume|parfum|fragrancia|fragrância)\b/i.test(txt));
  const isAudio =
    !isWatch &&
    !isBeauty &&
    !isSupplement &&
    (cat === "audio" ||
      /\b(fone|fones|earbud|earbuds|earhook|earphone|earphones|airpod|airpods|headphone|headphones|tws)\b/i.test(txt));
  const isTech =
    !isWatch &&
    !isBeauty &&
    !isSupplement &&
    (isAudio ||
      cat === "tech" ||
      cat === "vr" ||
      /\b(mouse|teclado|carregador|powerbank|camera|câmera|microfone|caixa de som|speaker|gadget|eletronico|eletrônico|drone|console|headset|vr)\b/i.test(txt));
  const isBottle =
    !isWatch &&
    !isTech &&
    (isBeauty ||
      isSupplement ||
      /\b(vitamina|colageno|colágeno|pote|frasco|garrafa|bottle|jar|shampoo|lata|tubo|bisnaga)\b/i.test(txt));

  return { role, cat, isWatch, isWatchWear, isPersonAfter, isPersonAction, isHuman, isSupplement, isBeauty, isAudio, isTech, isBottle };
}

function buildEconomicClipPrompt(ctx, body, cutIndex, isContinuation) {
  const genericEn = deriveGenericNoun(body, "en");
  const rawName = sanitizeTrademarks(body?.nomeProduto || body?.productName || "", "en", { fallbackNoun: genericEn }).text;
  const rawDesc = sanitizeTrademarks(body?.detalhesProduto || body?.productDetails || body?.visualDescription || "", "en", { fallbackNoun: genericEn }).text;
  const productName = cleanInlineText(rawName, 80) || genericEn || (ctx.isWatch ? "the watch" : "the product");
  const productDesc = cleanInlineText(rawDesc, 140);
  const customMotion = sanitizeCustomMotion(body?.motionPrompt || body?.prompt || "");
  const idx = Math.max(0, Math.floor(cutIndex));
  const antiText = antiTextClause(ctx.isWatch, ctx.debrand);

  const parts = [];

  if (ctx.isHuman) {
    let action;
    if (ctx.isWatchWear) {
      action =
        "The same man from the first frame walks forward naturally and raises his left wrist to check the watch, then smiles with a small approving nod; his right arm swings naturally with his stride.";
    } else if (ctx.isPersonAfter) {
      if (ctx.isAudio) {
        action =
          "The same person from the first frame wears the earphones, turns their head slightly toward the window, blinks naturally and smiles while enjoying the music.";
      } else if (ctx.isBeauty) {
        action =
          "The same woman from the first frame slowly turns her face toward the soft light, smiling warmly, showing glowing skin, her fingertips resting near her collarbone.";
      } else {
        action = `The same person from the first frame holds the exact ${productName} with both hands at chest height, front facing the camera, hands steady on the product. They breathe naturally, blink, give a small approving nod and a warm smile.`;
      }
    } else {
      let activity = "moves naturally and presents the product with a relaxed smile";
      if (ctx.isSupplement) activity = "performs a controlled dumbbell curl with a steady rhythm, breathing visibly, with a focused expression";
      else if (ctx.isAudio) activity = "walks forward wearing the earphones, nodding slightly to the music with a relaxed smile";
      else if (ctx.isBeauty) activity = "gently touches her cheek with her fingertips while smiling at the mirror, holding the product steady in her other hand";
      else if (ctx.isTech) activity = "uses the device naturally with small hand movements, looking at it with interest";
      action = `The same person from the first frame, with the same face, hair, clothes and setting, ${activity}.`;
    }
    parts.push(action);
    parts.push(PRODUCT_GEOMETRY_LOCK);
    if (ctx.isWatch) parts.push(WATCH_GEOMETRY_DETAIL_LOCK);
    parts.push(CAMERA_MOVES_HUMAN[idx % CAMERA_MOVES_HUMAN.length]);
    parts.push("The person and the product stay fully in frame at a constant scale, no zoom. Visible motion starts immediately.");
    parts.push("Natural body movement, realistic blinking and breathing, soft even lighting, background softly out of focus.");
  } else {
    parts.push(
      `Premium vertical commercial video of ${productName}${productDesc ? ` (${productDesc})` : ""}, the exact same product shown in the first frame, centered in frame.`
    );
    parts.push(PRODUCT_GEOMETRY_LOCK);
    if (ctx.isWatch) {
      parts.push(WATCH_GEOMETRY_DETAIL_LOCK);
      parts.push(
        ctx.epic
          ? "The watch stays rigid on its pedestal; bright light glints travel across the polished case and bracelet, tiny golden sparks drift slowly through the volumetric light beams and fine haze moves gently in the background."
          : "The watch stays rigid on its display stand; bright light glints travel across the polished case and metal bracelet while warm bokeh lights shimmer in the background."
      );
    } else if (ctx.isTech) {
      parts.push(
        `The device stays completely rigid with its exact casing shape and colors; bright specular highlights glide along its edges while thin haze${ctx.epic ? " and tiny dust sparkles drift slowly through the light beams" : " drifts slowly"} behind it.`
      );
    } else if (ctx.isBottle) {
      parts.push(
        `The product stands upright and completely rigid; its cap, proportions and label area never change. Soft light reflections slide slowly across its surface, ${ctx.epic ? "fine particles float through the volumetric light beams" : "fine mist and dust particles float through the air"}, and the background bokeh drifts gently.`
      );
    } else {
      parts.push(
        `The product stays completely rigid with its exact shape, colors and details; soft light reflections move slowly across its surface while ${ctx.epic ? "subtle golden sparks and haze drift through the light beams" : "atmospheric particles drift"} in the background.`
      );
    }
    parts.push(CAMERA_MOVES_PRODUCT[idx % CAMERA_MOVES_PRODUCT.length]);
    parts.push(FRAMING_SAFE_CLAUSE);
  }

  if (customMotion) parts.push(`Motion detail: ${customMotion}.`);

  if (isContinuation) {
    parts.push("This shot continues seamlessly from the first frame: same lighting, same colors, same composition and the same product with identical geometry, shape and colors.");
  }

  parts.push(`Surfaces: ${antiText}.`);
  parts.push("Photorealistic, smooth continuous motion, sharp focus, single continuous shot.");

  const prompt = parts.join(" ").replace(/\s{2,}/g, " ").trim().slice(0, 1400);

  const productNeg = ctx.isWatch ? CLIP_NEG_WATCH : CLIP_NEG_PRODUCT;
  let negative = ctx.isHuman
    ? `${CLIP_NEG_BASE}, ${CLIP_NEG_HUMAN}${ctx.isWatch ? `, ${CLIP_NEG_WATCH}` : ""}`
    : `${CLIP_NEG_BASE}, ${productNeg}`;
  negative = `${negative}, ${CLIP_NEG_FRAMING}, ${CLIP_NEG_TEXT}`;
  const customNeg = String(body?.negativePrompt || "").trim();
  if (customNeg && customNeg.length <= 300) negative = `${negative}, ${customNeg}`;
  negative = negative.slice(0, 1000);

  return { prompt, negative };
}

// ============================================================================
// PAYLOAD POR FAMÍLIA DE MODELO (duração mínima = menor custo)
// step.minimal = payload enxuto (só campos essenciais) para contornar 422 de schema
// ============================================================================
function buildClipPayloadFor(model, step, { prompt, negative, imageUrl, seed, body, cfg }) {
  const dur = step.duration;
  const withDur = dur != null ? { duration: dur } : {};

  if (model.family === "wan22") {
    const base = {
      prompt,
      image_url: imageUrl,
      num_frames: cfg.wan22Frames,
      frames_per_second: WAN22_FPS,
      resolution: cfg.resolution,
      seed,
    };
    if (step.minimal) return base;
    return {
      ...base,
      negative_prompt: negative,
      aspect_ratio: "auto", // herda o 9:16 da imagem → sem recorte do produto
      num_inference_steps: Math.round(clampNum(body?.numInferenceSteps ?? body?.num_inference_steps, 20, 40, 27)),
      guidance_scale: clampNum(body?.guidanceScale ?? body?.guidance_scale ?? body?.guideScale, 1, 10, 3.5),
      guidance_scale_2: clampNum(body?.guidanceScale2 ?? body?.guidance_scale_2, 1, 10, 4),
      shift: clampNum(body?.shift, 1, 10, 5),
      acceleration: "none",
      enable_safety_checker: false,
      enable_prompt_expansion: false,
    };
  }

  if (model.family === "ltx") {
    const base = { prompt, image_url: imageUrl, ...withDur };
    if (step.minimal) return base;
    return { ...base, negative_prompt: negative, generate_audio: false, seed };
  }

  if (model.family === "minimax") {
    const base = { prompt, image_url: imageUrl, ...withDur };
    if (step.minimal) return base;
    return { ...base, prompt_optimizer: false, resolution: cfg.minimaxResolution };
  }

  // wan_modern (Wan 3.0)
  const base = { prompt, image_url: imageUrl, ...withDur };
  if (step.minimal) return base;
  return {
    ...base,
    negative_prompt: negative,
    resolution: cfg.resolution,
    seed,
    enable_prompt_expansion: false,
    enable_safety_checker: false,
  };
}

function buildClipAttemptPlan(model) {
  if (model.family === "wan22") {
    return [
      { duration: null, minimal: false },
      { duration: null, minimal: true },
    ];
  }
  const d = model.durations.length ? model.durations : [null];
  const plan = [
    { duration: d[0], minimal: false },
    { duration: d[0], minimal: true },
  ];
  for (const extra of d.slice(1)) plan.push({ duration: extra, minimal: true });
  return plan;
}

function isEndpointMissingError(res) {
  if (!res) return true;
  if ([401, 403, 404, 405].includes(res.status)) return true;
  const msg = `${formatFalError(res.data, "")} ${typeof res.data?.raw === "string" ? res.data.raw : ""}`;
  return /not\s*found|does\s*not\s*exist|no\s+such|unknown\s+(?:app|application|endpoint|model)|application\s+.*not/i.test(msg);
}

// Percorre a escada: modelo do tier → fallbacks → Wan 2.2 A14B (rede final)
async function submitClipWithLadder(ladder, falKey, args) {
  const attempts = [];
  let last = null;
  for (let i = 0; i < ladder.length; i++) {
    const model = ladder[i];
    for (const step of buildClipAttemptPlan(model)) {
      const payload = buildClipPayloadFor(model, step, args);
      const res = await falFetch(model.endpoint, falKey, "POST", payload);
      last = res;
      attempts.push({
        model: model.key,
        endpoint: model.endpoint,
        duration: step.duration,
        minimal: step.minimal,
        status: res?.status ?? 0,
        ok: Boolean(res?.ok),
        ...(res?.ok ? {} : { error: formatFalError(res?.data, "erro").slice(0, 200) }),
      });
      if (res && res.ok) return { upstream: res, model, step, ladderIndex: i, attempts };
      if (isEndpointMissingError(res)) break; // endpoint inexistente → próximo degrau
      if (!(res && (res.status === 400 || res.status === 422))) break; // erro persistente → próximo degrau
    }
  }
  return { upstream: last, model: ladder[ladder.length - 1], step: null, ladderIndex: -1, attempts };
}

function budgetSummary(env) {
  const cfg = getRuntimeConfig(env);
  const primary = cfg.ladder[0];
  const perDuration = {};
  for (const d of [10, 15, 20, 30]) {
    const plan = planClip(d, cfg, primary);
    perDuration[`${d}s`] = {
      model: plan.model,
      label: plan.label,
      clips: plan.clipsNeeded,
      estClipsUsd: plan.totalClipsUsd,
      estClipsBrl: plan.totalClipsBrl,
      estVideoBrl: plan.estVideoBrl,
      budgetBrl: plan.budgetBrl,
      fits: plan.fits,
    };
  }
  return {
    videoTier: cfg.videoTier,
    ladder: cfg.ladder.map((m) => ({
      key: m.key,
      label: m.label,
      endpoint: m.endpoint,
      clipSeconds: m.clipSeconds,
      estCostUsd: cfg.costTable[m.key],
    })),
    resolution: cfg.resolution,
    wan22Frames: cfg.wan22Frames,
    usdToBrl: cfg.usdToBrl,
    budgetBrl10s: cfg.budgetBrl10s,
    budgetBrl30s: cfg.budgetBrl30s,
    enforceBudget: cfg.enforceBudget,
    perDuration,
  };
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

function optionsPayload(env) {
  const cfg = getRuntimeConfig(env);
  return {
    ok: true,
    videoTier: cfg.videoTier,
    defaultClipModel: cfg.ladder[0].endpoint,
    clipModels: cfg.ladder.map((m) => m.endpoint),
    clipBudget: budgetSummary(env),
    regrasRoteiro: ROTEIRO_REGRAS_PT,
    ...listarOpcoesInterface(),
  };
}

export async function onRequestGet(context) {
  const urlObj = new URL(context.request.url);
  const actionParam = String(urlObj.searchParams.get("action") || "").trim().toLowerCase();

  if (actionParam === "get_options" || actionParam === "catalog" || actionParam === "list_options") {
    configureTrademarkExtras(context.env);
    return jsonResponse(optionsPayload(context.env));
  }

  const proxyUrl = urlObj.searchParams.get("proxyUrl");
  if (!proxyUrl) {
    return jsonResponse({ error: "Parâmetro proxyUrl ausente." }, 400);
  }
  try {
    const parsed = new URL(proxyUrl);
    const allowedHosts = ["fal.media", "storage.googleapis.com", "queue.fal.run", "fal.run"];
    const okHost = allowedHosts.some(
      (h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`)
    );
    if (!okHost) {
      return jsonResponse({ error: "Host não permitido no proxy." }, 403);
    }
    const resp = await fetch(proxyUrl);
    return new Response(resp.body, {
      status: resp.status,
      headers: {
        "Content-Type": resp.headers.get("Content-Type") || "application/octet-stream",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    return jsonResponse({ error: "Erro no proxy de mídia: " + (err?.message || "falha") }, 502);
  }
}

function getBearerToken(request) {
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return "";
  return authHeader.slice(7).trim();
}

function resolveModelCandidate(body) {
  const raw = body?.model ?? body?.engine ?? body?.endpoint ?? "";
  if (typeof raw === "string") return raw.trim().replace(/^\/+/, "");
  if (raw && typeof raw === "object") {
    return String(raw.id || raw.model || raw.endpoint || raw.slug || "").trim().replace(/^\/+/, "");
  }
  return "";
}

function resolvePromptCandidate(body) {
  return String(
    body?.prompt ??
      body?.imagePrompt ??
      body?.motionPrompt ??
      body?.musicPrompt ??
      body?.text ??
      ""
  ).trim();
}

function resolveAllowedSceneModel(body, hasInputImage) {
  const cleaned = resolveModelCandidate(body);
  if (ALLOWED_SCENE_MODELS.has(cleaned)) return cleaned;
  return hasInputImage ? DEFAULT_SCENE_MODEL_EDIT : DEFAULT_SCENE_MODEL_T2I;
}

function extractProductSelectionParams(body, fallbackDuration = 6) {
  const genericPt = deriveGenericNoun(body, "pt");
  const nomeProduto = sanitizeTrademarks(
    String(body?.nomeProduto ?? body?.productName ?? body?.produto ?? "").trim(),
    "pt",
    { fallbackNoun: genericPt, determiner: false }
  ).text;
  const detalhesProduto = sanitizeTrademarks(
    String(body?.detalhesProduto ?? body?.productDetails ?? body?.visualDescription ?? body?.visual_description ?? "").trim(),
    "pt",
    { fallbackNoun: genericPt, determiner: false }
  ).text;
  const detalheMacro = String(
    body?.detalheMacro ?? body?.macroDetail ?? body?.macro_detail ?? ""
  ).trim();
  const modeloPreferido =
    body?.modeloPreferido ?? body?.conversionModel ?? body?.modeloConversao ?? null;
  const trilhaPreferida =
    body?.trilhaPreferida ?? body?.soundtrackStyle ?? body?.estiloTrilha ?? null;
  const categoriaForcada = body?.categoriaForcada ?? body?.categoria ?? null;
  const idsJaUsados = Array.isArray(body?.idsJaUsados)
    ? body.idsJaUsados
    : Array.isArray(body?.usedPromptIds)
      ? body.usedPromptIds
      : [];
  const arquivosTrilhaJaUsados = Array.isArray(body?.arquivosTrilhaJaUsados)
    ? body.arquivosTrilhaJaUsados
    : Array.isArray(body?.usedTrackFiles)
      ? body.usedTrackFiles
      : [];
  const apenasAmbienteSeco =
    typeof body?.apenasAmbienteSeco === "boolean"
      ? body.apenasAmbienteSeco
      : typeof body?.dryOnly === "boolean"
        ? body.dryOnly
        : null;
  const priorizarMestres = Boolean(body?.priorizarMestres);
  const duracaoSegundos = Number(body?.duracaoSegundos ?? body?.duration ?? fallbackDuration) || fallbackDuration;

  return {
    nomeProduto: nomeProduto || genericPt || "premium commercial product",
    detalhesProduto:
      detalhesProduto ||
      "exact physical geometry, textures, colors, and finish strictly identical to the clean reference image",
    detalheMacro:
      detalheMacro ||
      "signature surface textures, sculpted edges, and precision craftsmanship",
    categoriaForcada,
    modeloPreferido,
    trilhaPreferida,
    duracaoSegundos,
    idsJaUsados,
    arquivosTrilhaJaUsados,
    apenasAmbienteSeco,
    priorizarMestres,
  };
}

async function getAuthenticatedUser(env, accessToken) {
  if (!accessToken || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) return null;
  const user = await res.json();
  return user && user.id ? user : null;
}

async function deductUserCredits(env, userId, amount, task, description) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/deduct_credits`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      p_user_id: userId,
      p_amount: amount,
      p_task: task,
      p_description: description,
      p_reference_id: `gen_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error("Erro ao validar saldo de créditos: " + txt);
  }

  const data = await res.json();
  const row = Array.isArray(data) ? data[0] : data;
  const rawBalance = row?.new_balance ?? row?.remaining_credits ?? row?.credits ?? 0;
  return {
    ok: Boolean(row?.ok),
    newBalance: Number(rawBalance),
  };
}

async function refundUserCredits(env, userId, amount, task, reason) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !userId || amount <= 0) return;
  try {
    const rpcRes = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/add_credits`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({
        p_user_id: userId,
        p_amount: amount,
        p_task: `${task}_refund`,
        p_description: `Estorno automático: ${reason}`,
        p_reference_id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      }),
    });

    if (!rpcRes.ok) {
      const getRes = await fetch(
        `${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=credits`,
        {
          headers: {
            apikey: env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          },
        }
      );
      if (getRes.ok) {
        const rows = await getRes.json();
        const cur = Number(rows?.[0]?.credits ?? 0);
        await fetch(
          `${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              apikey: env.SUPABASE_SERVICE_ROLE_KEY,
              Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
            },
            body: JSON.stringify({ credits: cur + amount }),
          }
        );
      }
    }
  } catch (_) {}
}

async function falFetch(endpointPath, falKey, method = "POST", bodyObj = null) {
  const cleanPath = String(endpointPath || "").replace(/^\/+/, "");
  const url = `${FAL_QUEUE_BASE}/${cleanPath}`;
  const init = {
    method,
    headers: {
      Authorization: `Key ${falKey}`,
      "Content-Type": "application/json",
    },
  };
  if (bodyObj && method !== "GET") {
    init.body = JSON.stringify(bodyObj);
  }
  const transientStatuses = new Set([429, 500, 502, 503, 504]);
  let lastResult = { ok: false, status: 502, data: { error: "Falha de conexão fal.ai" } };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = await fetch(url, init);
      const text = await resp.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch (_) {
        json = { raw: text };
      }
      lastResult = { ok: resp.ok, status: resp.status, data: json };
      if (resp.ok || !transientStatuses.has(resp.status) || attempt === 1) {
        return lastResult;
      }
    } catch (err) {
      lastResult = { ok: false, status: 502, data: { error: err?.message || "Erro de rede fal.ai" } };
      if (attempt === 1) return lastResult;
    }
    await new Promise((r) => setTimeout(r, 1200));
  }
  return lastResult;
}

function buildCompletedPollResponse(resJson, fallbackNoun) {
  const safe = sanitizeResultTexts(resJson, fallbackNoun);
  const media = extractMediaUrls(safe);
  const rawText = extractTextOutput(safe);
  const textOutput = rawText && hasTrademark(rawText) ? sanitizeTrademarks(rawText, "pt", { fallbackNoun }).text : rawText;
  return {
    status: "COMPLETED",
    result: safe,
    imageUrl: media.imageUrl,
    image_url: media.imageUrl,
    videoUrl: media.videoUrl,
    video_url: media.videoUrl,
    audioUrl: media.audioUrl,
    audio_url: media.audioUrl,
    textOutput,
    chunks: safe?.chunks || null,
    customVoiceId: safe?.custom_voice_id || safe?.voice_id || null,
    url: media.url,
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    configureTrademarkExtras(env);

    const body = await request.json();
    const runtimeCfg = getRuntimeConfig(env, body);
    const rawAction = String(body.action || body.mode || body.task || "").trim().toLowerCase();
    const action = ACTION_ALIASES[rawAction] || rawAction;

    // AÇÕES GRATUITAS (0 CRÉDITOS)
    if (action === "get_options") {
      return jsonResponse(optionsPayload(env));
    }

    if (action === "sanitize_script") {
      const lang = String(body.lang || "pt").toLowerCase() === "en" ? "en" : "pt";
      const fallbackNoun = deriveGenericNoun(body, lang, String(body.text ?? body.script ?? ""));
      const result = sanitizeTrademarks(String(body.text ?? body.script ?? ""), lang, { fallbackNoun });
      return jsonResponse({ ok: true, text: result.text, removedBrands: result.removed, genericNoun: fallbackNoun });
    }

    if (action === "select_prompt") {
      const opcoes = extractProductSelectionParams(body, 6);
      const genericPt = deriveGenericNoun(body, "pt");
      const quantidade = Math.min(10, Math.max(1, Number(body?.quantidade || 1)));
      if (quantidade > 1) {
        const pacote = sanitizeScriptFieldsDeep(gerarPacoteMultiContas(opcoes, quantidade), "", 0, genericPt);
        return jsonResponse({
          ok: true,
          defaultClipModel: runtimeCfg.ladder[0].endpoint,
          videoTier: runtimeCfg.videoTier,
          regrasRoteiro: ROTEIRO_REGRAS_PT,
          pacote,
          selecao: pacote[0],
        });
      }
      const selecao = sanitizeScriptFieldsDeep(selecionarMelhorPrompt(opcoes), "", 0, genericPt);
      return jsonResponse({
        ok: true,
        defaultClipModel: runtimeCfg.ladder[0].endpoint,
        videoTier: runtimeCfg.videoTier,
        regrasRoteiro: ROTEIRO_REGRAS_PT,
        selecao,
      });
    }

    const falKey = env.FAL_KEY;
    if (!falKey) {
      return jsonResponse({ error: "Chave de geração não configurada no servidor." }, 500);
    }

    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return jsonResponse({ error: "Configuração do banco de dados incompleta no servidor." }, 500);
    }

    const token = getBearerToken(request);
    const user = await getAuthenticatedUser(env, token);
    if (!user) {
      return jsonResponse({ error: "Faça login para gerar imagens, vídeos ou narrações." }, 401);
    }

    const resolvedImageList = extractImageInputList(body);
    const resolvedImageUrl = resolvedImageList[0] || "";

    if (action === "poll") {
      const pollNoun = deriveGenericNoun(body, "pt");

      if (body.result && typeof body.result === "object") {
        return jsonResponse(buildCompletedPollResponse(body.result, pollNoun));
      }

      const rawStatusCandidates = [
        body.statusUrl,
        body.status_url,
        body.pollUrl,
        body.poll_url,
        body.url,
        body.queued?.statusUrl,
        body.queued?.status_url,
      ];

      let statusUrl = "";
      for (const cand of rawStatusCandidates) {
        const norm = normalizeFalQueueUrl(cand);
        if (norm) {
          statusUrl = norm;
          break;
        }
      }

      if (!statusUrl) {
        const reqId =
          body.requestId ||
          body.request_id ||
          body.queued?.requestId ||
          body.queued?.request_id ||
          "";
        const ep =
          resolveModelCandidate(body) ||
          body.queued?.endpoint ||
          "fal-ai/birefnet";
        statusUrl = buildQueueUrlFromRequestId(ep, reqId);
      }

      const rawResponseCandidates = [
        body.responseUrl,
        body.response_url,
        body.resultUrl,
        body.result_url,
        body.queued?.responseUrl,
        body.queued?.response_url,
      ];
      let responseUrl = "";
      for (const cand of rawResponseCandidates) {
        const norm = normalizeFalQueueUrl(cand);
        if (norm) {
          responseUrl = norm;
          break;
        }
      }

      if (!statusUrl) {
        return jsonResponse({ error: "URL de consulta inválida." }, 400);
      }

      const stResp = await fetch(statusUrl, {
        method: "GET",
        headers: { Authorization: `Key ${falKey}` },
      });
      const stJson = await stResp.json().catch(() => ({}));

      if (!stResp.ok && stResp.status >= 400 && stResp.status < 500) {
        const refundAmt = Number(body.charged ?? body.creditCost ?? 0);
        if (refundAmt > 0) {
          await refundUserCredits(env, user.id, refundAmt, "poll_error", formatFalError(stJson, "Falha ao consultar fila"));
        }
        return jsonResponse({
          error: formatFalError(stJson, "Falha ao consultar fila na IA."),
          refunded: refundAmt > 0,
        }, 400);
      }

      if (stJson?.status === "FAILED") {
        const refundAmt = Number(body.charged ?? body.creditCost ?? 0);
        if (refundAmt > 0) {
          await refundUserCredits(env, user.id, refundAmt, "job_failed", formatFalError(stJson, "Falha no processamento"));
        }
        return jsonResponse({
          status: "FAILED",
          error: formatFalError(stJson, "Falha no processamento da mídia."),
          refunded: refundAmt > 0,
        });
      }

      if (stJson?.status === "COMPLETED") {
        const finalUrl = responseUrl || statusUrl.replace(/\/status\/?$/, "");
        const resResp = await fetch(finalUrl, {
          method: "GET",
          headers: { Authorization: `Key ${falKey}` },
        });
        const resJson = await resResp.json().catch(() => ({}));

        if (!resResp.ok) {
          const errDetail = formatFalError(resJson, `Erro no resultado da IA (HTTP ${resResp.status})`);
          const refundAmt = Number(body.charged ?? body.creditCost ?? 0);
          if (refundAmt > 0) {
            await refundUserCredits(env, user.id, refundAmt, "job_result_error", errDetail);
          }
          return jsonResponse({
            status: "FAILED",
            error: errDetail,
            refunded: refundAmt > 0,
          });
        }

        return jsonResponse(buildCompletedPollResponse(resJson, pollNoun));
      }

      return jsonResponse({
        status: stJson?.status || "IN_QUEUE",
        queue_position: stJson?.queue_position ?? 0,
        queuePosition: stJson?.queue_position ?? 0,
      });
    }

    if ((action === "remove_bg" || action === "generate_angle" || action === "describe_product") && !resolvedImageUrl) {
      return jsonResponse({ error: "Envie a imagem do produto primeiro." }, 400);
    }

    if (action === "submit_tts") {
      const rawText = String(body.text || "");
      if (!rawText.trim()) {
        return jsonResponse({ error: "Digite o texto da narração antes de gerar." }, 400);
      }
      if (rawText.length > 800) {
        return jsonResponse({
          error: `O texto excede o limite de 800 caracteres (${rawText.length}/800). Reduza um pouco o roteiro.`,
        }, 400);
      }
    }

    // MODO HÍBRIDO INSTANTÂNEO DE TRILHA (0 CRÉDITOS)
    if (action === "submit_music" && String(body.musicMode || "").toLowerCase() === "instant") {
      const opcoes = extractProductSelectionParams(body, 6);
      const trilhaInstantanea = selecionarMelhorTrilha({
        nomeProduto: opcoes.nomeProduto,
        detalhesProduto: opcoes.detalhesProduto,
        categoriaForcada: opcoes.categoriaForcada,
        modeloId: opcoes.modeloPreferido && Number(opcoes.modeloPreferido) >= 1 ? Number(opcoes.modeloPreferido) : null,
        trilhaPreferida: opcoes.trilhaPreferida,
        arquivosJaUsados: opcoes.arquivosTrilhaJaUsados,
      });
      return jsonResponse({
        status: "COMPLETED",
        engine: "nexora/instant-tracks",
        audioUrl: trilhaInstantanea.arquivoMp3,
        audio_url: trilhaInstantanea.arquivoMp3,
        url: trilhaInstantanea.arquivoMp3,
        trilhaMeta: trilhaInstantanea,
        charged: 0,
      });
    }

    const resolvedSceneModel = resolveAllowedSceneModel(body, resolvedImageList.length > 0);
    const promptText = resolvePromptCandidate(body);

    // Planejamento do clipe (estimativa pelo modelo principal do tier ativo)
    let clipPlan = null;
    const totalVideoSeconds = resolveTotalVideoSeconds(body);
    if (action === "submit_clip") {
      clipPlan = planClip(totalVideoSeconds, runtimeCfg, runtimeCfg.ladder[0], body);
      if (runtimeCfg.enforceBudget && !clipPlan.fits) {
        return jsonResponse({
          error: `Este vídeo de ${totalVideoSeconds}s custaria ~R$ ${clipPlan.estVideoBrl.toFixed(2)} e ultrapassa o teto de R$ ${clipPlan.budgetBrl.toFixed(2)}. Reduza a duração ou use um VIDEO_TIER menor.`,
          code: "BUDGET_EXCEEDED",
          clipBudget: budgetSummary(env),
        }, 422);
      }
    }

    let creditCost = Object.prototype.hasOwnProperty.call(ACTION_CREDIT_COSTS, action)
      ? ACTION_CREDIT_COSTS[action]
      : 1;
    let actionDesc = ACTION_DESCRIPTIONS[action] || "Geração no estúdio";

    if (action === "submit_clip" && clipPlan) {
      creditCost = VIDEO_CLIP_CREDITS;
      actionDesc = `${ACTION_DESCRIPTIONS.submit_clip} (Tier ${runtimeCfg.videoTier} · ${clipPlan.label} ${clipPlan.clipSeconds}s)`;
    }

    let debit = { ok: true, newBalance: null };
    if (creditCost > 0) {
      debit = await deductUserCredits(env, user.id, creditCost, action, actionDesc);
      if (!debit.ok) {
        return jsonResponse({
          error: "Seus créditos acabaram! Recarregue seu saldo ou assine um plano para continuar gerando.",
          code: "INSUFFICIENT_CREDITS",
          credits: debit.newBalance,
        }, 402);
      }
    }

    let upstream = null;
    let usedEndpoint = "";
    let promptMeta = null;
    let trilhaMeta = null;
    let clipMeta = null;
    let sceneMeta = null;
    let ttsMeta = null;

    if (action === "submit_scene" || action === "generate_angle") {
      usedEndpoint = action === "generate_angle" ? DEFAULT_SCENE_MODEL_EDIT : resolvedSceneModel;
      const outFmt = action === "generate_angle" ? "png" : "jpeg";

      const rawSceneRole = String(body.sceneRole || "").toLowerCase();
      const rawSceneCat = String(body.productCategory || body.categoriaForcada || body.categoria || "").toLowerCase();

      const genericEn = deriveGenericNoun(body, "en", promptText);
      const scenePromptText = sanitizeTrademarks(promptText, "en", { fallbackNoun: genericEn }).text;
      const safeNameForDetection = sanitizeTrademarks(`${body.nomeProduto || ""} ${body.productName || ""}`, "en", { fallbackNoun: genericEn }).text;

      const isWatchScenePhoto =
        rawSceneCat === "watch" ||
        rawSceneRole === "person_watch_check" ||
        /\b(watch|relogio|relógio|cronografo|cronógrafo|smartwatch|wrist)\b/i.test(`${safeNameForDetection} ${scenePromptText}`);
      const isHumanScenePhoto =
        action === "submit_scene" &&
        (rawSceneRole === "person_action_1" ||
          rawSceneRole === "person_action_2" ||
          (/\b(brazilian woman|brazilian man|brazilian person|brazilian athlete|three-quarter profile|master suite|upscale architectural suite|shoulders-up portrait|fitness gym|park running trail)\b/i.test(scenePromptText) &&
            !isWatchScenePhoto));
      const isMacroScenePhoto =
        /\b(extreme\s+100mm|super\s+macro|macro\s+close-up|filling\s+9[05]%)\b/i.test(scenePromptText);
      const isProductScenePhoto =
        action === "submit_scene" &&
        !isHumanScenePhoto &&
        !isWatchScenePhoto &&
        !isMacroScenePhoto;
      const isWatchHeroScene =
        action === "submit_scene" &&
        isWatchScenePhoto &&
        !isMacroScenePhoto &&
        !rawSceneRole.startsWith("person") &&
        !/\b(wrist|hand|hands|arm|person|man|woman|model wearing|worn)\b/i.test(scenePromptText);

      const isTechHardwareScenePhoto =
        isProductScenePhoto &&
        (rawSceneCat === "audio" ||
          rawSceneCat === "tech" ||
          rawSceneCat === "vr" ||
          /\b(fone|fones|earbud|earbuds|earhook|earphone|earphones|airpod|headphone|bluetooth|tws|mouse|teclado|carregador|powerbank|camera|microfone|speaker|headset|vr)\b/i.test(
            `${safeNameForDetection} ${scenePromptText}`
          ));

      const isSecondProductScenePhoto =
        isProductScenePhoto &&
        (rawSceneRole === "product_kinetic_2" ||
          rawSceneRole === "product_showcase" ||
          /\bSCENE\s*3\b|SECOND\s+CINEMATIC/i.test(scenePromptText));

      const sceneCtx = detectClipContext(body, scenePromptText);
      const nicheKey = isTechHardwareScenePhoto ? "tech" : nicheKeyFromCtx(sceneCtx);
      const dryOnly = body.apenasAmbienteSeco === true || body.dryOnly === true || nicheKey === "tech";
      const wantsEpic = action === "submit_scene" && body.epicSet !== false && body.epicScene !== false;
      const epicSet = wantsEpic && (isProductScenePhoto || isWatchHeroScene) ? buildEpicNicheSet(nicheKey, dryOnly) : "";
      // BLINDAGEM TOTAL: superfícies limpas por padrão (só preserva rótulo se keepBrandOnProduct === true)
      const debrand = body.keepBrandOnProduct !== true;

      let cleanedScenePrompt =
        !isWatchScenePhoto && scenePromptText
          ? sanitizeLiteralLetterMarkings(scenePromptText)
          : scenePromptText;

      if (isProductScenePhoto && cleanedScenePrompt) {
        cleanedScenePrompt = sanitizeProductScenePrompt(cleanedScenePrompt, isSecondProductScenePhoto, isTechHardwareScenePhoto);
      }
      if (epicSet && cleanedScenePrompt) {
        cleanedScenePrompt = neutralizePlainBackground(cleanedScenePrompt);
      }

      let finalScenePrompt =
        cleanedScenePrompt || "Ultra-realistic 9:16 vertical commercial studio product photograph";

      const isCleanV42Scene = String(body.promptMode || "").toLowerCase() === "clean_v42";
      const isHandheldDualRefAfter =
        rawSceneRole === "person_action_2" &&
        resolvedImageList.length >= 2 &&
        !isWatchScenePhoto &&
        !["beauty", "perfume", "audio", "women_fashion", "fashion", "sunglasses", "footwear", "vr"].includes(rawSceneCat);
      const hasSoloLock = /SOLO (?:CENTERPIECE STAGE LOCK|PRODUCT HERO SHOT|HARDWARE HERO SHOT|WATCH HERO SHOT)/i.test(cleanedScenePrompt || "");
      const promptHasEpic = /\b(sparks?|pedestal|droplets?|light\s+beams?|volumetric)\b/i.test(cleanedScenePrompt || "");
      let epicApplied = false;

      if (isHumanScenePhoto && cleanedScenePrompt && !/unobstructed full-bleed camera lens/i.test(cleanedScenePrompt)) {
        const frontalTwoHandLock =
          isHandheldDualRefAfter && !/symmetrical/i.test(cleanedScenePrompt)
            ? " Symmetrical straight-on frontal pose facing the camera, other equipment stored neatly in the softly blurred background, left hand supporting the left side and right hand supporting the right side of the single product from Reference Image 2, centered at chest height, front facing the camera."
            : "";
        finalScenePrompt = `${cleanedScenePrompt}${frontalTwoHandLock} ${OPEN_LENS_TRACKING_CLAUSE}.`;
      } else if (isProductScenePhoto && cleanedScenePrompt && !isCleanV42Scene && !hasSoloLock) {
        const lock = debrand ? PRODUCT_SCENE_CENTERPIECE_LOCK_DEBRAND : PRODUCT_SCENE_CENTERPIECE_LOCK;
        finalScenePrompt = isTechHardwareScenePhoto
          ? `${buildTechSoloPrefix(epicSet)} ${cleanedScenePrompt}`
          : `${buildProductSoloPrefix(epicSet)} ${cleanedScenePrompt} ${lock}`;
        epicApplied = Boolean(epicSet);
      } else if (isWatchHeroScene && !hasSoloLock) {
        finalScenePrompt = `${buildWatchSoloPrefix(epicSet)} ${cleanedScenePrompt || ""}`.trim();
        epicApplied = Boolean(epicSet);
      }

      if (!epicApplied && epicSet && !promptHasEpic) {
        finalScenePrompt = `${finalScenePrompt} Cinematic set: ${epicSet}.`;
        epicApplied = true;
      }

      // TRAVA ANATÔMICA + BLINDAGEM ANTI-MARCA + ANTI-TEXTO DISTORCIDO (todas as cenas e ângulos)
      finalScenePrompt = `${finalScenePrompt} ${PRODUCT_GEOMETRY_LOCK}`;
      if (isWatchScenePhoto) finalScenePrompt = `${finalScenePrompt} ${WATCH_GEOMETRY_DETAIL_LOCK}`;
      if (debrand) finalScenePrompt = `${finalScenePrompt} ${isWatchScenePhoto ? WATCH_DEBRAND_CLAUSE : PRODUCT_DEBRAND_CLAUSE}`;
      finalScenePrompt = `${finalScenePrompt} Surface finish: ${antiTextClause(isWatchScenePhoto, debrand)}.`;
      finalScenePrompt = finalScenePrompt.replace(/\s{2,}/g, " ").trim();

      sceneMeta = {
        niche: nicheKey,
        epicSetApplied: epicApplied || (Boolean(epicSet) && promptHasEpic),
        geometryLock: true,
        debranded: debrand,
        antiText: true,
      };

      let inputPayload;

      if (usedEndpoint === "fal-ai/nano-banana/edit" && resolvedImageList.length > 0) {
        inputPayload = {
          prompt: finalScenePrompt,
          image_urls: resolvedImageList,
          aspect_ratio: "9:16",
          num_images: 1,
          output_format: outFmt,
        };
      } else if (usedEndpoint === "fal-ai/flux-pro/kontext" && resolvedImageUrl) {
        inputPayload = {
          prompt: finalScenePrompt,
          image_url: resolvedImageUrl,
          aspect_ratio: "9:16",
          num_images: 1,
        };
      } else {
        inputPayload = {
          prompt: finalScenePrompt,
          image_size: "portrait_16_9",
          num_images: 1,
          enable_safety_checker: false,
          ...(resolvedImageUrl ? { image_url: resolvedImageUrl } : {}),
        };
      }
      upstream = await falFetch(usedEndpoint, falKey, "POST", inputPayload);
    } else if (action === "describe_product") {
      const engIdx = Number(body.engineIndex || 0);
      const defaultVisionPrompt =
        "Analyze the exact physical product in this image (read product type and weight/volume printed on the label). Return ONLY valid JSON with three keys in Brazilian Portuguese (no markdown, no code fences, no extra text): " +
        '{"product_name": "nome comercial curto e claro em português com tipo de produto e peso/volume se visível (2 a 6 palavras, ex: Creatina 300g). NUNCA inclua marcas registradas (Invicta, Rolex, Casio, Apple, Samsung, JBL, Nike, Adidas, Dior etc.) — use o nome genérico da categoria, ex: relógio cronógrafo, fone Bluetooth, tênis, perfume", ' +
        '"visual_description": "descrição física fiel em português do formato, cores, tampa, acabamento e detalhes do produto em até 140 caracteres, sem citar marcas registradas nem textos/logotipos impressos", ' +
        '"macro_detail": "3 a 6 palavras em português do melhor detalhe para foto macro 100mm, ex: tampa e acabamento"}';
      // Qualquer prompt (inclusive roteiro PT-BR enviado pelo front) recebe a regra anti-marca
      const visionPrompt = `${promptText || defaultVisionPrompt}\n\n${ROTEIRO_REGRAS_PT}`;

      if (engIdx === 0) {
        usedEndpoint = "fal-ai/any-llm/vision";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          model: "google/gemini-2.5-flash",
          image_urls: [resolvedImageUrl],
          prompt: visionPrompt,
          max_tokens: 350,
        });
        if (!upstream || !upstream.ok) {
          upstream = await falFetch(usedEndpoint, falKey, "POST", {
            model: "google/gemini-2.5-flash",
            image_url: resolvedImageUrl,
            prompt: visionPrompt,
            max_tokens: 350,
          });
        }
      } else if (engIdx === 1) {
        usedEndpoint = "fal-ai/any-llm/vision";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          model: "openai/gpt-4o-mini",
          image_urls: [resolvedImageUrl],
          prompt: visionPrompt,
          max_tokens: 350,
        });
        if (!upstream || !upstream.ok) {
          upstream = await falFetch(usedEndpoint, falKey, "POST", {
            model: "openai/gpt-4o-mini",
            image_url: resolvedImageUrl,
            prompt: visionPrompt,
            max_tokens: 350,
          });
        }
      } else if (engIdx === 2) {
        usedEndpoint = "fal-ai/any-llm/vision";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          model: "google/gemini-2.0-flash-001",
          image_urls: [resolvedImageUrl],
          prompt: visionPrompt,
          max_tokens: 350,
        });
      } else {
        usedEndpoint = "fal-ai/florence-2-large/detailed-caption";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          image_url: resolvedImageUrl,
        });
      }
    } else if (action === "submit_clip") {
      // 1) Costura: último frame do clipe anterior, ou imagem-base (stitchMode "reanchor")
      const stitch = await resolveClipSourceImage(body, falKey, resolvedImageUrl);
      if (!stitch.imageUrl) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Imagem inicial ausente");
        return jsonResponse({
          error: "Envie a imagem da cena (ou o clipe anterior) para gerar o vídeo.",
          refunded: creditCost > 0,
        }, 400);
      }

      // 2) Prompt com trava anatômica + enquadramento seguro + blindagem anti-texto/anti-marca
      const ctx = detectClipContext(body, promptText);
      ctx.epic = body.epicSet !== false && body.epicScene !== false;
      ctx.debrand = body.keepBrandOnProduct !== true;

      const { prompt: clipPrompt, negative: clipNegative } = buildEconomicClipPrompt(
        ctx,
        body,
        stitch.cutIndex,
        stitch.isContinuation
      );

      if (body.usePromptDatabase === true || body.nomeProduto || body.productName || body.modeloPreferido || body.conversionModel) {
        try {
          const selecao = selecionarMelhorPrompt(extractProductSelectionParams(body, clipPlan.clipSeconds));
          promptMeta = sanitizeScriptFieldsDeep({
            idPromptUsado: selecao.idPromptUsado,
            assinaturaUnica: selecao.assinaturaUnica,
            modoSelecao: selecao.modoSelecao,
            categoriaDetectada: selecao.categoriaDetectada,
            modeloId: selecao.modeloId,
            modeloNome: selecao.modeloNome,
            estiloVisual: selecao.estiloVisual,
            duracaoCalibrada: selecao.duracaoCalibrada,
            previewVideo: selecao.previewVideo,
            trilhaRecomendada: selecao.trilhaRecomendada,
          }, "", 0, deriveGenericNoun(body, "pt"));
        } catch (_) {}
      }

      const seed = resolveClipSeed(body, user.id);
      const requestedModel = resolveModelCandidate(body);

      // 3) Escada de custo com fallback automático
      const ladderResult = await submitClipWithLadder(runtimeCfg.ladder, falKey, {
        prompt: clipPrompt,
        negative: clipNegative,
        imageUrl: stitch.imageUrl,
        seed,
        body,
        cfg: runtimeCfg,
      });
      upstream = ladderResult.upstream;
      const usedModel = ladderResult.model;
      usedEndpoint = usedModel.endpoint;

      const actualSeconds =
        usedModel.family === "wan22"
          ? usedModel.clipSeconds
          : Number(ladderResult.step?.duration) || usedModel.clipSeconds;
      const actualPlan = planClip(totalVideoSeconds, runtimeCfg, usedModel, body, actualSeconds);

      clipMeta = {
        videoTier: runtimeCfg.videoTier,
        model: usedModel.endpoint,
        modelKey: usedModel.key,
        label: usedModel.label,
        primaryModel: runtimeCfg.ladder[0].endpoint,
        fallbackUsed: ladderResult.ladderIndex > 0,
        ladder: runtimeCfg.ladder.map((m) => m.key),
        attempts: ladderResult.attempts,
        ...(requestedModel && requestedModel !== usedModel.endpoint ? { requestedModelIgnored: requestedModel } : {}),
        requestedDuration: ladderResult.step?.duration ?? null,
        minimalPayload: Boolean(ladderResult.step?.minimal),
        resolution: usedModel.family === "minimax" ? runtimeCfg.minimaxResolution : runtimeCfg.resolution,
        clipSeconds: actualPlan.clipSeconds,
        frames: actualPlan.frames,
        clipsNeeded: actualPlan.clipsNeeded,
        totalVideoSeconds,
        estPerClipUsd: actualPlan.perClipUsd,
        estPerClipBrl: actualPlan.perClipBrl,
        estClipsTotalUsd: actualPlan.totalClipsUsd,
        estClipsTotalBrl: actualPlan.totalClipsBrl,
        estVideoTotalBrl: actualPlan.estVideoBrl,
        videoBudgetBrl: actualPlan.budgetBrl,
        withinBudget: actualPlan.fits,
        enforceBudget: runtimeCfg.enforceBudget,
        stitchSource: stitch.source,
        stitchFrameUrl: stitch.source === "last_frame_extracted" ? stitch.imageUrl : undefined,
        cutIndex: stitch.cutIndex,
        geometryLock: true,
        safeFraming: true,
        debranded: ctx.debrand,
        antiText: true,
        epicMotion: ctx.epic,
        seed,
        prompt: clipPrompt,
      };
    } else if (action === "submit_music") {
      const engIdx = Number(body.engineIndex || 0);
      const opcoes = extractProductSelectionParams(body, 6);
      const selecaoTrilha = selecionarMelhorTrilha({
        nomeProduto: opcoes.nomeProduto,
        detalhesProduto: opcoes.detalhesProduto,
        categoriaForcada: opcoes.categoriaForcada,
        modeloId: opcoes.modeloPreferido && Number(opcoes.modeloPreferido) >= 1 ? Number(opcoes.modeloPreferido) : null,
        trilhaPreferida: opcoes.trilhaPreferida,
        arquivosJaUsados: opcoes.arquivosTrilhaJaUsados,
      });
      trilhaMeta = selecaoTrilha;

      const usarPromptDoBanco =
        body.useMusicDatabase !== false &&
        (Boolean(body.trilhaPreferida || body.soundtrackStyle || body.nomeProduto || body.productName) ||
          !promptText ||
          promptText.toLowerCase().includes("upbeat energetic commercial background track"));

      const finalMusicPrompt = usarPromptDoBanco ? selecaoTrilha.lyriaPrompt : promptText;
      const finalMusicNegative = String(
        body.musicNegativePrompt || selecaoTrilha.lyriaNegativePrompt || ""
      ).slice(0, 400);
      const duration = Math.min(45, Math.max(8, Number(body.duration || 15)));

      if (engIdx === 1) {
        usedEndpoint = "fal-ai/stable-audio";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          prompt: finalMusicPrompt,
          seconds_total: duration,
        });
      } else {
        usedEndpoint = "fal-ai/lyria2";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          prompt: finalMusicPrompt,
          ...(finalMusicNegative ? { negative_prompt: finalMusicNegative } : {}),
        });
      }
    } else if (action === "clone_voice") {
      usedEndpoint = "fal-ai/minimax/voice-clone";
      const rawAudioUrl = String(body.audio_url || body.audioUrl || "").trim();
      const rawAudioB64 = String(body.audioBase64 || "").trim();
      const audioMime = String(body.mimeType || "audio/wav").trim();
      const audioDataUrl = rawAudioUrl || (rawAudioB64 ? `data:${audioMime};base64,${rawAudioB64}` : "");
      if (!audioDataUrl) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Áudio de referência ausente");
        return jsonResponse({ error: "Envie um áudio de referência para clonar a voz." }, 400);
      }
      upstream = await falFetch(usedEndpoint, falKey, "POST", {
        audio_url: audioDataUrl,
        need_noise_reduction: true,
        need_volume_normalization: true,
      });
    } else if (action === "submit_tts") {
      // BLINDAGEM ANTI-MARCA: Invicta/Rolex/Apple/Nike... → "este relógio cronógrafo", "este fone Bluetooth"...
      const ttsNoun = deriveGenericNoun(body, "pt", String(body.text || ""));
      const brandScan = sanitizeTrademarks(String(body.text || ""), "pt", { fallbackNoun: ttsNoun });
      const textClean = expandPtBrUnitsForSpeech(brandScan.text).slice(0, 800);
      if (!textClean) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Texto vazio após remover marcas");
        return jsonResponse({
          error: "O roteiro ficou vazio após remover marcas registradas. Descreva o produto com termos genéricos.",
          refunded: creditCost > 0,
        }, 400);
      }
      ttsMeta = { narrationText: textClean, brandsRemoved: brandScan.removed, genericNoun: ttsNoun };

      const voiceIdRaw = String(body.voiceId || body.voice || "").trim();
      const customVoiceId = String(body.customVoiceId || "").trim();
      const gender = String(body.gender || "male").toLowerCase();
      const engIdx = Number(body.engineIndex || 0);
      const reqSpeed = Number(body.speed || 1.14);

      const ELEVEN_MAP = {
        roger: "Roger", brian: "Brian", charlie: "Charlie", liam: "Liam",
        will: "Will", eric: "Eric", chris: "Chris", callum: "Callum",
        daniel: "Daniel", george: "George", bill: "Bill",
        aria: "Aria", jessica: "Jessica", sarah: "Sarah", laura: "Laura",
        alice: "Alice", matilda: "Matilda", lily: "Lily", rachel: "Sarah",
        charlotte: "Charlotte",
      };
      const MINIMAX_MAP = {
        m25_mm_grave: "Deep_Voice_Man",
        m26_mm_casual: "Casual_Guy",
        m27_mm_determinado: "Determined_Man",
        m28_mm_elegante: "Elegant_Man",
        m29_mm_imponente: "Imposing_Manner",
        m30_mm_jovem: "Decent_Boy",
        f25_mm_vibrante: "Lively_Girl",
        f26_mm_confiante: "Calm_Woman",
        f27_mm_elegante: "Wise_Woman",
        f28_mm_inspiradora: "Inspirational_girl",
        f29_mm_exuberante: "Exuberant_Girl",
        f30_mm_doce: "Sweet_Girl_2",
      };

      const isMiniMaxChoice = Boolean(customVoiceId) || Boolean(MINIMAX_MAP[voiceIdRaw]);
      let elevenVoice = gender === "female" ? "Aria" : "Roger";
      for (const [k, v] of Object.entries(ELEVEN_MAP)) {
        if (voiceIdRaw.toLowerCase().includes(k)) {
          elevenVoice = v;
          break;
        }
      }
      const miniVoice =
        customVoiceId ||
        MINIMAX_MAP[voiceIdRaw] ||
        (gender === "female" ? "Lively_Girl" : "Deep_Voice_Man");
      const kokoroVoice = gender === "female" ? "pf_dora" : "pm_alex";

      if ((engIdx === 0 && isMiniMaxChoice) || (engIdx === 1 && !isMiniMaxChoice)) {
        usedEndpoint = "fal-ai/minimax/speech-02-hd";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          text: textClean,
          voice_setting: {
            voice_id: miniVoice,
            speed: Math.min(1.5, Math.max(0.7, reqSpeed)),
            vol: 1,
            pitch: 0,
          },
          language_boost: "Portuguese",
        });
      } else if (engIdx === 0 || (engIdx === 1 && isMiniMaxChoice)) {
        usedEndpoint = "fal-ai/elevenlabs/tts/multilingual-v2";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          text: textClean,
          voice: elevenVoice,
          stability: 0.5,
          similarity_boost: 0.75,
          speed: Math.min(1.2, Math.max(0.7, reqSpeed)),
        });
      } else {
        usedEndpoint = "fal-ai/kokoro/brazilian-portuguese";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          prompt: textClean,
          voice: kokoroVoice,
          speed: Math.min(1.35, Math.max(0.75, reqSpeed)),
        });
      }
    } else if (action === "transcribe_words") {
      usedEndpoint = "fal-ai/whisper";
      const audioUrl = String(body.audio_url || body.audioUrl || "").trim();
      if (!audioUrl) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Áudio ausente para legendas");
        return jsonResponse({ error: "Áudio não encontrado para gerar legendas." }, 400);
      }
      upstream = await falFetch(usedEndpoint, falKey, "POST", {
        audio_url: audioUrl,
        task: "transcribe",
        language: "pt",
        chunk_level: "word",
        version: "3",
      });
    } else if (action === "remove_bg") {
      const engIdx = Number(body.engineIndex || 0);
      if (engIdx === 1) {
        usedEndpoint = "fal-ai/birefnet/v2";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          image_url: resolvedImageUrl,
          output_format: "png",
        });
      } else if (engIdx >= 2) {
        usedEndpoint = "fal-ai/bria/background/remove";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          image_url: resolvedImageUrl,
        });
      } else {
        usedEndpoint = "fal-ai/birefnet";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          image_url: resolvedImageUrl,
          output_format: "png",
        });
      }
    } else {
      if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Ação desconhecida");
      return jsonResponse({ error: "Ação de geração não reconhecida." }, 400);
    }

    if (!upstream || !upstream.ok) {
      const errMsg = formatFalError(upstream?.data, "Falha ao iniciar geração na IA.");
      if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, errMsg);
      return jsonResponse({
        error: errMsg,
        ...(clipMeta ? { clipMeta } : {}),
        ...(typeof debit.newBalance === "number" ? { credits: debit.newBalance + creditCost } : {}),
        refunded: creditCost > 0,
      }, 502);
    }

    const upData = upstream.data || {};
    const statusUrl =
      normalizeFalQueueUrl(upData.status_url || upData.statusUrl) ||
      buildQueueUrlFromRequestId(usedEndpoint, upData.request_id || upData.requestId);

    const responseUrl =
      normalizeFalQueueUrl(upData.response_url || upData.responseUrl) ||
      (statusUrl ? statusUrl.replace(/\/status\/?$/, "") : "");

    const directMedia = extractMediaUrls(upData);

    return jsonResponse({
      ...upData,
      engine: usedEndpoint,
      statusUrl,
      responseUrl,
      ...(directMedia.imageUrl ? { imageUrl: directMedia.imageUrl, image_url: directMedia.imageUrl } : {}),
      ...(directMedia.videoUrl ? { videoUrl: directMedia.videoUrl, video_url: directMedia.videoUrl } : {}),
      ...(directMedia.audioUrl ? { audioUrl: directMedia.audioUrl, audio_url: directMedia.audioUrl } : {}),
      ...(directMedia.url ? { url: directMedia.url } : {}),
      ...(promptMeta ? { promptMeta } : {}),
      ...(trilhaMeta ? { trilhaMeta } : {}),
      ...(sceneMeta ? { sceneMeta } : {}),
      ...(ttsMeta ? { ttsMeta, narrationText: ttsMeta.narrationText } : {}),
      ...(clipMeta ? { clipMeta, clipSeconds: clipMeta.clipSeconds } : {}),
      ...(typeof debit.newBalance === "number" ? { credits: debit.newBalance } : {}),
      charged: creditCost,
    });
  } catch (err) {
    return jsonResponse({ error: "Erro no servidor de geração: " + (err?.message || "erro interno") }, 500);
  }
}
