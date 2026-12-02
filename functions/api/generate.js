import {
  selecionarMelhorPrompt,
  selecionarMelhorTrilha,
  gerarPacoteMultiContas,
  listarOpcoesInterface,
  NEGATIVE_PROMPT_PADRAO,
} from "./prompts-database.js";

const FAL_QUEUE_BASE = "https://queue.fal.run";
const FAL_SYNC_BASE = "https://fal.run";

// ============================================================================
// MOTORES DE CENA (FIDELIDADE MÁXIMA)
// Principal: Nano Banana 2.1 Edit → fallback automático: Nano Banana Edit
// Override do principal: env SCENE_EDIT_ENDPOINT
// ============================================================================
const SCENE_MODEL_EDIT_PRIMARY = "google/nano-banana-2.1/edit";
const SCENE_MODEL_EDIT_FALLBACK = "fal-ai/nano-banana/edit";
const DEFAULT_SCENE_MODEL_T2I = "fal-ai/flux-pro/v1.1";

const ALLOWED_SCENE_MODELS = new Set([
  SCENE_MODEL_EDIT_PRIMARY,
  SCENE_MODEL_EDIT_FALLBACK,
  "fal-ai/nano-banana",
  "fal-ai/flux-pro/v1.1",
  "fal-ai/flux-pro/kontext",
  "fal-ai/flux/dev",
  "fal-ai/flux/schnell",
]);

function isNanoBananaEdit(endpoint) {
  const e = String(endpoint || "");
  return /nano-banana/i.test(e) && /\/edit$/i.test(e);
}

// ============================================================================
// MOTORES DE VÍDEO TOPO DE LINHA
// VIDEO_ENGINE = motor principal (override: env VIDEO_ENGINE)
// Cadeia de fallback: principal → outro premium → Wan 2.2 A14B (sempre por último)
// Endpoints sobrescrevíveis: env VIDEO_ENDPOINT_H3_MAX / VIDEO_ENDPOINT_SEEDANCE / VIDEO_ENDPOINT_WAN
// ============================================================================
const VIDEO_ENGINE = "h3-max";

const CLIP_MODEL_WAN22_A14B = "fal-ai/wan/v2.2-a14b/image-to-video";

const VIDEO_ENGINES = {
  "h3-max": {
    key: "h3-max",
    endpoint: "minimax/h3-max/image-to-video",
    label: "MiniMax H3 Max",
    kind: "minimax",
    clipSeconds: 6,
    duration: "6",
    resolution: "768P",
    credits: 3,
  },
  "seedance-2.5": {
    key: "seedance-2.5",
    endpoint: "bytedance/seedance-2.5/us/reference-to-video",
    label: "Seedance 2.5 (Reference)",
    kind: "seedance",
    clipSeconds: 6,
    duration: "6",
    resolution: "720p",
    credits: 3,
  },
  "wan-2.2": {
    key: "wan-2.2",
    endpoint: CLIP_MODEL_WAN22_A14B,
    label: "Wan 2.2 A14B",
    kind: "wan",
    clipSeconds: 5,
    duration: null,
    resolution: "480p",
    credits: 3,
  },
};

const PREMIUM_ENGINE_ORDER = ["h3-max", "seedance-2.5"];
const FALLBACK_ENGINE_KEY = "wan-2.2";

// Custos estimados em USD por clipe (AJUSTE com a tabela real da fal.ai via env FAL_CLIP_COSTS_JSON)
// ex: {"h3-max":0.30,"seedance-2.5":0.45,"wan-2.2":0.15}
const CLIP_COST_USD_DEFAULT = {
  "h3-max": 0.3,
  "seedance-2.5": 0.45,
  "wan-2.2": 0.15,
};

// TETOS POR VÍDEO COMPLETO (informativos; só bloqueiam se CLIP_ENFORCE_BUDGET=true)
const BUDGET_BRL_10S = 2.77;
const BUDGET_BRL_30S = 5.5;
const CLIP_ENFORCE_BUDGET = false;
const NON_CLIP_RESERVE_USD = 0.05;
const USD_TO_BRL_DEFAULT = 5.47;

// Wan 2.2 A14B: 81 frames @ 16 fps ≈ 5s
const WAN22_FPS = 16;
const WAN22_FRAMES = 81;
const WAN22_RESOLUTION_DEFAULT = "480p"; // override: env WAN22_RESOLUTION (480p | 580p | 720p)

// ============================================================================
// TRAVAS DE FIDELIDADE (geometria do produto idêntica em TODOS os cortes)
// ============================================================================
const PRODUCT_GEOMETRY_LOCK =
  "Exact same product geometry, case shape, bezel, dial layout and strap as the reference image — zero redesign, zero model substitution.";

const WATCH_GEOMETRY_DETAIL_LOCK =
  "The watch keeps its exact case outline (an octagonal case stays octagonal, a round case stays round), the same bezel and every bezel screw in the same position, the same number and position of chronograph subdials, the same hands, indices, crown, pushers, dial color and bracelet links as the reference, with identical proportions.";

const WATCH_DEBRAND_CLAUSE =
  "Only the brand logos and brand names are erased from the dial, bezel, case and strap, replaced by the same clean surface material and color — no random letters, no gibberish text, no misspelled words. Indices, hands, screws, subdials and subdial markings stay exactly as in the reference.";

const PRODUCT_DEBRAND_CLAUSE =
  "Only brand names, logos and wordmarks are erased from the product surface, replaced by the same clean surface material and color — no random letters, no gibberish text, no misspelled words. The exact shape, proportions, colors, materials and label layout stay identical to the reference.";

