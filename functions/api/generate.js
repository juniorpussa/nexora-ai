import {
  selecionarMelhorPrompt,
  selecionarMelhorTrilha,
  gerarPacoteMultiContas,
  listarOpcoesInterface,
  NEGATIVE_PROMPT_PADRAO,
  gerarDirecaoCinematografica,
  descricaoPadraoNicho,
  resolverNichoCinema,
  sortearAnguloCopy,
} from "./prompts-database.js";

const FAL_QUEUE_BASE = "https://queue.fal.run";
const FAL_SYNC_BASE = "https://fal.run";

// ============================================================================
// MOTOR DE IMAGEM/ÂNGULOS (v48): Nano Banana 2.1 Edit → Flux-3 Edit → Nano Banana Edit
// ============================================================================
const SCENE_MODEL_NB21_EDIT = "google/nano-banana-2.1/edit";
const SCENE_MODEL_FLUX3_EDIT = "blackforestlabs/flux-3/edit-image";
const SCENE_MODEL_NB_EDIT_LEGACY = "fal-ai/nano-banana/edit";
const SCENE_EDIT_CHAIN = [SCENE_MODEL_NB21_EDIT, SCENE_MODEL_FLUX3_EDIT, SCENE_MODEL_NB_EDIT_LEGACY];

const ALLOWED_SCENE_MODELS = new Set([
  SCENE_MODEL_NB21_EDIT,
  SCENE_MODEL_FLUX3_EDIT,
  "fal-ai/nano-banana/edit",
  "fal-ai/nano-banana",
  "fal-ai/flux-pro/v1.1",
  "fal-ai/flux-pro/kontext",
  "fal-ai/flux/dev",
  "fal-ai/flux/schnell",
]);

// ============================================================================
// MOTOR DE VÍDEO (v48) — troque aqui: "seedance-2.5" | "h3-max" | "wan-2.2"
// (override sem deploy de código: env VIDEO_ENGINE ou body.videoEngine)
// ============================================================================
const VIDEO_ENGINE = "seedance-2.5";

const CLIP_MODEL_SEEDANCE25_REF = "bytedance/seedance-2.5/us/reference-to-video";
const CLIP_MODEL_H3_MAX = "minimax/h3-max/image-to-video";
const CLIP_MODEL_WAN22_A14B = "fal-ai/wan/v2.2-a14b/image-to-video";

// Cadeia de fallback por motor (rede de segurança final: Wan 2.2 A14B)
const VIDEO_ENGINE_CHAINS = {
  "seedance-2.5": [CLIP_MODEL_SEEDANCE25_REF, CLIP_MODEL_H3_MAX, CLIP_MODEL_WAN22_A14B],
  "h3-max": [CLIP_MODEL_H3_MAX, CLIP_MODEL_WAN22_A14B],
  "wan-2.2": [CLIP_MODEL_WAN22_A14B],
};

// Créditos cobrados do usuário por clipe (mantido 3 — sistema de créditos intacto)
const CLIP_MODEL_TIERS = {
  [CLIP_MODEL_SEEDANCE25_REF]: 3,
  [CLIP_MODEL_H3_MAX]: 3,
  [CLIP_MODEL_WAN22_A14B]: 3,
};

const CLIP_MODEL_LABELS = {
  [CLIP_MODEL_SEEDANCE25_REF]: "Seedance 2.5 Reference (multi-corte)",
  [CLIP_MODEL_H3_MAX]: "MiniMax H3-Max",
  [CLIP_MODEL_WAN22_A14B]: "Wan 2.2 A14B",
};

// Segundos por clipe de cada motor
const SEEDANCE_RESOLUTION = "720p";
const H3_MAX_DURATION = 6;
const H3_MAX_RESOLUTION = "768P";

// Custo US$ por SEGUNDO (tabela fal.ai em 02/12/2026; Wan é preço fixo por clipe de 5s = 0,15/5).
// Ajustável via env FAL_CLIP_COSTS_JSON (valores por segundo), ex: {"minimax/h3-max/image-to-video":0.08}
const CLIP_COST_USD_PER_SEC_DEFAULT = {
  [CLIP_MODEL_SEEDANCE25_REF]: 0.473,
  [CLIP_MODEL_H3_MAX]: 0.08,
  [CLIP_MODEL_WAN22_A14B]: 0.03,
};

// TETOS POR VÍDEO COMPLETO (informativos; só bloqueiam se CLIP_ENFORCE_BUDGET=true)
const BUDGET_BRL_10S = 2.77;
const BUDGET_BRL_30S = 5.5;
// false = NUNCA bloqueia (orçamento apenas informativo)
const CLIP_ENFORCE_BUDGET = false;
const NON_CLIP_RESERVE_USD = 0.05; // cena-base + margem de narração
const USD_TO_BRL_DEFAULT = 5.47; // override: env USD_TO_BRL

const DEFAULT_SCENE_MODEL_EDIT = SCENE_MODEL_NB21_EDIT;
const DEFAULT_SCENE_MODEL_T2I = "fal-ai/flux-pro/v1.1";
const DEFAULT_CLIP_MODEL = VIDEO_ENGINE_CHAINS[VIDEO_ENGINE][0];

// Trava universal de fidelidade + limpeza de marca para imagens/ângulos
const IMAGE_FIDELITY_CLEAN_LOCK =
  "Preserve 100% of the real product's geometry, colors, proportions, dial/face layout, screws, buttons, ports, seams and hardware exactly as in the reference images; erase ONLY trademark logos and brand names — clean unbranded surfaces, zero gibberish text, zero distorted letters.";

