import {
  selecionarMelhorPrompt,
  selecionarMelhorTrilha,
  gerarPacoteMultiContas,
  listarOpcoesInterface,
  NEGATIVE_PROMPT_PADRAO,
} from "./prompts-database.js";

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
// MOTORES DE CLIPE ULTRA-ECONÔMICOS (ÚNICOS PERMITIDOS)
// Veo 3.1, Kling, Sora e Seedance foram REMOVIDOS — nenhum alias leva a eles.
// ============================================================================
const CLIP_MODEL_WAN_13B = "fal-ai/wan/v2.1/1.3b/image-to-video";
const CLIP_MODEL_WAN_I2V = "fal-ai/wan-i2v";
const CLIP_MODEL_LTX_091 = "fal-ai/ltx-video/v0.9.1/image-to-video";
const CLIP_MODEL_LTX_BASE = "fal-ai/ltx-video/image-to-video";

// Créditos cobrados do usuário por clipe (mantido 3 para não alterar o modelo de negócio)
const CLIP_MODEL_TIERS = {
  [CLIP_MODEL_WAN_13B]: 3,
  [CLIP_MODEL_WAN_I2V]: 3,
  [CLIP_MODEL_LTX_091]: 3,
  [CLIP_MODEL_LTX_BASE]: 3,
};

const CLIP_MODEL_LABELS = {
  [CLIP_MODEL_WAN_13B]: "Wan 2.1 1.3B 480p",
  [CLIP_MODEL_WAN_I2V]: "Wan 2.1 14B 480p",
  [CLIP_MODEL_LTX_091]: "LTX-Video 0.9.1",
  [CLIP_MODEL_LTX_BASE]: "LTX-Video",
};

// Custo estimado em US$ por clipe (480p, 81 frames). Ajustável via env FAL_CLIP_COSTS_JSON
// ex: {"fal-ai/wan/v2.1/1.3b/image-to-video":0.05,"fal-ai/wan-i2v":0.2}
const CLIP_COST_USD_DEFAULT = {
  [CLIP_MODEL_WAN_13B]: 0.06,
  [CLIP_MODEL_WAN_I2V]: 0.2,
  [CLIP_MODEL_LTX_091]: 0.04,
  [CLIP_MODEL_LTX_BASE]: 0.04,
};

// TETO: R$ 2,77 (US$ 0,45) por vídeo COMPLETO, inclusive 30s
const VIDEO_BUDGET_USD = 0.45;
const NON_CLIP_RESERVE_USD = 0.05; // cena-base (Nano Banana ~US$ 0,04) + margem de narração
const CLIP_BUDGET_USD = VIDEO_BUDGET_USD - NON_CLIP_RESERVE_USD;
const USD_TO_BRL = 6.16;

// Ordem de preferência/fallback (do melhor custo-benefício ao mais caro)
const ECON_CLIP_CHAIN = [CLIP_MODEL_WAN_13B, CLIP_MODEL_LTX_091, CLIP_MODEL_LTX_BASE, CLIP_MODEL_WAN_I2V];

const DEFAULT_SCENE_MODEL_EDIT = "fal-ai/nano-banana/edit";
const DEFAULT_SCENE_MODEL_T2I = "fal-ai/flux-pro/v1.1";
const DEFAULT_CLIP_MODEL = CLIP_MODEL_WAN_13B;

const WAN_FPS = 16;
const WAN_MIN_FRAMES = 81; // ~5,0s
const WAN_MAX_FRAMES = 100; // ~6,2s

// ============================================================================
// PROMPTS DE VÍDEO (curtos, afirmativos, 1 ação + 1 movimento de câmera por clipe)
// ============================================================================
const CAMERA_MOVES_PRODUCT = [
  "The camera performs a slow, smooth dolly-in toward the product.",
  "The camera moves in a short, slow arc from left to right around the product, creating natural background parallax.",
  "The camera rises slowly in a smooth crane-up move while keeping the product centered.",
  "The camera moves in a short, slow arc from right to left around the product with gentle parallax.",
  "The camera slowly pulls back in a smooth dolly-out, revealing more of the environment.",
  "The camera makes a slow push-in with a slight upward tilt, ending on the front label.",
];