const ANGLE_FIDELITY_LOCK =
  "NEW CAMERA ANGLE ONLY: the product itself is untouched — same geometry, proportions, colors, dial, subdials, hands, screws, materials and finish as Reference Image 1; only the viewpoint changes, the product fully visible with clear margins on every side.";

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
// marca+modelo → termo genérico; marca de moda/luxo sozinha → removida
// Modelos soltos (Zeus, Magnum/Magnun, Bolt, Pro Diver...) também bloqueados
// NUNCA duplica demonstrativos ("esse relógio", nunca "esse este relógio")
// Extras via env BRAND_BLOCKLIST_EXTRA="Marca1,Marca2"
// ============================================================================
const TRADEMARK_RULES_BASE = [
  // ---- Relógios ----
  { brand: "invicta", models: "zeus|bolt|magnu[mn]|pro[\\s-]*diver|reserve|subaqua|venom|speedway|russian\\s+diver|excursion|aviator|specialty|lupah|coalition\\s+forces|s1\\s+rally|grand\\s+diver|marvel|dc\\s+comics", pt: "relógio", en: "watch", bare: true },
  // Modelos Invicta soltos (sem a marca na frente)
  { brand: "zeus|magnu[mn]|pro[\\s-]*diver|subaqua|lupah", models: "zeus|magnu[mn]|bolt|pro[\\s-]*diver|tria", pt: "relógio", en: "watch", bare: true },
  // "Bolt" só com inicial maiúscula (evita apagar "bolts/parafusos" em prompts em inglês)
  { brand: "Bolt|BOLT", models: "[Zz]eus|ZEUS|[Mm]agnu[mn]|MAGNU[MN]", pt: "relógio", en: "watch", bare: true, cs: true },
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
  { brand: "(?:apple\\s+)?airpods", models: "pro(?:\\s*\\d)?|max|\\d", pt: "fones sem fio", en: "wireless earbuds", bare: true },
  { brand: "(?:apple\\s+)?iphone(?:\\s*\\d+)?", models: "pro|max|plus|mini|se", pt: "celular", en: "smartphone", bare: true },
  { brand: "(?:apple\\s+)?ipad", models: "pro|air|mini", pt: "tablet", en: "tablet", bare: true },
  { brand: "(?:apple\\s+)?macbook", models: "pro|air", pt: "notebook", en: "laptop", bare: true },
  { brand: "apple", models: "", pt: "", en: "", bare: false },
  { brand: "(?:samsung\\s+)?galaxy\\s+watch(?:\\s*\\d+)?", models: "classic|ultra|active|pro", pt: "smartwatch", en: "smartwatch", bare: true },
  { brand: "(?:samsung\\s+)?galaxy\\s+buds(?:\\s*\\d+)?", models: "pro|live|fe|plus", pt: "fones sem fio", en: "wireless earbuds", bare: true },
  { brand: "samsung(?:\\s+galaxy)?", models: "", pt: "", en: "", bare: false },
  { brand: "jbl|bose|beats\\s+by\\s+dre|beats\\s+(?:studio|solo|fit|flex)|sony|xiaomi|huawei|garmin", models: "", pt: "", en: "", bare: false },
  // ---- Tênis ----
  { brand: "(?:nike\\s+)?air\\s+(?:max|force(?:\\s*1)?|jordan|zoom)(?:\\s*\\d+)?", models: "", pt: "tênis", en: "sneakers", bare: true },
  { brand: "nike\\s+dunk", models: "low|high", pt: "tênis", en: "sneakers", bare: true },
  { brand: "(?:adidas\\s+)?yeezy", models: "boost(?:\\s*\\d+)?", pt: "tênis", en: "sneakers", bare: true },
  { brand: "adidas", models: "superstar|samba|ultraboost|forum|campus|gazelle|stan\\s+smith", pt: "tênis", en: "sneakers", bare: false },
  { brand: "nike|puma|new\\s+balance|asics|mizuno|reebok|under\\s+armour", models: "", pt: "", en: "", bare: false },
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
  // ---- Moda / luxo (apenas remove) ----
  { brand: "gucci|louis\\s+vuitton|prada|versace|herm[eè]s|balenciaga|fendi|burberry|givenchy|michael\\s+kors|calvin\\s+klein|tommy\\s+hilfiger|polo\\s+ralph\\s+lauren|ralph\\s+lauren|hugo\\s+boss|emporio\\s+armani|armani\\s+exchange|armani|ray[\\s-]?ban|oakley|victoria[’']?s\\s+secret|lacoste|bvlgari|bulgari|tiffany\\s*&\\s*co\\.?|pandora|swarovski|montblanc|mont\\s+blanc", models: "", pt: "", en: "", bare: false },
];

// Demonstrativos (para impedir "esse este", "este esse", "this that"...)
const PT_DEMONSTRATIVES = "esse|essa|esses|essas|este|esta|estes|estas|aquele|aquela|aqueles|aquelas|isso|isto|aquilo";
const EN_DEMONSTRATIVES = "this|that|these|those";
const DEMONSTRATIVE_DUP_RE = new RegExp(
  `(?<![\\p{L}\\p{N}])(${PT_DEMONSTRATIVES}|${EN_DEMONSTRATIVES})(?:[\\s,]+(?:${PT_DEMONSTRATIVES}|${EN_DEMONSTRATIVES}))+(?![\\p{L}\\p{N}])`,
  "giu"
);

function collapseDuplicateDemonstratives(text) {
  return String(text || "").replace(DEMONSTRATIVE_DUP_RE, "$1");
}

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compileTrademarkRule(rule) {
  const modelsPart = rule.models ? `((?:[\\s-]+(?:${rule.models}))*)` : "()";
  const src = `(?<![\\p{L}\\p{N}])((?:d[aoe]s?|by|from|of|da\\s+marca|do\\s+modelo)\\s+)?(?:${rule.brand})${modelsPart}(?![\\p{L}\\p{N}])`;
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
  return getTrademarkRules().some((r) => new RegExp(r.src, r.cs ? "u" : "iu").test(s));
}

// true se o substantivo genérico (ex: "relógio") já aparece até 2 palavras antes da marca
// ("relógio cronógrafo Invicta" → não insere outro "relógio")
function nounAlreadyBefore(before, nouns) {
  return nouns.some((n) =>
    new RegExp(`(?<![\\p{L}])${escapeRegex(n)}(?:\\s+\\p{L}+){0,2}$`, "iu").test(before)
  );
}

