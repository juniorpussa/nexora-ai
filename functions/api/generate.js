import {
  selecionarMelhorPrompt,
  selecionarMelhorTrilha,
  gerarPacoteMultiContas,
  listarOpcoesInterface,
  NEGATIVE_PROMPT_PADRAO,
} from "./prompts-database.js";

const FAL_QUEUE_BASE = "https://queue.fal.run";

const ALLOWED_SCENE_MODELS = new Set([
  "fal-ai/nano-banana/edit",
  "fal-ai/nano-banana",
  "fal-ai/flux-pro/v1.1",
  "fal-ai/flux-pro/kontext",
  "fal-ai/flux/dev",
  "fal-ai/flux/schnell",
]);

const CLIP_MODEL_TIERS = {
  "fal-ai/veo3.1/lite/image-to-video": 3,
  "fal-ai/bytedance/seedance/v1/lite/image-to-video": 3,
  "fal-ai/veo3.1/fast/image-to-video": 5,
  "fal-ai/kling-video/v2.6/pro/image-to-video": 4,
  "fal-ai/kling-video/v2.1/pro/image-to-video": 4,
  "fal-ai/kling-video/v1.6/pro/image-to-video": 4,
  "fal-ai/kling-video/v2.1/standard/image-to-video": 3,
  "fal-ai/kling-video/v1.6/standard/image-to-video": 3,
  "fal-ai/wan-i2v": 3,
  "fal-ai/wan/v2.1/1.3b/image-to-video": 3,
  "fal-ai/wan-2.1/image-to-video": 3,
  "fal-ai/wan-2.2/image-to-video": 3,
};

const DEFAULT_SCENE_MODEL_EDIT = "fal-ai/nano-banana/edit";
const DEFAULT_SCENE_MODEL_T2I = "fal-ai/flux-pro/v1.1";
// PADRÃO TETO R$ 2,77 (100% VÍDEO REAL • v39 GLOBAL): Veo 3.1 Lite 720p mudo (fallback estritamente econômico)
const DEFAULT_CLIP_MODEL = "fal-ai/veo3.1/lite/image-to-video";

// Blindagem Global v39 (apenas para fallbacks com negative_prompt — NUNCA enviado ao Veo 3.1 Lite)
const FALLBACK_LENS_NEGATIVE_GUARD =
  "circular frame, vignette border, keyhole mask, foreground arch, mirror frame foreground, foreground obstruction, blurry edge mask, dumbbell in hand, extra weight in hand, disappearing dumbbell, second object in hand, holding two different objects, floating letters on LEDs, glowing text on case, scattered loose spare parts, extra loose accessories, spare ear tips, loose cables, wide crowded layout, cropped product edge, oversized giant product, mirror reflection copy underneath, inverted duplicate underneath, duplicate product, second object in background, extra case behind, invented battery bar icon, glowing front screen mutation, duplicated front label on side, repeated brand logo on flank, double branding, double lid, stacked lids, two-tier jar, duplicated cap, extra lid layer, stretched container, darkened lid, black lid replacing colored lid, garbled side text, floating container away from hands, oversized bucket jar in hands, mutated lid color, white lid replacing colored lid, shrunk jar, cable machine, pulley cable, disappearing cable, loose floating handle, frozen statue person, stiff frozen face, raised fist, fist pump, letting go of bottle, releasing container, flat grey background, plain white cutout background, black floating ribbon, dark smoke ribbon";

// Cláusula 100% AFIRMATIVA de lente desobstruída nas cenas humanas (todos os 13 nichos e 10s/15s/20s/30s)
const OPEN_LENS_TRACKING_CLAUSE =
  "completely open unobstructed full-bleed camera lens view edge to edge across wide clear empty foreground air directly in front of the person, smooth steady direct tracking glide";

// Cláusula 100% AFIRMATIVA (v38 GLOBAL • todos os 13 nichos e 10s/15s/20s/30s): composição arquitetônica cheia de borda a borda preservando a escala compacta da imagem de referência (zero "empty space" que gera fundo branco/cinza!)
const PRODUCT_SCENE_SOLO_PREFIX =
  "SOLO CENTERPIECE STAGE LOCK (WIDE ARCHITECTURAL 9:16 FRAMING): Keep the single solitary product from Reference Image 1 at its exact compact centered scale in the middle safe zone with generous atmospheric scene depth above its intact top cap/lid, wide balanced scene margins on both left and right, and a distant matte architectural studio plinth and floor visible below, extending the full-bleed environment seamlessly to all four corners.";

const PRODUCT_SCENE_CENTERPIECE_LOCK =
  "FIDELITY LOCK: Preserve the single product's exact original proportions, vibrant colored intact top cap/lid, single crisp front label and plain matching side walls inside a rich full-bleed edge-to-edge commercial environment.";

const TECH_SCENE_SOLO_PREFIX =
  "SOLO CENTERPIECE STAGE LOCK (PULLED-BACK MEDIUM-WIDE 9:16 FRAMING): Feature EXCLUSIVELY the single solitary primary assembled hardware centerpiece photographed from a pulled-back medium-wide studio distance, centered cleanly in the middle safe zone at ~36% of the frame width with wide open empty margins on left, right, top and bottom above a spotless bare dry matte studio plinth.";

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

// Conversor Global PT-BR de unidades de medida p/ TTS (evita leituras erradas como "300g" -> "300 raras" em todos os 13 nichos)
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

function mergeFallbackNegativePrompt(rawNeg) {
  const base = String(rawNeg || "").trim();
  if (!base) return FALLBACK_LENS_NEGATIVE_GUARD;
  if (base.toLowerCase().includes("keyhole mask")) return base.slice(0, 650);
  return `${FALLBACK_LENS_NEGATIVE_GUARD}, ${base}`.slice(0, 650);
}