const CAMERA_MOVES_HUMAN = [
  "The camera tracks smoothly in front of the person at chest height with a slow push-in.",
  "The camera glides slowly sideways alongside the person, keeping them centered in frame.",
  "The camera slowly pushes in toward the person's face and the product.",
];

const CLIP_NEG_BASE =
  "static image, still frame, frozen, no motion, slideshow, stutter, jitter, flicker, blurry, low quality, worst quality, jpeg artifacts, overexposed, oversaturated, color shift, subtitles, captions, text overlay, watermark, morphing, warping, melting, deformed, distorted, changing shape, duplicate product, extra objects, cropped product, scene cut, transition";
const CLIP_NEG_PRODUCT =
  "warped label, garbled text, changing logo, extra lid, stacked lids, bent container, stretched product, fast spinning product, floating extra parts";
const CLIP_NEG_HUMAN =
  "deformed hands, extra fingers, fused fingers, missing fingers, extra limbs, distorted face, face morphing, identity change, walking backwards, crowd in background, dropping the product";

// Cláusula afirmativa de lente desobstruída nas cenas humanas (foto-base)
const OPEN_LENS_TRACKING_CLAUSE =
  "completely open unobstructed full-bleed camera lens view edge to edge across wide clear empty foreground air directly in front of the person, smooth steady direct tracking glide";

// Foto-base de produto: produto MAIOR no quadro (~42%) para o rótulo sobreviver ao vídeo 480p
const PRODUCT_SCENE_SOLO_PREFIX =
  "SOLO PRODUCT HERO SHOT (VERTICAL 9:16): The single product from Reference Image 1, centered in the middle of the frame and occupying about 42% of the frame width, fully visible with comfortable space above its cap and on both sides, standing on a matte studio plinth inside a rich full-bleed commercial environment that fills all four corners with soft depth-of-field background.";

const PRODUCT_SCENE_CENTERPIECE_LOCK =
  "FIDELITY LOCK: exact original shape, proportions, cap/lid color, single front label and typography identical to Reference Image 1; sharp focus on the product, soft even key light with a gentle rim light.";

const TECH_SCENE_SOLO_PREFIX =
  "SOLO HARDWARE HERO SHOT (VERTICAL 9:16): Only the single main assembled device from Reference Image 1, centered and occupying about 40% of the frame width, fully visible with clear margins, on a clean dry matte studio plinth, exact casing shape and colors, crisp specular highlights, softly blurred studio background filling the whole frame.";

