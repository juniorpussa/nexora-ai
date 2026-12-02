import {
  selecionarMelhorPrompt,
  selecionarMelhorTrilha,
  gerarPacoteMultiContas,
  listarOpcoesInterface,
  NEGATIVE_PROMPT_PADRAO,
} from "./prompts-database.js";

const FAL_QUEUE_BASE = "https://fal.run";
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
// ESCADA DE MODELOS DE VÍDEO POR CUSTO — MUDE SÓ ESTE NÚMERO
// 1 = Ultra Econômico (LTX 2.5)  →  fallback automático p/ Tier 2
// 2 = Custo-Benefício (Wan 3.0)  →  fallback automático p/ Tier 3
// 3 = Alta Fidelidade (MiniMax H3) → fallback automático p/ Tier 2
// Se todos falharem → rede de segurança Wan 2.2 A14B (motor validado em produção)
// Override opcional sem redeploy de código: env VIDEO_TIER=1|2|3
// ============================================================================
const VIDEO_TIER = 1;

const CLIP_MODEL_LTX25 = "fal-ai/ltx-2.5/image-to-video";
const CLIP_MODEL_WAN30 = "fal-ai/wan/v3.0/image-to-video";
const CLIP_MODEL_MINIMAX_H3 = "fal-ai/minimax/h3/image-to-video";
const CLIP_MODEL_WAN22_A14B = "fal-ai/wan/v2.2-a14b/image-to-video"; // rede de segurança
const CLIP_SAFETY_NET = true;

const VIDEO_TIER_CONFIG = {
  1: { tier: 1, model: CLIP_MODEL_LTX25, label: "LTX 2.5 (Ultra Econômico)", family: "ltx", shortSec: 3, longSec: 5, resolution: "480p" },
  2: { tier: 2, model: CLIP_MODEL_WAN30, label: "Wan 3.0 (Custo-Benefício)", family: "wan", shortSec: 3, longSec: 5, resolution: "480p" },
  3: { tier: 3, model: CLIP_MODEL_MINIMAX_H3, label: "MiniMax H3 (Alta Fidelidade)", family: "minimax", shortSec: 6, longSec: 6, resolution: "768P" },
};
const SAFETY_NET_CONFIG = { tier: 0, model: CLIP_MODEL_WAN22_A14B, label: "Wan 2.2 A14B (Rede de Segurança)", family: "wan", shortSec: 3, longSec: 5, resolution: "480p" };
const ALL_CLIP_CONFIGS = [...Object.values(VIDEO_TIER_CONFIG), SAFETY_NET_CONFIG];

// Créditos cobrados do usuário por clipe (mantido 3 → modelo de negócio intacto)
const CLIP_CREDIT_COST = 3;
const CLIP_MODEL_TIERS = Object.fromEntries(ALL_CLIP_CONFIGS.map((t) => [t.model, CLIP_CREDIT_COST]));
const CLIP_MODEL_LABELS = Object.fromEntries(ALL_CLIP_CONFIGS.map((t) => [t.model, t.label]));

// Custo REAL estimado por SEGUNDO de vídeo (US$). Ajustável via env FAL_CLIP_COSTS_JSON
const CLIP_COST_USD_PER_SEC_DEFAULT = {
  [CLIP_MODEL_LTX25]: 0.02,
  [CLIP_MODEL_WAN30]: 0.05,
  [CLIP_MODEL_MINIMAX_H3]: 0.08,
  [CLIP_MODEL_WAN22_A14B]: 0.03,
};

// TETOS POR VÍDEO COMPLETO (informativos; só bloqueiam se CLIP_ENFORCE_BUDGET=true)
const BUDGET_BRL_10S = 2.77;
const BUDGET_BRL_30S = 5.5;
const CLIP_ENFORCE_BUDGET = false;
const NON_CLIP_RESERVE_USD = 0.05;
const USD_TO_BRL_DEFAULT = 5.47;

const DEFAULT_SCENE_MODEL_EDIT = "fal-ai/nano-banana/edit";
const DEFAULT_SCENE_MODEL_T2I = "fal-ai/flux-pro/v1.1";
const DEFAULT_CLIP_MODEL = (VIDEO_TIER_CONFIG[VIDEO_TIER] || VIDEO_TIER_CONFIG[1]).model;

const WAN_FPS = 16;
const ESTIMATED_CLIPS_PER_VIDEO = 4;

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
// BLINDAGEM ANTI-TEXTO DISTORCIDO / ANTI-MARCA (imagem + vídeo)
// ============================================================================
const ANTI_TEXT_MODE = "strict";
const ANTI_TEXT_CLAUSE_WATCH =
  "clean unmarked surfaces, minimalist blank watch dial without gibberish text, no distorted letters, no brand logos";
const ANTI_TEXT_CLAUSE_PRODUCT =
  "clean unmarked surfaces without gibberish text, no distorted letters, no brand logos";
const ANTI_TEXT_CLAUSE_KEEP_LABEL =
  "no gibberish text, no distorted letters, no invented brand logos, the original printed label stays sharp and faithful";
const CLIP_NEG_TEXT =
  "gibberish text, distorted letters, misspelled lettering, random characters, fake typography, scrambled dial text, brand logo, brand name, wordmark";

function shouldDebrand(body, isWatch, hasTm) {
  if (body?.keepBrandOnProduct === true) return false;
  return ANTI_TEXT_MODE === "strict" || isWatch || hasTm;
}

function antiTextClauseFor(isWatch, debrand) {
  if (!debrand) return ANTI_TEXT_CLAUSE_KEEP_LABEL;
  return isWatch ? ANTI_TEXT_CLAUSE_WATCH : ANTI_TEXT_CLAUSE_PRODUCT;
}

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
// ============================================================================
const TRADEMARK_RULES_BASE = [
  // ---- Relógios ----
  { brand: "invicta", models: "zeus|bolt|pro\\s*diver|reserve|subaqua|venom|speedway|russian\\s+diver|excursion|aviator|specialty|lupah|coalition\\s+forces|s1\\s+rally|magnum|grand\\s+diver|marvel|dc\\s+comics", pt: "relógio", en: "watch", g: "m" },
  { brand: "rolex", models: "submariner|daytona|datejust|gmt[\\s-]?master(?:\\s*ii)?|yacht[\\s-]?master|day[\\s-]?date|oyster(?:\\s+perpetual)?|explorer|sea[\\s-]?dweller|milgauss|sky[\\s-]?dweller|cosmograph", pt: "relógio", en: "watch", g: "m" },
  { brand: "omega(?!\\s*-?\\s*\\d)", models: "speedmaster|seamaster|constellation|de\\s+ville|aqua\\s+terra|moonwatch|planet\\s+ocean", pt: "relógio", en: "watch", g: "m" },
  { brand: "tag[\\s-]?heuer", models: "carrera|monaco|aquaracer|formula\\s*1|autavia", pt: "relógio", en: "watch", g: "m" },
  { brand: "audemars(?:\\s+piguet)?", models: "royal\\s+oak|offshore", pt: "relógio", en: "watch", g: "m" },
  { brand: "patek(?:\\s+philippe)?", models: "nautilus|aquanaut|calatrava", pt: "relógio", en: "watch", g: "m" },
  { brand: "hublot", models: "big\\s+bang|classic\\s+fusion", pt: "relógio", en: "watch", g: "m" },
  { brand: "cartier", models: "santos|tank|ballon\\s+bleu|panth[eè]re|pasha", pt: "relógio", en: "watch", g: "m" },
  { brand: "breitling", models: "navitimer|superocean|chronomat|avenger|premier", pt: "relógio", en: "watch", g: "m" },