function sanitizeHumanLensMotionText(text) {
  const src = String(text || "").trim();
  if (!src) return "";
  return src
    .replace(
      /\b(?:gentle\s+|smooth\s+|fluid\s+|agile\s+)?(?:curved\s+push-in\s+arc|curved\s+push-in|orbital\s+push-in|curved\s+orbital\s+arc|curved\s+tracking\s+arc|curved\s+arc)\b/gi,
      OPEN_LENS_TRACKING_CLAUSE
    )
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Blindagem Global v29/v30/v32: remove siglas/letras literais (ex: R/L markings) de prompts enviados ao Nano Banana e Veo 3.1 Lite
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

// Blindagem Global v30/v32 (Todos os 13 nichos não-relógio): evita repetição de gatilhos repetidos de bateria/LED frontal
function sanitizeProductClipHardwareTriggers(text) {
  const src = String(text || "").trim();
  if (!src) return "";
  return src
    .replace(
      /crisp\s+(?:bright\s+)?legible\s+fixed\s+white\s+digital\s+battery\s+display\s+numerals\s+from\s+frame\s+1,\s*front\s+micro\s+LED\s+dots/gi,
      "exact existing interior readout and subtle exterior surface finish locked from frame 1"
    )
    .replace(
      /crisp\s+legible\s+fixed\s+digital\s+battery\s+readout\s+numerals\s+from\s+frame\s+1,\s*authentic\s+front\s+micro\s+LED\s+dots/gi,
      "exact existing display readout and authentic untouched exterior casing surface from frame 1"
    )
    .replace(/\bdigital\s+battery\s+(?:display|readout)\s+numerals\b/gi, "existing display readout")
    .replace(/\bfront\s+micro\s+LED\s+(?:indicator\s+)?dots\b/gi, "untouched original exterior finish")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Blindagem Global v36 nas fotos abertas de produto (todos os 13 nichos não-relógio e 10s/15s/20s/30s): remove gatilhos macro e trava escala aberta ~27%
function sanitizeProductScenePrompt(text, isSecondProductScene = false, isTechHardwareScene = false) {
  let out = String(text || "").trim();
  if (!out) return "";

  const targetScaleStr = isTechHardwareScene ? "~36% frame width" : "~26% frame width";

  out = out
    .replace(
      /(?:,\s*|\s+e\s+|\s+com\s+|\s+and\s+|\s+with\s+)(?:4\s+|quatro\s+|pares?\s+de\s+|extra\s+|spare\s+|loose\s+)?(?:borrachinhas?|ponteiras?(?:\s+de\s+silicone)?|ear\s*tips?|silicone\s+tips?|cabo(?:\s+de\s+carregamento|\s+usb(?:-c)?)?|usb(?:-c)?\s+cable|charging\s+cable|manual(?:\s+de\s+instrucoes)?|acessorios?\s+extras?|loose\s+accessories?)(?:\s+(?:extras?|avulsas?|soltas?|de\s+reposicao|usb(?:-c)?|de\s+carregamento))?/gi,
      ""
    )
    .replace(/\s*Highlight\s+real\s+craftsmanship\s+detail:[^.]{1,180}\.?/gi, "")
    .replace(/\s+showcasing\s+crisp\s+(?:(?!\b(?:positioned|resting|angled|photographed|suspended|floating|levitating|placed|in\s+a|inside|above|on\s+a)\b)[^.;]){2,140}/gi, "")
    .replace(/~(?:30|31|32|33|35|36|37|38|39|40|41|42|44|45|46|48|50)%\s*(?:frame\s*)?(?:scale|width)/gi, targetScaleStr);

  if (isSecondProductScene && isTechHardwareScene) {
    out = out.replace(
      /\bthe\s+exact\s+(?:"[^"]{2,220}"|product\s+from\s+the\s+reference\s+photo)/i,
      "ONLY the single solitary isolated main assembled primary hardware centerpiece from Reference Image 1 "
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

  // Permite ao index.html carregar os 10 Modelos, vídeos de exemplo e 7 Trilhas sem gastar créditos
  if (actionParam === "get_options" || actionParam === "catalog" || actionParam === "list_options") {
    return jsonResponse({
      ok: true,
      defaultClipModel: DEFAULT_CLIP_MODEL,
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

function resolveAllowedClipModel(body) {
  const cleaned = resolveModelCandidate(body).toLowerCase();
  if (!cleaned || cleaned === "auto" || cleaned === "melhor_opcao" || cleaned === "veo_lite" || cleaned === "veo-lite" || cleaned === "veo3.1-lite" || cleaned === "veo3_lite" || cleaned === "eco_277") {
    return "fal-ai/veo3.1/lite/image-to-video";
  }
  if (cleaned === "seedance_lite" || cleaned === "seedance-lite" || cleaned === "seedance") {
    return "fal-ai/bytedance/seedance/v1/lite/image-to-video";
  }
  if (cleaned === "kling_std" || cleaned === "kling-std" || cleaned === "kling_standard") {
    return "fal-ai/kling-video/v2.1/standard/image-to-video";
  }
  if (cleaned === "veo" || cleaned === "veo3" || cleaned === "veo3.1" || cleaned === "veo_fast") {
    return "fal-ai/veo3.1/fast/image-to-video";
  }
  if (cleaned === "kling") return "fal-ai/kling-video/v2.6/pro/image-to-video";
  return Object.prototype.hasOwnProperty.call(CLIP_MODEL_TIERS, cleaned)
    ? cleaned
    : DEFAULT_CLIP_MODEL;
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

    // AÇÕES GRATUITAS (0 CRÉDITOS) — Catálogo de modelos/trilhas e seleção de prévia antes de gerar
    if (action === "get_options") {
      return jsonResponse({
        ok: true,
        defaultClipModel: DEFAULT_CLIP_MODEL,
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
    const resolvedClipModel = resolveAllowedClipModel(body);
    const isVeoClip = resolvedClipModel.includes("veo");
    const promptText = resolvePromptCandidate(body);

    const isVeoLite = resolvedClipModel.includes("veo3.1/lite");
    const isSeedanceClip = resolvedClipModel.includes("seedance");
    const requestedClipSeconds = Number(body.duration || (isVeoLite ? 6 : (isVeoClip ? 4 : 5)));
    // PADRÃO 100% VÍDEO REAL (TETO R$ 2,77): Veo 3.1 Lite 720p mudo em 6s (US$ 0,18/clipe)
    const veoDurationStr = requestedClipSeconds >= 8 ? "8s" : (requestedClipSeconds >= 6 ? "6s" : "4s");
    const klingDurationStr = requestedClipSeconds > 5 ? "10" : "5";
    const effectiveClipSeconds = isVeoClip
      ? (requestedClipSeconds >= 8 ? 8 : (requestedClipSeconds >= 6 ? 6 : 4))
      : (requestedClipSeconds > 5 ? 10 : 5);

    let creditCost = Object.prototype.hasOwnProperty.call(ACTION_CREDIT_COSTS, action)
      ? ACTION_CREDIT_COSTS[action]
      : 1;
    let actionDesc = ACTION_DESCRIPTIONS[action] || "Geração no estúdio";

    if (action === "submit_clip") {
      const baseClipCost = CLIP_MODEL_TIERS[resolvedClipModel] || 3;
      const isExtended = isVeoClip ? requestedClipSeconds >= 8 : klingDurationStr === "10";
      creditCost = isExtended ? baseClipCost * 2 : baseClipCost;
      const tierLabel = isVeoLite ? "Veo 3.1 Lite 720p" : (isSeedanceClip ? "Seedance Lite 720p" : (isVeoClip ? "Veo 3.1 Fast" : (baseClipCost <= 3 ? "Econômico" : "Cinema Pro")));
      actionDesc = `${ACTION_DESCRIPTIONS.submit_clip} (${tierLabel} ${effectiveClipSeconds}s)`;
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

    if (action === "submit_scene" || action === "generate_angle") {
      usedEndpoint = action === "generate_angle" ? DEFAULT_SCENE_MODEL_EDIT : resolvedSceneModel;
      // TRAVA OBRIGATÓRIA 9:16 EM TODAS AS IMAGENS E ÂNGULOS 3D (PROIBIDO GERAR EM 1:1 OU OUTRO TAMANHO)
      const outFmt = action === "generate_angle" ? "png" : "jpeg";

      // Blindagem Global v32 na foto-base:
      // 1) Cenas humanas (v28 preservada): lente 100% aberta e desobstruída de borda a borda
      // 2) Cenas de produto (v29/v31): remove siglas literais (ex: R/L) e trava unidade principal isolada + margens seguras anti-corte no zoom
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
      if (isHumanScenePhoto && cleanedScenePrompt && !/unobstructed full-bleed camera lens/i.test(cleanedScenePrompt)) {
        const frontalTwoHandLock =
          isHandheldDualRefAfter && !/symmetrical/i.test(cleanedScenePrompt)
            ? " Symmetrical straight-on frontal pose facing directly toward the camera after finishing the previous activity with all other equipment stored neatly in the softly blurred background far behind, left hand firmly supporting the left side of the single product from Reference Image 2 and right hand firmly supporting the right side of the exact same product centered at chest height."
            : "";
        finalScenePrompt = `${cleanedScenePrompt}${frontalTwoHandLock} Completely open unobstructed full-bleed camera lens view edge to edge across wide clear foreground air directly in front of the person.`;
      } else if (isProductScenePhoto && cleanedScenePrompt && !isCleanV42Scene && !/SOLO CENTERPIECE STAGE LOCK/i.test(cleanedScenePrompt)) {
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
      usedEndpoint = resolvedClipModel;

      // Usa automaticamente o Banco de 1.218 Prompts (Veo 3.1 / Kling calibrado) quando ativado ou quando houver dados do produto
      const deveUsarBanco =
        body.usePromptDatabase === true ||
        Boolean(body.nomeProduto || body.productName || body.modeloPreferido || body.conversionModel) ||
        !promptText;

      const rawCutMotion = String(body.motionPrompt || body.prompt || "").trim();
      const hasMultiCutChoreo =
        rawCutMotion.length > 35 &&
        (Boolean(body.sceneRole) ||
          Number.isInteger(body.cutIndex) ||
          /continuous|realistic|lifestyle|fpv|orbit|crash-zoom|whip-pan|top-down|180/i.test(rawCutMotion));

      // Reforço universal 100% AFIRMATIVO (v32 GLOBAL • Todos os 13 nichos e 10s/15s/20s/30s)
      // Cenas humanas (person_action_1 e person_action_2): lente 100% desobstruída de borda a borda com tracking frontal direto e atuação viva.
      // Cenas de produto: preservam integralmente a rotação orbital ampla 180° oposta aprovada (9,9/10).
      const rawRoleLower = String(body.sceneRole || "").toLowerCase();
      const rawCatLower = String(body.productCategory || body.categoriaForcada || body.categoria || "").toLowerCase();
      const combinedDetectTxt = `${body.nomeProduto || ""} ${body.productName || ""} ${rawCutMotion}`;
      const isWatchCategory =
        rawCatLower === "watch" ||
        rawRoleLower === "person_watch_check" ||
        /\b(watch|relogio|relógio|cronografo|cronógrafo|smartwatch)\b/i.test(combinedDetectTxt);
      const isWatchWearCheck = rawRoleLower === "person_watch_check" || rawRoleLower === "person_reaction";
      const isPersonAfterRole = !isWatchWearCheck && rawRoleLower === "person_action_2";
      const isPersonMirrorRole = !isWatchWearCheck && !isPersonAfterRole && rawRoleLower.startsWith("person_action");
      const isGlobalHumanAction = isPersonMirrorRole || isPersonAfterRole;
      const isSupplementCategory =
        !isWatchCategory &&
        (rawCatLower === "supplement" ||
          /\b(whey|creatina|creatine|suplemento|supplement|pre.?treino|pre.?workout|glutamina|bcaa|termogenico|hipercalorico|albumina|fitness gym|park running)\b/i.test(combinedDetectTxt));
      const isBeautyOrPerfume =
        !isSupplementCategory &&
        (rawCatLower === "beauty" ||
          rawCatLower === "perfume" ||
          /\b(serum|sérum|creme|hidratante|protetor|skincare|beauty|rosto|cheek|perfume|parfum|fragrancia|fragrância)\b/i.test(combinedDetectTxt));
      const isBeautyPersonMirror = isPersonMirrorRole && (rawCatLower === "beauty" || /\b(serum|sérum|creme|hidratante|protetor|skincare|beauty|rosto|cheek)\b/i.test(combinedDetectTxt));
      const isAudioCategory =
        !isWatchCategory &&
        !isBeautyOrPerfume &&
        !isSupplementCategory &&
        (rawCatLower === "audio" ||
          /\b(fone|fones|earbud|earbuds|earhook|earphone|earphones|airpod|airpods|headphone|headphones|bluetooth|tws)\b/i.test(combinedDetectTxt));
      const isTechHardwareCategory =
        !isWatchCategory &&
        !isBeautyOrPerfume &&
        !isSupplementCategory &&
        (isAudioCategory ||
          rawCatLower === "tech" ||
          rawCatLower === "vr" ||
          /\b(mouse|teclado|carregador|powerbank|camera|câmera|microfone|caixa de som|speaker|gadget|eletronico|eletrônico|drone|console|headset|vr)\b/i.test(combinedDetectTxt));
      const isBottleOrJarCategory =
        !isWatchCategory &&
        !isTechHardwareCategory &&
        (isBeautyOrPerfume ||
          isSupplementCategory ||
          rawCatLower === "supplement" ||
          /\b(whey|creatina|creatine|suplemento|vitamina|colageno|pote|frasco|garrafa|bottle|jar|serum|sérum|perfume|parfum|creme|shampoo|protetor|lata|tubo|bisnaga)\b/i.test(combinedDetectTxt));
      const isLeftTiltRole = rawRoleLower === "product_kinetic_2" || rawRoleLower === "product_showcase";
      const tiltBoostClause = isWatchCategory
        ? (isLeftTiltRole
            ? "poised at a sleek diagonal angle tilted toward the upper-left corner"
            : "poised at a sleek diagonal angle tilted toward the upper-right corner")
        : isBottleOrJarCategory
          ? (isLeftTiltRole
              ? "facing straight forward toward the camera with a subtle graceful lean toward the upper-left"
              : "facing straight forward toward the camera with a subtle graceful lean toward the upper-right")
          : (isLeftTiltRole
              ? "angled diagonally toward the upper-left corner in a balanced mirror-opposite pose"
              : "angled diagonally toward the upper-right corner in a dynamic flagship pose");
      const wideOrbitArcClause = isBottleOrJarCategory
        ? "remaining front-locked facing directly toward the camera with gentle weightless vertical floating and minimal subtle front-facing hover sway maintaining a steady straight-ahead orientation so the single intact top cap/lid, unified body height, single crisp front label and sharp readable front lettering stay 100% undistorted and legible from frame 1 through the final frame while the 3D camera parallax, gliding specular light reflections and living background atmosphere create full cinematic depth"
        : (isLeftTiltRole
            ? "executing a wide vigorous fluid slightly elevated front-lateral 3D orbital showcase sweep moving smoothly from the left three-quarter side profile across the commanding crystal-clear straight front view all the way to the opposite right three-quarter side profile so real profile change, interior displays and full front geometry shine clearly throughout"
            : "executing a wide vigorous fluid slightly elevated front-lateral 3D orbital showcase sweep moving smoothly from the right three-quarter side profile across the commanding crystal-clear straight front view all the way to the opposite left three-quarter side profile so real profile change, interior displays and full front geometry shine clearly throughout");
      const orbitBoostClause = isWatchCategory
        ? "executing a fluid continuous 45-degree side-to-side 3D pendulum orbit showcasing sculpted side-to-side 3D depth"
        : isTechHardwareCategory
          ? `staying structurally solid and completely rigid in its exact original isolated centerpiece geometry compactly centered with wide empty margins on all four sides on a spotless empty plinth while an agile slightly elevated 3D cinema camera and showcase perspective sweep continuously ${wideOrbitArcClause} with crisp specular rim reflections gliding briskly along the sculpted matte-gloss casing and metallic edges`
          : isBottleOrJarCategory
            ? `${wideOrbitArcClause} while keeping the single product compactly centered at ~27% width with over one-third open empty margins on all four sides`
            : `${wideOrbitArcClause} while keeping the product compactly centered at ~27% width with over one-third open empty margins on all four sides and every authentic front detail sharp and clearly visible throughout`;
      const watchHollowClause = isWatchCategory
        ? "with completely hollow open dark air visible right through the center of its closed metallic bracelet loop"
        : isTechHardwareCategory
          ? "keeping ONLY the single solitary main hardware centerpiece and every authentic detail already visible on frame 1 — exact original casing silhouette, smooth contours, exact untouched interior readout, subtle thin accent rings, metallic charging contacts, untouched clean matte-gloss exterior walls, smooth clean edges and true original colors — completely rigid, crisp, fixed and 100% locked to frame 1 on a completely bare spotless empty surrounding stage"
          : isBottleOrJarCategory
            ? "strictly preserving its one single intact top cap/lid in its exact original vibrant color, unified body height, exact proportions, plain matching-color side walls and single crisp authentic front label completely rigid and faithful to frame 1"
            : "keeping the exact isolated product centerpiece from frame 1 compactly framed with wide clean margins, preserving its exact original silhouette, crisp authentic front details, exact proportions and true original colors completely faithful to frame 1";

      // Reforço enxuto unificado v39 para Multi-Cortes não-relógio (100% afirmativo + pose frontal simétrica com ambas as mãos só no produto e expressão facial viva!)
      const COMPACT_CLIP_GUARD = isPersonAfterRole
        ? (isSupplementCategory
            ? `Symmetrical straight-on frontal editorial portrait from frame 1 to the final frame: workout finished with all dumbbells stored away on racks softly blurred far behind, elbows rest comfortably by their ribs while left hand supports the left side and base and right hand supports the right side and base holding exclusively the single compact jar steady at chest height; natural real-time facial life shows gentle rhythmic breathing, a real eye blink, a subtle approving nod and a warm relaxed smile looking into the lens across ${OPEN_LENS_TRACKING_CLAUSE}. Silent 9:16 vertical footage.`
            : isBeautyOrPerfume || isAudioCategory
              ? `Maintain ${OPEN_LENS_TRACKING_CLAUSE} with steady consistent lighting and natural real-time human motion faithful to frame 1. Silent 9:16 vertical footage.`
              : `Symmetrical straight-on frontal editorial portrait from frame 1 to the final frame: all other objects stored away softly blurred far behind, elbows rest comfortably by their ribs while left hand supports the left side and right hand supports the right side holding exclusively the single product steady at chest height; natural real-time facial life shows gentle rhythmic breathing, a real eye blink, a subtle approving nod and a warm relaxed smile looking into the lens across ${OPEN_LENS_TRACKING_CLAUSE}. Silent 9:16 vertical footage.`)
        : isPersonMirrorRole
          ? `Maintain ${OPEN_LENS_TRACKING_CLAUSE} with steady even lighting and continuous natural real-time athletic or lifestyle motion faithful to frame 1. Silent 9:16 vertical footage.`
          : isBottleOrJarCategory
            ? "Keep the single product compactly centered in the middle vertical third (~26% width) with wide empty headroom above its complete intact lid and clear side margins, facing directly toward the camera with gentle weightless vertical float while 3D camera parallax, gliding specular highlights and living background atmosphere deliver full cinematic motion; single intact original lid and crisp front label 100% rigid to frame 1. Silent 9:16 vertical footage."
            : isTechHardwareCategory
              ? "Keep ONLY the single isolated main hardware centerpiece rigid and locked to frame 1 with wide empty margins on a bare spotless dry plinth while the elevated 3D camera sweeps smoothly with crisp specular highlights. Silent 9:16 vertical footage."
              : "Keep the single product compactly centered in the middle vertical third with wide open headroom above its top edge and clear side margins, 100% faithful to frame 1 with smooth 3D camera parallax and rich animated background atmosphere. Silent 9:16 vertical footage.";

      const DYNAMIC_3D_MOTION_BOOST = isWatchWearCheck
        ? "Single unbroken continuous cinema take from frame 1 through the final frame maintaining the exact same man, same medium waist-up framing, same outfit and same evening setting throughout: he walks briskly forward with natural shoulder movement and jacket sway, smoothly raising ONLY his left forearm to check the metallic watch worn cleanly and completely unobstructed on his left wrist with the watch tilted smoothly toward his own eyes (his right arm and right hand stay relaxed down at his right side swinging naturally with his stride so the sculpted rectangular watch case and metallic link bracelet stay evenly lit and crystal-clear in view while he glances down at it with a confident approving nod and subtle smile), agile cinema tracking camera gliding in a smooth curved arc alongside his stride while warm evening city lights and golden bokeh stream continuously behind. Silent vertical 9:16 commercial footage."
        : isSupplementCategory && isPersonAfterRole
          ? `Single unbroken continuous 9:16 symmetrical straight-on frontal commercial portrait maintaining the exact same Brazilian athlete, same athletic sportswear, and same post-workout fitness gym or sunlit park setting from frame 1: the workout is finished with all dumbbells and weights neatly stored away on racks softly blurred far behind, elbows rest comfortably by their ribs, and both hands — left hand firmly supporting the left side and base, right hand firmly supporting the right side and base — hold exclusively the single compact supplement jar steady at chest height facing straight toward the camera cleanly above the lower caption zone from the first frame to the last frame. Their face shows calm natural real-time life — gentle rhythmic breathing, a real eye blink, a subtle approving nod and a warm relaxed smile looking into the lens — while bright neutral-white front fill keeps the vibrant colored lid, proportions and crisp front label sharp and rigid as a smooth cinema camera glides gently closer maintaining ${OPEN_LENS_TRACKING_CLAUSE}. Silent vertical 9:16 commercial footage.`
          : isSupplementCategory && isPersonMirrorRole
            ? `Single unbroken continuous cinema take from frame 1 through the final frame maintaining the exact same Brazilian athlete, same athletic workout clothes, and same modern fitness gym or sunlit outdoor running park setting throughout: lively natural real-time athletic motion performing controlled solid free-weight dumbbell curls or energetic outdoor park running stride with smooth body rhythm, natural head motion and focused determined expression in clean soft even lighting while an agile cinema tracking camera maintains a ${OPEN_LENS_TRACKING_CLAUSE} moving smoothly around the exercising athlete with modern gym racks or sunlit park trees softly out of focus far behind. Silent vertical 9:16 commercial footage.`
            : isPersonAfterRole
              ? (isBeautyOrPerfume
                  ? `Single unbroken continuous cinema take from frame 1 through the final frame maintaining the exact same Brazilian woman, same outfit and same bright sunlit luxury master suite setting throughout: posed in the opposite right-facing three-quarter profile turned gracefully toward the bright sunlit suite window, she smiles warmly with radiant confidence and gentle natural head movement revealing luminous hydrated even-toned glowing skin and joyful eyes, resting her clean graceful fingertips lightly near her collarbone while a cinema camera maintains a ${OPEN_LENS_TRACKING_CLAUSE} zooming slowly closer toward her glowing face with bright airy master-suite architecture softly out of focus far behind under clean soft even daylight. Silent vertical 9:16 commercial footage.`
                  : isAudioCategory
                    ? `Single unbroken continuous cinema take from frame 1 through the final frame maintaining the exact same Brazilian person, same face, same hairstyle, same outfit, same shoulders-up portrait framing and same bright upscale architectural suite setting throughout: strolling smoothly forward in the opposite right-facing three-quarter profile with natural real walking stride, relaxed shoulder rhythm, natural head turn toward the sunlit window, authentic eye blink and warm joyful smile enjoying music, strictly preserving the exact first-frame compact true-to-life scale, solid dark matte-black finish, slim earhook curve, subtle thin accent ring and rigid unchanged silhouette of the worn earphone completely locked and crisp in every frame while a cinema camera maintains a ${OPEN_LENS_TRACKING_CLAUSE} alongside their stride with luminous bright architectural depth streaming softly out of focus far behind under clean soft even daylight. Silent vertical 9:16 commercial footage.`
                    : `Single unbroken continuous 9:16 symmetrical straight-on frontal commercial portrait from frame 1 through the final frame maintaining the exact same Brazilian person, same face, same hairstyle, same outfit and same bright upscale architectural suite setting throughout: all other objects remain neatly stored away softly blurred far behind, elbows rest comfortably by their ribs, and both hands — left hand firmly supporting the left side of the product, right hand firmly supporting the right side of the exact same product — hold exclusively the single product comfortably steady at chest height and evenly front-lit at true real-world scale while their face shows vivid natural life with gentle breathing, authentic eye blink, a gentle approving head nod and a warm widening confident smile as a smooth cinema camera glides gently forward maintaining ${OPEN_LENS_TRACKING_CLAUSE}. Silent vertical 9:16 commercial footage.`)
              : isBeautyPersonMirror
                ? `Single unbroken continuous cinema take from frame 1 through the final frame maintaining the exact same Brazilian woman, same medium-close framing, same clothing and same sunlit sophisticated bedroom mirror setting throughout: angled gracefully toward the illuminated bedroom vanity mirror on the left, she glides the clean fingertips of her right hand gently along her clean even-toned natural cheek showing a subtle crystal-clear colorless watery dewy glow while smiling naturally at her mirror reflection, keeping the exact product from the reference image held steady in the foreground in her left hand with its single authentic printed front label, sharp readable typography and original cap color razor-sharp and evenly lit toward the camera, while a cinema camera maintains a ${OPEN_LENS_TRACKING_CLAUSE} moving smoothly closer with warm bedroom architecture in soft f/2.0 optical depth far behind under clean soft even daylight. Silent vertical 9:16 commercial footage.`
                : isPersonMirrorRole
                  ? (isAudioCategory
                      ? `Single unbroken continuous cinema take from frame 1 through the final frame maintaining the exact same Brazilian person, same shoulders-up portrait framing, same clothing and same illuminated evening urban setting throughout: walking naturally forward with a lively real everyday stride, relaxed shoulder rhythm, subtle natural head turn, authentic eye blink and warm confident smile enjoying music while strictly preserving the exact first-frame compact true-to-life scale, solid dark matte-black finish, slim earhook curve, subtle thin accent ring and rigid unchanged silhouette of the worn earphone completely locked and crisp from frame 1 through the final frame, as a cinema camera maintains a ${OPEN_LENS_TRACKING_CLAUSE} alongside their stride while warm evening city lights and golden bokeh stream steadily far behind, steady consistent lighting. Silent vertical 9:16 commercial footage.`
                      : isTechHardwareCategory
                        ? `Single unbroken continuous cinema take from frame 1 through the final frame maintaining the exact same person, same medium-close framing, same clothing and same modern studio desk setting throughout: lively natural real-time human motion with subtle head and shoulder movement smoothly holding ONLY the main rigid electronic device unit from the reference image under clean soft even studio lighting so its exact original casing silhouette, display readout, buttons, surface textures and true colors stay completely rigid, razor-sharp and evenly lit in every frame, cinema camera maintaining a ${OPEN_LENS_TRACKING_CLAUSE} around face and shoulders while modern architectural background depth shifts fluidly far behind, steady consistent lighting. Silent vertical 9:16 commercial footage.`
                        : isBottleOrJarCategory
                          ? `Single unbroken continuous cinema take from frame 1 through the final frame maintaining the exact same person, same medium-close framing, same clothing and same background setting throughout: natural real-time human motion holding the exact product steadily facing forward toward the camera under clean soft even diffused lighting so its exact original cap color, single authentic printed front label, readable typography, textures and true colors stay razor-sharp and evenly lit in every frame, cinema camera maintaining a ${OPEN_LENS_TRACKING_CLAUSE} around face and shoulders while architectural background depth shimmers gently far behind, steady consistent lighting. Silent vertical 9:16 commercial footage.`
                          : `Single unbroken continuous cinema take from frame 1 through the final frame maintaining the exact same person, same medium-close framing, same clothing and same background setting throughout: lively natural real-time human motion with natural stride, subtle head and shoulder movement presenting or wearing the exact product from the reference image under clean soft even diffused lighting so its exact original silhouette, authentic textures, crisp details and true colors stay completely rigid, true real-world scale, razor-sharp and evenly lit in every frame, cinema camera maintaining a ${OPEN_LENS_TRACKING_CLAUSE} around face and shoulders while architectural background depth shimmers gently far behind, steady consistent lighting. Silent vertical 9:16 commercial footage.`)
                  : isTechHardwareCategory
                    ? `Dynamic flagship 3D tech commercial motion from the very first frame through the final frame: kept tightly grouped and compactly centered around 36% of the frame width in the dead-center middle safe zone with wide generous completely bare empty margins on the left, right, top, and bottom edges on a completely bare spotless dry architectural studio plinth, the single solitary isolated main hardware centerpiece from frame 1 stays completely rigid and crisp ${tiltBoostClause} while ${orbitBoostClause} under clean soft even dry studio lighting with crisp metallic specular reflections gliding briskly along the sculpted edges, ${watchHollowClause}, as refined dry studio light beams and crisp atmospheric bokeh shimmer dynamically far behind. Silent vertical 9:16 commercial footage.`
                    : `Vibrant dynamic 3D flagship commercial motion from the very first frame through the final frame: kept compactly centered at ~27% of the frame width in the middle safe zone with over one-third open empty margins on left, right, top and bottom, the single solitary standalone product from frame 1 floats weightlessly ${tiltBoostClause} while ${orbitBoostClause} under clean bright even front-and-rim studio lighting with smooth specular highlights gliding across its contours, ${watchHollowClause}, as a smooth steady 3D cinema camera glides gently forward with rich parallax and animated background atmosphere flowing cleanly far behind. Silent vertical 9:16 commercial footage.`;

      const effectiveCutMotion = isGlobalHumanAction
        ? sanitizeHumanLensMotionText(rawCutMotion)
        : rawCutMotion;

      let finalClipPrompt = isGlobalHumanAction
        ? sanitizeHumanLensMotionText(promptText)
        : promptText;
      let finalNegativePrompt = mergeFallbackNegativePrompt(
        body.negativePrompt || NEGATIVE_PROMPT_PADRAO
      );

      if (deveUsarBanco) {
        const opcoes = extractProductSelectionParams(body, effectiveClipSeconds);
        const selecao = selecionarMelhorPrompt(opcoes);
        finalNegativePrompt = mergeFallbackNegativePrompt(
          body.negativePrompt || selecao.negativePrompt
        );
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

        const isCleanV42Clip = String(body.promptMode || "").toLowerCase() === "clean_v42";
        if (hasMultiCutChoreo) {
          // v38: Relógio preserva 100% do fluxo aprovado; clean_v42 passa o prompt cirúrgico único (zero redundância no Veo 3.1 Lite!)
          finalClipPrompt = isWatchCategory
            ? `${effectiveCutMotion} ${DYNAMIC_3D_MOTION_BOOST}`.slice(0, 2200)
            : (isCleanV42Clip
                ? effectiveCutMotion.slice(0, 1080)
                : `${effectiveCutMotion} ${COMPACT_CLIP_GUARD}`.slice(0, 1250));
        } else {
          // Modo Clipe Único Veo 3.1 / Kling: usa roteiro completo de 4 cortes calibrado do banco + reforço 3D vivo
          finalClipPrompt = `${selecao.promptFinal} ${DYNAMIC_3D_MOTION_BOOST}`.slice(0, 2200);
        }
      } else {
        const isCleanV42Clip = String(body.promptMode || "").toLowerCase() === "clean_v42";
        finalClipPrompt = hasMultiCutChoreo && !isWatchCategory
          ? (isCleanV42Clip
              ? (effectiveCutMotion || finalClipPrompt || "High-impact 9:16 commercial product showcase.").slice(0, 1080)
              : `${effectiveCutMotion || finalClipPrompt || "High-impact 9:16 commercial product showcase."} ${COMPACT_CLIP_GUARD}`.slice(0, 1250))
          : `${finalClipPrompt || "High-impact 9:16 commercial product showcase."} ${DYNAMIC_3D_MOTION_BOOST}`.slice(0, 2200);
      }

      // Garantia final v28/v36 nas cenas humanas: remove qualquer resquício de arco curvo de lente e qualquer comando de levantar mãos
      if (isGlobalHumanAction) {
        finalClipPrompt = sanitizeHumanLensMotionText(finalClipPrompt)
          .replace(/,?\s*a\s+gentle\s+slight\s+upward\s+presentation\s+lift\s+of\s+both\s+hands\s+holding\s+the\s+container/gi, "")
          .slice(0, isWatchCategory ? 2200 : 1250);
      }

      // Blindagem universal v29/v30/v36 (Todos os 13 nichos não-relógio): remove siglas literais (ex: R/L) e gatilhos repetidos de bateria/LED frontal
      if (!isWatchCategory) {
        finalClipPrompt = sanitizeLiteralLetterMarkings(finalClipPrompt);
        if (!isGlobalHumanAction) {
          finalClipPrompt = sanitizeProductClipHardwareTriggers(finalClipPrompt);
        }
        finalClipPrompt = finalClipPrompt.slice(0, hasMultiCutChoreo ? 1250 : 2200);
      }

      // Blindagem universal v27/v28/v29/v36 (Veo 3.1 Lite • Todos os 13 nichos não-relógio): remove números de graus literais para nunca imprimir texto/graus na embalagem
      if (isVeoClip && !isWatchCategory) {
        const degRepl = isBottleOrJarCategory ? "subtle front-facing" : "wide fluid front-lateral";
        finalClipPrompt = finalClipPrompt
          .replace(/\([^)]*(?:degree|degrees|°|o'clock)[^)]*\)/gi, "")
          .replace(/\b[+-]?\d+(?:\s*(?:to|-|–)\s*\d+)?\s*(?:-?\s*degrees?|°)\b/gi, degRepl)
          .replace(/\b(?:1|11)\s+o'clock\b/gi, "")
          .replace(/\s{2,}/g, " ")
          .trim()
          .slice(0, hasMultiCutChoreo ? 1250 : 2200);
      }

      // Destrava o movimento 3D real no Kling (cfg_scale 0.38 por padrão em vez de 0.50 rígido, aceitando ajuste fino)
      const rawCfg = Number(body.cfgScale ?? body.cfg_scale);
      const klingCfgScale = Number.isFinite(rawCfg)
        ? Math.min(0.65, Math.max(0.28, rawCfg))
        : 0.38;

      const inputPayload = isVeoClip
        ? {
            prompt: finalClipPrompt,
            image_url: resolvedImageUrl,
            aspect_ratio: "9:16",
            duration: veoDurationStr,
            generate_audio: false,
            ...(isVeoLite ? { resolution: "720p" } : {}),
          }
        : isSeedanceClip
          ? {
              prompt: finalClipPrompt,
              image_url: resolvedImageUrl,
              aspect_ratio: "9:16",
              resolution: "720p",
              duration: "5",
            }
          : {
              prompt: finalClipPrompt,
              image_url: resolvedImageUrl,
              duration: klingDurationStr,
              aspect_ratio: "9:16",
              cfg_scale: klingCfgScale,
              generate_audio: false,
              ...(finalNegativePrompt ? { negative_prompt: finalNegativePrompt } : {}),
            };
      upstream = await falFetch(usedEndpoint, falKey, "POST", inputPayload);

      // Segurança anti-falha 1: se o Veo rejeitar a duração solicitada (400/422), tenta a outra duração válida no mesmo motor
      if (isVeoClip && (!upstream || !upstream.ok) && (upstream?.status === 400 || upstream?.status === 422)) {
        const altDur = veoDurationStr === "6s" ? "4s" : "6s";
        upstream = await falFetch(usedEndpoint, falKey, "POST", { ...inputPayload, duration: altDur });
      }

      // Segurança anti-falha ESTRITAMENTE ECONÔMICA (Teto R$ 2,77): NUNCA faz upgrade secreto para motor caro!
      const isEcoEngine =
        isVeoLite ||
        isSeedanceClip ||
        usedEndpoint === "fal-ai/kling-video/v2.1/standard/image-to-video";
      if (isEcoEngine && (!upstream || !upstream.ok)) {
        const ecoFallbacks = [
          "fal-ai/bytedance/seedance/v1/lite/image-to-video",
          "fal-ai/kling-video/v2.1/standard/image-to-video",
          "fal-ai/kling-video/v1.6/standard/image-to-video",
          "fal-ai/wan-2.1/image-to-video",
        ].filter((ep) => ep !== usedEndpoint);
        for (const ecoEp of ecoFallbacks) {
          const ecoPayload = ecoEp.includes("seedance")
            ? {
                prompt: finalClipPrompt,
                image_url: resolvedImageUrl,
                aspect_ratio: "9:16",
                resolution: "720p",
                duration: "5",
              }
            : ecoEp.includes("wan")
              ? {
                  prompt: finalClipPrompt,
                  image_url: resolvedImageUrl,
                  aspect_ratio: "9:16",
                  ...(finalNegativePrompt ? { negative_prompt: finalNegativePrompt } : {}),
                }
              : {
                  prompt: finalClipPrompt,
                  image_url: resolvedImageUrl,
                  duration: "5",
                  aspect_ratio: "9:16",
                  cfg_scale: klingCfgScale,
                  generate_audio: false,
                  ...(finalNegativePrompt ? { negative_prompt: finalNegativePrompt } : {}),
                };
          const ecoUp = await falFetch(ecoEp, falKey, "POST", ecoPayload);
          if (ecoUp && ecoUp.ok) {
            usedEndpoint = ecoEp;
            upstream = ecoUp;
            break;
          }
        }
      }
    } else if (action === "submit_music") {
      // MODO HÍBRIDO (OPÇÃO IA EXCLUSIVA): Google Lyria 2 como motor principal de cinema + prompts pesados do banco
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
      ...(typeof debit.newBalance === "number" ? { credits: debit.newBalance } : {}),
      charged: creditCost,
    });
  } catch (err) {
    return jsonResponse({ error: "Erro no servidor de geração: " + (err?.message || "erro interno") }, 500);
  }
}