const ACTION_CREDIT_COSTS = {
  get_options: 0,
  select_prompt: 0,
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

// Foto-base de produto: remove acessórios soltos e normaliza a escala para ~42% (produto legível em 480p)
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
// ORÇAMENTO DE CLIPES (garante teto R$ 2,77 por vídeo completo em 10/15/20/30s)
// ============================================================================
function clampNum(raw, min, max, fallback) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function getClipCostTable(env) {
  const table = { ...CLIP_COST_USD_DEFAULT };
  try {
    const overrides = JSON.parse(env?.FAL_CLIP_COSTS_JSON || "{}");
    for (const [k, v] of Object.entries(overrides || {})) {
      const n = Number(v);
      if (Object.prototype.hasOwnProperty.call(table, k) && Number.isFinite(n) && n > 0) table[k] = n;
    }
  } catch (_) {}
  return table;
}

function isWanModel(model) {
  return String(model || "").includes("wan");
}

function wanFramesForSeconds(sec) {
  const frames = Math.round(Number(sec || 5) * WAN_FPS) + 1;
  return Math.min(WAN_MAX_FRAMES, Math.max(WAN_MIN_FRAMES, frames));
}

function clipSecondsFor(model, frames) {
  // LTX gera ~5s por clipe; Wan = (frames - 1) / 16 fps
  return isWanModel(model) ? Math.round(((frames - 1) / WAN_FPS) * 100) / 100 : 5;
}

function estimateClipUsd(model, frames, table) {
  const base = Number(table[model] ?? 0.2);
  // Wan cobra 1,25x acima de 81 frames
  return isWanModel(model) && frames > WAN_MIN_FRAMES ? base * 1.25 : base;
}

function resolveTotalVideoSeconds(body) {
  const raw = Number(
    body?.totalDuration ??
      body?.videoDuration ??
      body?.targetDuration ??
      body?.duracaoTotal ??
      body?.totalSeconds
  );
  // Sem informação do front, assume o PIOR caso (30s) para nunca estourar o teto
  if (!Number.isFinite(raw) || raw <= 0) return 30;
  return Math.min(60, Math.max(5, raw));
}

function planBudgetClip(model, requestedSeconds, totalSeconds, table) {
  const build = (frames) => {
    const clipSeconds = clipSecondsFor(model, frames);
    const clipsNeeded = Math.max(1, Math.ceil(totalSeconds / clipSeconds - 0.01));
    const perClipUsd = estimateClipUsd(model, frames, table);
    const totalUsd = perClipUsd * clipsNeeded;
    return {
      model,
      frames,
      clipSeconds,
      clipsNeeded,
      perClipUsd: Math.round(perClipUsd * 10000) / 10000,
      totalClipsUsd: Math.round(totalUsd * 10000) / 10000,
      fits: totalUsd <= CLIP_BUDGET_USD + 1e-9,
    };
  };
  let plan = build(isWanModel(model) ? wanFramesForSeconds(requestedSeconds) : 0);
  if (!plan.fits && isWanModel(model) && plan.frames > WAN_MIN_FRAMES) {
    const shorter = build(WAN_MIN_FRAMES);
    if (shorter.fits) plan = shorter;
  }
  return plan;
}

function chooseBudgetClipPlan(requestedModel, requestedSeconds, totalSeconds, table) {
  const order = [requestedModel, ...ECON_CLIP_CHAIN.filter((m) => m !== requestedModel)];
  for (const m of order) {
    const plan = planBudgetClip(m, requestedSeconds, totalSeconds, table);
    if (plan.fits) return { ...plan, downgraded: m !== requestedModel, overBudget: false };
  }
  // Nada cabe (ex: vídeo > 30s): usa o mais barato e sinaliza
  const cheapest = order
    .map((m) => planBudgetClip(m, 5, totalSeconds, table))
    .sort((a, b) => a.totalClipsUsd - b.totalClipsUsd)[0];
  return { ...cheapest, downgraded: cheapest.model !== requestedModel, overBudget: true };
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
// COSTURA 10s/15s/20s/30s: usa o ÚLTIMO FRAME do clipe anterior como imagem inicial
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

  const isContinuation = body?.isContinuation === true || (cutIndex > 0 && body?.stitchMode !== "reanchor");
  return {
    imageUrl: fallbackImageUrl || "",
    source: isContinuation ? "frame_from_client" : "reference_image",
    isContinuation,
    cutIndex,
  };
}

// ============================================================================
// CONSTRUÇÃO DE PROMPT DE CLIPE (curto, sem contradições, com movimento explícito)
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
  // Prompts gigantes legados (roteiros de 4 cortes) geram alucinação em modelos econômicos: ignorados
  if (!s || s.length > 320) return "";
  s = s
    .replace(/\b(?:cut|corte|scene|cena)\s*\d+\s*[:\-–]?/gi, "")
    .replace(/\b(?:whip-?pan|crash-?zoom|fpv)\b[^.,;]*/gi, "")
    .replace(/\b\d+\s*(?:-?\s*degrees?|°|graus)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return s.slice(0, 260);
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
  const productName = cleanInlineText(body?.nomeProduto || body?.productName || "", 80) || "the product";
  const productDesc = cleanInlineText(body?.detalhesProduto || body?.productDetails || body?.visualDescription || "", 140);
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
        action = `The same person from the first frame holds the exact ${productName} with both hands at chest height, label facing the camera, hands steady on the product. They breathe naturally, blink, give a small approving nod and a warm smile.`;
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
    parts.push(CAMERA_MOVES_HUMAN[idx % CAMERA_MOVES_HUMAN.length]);
    parts.push("Natural body movement, realistic blinking and breathing, soft even lighting, background softly out of focus.");
  } else {
    parts.push(
      `Premium vertical commercial video of ${productName}${productDesc ? ` (${productDesc})` : ""}, the exact same product shown in the first frame, centered in frame.`
    );
    if (ctx.isWatch) {
      parts.push("The watch stays rigid on its display stand; bright light glints travel across the polished case and metal bracelet while warm bokeh lights shimmer in the background.");
    } else if (ctx.isTech) {
      parts.push("The device stays completely rigid with its exact casing shape and colors; bright specular highlights glide along its edges while thin haze drifts slowly behind it.");
    } else if (ctx.isBottle) {
      parts.push("The product stands upright and completely rigid; its cap, proportions and front label never change. Soft light reflections slide slowly across its surface, fine mist and dust particles float through the air, and the background bokeh drifts gently.");
    } else {
      parts.push("The product stays completely rigid with its exact shape, colors and details; soft light reflections move slowly across its surface while atmospheric particles drift in the background.");
    }
    parts.push(CAMERA_MOVES_PRODUCT[idx % CAMERA_MOVES_PRODUCT.length]);
  }

  if (customMotion) parts.push(`Motion detail: ${customMotion}.`);

  if (isContinuation) {
    parts.push("This shot continues seamlessly from the first frame: same lighting, same colors, same composition and the same product with identical shape, label and colors.");
  }

  parts.push("Photorealistic, smooth continuous motion, sharp focus, single continuous shot.");

  const prompt = parts.join(" ").replace(/\s{2,}/g, " ").trim().slice(0, 950);

  let negative = `${CLIP_NEG_BASE}, ${ctx.isHuman ? CLIP_NEG_HUMAN : CLIP_NEG_PRODUCT}`;
  const customNeg = String(body?.negativePrompt || "").trim();
  if (customNeg && customNeg.length <= 300) negative = `${negative}, ${customNeg}`;
  negative = negative.slice(0, 700);

  return { prompt, negative };
}