// Wan 2.2 A14B: 81 frames @ 16 fps = 5,0s por clipe (custo fixo e previsível)
const WAN22_FPS = 16;
const WAN22_FRAMES = 81;
const WAN22_CLIP_SECONDS = 5;
const WAN22_RESOLUTION_DEFAULT = "480p"; // override: env WAN22_RESOLUTION (480p | 580p | 720p)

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
  "All brand names, logos and wordmarks are removed from the product surface; keep the exact same shape, colors, materials and label layout as clean unbranded areas.";

// ============================================================================
// CENÁRIO ÉPICO POR NICHO (composição dos vídeos campeões, já na cena-base)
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

// Troca "fundo liso/branco" do prompt do front pelo cenário cinematográfico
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
  // ---- Perfumes (marca+modelo → "perfume"; marca sozinha → removida) ----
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
  return getTrademarkRules().some((r) => new RegExp(r.src, "iu").test(s));
}

function sanitizeTrademarks(input, lang = "pt") {
  let text = String(input ?? "");
  if (!text.trim()) return { text: "", removed: [] };
  const removed = [];
  text = text.replace(/[®™©]/g, "");

  for (const rule of getTrademarkRules()) {
    const re = new RegExp(rule.src, "giu");
    text = text.replace(re, (match, prep, models, offset, whole) => {
      removed.push(match.trim());
      const hasModel = Boolean(models && models.trim());
      const noun = hasModel || rule.bare ? (lang === "en" ? rule.en : rule.pt) || "" : "";
      if (!noun) return " ";
      const before = String(whole).slice(Math.max(0, offset - 40), offset).toLowerCase().replace(/\s+$/u, "");
      const nouns = [rule.pt, rule.en].filter(Boolean).map((n) => n.toLowerCase());
      const precededByNoun = nouns.some(
        (n) => before.endsWith(n) && !/\p{L}$/u.test(before.slice(0, before.length - n.length))
      );
      if (precededByNoun) return " ";
      return `${prep || ""}${noun}`;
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
// PROMPTS DE VÍDEO (curtos, afirmativos, 1 ação + 1 movimento de câmera por clipe)
// ============================================================================
const CAMERA_MOVES_PRODUCT = [
  "The camera performs a slow, smooth dolly-in toward the product.",
  "The camera moves in a short, slow arc from left to right around the product, creating natural background parallax.",
  "The camera rises slowly in a smooth crane-up move while keeping the product centered.",
  "The camera moves in a short, slow arc from right to left around the product with gentle parallax.",
  "The camera slowly pulls back in a smooth dolly-out, revealing more of the environment.",
  "The camera makes a slow push-in with a slight upward tilt, ending on the front of the product.",
];

const CAMERA_MOVES_HUMAN = [
  "The camera tracks smoothly in front of the person at chest height with a slow push-in.",
  "The camera glides slowly sideways alongside the person, keeping them centered in frame.",
  "The camera slowly pushes in toward the person's face and the product.",
];

const CLIP_NEG_BASE =
  "static image, still frame, frozen, no motion, slideshow, stutter, jitter, flicker, blurry, low quality, worst quality, jpeg artifacts, overexposed, oversaturated, color shift, subtitles, captions, text overlay, watermark, morphing, warping, melting, deformed, distorted, changing shape, duplicate product, extra objects, cropped product, scene cut, transition";
const CLIP_NEG_PRODUCT =
  "warped label, garbled text, changing logo, extra lid, stacked lids, bent container, stretched product, fast spinning product, floating extra parts, different product model, redesigned product";
const CLIP_NEG_WATCH =
  "different watch model, round case replacing angular case, octagonal case turning round, redesigned bezel, missing subdials, extra subdials, changed dial layout, changed strap, model substitution, melting bracelet, fast spinning watch";
const CLIP_NEG_HUMAN =
  "deformed hands, extra fingers, fused fingers, missing fingers, extra limbs, distorted face, face morphing, identity change, walking backwards, crowd in background, dropping the product";
const CLIP_NEG_DEBRAND = "brand logo, brand name, wordmark, lettering on product";

// Cláusula afirmativa de lente desobstruída nas cenas humanas (foto-base)
const OPEN_LENS_TRACKING_CLAUSE =
  "completely open unobstructed full-bleed camera lens view edge to edge across wide clear empty foreground air directly in front of the person, smooth steady direct tracking glide";

// Foto-base de produto: produto MAIOR no quadro (~42%) para o rótulo sobreviver ao vídeo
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
  "FIDELITY LOCK: exact original shape, proportions, cap/lid color and label layout identical to Reference Image 1, with every brand name, logo and wordmark removed as clean unbranded surfaces; sharp focus on the product, soft even key light with a gentle rim light.";

const ACTION_CREDIT_COSTS = {
  get_options: 0,
  select_prompt: 0,
  sanitize_script: 0,
  generate_script: 0,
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
  generate_script: "Roteiro de narração persuasiva inédito (IA)",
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
  generate_script: "generate_script",
  gerar_roteiro: "generate_script",
  script: "generate_script",
  narration_script: "generate_script",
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

// Conversor Global PT-BR de unidades de medida p/ TTS (evita leituras erradas como "300g" -> "300 raras")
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

// Remove siglas/letras literais (ex: R/L markings) de prompts de cena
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

// Foto-base de produto: remove acessórios soltos e normaliza a escala para ~42%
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
// ORÇAMENTO (informativo por padrão — Wan 2.2 A14B NUNCA é rebaixado)
// ============================================================================
function clampNum(raw, min, max, fallback) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function getClipCostTable(env) {
  const table = { ...CLIP_COST_USD_PER_SEC_DEFAULT };
  try {
    const overrides = JSON.parse(env?.FAL_CLIP_COSTS_JSON || "{}");
    for (const [k, v] of Object.entries(overrides || {})) {
      const n = Number(v);
      if (Object.prototype.hasOwnProperty.call(table, k) && Number.isFinite(n) && n > 0) table[k] = n;
    }
  } catch (_) {}
  return table;
}

function getRuntimeConfig(env) {
  const num = (v, fb) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : fb;
  };
  const enforceRaw = String(env?.CLIP_ENFORCE_BUDGET ?? "").trim().toLowerCase();
  const res = String(env?.WAN22_RESOLUTION || "").trim().toLowerCase();
  return {
    usdToBrl: num(env?.USD_TO_BRL, USD_TO_BRL_DEFAULT),
    budgetBrl10s: num(env?.BUDGET_BRL_10S, BUDGET_BRL_10S),
    budgetBrl30s: num(env?.BUDGET_BRL_30S, BUDGET_BRL_30S),
    enforceBudget: enforceRaw ? enforceRaw === "true" || enforceRaw === "1" : CLIP_ENFORCE_BUDGET,
    resolution: ["480p", "580p", "720p"].includes(res) ? res : WAN22_RESOLUTION_DEFAULT,
    costTable: getClipCostTable(env),
    videoEngine: normalizeVideoEngine(env?.VIDEO_ENGINE) || VIDEO_ENGINE,
  };
}

function normalizeVideoEngine(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s) return "";
  if (/seedance/.test(s)) return "seedance-2.5";
  if (/h3|minimax|hailuo/.test(s)) return "h3-max";
  if (/wan/.test(s)) return "wan-2.2";
  return "";
}

function resolveVideoEngine(body, cfg) {
  return normalizeVideoEngine(body?.videoEngine || body?.video_engine) || cfg.videoEngine || VIDEO_ENGINE;
}

// Duração do clipe Seedance: "8" ou "10" (body.seedanceDuration força; padrão 8s p/ vídeos ≤10s, 10s acima)
function resolveSeedanceDuration(body, totalSeconds) {
  const forced = String(body?.seedanceDuration ?? body?.clipDurationSeedance ?? "").trim();
  if (forced === "8" || forced === "10") return forced;
  return totalSeconds <= 10 ? "8" : "10";
}

function clipSecondsForModel(model, body, totalSeconds) {
  if (model === CLIP_MODEL_SEEDANCE25_REF) return Number(resolveSeedanceDuration(body, totalSeconds));
  if (model === CLIP_MODEL_H3_MAX) return H3_MAX_DURATION;
  return WAN22_CLIP_SECONDS;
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

function planClip(totalSeconds, cfg, model = CLIP_MODEL_WAN22_A14B, clipSeconds = WAN22_CLIP_SECONDS) {
  const r2 = (n) => Math.round(n * 100) / 100;
  const r4 = (n) => Math.round(n * 10000) / 10000;
  const perSecUsd = Number(cfg.costTable[model] ?? 0.03);
  const perClipUsd = perSecUsd * clipSeconds;
  const clipsNeeded = Math.max(1, Math.ceil(totalSeconds / clipSeconds - 0.01));
  const clipsUsd = perClipUsd * clipsNeeded;
  const videoUsd = clipsUsd + NON_CLIP_RESERVE_USD;
  const videoBrl = videoUsd * cfg.usdToBrl;
  const budgetBrl = budgetBrlForSeconds(totalSeconds, cfg);
  return {
    model,
    frames: WAN22_FRAMES,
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
    downgraded: false,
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
  // Mesma seed em todos os cortes do mesmo vídeo = textura/iluminação consistentes na costura
  const videoKey = body?.videoId || body?.projectId || body?.sessionId || body?.generationId || "";
  const productKey = body?.nomeProduto || body?.productName || "";
  return stableSeed(`${userId}|${videoKey}|${productKey}`);
}

// ============================================================================
// COSTURA 10s/15s/20s/30s
// stitchMode "reanchor" = cada corte parte da imagem-base (máxima fidelidade, sem deriva acumulada)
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

function buildEconomicClipPrompt(ctx, body, cutIndex, isContinuation) {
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
        `The product stands upright and completely rigid; its cap, proportions and front label never change. Soft light reflections slide slowly across its surface, ${ctx.epic ? "fine particles float through the volumetric light beams" : "fine mist and dust particles float through the air"}, and the background bokeh drifts gently.`
      );
    } else {
      parts.push(
        `The product stays completely rigid with its exact shape, colors and details; soft light reflections move slowly across its surface while ${ctx.epic ? "subtle golden sparks and haze drift through the light beams" : "atmospheric particles drift"} in the background.`
      );
    }
    parts.push(CAMERA_MOVES_PRODUCT[idx % CAMERA_MOVES_PRODUCT.length]);
  }

  if (customMotion) parts.push(`Motion detail: ${customMotion}.`);

  if (isContinuation) {
    parts.push("This shot continues seamlessly from the first frame: same lighting, same colors, same composition and the same product with identical geometry, shape and colors.");
  }

  if (ctx.debrand) {
    parts.push(ctx.isWatch ? "The dial and case remain clean and unbranded, with no lettering or logos." : "The product surfaces remain clean and unbranded, with no logos or brand names.");
  }

  parts.push("Photorealistic, smooth continuous motion, sharp focus, single continuous shot.");

  const prompt = parts.join(" ").replace(/\s{2,}/g, " ").trim().slice(0, 1400);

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

// Payload oficial Wan 2.2 A14B (qualidade máxima: acceleration "none", sem expansão de prompt)
function buildClipPayload(plan, { prompt, negative, imageUrl, seed, body, resolution }) {
  return {
    prompt,
    negative_prompt: negative,
    image_url: imageUrl,
    num_frames: plan.frames || WAN22_FRAMES,
    frames_per_second: WAN22_FPS,
    resolution: resolution || WAN22_RESOLUTION_DEFAULT,
    aspect_ratio: "auto", // herda o 9:16 da imagem → sem recorte/esticamento do produto
    num_inference_steps: Math.round(clampNum(body?.numInferenceSteps ?? body?.num_inference_steps, 20, 40, 27)),
    guidance_scale: clampNum(body?.guidanceScale ?? body?.guidance_scale ?? body?.guideScale, 1, 10, 3.5),
    guidance_scale_2: clampNum(body?.guidanceScale2 ?? body?.guidance_scale_2, 1, 10, 4),
    shift: clampNum(body?.shift, 1, 10, 5),
    acceleration: "none",
    enable_safety_checker: false,
    enable_prompt_expansion: false, // expansão automática = principal fonte de alucinação
    seed,
  };
}

// ---------------------------------------------------------------------------
// v48: payloads dos motores primário/secundário
// ---------------------------------------------------------------------------
function buildSeedancePayload({ prompt, imageUrls, duration, seed }) {
  return {
    prompt,
    image_urls: imageUrls,
    aspect_ratio: "9:16",
    resolution: SEEDANCE_RESOLUTION,
    duration: String(duration),
    generate_audio: false, // trilha + voz + SFX são mixados no app
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

function buildH3MaxPayload({ prompt, imageUrl, seed }) {
  return {
    prompt,
    image_url: imageUrl,
    duration: H3_MAX_DURATION,
    resolution: H3_MAX_RESOLUTION,
    // Na API real do H3-Max não existe "prompt_optimizer": o equivalente é prompt_expansion_mode "disabled"
    prompt_expansion_mode: "disabled",
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

// Coleta as URLs do Kit de 6 Ângulos PNG + imagem da cena (máx. 9 referências)
function collectClipReferenceImages(body, primaryImageUrl) {
  const out = [];
  const add = (v) => {
    const n = normalizeSingleImage(v, "image/png");
    if (n && !out.includes(n)) out.push(n);
  };
  add(primaryImageUrl);
  const lists = [body?.kitAngleUrls, body?.kitImageUrls, body?.angleKitUrls, body?.referenceImages, body?.image_urls, body?.imageUrls];
  for (const arr of lists) if (Array.isArray(arr)) arr.forEach(add);
  return out.slice(0, 9);
}

function buildSeedanceDirection(body, ctx, durationSec) {
  const fixoRaw = body?.directorLock || body?.nxDirectorLock || null;
  const fixo =
    fixoRaw && typeof fixoRaw === "object"
      ? { cenarioSeed: Number(fixoRaw.cenarioSeed), luzSeed: Number(fixoRaw.luzSeed) }
      : null;
  const nomeEn = sanitizeTrademarks(body?.nomeProduto || body?.productName || "", "en").text;
  const detEn = sanitizeTrademarks(body?.detalhesProduto || body?.productDetails || body?.visualDescription || "", "en").text;
  return gerarDirecaoCinematografica({
    nicho: body?.nicheKey || body?.productCategory || body?.categoriaForcada || (ctx.isWatch ? "watch" : ""),
    nomeProduto: cleanInlineText(nomeEn, 80) || (ctx.isWatch ? "watch" : "product"),
    detalhesProduto: cleanInlineText(detEn, 160),
    detalheMacro: cleanInlineText(body?.detalheMacro || body?.macroDetail || "", 100),
    duracaoSegundos: durationSec,
    historico: Array.isArray(body?.usedDirectionSignatures) ? body.usedDirectionSignatures.slice(-300) : [],
    fixo: fixo && Number.isFinite(fixo.cenarioSeed) ? fixo : null,
    papel: ctx.isHuman || /hands/.test(ctx.role) ? "hands" : "product",
  });
}

function budgetSummary(env) {
  const cfg = getRuntimeConfig(env);
  const perDuration = {};
  const engineModel = VIDEO_ENGINE_CHAINS[cfg.videoEngine][0];
  for (const d of [10, 15, 20, 30]) {
    const plan = planClip(d, cfg, engineModel, clipSecondsForModel(engineModel, {}, d));
    perDuration[`${d}s`] = {
      model: plan.model,
      clips: plan.clipsNeeded,
      estClipsUsd: plan.totalClipsUsd,
      estClipsBrl: plan.totalClipsBrl,
      estVideoBrl: plan.estVideoBrl,
      budgetBrl: plan.budgetBrl,
      fits: plan.fits,
    };
  }
  return {
    videoEngine: cfg.videoEngine,
    lockedModel: engineModel,
    fallbackChain: VIDEO_ENGINE_CHAINS[cfg.videoEngine],
    resolution: cfg.resolution,
    usdToBrl: cfg.usdToBrl,
    budgetBrl10s: cfg.budgetBrl10s,
    budgetBrl30s: cfg.budgetBrl30s,
    enforceBudget: cfg.enforceBudget,
    perDuration,
  };
}

// ============================================================================
// v48: ROTEIRO DE NARRAÇÃO INÉDITO VIA IA (temperature 0.95 + ângulo de copy sorteado)
// ============================================================================
const SCRIPT_LLM_MODELS = ["google/gemini-2.5-flash", "openai/gpt-4.1", "google/gemini-2.0-flash-001"];

async function falSyncFetch(endpointPath, falKey, bodyObj, timeoutMs = 25000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(`${FAL_SYNC_BASE}/${String(endpointPath).replace(/^\/+/, "")}`, {
      method: "POST",
      headers: { Authorization: `Key ${falKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(bodyObj),
      signal: ctrl.signal,
    });
    const json = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data: json };
  } catch (err) {
    return { ok: false, status: 504, data: { error: err?.message || "timeout" } };
  } finally {
    clearTimeout(timer);
  }
}

function cleanScriptOutput(raw) {
  let s = String(raw || "")
    .replace(/```[a-z]*|```/gi, "")
    .replace(/\*\*|__/g, "")
    .replace(/^\s*(roteiro|narra[cç][aã]o|script|texto)\s*[:\-–]\s*/i, "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/#[\p{L}\p{N}_]+/gu, "")
    .replace(/\*\*|__|\*/g, "")
    .replace(/\[[^\]]{0,40}\]/g, "")
    .replace(/^["“”']+|["“”']+$/g, "")
    .replace(/\s*\n+\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  s = s.replace(/R\$\s*\d+[.,]?\d*/g, "");
  return s;
}

async function generateNarrationScript(body, falKey) {
  const nome = sanitizeTrademarks(String(body.productName || body.nomeProduto || "").trim(), "pt").text || "este produto";
  const curto = sanitizeTrademarks(String(body.shortName || "").trim(), "pt").text || nome;
  const visual = sanitizeTrademarks(String(body.visualDescription || body.detalhesProduto || "").trim(), "pt").text.slice(0, 200);
  const macro = String(body.macroDetail || body.detalheMacro || "").trim().slice(0, 100);
  const sec = Math.min(60, Math.max(5, Number(body.durationSec || body.duration || 10) || 10));
  const targetChars = Math.min(900, Math.max(120, Number(body.targetChars) || (sec <= 12 ? 205 : sec <= 17 ? 308 : sec <= 24 ? 410 : 615)));
  const platform = String(body.platform || "tiktok").toLowerCase();
  const nicho = resolverNichoCinema(body.nicheKey || body.nicheId || body.productCategory || "", `${nome} ${visual}`);
  const copy = sortearAnguloCopy(Array.isArray(body.usedCopyAngles) ? body.usedCopyAngles.slice(-4) : []);
  const anteriores = (Array.isArray(body.previousScripts) ? body.previousScripts : [])
    .slice(-3)
    .map((t) => String(t || "").slice(0, 160))
    .filter(Boolean);
  const temperature = Math.min(1.3, Math.max(0.2, Number(body.temperature ?? 0.95)));
  const ctaPlat =
    platform.includes("insta") || platform.includes("reels")
      ? "chame para tocar no link/produto marcado"
      : platform.includes("shopee")
        ? "chame para tocar no produto aqui embaixo"
        : "chame para tocar no carrinho laranja aqui embaixo";

  const systemPrompt =
    "Você é um copywriter brasileiro especialista em vídeos campeões de vendas do TikTok Shop. Escreve narrações curtas, naturais, faladas em português do Brasil, sem clichês robóticos.";
  const prompt = [
    `Escreva UMA narração inédita em português do Brasil para um vídeo vertical de ${sec} segundos vendendo: "${curto}".`,
    visual ? `Características físicas reais: ${visual}.` : "",
    macro ? `Detalhe físico de destaque: ${macro}.` : "",
    `Nicho: ${nicho}. Ângulo de copy obrigatório: ${copy.nome} — ${copy.instrucao}.`,
    `Estrutura: gancho forte na primeira frase (até 8 palavras) → benefício concreto ligado às características físicas → prova/desejo → CTA final que ${ctaPlat}.`,
    `Tamanho: entre ${Math.round(targetChars * 0.9)} e ${Math.round(targetChars * 1.1)} caracteres.`,
    "Regras: NUNCA cite marcas registradas nem nomes de modelos famosos; não invente preço, desconto, frete ou números de estoque; não prometa resultados médicos; sem emojis, sem hashtags, sem aspas, sem rótulos como 'Gancho:'; um único parágrafo de texto corrido pronto para locução.",
    anteriores.length ? `Não repita ganchos nem frases destes roteiros anteriores: ${anteriores.map((t) => `«${t}»`).join(" ")}` : "",
    `Variação #${String(body.variationNonce || Date.now()).slice(-12)}. Responda SOMENTE com o texto da narração.`,
  ]
    .filter(Boolean)
    .join("\n");

  let lastErr = "";
  for (const model of SCRIPT_LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm", falKey, {
      model,
      system_prompt: systemPrompt,
      prompt,
      temperature,
      max_tokens: 600,
    });
    const raw = r.ok ? extractTextOutput(r.data) : "";
    if (!raw) {
      lastErr = formatFalError(r.data, `HTTP ${r.status}`);
      continue;
    }
    const cleaned = cleanScriptOutput(raw);
    const scan = sanitizeTrademarks(cleaned, "pt");
    const text = scan.text.replace(/\s{2,}/g, " ").trim();
    if (text.length < 60) {
      lastErr = "roteiro curto demais";
      continue;
    }
    return { ok: true, text, model, copy, nicho, removedBrands: scan.removed, temperature };
  }
  return { ok: false, error: lastErr || "Falha ao gerar roteiro na IA." };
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
    return jsonResponse({
      ok: true,
      defaultClipModel: DEFAULT_CLIP_MODEL,
      clipModels: Object.keys(CLIP_MODEL_TIERS),
      clipBudget: budgetSummary(context.env),
      ...listarOpcoesInterface(),
    });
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

// TRAVA: qualquer modelo pedido (veo, kling, sora, seedance, ltx, wan 2.1...) → Wan 2.2 A14B
function resolveAllowedClipModel(_body) {
  return CLIP_MODEL_WAN22_A14B;
}

function categoriaForcadaRaw(body) {
  return String(body?.categoriaForcada ?? body?.categoria ?? "");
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

  // v48: padrões específicos do nicho real (nunca "rótulo frontal" para relógio/eletrônico)
  const nichoPadrao = descricaoPadraoNicho(
    body?.nicheKey || body?.productCategory || categoriaForcadaRaw(body),
    `${nomeProduto} ${detalhesProduto}`
  );
  const macroInvalido =
    /r[oó]tulo/i.test(detalheMacro) && ["relogios", "tech", "oculos", "calcados", "bolsas_joias", "moda"].includes(nichoPadrao.nicho);

  return {
    nomeProduto: nomeProduto || "premium commercial product",
    detalhesProduto: detalhesProduto || nichoPadrao.visual_description,
    detalheMacro: (!macroInvalido && detalheMacro) || nichoPadrao.macro_detail,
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
      return jsonResponse({
        ok: true,
        defaultClipModel: DEFAULT_CLIP_MODEL,
        clipModels: Object.keys(CLIP_MODEL_TIERS),
        clipBudget: budgetSummary(env),
        ...listarOpcoesInterface(),
      });
    }

    if (action === "sanitize_script") {
      const lang = String(body.lang || "pt").toLowerCase() === "en" ? "en" : "pt";
      const result = sanitizeTrademarks(String(body.text ?? body.script ?? ""), lang);
      return jsonResponse({ ok: true, text: result.text, removedBrands: result.removed });
    }

    if (action === "select_prompt") {
      const opcoes = extractProductSelectionParams(body, 6);
      const quantidade = Math.min(10, Math.max(1, Number(body?.quantidade || 1)));
      if (quantidade > 1) {
        const pacote = sanitizeScriptFieldsDeep(gerarPacoteMultiContas(opcoes, quantidade));
        return jsonResponse({
          ok: true,
          defaultClipModel: DEFAULT_CLIP_MODEL,
          pacote,
          selecao: pacote[0],
        });
      }
      const selecao = sanitizeScriptFieldsDeep(selecionarMelhorPrompt(opcoes));
      return jsonResponse({
        ok: true,
        defaultClipModel: DEFAULT_CLIP_MODEL,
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

    // v48: roteiro de narração inédito (0 créditos, exige login)
    if (action === "generate_script") {
      const gen = await generateNarrationScript(body, falKey);
      if (!gen.ok) {
        return jsonResponse({ error: gen.error, code: "SCRIPT_LLM_FAILED" }, 502);
      }
      const narrationText = expandPtBrUnitsForSpeech(gen.text);
      return jsonResponse({
        ok: true,
        status: "COMPLETED",
        script: narrationText,
        narrationText,
        text: narrationText,
        engine: `fal-ai/any-llm:${gen.model}`,
        temperature: gen.temperature,
        anguloCopy: gen.copy,
        nicho: gen.nicho,
        removedBrands: gen.removedBrands,
        charged: 0,
      });
    }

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

    // MODO HÍBRIDO INSTANTÂNEO DE TRILHA (0 CRÉDITOS, 0 SEGUNDOS DE ESPERA)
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

    // Planejamento do clipe (v48): motor primário do VIDEO_ENGINE (orçamento apenas informativo, salvo enforce=true)
    let clipPlan = null;
    let videoEngine = VIDEO_ENGINE;
    const totalVideoSeconds = resolveTotalVideoSeconds(body);
    if (action === "submit_clip") {
      videoEngine = resolveVideoEngine(body, runtimeCfg);
      const primaryModel = VIDEO_ENGINE_CHAINS[videoEngine][0];
      clipPlan = planClip(totalVideoSeconds, runtimeCfg, primaryModel, clipSecondsForModel(primaryModel, body, totalVideoSeconds));
      if (runtimeCfg.enforceBudget && !clipPlan.fits) {
        return jsonResponse({
          error: `Este vídeo de ${totalVideoSeconds}s custaria ~R$ ${clipPlan.estVideoBrl.toFixed(2)} e ultrapassa o teto de R$ ${clipPlan.budgetBrl.toFixed(2)}. Reduza a duração ou troque o motor de vídeo.`,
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
      creditCost = CLIP_MODEL_TIERS[clipPlan.model] || 3;
      actionDesc = `${ACTION_DESCRIPTIONS.submit_clip} (${CLIP_MODEL_LABELS[clipPlan.model]} ${clipPlan.clipSeconds}s)`;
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

      // Cenário épico do nicho (apenas cenas de produto/relógio herói, não humanas nem macro)
      const sceneCtx = detectClipContext(body, scenePromptText);
      const nicheKey = isTechHardwareScenePhoto ? "tech" : nicheKeyFromCtx(sceneCtx);
      const dryOnly = body.apenasAmbienteSeco === true || body.dryOnly === true || nicheKey === "tech";
      const wantsEpic = action === "submit_scene" && body.epicSet !== false && body.epicScene !== false;
      const epicSet = wantsEpic && (isProductScenePhoto || isWatchHeroScene) ? buildEpicNicheSet(nicheKey, dryOnly) : "";
      // v48: limpeza de logotipos/marcas SEMPRE ativa (salvo keepBrandOnProduct === true)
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
      finalScenePrompt = `${finalScenePrompt} ${PRODUCT_GEOMETRY_LOCK}`;
      if (isWatchScenePhoto) finalScenePrompt = `${finalScenePrompt} ${WATCH_GEOMETRY_DETAIL_LOCK}`;
      if (debrand) finalScenePrompt = `${finalScenePrompt} ${isWatchScenePhoto ? WATCH_DEBRAND_CLAUSE : PRODUCT_DEBRAND_CLAUSE} ${IMAGE_FIDELITY_CLEAN_LOCK}`;
      finalScenePrompt = finalScenePrompt.replace(/\s{2,}/g, " ").trim();

      sceneMeta = {
        niche: nicheKey,
        epicSetApplied: epicApplied || (Boolean(epicSet) && promptHasEpic),
        geometryLock: true,
        debranded: debrand,
      };

      let inputPayload;
      const isEditChainModel = SCENE_EDIT_CHAIN.includes(usedEndpoint);

      if (isEditChainModel && resolvedImageList.length > 0) {
        // v48: Nano Banana 2.1 Edit → Flux-3 Edit → Nano Banana Edit (fallback automático)
        const chain = SCENE_EDIT_CHAIN.slice(SCENE_EDIT_CHAIN.indexOf(usedEndpoint));
        const tried = [];
        for (const ep of chain) {
          let payload;
          if (ep === SCENE_MODEL_NB21_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: resolvedImageList, aspect_ratio: "9:16", num_images: 1, output_format: outFmt, resolution: "2K", limit_generations: true };
          } else if (ep === SCENE_MODEL_FLUX3_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: resolvedImageList, aspect_ratio: "9:16", resolution: "2k", output_format: outFmt === "png" ? "png" : "jpeg", enable_prompt_expansion: false };
          } else {
            payload = { prompt: finalScenePrompt, image_urls: resolvedImageList, aspect_ratio: "9:16", num_images: 1, output_format: outFmt };
          }
          upstream = await falFetch(ep, falKey, "POST", payload);
          tried.push({ endpoint: ep, ok: Boolean(upstream?.ok), status: upstream?.status });
          usedEndpoint = ep;
          if (upstream && upstream.ok) break;
        }
        sceneMeta.engineChain = tried;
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
      if (inputPayload) upstream = await falFetch(usedEndpoint, falKey, "POST", inputPayload);
    } else if (action === "describe_product") {
      const engIdx = Number(body.engineIndex || 0);
      // v48: exemplos de macro POR NICHO — "rótulo" só para embalagens com rótulo (nunca relógios/eletrônicos)
      const visionPrompt =
        promptText ||
        "Analyze the exact physical product in this image (identify its product type first). Return ONLY valid JSON with three keys in Brazilian Portuguese (no markdown, no code fences, no extra text): " +
          '{"product_name": "nome comercial curto e claro em português com tipo de produto e peso/volume se visível (2 a 6 palavras, ex: Creatina 300g, Relógio Cronógrafo Prata, Fone Bluetooth TWS). NUNCA inclua marcas registradas (Invicta, Rolex, Apple, Nike, Dior etc.) — use termo genérico", ' +
          '"visual_description": "SOMENTE características físicas visíveis em português: formato, cores, materiais, partes (ex.: caixa, bisel, mostrador, botões, portas, tampa, alças, solado) em até 140 caracteres, sem texto de venda e sem marcas", ' +
          '"macro_detail": "3 a 6 palavras em português com o melhor detalhe FÍSICO para macro 100mm, coerente com o tipo do produto. Exemplos: relógio → mostrador com subdiais, parafusos do bisel e coroa; eletrônico/fone → botões, portas e grade do alto-falante; perfume → facetas do vidro e válvula spray; tênis → costura do cabedal e solado; roupa → trama do tecido e costuras; joia → fecho e brilho do metal; pote/suplemento/cosmético → textura do produto, tampa e lacre. Use rótulo APENAS se for embalagem com rótulo impresso."}';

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

      // 2) Prompt com trava anatômica + cenário épico + blindagem de marca
      const ctx = detectClipContext(body, promptText);
      const rawBrandSource = `${body.nomeProduto || ""} ${body.productName || ""} ${body.detalhesProduto || ""} ${promptText}`;
      ctx.epic = body.epicSet !== false && body.epicScene !== false;
      ctx.debrand = body.keepBrandOnProduct !== true || ctx.isWatch || hasTrademark(rawBrandSource);

      const { prompt: clipPrompt, negative: clipNegative } = buildEconomicClipPrompt(
        ctx,
        body,
        stitch.cutIndex,
        stitch.isContinuation
      );

      // Metadados do banco (apenas para UI/trilha — o roteiro de 4 cortes NÃO é enviado ao modelo)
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

      // 3) v48: direção cinematográfica de 5 cortes (gancho → órbita → macro 100mm → mãos → hero lock)
      const chain = VIDEO_ENGINE_CHAINS[videoEngine] || VIDEO_ENGINE_CHAINS[VIDEO_ENGINE];
      const seedanceDuration = resolveSeedanceDuration(body, totalVideoSeconds);
      let direcao = null;
      try {
        direcao = buildSeedanceDirection(body, ctx, Number(seedanceDuration));
      } catch (_) {}

      const sceneRef = resolvedImageUrl || stitch.imageUrl;
      const refImages = collectClipReferenceImages(body, sceneRef);
      const cutIdxSafe = Math.max(0, Math.floor(stitch.cutIndex || 0));
      const singleShotPrompt = direcao
        ? `${clipPrompt} Set and light: ${direcao.cenario}; ${direcao.luz}. Shot: ${direcao.cortes[1 + (cutIdxSafe % 4)].texto}.`.replace(/\s{2,}/g, " ").slice(0, 1800)
        : clipPrompt;

      const attempts = [];
      let usedModel = "";
      let usedPrompt = clipPrompt;
      for (const model of chain) {
        let payload = null;
        let promptForModel = clipPrompt;
        if (model === CLIP_MODEL_SEEDANCE25_REF) {
          if (!direcao || refImages.length === 0) {
            attempts.push({ model, skipped: "sem direção ou sem imagens de referência" });
            continue;
          }
          promptForModel = direcao.prompt;
          payload = buildSeedancePayload({ prompt: promptForModel, imageUrls: refImages, duration: seedanceDuration, seed });
        } else if (model === CLIP_MODEL_H3_MAX) {
          promptForModel = singleShotPrompt;
          payload = buildH3MaxPayload({ prompt: promptForModel, imageUrl: stitch.imageUrl, seed });
        } else {
          payload = buildClipPayload(clipPlan, {
            prompt: clipPrompt,
            negative: clipNegative,
            imageUrl: stitch.imageUrl,
            seed,
            body,
            resolution: runtimeCfg.resolution,
          });
        }
        upstream = await falFetch(model, falKey, "POST", payload);
        if ((!upstream || !upstream.ok) && model === CLIP_MODEL_WAN22_A14B) {
          await new Promise((r) => setTimeout(r, 2500));
          upstream = await falFetch(model, falKey, "POST", payload);
        }
        attempts.push({ model, ok: Boolean(upstream?.ok), status: upstream?.status, ...(upstream?.ok ? {} : { error: formatFalError(upstream?.data, "falha") }) });
        if (upstream && upstream.ok) {
          usedModel = model;
          usedPrompt = promptForModel;
          break;
        }
      }
      usedEndpoint = usedModel || chain[chain.length - 1];
      const finalClipSeconds = clipSecondsForModel(usedEndpoint, body, totalVideoSeconds);
      if (usedModel && usedModel !== clipPlan.model) {
        clipPlan = planClip(totalVideoSeconds, runtimeCfg, usedModel, finalClipSeconds);
      }

      clipMeta = {
        model: usedEndpoint,
        label: CLIP_MODEL_LABELS[usedEndpoint],
        videoEngine,
        engineAttempts: attempts,
        modelLocked: true,
        ...(requestedModel && requestedModel !== usedEndpoint ? { requestedModelIgnored: requestedModel } : {}),
        resolution:
          usedEndpoint === CLIP_MODEL_SEEDANCE25_REF ? SEEDANCE_RESOLUTION : usedEndpoint === CLIP_MODEL_H3_MAX ? H3_MAX_RESOLUTION : runtimeCfg.resolution,
        referenceImagesSent: usedEndpoint === CLIP_MODEL_SEEDANCE25_REF ? refImages.length : 1,
        ...(direcao
          ? {
              direcao: {
                assinatura: direcao.assinatura,
                nicho: direcao.nicho,
                cenario: direcao.cenario,
                luz: direcao.luz,
                cortes: direcao.cortes,
                anguloCopy: direcao.anguloCopy,
              },
            }
          : {}),
        clipSeconds: clipPlan.clipSeconds,
        frames: clipPlan.frames,
        clipsNeeded: clipPlan.clipsNeeded,
        totalVideoSeconds,
        estPerClipUsd: clipPlan.perClipUsd,
        estPerClipBrl: clipPlan.perClipBrl,
        estClipsTotalUsd: clipPlan.totalClipsUsd,
        estClipsTotalBrl: clipPlan.totalClipsBrl,
        estVideoTotalBrl: clipPlan.estVideoBrl,
        videoBudgetBrl: clipPlan.budgetBrl,
        withinBudget: clipPlan.fits,
        enforceBudget: runtimeCfg.enforceBudget,
        downgraded: false,
        stitchSource: stitch.source,
        stitchFrameUrl: stitch.source === "last_frame_extracted" ? stitch.imageUrl : undefined,
        cutIndex: stitch.cutIndex,
        geometryLock: true,
        debranded: ctx.debrand,
        epicMotion: ctx.epic,
        seed,
        prompt: usedPrompt,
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
      // BLINDAGEM ANTI-MARCA: remove Invicta, Rolex, Apple, Nike, Dior... antes de narrar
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