function sanitizeTrademarks(input, lang = "pt") {
  let text = String(input ?? "");
  if (!text.trim()) return { text: "", removed: [] };
  const removed = [];
  text = text.replace(/[®™©]/g, "");

  for (const rule of getTrademarkRules()) {
    const re = new RegExp(rule.src, rule.cs ? "gu" : "giu");
    text = text.replace(re, (match, prep, models, offset, whole) => {
      removed.push(match.trim());
      const hasModel = Boolean(models && models.trim());
      const noun = hasModel || rule.bare ? (lang === "en" ? rule.en : rule.pt) || "" : "";
      if (!noun) return " ";
      const before = String(whole).slice(Math.max(0, offset - 60), offset).toLowerCase().replace(/\s+$/u, "");
      const nouns = [rule.pt, rule.en].filter(Boolean).map((n) => n.toLowerCase());
      if (nounAlreadyBefore(before, nouns)) return " ";
      return `${prep || ""}${noun}`;
    });
  }

  if (removed.length === 0) {
    return { text: collapseDuplicateDemonstratives(String(input ?? "").replace(/[®™©]/g, "")), removed };
  }

  text = text
    .replace(/\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    .replace(/([,;:])\s*(?=[,;:.!?])/g, "")
    .replace(/(?<!\p{L})(\p{L}+)(?:\s+\1)+(?!\p{L})/giu, "$1");

  text = collapseDuplicateDemonstratives(text)
    // "relógio relógio cronógrafo" / "relógio cronógrafo relógio" → um só substantivo
    .replace(/(?<!\p{L})(relógio|watch)(\s+\p{L}+)\s+\1(?!\p{L})/giu, "$1$2")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/^[\s,;:.-]+/, "")
    .replace(/(^|[.!?]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase())
    .trim();

  return { text, removed: [...new Set(removed)] };
}

// Limpa campos de roteiro/prompt vindos do banco de prompts (select_prompt)
const SCRIPT_KEY_RE = /(roteiro|script|narra|legenda|caption|hook|cta|fala|copy|titulo|title|nomeProduto|productName)/i;
const PROMPT_KEY_RE = /prompt/i;
const SKIP_KEY_RE = /(url|arquivo|mp3|mp4|preview|assinatura|negative|^id$|Id$)/i;

function sanitizeScriptFieldsDeep(value, key = "", depth = 0) {
  if (depth > 6 || value == null) return value;
  if (typeof value === "string") {
    if (!key || SKIP_KEY_RE.test(key)) return value;
    if (PROMPT_KEY_RE.test(key)) return sanitizeTrademarks(value, "en").text;
    if (SCRIPT_KEY_RE.test(key)) return sanitizeTrademarks(value, "pt").text;
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => sanitizeScriptFieldsDeep(v, key, depth + 1));
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = sanitizeScriptFieldsDeep(v, k, depth + 1);
    return out;
  }
  return value;
}

// ============================================================================
// DIREÇÃO CINEMATOGRÁFICA VIRAL (dinâmica, sem pausas, produto 100% rígido)
// ============================================================================
const CAMERA_MOVES_PRODUCT = [
  "Energetic commercial camera move: a fast, smooth lateral orbit from left to right around the product, bright metallic reflections and specular glints sweeping across its surfaces while the background parallax rushes past.",
  "A fluid macro 100mm push-in that glides confidently toward the product's most detailed surface, crisp highlights rolling across it, ending close while the whole product stays inside the frame.",
  "A dynamic low-angle crane-up reveal with a smooth speed ramp, light flares sliding across the product as the camera rises to eye level.",
  "A fast, smooth right-to-left orbit around the product with a subtle dutch tilt, flashes of light racing along its edges and reflections shifting across every polished surface.",
  "A punchy push-in that eases into a slow lateral slide, catching a bright reflection streak across the product at the peak of the move.",
  "A smooth fast arc from a three-quarter angle to the front of the product, rim light sweeping across its contours and sparkling highlights blooming on the metal and glass.",
];

const CAMERA_MOVES_HUMAN = [
  "The camera tracks energetically in front of the person at chest height with a fluid, confident push-in toward the product.",
  "The camera glides quickly sideways alongside the person in a smooth stabilized tracking move, keeping the person and the product centered.",
  "The camera makes a fluid fast push-in from a medium shot to a close shot of the product in the person's hands or on the wrist, the product staying fully inside the frame.",
];

const CLIP_FRAMING_LOCK =
  "The product stays fully inside the frame with clear margins on every side, never cut off at the edges.";
const CLIP_RIGIDITY_LOCK =
  "The product itself is perfectly rigid and unchanged: only the camera, the light and the reflections move.";
const CLIP_ENERGY_LOCK =
  "Continuous energetic motion from the first frame to the last frame — no pause, no freeze, no slow motion.";
// Motores sem negative_prompt (MiniMax / Seedance) recebem a proteção em forma afirmativa
const CLIP_POSITIVE_GUARD =
  "The product never deforms, morphs, melts, duplicates or changes design; no text overlays, no subtitles, no watermarks, no logos appear.";

const CLIP_NEG_BASE =
  "static image, still frame, frozen, freeze frame, pause, slow motion, no motion, slideshow, stutter, jitter, flicker, blurry, low quality, worst quality, jpeg artifacts, overexposed, oversaturated, color shift, subtitles, captions, text overlay, watermark, morphing, warping, melting, deformed, distorted, changing shape, duplicate product, extra objects, cropped product, product cut off at frame edge, scene cut, transition";
const CLIP_NEG_PRODUCT =
  "warped label, garbled text, changing logo, extra lid, stacked lids, bent container, stretched product, product spinning by itself, floating extra parts, different product model, redesigned product";
const CLIP_NEG_WATCH =
  "different watch model, round case replacing angular case, octagonal case turning round, redesigned bezel, missing bezel screws, missing subdials, extra subdials, changed dial layout, changed dial color, changed strap, model substitution, melting bracelet, watch spinning by itself";
const CLIP_NEG_HUMAN =
  "deformed hands, extra fingers, fused fingers, missing fingers, extra limbs, distorted face, face morphing, identity change, walking backwards, crowd in background, dropping the product";
const CLIP_NEG_DEBRAND = "brand logo, brand name, wordmark, lettering on product, gibberish text, random letters";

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
  "FIDELITY LOCK: exact original shape, proportions, cap/lid color and label layout identical to Reference Image 1, with only the brand names, logos and wordmarks erased as clean unbranded surfaces of the same material and color (no random letters); sharp focus on the product, soft even key light with a gentle rim light.";

const ACTION_CREDIT_COSTS = {
  get_options: 0,
  select_prompt: 0,
  sanitize_script: 0,
  submit_scene: 1,
  generate_angle: 1,
  describe_product: 0,
  submit_clip: 3,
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
  submit_scene: "Geração de cena visual 9:16 ultra-fiel",
  generate_angle: "Geração de ângulo 3D fiel do produto",
  describe_product: "Descrição visual automática do produto",
  submit_clip: "Geração de clipe de vídeo cinematográfico viral",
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
  return fallback;
}