function buildClipPayload(plan, { prompt, negative, imageUrl, seed, body }) {
  const isLtx = plan.model.includes("ltx");
  if (isLtx) {
    return {
      prompt,
      negative_prompt: negative,
      image_url: imageUrl,
      num_inference_steps: Math.round(clampNum(body?.numInferenceSteps ?? body?.num_inference_steps, 20, 50, 40)),
      guidance_scale: clampNum(body?.guideScale ?? body?.guide_scale ?? body?.guidanceScale, 2, 5, 3.5),
      seed,
    };
  }
  return {
    prompt,
    negative_prompt: negative,
    image_url: imageUrl,
    num_frames: plan.frames || WAN_MIN_FRAMES,
    frames_per_second: WAN_FPS,
    resolution: "480p",
    aspect_ratio: "auto", // herda o 9:16 da imagem → sem recorte/esticamento do produto
    num_inference_steps: Math.round(clampNum(body?.numInferenceSteps ?? body?.num_inference_steps, 20, 40, 30)),
    guide_scale: clampNum(body?.guideScale ?? body?.guide_scale ?? body?.guidanceScale, 3, 7, 5),
    shift: clampNum(body?.shift, 1, 8, 3), // 3.0 = recomendado para 480p (menos deriva estrutural)
    seed,
    enable_safety_checker: false,
    enable_prompt_expansion: false, // expansão automática = principal fonte de alucinação
  };
}