// ============================================================================
// CONFIGURAÇÃO EM TEMPO DE EXECUÇÃO (motores, custos, orçamento)
// ============================================================================
function clampNum(raw, min, max, fallback) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function getClipCostTable(env, engines) {
  const table = { ...CLIP_COST_USD_DEFAULT };
  try {
    const overrides = JSON.parse(env?.FAL_CLIP_COSTS_JSON || "{}");
    for (const [k, v] of Object.entries(overrides || {})) {
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0) continue;
      if (Object.prototype.hasOwnProperty.call(table, k)) {
        table[k] = n;
        continue;
      }
      // aceita também a chave pelo endpoint
      const byEndpoint = Object.values(engines).find((e) => e.endpoint === k);
      if (byEndpoint) table[byEndpoint.key] = n;
    }
  } catch (_) {}
  return table;
}

function getClipCreditTable(env, engines) {
  const table = {};
  for (const e of Object.values(engines)) table[e.key] = e.credits;
  try {
    const overrides = JSON.parse(env?.CLIP_CREDITS_JSON || "{}");
    for (const [k, v] of Object.entries(overrides || {})) {
      const n = Math.floor(Number(v));
      if (Object.prototype.hasOwnProperty.call(table, k) && Number.isFinite(n) && n >= 0) table[k] = n;
    }
  } catch (_) {}
  return table;
}

function buildEngineTable(env) {
  const wanRes = String(env?.WAN22_RESOLUTION || "").trim().toLowerCase();
  const pick = (v, fb) => {
    const s = String(v || "").trim().replace(/^\/+/, "");
    return s || fb;
  };
  return {
    "h3-max": {
      ...VIDEO_ENGINES["h3-max"],
      endpoint: pick(env?.VIDEO_ENDPOINT_H3_MAX, VIDEO_ENGINES["h3-max"].endpoint),
    },
    "seedance-2.5": {
      ...VIDEO_ENGINES["seedance-2.5"],
      endpoint: pick(env?.VIDEO_ENDPOINT_SEEDANCE, VIDEO_ENGINES["seedance-2.5"].endpoint),
    },
    "wan-2.2": {
      ...VIDEO_ENGINES["wan-2.2"],
      endpoint: pick(env?.VIDEO_ENDPOINT_WAN, VIDEO_ENGINES["wan-2.2"].endpoint),
      resolution: ["480p", "580p", "720p"].includes(wanRes) ? wanRes : WAN22_RESOLUTION_DEFAULT,
    },
  };
}

function getRuntimeConfig(env) {
  const num = (v, fb) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : fb;
  };
  const enforceRaw = String(env?.CLIP_ENFORCE_BUDGET ?? "").trim().toLowerCase();
  const envEngine = String(env?.VIDEO_ENGINE || "").trim().toLowerCase();
  const premiumFallbackRaw = String(env?.VIDEO_PREMIUM_FALLBACK ?? "").trim().toLowerCase();
  const engines = buildEngineTable(env);
  return {
    usdToBrl: num(env?.USD_TO_BRL, USD_TO_BRL_DEFAULT),
    budgetBrl10s: num(env?.BUDGET_BRL_10S, BUDGET_BRL_10S),
    budgetBrl30s: num(env?.BUDGET_BRL_30S, BUDGET_BRL_30S),
    enforceBudget: enforceRaw ? enforceRaw === "true" || enforceRaw === "1" : CLIP_ENFORCE_BUDGET,
    videoEngine: engines[envEngine] ? envEngine : VIDEO_ENGINE,
    premiumFallback: premiumFallbackRaw ? !(premiumFallbackRaw === "false" || premiumFallbackRaw === "0") : true,
    engines,
    sceneEditEndpoint: String(env?.SCENE_EDIT_ENDPOINT || "").trim().replace(/^\/+/, "") || SCENE_MODEL_EDIT_PRIMARY,
    costTable: getClipCostTable(env, engines),
    creditTable: getClipCreditTable(env, engines),
  };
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