function budgetSummary(env) {
  const table = getClipCostTable(env);
  const durations = [10, 15, 20, 30];
  const perDuration = {};
  for (const d of durations) {
    const plan = chooseBudgetClipPlan(DEFAULT_CLIP_MODEL, 5, d, table);
    perDuration[`${d}s`] = {
      model: plan.model,
      clips: plan.clipsNeeded,
      estClipsUsd: plan.totalClipsUsd,
      estClipsBrl: Math.round(plan.totalClipsUsd * USD_TO_BRL * 100) / 100,
    };
  }
  return {
    videoBudgetUsd: VIDEO_BUDGET_USD,
    videoBudgetBrl: Math.round(VIDEO_BUDGET_USD * USD_TO_BRL * 100) / 100,
    clipBudgetUsd: CLIP_BUDGET_USD,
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

export async function onRequestGet(context) {
  const urlObj = new URL(context.request.url);
  const actionParam = String(urlObj.searchParams.get("action") || "").trim().toLowerCase();

  // Permite ao index.html carregar Modelos, vídeos de exemplo e Trilhas sem gastar créditos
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

// Qualquer pedido legado (veo, kling, sora, seedance...) cai no motor econômico padrão
function resolveAllowedClipModel(body) {
  const cleaned = resolveModelCandidate(body).toLowerCase();
  if (Object.prototype.hasOwnProperty.call(CLIP_MODEL_TIERS, cleaned)) return cleaned;
  if (["wan_i2v", "wan-i2v", "wan14b", "wan_14b", "wan-14b"].includes(cleaned)) return CLIP_MODEL_WAN_I2V;
  if (["ltx", "ltx-video", "ltx_video", "ltxv"].includes(cleaned)) return CLIP_MODEL_LTX_091;
  return DEFAULT_CLIP_MODEL;
}

function extractProductSelectionParams(body, fallbackDuration = 6) {
  const nomeProduto = String(
    body?.nomeProduto ?? body?.productName ?? body?.produto ?? ""
  ).trim();
  const detalhesProduto = String(
    body?.detalhesProduto ?? body?.productDetails ?? body?.visualDescription ?? body?.visual_description ?? ""
  ).trim();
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

    if (action === "select_prompt") {
      const opcoes = extractProductSelectionParams(body, 6);
      const quantidade = Math.min(10, Math.max(1, Number(body?.quantidade || 1)));
      if (quantidade > 1) {
        const pacote = gerarPacoteMultiContas(opcoes, quantidade);
        return jsonResponse({
          ok: true,
          defaultClipModel: DEFAULT_CLIP_MODEL,
          pacote,
          selecao: pacote[0],
        });
      }
      const selecao = selecionarMelhorPrompt(opcoes);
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

    // Planejamento de clipe dentro do teto R$ 2,77 (antes de cobrar créditos)
    let clipPlan = null;
    const clipCostTable = getClipCostTable(env);
    const requestedClipSeconds = clampNum(body.duration, 4, 7, 5);
    const totalVideoSeconds = resolveTotalVideoSeconds(body);
    if (action === "submit_clip") {
      clipPlan = chooseBudgetClipPlan(
        resolveAllowedClipModel(body),
        requestedClipSeconds,
        totalVideoSeconds,
        clipCostTable
      );
    }

    let creditCost = Object.prototype.hasOwnProperty.call(ACTION_CREDIT_COSTS, action)
      ? ACTION_CREDIT_COSTS[action]
      : 1;
    let actionDesc = ACTION_DESCRIPTIONS[action] || "Geração no estúdio";

    if (action === "submit_clip" && clipPlan) {
      creditCost = CLIP_MODEL_TIERS[clipPlan.model] || 3;
      actionDesc = `${ACTION_DESCRIPTIONS.submit_clip} (${CLIP_MODEL_LABELS[clipPlan.model] || "Econômico"} ${clipPlan.clipSeconds}s)`;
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

    if (action === "submit_scene" || action === "generate_angle") {
      usedEndpoint = action === "generate_angle" ? DEFAULT_SCENE_MODEL_EDIT : resolvedSceneModel;
      // TRAVA OBRIGATÓRIA 9:16 EM TODAS AS IMAGENS E ÂNGULOS 3D
      const outFmt = action === "generate_angle" ? "png" : "jpeg";

      const rawSceneRole = String(body.sceneRole || "").toLowerCase();
      const rawSceneCat = String(body.productCategory || body.categoriaForcada || body.categoria || "").toLowerCase();
      const isWatchScenePhoto =
        rawSceneCat === "watch" ||
        rawSceneRole === "person_watch_check" ||
        /\b(watch|relogio|relógio|cronografo|cronógrafo|smartwatch|wrist)\b/i.test(`${body.nomeProduto || ""} ${body.productName || ""} ${promptText}`);
      const isHumanScenePhoto =
        action === "submit_scene" &&
        (rawSceneRole === "person_action_1" ||
          rawSceneRole === "person_action_2" ||
          (/\b(brazilian woman|brazilian man|brazilian person|brazilian athlete|three-quarter profile|master suite|upscale architectural suite|shoulders-up portrait|fitness gym|park running trail)\b/i.test(promptText) &&
            !isWatchScenePhoto));
      const isMacroScenePhoto =
        /\b(extreme\s+100mm|super\s+macro|macro\s+close-up|filling\s+9[05]%)\b/i.test(promptText);
      const isProductScenePhoto =
        action === "submit_scene" &&
        !isHumanScenePhoto &&
        !isWatchScenePhoto &&
        !isMacroScenePhoto;

      const isTechHardwareScenePhoto =
        isProductScenePhoto &&
        (rawSceneCat === "audio" ||
          rawSceneCat === "tech" ||
          rawSceneCat === "vr" ||
          /\b(fone|fones|earbud|earbuds|earhook|earphone|earphones|airpod|headphone|bluetooth|tws|mouse|teclado|carregador|powerbank|camera|microfone|speaker|headset|vr)\b/i.test(
            `${body.nomeProduto || ""} ${body.productName || ""} ${promptText}`
          ));

      const isSecondProductScenePhoto =
        isProductScenePhoto &&
        (rawSceneRole === "product_kinetic_2" ||
          rawSceneRole === "product_showcase" ||
          /\bSCENE\s*3\b|SECOND\s+CINEMATIC/i.test(promptText));

      let cleanedScenePrompt =
        !isWatchScenePhoto && promptText
          ? sanitizeLiteralLetterMarkings(promptText)
          : promptText;

      if (isProductScenePhoto && cleanedScenePrompt) {
        cleanedScenePrompt = sanitizeProductScenePrompt(cleanedScenePrompt, isSecondProductScenePhoto, isTechHardwareScenePhoto);
      }

      let finalScenePrompt =
        cleanedScenePrompt || "Ultra-realistic 9:16 vertical commercial studio product photograph";

      const isCleanV42Scene = String(body.promptMode || "").toLowerCase() === "clean_v42";
      const isHandheldDualRefAfter =
        rawSceneRole === "person_action_2" &&
        resolvedImageList.length >= 2 &&
        !isWatchScenePhoto &&
        !["beauty", "perfume", "audio", "women_fashion", "fashion", "sunglasses", "footwear", "vr"].includes(rawSceneCat);
      const hasSoloLock = /SOLO (?:CENTERPIECE STAGE LOCK|PRODUCT HERO SHOT|HARDWARE HERO SHOT)/i.test(cleanedScenePrompt || "");

      if (isHumanScenePhoto && cleanedScenePrompt && !/unobstructed full-bleed camera lens/i.test(cleanedScenePrompt)) {
        const frontalTwoHandLock =
          isHandheldDualRefAfter && !/symmetrical/i.test(cleanedScenePrompt)
            ? " Symmetrical straight-on frontal pose facing the camera, other equipment stored neatly in the softly blurred background, left hand supporting the left side and right hand supporting the right side of the single product from Reference Image 2, centered at chest height, label facing the camera."
            : "";
        finalScenePrompt = `${cleanedScenePrompt}${frontalTwoHandLock} ${OPEN_LENS_TRACKING_CLAUSE}.`;
      } else if (isProductScenePhoto && cleanedScenePrompt && !isCleanV42Scene && !hasSoloLock) {
        finalScenePrompt = isTechHardwareScenePhoto
          ? `${TECH_SCENE_SOLO_PREFIX} ${cleanedScenePrompt}`
          : `${PRODUCT_SCENE_SOLO_PREFIX} ${cleanedScenePrompt} ${PRODUCT_SCENE_CENTERPIECE_LOCK}`;
      }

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
      const visionPrompt =
        promptText ||
        "Analyze the exact physical product in this image (read brand, product type, weight/volume printed on the label). Return ONLY valid JSON with three keys in Brazilian Portuguese (no markdown, no code fences, no extra text): " +
          '{"product_name": "nome comercial curto e claro em português com marca e peso/volume se visível (2 a 6 palavras, ex: Creatina FTW 300g)", ' +
          '"visual_description": "descrição física fiel em português do formato, cores, tampa, acabamento e detalhes do rótulo em até 140 caracteres", ' +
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
      // 1) Costura: último frame do clipe anterior (explícito ou extraído) ou imagem enviada
      const stitch = await resolveClipSourceImage(body, falKey, resolvedImageUrl);
      if (!stitch.imageUrl) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Imagem inicial ausente");
        return jsonResponse({
          error: "Envie a imagem da cena (ou o clipe anterior) para gerar o vídeo.",
          refunded: creditCost > 0,
        }, 400);
      }

      // 2) Prompt curto, 1 ação + 1 movimento de câmera, trava de continuidade
      const ctx = detectClipContext(body, promptText);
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
          promptMeta = {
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
          };
        } catch (_) {}
      }

      const seed = resolveClipSeed(body, user.id);
      const payloadOpts = { prompt: clipPrompt, negative: clipNegative, imageUrl: stitch.imageUrl, seed, body };

      usedEndpoint = clipPlan.model;
      upstream = await falFetch(usedEndpoint, falKey, "POST", buildClipPayload(clipPlan, payloadOpts));

      // 3) Fallback ESTRITAMENTE ECONÔMICO e dentro do teto (nunca sobe para motor caro)
      if (!upstream || !upstream.ok) {
        const originalModel = clipPlan.model;
        for (const altModel of ECON_CLIP_CHAIN) {
          if (altModel === originalModel) continue;
          const altPlan = planBudgetClip(altModel, requestedClipSeconds, totalVideoSeconds, clipCostTable);
          if (!altPlan.fits && !clipPlan.overBudget) continue;
          if (clipPlan.overBudget && altPlan.totalClipsUsd > clipPlan.totalClipsUsd) continue;
          const altUp = await falFetch(altModel, falKey, "POST", buildClipPayload(altPlan, payloadOpts));
          if (altUp && altUp.ok) {
            usedEndpoint = altModel;
            upstream = altUp;
            clipPlan = { ...altPlan, downgraded: true, overBudget: !altPlan.fits, fallbackFrom: originalModel };
            break;
          }
        }
      }

      clipMeta = {
        model: clipPlan.model,
        label: CLIP_MODEL_LABELS[clipPlan.model] || clipPlan.model,
        clipSeconds: clipPlan.clipSeconds,
        frames: clipPlan.frames || null,
        clipsNeeded: clipPlan.clipsNeeded,
        totalVideoSeconds,
        estPerClipUsd: clipPlan.perClipUsd,
        estClipsTotalUsd: clipPlan.totalClipsUsd,
        estClipsTotalBrl: Math.round(clipPlan.totalClipsUsd * USD_TO_BRL * 100) / 100,
        videoBudgetBrl: Math.round(VIDEO_BUDGET_USD * USD_TO_BRL * 100) / 100,
        downgraded: Boolean(clipPlan.downgraded),
        overBudget: Boolean(clipPlan.overBudget),
        ...(clipPlan.fallbackFrom ? { fallbackFrom: clipPlan.fallbackFrom } : {}),
        stitchSource: stitch.source,
        stitchFrameUrl: stitch.source === "last_frame_extracted" ? stitch.imageUrl : undefined,
        cutIndex: stitch.cutIndex,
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
      const textClean = expandPtBrUnitsForSpeech(String(body.text || "")).slice(0, 800);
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
      ...(clipMeta ? { clipMeta, clipSeconds: clipMeta.clipSeconds } : {}),
      ...(typeof debit.newBalance === "number" ? { credits: debit.newBalance } : {}),
      charged: creditCost,
    });
  } catch (err) {
    return jsonResponse({ error: "Erro no servidor de geração: " + (err?.message || "erro interno") }, 500);
  }
}