function planClip(engineKey, totalSeconds, cfg) {
  const r2 = (n) => Math.round(n * 100) / 100;
  const r4 = (n) => Math.round(n * 10000) / 10000;
  const eng = cfg.engines[engineKey] || cfg.engines[FALLBACK_ENGINE_KEY];
  const perClipUsd = Number(cfg.costTable[eng.key] ?? CLIP_COST_USD_DEFAULT[eng.key] ?? 0.15);
  const clipsNeeded = Math.max(1, Math.ceil(totalSeconds / eng.clipSeconds - 0.01));
  const clipsUsd = perClipUsd * clipsNeeded;
  const videoUsd = clipsUsd + NON_CLIP_RESERVE_USD;
  const videoBrl = videoUsd * cfg.usdToBrl;
  const budgetBrl = budgetBrlForSeconds(totalSeconds, cfg);
  return {
    engineKey: eng.key,
    model: eng.endpoint,
    label: eng.label,
    kind: eng.kind,
    resolution: eng.resolution,
    frames: eng.kind === "wan" ? WAN22_FRAMES : null,
    clipSeconds: eng.clipSeconds,
    clipsNeeded,
    credits: cfg.creditTable[eng.key] ?? 3,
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

// Motor pedido pelo front (videoEngine explícito; "model" só seleciona premium)
function resolveVideoEngineKey(body, cfg) {
  const explicit = String(body?.videoEngine ?? body?.clipEngine ?? body?.engineKey ?? "").trim().toLowerCase();
  if (explicit) {
    if (cfg.engines[explicit]) return explicit;
    if (/seedance/.test(explicit)) return "seedance-2.5";
    if (/h3|minimax|hailuo/.test(explicit)) return "h3-max";
    if (/wan/.test(explicit)) return "wan-2.2";
  }
  const model = resolveModelCandidate(body).toLowerCase();
  if (/seedance/.test(model)) return "seedance-2.5";
  if (/h3|minimax|hailuo/.test(model)) return "h3-max";
  return cfg.videoEngine;
}

function buildEngineChain(primaryKey, cfg) {
  if (primaryKey === FALLBACK_ENGINE_KEY) return [FALLBACK_ENGINE_KEY];
  const chain = [primaryKey];
  if (cfg.premiumFallback) {
    for (const k of PREMIUM_ENGINE_ORDER) if (!chain.includes(k)) chain.push(k);
  }
  chain.push(FALLBACK_ENGINE_KEY);
  return chain;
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
// COSTURA DE CORTES
// stitchMode "reanchor" = cada corte parte da imagem-base (máxima fidelidade)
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

function buildViralClipPrompt(ctx, body, cutIndex, isContinuation) {
  const rawName = sanitizeTrademarks(body?.nomeProduto || body?.productName || "", "en").text;
  const rawDesc = sanitizeTrademarks(body?.detalhesProduto || body?.productDetails || body?.visualDescription || "", "en").text;
  const productName = cleanInlineText(rawName, 80) || (ctx.isWatch ? "the watch" : "the product");
  const productDesc = cleanInlineText(rawDesc, 140);
  const customMotion = sanitizeCustomMotion(body?.motionPrompt || body?.prompt || "");
  const idx = Math.max(0, Math.floor(cutIndex));

  const parts = [];

  if (ctx.isHuman) {
    let action;
    if (ctx.isWatchWear) {
      action =
        "The same man from the first frame walks forward with confident energy, raises his left wrist and rotates it naturally so bright light flashes across the watch case and bracelet, glances at the dial and gives a quick approving smile; his free arm swings naturally with his stride.";
    } else if (ctx.isPersonAfter) {
      if (ctx.isAudio) {
        action =
          "The same person from the first frame wears the earphones, turns their head with a quick natural motion toward the light, nods to the beat and breaks into an excited smile.";
      } else if (ctx.isBeauty) {
        action =
          "The same woman from the first frame turns her face toward the light in one smooth confident motion, smiling warmly, showing glowing skin, her fingertips gliding along her jawline.";
      } else {
        action = `The same person from the first frame lifts the exact ${productName} toward the camera with both hands in one smooth confident motion, front facing the camera, hands steady on the product, then gives an approving nod and a big warm smile.`;
      }
    } else {
      let activity = "presents the product toward the camera with a quick confident gesture and an excited smile";
      if (ctx.isSupplement) activity = "performs a powerful controlled dumbbell curl with a strong steady rhythm, breathing visibly, with a focused determined expression";
      else if (ctx.isAudio) activity = "walks forward with energy wearing the earphones, nodding to the beat with a relaxed smile";
      else if (ctx.isBeauty) activity = "glides her fingertips across her cheek while smiling at the mirror, holding the product steady in her other hand";
      else if (ctx.isTech) activity = "uses the device with quick natural hand movements, reacting with visible excitement";
      action = `The same person from the first frame, with the same face, hair, clothes and setting, ${activity}.`;
    }
    parts.push(action);
    parts.push(PRODUCT_GEOMETRY_LOCK);
    if (ctx.isWatch) parts.push(WATCH_GEOMETRY_DETAIL_LOCK);
    parts.push(CAMERA_MOVES_HUMAN[idx % CAMERA_MOVES_HUMAN.length]);
    parts.push("Natural body movement, realistic blinking and breathing, punchy commercial lighting, background softly out of focus.");
  } else {
    parts.push(
      `Viral TikTok Shop vertical commercial video of ${productName}${productDesc ? ` (${productDesc})` : ""}, the exact same product shown in the first frame, centered in frame.`
    );
    parts.push(PRODUCT_GEOMETRY_LOCK);
    if (ctx.isWatch) {
      parts.push(WATCH_GEOMETRY_DETAIL_LOCK);
      parts.push(
        ctx.epic
          ? "The watch stays rigid on its pedestal; bright metallic glints race across the polished case, bezel screws and bracelet, golden sparks swirl through the volumetric light beams and haze moves energetically in the background."
          : "The watch stays rigid on its display stand; bright metallic glints race across the polished case and bracelet while warm bokeh lights shimmer in the background."
      );
    } else if (ctx.isTech) {
      parts.push(
        `The device stays completely rigid with its exact casing shape and colors; sharp specular highlights streak along its edges while haze${ctx.epic ? " and dust sparkles swirl through the light beams" : " drifts"} behind it.`
      );
    } else if (ctx.isBottle) {
      parts.push(
        `The product stands upright and completely rigid; its cap, proportions and front label never change. Light reflections sweep across its surface, ${ctx.epic ? "particles swirl through the volumetric light beams" : "mist and particles swirl through the air"}, and the background bokeh streams past.`
      );
    } else {
      parts.push(
        `The product stays completely rigid with its exact shape, colors and details; bright reflections sweep across its surface while ${ctx.epic ? "golden sparks and haze swirl through the light beams" : "atmospheric particles swirl"} in the background.`
      );
    }
    parts.push(CAMERA_MOVES_PRODUCT[idx % CAMERA_MOVES_PRODUCT.length]);
  }

  parts.push(CLIP_RIGIDITY_LOCK);
  parts.push(CLIP_FRAMING_LOCK);

  if (customMotion) parts.push(`Motion detail: ${customMotion}.`);

  if (isContinuation) {
    parts.push("This shot continues seamlessly from the first frame: same lighting, same colors, same composition and the same product with identical geometry, shape and colors.");
  }

  if (ctx.debrand) {
    parts.push(
      ctx.isWatch
        ? "The dial and case remain clean and unbranded, with no logos and no random lettering."
        : "The product surfaces remain clean and unbranded, with no logos, brand names or random lettering."
    );
  }

  parts.push(CLIP_ENERGY_LOCK);
  parts.push("Photorealistic, premium commercial look, sharp focus, single continuous shot.");

  const prompt = parts.join(" ").replace(/\s{2,}/g, " ").trim().slice(0, 1500);

  const productNeg = ctx.isWatch ? CLIP_NEG_WATCH : CLIP_NEG_PRODUCT;
  let negative = ctx.isHuman
    ? `${CLIP_NEG_BASE}, ${CLIP_NEG_HUMAN}${ctx.isWatch ? `, ${CLIP_NEG_WATCH}` : ""}`
    : `${CLIP_NEG_BASE}, ${productNeg}`;
  if (ctx.debrand) negative = `${negative}, ${CLIP_NEG_DEBRAND}`;
  const customNeg = String(body?.negativePrompt || "").trim();
  if (customNeg && customNeg.length <= 300) negative = `${negative}, ${customNeg}`;
  negative = negative.slice(0, 1000);

  return { prompt, negative };
}

// ============================================================================
// PAYLOADS POR MOTOR
// ============================================================================
function buildWanPayload(engine, { prompt, negative, imageUrl, seed, body }) {
  return {
    prompt,
    negative_prompt: negative,
    image_url: imageUrl,
    num_frames: WAN22_FRAMES,
    frames_per_second: WAN22_FPS,
    resolution: engine.resolution || WAN22_RESOLUTION_DEFAULT,
    aspect_ratio: "auto",
    num_inference_steps: Math.round(clampNum(body?.numInferenceSteps ?? body?.num_inference_steps, 20, 40, 27)),
    guidance_scale: clampNum(body?.guidanceScale ?? body?.guidance_scale ?? body?.guideScale, 1, 10, 3.5),
    guidance_scale_2: clampNum(body?.guidanceScale2 ?? body?.guidance_scale_2, 1, 10, 4),
    shift: clampNum(body?.shift, 1, 10, 5),
    acceleration: "none",
    enable_safety_checker: false,
    enable_prompt_expansion: false,
    seed,
  };
}

function buildMinimaxPayload(engine, { prompt, imageUrl }) {
  return {
    prompt: `${prompt} ${CLIP_POSITIVE_GUARD}`.slice(0, 1900),
    image_url: imageUrl,
    duration: engine.duration || "6",
    resolution: engine.resolution || "768P",
    prompt_optimizer: false,
  };
}

function buildSeedancePayload(engine, { prompt, referenceUrls, seed }) {
  const refPrefix =
    "Reference images show the exact product identity; the first reference image is the opening frame composition. Reproduce the product exactly as in the references.";
  return {
    prompt: `${refPrefix} ${prompt} ${CLIP_POSITIVE_GUARD}`.slice(0, 1900),
    image_urls: referenceUrls,
    aspect_ratio: "9:16",
    resolution: engine.resolution || "720p",
    duration: engine.duration || "6",
    generate_audio: false,
    seed,
  };
}

function buildEnginePayload(engine, args) {
  if (engine.kind === "minimax") return buildMinimaxPayload(engine, args);
  if (engine.kind === "seedance") return buildSeedancePayload(engine, args);
  return buildWanPayload(engine, args);
}

function budgetSummary(env) {
  const cfg = getRuntimeConfig(env);
  const perDuration = {};
  for (const d of [10, 15, 20, 30]) {
    const plan = planClip(cfg.videoEngine, d, cfg);
    perDuration[`${d}s`] = {
      engine: plan.engineKey,
      model: plan.model,
      clips: plan.clipsNeeded,
      clipSeconds: plan.clipSeconds,
      estClipsUsd: plan.totalClipsUsd,
      estClipsBrl: plan.totalClipsBrl,
      estVideoBrl: plan.estVideoBrl,
      budgetBrl: plan.budgetBrl,
      fits: plan.fits,
    };
  }
  return {
    primaryEngine: cfg.videoEngine,
    fallbackChain: buildEngineChain(cfg.videoEngine, cfg),
    engines: Object.values(cfg.engines).map((e) => ({
      key: e.key,
      label: e.label,
      endpoint: e.endpoint,
      clipSeconds: e.clipSeconds,
      resolution: e.resolution,
      credits: cfg.creditTable[e.key],
      estPerClipUsd: cfg.costTable[e.key],
    })),
    usdToBrl: cfg.usdToBrl,
    budgetBrl10s: cfg.budgetBrl10s,
    budgetBrl30s: cfg.budgetBrl30s,
    enforceBudget: cfg.enforceBudget,
    perDuration,
  };
}

function optionsPayload(env) {
  const cfg = getRuntimeConfig(env);
  return {
    ok: true,
    videoEngine: cfg.videoEngine,
    defaultClipModel: cfg.engines[cfg.videoEngine].endpoint,
    clipModels: Object.values(cfg.engines).map((e) => e.endpoint),
    sceneModel: cfg.sceneEditEndpoint,
    sceneFallbackModel: SCENE_MODEL_EDIT_FALLBACK,
    clipBudget: budgetSummary(env),
    ...listarOpcoesInterface(),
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

export async function onRequestGet(context) {
  const urlObj = new URL(context.request.url);
  const actionParam = String(urlObj.searchParams.get("action") || "").trim().toLowerCase();

  if (actionParam === "get_options" || actionParam === "catalog" || actionParam === "list_options") {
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

function resolveAllowedSceneModel(body, hasInputImage, cfg) {
  const cleaned = resolveModelCandidate(body);
  if (cleaned && (ALLOWED_SCENE_MODELS.has(cleaned) || cleaned === cfg.sceneEditEndpoint)) {
    // modelo de edição sem imagem de entrada → texto-para-imagem
    if (isNanoBananaEdit(cleaned) && !hasInputImage) return DEFAULT_SCENE_MODEL_T2I;
    // pedido legado do Nano Banana Edit antigo → promove para o motor principal (com fallback)
    if (cleaned === SCENE_MODEL_EDIT_FALLBACK) return cfg.sceneEditEndpoint;
    return cleaned;
  }
  return hasInputImage ? cfg.sceneEditEndpoint : DEFAULT_SCENE_MODEL_T2I;
}

function extractProductSelectionParams(body, fallbackDuration = 6) {
  const nomeProduto = sanitizeTrademarks(
    String(body?.nomeProduto ?? body?.productName ?? body?.produto ?? "").trim(),
    "pt"
  ).text;
  const detalhesProduto = sanitizeTrademarks(
    String(body?.detalhesProduto ?? body?.productDetails ?? body?.visualDescription ?? body?.visual_description ?? "").trim(),
    "pt"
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
    nomeProduto: nomeProduto || "premium commercial product",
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

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    configureTrademarkExtras(env);
    const runtimeCfg = getRuntimeConfig(env);

    const body = await request.json();
    const rawAction = String(body.action || body.mode || body.task || "").trim().toLowerCase();
    const action = ACTION_ALIASES[rawAction] || rawAction;

    // AÇÕES GRATUITAS (0 CRÉDITOS)
    if (action === "get_options") {
      return jsonResponse(optionsPayload(env));
    }

    if (action === "sanitize_script") {
      const lang = String(body.lang || "pt").toLowerCase() === "en" ? "en" : "pt";
      const result = sanitizeTrademarks(String(body.text ?? body.script ?? ""), lang);
      return jsonResponse({ ok: true, text: result.text, removedBrands: result.removed });
    }

    if (action === "select_prompt") {
      const opcoes = extractProductSelectionParams(body, 6);
      const quantidade = Math.min(10, Math.max(1, Number(body?.quantidade || 1)));
      const defaultClipModel = runtimeCfg.engines[runtimeCfg.videoEngine].endpoint;
      if (quantidade > 1) {
        const pacote = sanitizeScriptFieldsDeep(gerarPacoteMultiContas(opcoes, quantidade));
        return jsonResponse({
          ok: true,
          defaultClipModel,
          videoEngine: runtimeCfg.videoEngine,
          pacote,
          selecao: pacote[0],
        });
      }
      const selecao = sanitizeScriptFieldsDeep(selecionarMelhorPrompt(opcoes));
      return jsonResponse({
        ok: true,
        defaultClipModel,
        videoEngine: runtimeCfg.videoEngine,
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
      if (body.result && typeof body.result === "object") {
        const media = extractMediaUrls(body.result);
        return jsonResponse({
          status: "COMPLETED",
          result: body.result,
          imageUrl: media.imageUrl,
          image_url: media.imageUrl,
          videoUrl: media.videoUrl,
          video_url: media.videoUrl,
          audioUrl: media.audioUrl,
          audio_url: media.audioUrl,
          textOutput: extractTextOutput(body.result),
          chunks: body.result?.chunks || null,
          customVoiceId: body.result?.custom_voice_id || body.result?.voice_id || null,
          url: media.url,
        });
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

        const media = extractMediaUrls(resJson);
        return jsonResponse({
          status: "COMPLETED",
          result: resJson,
          imageUrl: media.imageUrl,
          image_url: media.imageUrl,
          videoUrl: media.videoUrl,
          video_url: media.videoUrl,
          audioUrl: media.audioUrl,
          audio_url: media.audioUrl,
          textOutput: extractTextOutput(resJson),
          chunks: resJson?.chunks || null,
          customVoiceId: resJson?.custom_voice_id || resJson?.voice_id || null,
          url: media.url,
        });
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

    const resolvedSceneModel = resolveAllowedSceneModel(body, resolvedImageList.length > 0, runtimeCfg);
    const promptText = resolvePromptCandidate(body);

    // Planejamento do clipe pelo motor principal pedido
    let clipPlan = null;
    let primaryEngineKey = "";
    const totalVideoSeconds = resolveTotalVideoSeconds(body);
    if (action === "submit_clip") {
      primaryEngineKey = resolveVideoEngineKey(body, runtimeCfg);
      clipPlan = planClip(primaryEngineKey, totalVideoSeconds, runtimeCfg);
      if (runtimeCfg.enforceBudget && !clipPlan.fits) {
        return jsonResponse({
          error: `Este vídeo de ${totalVideoSeconds}s no ${clipPlan.label} custaria ~R$ ${clipPlan.estVideoBrl.toFixed(2)} e ultrapassa o teto de R$ ${clipPlan.budgetBrl.toFixed(2)}. Reduza a duração ou escolha outro motor.`,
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
      creditCost = clipPlan.credits;
      actionDesc = `${ACTION_DESCRIPTIONS.submit_clip} (${clipPlan.label} ${clipPlan.clipSeconds}s)`;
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
      usedEndpoint = action === "generate_angle" ? runtimeCfg.sceneEditEndpoint : resolvedSceneModel;
      if (isNanoBananaEdit(usedEndpoint) && resolvedImageList.length === 0) usedEndpoint = DEFAULT_SCENE_MODEL_T2I;
      // TRAVA OBRIGATÓRIA 9:16 EM TODAS AS IMAGENS E ÂNGULOS 3D
      const outFmt = action === "generate_angle" ? "png" : "jpeg";

      const rawSceneRole = String(body.sceneRole || "").toLowerCase();
      const rawSceneCat = String(body.productCategory || body.categoriaForcada || body.categoria || "").toLowerCase();

      // Blindagem de marcas: detecta no texto bruto, depois limpa o prompt
      const rawBrandSource = `${body.nomeProduto || ""} ${body.productName || ""} ${body.detalhesProduto || ""} ${body.productDetails || ""} ${promptText}`;
      const productHasTrademark = hasTrademark(rawBrandSource);
      const scenePromptText = sanitizeTrademarks(promptText, "en").text;
      const safeNameForDetection = sanitizeTrademarks(`${body.nomeProduto || ""} ${body.productName || ""}`, "en").text;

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
      const debrand = body.keepBrandOnProduct !== true && (isWatchScenePhoto || productHasTrademark);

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
            ? " Symmetrical straight-on frontal pose facing the camera, other equipment stored neatly in the softly blurred background, left hand supporting the left side and right hand supporting the right side of the single product from Reference Image 2, centered at chest height, label facing the camera."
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

      // TRAVA ANATÔMICA RÍGIDA (todas as cenas e ângulos)
      if (action === "generate_angle") finalScenePrompt = `${finalScenePrompt} ${ANGLE_FIDELITY_LOCK}`;
      finalScenePrompt = `${finalScenePrompt} ${PRODUCT_GEOMETRY_LOCK}`;
      if (isWatchScenePhoto) finalScenePrompt = `${finalScenePrompt} ${WATCH_GEOMETRY_DETAIL_LOCK}`;
      if (debrand) finalScenePrompt = `${finalScenePrompt} ${isWatchScenePhoto ? WATCH_DEBRAND_CLAUSE : PRODUCT_DEBRAND_CLAUSE}`;
      finalScenePrompt = finalScenePrompt.replace(/\s{2,}/g, " ").trim();

      sceneMeta = {
        niche: nicheKey,
        epicSetApplied: epicApplied || (Boolean(epicSet) && promptHasEpic),
        geometryLock: true,
        debranded: debrand,
      };

      const buildScenePayload = (endpoint) => {
        if (isNanoBananaEdit(endpoint) && resolvedImageList.length > 0) {
          return {
            prompt: finalScenePrompt,
            image_urls: resolvedImageList,
            aspect_ratio: "9:16",
            num_images: 1,
            output_format: outFmt,
          };
        }
        if (endpoint === "fal-ai/flux-pro/kontext" && resolvedImageUrl) {
          return {
            prompt: finalScenePrompt,
            image_url: resolvedImageUrl,
            aspect_ratio: "9:16",
            num_images: 1,
          };
        }
        return {
          prompt: finalScenePrompt,
          image_size: "portrait_16_9",
          num_images: 1,
          enable_safety_checker: false,
          ...(resolvedImageUrl ? { image_url: resolvedImageUrl } : {}),
        };
      };

      upstream = await falFetch(usedEndpoint, falKey, "POST", buildScenePayload(usedEndpoint));
      sceneMeta.engine = usedEndpoint;
      sceneMeta.fallbackUsed = false;

      // FALLBACK: Nano Banana 2.1 Edit → Nano Banana Edit
      if (
        (!upstream || !upstream.ok) &&
        isNanoBananaEdit(usedEndpoint) &&
        usedEndpoint !== SCENE_MODEL_EDIT_FALLBACK &&
        resolvedImageList.length > 0
      ) {
        sceneMeta.primaryError = formatFalError(upstream?.data, `HTTP ${upstream?.status || "?"}`);
        usedEndpoint = SCENE_MODEL_EDIT_FALLBACK;
        upstream = await falFetch(usedEndpoint, falKey, "POST", buildScenePayload(usedEndpoint));
        sceneMeta.engine = usedEndpoint;
        sceneMeta.fallbackUsed = true;
      }
    } else if (action === "describe_product") {
      const engIdx = Number(body.engineIndex || 0);
      const visionPrompt =
        promptText ||
        "Analyze the exact physical product in this image (read product type and weight/volume printed on the label). Return ONLY valid JSON with three keys in Brazilian Portuguese (no markdown, no code fences, no extra text): " +
          '{"product_name": "nome comercial curto e claro em português com tipo de produto e peso/volume se visível (2 a 6 palavras, ex: Creatina 300g). NUNCA inclua marcas registradas nem nomes de modelos famosos (Invicta, Zeus, Magnum, Bolt, Pro Diver, Rolex, Apple, Nike, Dior etc.) — use termo genérico como relógio cronógrafo, fone sem fio, tênis, perfume", ' +
          '"visual_description": "descrição física fiel em português do formato, cores, tampa, acabamento e detalhes do produto em até 140 caracteres, sem citar marcas registradas famosas", ' +
          '"macro_detail": "3 a 6 palavras em português do melhor detalhe para foto macro 100mm, ex: rótulo frontal, tampa e acabamento"}';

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

      // 2) Prompt viral com trava anatômica + cenário épico + blindagem de marca
      const ctx = detectClipContext(body, promptText);
      const rawBrandSource = `${body.nomeProduto || ""} ${body.productName || ""} ${body.detalhesProduto || ""} ${promptText}`;
      ctx.epic = body.epicSet !== false && body.epicScene !== false;
      ctx.debrand = body.keepBrandOnProduct !== true && (ctx.isWatch || hasTrademark(rawBrandSource));

      const { prompt: clipPrompt, negative: clipNegative } = buildViralClipPrompt(
        ctx,
        body,
        stitch.cutIndex,
        stitch.isContinuation
      );

      // Metadados do banco (apenas UI/trilha)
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
          });
        } catch (_) {}
      }

      const seed = resolveClipSeed(body, user.id);
      const requestedModel = resolveModelCandidate(body);

      // Referências para o Seedance (primeiro frame + fotos do produto)
      const referenceUrls = [];
      for (const u of [stitch.imageUrl, ...resolvedImageList]) {
        if (u && !referenceUrls.includes(u)) referenceUrls.push(u);
      }

      // 3) Cadeia de motores: principal → outro premium → Wan 2.2 A14B
      const engineChain = buildEngineChain(primaryEngineKey, runtimeCfg);
      const attempts = [];
      let usedEngineKey = "";

      for (const engineKey of engineChain) {
        const engine = runtimeCfg.engines[engineKey];
        const payload = buildEnginePayload(engine, {
          prompt: clipPrompt,
          negative: clipNegative,
          imageUrl: stitch.imageUrl,
          referenceUrls: referenceUrls.slice(0, 4),
          seed,
          body,
        });
        usedEndpoint = engine.endpoint;
        upstream = await falFetch(engine.endpoint, falKey, "POST", payload);

        // Wan 2.2 é a última linha de defesa: ganha uma nova tentativa
        if ((!upstream || !upstream.ok) && engine.kind === "wan") {
          await new Promise((r) => setTimeout(r, 2500));
          upstream = await falFetch(engine.endpoint, falKey, "POST", payload);
        }

        attempts.push({
          engine: engineKey,
          endpoint: engine.endpoint,
          ok: Boolean(upstream?.ok),
          status: upstream?.status ?? null,
          ...(upstream?.ok ? {} : { error: formatFalError(upstream?.data, `HTTP ${upstream?.status || "?"}`) }),
        });

        if (upstream && upstream.ok) {
          usedEngineKey = engineKey;
          break;
        }
      }

      const finalPlan = planClip(usedEngineKey || engineChain[engineChain.length - 1], totalVideoSeconds, runtimeCfg);

      clipMeta = {
        engine: finalPlan.engineKey,
        model: finalPlan.model,
        label: finalPlan.label,
        requestedEngine: primaryEngineKey,
        fallbackUsed: Boolean(usedEngineKey) && usedEngineKey !== primaryEngineKey,
        engineChain,
        attempts,
        ...(requestedModel && requestedModel !== finalPlan.model ? { requestedModelIgnored: requestedModel } : {}),
        resolution: finalPlan.resolution,
        clipSeconds: finalPlan.clipSeconds,
        frames: finalPlan.frames,
        clipsNeeded: finalPlan.clipsNeeded,
        totalVideoSeconds,
        estPerClipUsd: finalPlan.perClipUsd,
        estPerClipBrl: finalPlan.perClipBrl,
        estClipsTotalUsd: finalPlan.totalClipsUsd,
        estClipsTotalBrl: finalPlan.totalClipsBrl,
        estVideoTotalBrl: finalPlan.estVideoBrl,
        videoBudgetBrl: finalPlan.budgetBrl,
        withinBudget: finalPlan.fits,
        enforceBudget: runtimeCfg.enforceBudget,
        stitchSource: stitch.source,
        stitchFrameUrl: stitch.source === "last_frame_extracted" ? stitch.imageUrl : undefined,
        cutIndex: stitch.cutIndex,
        referenceCount: finalPlan.kind === "seedance" ? Math.min(4, referenceUrls.length) : 1,
        geometryLock: true,
        debranded: ctx.debrand,
        epicMotion: ctx.epic,
        viralDirection: true,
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
      // BLINDAGEM ANTI-MARCA antes de narrar (sem duplicar demonstrativos)
      const brandScan = sanitizeTrademarks(String(body.text || ""), "pt");
      const textClean = expandPtBrUnitsForSpeech(brandScan.text).slice(0, 800);
      if (!textClean) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Texto vazio após remover marcas");
        return jsonResponse({
          error: "O roteiro ficou vazio após remover marcas registradas. Descreva o produto com termos genéricos.",
          refunded: creditCost > 0,
        }, 400);
      }
      ttsMeta = { narrationText: textClean, brandsRemoved: brandScan.removed };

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
        ...(clipMeta ? { clipAttempts: clipMeta.attempts } : {}),
        ...(sceneMeta ? { sceneMeta } : {}),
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
      ...(clipMeta ? { clipMeta, clipSeconds: clipMeta.clipSeconds, videoEngine: clipMeta.engine } : {}),
      ...(typeof debit.newBalance === "number" ? { credits: debit.newBalance } : {}),
      charged: creditCost,
    });
  } catch (err) {
    return jsonResponse({ error: "Erro no servidor de geração: " + (err?.message || "erro interno") }, 500);
  }
}
