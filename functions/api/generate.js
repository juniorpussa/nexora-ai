﻿import {
  selecionarMelhorPrompt,
  selecionarMelhorTrilha,
  gerarPacoteMultiContas,
  listarOpcoesInterface,
  CENARIOS_NICHO,
  NICHE_FORBIDDEN_ENV,
  detectarCategoriaProduto,
  variacaoPorSemente,
  ehProdutoDePrecisao,
  CLAUSULA_PRECISAO,
  selecionarMoldeDuplaCamada,
  extrairPerfilDinamicoProduto,
  VEO31_NEGATIVE_PROMPT,
  sortearCombinacaoVeo31,
  detectarProtecaoFisicaProduto,
} from "./prompts-database.js";

// [NEXORA_HOOK_CTA_ENFORCED_V3]
const NEXORA_HOOK_CTA_ENFORCED_V3 =
  "HOOK & CTA LOCK (TikTok Shop): the FIRST sentence (spoken in the first 2 seconds, max 8 words) MUST be an immediate-impact hook — a pattern break or a direct pain that the product solves on the spot (e.g. 'Chega de perder tempo com isso!', 'Isso resolve aquele problema em segundos!'); NEVER lukewarm or descriptive openings like 'Apare suas unhas com precisão', never praise or the product name first; no offensive words. The LAST sentence (final 2 seconds) MUST contain exactly the phrase 'clique na sacolinha aqui embaixo' (correct spelling 'embaixo', never 'no botão'). Never use 'link abaixo', 'carrinho', prices or external brands.";

// [NEXORA_HOOK_CTA_V1]
const NEXORA_MANDATORY_HOOK_AND_CTA = `REGRA OBRIGATÓRIA DE ROTEIRO (UNIVERSAL):
1) A PRIMEIRA FRASE (2 primeiros segundos, até 8 palavras) deve ser um GANCHO FORTÍSSIMO de impacto imediato: quebra de padrão ou dor direta resolvida na hora (ex.: "Chega de sofrer com isso!", "Isso resolve em segundos o que você odeia!"). PROIBIDO abertura morna/descritiva (ex.: "Apare suas unhas com precisão"), elogio genérico, nome do produto primeiro ou ofensas.
2) Apresente o produto resolvendo o problema na prática.
3) Encerre nos últimos 2 segundos com a CTA padrão do TikTok Shop contendo EXATAMENTE "clique na sacolinha aqui embaixo" (ex.: "Garanta o seu agora, clique na sacolinha aqui embaixo!"; grafia correta "embaixo"; imperativo comercial de "você": garanta, aproveite, clique — NUNCA misture "para tudo" com "garante"). NUNCA use "link abaixo", "carrinho", preços ou marcas externas.`;

const FAL_QUEUE_BASE = "https://queue.fal.run";
const FAL_SYNC_BASE = "https://fal.run";
// v187: timing da locução (lido pelo compositor via ttsMeta.timing): 0,45s de silêncio entre sentenças, CTA final ancorada em 11,8s/15s (proporcional em outras durações) e fala encerrada 0,5s antes do fim (14,5s em 15s) — sem acelerar a voz
const NX_VOICE_TIMING = { sentenceGapSec: 0.45, ctaStartRatio: 11.8 / 15, endMarginSec: 0.5 };

// ============================================================================
// v48 (embutido): gerador combinatório local — NÃO depende de novos exports
// de prompts-database.js (compatível com a versão original já publicada).
// ============================================================================
function normalizarTexto(texto = "") {
  return String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}/**
 * ============================================================================
 * NEXORA.AI — DIREÇÃO CINEMATOGRÁFICA DOS 94 VÍDEOS CAMPEÕES (v48)
 * ============================================================================
 * Estrutura fixa de 5 cortes (base 10s, escalada para 8s):
 *   Cut 1 (0.0–1.6s) Gancho cinético / snap-zoom / unboxing / prova física
 *   Cut 2 (1.6–3.4s) Órbita lateral 45°/90° (perfil, espessura, botões, encaixe)
 *   Cut 3 (3.4–5.4s) Super Macro 100mm extremo com profundidade de campo rasa
 *   Cut 4 (5.4–7.4s) Produto em uso real elegante (prompt seguro p/ filtros fal.ai)
 *   Cut 5 (7.4–10s)  Hero Lock autoritário no MESMO cenário
 * Multiplicador combinatório: Gancho × Cenário × Coreografia × Macro × Ação ×
 * Iluminação × Hero Lock × Ângulo de Copy PT-BR, com histórico anti-repetição.
 * ============================================================================
 */









const ANGULOS_COPY_PTBR = [
  { id: "dor_solucao", nome: "Dor → Solução", instrucao: "abra com uma dor real e cotidiana do público e mostre o produto como a solução imediata" },
  { id: "prova_fisica", nome: "Prova Física", instrucao: "abra com uma prova física/demonstração visível do produto funcionando" },
  { id: "curiosidade", nome: "Curiosidade", instrucao: "abra com uma pergunta curiosa ou um fato surpreendente sobre o produto" },
  { id: "antes_depois", nome: "Antes e Depois", instrucao: "contraste como era antes e como fica depois de usar o produto" },
  { id: "comparativo", nome: "O Comum vs. O Nosso", instrucao: "compare com a versão comum/genérica e mostre a diferença concreta" },
  { id: "presente", nome: "Presente Certeiro", instrucao: "posicione o produto como presente perfeito para alguém especial" },
  { id: "achadinho", nome: "Achadinho TikTok Shop", instrucao: "tom de achadinho descoberto, empolgado e autêntico de comprador real" },
  { id: "objecao", nome: "Quebra de Objeção", instrucao: "antecipe a principal dúvida do comprador e responda de forma convincente" },
  { id: "rotina", nome: "Rotina Real", instrucao: "mostre o produto encaixado na rotina do dia a dia de quem compra" },
  { id: "detalhe", nome: "Detalhe que Vende", instrucao: "foque em um detalhe físico concreto e no benefício que ele entrega" }
];







// 'esmalte' sozinho (sem alicate/cortador/lixa etc.) continua liquido; so cai aqui se NAO houver substantivo solido



// Sub-cenário SECO para acessórios sólidos de higiene/manicure/barba/cabelo (nunca água, piscina nem frasco de creme)













// Histórico em memória do isolate (o cliente também envia o próprio histórico)






/**
 * Gera direção de 5 cortes inédita para o produto.
 * opcoes.fixo = { cenarioSeed, luzSeed } mantém o MESMO cenário/luz em todos os clipes de um vídeo.
 * opcoes.historico = assinaturas já usadas (cliente) — nunca repete.
 */


function sortearAnguloCopy(excluirIds = []) {
  const ex = new Set(Array.isArray(excluirIds) ? excluirIds : []);
  const pool = ANGULOS_COPY_PTBR.filter((c) => !ex.has(c.id));
  const src = pool.length ? pool : ANGULOS_COPY_PTBR;
  return src[Math.floor(Math.random() * src.length)];
}


// ============================================================================
// MOTOR DE IMAGEM/ÂNGULOS (v115): FLUX 3 Image Edit (blackforestlabs/flux-3/edit-image) → FLUX Kontext → FLUX 2 Edit → Nano Banana
// ============================================================================
const SCENE_MODEL_NB21_EDIT = "google/nano-banana-2.1/edit";
const SCENE_MODEL_FLUX3_EDIT = "blackforestlabs/flux-3/edit-image";
const SCENE_MODEL_NB_EDIT_LEGACY = "fal-ai/nano-banana/edit";
const ANGLE_MODEL_NB_PRO_EDIT = "fal-ai/nano-banana-pro/edit";
const ANGLE_MODEL_KONTEXT = "fal-ai/flux-pro/kontext";
const ANGLE_MODEL_KONTEXT_MULTI = "fal-ai/flux-pro/kontext/multi";
const ANGLE_MODEL_FLUX2_EDIT = "fal-ai/flux-2/edit";
const ANGLE_MODEL_SEEDREAM_EDIT = "fal-ai/bytedance/seedream/v3/edit";
const SCENE_EDIT_CHAIN = [
  SCENE_MODEL_FLUX3_EDIT,
  ANGLE_MODEL_KONTEXT_MULTI,
  ANGLE_MODEL_KONTEXT,
  ANGLE_MODEL_FLUX2_EDIT,
  SCENE_MODEL_NB21_EDIT,
  SCENE_MODEL_NB_EDIT_LEGACY,
];

const ALLOWED_SCENE_MODELS = new Set([
  SCENE_MODEL_FLUX3_EDIT,
  ANGLE_MODEL_KONTEXT,
  ANGLE_MODEL_KONTEXT_MULTI,
  ANGLE_MODEL_FLUX2_EDIT,
  SCENE_MODEL_NB21_EDIT,
  "fal-ai/nano-banana/edit",
  "fal-ai/nano-banana",
  "fal-ai/flux-pro/v1.1",
  "fal-ai/flux/dev",
  "fal-ai/flux/schnell",
]);

// ============================================================================
// MOTOR DE VÍDEO (v117 — GOOGLE VEO 3.1 CONTÍNUO + MATRIZ COMBINATÓRIA POR NICHO):
// Padrão econômico: fal-ai/veo3.1/fast/image-to-video (aspect_ratio:"9:16", generate_audio:false → 50% mais barato + Modo Limpo)
// Modo Ultra opcional: fal-ai/veo3.1/image-to-video (aspect_ratio:"9:16", generate_audio:false)
// Fallbacks seguros preservados: Veo 3.1 Lite → MiniMax H3-Max → Seedance 2.5 / Kling 2.6 (opcionais)
// ============================================================================
const VIDEO_ENGINE = "veo-3.1";

const CLIP_MODEL_SEEDANCE25_REF = "bytedance/seedance-2.5/us/reference-to-video";
const CLIP_MODEL_SEEDANCE25_FLASH_REF = "bytedance/seedance-2.5/flash/reference-to-video";
const CLIP_MODEL_H3_MAX_REF = "minimax/h3-max/reference-to-video";
const CLIP_MODEL_H3_MAX = "minimax/h3-max/image-to-video";
const CLIP_MODEL_H3_MAX_TURBO = "minimax/h3-max-turbo/image-to-video";
const CLIP_MODEL_WAN22_A14B = "fal-ai/wan/v2.2-a14b/image-to-video";
const CLIP_MODEL_VEO31_REF = "fal-ai/veo3.1/reference-to-video";
const CLIP_MODEL_VEO31_LITE = "fal-ai/veo3.1/lite/image-to-video";
const CLIP_MODEL_VEO31_FAST = "fal-ai/veo3.1/fast/image-to-video";
const CLIP_MODEL_VEO31_ULTRA = "fal-ai/veo3.1/image-to-video";
const CLIP_MODEL_KLING26_PRO = "fal-ai/kling-video/v2.6/pro/image-to-video";
const CLIP_MODEL_KLING25_TURBO_PRO = "fal-ai/kling-video/v2.5-turbo/pro/image-to-video"; // v135: motor primário do modo dual (2 clipes de 5s)
// Tetos por segundo: econômico padrão <= US$ 0,10/s (Veo 3.1 Fast sem áudio); Ultra opcional <= US$ 0,25/s; Seedance opcional <= US$ 0,60/s
const MAX_CLIP_USD_PER_SEC = 0.10;
const MAX_VEO_ULTRA_USD_PER_SEC = 0.25;
const MAX_SEEDANCE_USD_PER_SEC = 0.60;
const KLING_CLIP_SECONDS = 5;
const H3_MAX_RESOLUTION = "768P";
const VEO_CLIP_SECONDS = 8; // Prompt contínuo 9:16 em 1 tomada de 8s (suportado nativamente: 4s/6s/8s) evitando cortes picotados!
function resolveVeoClipSeconds(body) {
  const raw = Number(String(body?.duration ?? body?.clipSeconds ?? body?.veoDuration ?? "").replace(/[^\d.]/g, ""));
  if (raw === 4 || raw === 6 || raw === 8) return raw;
  return VEO_CLIP_SECONDS;
}

// Cadeia de fallback por motor
const VIDEO_ENGINE_CHAINS = {
  // Padrão v121: 1 imagem base limpa e real no Google Veo 3.1 Fast I2V (generate_audio:false, aspect_ratio:"9:16") → Veo 3.1 Lite → H3 Max
  // (2ª imagem via Veo 3.1 Reference-to-Video entra apenas quando fornecida manualmente pelo usuário, com fallback automático para Fast I2V)
  "veo-3.1": [CLIP_MODEL_VEO31_FAST, CLIP_MODEL_VEO31_LITE, CLIP_MODEL_H3_MAX_REF, CLIP_MODEL_H3_MAX],
  // Modo Ultra opcional: 1 imagem base real no Google Veo 3.1 Ultra I2V (generate_audio:false) → Veo 3.1 Fast → Veo 3.1 Lite
  "veo-3.1-ultra": [CLIP_MODEL_VEO31_ULTRA, CLIP_MODEL_VEO31_FAST, CLIP_MODEL_VEO31_LITE],
  // Motores alternativos preservados:
  "seedance-2.5": [CLIP_MODEL_SEEDANCE25_REF, CLIP_MODEL_SEEDANCE25_FLASH_REF, CLIP_MODEL_H3_MAX_REF, CLIP_MODEL_H3_MAX, CLIP_MODEL_VEO31_LITE],
  "h3-max": [CLIP_MODEL_H3_MAX_REF, CLIP_MODEL_H3_MAX, CLIP_MODEL_VEO31_LITE],
  "kling-2.6": [CLIP_MODEL_KLING26_PRO, CLIP_MODEL_H3_MAX, CLIP_MODEL_VEO31_LITE],
  // v135/v136: motor limpo dual = Kling 2.5 Turbo Pro (5s), sem fallback
  "kling-2.5-turbo": [CLIP_MODEL_KLING25_TURBO_PRO], // v136: SEM fallback para Veo — se falhar, devolve o erro real da fal.ai
  // v144: motor rápido do modo dual = Veo 3.1 Fast image-to-video (4s) e, SÓ se falhar, Kling 2.5 Turbo Pro (5s)
  "dual-veo-fast": [CLIP_MODEL_VEO31_FAST, CLIP_MODEL_KLING25_TURBO_PRO],
  // v157: modo econômico = Kling 2.5 Turbo Pro (5s) primeiro e, SÓ se falhar, Veo 3.1 Fast. Mesmos prompts/travas (buildDualMeta) nos dois motores.
  "dual-kling-eco": [CLIP_MODEL_KLING25_TURBO_PRO, CLIP_MODEL_VEO31_FAST],
};

// Créditos cobrados do usuário por clipe (mantido 3 — sistema de créditos intacto)
const CLIP_MODEL_TIERS = {
  [CLIP_MODEL_VEO31_REF]: 3,
  [CLIP_MODEL_VEO31_LITE]: 3,
  [CLIP_MODEL_VEO31_FAST]: 3,
  [CLIP_MODEL_VEO31_ULTRA]: 3,
  [CLIP_MODEL_SEEDANCE25_REF]: 3,
  [CLIP_MODEL_SEEDANCE25_FLASH_REF]: 3,
  [CLIP_MODEL_H3_MAX_REF]: 3,
  [CLIP_MODEL_H3_MAX]: 3,
  [CLIP_MODEL_H3_MAX_TURBO]: 3,
  [CLIP_MODEL_WAN22_A14B]: 3,
  [CLIP_MODEL_KLING26_PRO]: 3,
  [CLIP_MODEL_KLING25_TURBO_PRO]: 3,
};

const CLIP_MODEL_LABELS = {
  [CLIP_MODEL_VEO31_REF]: "Google Veo 3.1 Reference-to-Video (2 Ângulos • Sem Áudio)",
  [CLIP_MODEL_VEO31_LITE]: "Google Veo 3.1 Lite (Sem Áudio)",
  [CLIP_MODEL_VEO31_FAST]: "Google Veo 3.1 Fast (Econômico • Sem Áudio)",
  [CLIP_MODEL_VEO31_ULTRA]: "Google Veo 3.1 Ultra (Opcional • Sem Áudio)",
  [CLIP_MODEL_SEEDANCE25_REF]: "Seedance 2.5 Reference-to-Video (10s Limpo)",
  [CLIP_MODEL_SEEDANCE25_FLASH_REF]: "Seedance 2.5 Flash Reference (10s Limpo)",
  [CLIP_MODEL_H3_MAX_REF]: "MiniMax H3-Max Reference",
  [CLIP_MODEL_H3_MAX]: "MiniMax H3-Max",
  [CLIP_MODEL_H3_MAX_TURBO]: "MiniMax H3-Max Turbo",
  [CLIP_MODEL_WAN22_A14B]: "Wan 2.2 A14B",
  [CLIP_MODEL_KLING26_PRO]: "Kling 2.6 Pro (sem áudio)",
  [CLIP_MODEL_KLING25_TURBO_PRO]: "Kling 2.5 Turbo Pro (5s • sem áudio)",
};

// Segundos por clipe de cada motor

const H3_MAX_DURATION = 6;


// Custo US$ por SEGUNDO (tabela fal.ai; ajustável via env FAL_CLIP_COSTS_JSON; generate_audio:false reduz custo do Veo 3.1 pela metade)
const CLIP_COST_USD_PER_SEC_DEFAULT = {
  [CLIP_MODEL_VEO31_REF]: 0.20,
  [CLIP_MODEL_VEO31_LITE]: 0.05,
  [CLIP_MODEL_VEO31_FAST]: 0.10,
  [CLIP_MODEL_VEO31_ULTRA]: 0.20,
  [CLIP_MODEL_SEEDANCE25_REF]: 0.473,
  [CLIP_MODEL_SEEDANCE25_FLASH_REF]: 0.25,
  [CLIP_MODEL_H3_MAX_REF]: 0.05,
  [CLIP_MODEL_H3_MAX]: 0.03,
  [CLIP_MODEL_H3_MAX_TURBO]: 0.03,
  [CLIP_MODEL_WAN22_A14B]: 0.03,
  [CLIP_MODEL_KLING26_PRO]: 0.07,
  [CLIP_MODEL_KLING25_TURBO_PRO]: 0.07,
};

// TETOS POR VÍDEO COMPLETO (informativos; só bloqueiam se CLIP_ENFORCE_BUDGET=true)
const BUDGET_BRL_10S = 2.77;
const BUDGET_BRL_30S = 5.5;
// false = NUNCA bloqueia (orçamento apenas informativo)
const CLIP_ENFORCE_BUDGET = false;
const NON_CLIP_RESERVE_USD = 0.05; // cena-base + margem de narração
const USD_TO_BRL_DEFAULT = 5.47; // override: env USD_TO_BRL

const DEFAULT_SCENE_MODEL_EDIT = SCENE_MODEL_FLUX3_EDIT;
const DEFAULT_SCENE_MODEL_T2I = "fal-ai/flux-pro/v1.1";
const DEFAULT_CLIP_MODEL = VIDEO_ENGINE_CHAINS[VIDEO_ENGINE][0];

// Trava universal de fidelidade + limpeza de marca para imagens/ângulos


// Wan 2.2 A14B: 81 frames @ 16 fps = 5,0s por clipe (custo fixo e previsível)

const WAN22_FRAMES = 81;
const WAN22_CLIP_SECONDS = 5;
const WAN22_RESOLUTION_DEFAULT = "480p"; // override: env WAN22_RESOLUTION (480p | 580p | 720p)

// ============================================================================
// TRAVAS DE FIDELIDADE (geometria do produto idêntica em TODOS os cortes)
// ============================================================================










// Kit 6 Ângulos (nano-banana-2.1/edit): remove SOMENTE texto/logotipo de marca; geometria, cores e texturas idênticas
// Unidade única & cor única: nunca misturar variações de cor nem unidades duplicadas no mesmo ângulo




// Direção do perfil nos ângulos do Kit (o Ângulo 3 saía virado para a direita como o Ângulo 2)





// ============================================================================
// CENÁRIO ÉPICO POR NICHO (composição dos vídeos campeões, já na cena-base)
// ============================================================================








// Troca "fundo liso/branco" do prompt do front pelo cenário cinematográfico


// ============================================================================
// SANITIZADOR DE MARCAS REGISTRADAS (anti-punição TikTok Shop)
// marca+modelo → termo genérico; marca de moda/luxo sozinha → removida
// Extras via env BRAND_BLOCKLIST_EXTRA="Marca1,Marca2"
// ============================================================================
const TRADEMARK_RULES_BASE = [
  // ---- Relógios ----
  { brand: "invicta", models: "zeus|bolt|pro\\s*diver|reserve|subaqua|venom|speedway|russian\\s+diver|excursion|aviator|specialty|lupah|coalition\\s+forces|s1\\s+rally|magnu[mn]|grand\\s+diver|marvel|dc\\s+comics", pt: "relógio", en: "watch", bare: true },
  // "Magnun" (grafia comum de linha de relógio de marca) → sempre removida, mesmo sem a marca
  { brand: "magnun", models: "", pt: "", en: "", bare: false },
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

// Idioma da produção (campo `lang` enviado pelo front; padrão PT-BR). Só PT está homologado nos motores; EN/ES ficam preparados para a homologação paga futura.
function nxLangCfg(body) {
  const l = String((body && (body.lang || body.nx_lang_ui)) || "pt").toLowerCase().slice(0, 2);
  return { en: { code: "en", boost: "English", asr: "en" }, es: { code: "es", boost: "Spanish", asr: "es" } }[l] || { code: "pt", boost: "Portuguese", asr: "pt" };
}

// Kokoro por idioma (vozes documentadas na fal.ai: brazilian-portuguese pf_/pm_; american-english af_/am_; spanish ef_/em_). Voz de outro idioma NUNCA é usada: cai no padrão do idioma da produção.
function nxKokoroPlan(lang, voiceIdRaw, gender) {
  const T = {
    pt: { endpoint: "fal-ai/kokoro/brazilian-portuguese", rx: /^(pf_|pm_)/i, f: "pf_dora", m: "pm_alex" },
    en: { endpoint: "fal-ai/kokoro/american-english", rx: /^(af_|am_)/i, f: "af_heart", m: "am_adam" },
    es: { endpoint: "fal-ai/kokoro/spanish", rx: /^(ef_|em_)/i, f: "ef_dora", m: "em_alex" },
  }[lang] || null;
  const p = T || { endpoint: "fal-ai/kokoro/brazilian-portuguese", rx: /^(pf_|pm_)/i, f: "pf_dora", m: "pm_alex" };
  const own = p.rx.test(String(voiceIdRaw || ""));
  return { endpoint: p.endpoint, voice: own ? String(voiceIdRaw) : gender === "female" ? p.f : p.m, ownVoice: own };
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
      const noun = hasModel || rule.bare ? (lang === "en" ? rule.en : lang === "es" ? "" : rule.pt) || "" : "";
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

// ============================================================================
// V53: BLINDAGEM ANTI-BANIMENTO (TikTok Shop) — texto de narração/legenda/CTA
//  1) demonstrativos duplicados ("esse este relógio" → "este relógio")
//  2) escassez falsa (enquanto ainda tem estoque, últimas unidades, antes que acabe...)
//  3) características ausentes dos prints (ex.: à prova d'água) — só passam se a ficha técnica afirmar
// ============================================================================
const DEMONSTRATIVE_WORD = "(?:est[ea]s?|ess[ea]s?|aquel(?:e|a|es|as))";
const DUP_DEMONSTRATIVE_RX = new RegExp(String.raw`(?<![\p{L}])${DEMONSTRATIVE_WORD}(?:\s+${DEMONSTRATIVE_WORD})+(?![\p{L}])`, "giu");
const SCARCITY_RXS = [
  /\s*(?:,|(?<![\p{L}])e(?![\p{L}]))?\s*(?:enquanto|até)\s+(?:ainda\s+)?(?:tem|tiver|houver|há|durar)\s+(?:o\s+)?estoque/giu,
  /\s*(?:,|(?<![\p{L}])e(?![\p{L}]))?\s*(?:[úu]ltimas?\s+unidades?|[úu]ltimas?\s+pe[çc]as?|[úu]ltimo\s+lote|estoque\s+(?:limitado|acabando|baixo|quase\s+esgotado)|quase\s+esgotad[oa]s?|corre\s+que\s+(?:est[áa]\s+)?acabando|restam\s+poucas?\s+unidades?|poucas?\s+unidades?\s+(?:restantes?|dispon[íi]veis?))/giu,
];
const WATERPROOF_RX = /\s*(?:,|(?<![\p{L}])e(?![\p{L}]))?\s*(?:totalmente\s+|100%\s+)?(?:[àa]\s+prova\s+d['’´`]?\s*[áa]gua|resistente\s+[àa]\s+[áa]gua|imperme[áa]vel|waterproof)(?:\s+e(?![\p{L}]))?/giu;
const PDF_PRICE_DISCOUNT_RX = /\s*(?:,|(?<![\p{L}])e(?![\p{L}]))?\s*(?:por\s+apenas\s+)?(?:R\$\s*\d[\d.,]*|\b\d{1,3}(?:[.,]\d{3})*\s*reais\b|\b\d{1,2}\s*%\s*(?:off|de\s+desconto)|compre\s+\d+\s+leve\s+\d+|frete\s+gr[áa]tis(?:\s+para\s+todo\s+(?:o\s+)?brasil)?)/giu;
const PDF_MIRACLE_MEDICAL_RX = /\s*(?:,|(?<![\p{L}])e(?![\p{L}]))?\s*(?:100%\s+garantid[oa]s?|resultados?\s+garantidos?|efeito\s+garantido|cura\s+definitiva|milagros[oa]s?|sem\s+contraindica[çc][ãa]o|cientificamente\s+comprovad[oa]|tratamento\s+m[ée]dico|aprovad[oa]\s+pel[oa]\s+anvisa|emagrece\s+em\s+\d+\s*(?:dias?|horas?|semanas?))/giu;
const PDF_COMPETITOR_RX = /\b(?:shopee|mercado\s*livre|aliexpress|shein|temu|magalu|amazon|kwai|capcut)\b/giu;

function specsAffirmWaterproof(specs) {
  const t = String(specs || "");
  WATERPROOF_RX.lastIndex = 0;
  const has = WATERPROOF_RX.test(t);
  WATERPROOF_RX.lastIndex = 0;
  if (!has) return false;
  return !/(?<![\p{L}])(n[ãa]o|sem|nunca)(?![\p{L}])[^.;,]{0,24}(?:prova\s+d|resistente|imperme|waterproof)/iu.test(t);
}

// Remove palavra repetida em sequência ("no no", "de de", "o o"), sem diferenciar maiúsculas/minúsculas
function dedupeConsecutiveWords(text) {
  return String(text || "").replace(/(?<![\p{L}\p{N}])([\p{L}]+)(?:[ \t]+\1)+(?![\p{L}\p{N}])/giu, "$1");
}

function sanitizeCopyClaims(input, opts = {}) {
  let t = String(input ?? "");
  if (!t.trim()) return t;
  t = t.replace(DUP_DEMONSTRATIVE_RX, (m) => m.trim().split(/\s+/).pop());
  t = dedupeConsecutiveWords(t);
  t = t
    .replace(/\b(?:bot[ãa]o|selo)\s+laranja\b/gi, "botão")
    .replace(PDF_COMPETITOR_RX, "")
    .replace(/\bclique\s+na\s+sacolinha\s+aqui\s+embaixo\b/gi, "\u0001NXCTA\u0001")
    .replace(/\btoque\s+na\s+sacolinha\b/gi, "\u0002NXTOQUE\u0002") // v188: CTA "Toque na sacolinha" liberada
    .replace(/\b(?:sacolinha|(?:(?:adicion\w*|colo[cq]\w*|jog\w*|pon\w*|clic\w*|toqu\w*|aperte\w*|acess\w*|v[aá]|vai|ir|finaliz\w*|compr\w*|garant\w*)\s+(?:\S+\s+){0,3}?(?:no|ao|pelo|[àa]o)\s+carrinhos?(?!\s+(?:de|do|da|infantil|infantis|el[eé]tric\w*|autom\w*|rosa|azul|vermelho|preto|branco))|carrinhos?\s+(?:laranja|amarelo|abaixo|aqui\s+embaixo|do\s+tiktok|da\s+loja)|(?:bot[aã]o|[ií]cone)\s+(?:d[oe]\s+)?carrinho))\b/gi, "")
    .replace(/\u0001NXCTA\u0001/g, "clique na sacolinha aqui embaixo")
    .replace(/\u0002NXTOQUE\u0002/g, "toque na sacolinha")
    .replace(/\b(?:toque|clique|clica|toca)\s+(?:no|em)\s+link\s+(?:na\s+bio|da\s+bio|na\s+descri[cç][aã]o)\b/gi, "toque no botão aqui embaixo")
    .replace(/\blink\s+(?:na\s+bio|da\s+bio|na\s+descri[cç][aã]o)\b/gi, "");
  for (const rx of SCARCITY_RXS) t = t.replace(rx, "");
  t = t.replace(PDF_PRICE_DISCOUNT_RX, "");
  if (!opts.allowMedical) t = t.replace(PDF_MIRACLE_MEDICAL_RX, "");
  if (!specsAffirmWaterproof(opts.specs)) t = t.replace(WATERPROOF_RX, "");
  return t
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,;])\s*([.!?])/g, "$2")
    .replace(/,\s*,/g, ",")
    .replace(/([.!?])\s*[,;]/g, "$1")
    .replace(/^[\s,;]+/, "")
    .replace(/(?<![\p{L}])(?:com|e|de|do|da|em|para)\s*([.!?])/giu, "$1")
    .trim();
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
    if (SCRIPT_KEY_RE.test(key)) return sanitizeCopyClaims(sanitizeTrademarks(value, "pt").text);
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







// v49: sem termos anatômicos (disparavam o content checker da fal.ai)



// ============================================================================
// v49: BLINDAGEM CONTRA O CONTENT CHECKER DA FAL.AI
// 1) Nenhum prompt enviado à fal.ai contém rosto/face/skin/body ou termos
//    anatômicos negativos — cenas de uso viram "produto em uso elegante".
// 2) Bloqueio (content checker / flagged) → fallback imediato com prompt 100%
//    focado no produto: imagem → fal-ai/nano-banana/edit, vídeo → H3-Max.
// ============================================================================
const FAL_UNSAFE_TERMS_RX =
  /\b(rostos?|faces?|facial|skin|pele|body|bodies|corpo|heads?|eyes?|olhos?|portraits?|lips?|neck(?:line)?s?|pesco[cç]o|chest|torso|cheeks?|cheekbones?|collarbones?|anatom\w*|fingers?|fingertips?|dedos?|limbs?|nude|naked|nudity|bare|flesh|shirtless|deformed|disfigured|mutated|mutilated|blink\w*|smil\w*|breath\w*|kiss\w*|sexy|sensual\w*|lingerie|bikini|underwear|cleavage|child(?:ren)?|kids?|bab(?:y|ies)|crian[cç]as?|infantil)\b/i;

const FAL_SAFE_REPLACEMENTS = [
  [/\b(?:full\s+)?(?:upright\s+)?(front|rear|back|main|hero|top|bottom|side)\s+faces?\b/gi, "$1 side"],
  [/\bwatch\s+faces?\b/gi, "dial"],
  [/\bdial\s*\/\s*faces?\b/gi, "dial"],
  [/\bfaces?\s+of\s+the\b/gi, "front of the"],
  [/\bclock\s+faces?\b/gi, "dial"],
  [/\bbody\s+(?:splash|mist)\b/gi, "fragrance mist"],
  [/\bcar\s+body(?:work)?\b/gi, "car paintwork"],
  [/\bcase\s+body\b/gi, "case"],
  [/\b(?:product|bottle|device|main)\s+body\b/gi, "product"],
  [/\bbody\s+of\s+the\s+(product|bottle|device|watch|case)\b/gi, "$1"],
  [/\bface\s*down\b/gi, "upside down"],
  [/\bface\s*up\b/gi, "upright"],
];

// V53: remove 100% dos efeitos artificiais (estrelinhas/faíscas/starburst/lens flare fake) de qualquer prompt enviado
const FAKE_FX_RX = /(?<![A-Za-z])(sparks?|sparkl\w*|starbursts?|star\s*burst\w*|glints?|flares?|flaring|twinkl\w*|glitter\w*|glisten\w*|shimmering\s+stars?)(?![A-Za-z])/i;
function stripFakeEffects(text) {
  const s = String(text || "");
  if (!FAKE_FX_RX.test(s)) return s;
  const out = [];
  for (const sen of s.split(/(?<=[.;!?])\s+/)) {
    if (!FAKE_FX_RX.test(sen)) {
      out.push(sen);
      continue;
    }
    const keep = sen.split(/,\s*|\s+[—–-]\s+/).filter((c) => c.trim() && !FAKE_FX_RX.test(c));
    if (keep.length) out.push(keep.join(", ").replace(/[,\s]+$/, "") + ".");
  }
  return out.join(" ").replace(/\.{2,}/g, ".").replace(/\s{2,}/g, " ").trim();
}

function toFalSafePrompt(text, maxLen = 1800) {
  let s = stripFakeEffects(text);
  if (!s.trim()) return "";
  for (const [rx, rep] of FAL_SAFE_REPLACEMENTS) s = s.replace(rx, rep);
  // Remove cada frase/cláusula que ainda contenha um termo de risco (inclusive negações tipo "no faces")
  const sentences = s.split(/(?<=[.;!?])\s+/);
  const keptSentences = [];
  for (const sen of sentences) {
    if (!FAL_UNSAFE_TERMS_RX.test(sen)) {
      keptSentences.push(sen);
      continue;
    }
    const clauses = sen.split(/,\s*|\s+[—–-]\s+|:\s+/);
    const keep = clauses.filter((c) => c.trim() && !FAL_UNSAFE_TERMS_RX.test(c));
    if (keep.length) keptSentences.push(keep.join(", ").replace(/[,\s]+$/, "") + ".");
  }
  return keptSentences
    .join(" ")
    .replace(/\s+([,.;])/g, "$1")
    .replace(/([,;])\s*([.;])/g, "$2")
    .replace(/\.{2,}/g, ".")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, maxLen);
}

function isContentFlagged(errLike) {
  let s = "";
  try {
    s = typeof errLike === "string" ? errLike : JSON.stringify(errLike || {});
  } catch (_) {
    s = String(errLike || "");
  }
  return /content[\s_-]*checker|flagged|content[\s_-]*polic|policy[\s_-]*violation|nsfw|sensitive\s+content|safety\s+(?:checker|filter|system)|moderation|prohibited/i.test(s);
}

// Cena de uso real elegante por nicho (sem pessoas descritas, sem anatomia)
















// ---------------------------------------------------------------------------
// Fallback no meio da fila (bloqueio aparece só no resultado): o plano seguro
// vai ASSINADO (HMAC) dentro do statusUrl, que o frontend devolve em cada poll.
// O mapeamento job original → job de fallback fica em KV (env.NX_JOBS_KV, se
// existir) + Cache API + memória, para nunca resubmeter o mesmo corte 2 vezes.
// ---------------------------------------------------------------------------
const SAFE_FALLBACK_ENDPOINTS = new Set([SCENE_MODEL_NB_EDIT_LEGACY, "minimax/h3-max/image-to-video"]);
const FALLBACK_TTL_SEC = 7200;
const FALLBACK_MEMO = new Map();

function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(s) {
  const b = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b + "=".repeat((4 - (b.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function hmacHex(secret, data) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fallbackSecret(env) {
  return String(env?.NX_FALLBACK_SECRET || env?.SUPABASE_SERVICE_ROLE_KEY || env?.FAL_KEY || "");
}

async function signFallbackPlan(env, plan) {
  const secret = fallbackSecret(env);
  if (!secret) return "";
  const body = b64urlEncode(JSON.stringify(plan));
  return `${body}.${await hmacHex(secret, body)}`;
}

// v186: regeração seletiva SEM cobrança duplicada — token assinado emitido no 1º submit_clip pago de cada corte (uid + run + corte); a regeração auditada (máx. 2x) só sai a custo 0 com token válido
async function signRegenToken(env, uid, key) {
  const secret = fallbackSecret(env);
  if (!secret) return "";
  const body = b64urlEncode(JSON.stringify({ uid, k: "regen", key, exp: Math.floor(Date.now() / 1000) + 6 * 3600 }));
  return `${body}.${await hmacHex(secret, body)}`;
}
async function verifyRegenToken(env, token, uid, key) {
  try {
    const [body, sig] = String(token || "").split(".");
    const secret = fallbackSecret(env);
    if (!body || !sig || !secret || (await hmacHex(secret, body)) !== sig) return false;
    const p = JSON.parse(b64urlDecode(body));
    return Boolean(p && p.k === "regen" && p.uid === uid && p.key === key && Number(p.exp) >= Date.now() / 1000);
  } catch (_) { return false; }
}

async function verifyFallbackPlan(env, token, userId) {
  try {
    const [body, sig] = String(token || "").split(".");
    if (!body || !sig) return null;
    const secret = fallbackSecret(env);
    if (!secret || (await hmacHex(secret, body)) !== sig) return null;
    const plan = JSON.parse(b64urlDecode(body));
    if (!plan || plan.uid !== userId || Number(plan.exp) < Date.now() / 1000) return null;
    if (!SAFE_FALLBACK_ENDPOINTS.has(plan.endpoint) || !plan.payload || typeof plan.payload !== "object") return null;
    return plan;
  } catch (_) {
    return null;
  }
}

function attachFallbackToken(statusUrl, token) {
  if (!statusUrl || !token) return statusUrl;
  return `${statusUrl}${statusUrl.includes("?") ? "&" : "?"}nxfb=${token}`;
}

function splitFallbackToken(url) {
  const s = String(url || "");
  const m = s.match(/[?&]nxfb=([^&#]+)/);
  if (!m) return { url: s, token: "" };
  const clean = s.replace(/([?&])nxfb=[^&#]+&?/, "$1").replace(/[?&]$/, "");
  return { url: clean, token: m[1] };
}

// A FAL request identifier is not an authorization credential. Sign all new
// queue links for their authenticated owner; old jobs can be recovered only
// against the owner's server-side job receipt.
function nxQueueCanonical(value) {
  try {
    const u=new URL(value);
    if(u.origin!=="https://queue.fal.run"||u.username||u.password||u.search||u.hash||
       !/^\/[A-Za-z0-9_./-]+\/requests\/[A-Za-z0-9_-]+\/status\/?$/.test(u.pathname))return "";
    return u.href.replace(/\/$/,"");
  }catch{return "";}
}
async function nxOwnedQueueUrl(env,uid,value) {
  if(!value)return "";
  const status=nxQueueCanonical(value);
  if(!status)throw Error("URL do provedor inválida.");
  const token=await signRegenToken(env,uid,"poll:"+status);
  if(!token)throw Error("Não foi possível autenticar a consulta.");
  return status+"?nxown="+token;
}
function nxSplitQueueOwner(value) {
  try{
    const u=new URL(value),tokens=u.searchParams.getAll("nxown");
    if(tokens.length>1)return {url:"",token:""};
    u.searchParams.delete("nxown");
    return {url:u.href,token:tokens[0]||""};
  }catch{return {url:"",token:""};}
}
async function nxQueueOwner(env,user,status,token) {
  if(token)return verifyRegenToken(env,token,user.id,"poll:"+status);
  // Recovery of legacy persisted jobs only. Never check another account or
  // send the provider credentials if the receipt service is unavailable.
  try{
    const query=new URLSearchParams({user_id:"eq."+user.id,status_url:"eq."+status,select:"status_url",limit:"1"});
    const r=await fetch(env.SUPABASE_URL+"/rest/v1/nx_v5_jobs?"+query,{method:"GET",headers:v5JobHeaders(env),signal:AbortSignal.timeout(5000)});
    return r.ok&&(await r.json()).some(row=>row.status_url===status);
  }catch{return false;}
}

function requestIdFromQueueUrl(url) {
  const m = String(url || "").match(/\/requests\/([^/?#]+)/);
  return m ? m[1] : "";
}

// v88_nocream_angles: reaproveitamento/cache de clipes DESATIVADO (nunca devolve clipe/cena antiga)
const NX_DISABLE_CLIP_REUSE = true;
async function fallbackMapGet(env, reqId) {
  if (!reqId || NX_DISABLE_CLIP_REUSE) return null;
  if (FALLBACK_MEMO.has(reqId)) return FALLBACK_MEMO.get(reqId);
  try {
    if (env?.NX_JOBS_KV) {
      const v = await env.NX_JOBS_KV.get(`nxfb:${reqId}`, "json");
      if (v) return v;
    }
  } catch (_) {}
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const r = await caches.default.match(`https://nexora-fallback.internal/${reqId}`);
      if (r) return await r.json();
    }
  } catch (_) {}
  return null;
}

async function fallbackMapSet(env, reqId, value) {
  if (!reqId || NX_DISABLE_CLIP_REUSE) return;
  FALLBACK_MEMO.set(reqId, value);
  if (FALLBACK_MEMO.size > 2000) FALLBACK_MEMO.delete(FALLBACK_MEMO.keys().next().value);
  try {
    if (env?.NX_JOBS_KV) await env.NX_JOBS_KV.put(`nxfb:${reqId}`, JSON.stringify(value), { expirationTtl: FALLBACK_TTL_SEC });
  } catch (_) {}
  try {
    if (typeof caches !== "undefined" && caches.default) {
      await caches.default.put(
        `https://nexora-fallback.internal/${reqId}`,
        new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json", "Cache-Control": `max-age=${FALLBACK_TTL_SEC}` } })
      );
    }
  } catch (_) {}
}

// Cláusula afirmativa de lente desobstruída nas cenas humanas (foto-base)


// Foto-base de produto: produto MAIOR no quadro (~42%) para o rótulo sobreviver ao vídeo










const ACTION_CREDIT_COSTS = {
  get_options: 0,
  select_prompt: 0,
  sanitize_script: 0,
  generate_script: 0,
  submit_scene: 1,
  generate_angle: 1,
  describe_product: 0,
  analyze_product_screenshots: 0,
  generate_seo: 0,
  fetch_product_link: 0,
  proxy_image: 0,
  pick_single_unit_photo: 0,
  verify_angle_fidelity: 0,
  count_products: 0,
  hand_presence_check: 0, // v10.0: 2ª análise visual independente (mão/dedos/braço humano) dos clipes de produto
  mockup_fidelity_check: 0, // v8.0: auditoria por visão do mockup premium (original × gerado)
  scene_activity_check: 0, // v7.8: auditoria visual do still de ação (sem créditos NEXORA)
  creative_director: 0,
  fill_visual_fields: 0,
  audit_scene_frame: 0,
  verify_distinct_angle: 0,
  triage_product_photos: 0,
  submit_clip: 3,
  submit_music: 1,
  clone_voice: 3,
  submit_tts: 1,
  transcribe_words: 0,
  remove_bg: 1,
};

const NX_PAID_INTENT = new Set(["v5_step", "submit_scene", "generate_angle", "submit_clip", "submit_music", "clone_voice", "submit_tts", "remove_bg", "sport_scene_still", "nx_economy_clip", "nx_economy_voice"]);
const ACTION_DESCRIPTIONS = {
  get_options: "Listagem de modelos de conversão e trilhas",
  select_prompt: "Seleção inteligente de prompt e prévia de exemplo",
  sanitize_script: "Remoção de marcas registradas do roteiro",
  generate_script: "Roteiro de narração persuasiva inédito (IA)",
  submit_scene: "Geração de cena visual 9:16",
  generate_angle: "Geração de ângulo 3D do produto",
  describe_product: "Descrição visual automática do produto",
  analyze_product_screenshots: "Extração automática de dados a partir dos prints do anúncio",
  generate_seo: "SEO completo (título, descrição e hashtags)",
  fetch_product_link: "Importação do produto por link",
  proxy_image: "Proxy de imagem do anúncio (anti-CORS)",
  pick_single_unit_photo: "Escolha da foto com UMA única unidade do produto",
  verify_angle_fidelity: "Verificação de fidelidade de ângulo 3D",
  count_products: "Auditoria: contagem de produtos e creme na mão",
  scene_activity_check: "Auditoria visual do still de ação (luvas/boxe/anatomia)",
  mockup_fidelity_check: "Auditoria de fidelidade do mockup premium",
  hand_presence_check: "Auditoria visual: mão humana em clipe de produto",
  creative_director: "Diretor Criativo IA (visão)",
  fill_visual_fields: "Preenchimento real de macro e descrição visual",
  audit_scene_frame: "Auditoria do frame-base da cena",
  verify_distinct_angle: "Verificação de ângulo distinto",
  triage_product_photos: "Triagem das fotos + preenchimento dos campos em 1 chamada",
  submit_clip: "Geração de clipe de vídeo cinematográfico",
  submit_music: "Geração de trilha sonora cinematográfica (Lyria 2)",
  clone_voice: "Clonagem de voz de referência",
  submit_tts: "Narração de voz (TTS)",
  transcribe_words: "Sincronização de legendas",
  remove_bg: "Remoção de fundo de imagem",
};

const ACTION_ALIASES = {
  sport_scene_still: "submit_scene", // v189: stills fotorrealistas das cenas esportivas (prompt montado no servidor, allowlist de 6 chaves)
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
  edit_image: "generate_angle",
  describe_product: "describe_product",
  analyze_product_screenshots: "analyze_product_screenshots",
  generate_seo: "generate_seo",
  seo: "generate_seo",
  fetch_product_link: "fetch_product_link",
  import_link: "fetch_product_link",
  proxy_image: "proxy_image",
  pick_single_unit_photo: "pick_single_unit_photo",
  verify_angle_fidelity: "verify_angle_fidelity",
  count_products: "count_products",
  scene_activity_check: "scene_activity_check",
  mockup_fidelity_check: "mockup_fidelity_check",
  hand_presence_check: "hand_presence_check",
  creative_director: "creative_director",
  fill_visual_fields: "fill_visual_fields",
  audit_scene_frame: "audit_scene_frame",
  veo_director: "veo_director",
  audit_video_pillars: "audit_video_pillars",
  verify_distinct_angle: "verify_distinct_angle",
  triage_product_photos: "triage_product_photos",
  triage_photos: "triage_product_photos",
  check_single_unit: "pick_single_unit_photo",
  analisar_prints: "analyze_product_screenshots",
  extract_prints: "analyze_product_screenshots",
  product_screenshots: "analyze_product_screenshots",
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

// v146: Kokoro TTS — siglas em inglês soletradas errado (UP, OK, VIP...) e frases truncadas ("...para um.")
// v179: frases genéricas/alegações proibidas em suplementos/fitness → tom manifesto esportivo sem promessa médica
function nxScrubGenericSportClaims(txt) {
  return String(txt || "")
    .replace(/cansad[oa]\s+de\s+n[ãa]o\s+ter\s+(?:a\s+)?energia\s+que\s+(?:voc[êe]\s+)?precisa\s*\?/gi, "Treino sério pede disciplina.") // v180
    .replace(/potencialize\s+(?:o\s+|os\s+)?(?:seus?\s+)?treinos?(?:\s+com\s+[^.!?,]*)?/gi, "Reforce a sua rotina de treino") // v180
    .replace(/aumente\s+(?:a\s+|o\s+)?(?:sua\s+|seu\s+)?(?:for[çc]a|performance|desempenho)(?:\s+e\s+(?:a\s+|o\s+)?(?:sua\s+|seu\s+)?(?:performance|for[çc]a|desempenho))?/gi, "Mantenha a constância no treino") // v180
    .replace(/(?:a\s+)?energia\s+que\s+(?:voc[êe]\s+)?precisa/gi, "a disciplina que o treino pede") // v180
    .replace(/\b(ganhe|ganhar|tenha|ter|sinta|sentir)\s+mais\s+(for[çc]a|energia|disposi[çc][ãa]o)(\s+e\s+(for[çc]a|energia|disposi[çc][ãa]o|resist[êe]ncia))?/gi, "Treine com disciplina e constância")
    .replace(/\b(for[çc]a e energia|energia e for[çc]a|energia extra|energia de sobra|turbine (?:o )?(?:seu )?(?:treino|desempenho))\b/gi, "disciplina e constância")
    .replace(/\b(cura\s+doen[çc]as|trata\s+les[õo]es|previne\s+doen[çc]as|emagre[çc]a\s+r[áa]pido|queima(?:r)?\s+gordura|milagr\w+)/gi, "constância no treino"); // v179b: só alegações médicas completas; "trata" isolado preservado
}
function nxFixSpeechText(raw) {
  let t = String(raw || "");
  if (!t.trim()) return t;
  t = nxScrubGenericSportClaims(t); // v179
  t = t.replace(/\b(e\s+)(?:garanta|garante)\s*([!.?])/gi, "$1garanta o seu$2").replace(/\b(e\s+)(?:garanta|garante)\s*$/i, "$1garanta o seu!"); // v158: nunca deixar o verbo sem complemento
  const ACR = { UP: "", OK: "certo", VIP: "exclusivo", WOW: "uau", SOS: "socorro", DIY: "faça você mesmo" };
  t = t.replace(/\b(UP|OK|VIP|WOW|SOS|DIY)\b/g, (m) => ACR[m]).replace(/\b[Oo][Kk]\b/g, "certo");
  const sents = t.split(/(?<=[.!?])\s+/);
  const DANGLE = /(?:\s+(?:para|pra|de|do|da|dos|das|com|e|em|no|na|nos|nas|ao|por|que|se|ou|mas|um|uma|o|os|as|seu|sua|meu|minha))+\s*([.!?])$/i;
  const outS = [];
  for (let sn of sents) {
    sn = sn.replace(DANGLE, "$1").replace(/\s+([,.;:!?])/g, "$1").replace(/\s{2,}/g, " ").trim();
    if (!sn) continue;
    if (sn.replace(/[^\p{L}\s]/gu, "").trim().split(/\s+/).filter(Boolean).length < 2) continue; // sobrou frase de 1 palavra
    sn = sn.charAt(0).toUpperCase() + sn.slice(1);
    outS.push(sn);
  }
  return outS.join(" ").replace(/\s{2,}/g, " ").trim();
}

function expandPtBrUnitsForSpeech(rawText) {
  let out = String(rawText || "").replace(/\s+/g, " ").trim();
  if (!out) return "";
  out = out
    .replace(/(\d+(?:[.,]\d+)?)\s*mcg\b/gi, (_, n) => `${n} ${n === "1" ? "micrograma" : "microgramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*mg\b/gi, (_, n) => `${n} ${n === "1" ? "miligrama" : "miligramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*kg\b/gi, (_, n) => `${n} ${n === "1" ? "quilo" : "quilos"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*ml\b/gi, (_, n) => `${n} ${n === "1" ? "mililitro" : "mililitros"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*mah\b/gi, (_, n) => `${n} miliampères hora`)
    .replace(/(\d+(?:[.,]\d+)?)\s*g(?=\s|[.,;!?)]|$)/gi, (_, n) => `${n} ${n === "1" ? "grama" : "gramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*l(?=\s|[.,;!?)]|$)/gi, (_, n) => `${n} ${n === "1" ? "litro" : "litros"}`)
    .replace(/(\d+)\s*c[aá]ps(?:ulas)?\.?\b/gi, (_, n) => `${n} ${n === "1" ? "cápsula" : "cápsulas"}`)
    .replace(/(\d+)\s*comp(?:rimidos)?\.?\b/gi, (_, n) => `${n} ${n === "1" ? "comprimido" : "comprimidos"}`)
    .replace(/(\d+)\s*un(?:id(?:ades)?)?\.?\b/gi, (_, n) => `${n} ${n === "1" ? "unidade" : "unidades"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*cm\b/gi, (_, n) => `${n} ${n === "1" ? "centímetro" : "centímetros"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*mm\b/gi, (_, n) => `${n} ${n === "1" ? "milímetro" : "milímetros"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*w\b/gi, (_, n) => `${n} ${n === "1" ? "watt" : "watts"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*hz\b/gi, (_, n) => `${n} hertz`);
  return nxFixSpeechText(out.replace(/\s+/g, " ").trim());
}

// Remove siglas/letras literais (ex: R/L markings) de prompts de cena


// Foto-base de produto: remove acessórios soltos e normaliza a escala para ~42%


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

// Cloudflare Pages may reject redirect:"error" without a compatibility flag.
// Manual redirects must be refused explicitly so the FAL key is never forwarded.
async function fetchFalQueueNoRedirect(url, falKey, signal) {
  const target = new URL(url);
  if (target.origin !== "https://queue.fal.run" || target.username || target.password) {
    throw new Error("URL da fila fal.ai inválida.");
  }
  const response = await fetch(target.href, {
    method: "GET", redirect: "manual",
    headers: { Authorization: `Key ${falKey}` },
    ...(signal ? { signal } : {}),
  });
  if ((response.status >= 300 && response.status < 400) || response.type === "opaqueredirect") {
    throw new Error("Redirecionamento inesperado na fila fal.ai (bloqueado por segurança).");
  }
  return response;
}

function buildQueueUrlFromRequestId(endpoint, requestId) {
  const cleanEp = String(endpoint || "").trim().replace(/^\/+/, "");
  const cleanId = String(requestId || "").trim().replace(/^\/+/, "");
  if (!cleanEp || !cleanId) return "";
  return `${FAL_QUEUE_BASE}/${cleanEp}/requests/${cleanId}/status`;
}

const FAL_BALANCE_EXHAUSTED_RX = /exhausted\s+balance|user\s+is\s+locked|top\s+up\s+your\s+balance|insufficient\s+balance|fal\.ai\/dashboard\/billing/i;
const FAL_BALANCE_BILLING_URL = "https://fal.ai/dashboard/billing";
const FAL_BALANCE_FRIENDLY_MSG = "Falha na API fal.ai — verifique FAL_KEY e endpoint.";

function isFalBalanceExhausted(input) {
  if (!input) return false;
  if (typeof input === "string") return FAL_BALANCE_EXHAUSTED_RX.test(input);
  try {
    return FAL_BALANCE_EXHAUSTED_RX.test(JSON.stringify(input));
  } catch (_) {
    return false;
  }
}

function formatFalError(json, fallback = "Falha na geração fal.ai.") {
  if (!json || typeof json !== "object") {
    return fallback;
  }
  let raw = "";
  if (typeof json.error === "string" && json.error.trim()) raw = json.error.trim();
  else if (typeof json.detail === "string" && json.detail.trim()) raw = json.detail.trim();
  else if (Array.isArray(json.detail) && json.detail.length > 0) {
    raw = json.detail
      .map((d) => {
        const loc = Array.isArray(d?.loc) ? d.loc.join(".") : "";
        const msg = d?.msg || JSON.stringify(d);
        return loc ? `${loc}: ${msg}` : msg;
      })
      .join(" | ");
  }
  return raw || fallback;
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
  if (/dual.?kling|kling.?eco/.test(s)) return "dual-kling-eco";
  if (/dual.?(veo)?.?fast/.test(s)) return "dual-veo-fast";
  if (/veo.*ultra/.test(s)) return "veo-3.1-ultra";
  if (/veo/.test(s)) return "veo-3.1";
  if (/seedance/.test(s)) return "seedance-2.5";
  if (/kling.*2.?5|turbo/.test(s)) return "kling-2.5-turbo";
  if (/kling/.test(s)) return "kling-2.6";
  if (/h3|minimax|hailuo/.test(s)) return "h3-max";
  return "";
}

// Cadeia permitida: Veo 3.1 Reference-to-Video (2 ângulos, sem áudio <= US$ 0,25/s) + fallbacks econômicos (<= US$ 0,10/s); Seedance (<= US$ 0,60/s)
function allowedClipChain(engine, costTable) {
  const raw = VIDEO_ENGINE_CHAINS[engine] || VIDEO_ENGINE_CHAINS[VIDEO_ENGINE];
  const table = costTable || CLIP_COST_USD_PER_SEC_DEFAULT;
  const maxUsd = engine === "seedance-2.5"
    ? MAX_SEEDANCE_USD_PER_SEC
    : ((engine === "veo-3.1" || engine === "veo-3.1-ultra") ? MAX_VEO_ULTRA_USD_PER_SEC : MAX_CLIP_USD_PER_SEC);
  const ok = raw.filter((m) => Number(table[m] ?? 1) <= maxUsd);
  return ok.length ? ok : VIDEO_ENGINE_CHAINS[VIDEO_ENGINE].filter((m) => Number(table[m] ?? 1) <= MAX_VEO_ULTRA_USD_PER_SEC);
}

// Prompt compacto (H3/Kling têm limite de caracteres menor que o Veo): reordena para que CÂMERA e TRAVAS fiquem sempre antes do cenário
function composeCompactVideoPrompt(raw) {
  const s = String(raw || "");
  const iLock = s.indexOf("PRODUCT LOCK");
  const iSet = s.indexOf("SET & REAL PHYSICS");
  const iLocks = s.indexOf("LOCKS:", iSet);
  const iCam = s.indexOf("CAMERA &", iLocks);
  if (iLock < 0 || iSet < iLock || iLocks < iSet || iCam < iLocks) return s;
  const head = s.slice(0, iLock).trim();
  const plock = s.slice(iLock, iSet).trim();
  const setPart = s.slice(iSet, iLocks).trim();
  let locks = s.slice(iLocks, iCam).trim();
  locks = locks.replace(/\s*Exclude:[^.]*\./i, "");
  const cam = s.slice(iCam).trim();
  return [head, cam, locks, plock, setPart].filter(Boolean).join(" ");
}

function resolveVideoEngine(body, cfg) {
  return normalizeVideoEngine(body?.videoEngine || body?.video_engine) || cfg.videoEngine || VIDEO_ENGINE;
}

// Duração do clipe Seedance 2.5: padrão "10" (00:00–00:10 contínuo em 1 tomada guiada por 3 keyframes FLUX 3 Edit; suporta 4..12s)
function resolveSeedanceDuration(body, totalSeconds) {
  const forced = Number(String(body?.seedanceDuration ?? body?.clipDurationSeedance ?? "").replace(/[^\d.]/g, ""));
  if (Number.isFinite(forced) && forced >= 4 && forced <= 12) return String(Math.round(forced));
  if (totalSeconds <= 12) return "10";
  return "10";
}

const isSeedanceModel = (m) => m === CLIP_MODEL_SEEDANCE25_REF || m === CLIP_MODEL_SEEDANCE25_FLASH_REF;
const isVeoRefModel = (m) => m === CLIP_MODEL_VEO31_REF;
const isVeoModel = (m) => m === CLIP_MODEL_VEO31_REF || m === CLIP_MODEL_VEO31_LITE || m === CLIP_MODEL_VEO31_FAST || m === CLIP_MODEL_VEO31_ULTRA;
const isH3Model = (m) => m === CLIP_MODEL_H3_MAX || m === CLIP_MODEL_H3_MAX_REF || m === CLIP_MODEL_H3_MAX_TURBO;

function clipSecondsForModel(model, body, totalSeconds) {
  if (model === CLIP_MODEL_KLING26_PRO || model === CLIP_MODEL_KLING25_TURBO_PRO) return KLING_CLIP_SECONDS;
  if (isSeedanceModel(model)) return Number(resolveSeedanceDuration(body, totalSeconds));
  if (isVeoModel(model)) return resolveVeoClipSeconds(body);
  if (isH3Model(model)) return H3_MAX_DURATION;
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
  const normalized = String(text || "")
    .replace(/["“”`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized || normalized.length <= max) return normalized;
  const sliced = normalized.slice(0, max);
  const lastSpace = sliced.lastIndexOf(" ");
  let cut = lastSpace >= Math.floor(max * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  cut = cut.replace(/[,;:\-\s]+$/, "").trim();
  cut = cut.replace(/\s+\b(?:de|da|do|das|dos|com|em|para|por|e|a|o|the|of|with|and|in|on|for|to|at|by)$/i, "").trim();
  return cut.replace(/[,;:\-\s]+$/, "").trim();
}





// ============================================================================
// V101: VEO 3.1 — Diretor Comercial IA + Arquitetura Modular de 6 Blocos (Manual de Blindagem TikTok Shop)
// ============================================================================
const VEO_NEGATIVE_PROMPT =
  "burned-in subtitles, captions, text, words, numbers, gibberish, hallucinated micro-text, watermarks, brand logos, visible prices, CTA text, spoken voiceover, graphic overlays, " +
  "cross-dissolve at start, fade-in transparency, ghosting at 00:00, double exposure, " +
  "neon rings, glowing halos, glowing outline, white contour, sparkles, star particles, light rays, lens flare, split-screen, product swap, " +
  "horizontal flip, mirrored framing, incoherent disassembly, detached parts, altered shape, wrong colors, black cutout background, extra handles, extra legs, third leg, duplicated parts, mutated structure, invented parts, chiral morphing, shape warping, spinning like a top, " +
  "invented stands or sockets, balanced on thin tip, " +
  "heavy motion blur, smeared transitions, duplicate units, extra fingers, idle hands, frozen last frame, static hold at end, embedded voice";

function hasElongatedHandleOrGrip(text = "") {
  const s = normalizarTexto(String(text || ""));
  return /\b(alicate|ferramenta|tesoura|pinca|escova|pincel|aparelho manual|cortador|aparador|barbeador|depilador|chapinha|secador|prancha|modelador|chave|martelo|faca|espatula|colher|garfo|concha|ralador|descascador|abridor|furadeira|parafusadeira|serra|lima|lixa|estilete|seringa|caneta|lapis|massageador|cabo|alca|haste|plier|pliers|scissor|scissors|tweezer|tweezers|brush|tool|handle|grip|clipper|trimmer|shaver|cutter|knife|spatula|wrench|screwdriver|hammer|wand|handheld|elongated)\b/i.test(s);
}

// ÂNCORA UNIVERSAL DE IDENTIDADE DO PRODUTO (100% paramétrica para todos os nichos — inglês limpo quando directorIdentity está disponível)
function buildProductIdentityAnchor({ productName = "", visualDescription = "", macroDetail = "", specsSummary = "", directorIdentity = "" } = {}) {
  const dirClean = cleanInlineText(sanitizeTrademarks(String(directorIdentity || ""), "en").text, 220);
  const looksPureEnglishDir = dirClean.length >= 35 && !/[ãõáéíóúâêôç]/i.test(dirClean);
  if (looksPureEnglishDir) return dirClean;
  const parts = [];
  const pushClean = (raw, maxLen) => {
    const cleaned = cleanInlineText(sanitizeTrademarks(String(raw || ""), "en").text, maxLen);
    if (!cleaned) return;
    const normLow = normalizarTexto(cleaned);
    if (parts.some((p) => normalizarTexto(p).includes(normLow) || normLow.includes(normalizarTexto(p)))) return;
    parts.push(cleaned);
  };
  pushClean(dirClean, 180);
  pushClean(productName, 90);
  pushClean(visualDescription, 140);
  pushClean(macroDetail, 110);
  if (parts.length < 2) pushClean(specsSummary, 110);
  const anchor = cleanInlineText(parts.join(" — "), 260);
  return anchor || "exact single commercial product shown in the reference images";
}

// SANITIZADOR AUTOMÁTICO DE PROMPT POSITIVO (ZERO vazamento de "9:16", "16:9", "180-degree", "arc", graphic rings, split-screen, CTA ou preços no texto!)
const CLEAN_FRAME_SHIELD_CLAUSE =
  "Clean raw commercial footage: absolutely no text, no subtitles, no captions, no words, no numbers, no prices, no CTA, no watermarks, no logos or overlays burned into video; clean unmarked molded surface with zero stamped letters or numbers on product; keep separate handles clearly separated and never merged; safe visible angles only with NO blind rear rotation; product MUST rest naturally on the bench or be held ergonomically by a 5-finger hand (no standing upright on handle tips); no spoken voiceover; NO horizontal flip; frame 0 opens at 100% crisp opacity with zero curtain wipe, zero white flash, zero cross-dissolve; dramatic high-contrast rim lighting with continuous live motion until the very last frame.";

function sanitizeVideoPositivePrompt(rawPrompt = "", maxLen = 2600, opts = {}) {
  const appendShield = opts && opts.appendShield === false ? false : true;
  let body = String(rawPrompt || "");
  // Remove qualquer cláusula repetida antes de sanitizar o corpo criativo
  body = body
    .replace(/STRICTLY NO subtitles,[\s\S]*?NO brand logos\.?/gi, " ")
    .replace(/Clean raw commercial footage:[\s\S]*?(?:zero graphic overlays|tabletop lighting only)\.?/gi, " ")
    .replace(/STRICTLY NO text, NO numbers, NO letters, NO graphic overlays, NO geometric rings or arcs drawn on screen, NO watermarks, NO brand logos\.?/gi, " ");
  // Remove menções literais de proporção, graus, arcos, anéis gráficos, split-screen e neon/glow (preservando produtos reais como anéis de joalheria!)
  body = body
    .replace(/\b(?:vertical\s+)?9\s*[:x×\/]\s*16\b/gi, "vertical portrait")
    .replace(/\b16\s*[:x×\/]\s*9\b/gi, "widescreen")
    .replace(/\b(?:4\s*[:x×\/]\s*5|1\s*[:x×\/]\s*1)\b/gi, "portrait")
    // termos técnicos de ângulo viram linguagem visual pura (a câmera se move, nada é desenhado na tela)
    .replace(/\b180\s*[-–]?\s*degree(?:s)?(?:\s+(?:camera\s+)?(?:orbit|sweep|arc|turn|rotation|pan))?\b/gi, "smooth semicircular camera sweep around the stationary product")
    .replace(/\b360\s*[-–]?\s*degree(?:s)?\b/gi, "full sweeping")
    .replace(/\b(?:45|60|90|35)\s*[-–]?\s*degree(?:s)?\b/gi, "three-quarter")
    .replace(/\b180\s*°(?:\s+(?:camera\s+)?(?:orbit|sweep|arc|turn|rotation|pan))?/gi, "smooth semicircular camera sweep around the stationary product")
    .replace(/\b(?:orbital\s+camera\s+arcs?|camera\s+arcs?|orbital\s+arcs?)\b/gi, "smooth studio camera orbit")
    .replace(/\barcs?\b/gi, "smooth sweep")
    .replace(/\bring[-\s]*lights?\b/gi, "soft studio key light")
    .replace(/\b(?:white|glowing|neon|graphic|overlay|floating|orbital|halo|circular)\s+rings?\b/gi, "clean studio space")
    .replace(/\b(?:white|glowing|neon|graphic|overlay|drawn)\s+circles?\b/gi, "clean studio space")
    // "ring" solto nunca vai ao texto; joalheria segue descrita como "jewelry band" (mesmo objeto físico)
    .replace(/\brings\b/gi, "jewelry bands")
    .replace(/\bring\b/gi, "jewelry band")
    .replace(/\b(?:STRICTLY\s+)?(?:NO\s+)?split[-\s]*screen\b/gi, "single continuous full-frame view")
    .replace(/\b(?:NO\s+)?multi[-\s]*panel\s+collage\b/gi, "")
    .replace(/\b(?:NO\s+)?picture[-\s]*in[-\s]*picture\b/gi, "")
    .replace(/\b(?:NO\s+)?kaleidoscope\b/gi, "")
    .replace(/\b(?:NO\s+)?mirror\s+effect\b/gi, "")
    .replace(/\b(?:NO\s+)?(?:glowing\s+)?(?:blue|cyan|colored)?\s*neon(?:\s+(?:aura|glow|edge|rim|light|outline|contour))?\b/gi, "clean neutral studio light")
    .replace(/\b(?:NO\s+)?(?:blue|cyan|colored)\s+(?:glow|aura|halo|outline)\b/gi, "clean natural edge")
    .replace(/\b(?:NO\s+)?glowing\s+(?:outline|contour|edge|border|aura)\b/gi, "clean natural edge")
    .replace(/\b(?:(?:crisp|soft|warm|cool|golden|directional|dual|subtle|neutral-white|white)\s+)*rim[-\s]*(?:edge\s+)?(?:glow|glints?)\b/gi, "clean edge light")
    .replace(/\b(?:dynamic\s+|crisp\s+|warm\s+)?specular\s+(?:light\s+)?sweeps?\b/gi, "natural reflections")
    .replace(/\b(?:(?:glowing|rising|shimmering|tiny|drifting|golden)\s+)*(?:micro[-\s]*)?(?:sparks?(?!\s*plug)|embers?|gold[-\s]*dust|sparkles?|glints?)\b/gi, "")
    // Purga absoluta de qualquer copy de venda / CTA / preço / plataforma vazada no prompt visual (multiplataforma 100% limpa)
    .replace(/\b(?:clica|toque|aperta|clique)\s+(?:na|no)\s+(?:sacolinha|carrinho(?!\s+(?:de|do|da|infantil|infantis|el[eé]tric\w*|autom\w*))|link)[^.;,]*/gi, "")
    .replace(/\b(?:sacolinha|carrinho\s+laranja|link\s+na\s+bio|compre\s+agora|garanta\s+o\s+seu|frete\s+gr[aá]tis|oferta\s+rel[aâ]mpago|[uú]ltimas\s+unidades|promo[cç][aã]o\s+exclusiva|buy\s+now|shop\s+now|tap\s+below|click\s+below)\b/gi, "")
    .replace(/\b(?:R\$\s*\d[\d.,]*|\d+\s*%\s*(?:off|desconto))\b/gi, "")
    .replace(/\b(?:TikTok\s+Shop|Mercado\s+Livre|Shopee)\b/gi, "social commerce")
    .replace(/\s+([.,;:])/g, "$1")
    .replace(/\s*[,;]\s*[,;]+/g, ", ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  if (!appendShield) {
    return body.length > maxLen ? cutAtBoundary(body, maxLen) : body;
  }
  const limitBody = Math.max(200, maxLen - CLEAN_FRAME_SHIELD_CLAUSE.length - 2);
  if (body.length > limitBody) body = cutAtBoundary(body, limitBody);
  return `${body} ${CLEAN_FRAME_SHIELD_CLAUSE}`.replace(/\s{2,}/g, " ").trim();
}

// Guia de vídeo de referência por nicho (DECUPAGEM_VIDEOS_REFERENCIA.md / ../pacote-referencia)
// Quando NEXORA_REF_VIDEO_BASE_URL ou SEEDANCE_REF_VIDEOS_JSON estiverem configurados no Cloudflare env (ou body.referenceVideoUrl),
// o .mp4 público correspondente é enviado em video_urls (@Video1) para transferir APENAS ritmo de cortes e câmera (nunca o produto do vídeo-guia).
const SEEDANCE_REF_MOTION_BLUEPRINTS = {
  premium: {
    file: "902bb3f7-0455-46fe-9a47-1dde24e720b5.mp4",
    rhythm: "00:00-00:03 crisp centered hero push-in on solid tactile surface; 00:03-00:07 smooth 3/4 lateral slider glide and functional human-hand presentation in natural light; 00:07-00:10 continuous slow dolly-out hero closing",
  },
  cosmetic: {
    file: "0dc2a4b0-d4e4-4118-93e3-954abc0e87c6.mp4",
    rhythm: "00:00-00:03 luminous centered hero push-in on veined stone; 00:03-00:07 tight macro texture pass and natural human-hand real-use demo; 00:07-00:10 continuous gentle pull-back closing hero",
  },
  supplement: {
    file: "5026e47d-7b0b-41c3-ac48-333e57e4c1b0.mp4",
    rhythm: "00:00-00:03 crisp centered bench hero with exact untouched label; 00:03-00:07 tight macro detail and real human-hand holding/presenting in clean studio; 00:07-00:10 continuous slow push-in closing",
  },
  fashion: {
    file: "d4c318fa-ceda-4512-8220-6f108eded1cf.mp4",
    rhythm: "00:00-00:03 bright clean studio establishing hero; 00:03-00:07 authentic real-use human demonstration and crisp finish close-up; 00:07-00:10 continuous fluid closing movement",
  },
  utility: {
    file: "72619916-8274-416f-b626-732ad39f0670.mp4",
    rhythm: "00:00-00:03 grounded bench hero push-in with crisp contact shadow; 00:03-00:07 active functional 5-finger human hand operating the rigid intact product in real environment; 00:07-00:10 dynamic low-angle continuous closing hero",
  },
};

function resolveReferenceMotionGuide(nicheKey, body, env) {
  const group = SUPER_NICHE_GROUP[nicheKey] || "utility";
  const bp = SEEDANCE_REF_MOTION_BLUEPRINTS[group] || SEEDANCE_REF_MOTION_BLUEPRINTS.utility;
  const directUrl = String(body?.referenceVideoUrl || body?.motionReferenceVideoUrl || "").trim();
  if (/^https:\/\//i.test(directUrl)) return { ...bp, group, videoUrl: directUrl };
  try {
    if (env?.SEEDANCE_REF_VIDEOS_JSON) {
      const map = JSON.parse(String(env.SEEDANCE_REF_VIDEOS_JSON));
      const candidate = String(map?.[nicheKey] || map?.[group] || map?.default || "").trim();
      if (/^https:\/\//i.test(candidate)) return { ...bp, group, videoUrl: candidate };
    }
  } catch (_) {}
  const base = String(env?.NEXORA_REF_VIDEO_BASE_URL || "").trim().replace(/\/+$/, "");
  if (/^https:\/\//i.test(base) && bp.file) {
    return { ...bp, group, videoUrl: `${base}/${encodeURIComponent(bp.file)}` };
  }
  return { ...bp, group, videoUrl: "" };
}

// Seedance 2.5 Reference-to-Video (schema fal.ai oficial):
// prompt (tokens @Image1..@Image4, @Video1), task:"reference", image_urls, video_urls (opcional), duration (4..12), aspect_ratio:"9:16", resolution:"720p", generate_audio:false
function buildSeedance25RefPayload({ prompt, imageUrls, videoUrls, durationSeconds, seed }) {
  const refs = (Array.isArray(imageUrls) ? imageUrls : []).filter((u) => typeof u === "string" && u.trim()).slice(0, 4);
  const vRefs = (Array.isArray(videoUrls) ? videoUrls : []).filter((u) => typeof u === "string" && /^https:\/\//i.test(u.trim())).slice(0, 1);
  const dur = Math.min(12, Math.max(4, Math.round(Number(durationSeconds) || 10)));
  return {
    prompt,
    task: "reference",
    image_urls: refs,
    ...(vRefs.length ? { video_urls: vRefs } : {}),
    duration: String(dur),
    aspect_ratio: "9:16",
    resolution: "720p",
    generate_audio: false,
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

function buildSeedanceContinuousPrompt({ basePrompt, refCount = 1, hasVideoRef = false, refGuide = null, identityAnchor = "", realUseDesc = "", correctivePrompt = "" }) {
  const imgBindings = refCount >= 3
    ? "Timeline anchored to FLUX 3 Edit keyframes (STRICT NO-FLIP, NO MIRRORED FRAMING, NO EXTRA LEGS/PARTS, NO INCOHERENT DISASSEMBLY): " +
      "00:00-00:03 opens immediately at 100% full opaque clarity on @Image1 (exact single intact product solidly grounded on its clean niche bench, zero cross-dissolve or ghosting at 00:00) with a decisive controlled push-in; " +
      "00:03-00:07 clean hard cut to @Image2 showing real functional hands-on demonstration (anatomically perfect 5-finger human hand operating the rigid intact product naturally with zero bending or extra parts); " +
      "00:07-00:10 clean hard cut to @Image3 dynamic commercial closing hero angle in the same continuous niche environment with continuous smooth camera motion until 00:10.000."
    : refCount === 2
      ? "00:00-00:04 opens immediately at 100% opaque clarity on @Image1 (grounded bench hero, zero ghosting at 00:00) with decisive push-in; 00:04-00:10 clean hard cut to @Image2 showing functional 5-finger real-use demo and continuous closing camera motion until 00:10.000."
      : "00:00-00:10 anchored strictly to @Image1 (exact single rigid product, zero horizontal flip, zero extra parts): 00:00-00:03 grounded bench hero push-in starting at 100% full opacity (zero ghosting); 00:03-00:07 real functional 5-finger hand demonstration; 00:07-00:10 continuous closing hero camera glide until 00:10.000.";
  const videoGuideClause = hasVideoRef
    ? " Use @Video1 STRICTLY as camera movement and cut-rhythm pacing reference ONLY — NEVER copy the product, text, logos, or overlays from @Video1."
    : (refGuide && refGuide.rhythm ? ` Reference pacing blueprint (${refGuide.file}): ${refGuide.rhythm}.` : "");
  const subjClause = identityAnchor ? ` Locked single product: ${identityAnchor}.` : "";
  const useClause = realUseDesc ? ` Functional usage: ${realUseDesc}.` : "";
  const fixClause = correctivePrompt ? ` MANDATORY AUDIT CORRECTION: ${correctivePrompt}.` : "";
  const core = [
    imgBindings + videoGuideClause + subjClause + useClause,
    "CLEAN RAW VIDEO MODE: absolutely no text, no subtitles, no captions, no words, no numbers, no prices, no watermarks burned into video, no spoken voiceover; continuous smooth camera motion and live action until the very last frame 10.0s, never freeze, never hold static pose at the end.",
    basePrompt,
    fixClause,
  ].filter(Boolean).join(" ").replace(/\s{2,}/g, " ");
  return toFalSafePrompt(sanitizeVideoPositivePrompt(core, 2600), 2600);
}

// H3 Max reference-to-video (schema fal.ai): reference_image_urls (Image 1, Image 2…), image_url = 1º frame opcional, duration (float), aspect_ratio, resolution, prompt_expansion_mode
function buildH3MaxRefPayload({ prompt, imageUrls, firstFrameUrl, seed }) {
  const refs = (Array.isArray(imageUrls) ? imageUrls : []).filter((u) => typeof u === "string" && u.trim()).slice(0, 2);
  return {
    prompt,
    reference_image_urls: refs,
    ...(firstFrameUrl && !refs.includes(firstFrameUrl) ? { image_url: firstFrameUrl } : {}),
    duration: H3_MAX_DURATION,
    aspect_ratio: "9:16",
    resolution: H3_MAX_RESOLUTION,
    prompt_expansion_mode: "disabled",
    enable_safety_checker: true,
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

// H3 Max image-to-video (fallback)
function buildH3MaxPayload({ prompt, imageUrl, seed }) {
  return {
    prompt,
    image_url: imageUrl,
    duration: H3_MAX_DURATION,
    resolution: H3_MAX_RESOLUTION,
    prompt_expansion_mode: "disabled",
    enable_safety_checker: true,
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

// Kling 2.6 Pro image-to-video (schema fal.ai): start_image_url, duration "5"|"10", negative_prompt, generate_audio:false (US$ 0,07/s). Sem aspect_ratio: o enquadramento 9:16 vem da imagem inicial.
function buildKlingPayload({ prompt, negativePrompt, imageUrl }) {
  return {
    prompt,
    start_image_url: imageUrl,
    duration: String(KLING_CLIP_SECONDS),
    negative_prompt: String(negativePrompt || VEO_NEGATIVE_PROMPT).slice(0, 900),
    generate_audio: false,
    enable_safety_checker: true,
  };
}


// v139: data URL (JPEG 720x1280 em base64) -> fal storage (URL https). Evita payloads gigantes/recusa de data URI no image_url do Kling. Falhou? devolve "" e segue com a data URL.
async function uploadDataUrlToFalStorage(falKey, dataUrl) {
  try {
    const m = /^data:([^;,]+);base64,(.+)$/is.exec(String(dataUrl || ""));
    if (!m) return "";
    const mime = m[1].toLowerCase();
    const bin = Uint8Array.from(atob(m[2].replace(/\s+/g, "")), (c) => c.charCodeAt(0));
    const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
    const init = await fetch("https://rest.alpha.fal.ai/storage/upload/initiate?storage_type=fal-cdn-v3", {
      method: "POST",
      headers: { Authorization: `Key ${falKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ content_type: mime, file_name: `nexora-keyframe.${ext}` }),
      signal: AbortSignal.timeout(12000),
    });
    if (!init.ok) return "";
    const j = await init.json();
    if (!j || !j.upload_url || !j.file_url) return "";
    const put = await fetch(j.upload_url, { method: "PUT", headers: { "Content-Type": mime }, body: bin, signal: AbortSignal.timeout(20000) });
    return put.ok ? String(j.file_url) : "";
  } catch (_) {
    return "";
  }
}

// v136 Kling 2.5 Turbo Pro image-to-video: image_url única (Hero 720x1280 deitado), duration "5", negative_prompt explícito. SEM aspect_ratio (herda 9:16 da imagem).
function buildKling25TurboPayload({ prompt, negativePrompt, imageUrl }) {
  return {
    prompt: String(prompt || "").slice(0, 2500),
    image_url: imageUrl,
    duration: "5",
    negative_prompt: String(negativePrompt || KLING25_NEGATIVE_PROMPT).slice(0, 1600),
  };
}

// Google Veo 3.1 Reference-to-Video (opcional: usado APENAS quando o usuário fornece manualmente uma 2ª imagem, com fallback automático para 1 imagem)
function buildVeoRefPayload({ prompt, negativePrompt, imageUrls, seed, durationSeconds }) {
  const dur = [4, 6, 8].includes(Number(durationSeconds)) ? Number(durationSeconds) : VEO_CLIP_SECONDS;
  const refs = (Array.isArray(imageUrls) ? imageUrls : []).filter((u) => typeof u === "string" && u.trim()).slice(0, 3);
  const negFinal = String(negativePrompt || VEO31_NEGATIVE_PROMPT).trim().slice(0, 600);
  return {
    prompt: sanitizeVideoPositivePrompt(prompt, 4000, { appendShield: false }) + VEO_EMBEDDED_NEGATIVE_RULES,
    negative_prompt: negFinal,
    image_urls: refs,
    aspect_ratio: "9:16",
    duration: `${dur}s`,
    resolution: "720p",
    generate_audio: false,
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

// Google Veo 3.1 Image-to-Video (Fluxo padrão: 1 imagem base limpa e real — Fast econômico / Ultra opcional)
// SEMPRE aspect_ratio:"9:16", generate_audio:false e prompt cinematográfico curto (4–5 linhas limpas) + negative_prompt objetivo
// Veo 3.1 na fal.ai não aplica negative_prompt separado de forma confiável: as regras negativas também vão embutidas no fim do prompt principal.
const VEO_EMBEDDED_NEGATIVE_RULES = " Strict negative rules: zero text, zero letters, zero cyrillic characters, zero numbers or engravings on product surfaces, zero mechanical movement, zero opening or closing parts, zero spinning or self-rotation, zero standing upright on handle tips, zero morphing or double-exposure ghosting.";
function buildVeoPayload({ prompt, negativePrompt, imageUrl, seed, durationSeconds }) {
  const dur = [4, 6, 8].includes(Number(durationSeconds)) ? Number(durationSeconds) : VEO_CLIP_SECONDS;
  const negFinal = String(negativePrompt || VEO31_NEGATIVE_PROMPT).trim().slice(0, 600);
  return {
    prompt: sanitizeVideoPositivePrompt(prompt, 4000, { appendShield: false }) + VEO_EMBEDDED_NEGATIVE_RULES,
    negative_prompt: negFinal,
    image_url: imageUrl,
    aspect_ratio: "9:16",
    duration: `${dur}s`,
    resolution: "720p",
    generate_audio: false,
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}






// Monta os 6 blocos em inglês. `d` = campos do Diretor (ou fallback determinístico). Só a tomada muda entre os clipes.
// V115: correções de prompt por critério reprovado no Gate de Auto-Auditoria Gemini Vision (regeração automática até 2x; meta >= 9.8/10, corte >= 9.5/10)
const VEO_PILLAR_FIXES = {
  clean_no_text: "ABSOLUTE CLEAN RAW VIDEO: strictly zero burned-in subtitles, zero captions, zero text, zero words, zero numbers, zero prices, zero logos, zero watermarks, zero graphic overlays anywhere in any frame.",
  watermark_free: "ABSOLUTE CLEAN RAW VIDEO: strictly zero burned-in subtitles, zero captions, zero text, zero words, zero numbers, zero prices, zero logos, zero watermarks, zero graphic overlays anywhere in any frame.",
  zero_ghosting_start: "CRISP FRAME 0 START: frame 0 at 00:00 MUST begin immediately at 100% solid opaque full-frame sharpness — strictly NO cross-dissolve, NO fade-in transparency, NO double-exposure ghosting, NO blended transition frames at 00:00.",
  product_fidelity: "LAW ZERO STRUCTURAL FIDELITY: 100% identical silhouette, proportions, colors, and exact component count to the reference Hero PNG in every single frame — ZERO extra legs, ZERO extra handles or tabs, ZERO incoherent disassembly, ZERO horizontal flip or mirror swap, rigid solid object with anatomically perfect 5-finger hands.",
  continuous_motion_end: "CONTINUOUS LIVE MOTION UNTIL FINAL FRAME (7.5s-10.0s): keep smooth slider glide or slow push-in hero shot actively moving all the way through 00:07.5–00:10.000 — strictly NEVER freeze, NEVER pause, NEVER hold a static camera or pose in the closing 2.5 seconds.",
  real_use_demo: "COHERENT FUNCTIONAL REAL-USE DEMO: show a realistic adult hand with strictly five natural fingers holding ONLY the outer ergonomic handle area without covering the mechanism or deforming small parts, demonstrating natural functional handling/adjustment (zero idle gestures, zero balancing precariously on handle tips).",
  physics_ok: "STABLE CLEAN PRESENTATION: the product stays perfectly still, rigid and stable — either floating/levitating cleanly in a soft-lit 3D studio, resting firmly on a surface, or held ergonomically by a 5-finger hand; strictly NO tipping, NO falling over, NO wobbling, NO spinning, NO deformation and NO balancing precariously on a thin tip.",
  five_fingers: "Anatomically perfect human hands: strictly five natural fingers per visible hand, natural thumb placement, no merged, missing or extra fingers.",
  dynamic_pace: "Clean crisp hard cuts with continuous live camera motion from 00:00 to 00:10.000, razor-sharp optical focus, NO heavy motion blur, NO frozen final frames.",
};
const VEO_AUDIT_MIN_SCORE = 9.5;
const VEO_AUDIT_TARGET_SCORE = 9.8;

const PIPELINE_VERSION = "v184";

// Passo B: keyframe multi-ângulo (flux-pro/kontext) — cada tomada cria um enquadramento, distância focal e perspectiva REALMENTE distintos!
const KEYFRAME_VIEWS = [
  "medium commercial hero framing at eye-level front three-quarter angle with balanced negative space around the entire product",
  "low tabletop lateral three-quarter opposite-profile angle emphasizing 3D side depth, contours, and reverse silhouette",
  "tight 100mm macro detail close-up filling 80% of the vertical frame focused intensely on authentic material texture, seams, hardware, and finish with creamy shallow bokeh",
  "dramatic high-angle overhead architectural perspective looking down onto the product resting directly on the tabletop with crisp grounded shadow",
  "heroic low-angle upward studio composition from surface level giving bold flagship presence and clean depth separation",
  "dynamic three-quarter lifestyle presentation showing natural scale and realistic contact shadow on the clean niche surface",
];
// MICRO-AMBIENTE 3D POR CORTE (compartilhado entre o prompt de vídeo e o keyframe de cena): 8 variantes por nicho em CENARIOS_NICHO,
// índice muda a cada tomada (até 8 tomadas sem repetir). Só o entorno varia; a identidade do produto (Hero PNG) fica travada em outro bloco.
// DECUPAGEM EMPÍRICA DOS 19 VÍDEOS DE REFERÊNCIA (referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md):
// 4 fases progressivas em 10s (1.5-2.0s abertura hero → 2.0-4.5s perfil 3/4 lateral → 4.5-6.0s macro 100mm 75-95% → 6.0-10.0s prova de uso/hero contínuo 3-4s),
// zona segura vertical 20%-80% (produto 35%-55% na abertura, centro óptico 40%-65%), luz comercial em 3 pontos limpos e antídotos às 6 falhas de IA auditadas.
// IMPORTANTE: tudo abaixo (fases, superfícies, luzes, ações, nichos) é REFERÊNCIA DE QUALIDADE CINEMATOGRÁFICA E COMERCIAL, nunca lista fechada de produtos.
const REFERENCE_CINEMA_STANDARD =
  "Vertical portrait safe-zone composition keeping the product centered cleanly within the middle 20%-80% frame height (35%-55% hero occupancy), " +
  "3-point clean commercial lighting (neutral overhead/frontal studio softbox key preserving true product colors, gentle directional side sculpting light modeling contours and authentic material reflections, and grounded contact shadow on a real tactile surface), " +
  "progressive commercial cadence (1.5-2.0s clean hard cuts across opening, 3/4 lateral read, and 100mm macro detail glide, resolving into a continuous 3-4s functional real-use or silky dolly-out/slow push-in hero closing that NEVER freezes), " +
  "zero invented micro-text or gibberish markings in macro, zero idle or purposeless hand gestures, 100% functional consistency between product and demonstration, and crisp hard cuts between angles with zero chiral morphing";
const SUPER_NICHE_DIRECTION = {
  premium: "dark veined marble, raw slate or brushed industrial metal surface, large diffused overhead softbox plus directional side sculpting light modeling authentic bevels and brushed grain, clean 4-act cadence ending in slow continuous push-in or silky dolly-out",
  cosmetic: "veined marble or clean reflective stone surface, gentle warm-neutral backlight revealing translucency and natural reflections, rule-of-thirds macro breathing space, smooth continuous pull-back hero closing",
  supplement: "clean high-contrast studio on real dark stone or bright minimalist bench, crisp neutral frontal key preserving exact real label typography untouched with zero gibberish, subtle natural surface detail, steady continuous push-in",
  fashion: "warm softly lit boutique interior or bright overcast architectural daylight, natural circular bokeh, authentic real fabric drape and graceful human movement, cuts between full silhouette, seamless detail, and continuous 4-second closing motion",
  utility: "real-use tactile workbench or daylight everyday environment alternating razor-sharp studio construction macros with natural 5-finger functional human interaction (never idle gestures), practical utility proven in continuous motion, never frozen",
};
const SUPER_NICHE_GROUP = {
  relogios: "premium", oculos: "premium",
  perfumes: "cosmetic", beleza_manicure: "cosmetic",
  saude_bem_estar: "supplement",
  moda_acessorios: "fashion", calcados: "fashion",
};
// Grupos são ponto de partida: nichos/produtos fora dos exemplos caem em "utility" (bancada real de uso) e a IA adapta ao item.
function superNicheDirection(nicheKey) {
  return SUPER_NICHE_DIRECTION[SUPER_NICHE_GROUP[nicheKey] || "utility"];
}

function microSceneFor(nicheKey, shotIdx = 0, role = "", seedBump = 0, baseScene = "") {
  const cfg = (CENARIOS_NICHO && CENARIOS_NICHO[nicheKey]) || CENARIOS_NICHO.universal;
  const variants = Array.isArray(cfg && cfg.cenarios) && cfg.cenarios.length ? cfg.cenarios : [baseScene || "a bright clean modern interior with soft daylight"];
  const idx = Math.abs(Math.floor(Number(shotIdx) || 0));
  const pick = variants[(idx + (Number(seedBump) || 0)) % variants.length];
  const byRole = {
    frontal_hero: `wide establishing view of a well-lit hero workbench in ${pick}`,
    lateral_detail: `glossy commercial surface giving a clean natural reflection of the product, with ${pick} softly blurred behind`,
    macro_closeup: `tight studio-lit macro set with creamy bokeh depth of field, ${pick} dissolving in the background`,
    ergonomic_demo: `real everyday-use setting: ${pick}`,
    elevated_reveal: `elevated overhead view over ${pick}`,
  };
  const cycle = ["frontal_hero", "lateral_detail", "macro_closeup", "ergonomic_demo", "elevated_reveal"];
  const r = String(role || "").trim().toLowerCase();
  const key = byRole[r] ? r : (r === "action_macro" ? "elevated_reveal" : cycle[idx % cycle.length]);
  const anchor = cleanInlineText(baseScene, 140);
  return `${byRole[key]}${anchor ? `; same overall universe, palette and mood as: ${anchor}` : ""}`;
}

// ============================================================================
// v153 — BIBLIOTECA DE 28 ESTILOS DE ALTA CONVERSÃO (gatilho psicológico p/ roteiro + diretriz visual curta p/ cenas e clipes)
// Regra Universal: fidelidade 100% ao Hero PNG, zero movimento mecânico interno, mãos só apoiando sem cobrir, nada de texto/CTA queimado no vídeo bruto.
// ============================================================================
const CREATIVE_STYLES = [
  {
    "id": 1,
    "name": "UGC / Demonstração Real com Mãos",
    "block": 1,
    "trigger": "prova social espontânea: 'testei e olha o que aconteceu', tom de pessoa real mostrando na prática",
    "visual": "authentic handheld UGC look, natural indoor light, hands only support the product without covering it"
  },
  {
    "id": 2,
    "name": "Superprodução Cinematográfica de Estúdio",
    "block": 1,
    "trigger": "autoridade e desejo: abertura grandiosa, linguagem de comercial de cinema",
    "visual": "dark cinematic studio, dramatic rim light, glossy reflections, shallow depth of field"
  },
  {
    "id": 3,
    "name": "Torture Test / Durabilidade Visual",
    "block": 1,
    "trigger": "confiança pela robustez: 'feito pra aguentar a rotina de verdade', sem promessas absolutas",
    "visual": "rugged dark workshop set, hard side light, pristine rigid product on a heavy surface, nothing touching it"
  },
  {
    "id": 4,
    "name": "Status vs. Preço (Contraste de Valor)",
    "block": 1,
    "trigger": "valor percebido: 'parece de alto padrão e entrega muito mais', sem citar valores",
    "visual": "luxury boutique pedestal, black marble, warm spotlight, premium jewelry-store feel"
  },
  {
    "id": 5,
    "name": "Review Cético (Quebra de Objeção)",
    "block": 1,
    "trigger": "quebra de objeção: 'eu duvidei, mas olha só', resolvendo a dúvida principal",
    "visual": "honest review desk, soft practical lamp, dark neutral backdrop, product held steady in sharp focus"
  },
  {
    "id": 6,
    "name": "Hard Sell de Cores / Variações",
    "block": 1,
    "trigger": "desejo e escolha: 'qual a sua cor?' falando da unidade mostrada, sem listar kits",
    "visual": "single unit with bold color-accent rim light matching its own color, dark clean backdrop"
  },
  {
    "id": 7,
    "name": "Unboxing Heroico",
    "block": 1,
    "trigger": "expectativa e revelação: 'chegou, e olha esse acabamento'",
    "visual": "dark premium table, soft reveal light, the single product centered, no box clutter"
  },
  {
    "id": 8,
    "name": "Padrão Hollywood (Coreografia & Alta Energia)",
    "block": 1,
    "trigger": "energia e impacto: ritmo de trailer, frases curtas e fortes",
    "visual": "blockbuster look, teal-orange grade, strong rim light, haze and light streaks, rigid centered product"
  },
  {
    "id": 9,
    "name": "POV Primeira Pessoa",
    "block": 2,
    "trigger": "imersão: 'imagina pegando isso agora', fala direto com 'você'",
    "visual": "first-person point of view framing, hand support below frame, product centered and sharp, soft room bokeh"
  },
  {
    "id": 10,
    "name": "Antes vs. Depois",
    "block": 2,
    "trigger": "transformação: o problema resolvido na hora, contraste claro entre antes e depois",
    "visual": "one setting tidy and glowing around the product, problem-solved mood, product hero in focus"
  },
  {
    "id": 11,
    "name": "Macro ASMR Visual",
    "block": 2,
    "trigger": "sensorial: texturas e acabamento satisfatórios de ver",
    "visual": "extreme macro of textures and finish, shallow depth of field, soft glints, slow satisfying light sweep"
  },
  {
    "id": 12,
    "name": "3 Motivos Para Ter",
    "block": 2,
    "trigger": "lista rápida: três benefícios concretos em sequência ('motivo 1, 2, 3')",
    "visual": "clean confident studio, three distinct framings of the same product, bold contrast, bright accent light"
  },
  {
    "id": 13,
    "name": "Achadinho Viral / Não Sabia Que Precisava",
    "block": 2,
    "trigger": "curiosidade e descoberta: 'achei isso e não sabia que precisava'",
    "visual": "cozy real-life setting, warm practical light, product revealed as a surprising everyday find"
  },
  {
    "id": 14,
    "name": "Estética Clean Girl / Minimalista Pinterest",
    "block": 2,
    "trigger": "estética e rotina: calma, organização e desejo de ter na rotina",
    "visual": "soft warm greige minimalist set, tonal contrast and gentle shadows, airy window light, never washed out"
  },
  {
    "id": 15,
    "name": "Dark Mode Tech / Cyberpunk Neon",
    "block": 2,
    "trigger": "futuro e poder: tecnologia que impressiona, linguagem direta e moderna",
    "visual": "dark tech set, subtle cyan and magenta neon rim lights, glossy black surface reflections"
  },
  {
    "id": 16,
    "name": "Split-Screen Comparativo",
    "block": 2,
    "trigger": "comparação: 'isso vs aquilo' destacando por que este é a melhor escolha",
    "visual": "clear contrast between a dull muted corner and a vivid lit corner, product hero in the vivid area"
  },
  {
    "id": 17,
    "name": "Stop-Motion Rítmico",
    "block": 2,
    "trigger": "ritmo: frases curtas marcadas na batida, uma ideia por frase",
    "visual": "crisp punchy staged set, hard-lit product, playful contrasty colors, distinct tidy framings of the same unit"
  },
  {
    "id": 18,
    "name": "Vitrine 360° Orbital Controlada",
    "block": 2,
    "trigger": "desejo de vitrine: mostrar o produto por inteiro, de todos os lados, com calma e brilho",
    "visual": "premium display pedestal, soft light sweeps and mirror-like reflections, camera glides across the whole product"
  },
  {
    "id": 19,
    "name": "Alerta de Escassez / Últimas Unidades",
    "block": 2,
    "trigger": "urgência de oportunidade: 'hoje', 'agora', 'não deixa pra depois', SEM falar de estoque, unidades ou preço",
    "visual": "bold dramatic spotlight, deep amber accent glow, high-contrast urgent mood, product centered"
  },
  {
    "id": 20,
    "name": "Presente Perfeito / Surpresa Ideal",
    "block": 2,
    "trigger": "emoção: 'o presente que ninguém espera', pensar em quem vai receber",
    "visual": "warm gift-giving mood, soft golden bokeh lights, dark elegant table, product centered"
  },
  {
    "id": 21,
    "name": "Estilo Editorial de Revista / Lookbook",
    "block": 2,
    "trigger": "elegância e identidade: linguagem de moda, curadoria e assinatura de estilo",
    "visual": "fashion editorial look, crisp flash-style key light, bold dark or solid backdrop, magazine composition"
  },
  {
    "id": 22,
    "name": "Problema Silencioso",
    "block": 2,
    "trigger": "dor escondida: 'o problema que você nem percebe' e a solução simples",
    "visual": "moody quiet room, cool shadow on one side, warm clean light on the product as the solution"
  },
  {
    "id": 23,
    "name": "Top 1 Favorito da Semana",
    "block": 2,
    "trigger": "ranking pessoal: 'meu número 1 da semana', entusiasmo de quem recomenda",
    "visual": "winner's spotlight on a dark pedestal, subtle gold accents, confident premium podium mood"
  },
  {
    "id": 24,
    "name": "Glow-Up de Ambiente / Bancada",
    "block": 2,
    "trigger": "transformação do espaço: 'olha como muda o ambiente com isso'",
    "visual": "tidy upgraded counter or desk with warm ambient glow, product as centerpiece, soft depth of field"
  },
  {
    "id": 25,
    "name": "Zoom-In de Revelação",
    "block": 2,
    "trigger": "revelação: começa com mistério e descobre o produto aos poucos",
    "visual": "product emerging from soft darkness into a pool of light, dramatic reveal lighting, deep contrast"
  },
  {
    "id": 26,
    "name": "Energia Esportiva / Alta Performance",
    "block": 2,
    "trigger": "performance: ritmo, disposição e impacto, verbos de ação",
    "visual": "high-energy gym or street set, hard directional light, clean surfaces, dynamic contrast"
  },
  {
    "id": 27,
    "name": "Erro Que Todo Mundo Comete",
    "block": 2,
    "trigger": "alerta de erro comum: 'para de fazer isso' e a forma certa",
    "visual": "clean confident set, bold light contrast between a dull wrong side and a bright right side, product hero"
  },
  {
    "id": 28,
    "name": "Mini-Comercial 10s Ultra-Direto",
    "block": 2,
    "trigger": "direto ao ponto: problema, solução, prova e chamada em 10 segundos",
    "visual": "clean punchy commercial set, bright key with dark depth, product hero, no clutter"
  }
];
const CREATIVE_STYLE_AUTO = {"tech_gadgets":[15,4,11],"relogios":[15,4,11],"beleza_manicure":[14,11,22],"casa_cozinha":[13,24,10],"ferramentas":[3,5,9],"automotivo":[3,5,9],"moda_acessorios":[21,14,20],"saude_bem_estar":[14,22,26],"pet":[13,20,12],"perfumes":[21,20,2],"oculos":[21,6,4],"calcados":[6,26,25],"brinquedos":[20,13,7],"universal":[2,12,28]};
function resolveCreativeStyle(raw, nicheKey, seedText) {
  const n = parseInt(raw, 10);
  if (n >= 1 && n <= CREATIVE_STYLES.length) return CREATIVE_STYLES[n - 1];
  const list = CREATIVE_STYLE_AUTO[nicheKey] || CREATIVE_STYLE_AUTO.universal;
  let h = 7;
  for (const ch of String(seedText || nicheKey || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return CREATIVE_STYLES[list[h % list.length] - 1];
}

// v165: produtos grandes/altos (potes, garrafas, roupas, eletroportáteis, móveis) usam enquadramento afastado e eixo vertical firme; relógios/acessórios pequenos mantêm o comportamento aprovado
function isLargeProductText(t) { return /(?<![a-zà-ú])(pote|potes|suplemento|creatina|whey|prote[íi]na|garrafa|squeeze|galão|galao|frasco grande|camiseta|camisa|vestido|jaqueta|moletom|casaco|cal[çc]a|roupa|bolsa|mochila|liquidificador|air ?fryer|fritadeira|ventilador|aspirador|batedeira|cafeteira|panela|cadeira|mesa|sof[áa]|m[óo]vel|colch[ãa]o|travesseiro|caixa de som|bottle|jar|supplement|shirt|dress|jacket|backpack|blender|vacuum|chair|sofa|furniture)(?![a-zà-ú])/i.test(String(t || "")); }
// v166: Moda/Vestuário/Roupas → UGC com modelo real vestindo a peça (nunca peça flutuando vazia nem mão tocando manequim invisível). Outros nichos intactos.
function isApparelText(t) { return /(?<![a-zà-ú])(roupa|roupas|vestu[áa]rio|conjunto fitness|conjunto de academia|conjunto de treino|legging|top fitness|shorts|short (?:fitness|saia|jeans|academia)|vestido|camiseta|camisa|blusa|cropped|regata|saia|cal[çc]a|jeans|jaqueta|casaco|moletom|macac[ãa]o|biqu[íi]ni|mai[ôo]|lingerie|pijama|sunga|cal[çc]ado|t[êe]nis|sand[áa]lia|chinelo|bota|sapatilha|sapato|dress|t-shirt|hoodie|jacket|leggings|bikini|swimsuit|sneakers?|apparel|outfit)(?![a-zà-ú])/i.test(String(t || "")); }
function isFootwearText(t) { return /(?<![a-zà-ú])(t[êe]nis|cal[çc]ados?|botas?|sand[áa]lias?|sapatos?|sapatilhas?|chinelos?|sneakers?|shoes?|boots?|sandals?)(?![a-zà-ú])/i.test(String(t || "")); }
// v167: pool rotativo de 8 perfis de modelos brasileiras (tom de pele, cabelo, biotipo). O índice é sorteado UMA vez por geração no cliente,
// então KF1, KF2 e clipes usam EXATAMENTE a mesma descrição (mesma modelo dentro do vídeo; modelos diferentes entre vídeos).
const APPAREL_MODEL_POOL = [
  "a young adult Brazilian woman, about 25 years old, warm medium olive-tan skin, long dark-brown wavy hair worn loose past the shoulders, dark-brown eyes, athletic-slim build",
  "a young adult Brazilian woman, about 28 years old, deep brown skin, voluminous natural curly hair in a high puff, dark-brown eyes, toned athletic build with defined glutes and legs",
  "a young adult Brazilian woman, about 23 years old, fair light skin with light freckles, straight light-brown hair in a high ponytail, hazel eyes, lean athletic build",
  "a young adult Brazilian woman, about 30 years old, tanned golden skin, long straight black hair worn loose, brown eyes, strong athletic build with toned shoulders",
  "a young adult Brazilian woman, about 26 years old, medium brown skin, shoulder-length defined curls worn loose, dark eyes, curvy athletic build",
  "a young adult Brazilian woman, about 27 years old, light olive skin, dark-brown hair in a tight braided bun, green-brown eyes, slim toned build",
  "a young adult Brazilian woman, about 24 years old, dark brown skin, long box braids tied half-up, dark eyes, tall athletic build",
  "a young adult Brazilian woman, about 29 years old, warm beige skin, honey-blonde wavy hair tied in a low ponytail, light-brown eyes, athletic-curvy build"
];
function pickApparelModel(idx, seedText) {
  let n = Number(idx);
  if (!Number.isFinite(n) || n < 0) { n = 7; for (const ch of String(seedText || "")) n = (n * 31 + ch.charCodeAt(0)) >>> 0; }
  return "the SAME creator in every keyframe and clip: " + APPAREL_MODEL_POOL[Math.floor(n) % APPAREL_MODEL_POOL.length];
}
// v167: moda fitness feminina (legging, top, macaquinho, conjunto) → caimento justo e tecido fosco fiel (zero borracha/látex)
function isFitnessWearText(t) { return /(?<![a-zà-ú])(legging|leggings|top fitness|top|macaquinho|macac[ãa]o|conjunto|fitness|academia|treino|short fitness|shorts|suplex|cal[çc]a)(?![a-zà-ú])/i.test(String(t || "")); }
const FIT_SNUG = "snug, form-fitting athletic compression fit that hugs and accentuates the woman's natural athletic curves and silhouette (tasteful, commercial, fully covered). ";
const FABRIC_ACTIVE = "FABRIC LOCK: authentic matte ribbed / suplex activewear fabric matching the exact color and texture of the reference image; strictly NO rubber, NO latex, NO leather, NO vinyl, NO wet glossy shine. ";
const FABRIC_GENERIC = "FABRIC LOCK: authentic real textile matching the exact color and texture of the reference image; strictly NO rubber, NO latex, NO leather, NO vinyl, NO wet glossy shine. ";
const UGC_ACTION_RULE = "NEVER looking at the camera lens — candid UGC workout video: she is doing real exercise or looking at her mirror reflection or the path ahead. ";
const TWO_POSE_RULE = "If the reference photo shows two poses side by side, extract ONLY the garment and dress it on ONE single model. ";
// v168: utilidades portáteis de casa/cozinha (liquidificador, mixer, garrafa térmica, cafeteira, escova, aspirador, massageador, luminária...) → bancada real iluminada (KF1/Clipe 1, lado direito) + mulher brasileira interagindo (KF2/Clipe 2, lado esquerdo). Nunca fundo preto/abstrato.
// v172: cenário de cozinha/suco EXCLUSIVAMENTE para itens culinários (aspirador, ferramenta, secador etc. NÃO entram aqui; usam PRODUCT_CONVERSION_BLUEPRINTS)
function isUtilityText(t) { return /(?<![a-zà-ú])(liquidificador(?:es)?|mini liquidificador|blender|mixer|batedor|espremedor|garrafa t[ée]rmica|copo t[ée]rmico|cafeteira|chaleira|mini processador|processador|moedor|air ?fryer|fritadeira|utens[íi]lio(?:s)? de cozinha|panela el[ée]trica|sanduicheira)(?![a-zà-ú])/i.test(String(t || "")); }
// v172: base de conhecimento de uso real por categoria (conversão no TikTok Shop). kf1 = cenário do KF1, kf2 = cena de uso do KF2, clip2 = ação do Clipe 2.
const PRODUCT_CONVERSION_BLUEPRINTS = [
  { key: "pet", re: /(?<![a-zà-ú])(pet|pets|cachorro|c[ãa]o|cães|gato|gatos|cama (?:para|pet)|comedouro|bebedouro pet|coleira|arranhador|brinquedo (?:para|de) (?:c[ãa]o|cachorro|gato|pet)|escova (?:para|pet)|caminha)(?![a-zà-ú])/i,
    kf1: "a cozy warm lit home living room with soft natural light, the product placed on the floor or a rug, nobody in the frame",
    kf2: "a real dog or cat (natural breed, anatomically correct) interacting naturally with the product in the same cozy home — eating from it, resting on it, playing with it or being brushed — the product clearly visible, no human face",
    clip2: "a real dog or cat interacts naturally with the exact product in a cozy home (eating, resting, playing or being groomed), calm natural animal motion, product rigid and fully visible" },
  { key: "suplemento", re: /(?<![a-zà-ú])(creatina|whey|suplementos?|prote[íi]na|pr[ée]-?treino|bcaa|hipercal[óo]rico|termog[êe]nico|pote de (?:creatina|whey|suplemento))(?![a-zà-ú])/i,
    kf1: "the isolated tub (ZERO hands) standing on a dark brushed-steel circular platform in a luxurious industrial gym, red #D50924 and white spotlights aimed at it, discreet low ground smoke and subtle luminous particles, the front label sharp and facing the camera; photorealistic big-budget sports commercial look, deep black #080808, industrial graphite #25282D, intense red #D50924 backlight, metallic silver #BFC5CC reflections and luminous white #F5F5F5 highlights, volumetric lighting, discreet low ground smoke, never cartoon, never video-game, never plastic 3D",
    kf2: "an adult athlete performing an intense exercise with correct technique (deadlift with metallic plates, naval battle ropes or an intense sprint) in the same dark industrial gym with strong red #D50924 backlight, natural sweat and discreet magnesium chalk particles, low-angle dynamic framing; the exact tub from the reference stands sharp on a steel table in the near foreground with its front label facing the camera; photorealistic big-budget sports commercial look, deep black #080808, industrial graphite #25282D, intense red #D50924 backlight, metallic silver #BFC5CC reflections and luminous white #F5F5F5 highlights, volumetric lighting, discreet low ground smoke, never cartoon, never video-game, never plastic 3D",
    clip2: "an adult athlete performs an intense exercise with correct technique (deadlift with metallic plates, naval ropes or an intense sprint) in the dark industrial gym with strong red #D50924 backlight, natural sweat, discreet magnesium chalk particles; dynamic low-angle or tracking camera with selective slow motion; the exact tub stays sharp in the foreground with its front label facing the camera" },
  { key: "aspirador", re: /(?<![a-zà-ú])(aspirador(?:es)?|mini aspirador|vacuum|soprador)(?![a-zà-ú])/i,
    kf1: "the interior of a modern bright car (dashboard/center console, clean leather seats, soft daylight through the windows) or a clean modern living room, the product resting upright and stable on the console or seat, nobody in the frame",
    kf2: "a natural hand with five fingers holds it by the handle and vacuums crumbs and dust from a car seat or floor mat (or a sofa), the extension nozzle and brush attachment both fitted on and pressed against the fabric, small crumbs visibly disappearing, modern car interior in soft daylight",
    clip2: "a natural hand holds the vacuum by its handle and passes the mounted extension nozzle and brush over crumbs and dust on a car seat or floor mat (or sofa), real suction use, crumbs disappearing, steady product body" },
  { key: "relogio", re: /(?<![a-zà-ú])(rel[óo]gios?|smart ?watch|pulseira inteligente|band inteligente)(?![a-zà-ú])/i,
    kf1: "a dark premium studio macro setup on polished stone with soft rim light, the watch standing with its dial facing the camera, nobody in the frame",
    kf2: "the watch worn on a real human wrist, the dial/screen completely visible and unobstructed (no finger, sleeve or thumb covering it), the arm in a natural elegant pose in soft daylight or a luxury lounge",
    clip2: "the watch worn on a real wrist, the dial fully visible and free, the wrist turning only slightly in natural light, nothing covering the dial" },
  { key: "manicure", re: /(?<![a-zà-ú])(cortador de unhas?|alicate de unhas?|cortador de cut[íi]cula|alicate de cut[íi]cula|alicate manicure|lixa el[ée]trica|manicure)(?![a-zà-ú])/i,
    kf1: "a clean bright minimalist surface (white marble or light wood) with soft diffused light, the product resting neatly, nobody in the frame",
    kf2: "a clean close-up of a natural hand with a neat manicure positioning the tool precisely at the edge of the nail, calm precise grip, healthy fingertip, no cuts, no blood, no deformation of nail or finger",
    clip2: "close-up of a natural hand positioning the nail tool precisely at the edge of the nail, slow controlled movement, clean fingertip, nothing cut or deformed" },
  { key: "bebidas", re: /(?<![a-zà-ú])(liquidificador(?:es)?|mini liquidificador|blender|mixer|processador|mini processador|shaker|coqueteleira)(?![a-zà-ú])/i,
    kf1: "a gourmet kitchen countertop in premium soft light, the product standing upright and closed, nobody in the frame",
    kf2: "a glass or the product jar with fruits and liquid in visible blending motion in a bright modern kitchen or gym, vivid colorful smoothie, the product body unchanged",
    clip2: "fruits and liquid swirling and mixing inside the glass or jar in a bright kitchen or gym, vivid motion of the drink only, product body rigid" },
  { key: "ferramenta", re: /(?<![a-zà-ú])(parafusadeira|furadeira|chave de fenda|chave inglesa|serra|trena|n[ií]vel|solda)(?![a-zà-ú])/i,
    kf1: "a clean technical workbench with metallic soft light and tidy wood boards, the tool standing stable on the bench, nobody in the frame",
    kf2: "a natural hand operating the tool over real wood or a real work surface (driving a screw, drilling or cutting), safe practical grip, visible wood shavings or screw, the tool shape unchanged",
    clip2: "a natural hand operates the tool over real wood or a work surface (driving a screw or drilling), steady practical use, tool body rigid and fully visible" },
];
function conversionBlueprintFor(t) {
  const s = String(t || "");
  if (/alicate de (?:unhas?|cut[íi]cula)|cortador de (?:unhas?|cut[íi]cula)/i.test(s)) return PRODUCT_CONVERSION_BLUEPRINTS.find((b) => b.key === "manicure"); // v172b: nunca cai em ferramentas
  for (const b of PRODUCT_CONVERSION_BLUEPRINTS) if (b.re.test(s)) return b;
  return null;
}
const ACCESSORY_CUE_RX = /(?<![a-zà-ú])(bocal|bocais|bico|bicos|escova|escovas|extensor|2 ?em ?1|dois em um|ponteira|ponteiras)(?![a-zà-ú])/i;
// v175: isolamento — relógio, manicure, suplemento e vestuário/fitness NUNCA recebem a regra de acessório acoplado (fluxos aprovados intactos)
function accessoryCueFor(t) {
  const s = String(t || "");
  if (!ACCESSORY_CUE_RX.test(s)) return false;
  const bp = conversionBlueprintFor(s);
  if (bp && (bp.key === "relogio" || bp.key === "manicure")) return false;
  if (isApparelText(s) || /(?<![a-zà-ú])(creatina|whey|suplemento|prote[íi]na|vitamina|col[áa]geno|bcaa)(?![a-zà-ú])/i.test(s)) return false;
  return true;
}
// v173: quando o texto cita bocal/escova/2 em 1 mas nenhuma foto mostra o acessório acoplado, o KF1/KF2 renderiza o produto completo montado
function assembledRuleFor(t) { return accessoryCueFor(t) ? "COMPLETE ASSEMBLED PRODUCT: render the full product exactly as sold with its main standard accessory (nozzle, extension, brush or attachment) properly fitted on, never the bare body alone, with the exact component count and no invented parts. " : ""; }
// v174: produtos apoiados (aspirador/automotivo/ferramentas) NUNCA flutuam: KF1/Clipe 1 em superfície sólida + push-in suave (máx. 15 graus), sem órbita
const UNBRANDED_RULE = "clean smooth unbranded product housing; strictly NO invented brand names, NO fake logos, NO random letters or text stamped on the product. ";
const UNBRANDED_NEG = ", brand name, invented brand, fake logo, invented logo, random letters, stamped text, text on the product housing";
function isGroundedProduct(t) {
  const s = String(t || "");
  const bp = conversionBlueprintFor(s);
  return Boolean((bp && (bp.key === "aspirador" || bp.key === "ferramenta")) || /(?<![a-zà-ú])(automotiv\w*|carro|ve[ií]cul\w*|interior do carro)(?![a-zà-ú])/i.test(s));
}
function groundedSurfaceFor(t) {
  const bp = conversionBlueprintFor(t);
  if (bp && bp.key === "suplemento") return "a dark brushed-steel circular platform in a luxurious industrial gym";
  return bp && bp.key === "ferramenta" ? "a clean technical workbench under soft metallic light" : "a clean central car console or a bright lit automotive seat in a modern car interior with soft daylight";
}
// v176: trava absoluta da frente do rótulo (potes/frascos/produtos com rótulo; nunca vestuário)
const LABEL_RULE = "FRONT LABEL ALWAYS FACING THE CAMERA (max +/- 15 degrees gentle angle), the main front brand name and label must remain 100% centered, crisp, upright and completely readable at all times; strictly NO turning to the back or blank side. ";
const LABEL_NEG = ", back of the product, blank back side, nutrition facts table, turning to the back, orbital sweep, 360 turn, spinning around, rotating product, label turned away, unreadable label";
function isSportSuppText(t) { const bp = conversionBlueprintFor(String(t || "")); return Boolean(bp && bp.key === "suplemento"); }
const SPORT_LOOK_TXT = "photorealistic big-budget sports commercial look, deep black #080808, industrial graphite #25282D, intense red #D50924 backlight, metallic silver #BFC5CC reflections and luminous white #F5F5F5 highlights, volumetric lighting, discreet low ground smoke, never cartoon, never video-game, never plastic 3D";
const SPORT_NOPROD = "ABSOLUTELY NO product, supplement tub, jar, packaging, label or container of the product anywhere in the frame, the floor and surroundings completely free of loose objects (nothing fallen, nothing rolling), ignore the reference product completely, no text, no logos, no watermarks. ";
const SPORT_NEG = ", same face in two shots, repeated athlete, repeated pose, top banner text, headline text, subtitle, caption, double exposure, ghosting, cross-dissolve, translucent overlay, semi-transparent label, invented words, hardcore text, supplement tub, product jar, product packaging, product label, letters, text, logo, container on the floor, fallen container, rolling container, objects on the floor";
// v187: manifesto de 9 cenas (450 frames) — cada cena com source_clip_id único (shots A1,A2,A3,B1,B2,B3 + 3 cenas de Hero no Canvas); teto absoluto de 2 clipes fal.ai preservado.
// v186: SEMPRE 2 clipes fal.ai (teto absoluto). Cada clipe = 3 sub-planos distintos (6 cenas de ação) + 3 cenas de produto (Hero PNG no Canvas) = 9 funções narrativas. Cortes SEMPRE opacos (corte seco / whip-pan com flash de luz), nunca dissolve/alpha residual
const SPORT_LOOK_UNIFIED = "photorealistic big-budget sports commercial with ONE unified cinematic grade across every shot: graphite #25282D shadows, controlled red #D50924 accents and metallic silver #BFC5CC highlights, coherent high contrast, volumetric light, never cartoon, never video-game, never plastic 3D";
const SPORT_CUTS = "Shots are joined ONLY by opaque hard cuts or an opaque whip-pan with a flash of light, never a dissolve, never a cross-fade, never a double exposure, never a translucent overlay of one shot over the next; each shot enters and leaves with a subtle speed-ramp. ";
// v188: 5 atletas DISTINTOS (A mulher loira de rabo de cavalo | B homem negro de barba curta | C mulher ruiva de cabelo curto, distinta de A | D homem de cabeça raspada, distinto de B | E mulher morena de tranças, distinta de A/C) — dentro do teto de 2 clipes fal.ai (A = 3 sub-planos, B = 2 sub-planos); nenhuma pose, rosto ou sub-plano se repete.
const SPORT_CLIP1 = "Clip A — ONE single continuous shot with ONE adult athlete only (Athlete A, a woman with a blonde ponytail and black top), correct technique and perfect anatomy, no cut inside the clip: she runs on a treadmill in a modern gym, low tracking camera on the running shoes that rises smoothly up the body to her focused face, natural sweat, steady stride. " + SPORT_LOOK_UNIFIED + "; " + SPORT_NOPROD;
const SPORT_CLIP2 = "Clip B — ONE single continuous shot with ONE adult athlete only (Athlete E, a woman with dark braids and a grey sports bra), correct technique and perfect anatomy, no cut inside the clip: boxing climax, ONE single powerful punch on a heavy punching bag with a speed ramp, clear impact, small sweat spray and chalk particles, followed by a brief held beat of the bag swinging back, camera tracking slightly around the bag. " + SPORT_LOOK_UNIFIED + "; " + SPORT_NOPROD;
// v189: teto de 2 clipes fal.ai (Cena 02 = Atleta A na esteira | Cena 08 = Atleta E no boxe). Cenas 03/05/06 (atletas B/C/D) e fundos das cenas 04/07/09 = stills fotorrealistas FLUX (T2I, sem produto) com movimento multicamadas no Canvas.
const SPORT_STILL_BASE = "Photorealistic 9:16 vertical commercial photograph, shot on a full-frame camera, natural skin texture, real materials, cinematic grade with graphite #25282D shadows, controlled red #D50924 accents and metallic silver highlights, never cartoon, never illustration, never vector, never 3D render. NO text, NO letters, NO logos, NO watermarks, NO brand names anywhere in the image. ";
// v7.5: SEM stills de pessoas — atletas só existem como VÍDEO gerado (a chave athlete_* é recusada)
const SPORT_STILLS = {
  bg_scene4_bench: SPORT_STILL_BASE + "Empty premium industrial workbench of brushed dark steel and concrete in a modern gym, a clear transparent plastic protein shaker bottle with water standing on the right side of the bench (completely plain, no printing), fine white powder suspended in the air and drifting in a hard side light beam, soft red backlight, shallow depth of field, a large EMPTY clean area on the left-center of the bench for a product to be placed later. No product tub, no jar, no package.",
  bg_scene7_locker: SPORT_STILL_BASE + "Realistic gym locker room: a wooden bench with a black sports duffel bag open on the left side (plain, no print) and a textured grey cotton towel folded on the right side, metal lockers softly out of focus behind, warm and cool mixed light, a large EMPTY clean area in the center of the bench for a product to be placed later. No product tub, no jar, no package.",
  bg_scene9_stage: SPORT_STILL_BASE + "Premium dark stage podium of polished brushed metal with a mirror-like reflective steel floor, REAL physical spotlights and a metal truss visible at the top casting soft realistic light cones with volumetric haze, intense red backlight and white key light, a large EMPTY clean central area on the podium for a product to be placed later, lower third of the frame calm and dark. No product tub, no jar, no package."
};
const SPORT_STILL_KEYS = Object.keys(SPORT_STILLS);
// v179: manifesto esportivo intenso (rotina, disciplina, constância, pureza da fórmula) — zero alegação médica/terapêutica; comprimento ajustado ao alvo de caracteres de cada duração
// v187: locução específica de 20–26 palavras (10/15s) — nomeia o produto e a categoria real, sem promessa não verificável (zero alegação médica/resultado), termina na CTA padronizada
function sportCategoryLabelV187(t) {
  const s = String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (/creatina/.test(s)) return "suplemento de creatina";
  if (/whey|proteina|protein/.test(s)) return "suplemento de proteína";
  if (/pre[- ]?treino|pre[- ]?workout/.test(s)) return "pré-treino";
  if (/bcaa|aminoacido/.test(s)) return "suplemento de aminoácidos";
  if (/glutamina/.test(s)) return "suplemento de glutamina";
  if (/colageno/.test(s)) return "suplemento de colágeno";
  if (/hipercalorico|massa/.test(s)) return "hipercalórico";
  return "suplemento esportivo";
}
function sportSupplementScriptV187(nome) {
  const wc = (x) => String(x).trim().split(/\s+/).filter(Boolean).length;
  const words = String(nome || "").replace(/[.,;:!?]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const cat = sportCategoryLabelV187(nome);
  const cta = "Clique na sacolinha aqui embaixo.";
  const mids = ["Constância faz a diferença.", "Foco total.", "Disciplina em cada repetição.", "Rotina firme, mente fria."];
  const opens = ["O treino começa antes da primeira série.", "O treino começa antes."];
  for (const take of [4, 3, 2, 1]) {
    const nm = words.slice(0, take).join(" ") || "Creatina";
    const prod = nm + ", " + cat + ", na sua rotina de treino.";
    for (const op of opens) {
      let parts = [op, prod]; let n = wc(parts.join(" ")) + wc(cta);
      for (const m of mids) { if (n >= 20) break; if (n + wc(m) <= 26) { parts.push(m); n += wc(m); } }
      if (n >= 20 && n <= 26) return parts.concat([cta]).join(" ");
    }
  }
  return "O treino começa antes. " + words.slice(0, 2).join(" ") + ", " + cat + ", na sua rotina de treino. Foco total. " + cta;
}
// v188: locução de TV específica (24–29 palavras em 15s; 17–22 em 10s) — cita o produto real, pergunta de abertura, categoria, "Escolha <marca>" e CTA "Toque na sacolinha e garanta a sua!" (fecha antes de 14,5s com rate ~1,00–1,06).
function sportBrandTokenV188(nome) {
  const stop = /^(?:creatina|creatine|whey|protein|proteina|proteína|suplemento|pre|pré|treino|workout|bcaa|glutamina|colageno|colágeno|hipercalorico|hipercalórico|massa|monohidratada|pote|de|da|do|dos|das|com|para|e|em|sabor|natural|puro|pura|kg|g|gr)$/i;
  const ws = String(nome || "").replace(/[.,;:!?()\-–—]+/g, " ").split(/\s+/).filter(Boolean);
  const hit = ws.find((w) => w.length >= 3 && !stop.test(w) && !/^\d/.test(w));
  return hit ? hit.charAt(0).toUpperCase() + hit.slice(1).toLowerCase() : "agora";
}
// v189: extrai MARCA (ex.: Integralmedica) e LINHA do produto (ex.: Hardcore) do nome do anúncio; a locução cita ambas (22–25 palavras em 15s)
const SPORT_KNOWN_BRANDS_V189 = ["Integralmedica", "Growth Supplements", "Max Titanium", "Dark Lab", "Probiotica", "Black Skull", "Optimum Nutrition", "Universal Nutrition", "Essential Nutrition", "Dux Nutrition", "Atlhetica", "Vitafor", "New Millen", "Midway", "Nutrata", "Haze", "Adaptogen", "BodyAction", "Soldiers Nutrition", "Under Labz", "Iridium Labs", "Gaspari", "Muscletech", "Dymatize", "Bpi Sports", "Cellucor", "Nutrilatina", "Neo Nutri"];
function sportBrandInfoV189(nome) {
  const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const raw = String(nome || "").replace(/[.,;:!?()\-–—|/]+/g, " ").replace(/\s+/g, " ").trim();
  const n = norm(raw);
  let brand = "", brandNorm = "";
  for (const b of SPORT_KNOWN_BRANDS_V189) { if (n.includes(norm(b))) { brand = b; brandNorm = norm(b); break; } }
  const stop = /^(?:creatina|creatine|whey|protein|proteina|suplemento|pre|treino|workout|bcaa|glutamina|colageno|hipercalorico|massa|monohidratada|monohidratado|pote|de|da|do|dos|das|com|para|e|em|sabor|natural|puro|pura|kg|g|gr|mg|ml|po|isolado|concentrado|caps|capsulas|original|oficial|novo|nova|premium|pro)$/;
  const toks = raw.split(" ").filter(Boolean);
  if (!brand) { const m = /\b(?:da|by|marca)\s+([A-Za-zÀ-ú][\wÀ-ú]{2,})/i.exec(raw); if (m && !stop.test(norm(m[1]))) { brand = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase(); brandNorm = norm(brand); } }
  const free = toks.filter((w) => { const k = norm(w); return k.length >= 3 && !stop.test(k) && !/\d/.test(k) && !(brandNorm && brandNorm.split(" ").includes(k)); });
  if (!brand && free.length >= 2) { const w = free[free.length - 1]; brand = w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); brandNorm = norm(brand); free.pop(); }
  const lineTok = free.find((w) => norm(w) !== brandNorm) || "";
  const line = lineTok ? lineTok.charAt(0).toUpperCase() + lineTok.slice(1).toLowerCase() : "";
  const catWord = /creatin/.test(n) ? "Creatina" : /whey/.test(n) ? "Whey Protein" : /prote/.test(n) ? "Proteína" : /pre ?treino|pre ?workout/.test(n) ? "Pré-treino" : /bcaa/.test(n) ? "BCAA" : /glutamin/.test(n) ? "Glutamina" : /colageno/.test(n) ? "Colágeno" : /hipercal/.test(n) ? "Hipercalórico" : "";
  const product = (catWord && line ? catWord + " " + line : (line || catWord || "Suplemento")).trim();
  return { brand, line, product, catWord };
}
// v189: locução de TV completa (22–25 palavras em 15s; 16–21 em 10s) — cita produto + marca reais, "Escolha <linha>" e CTA "Toque na sacolinha e garanta a sua!" (fecha antes de 14,2s com rate 1,00–1,05, nunca corta a última palavra).
function sportSupplementScriptV189(nome, sec) {
  const wc = (x) => String(x).trim().split(/\s+/).filter(Boolean).length;
  const short = sec <= 12, lo = short ? 16 : 22, hi = short ? 21 : 25;
  const bi = sportBrandInfoV189(nome), n = String(nome || "").toLowerCase();
  const spec = /creatin/.test(n) ? "Creatina monohidratada em pó." : /whey/.test(n) ? "Whey protein em pó." : /prote/.test(n) ? "Proteína em pó." : /pr[eé]-?treino/.test(n) ? "Pré-treino em pó." : "Suplemento esportivo para a sua rotina.";
  const head = bi.brand ? bi.product + ", da " + bi.brand + "." : bi.product + ".";
  const pick = bi.line || bi.brand || "a sua";
  const cta = "Toque na sacolinha e garanta a sua!";
  const opts = short ? [["Seu treino rende menos do que deveria?", head, spec, "Escolha " + pick + ".", cta], ["Sua escolha também!", head, "Escolha " + pick + ".", cta]] : [["Seu treino rende menos do que deveria?", "Sua escolha também!", head, spec, "Escolha " + pick + ".", cta]];
  const mids = ["Foco total.", "Disciplina em cada repetição.", "Constância faz a diferença."];
  for (const base of opts) {
    const parts = base.slice(); let cnt = wc(parts.join(" "));
    for (const m of mids) { if (cnt >= lo) break; if (cnt + wc(m) <= hi) { parts.splice(parts.length - 2, 0, m); cnt += wc(m); } }
    if (cnt >= lo && cnt <= hi) return parts.join(" ");
  }
  return ["Seu treino rende menos do que deveria?", "Sua escolha também!", head, spec, "Escolha " + pick + ".", cta].join(" ");
}
function sportSupplementScriptV188(nome, sec) { return sportSupplementScriptV189(nome, sec); } // v189: compat.
function sportSupplementScript(nome, sec) {
  const n = String(nome || "").trim() || "Creatina";
  const range = scriptRangeFor(sec); // tabela por duração (10s 150–200 | 15s 260–320 | 20s 340–420 | 30s 500–620 (v7.6: igual ao diretor))
  const hooks = ["Cansado de treinar pesado e sentir que a sua força trava no meio da série?", "Seu treino rende menos do que deveria e você não sabe por quê?", "Você treina firme e o resultado simplesmente não aparece?", "E se o seu próximo treino pudesse render o dobro?"];
  const base = hooks[Math.floor(Math.random() * hooks.length)];
  const cta = " Clique na sacolinha aqui embaixo.";
  const prod = " " + n + " acompanha o seu treino, da primeira à última série.";
  const pool = [
    "Cada dia é uma escolha, e quem escolhe constância constrói a própria rotina.",
    "Foco no processo, um treino de cada vez, sem desculpas.",
    "Quem aparece todos os dias vai mais longe.",
    "Mentalidade de campeão se treina na repetição.",
    "Quando o treino pesa, a disciplina carrega.",
    "Não existe dia perfeito, existe o dia em que você aparece e cumpre.",
    "Constância não é talento, é decisão repetida.",
    "Cada série concluída é uma promessa cumprida com você mesmo.",
    "Suor, foco e rotina: o tripé de quem não negocia com o treino.",
    "Quem treina por orgulho próprio não depende de aplauso.",
    "Hoje o peso é o mesmo, mas você escolhe ser mais forte que a desculpa.",
    "Ritmo firme, mente fria e fórmula pura na sua rotina de treino.",
    "Disciplina é repetir o treino quando ninguém está olhando.",
    "O processo é diário, o compromisso é seu e a próxima série começa agora.",
    "Foco total.",
    "Sem desculpas, só treino.",
    "Repita, evolua, repita.",
    "A próxima série começa agora."
  ];
  const used = new Set();
  let mid = "";
  const total = () => (base + mid + prod + cta).length;
  for (const lim of [range.target, range.max]) {
    for (let i = 0; i < pool.length; i++) {
      if (used.has(i)) continue;
      const add = " " + pool[i];
      if ((base + mid + add + prod + cta).length <= lim) { mid += add; used.add(i); }
    }
    if (total() >= range.min) break;
  }
  // v179b: passe final de ajuste fino — completa até a faixa mínima com qualquer frase que caiba no máximo
  for (let i = 0; i < pool.length && total() < range.min; i++) {
    if (used.has(i)) continue;
    const add = " " + pool[i];
    if ((base + mid + add + prod + cta).length <= range.max) { mid += add; used.add(i); }
  }
  return (base + mid + prod + cta).replace(/\s{2,}/g, " ").trim();
}
function isLabeledProduct(t, hasText, apparel) {
  if (apparel) return false;
  if (isSportSuppText(t)) return false; // v178: campanha esportiva — produto só aparece via Hero PNG no Canvas
  const bp = conversionBlueprintFor(t);
  return hasText === true || Boolean(bp && bp.key === "suplemento");
}
const GROUND_NEG = ", floating product, levitating, hovering in mid-air, orbital camera sweep, camera orbit, extra handle, extra top handle, extra nozzle, extra spout, duplicate parts, mutated silhouette";
const AUTO_USE_RULE = "REAL USE SCENE: decide automatically the real-world place and the exact practical action a customer performs when using this product, and show exactly that action — never a hand holding the product in empty space or on a black background. ";
// v170: utilidades/cozinha/gadgets = Superprodução Hollywood (estúdio macro, bancada escura/mármore gourmet, rim light) + mão feminina elegante em ambiente moderno iluminado
const UTIL_STUDIO = "a dark polished black marble gourmet countertop in a premium studio, dramatic cinematic lighting with a golden/amber and cold blue rim light tracing the edges, shallow depth of field, fresh water/juice splashes frozen in slow motion softly blurred far behind the product";
const UTIL_SOLID = "Strictly keep the product completely closed and intact as a single solid unit, NEVER open or remove the lid, NEVER detach parts, match exact color and shape from the reference photo. ";
const UTIL_FIDELITY = "ABSOLUTE FIDELITY TO THE HERO PNG: preserve 100% of the exact color, shape, proportions, buttons and original label of the reference product, never redraw it as a generic white bottle or any other product. ";
function utilitySceneFor(t) {
  return { counter: UTIL_STUDIO, hand: "a modern bright interior with soft natural daylight and a softly blurred clean home background" };
}
function buildUtilityUgcKeyframePrompt(role, anchorText, styleLine, productName, modelIdx, LARGE) {
  const isKf1 = role === "kf_scene_float";
  const DRINK = (conversionBlueprintFor(String(productName || "")) || {}).key === "bebidas"; // v172b: bebidas ativam copo com frutas/líquido em movimento no KF2
  const name = cleanInlineText(productName || "", 80) || "the exact product";
  const lock = "PRODUCT LOCK: exactly ONE unit of the product from the reference Hero PNG (" + anchorText + "), rigid, nothing invented or removed, never mirrored or flipped, no extra text, logos, prices or watermarks. " + UTIL_FIDELITY + UTIL_SOLID;
  const body = isKf1
    ? "Ultra-realistic Hollywood commercial macro photograph, vertical 9:16 (Keyframe 1): " + name + " standing upright on " + UTIL_STUDIO + ", the product in front-right three-quarter view facing RIGHT, centered inside the 20%-80% vertical safe zone" + (LARGE ? ", about 52-58% of the frame height, upright and stable" : ", 35-55% of the frame height") + ", crisp contact reflection on the polished surface, nothing else on the counter — no knives, no boards, no tools, no loose parts — and nobody in the frame. "
    : "Ultra-realistic lifestyle photograph, vertical 9:16 (Keyframe 2): only an elegant feminine hand with a natural manicure and exactly five fingers holds " + name + " by its body or base in " + utilitySceneFor(productName).hand + ", camera positioned on the opposite left side, subject angled toward the left of the frame (three-quarter view facing LEFT), no face visible and nobody looking at the camera, the hand never covering the label or main features, realistic product scale, the whole product clearly visible in the middle 20%-80% vertical safe zone, and " + (DRINK ? "next to it a glass of colorful fruit smoothie with fruits and liquid visibly swirling and mixing in motion in a bright modern kitchen or gym; the product itself stays closed and unchanged; zero knives, zero cutting boards, zero loose lids. " : "absolutely no other objects — zero knives, zero cutting boards, zero fruit being cut, zero loose lids. ");
  return sanitizeVideoPositivePrompt(body + styleLine + lock, 2800, { appendShield: false });
}
function buildApparelUgcKeyframePrompt(role, anchorText, dirScene, styleLine, productName, footwear, modelIdx, fitness) {
  const isKf1 = role === "kf_scene_float";
  const garment = cleanInlineText(productName || "", 80) || "the exact garment";
  const MODEL = pickApparelModel(modelIdx, productName);
  const fabric = fitness ? FABRIC_ACTIVE : FABRIC_GENERIC;
  const fit = fitness ? FIT_SNUG : "";
  const lockTail = "GARMENT LOCK: the real model wears EXACTLY the garment from the reference Hero PNG (" + anchorText + ") — preserve 100% of its color, texture, cut, seams, straps, neckline, length and every design detail; exactly ONE garment piece (plus only the matching pieces of the same set when the reference shows a set), nothing invented, no extra layers, no changed color, no added logos, brands, prints or readable text. " + TWO_POSE_RULE + fit + fabric +
    "MODEL (identical in both keyframes): " + MODEL + "; a natural, authentic UGC creator (real skin texture, natural unposed expression, anatomically perfect face, hands with exactly five fingers, two arms, two legs), photorealistic, never a mannequin, never an invisible body, never a floating empty garment, never a loose disembodied hand. " + UGC_ACTION_RULE +
    "NEVER a bedroom, bed, sofa or home interior. ORIENTATION: never mirror or flip the image horizontally. No text, no logos, no watermarks, no subtitles, no price.";
  const body = (!isKf1 && footwear)
    ? "Ultra-realistic vertical 9:16 UGC photograph (Keyframe 2): MEDIUM-LOW framing from the waist or knees down of " + MODEL + " walking naturally along a sunny outdoor park path or running track (or a clean bright gym floor), wearing " + garment + "; the footwear is the razor-sharp hero, fully visible inside the 30%-75% vertical zone of the frame, both shoes with the exact same color, sole, laces and shape as the reference, never floating alone, natural stride, camera positioned on the opposite left side, subject angled toward the left of the frame (three-quarter view facing LEFT), soft golden daylight, creamy bokeh. "
    : isKf1
    ? "Ultra-realistic vertical 9:16 UGC photograph (Keyframe 1): " + MODEL + ", wearing " + garment + ", in a modern gym locker-room / fitness studio with a wide wall mirror, professional fitness lighting and blurred gym machines in the background; she stands front or slightly angled toward the RIGHT (three-quarter facing right), full body head to feet, centered in the middle 20%-80% vertical safe zone with breathing room and never cropped, looking at her mirror reflection while adjusting the waistband or doing a light stretch, garment as the clear hero of the frame, shallow depth of field, authentic creator look (phone, if any, never covering the garment, no phone logo). "
    : "Ultra-realistic vertical 9:16 UGC photograph (Keyframe 2): " + MODEL + ", wearing " + garment + ", doing a light jog or active walk (or functional training on the outdoor area of a gym) in a sunny park or running track, camera positioned on the opposite left side, subject angled toward the left of the frame (three-quarter view facing LEFT, showing the opposite side), medium-full framing showing the fit and drape of the fabric, looking ahead along the path and never at the lens, garment clearly in the spotlight, golden natural sunlight, soft creamy bokeh background, the garment never hidden by arms, hair or props. ";
  return sanitizeVideoPositivePrompt(body + styleLine + lockTail, 3000, { appendShield: false });
}
function buildCleanBenchKeyframePrompt(shotIdx = 0, sceneHint = "", identityAnchor = "", shotAngleRole = "", extra = {}) {
  let p = buildCleanBenchKeyframePromptCore(shotIdx, sceneHint, identityAnchor, shotAngleRole, extra);
  try {
    const o = extra && typeof extra === "object" ? extra : {};
    const role = String(shotAngleRole || "").trim().toLowerCase();
    const txt = `${o.productName || ""} ${o.visualDescription || ""}`;
    const app = typeof o.apparelProduct === "boolean" ? o.apparelProduct : isApparelText(txt);
    if ((role === "kf_scene_float" || role === "kf_scene_use") && isLabeledProduct(txt, o.hasText, app)) {
      p = p
        .replace(/\(?three-quarter view facing LEFT,? showing the opposite side of the product\)?/gi, "(camera on the left side, product turned at most 15 degrees, front label facing the camera)")
        .replace(/Front-right three-quarter view facing RIGHT/gi, "Front view with the label facing the camera (turned at most 15 degrees)");
      p = p.replace(/TRUE-TO-LIFE REAL-WORLD PHYSICAL SCALE[^.]*. /i, "").replace(/100% solid locked rigid product, zero mechanical movement, wheel completely frozen[^.]*. /i, "100% rigid product. "); // abre espaço p/ a trava do rótulo sem cortar a cauda
      p = LABEL_RULE + p;
      if (p.length > 2900) { p = p.slice(0, 2900); const k = p.lastIndexOf(". "); if (k > 1500) p = p.slice(0, k + 1); }
    }
  } catch (e) { /* mantém o prompt do core */ }
  return p;
}
function buildCleanBenchKeyframePromptCore(shotIdx = 0, sceneHint = "", identityAnchor = "", shotAngleRole = "", extra = {}) {
  const idx = Math.abs(Math.floor(Number(shotIdx) || 0));
  const opts = extra && typeof extra === "object" ? extra : {};
  const role = String(shotAngleRole || "").trim().toLowerCase();
  const LARGE = typeof opts.largeProduct === "boolean" ? opts.largeProduct : isLargeProductText(`${opts.productName || ""} ${opts.visualDescription || ""} ${opts.directorIdentity || ""} ${identityAnchor || ""}`);
  const APPAREL = typeof opts.apparelProduct === "boolean" ? opts.apparelProduct : isApparelText(`${opts.productName || ""} ${opts.visualDescription || ""}`);
  const isLateralRole = role === "lateral_detail" || (!role && idx % 6 === 1);
  const isMacroRole = role === "macro_closeup" || (!role && idx % 6 === 2);
  const isDemoRole = role === "ergonomic_demo" || role === "kf2_real_use_demo" || (!role && idx % 6 === 3);
  const isElevatedRole = role === "elevated_reveal" || role === "action_macro" || (!role && idx % 6 === 4);
  const isLowAngleRole = role === "kf3_hero_closing";
  const isKf1Opening = role === "kf1_opening_bench" || role === "frontal_hero";
  const isSinglePngFallback = Boolean(opts.samePngAsShot0);
  const demoHand = cleanInlineText(opts.directorHand || "", 90) || "clean natural adult hand with five realistic fingers";

  let view;
  let framingRule;
  if (isMacroRole) {
    view = "tight 100mm macro lens close-up positioned very close to the product so its key physical texture, seams, contours, and authentic craftsmanship fill 75-90% of the vertical frame with shallow creamy depth-of-field bokeh behind";
    framingRule = "MACRO FRAMING: move the camera decisively closer than a medium shot to showcase razor-sharp tactile micro-details of the exact same product (do NOT pull back to a distant wide shot).";
  } else if (isLateralRole) {
    view = isSinglePngFallback
      ? "dramatically swung opposite side three-quarter profile at tabletop level, rotating the camera viewpoint around the product to reveal side depth, thickness, and lateral contour lines (clearly distinct angle from a frontal hero shot)"
      : "distinct low tabletop lateral three-quarter profile faithful to this exact lateral reference PNG, highlighting side depth, contours, and 3D thickness (clearly distinct camera angle from a frontal hero shot)";
    framingRule = "LATERAL PROFILE FRAMING: keep the product sharp and clearly positioned from the side three-quarter perspective with natural studio depth.";
  } else if (isDemoRole) {
    view = `photorealistic real-world commercial demonstration (00:03-00:07 Keyframe 2) where a ${demoHand} with strictly five anatomically perfect natural fingers holds and functionally operates this exact single rigid product in its authentic niche environment without obscuring key features, bending, or disassembling the item`;
    framingRule = "REAL-USE DEMO FRAMING (KEYFRAME 2): crisp medium-close commercial framing showing realistic human scale, natural functional grip, intact rigid product geometry, and creamy shallow bokeh background.";
  } else if (isElevatedRole) {
    view = "dramatic high-angle overhead top-down architectural studio view looking cleanly down at the product resting directly on the flat niche tabletop with crisp natural contact shadow";
    framingRule = "ELEVATED OVERHEAD FRAMING: high downward camera angle showing the entire product footprint clearly from above — unmistakably different from an eye-level shot.";
  } else if (isLowAngleRole) {
    view = "dynamic commercial hero closing composition (00:07-00:10 Keyframe 3) shot from a slightly elevated-low flagship angle in the same continuous niche environment, delivering commanding depth separation, natural tabletop reflections, and balanced 20%-80% safe-zone framing";
    framingRule = "CLOSING HERO FRAMING (KEYFRAME 3): dynamic flagship perspective preserving 100% identical product geometry and left-right orientation for continuous closing camera motion.";
  } else if (isKf1Opening) {
    view = "clean centered opening commercial hero photograph (00:00-00:03 Keyframe 1) at eye-level front three-quarter angle, entire product solidly resting on bright clean niche tabletop inside the middle 20%-80% vertical safe zone (35%-55% frame height) with crisp contact shadow and soft natural depth";
    framingRule = "OPENING BENCH HERO FRAMING (KEYFRAME 1): entire intact product razor-sharp in focus with clean studio breathing room, never cropped, never flipped horizontally.";
  } else {
    view = KEYFRAME_VIEWS[idx % KEYFRAME_VIEWS.length];
    framingRule = "HERO ESTABLISHING FRAMING: the entire product is razor-sharp in focus with clean studio breathing room around it, never cropped.";
  }

  const anchorText = cleanInlineText(opts.directorIdentity || identityAnchor, 240) || "exact single commercial product";
  const styleLine = ((!isLabeledProduct(`${opts.productName || ""} ${opts.visualDescription || ""}`, opts.hasText, APPAREL) && !isSportSuppText(`${opts.productName || ""} ${opts.visualDescription || ""}`)) ? UNBRANDED_RULE : "") + (opts.styleVisual ? "STYLE DIRECTION (look and mood only, never changes the product): " + cleanInlineText(opts.styleVisual, 130) + ". " : "") + assembledRuleFor(`${opts.productName || ""} ${opts.visualDescription || ""}`);
  const dirSurface = cleanInlineText(opts.directorSurface || "", 150);
  const dirPosture = cleanInlineText(opts.directorPosture || "", 160);
  // Sem cena dirigida pelo veoDirector, o keyframe usa o micro-ambiente do nicho para ESTA tomada (antes herdava o texto cru do prompt do cliente = mesmo fundo sempre).
  const dirScene = cleanInlineText(opts.directorScenePrompt || "", 320)
    || cleanInlineText(microSceneFor(opts.nicheKey || "universal", idx, role, 0, dirSurface), 320);
  const elongated = typeof opts.elongatedOrHandled === "boolean"
    ? opts.elongatedOrHandled
    : hasElongatedHandleOrGrip(`${anchorText} ${dirSurface} ${dirScene}`);
  const surfaceText = dirSurface || "clean matte architectural stone or natural tabletop matching the product niche";
  const env = dirScene
    ? `Cinematic commercial studio photograph set in ${surfaceText} (${dirScene}). `
    : `Cinematic commercial studio photograph set on ${surfaceText} with clean neutral softbox daylight and soft shallow depth-of-field background bokeh. `;
  // v137: sem postura forçada — produto inteiro, centralizado com margem de segurança (<= 68% do quadro), geometria idêntica ao Hero PNG
  const postureInstruction = isDemoRole
    ? `REAL PHYSICAL INTERACTION: a ${demoHand} holds this exact single product steadily above ${surfaceText} with natural gravity, realistic finger placement, and zero distortion.`
    : `FULL FRAMING: the ENTIRE product is completely visible and centered in the 9:16 frame with a real safety margin (at most 68% of the frame width and height, never cropped or touching the edges), soft studio lighting, with every part and detail of the original Hero PNG intact and unchanged.`;
  // v168: utilidades portáteis → bancada real (KF1) + mulher interagindo (KF2); nunca fundo preto/abstrato
  if (!APPAREL && (role === "kf_scene_float" || role === "kf_scene_use") && (typeof opts.utilityProduct === "boolean" ? opts.utilityProduct : isUtilityText(`${opts.productName || ""} ${opts.visualDescription || ""}`))) {
    return buildUtilityUgcKeyframePrompt(role, anchorText, styleLine, opts.productName, opts.modelProfileIdx, LARGE);
  }
  // v166: vestuário → KF1 (espelho) e KF2 (movimento) com modelo real UGC vestindo a peça
  if (APPAREL && (role === "kf_scene_float" || role === "kf_scene_use")) {
    return buildApparelUgcKeyframePrompt(role, anchorText, dirScene, styleLine, opts.productName, typeof opts.footwearProduct === "boolean" ? opts.footwearProduct : isFootwearText(`${opts.productName || ""} ${opts.visualDescription || ""}`), opts.modelProfileIdx, isFitnessWearText(`${opts.productName || ""} ${opts.visualDescription || ""}`));
  }
  // v138: keyframe do VÍDEO = Hero PNG composto DENTRO do cenário 3D escolhido (FLUX 3 Edit), produto estável em primeiro plano, margem segura, sem rotação/deformação.
  const BP = conversionBlueprintFor(`${opts.productName || ""} ${opts.visualDescription || ""}`);
  if (BP && BP.key === "suplemento" && (role === "kf_scene_float" || role === "kf_scene_use")) { // v178: KF1/KF2 = atletas em treino, ZERO produto (o Hero PNG real entra só nas cenas 1, 2 e 9 do Canvas)
    return sanitizeVideoPositivePrompt(
      role === "kf_scene_float"
        ? "Ultra-realistic cinematic vertical portrait (Keyframe 1): an adult female athlete running on a treadmill in a dark luxurious industrial gym, LOW camera angle starting at the running shoes and rising toward her focused face, strong red #D50924 backlight and white spotlights, natural sweat, discreet low smoke, correct running form, anatomically perfect (two legs, five-finger hands), centered in the 20%-80% vertical safe zone. " + SPORT_LOOK_TXT + ". " + SPORT_NOPROD
        : "Ultra-realistic cinematic vertical portrait (Keyframe 2): an adult female athlete in the same dark industrial gym whipping heavy naval battle ropes into powerful waves, strong red #D50924 backlight, natural sweat, discreet magnesium chalk particles, dynamic low-angle framing, correct technique, anatomically perfect (two arms, five-finger hands), centered in the 20%-80% vertical safe zone. " + SPORT_LOOK_TXT + ". " + SPORT_NOPROD,
      2400,
      { appendShield: false }
    );
  }
  if (role === "kf_scene_float" && isGroundedProduct(`${opts.productName || ""} ${opts.visualDescription || ""}`)) {
    const GS = groundedSurfaceFor(`${opts.productName || ""} ${opts.visualDescription || ""}`);
    return sanitizeVideoPositivePrompt(
      "Ultra-realistic cinematic commercial photograph, vertical portrait (Keyframe 1): the exact COMPLETE ASSEMBLED product from the reference image (" + anchorText + ") rests FIRMLY and stably on " + GS + ", obeying gravity with real contact shadows and reflections on the solid surface — NEVER floating, levitating or hovering in mid-air. " +
      (BP ? "REAL-LIFE SCENE: " + BP.kf1 + ". " : "") +
      "Front-right three-quarter view facing RIGHT, the entire product 100% inside the frame and centered in the 20%-80% vertical safe zone, occupying about " + (LARGE ? "52-58%" : "35-55%") + " of the frame height, upright and stable, nobody in the frame. " +
      styleLine + "ABSOLUTE GEOMETRIC FIDELITY TO THE REFERENCE: keep the exact original silhouette, proportions, colors and every component (handle, body, nozzle, attachments) with the same component count — no extra handles, no extra nozzles, nothing invented, nothing removed. " +
      "PRODUCT LOCK: exactly ONE unit, rigid solid object, never mirrored or flipped. No text, no logos, no watermarks, no hands, no people.",
      2800,
      { appendShield: false }
    );
  }
  if (role === "kf_scene_float") {
    return sanitizeVideoPositivePrompt(
      "Cinematic commercial photograph, vertical portrait: the exact product from the reference image (" + anchorText + ") hovers perfectly still and stable in the foreground, " +
      "HOLLYWOOD BLOCKBUSTER LOOK FROM THE FIRST FRAME: a deep dark luxurious environment (black glossy stone or dark polished surface), volumetric cinema lighting with a golden/amber or cold blue rim light against the deep dark background, subtle atmospheric dust particles in real depth, real specular reflections on acrylic and metal, anamorphic lens bokeh with a very shallow depth of field — everything physically integrated in the scene, no overlays, no glow outlines, no light streaks crossing the product — NEVER a white, washed-out, flat or empty bright backdrop. Preserve 100% of the pixels, the exact geometry and the transparency of every clear/acrylic part of the reference. " +
      "WIDE ESTABLISHING SHOT (Keyframe A): the ENTIRE product, from its very tip to its very base, 100% inside the 9:16 frame and centered, occupying at most 55-60% of the frame HEIGHT and at most 60% of the frame width, with generous empty margin above and below (at least 18% of the frame height each) so no tip, top or edge is ever cropped, " +
      "placed in front of this real 3D environment: " + dirScene + ". " + (BP ? "REAL-LIFE SCENE FOR THIS PRODUCT TYPE (overrides any unrelated kitchen/juice setting): " + BP.kf1 + ". " : "") +
      "The environment lights the product naturally: sophisticated studio lighting with soft reflections on the product, a softly blurred bokeh background and a soft diffuse shadow; never a plain white or gray empty backdrop. " +
      styleLine + "ABSOLUTE GEOMETRIC FIDELITY TO THE REFERENCE: preserve EVERY front component exactly as in the reference image — selector wheels, dials, buttons, knobs, protrusions, gears, cutting edges and transparent or translucent parts — never remove, smooth over, merge, hide or simplify any component, and the same number of parts must be visible as in the reference. " +
      "PRODUCT LOCK: exactly ONE unit in ONE color; keep 100% identical geometry, shape, proportions, colors, materials, buttons and every visible detail and the exact component count of the reference image, in EXACTLY the SAME orientation, silhouette and proportions as the reference — not rotated, not turned, not flipped, not mirrored, with its rigid shape unchanged; zero invented parts, stands or supports. " +
      "CAMERA (Keyframe 1 — wide open 3/4 right shot with real depth): keep the product EXACTLY in the pose and view of the reference Hero PNG (three-quarter front-right) with visible depth in front of and behind it; only the surrounding scene, the lighting and the focal distance change, never the product itself, and the hidden back side is never invented. " + (LARGE ? "FRAMING: pull the camera back so the whole product occupies only about 52-58% of the frame height, centered, with generous visible scenery and breathing room all around (never touching or crowding the frame edges); the product keeps its natural upright vertical axis perfectly stable and aligned, never leaning, tilted or toppling sideways at 35-45 degrees as if falling in mid-air. " : "") +
      "ISOLATION: standalone isolated product only, nothing touching or passing through the product, zero sticks, zero rods, zero hands, zero demonstration objects, completely untouched static rigid product. " +
      "exact original product geometry, zero extra handles, zero mutated parts, no duplicate legs, no warped wheel, rigid solid object. " +
      "100% solid locked rigid product, zero mechanical movement, wheel completely frozen, no spinning dial, no opening handle, no moving parts. ORIENTATION: never mirror or flip the image horizontally; any marking that exists on the reference keeps its correct reading orientation and none is invented. " +
      "No text, logos, watermarks, hands or people.",
      2800,
      { appendShield: false } // o escudo padrão manda "apoiar na bancada" e conflita com a apresentação flutuante
    );
  }
  // v152: Cena 2 = demonstração / contexto de uso real do nicho (produto rígido, geometria idêntica ao Hero PNG)
  if (role === "kf_scene_use") {
    const USE_CTX = {
      beleza_manicure: "an elegant natural hand holds it with a precise practical grip over a dark premium vanity with soft golden bokeh",
      casa_cozinha: "a natural hand holds it in practical use over a dark stone kitchen counter with fresh ingredients softly blurred",
      automotivo: "it is shown in a dark premium garage or car-interior setting, held firmly by a natural hand in a practical grip",
      tech_gadgets: "a natural hand holds it over a dark premium desk setup with soft cool bokeh lights",
      moda_acessorios: "it is held or worn naturally against a dark luxury boutique background with warm bokeh",
      saude_bem_estar: "a natural hand holds it in a dark spa-like wellness setting with warm candle bokeh",
      pet: "a natural hand holds it in a dark cozy premium home setting with soft warm bokeh",
      ferramentas: "a natural hand holds it firmly in practical use on a dark professional workbench with soft metallic bokeh",
      relogios: "it is worn on a natural wrist over a dark luxury lounge background with soft bokeh",
      perfumes: "an elegant natural hand holds it in front of a dark marble vanity with golden bokeh",
      oculos: "an elegant natural hand holds it in a dark luxury lounge with soft warm bokeh",
      calcados: "it is placed on a dark urban surface with dramatic side light and soft street bokeh",
      brinquedos: "a natural hand holds it over a dark premium table with colorful soft bokeh",
      universal: "it is shown in its natural real-world context of use over a dark professional themed surface with soft bokeh, held by a natural hand if it is a handheld product"
    };
    const useCtx = BP ? BP.kf2 : (USE_CTX[opts.nicheKey] || USE_CTX.universal) + ". " + AUTO_USE_RULE;
    return sanitizeVideoPositivePrompt(
      "Ultra-realistic cinematic commercial photograph, vertical portrait: REAL USE / DEMONSTRATION CONTEXT (Scene 2) of the exact product from the reference image (" + anchorText + "): " + useCtx + ". " +
      "When the product is handheld, a clean natural human hand with exactly five realistic fingers holds it strictly by the strap or the outer edges from behind, so the front dial/face stays 100% unobstructed and fully visible; no thumb over the screen or glass, no finger on the dial, no hand covering the product, no finger touching any wheel, dial, button or moving-looking part; no other people, no face. " +
      "REAL LIT ENVIRONMENT with Hollywood cinematic lighting: a believable real-world setting of the niche, warm golden key and cool rim light, volumetric haze, real specular reflections, anamorphic bokeh — NEVER a white, washed-out or flat bright backdrop. " +
      "TRUE-TO-LIFE REAL-WORLD PHYSICAL SCALE relative to the human hand and fingers: a wristwatch case is a realistic 42-45mm watch size, cosmetics and bottles are realistic hand-held size, tools and gadgets keep their real size — never oversized, never giant, never filling the whole palm. " +
      "MANDATORY OPPOSITE ANGLE: camera positioned on the opposite left side, subject angled toward the left of the frame (three-quarter view facing LEFT, showing the opposite side of the product), clearly different from Keyframe 1 which faces right. CAMERA (Keyframe 2): a natural 3/4 LEFT / lateral viewpoint clearly different from Keyframe 1, showing the product in real use from another perspective, staying within the product faces that are consistent with the reference and keeping the correct, never-mirrored orientation of any marking. " +
      "The product is fully visible, centered in the middle 20%-80% vertical safe zone, occupying at most 70% of the frame height, never cropped by the edges. " +
      styleLine + "ABSOLUTE GEOMETRIC FIDELITY TO THE REFERENCE: preserve 100% of the pixels, parts, proportions, colors, materials and the transparency of any clear/acrylic part exactly as in the reference — same component count, nothing removed, merged, duplicated or invented, no deformation. " +
      "PRODUCT LOCK: exactly ONE unit in ONE color, rigid solid object, zero extra handles, zero mutated parts, zero invented rods, springs or accessories. " +
      "100% solid locked rigid product, zero mechanical movement, wheel completely frozen, no spinning dial, no opening handle, no moving parts. ORIENTATION: never mirror or flip the image horizontally; any marking that exists on the reference keeps its correct reading orientation and none is invented. " +
      "No text, no logos, no watermarks.",
      2800,
      { appendShield: false }
    );
  }
  // v148: Keyframe 2 = plano médio de perspectiva alternativa (frontal / levemente à esquerda), produto inteiro, mesmas peças
  if (role === "kf_scene_mid") {
    return sanitizeVideoPositivePrompt(
      "MANDATORY OPPOSITE ANGLE: camera positioned on the opposite left side, subject angled toward the left of the frame (three-quarter view facing LEFT, showing the opposite side of the product), clearly different from Keyframe 1 which faces right. Cinematic commercial photograph, vertical portrait: MEDIUM SHOT (Keyframe 2) of the exact product from the reference image (" + anchorText + ") seen from a different real perspective — a straight frontal view or slightly from the left side (at most 30 degrees away from the reference view) — hovering perfectly still and stable, " +
      "the ENTIRE product fully visible with real breathing room on every side (at most 70% of the frame height, no cropped or touching edges), centered in the middle 20%-80% vertical safe zone, " +
      "set in the SAME real 3D environment: " + dirScene + ", softly blurred with shallow depth of field and creamy bokeh, sophisticated studio lighting with soft reflections and a soft diffuse shadow. " +
      styleLine + "ABSOLUTE GEOMETRIC FIDELITY TO THE REFERENCE: preserve 100% of the parts — every wheel, dial, button, knob, handle, leg, blade, pin and transparent or translucent part exactly as in the reference image, same count, same proportions, same colors and materials — never remove, merge, duplicate, hide or simplify any component. " +
      "PRODUCT LOCK: exactly ONE unit in ONE color; only the camera viewpoint is different, the product itself is rigid, never mutated, never mirrored, never extended; the hidden sides are shown only as plausible continuation of the visible geometry and no new part is invented. " +
      "ISOLATION: standalone isolated product only, nothing touching or passing through the product, zero sticks, zero rods, zero springs, zero hands, zero demonstration objects, completely untouched static rigid product. " +
      "exact original product geometry, zero extra handles, zero mutated parts, no duplicate legs, no warped wheel, rigid solid object. " +
      "100% solid locked rigid product, zero mechanical movement, wheel completely frozen, no spinning dial, no opening handle, no moving parts. ORIENTATION: never mirror or flip the image horizontally; any marking that exists on the reference keeps its correct reading orientation and none is invented. " +
      "No text, logos, watermarks, hands or people.",
      2800,
      { appendShield: false }
    );
  }
  // v140: Keyframe B = enquadramento focado nos detalhes funcionais / acabamento, MESMO cenário 3D, mesma peça (sem inventar texto/números)
  if (role === "kf_scene_detail") {
    const detailText = cleanInlineText(opts.macroDetail || "", 120) || "the functional head, working end, joints and surface finish";
    return sanitizeVideoPositivePrompt(
      "Cinematic commercial close-up photograph, vertical portrait: a tighter, closer framing of the exact product from the reference image (" + anchorText + "), focused on its functional details and finish (" + detailText + "), " +
      "HOLLYWOOD BLOCKBUSTER LOOK FROM THE FIRST FRAME: a deep dark luxurious environment (black glossy stone or dark polished surface), volumetric cinema lighting with a golden/amber or cold blue rim light against the deep dark background, subtle atmospheric dust particles in real depth, real specular reflections on acrylic and metal, anamorphic lens bokeh with a very shallow depth of field — everything physically integrated in the scene, no overlays, no glow outlines, no light streaks crossing the product — NEVER a white, washed-out, flat or empty bright backdrop. Preserve 100% of the pixels, the exact geometry and the transparency of every clear/acrylic part of the reference. " +
      "shot in the SAME real 3D environment: " + dirScene + ", softly blurred with shallow depth of field and creamy bokeh. " +
      "The functional part is razor-sharp and centered in the middle 20%-80% vertical safe zone; the product stays perfectly still and stable, lit by sophisticated studio lighting with soft reflections and a cinematic rim light that traces the edges and finish. " +
      styleLine + "ABSOLUTE GEOMETRIC FIDELITY TO THE REFERENCE: preserve EVERY front component exactly as in the reference image — selector wheels, dials, buttons, knobs, protrusions, gears, cutting edges and transparent or translucent parts — never remove, smooth over, merge, hide or simplify any component, and the same number of parts must be visible as in the reference. " +
      "PRODUCT LOCK: exactly ONE unit in ONE color; keep 100% identical geometry, shape, proportions, colors, materials and the exact component count of the reference image, in EXACTLY the SAME orientation, silhouette and proportions as the reference; zero invented parts, stands or supports; COMPLETELY CLEAN SMOOTH SURFACE: zero stamped codes, no gibberish characters, no letters or scribbles on the surface, and a consistent transparent acrylic cover that keeps the same exact shape. " +
      "CAMERA (Keyframe 3 — closed diagonal shot from above): a closer lateral view of the SAME product pose — the camera takes a closed diagonal viewpoint from above (about 30-35 degrees elevated and 25-30 degrees to the side), clearly different from Keyframe 1, staying entirely within the face already visible in the reference, with a longer focal length that highlights the side relief of the wheel, the blade and the ergonomic curve; the product itself is never rotated, turned, mirrored or opposite-side redrawn and its hidden back side is never invented, nothing is added or fused — exactly the original number of handles and legs, the selector wheel with all of its original symmetric points, the pin and the transparent cap intact. " +
      "ISOLATION: standalone isolated product only, nothing touching or passing through the product, zero sticks, zero rods, zero hands, zero demonstration objects, completely untouched static rigid product. " +
      "exact original product geometry, zero extra handles, zero mutated parts, no duplicate legs, no warped wheel, rigid solid object. " +
      "100% solid locked rigid product, zero mechanical movement, wheel completely frozen, no spinning dial, no opening handle, no moving parts. ORIENTATION: never mirror or flip the image horizontally; any marking that exists on the reference keeps its correct reading orientation and none is invented. " +
      "No logos, watermarks, hands or people.",
      2800,
      { appendShield: false }
    );
  }
  return sanitizeVideoPositivePrompt(
    env +
    `Single full-frame vertical portrait commercial photograph. SINGLE-VARIATION LOCK: render STRICTLY ONE (1) single product unit in ONE (1) single primary color/variation ONLY — if the input shows multiple units, kits, sizes, or color variants side by side, isolate ONLY the single primary hero unit and completely remove all secondary units or color variations. PRODUCT FIDELITY: preserve 100% identical geometry, shape, colors, materials, buttons, and visible details of the exact same ${anchorText} from this reference PNG; zero invented parts, zero extra accessories, zero shape distortion. ` +
    postureInstruction + " " +
    "LOCKS: 100% faithful to input product geometry, exact component count, strictly NO horizontal flip, NO mirrored framing, NO left-right chirality swap, NO incoherent disassembly, NO detached sub-parts, NO extra handles, NO extra legs, NO third leg, NO duplicated parts, NO mutated structure, rigid solid object, no morphing, stationary product that NEVER spins or rotates like a top (only the camera moves), no invented stands; product resting solidly on flat tabletop or held firmly in human hand, natural gravity, no vertical balancing on thin tip, no floating, consistent environment across all cuts; flat solid unbroken surface, NEVER holes, slots, cavities or sockets in the surface; crisp sharp focus, NO heavy motion blur, NO smeared transitions, no halo or outline around the product. ZERO INVENTED SUPPORTS: no stand, pedestal, holder, riser, easel, floating prop or packaging. " +
    "Camera setup — " + view + ". " + framingRule + " Natural neutral commercial studio lighting only.",
    2100
  );
}

// Passo D: câmera cinematográfica limpa + foco nítido + alternância repouso estável & demonstração ergonômica natural
const VEO_CAMERA_MOVES = [
  "Single full-frame vertical portrait cinema shot: smooth sweeping studio orbit gliding effortlessly around the exact product resting flat horizontally on the clean tabletop surface, paired with controlled punch zooms onto key product features and clean crisp straight cuts every 1.5 seconds, razor-sharp focus, NO heavy motion blur",
  "Single full-frame vertical portrait cinema shot: controlled dynamic dolly push-in and low-angle heroic studio sweep across the clean tabletop set with razor-sharp focus on product details, authentic material texture, and grounded contact shadow, NO heavy motion blur",
  "Single full-frame vertical portrait cinema shot: clean crisp straight cuts every 1.5 seconds cycling medium resting hero view, natural human hand ergonomic practical demonstration, macro structural detail pass, and elevated overhead view with spotless neutral lighting",
  "Single full-frame vertical portrait cinema shot: smooth stabilized lateral tracking glide transitioning via clean crisp straight cuts into controlled punch zooms on real craftsmanship textures and final stable hero framing with razor-sharp optical focus"
];
const MACRO_100MM_LENS_VARIATIONS = [
  "macro prime close-up lens gliding across authentic surface texture, matte and metallic finish, buttons, and bevels with razor-sharp optical clarity",
  "50mm commercial prime three-quarter lateral tracking revealing full uncropped geometry resting flat on the clean niche surface",
  "overhead flat-lay perspective cutting cleanly into side profile view while preserving exact product proportions and crisp contact shadow",
  "35mm front wide establishing shot cutting cleanly into controlled punch zoom on structural craftsmanship and real tactile details",
  "smooth sweeping studio camera orbit showcasing authentic 3D build quality with soft creamy depth-of-field bokeh and zero colored halo",
];
const CINEMA_LIGHT_SWEEPS = [
  "large diffused overhead commercial studio softbox wrapping satin gradients cleanly over authentic surfaces with gentle directional side sculpting light and realistic grounded contact shadow",
  "soft overcast natural architectural skylight with zero harsh shadows, true-to-life color fidelity, and subtle ambient occlusion directly under the grounded base",
  "neutral frontal commercial key light paired with clean directional side sculpting light and natural specular roll-off on real materials over textured stone or marble",
  "warm diffused natural window daylight (~3200K-4500K) with creamy circular background bokeh and crisp authentic surface texture without artificial color cast",
  "flagship balanced neutral HDR studio illumination preserving true product colors and matte-metallic contrast cleanly with grounded contact shadow and zero haze",
];
// ============================================================================
// v134 — MOTOR LIMPO DUAL VEO 3.1 FAST: 2 clipes de 4s em paralelo (fal-ai/veo3.1/fast/image-to-video) + compositor de 10s com 3 cortes secos reais.
// v137: Shot 1 = push-in com produto inteiro | Shot 2 = glide/órbita leve nos detalhes. Produto RÍGIDO, estável e flutuando limpo em estúdio 3D em ambos; só a câmera se move.
// Substitui toda a lógica antiga (mapa de direção por papel, órbita, prompts de 6 blocos por papel de ângulo).
// ============================================================================
const DUAL_CLIP_SECONDS = 5; // Kling 2.5 Turbo Pro = 5s; no fallback Veo o clipe sai com 4s (o compositor usa frações do clipe real)
const DUAL_VEO_FALLBACK_SECONDS = 4;
const MECH_NEG = "spinning wheel, rotating dial, turning dial, wheel turning by itself, moving selector wheel, rotating knob, opening handle, handle opening, folding parts, articulating parts, moving parts, mechanical movement, glowing outline, neon outline, yellow outline, outline glow, white horizontal light streak across the product, horizontal light beam across the product, lens flare line across the product, white washed background, overexposed white background, flat white backdrop";
const KLING25_NEGATIVE_PROMPT = "stick, rod, wand, white rod, pole, nail, finger, hands, hand, tool touching the product, demonstration object, object passing through the product, extra handles, extra handle, fused handle, mutated parts, duplicate legs, third leg, warped wheel, deformed selector wheel, spinning like a top, product spinning on its axis, excessive zoom, extreme zoom cropping the product, product cut off by the frame, cropped tip, invented text, invented numbers, gibberish markings, falling over, tipping, bending, melting plastic, deformed blade, deformed geometry, flipped, mirrored, spinning, rotating object, 360 degree rotation, turntable, self-rotation, opening and closing handle, moving parts, articulating lever, folding mechanism, plain white background, empty gray background, text, watermark";
const DUAL_VEO_NEGATIVE_PROMPT =
  "stick, rod, wand, white rod, pole, nail, finger, hands, hand, tool touching the product, demonstration object, object passing through the product, extra handles, extra handle, fused handle, mutated parts, duplicate legs, third leg, warped wheel, deformed selector wheel, spinning like a top, excessive zoom, extreme zoom cropping the product, product cut off by the frame, cropped tip, invented text, invented numbers, text, letters, numbers, glyphs, gibberish, logo, watermark, subtitles, captions, hands, fingers, people, morphing, deformation, warping, melting, extra parts, duplicated parts, missing parts, spinning, rotating product, 360 degree rotation, turntable, self-rotation, opening and closing handle, moving parts, articulating lever, mirrored flip, cross-dissolve, fade, double exposure, ghosting, motion blur, black background, transparent background, plain white background, empty gray background, camera shake, zoom blur";

// v138: prompts CURTOS (<= DUAL_PROMPT_MAX chars, nunca cortados no meio da frase), fiéis ao keyframe e com o CENÁRIO 3D REAL do nicho/universo escolhido.
// O produto fica 100% rígido/estático (zero giro 360°, zero articulação fantasma); só a câmera se move.
const DUAL_PROMPT_MAX = 1500; // v140: leads de 2 cenas por clipe são maiores; ainda bem abaixo do teto de 2500 do Kling, sem cortes no meio da frase
// Corta em limite de cláusula (vírgula/ponto e vírgula/ponto), nunca no meio de uma palavra.
function cutAtClause(text, max) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const head = s.slice(0, max);
  const cl = Math.max(head.lastIndexOf(","), head.lastIndexOf(";"), head.lastIndexOf("."));
  if (cl > max * 0.4) return head.slice(0, cl).trim();
  const sp = head.lastIndexOf(" ");
  return (sp > 0 ? head.slice(0, sp) : head).trim();
}
// v141: o Kling NÃO pode ver palavras de rotação nos prompts positivos (faz o produto girar como pião): só movimento linear de câmera.
const ROTATION_WORD_RX = /\b(orbit\w*|arcs?|arcing|360\w*|rotat\w*|turn\w*|angles?|spin\w*|swirl\w*|revolv\w*|twirl\w*|pivot\w*|circl\w*)\b/gi;
function stripRotationWords(text) {
  return String(text || "").replace(ROTATION_WORD_RX, "").replace(/\s{2,}/g, " ").replace(/\s+([,.;])/g, "$1").trim();
}
// Remove FRASES inteiras que citem rotação (correções de auditoria/pilares), preservando o resto.
function dropRotationSentences(text) {
  return String(text || "").split(/(?<=[.!?])\s+/).filter((x) => x && !new RegExp(ROTATION_WORD_RX.source, "i").test(x)).join(" ").trim();
}
function buildCleanDualVeoClips(d = {}, fixPillars = []) {
  const out = buildCleanDualVeoClipsCore(d, fixPillars);
  try {
    const txt = `${(d && d.productName) || ""} ${(d && d.visualDescription) || ""} ${(d && d.identity) || ""}`;
    const APP = typeof (d && d.apparelProduct) === "boolean" ? d.apparelProduct : isApparelText(txt);
    const UT = typeof (d && d.utilityProduct) === "boolean" ? d.utilityProduct : isUtilityText(txt);
    const shot1 = out.shots && out.shots[0];
    if (shot1 && !APP && !UT && isGroundedProduct(txt)) {
      const subj = stripRotationWords(cleanInlineText((d && d.identity) || (d && d.productName), 150)) || "the exact product from the keyframe";
      const bpG = conversionBlueprintFor(txt);
      const lead = (bpG && bpG.key === "suplemento") ? RIGHT_CLIP_TXT_G + "SHOT 1 — The star's entrance, ZERO hands: the isolated complete tub (" + subj + ") stands rigid on a dark brushed-steel circular platform in a luxurious industrial gym, deep black #080808 and industrial graphite #25282D, intense red #D50924 and white spotlights, discreet low ground smoke and subtle luminous particles, volumetric lighting and realistic metallic reflections; the camera starts in extreme macro on the metallic letters of the packaging and opens in a smooth dolly-out revealing the front label 100% sharp and readable; the product never spins and never turns its back, photorealistic big-budget sports commercial, never cartoon or plastic 3D." : RIGHT_CLIP_TXT_G + "Camera: smooth gentle commercial push-in with at most 15 degrees of total camera movement, never an orbital sweep. SHOT 1 — Grounded studio: the complete assembled product (" + subj + ") rests firmly and stably on " + groundedSurfaceFor(txt) + ", obeying gravity, fully visible, rigid, with its original silhouette unchanged, nothing floating, no extra handles or nozzles, product and set completely still while only the camera pushes in softly with crisp focus and soft rim light. " + (d && d.styleVisual ? "Look and mood: " + stripRotationWords(cleanInlineText(d.styleVisual, 130)) + "." : "");
      shot1.prompt = lead.replace(/\s{2,}/g, " ").trim().slice(0, 1450);
      shot1.klingNegative = (GROUND_NEG.slice(2) + ", " + (shot1.klingNegative || "")).slice(0, 1600);
      shot1.veoNegative = (GROUND_NEG.slice(2) + ", " + (shot1.veoNegative || "")).slice(0, 1600);
    }
    const SUPP = !APP && isSportSuppText(txt);
    if (SUPP && out.shots && out.shots[0] && out.shots[1]) { // v178: no máximo 2 clipes fal.ai; ambos de atletas, zero produto
      out.shots[0].prompt = SPORT_CLIP1.slice(0, 1900);
      out.shots[1].prompt = SPORT_CLIP2.slice(0, 1900);
      [out.shots[0], out.shots[1]].forEach((sh) => { sh.klingNegative = (SPORT_NEG.slice(2) + ", " + (sh.klingNegative || "")).slice(0, 1600); sh.veoNegative = (SPORT_NEG.slice(2) + ", " + (sh.veoNegative || "")).slice(0, 1600); });
    }
    if (!APP && !SUPP && out.shots && out.shots[0] && out.shots[1]) { // v185: demais nichos — 3 sub-planos por clipe (6 distintos), luz/enquadramento/câmera variados, sempre só 2 clipes
      const TRI_A = " THREE HARD-CUT SUB-SHOTS inside this clip (the exact same rigid product, never changing shape): (1) wide hero framing, cool neutral key light, slow push-in; (2) low three-quarter side angle, warm amber rim light, gentle lateral camera slide; (3) diagonal close detail, soft diffused light, shallow depth of field. Vary light color and framing per sub-shot, no uniform color wash.";
      const TRI_B = " THREE HARD-CUT SUB-SHOTS inside this clip (the exact same rigid product, never changing shape): (4) extreme macro on a real material or functional detail, shallow depth of field; (5) real use by a natural five-finger hand in a distinct, different environment, stabilized dynamic camera; (6) closing hero pull-back with a different light tint and background tone. Vary light and camera per sub-shot, no uniform color wash.";
      out.shots[0].prompt = (String(out.shots[0].prompt || "") + TRI_A).slice(0, 1900);
      out.shots[1].prompt = (String(out.shots[1].prompt || "") + TRI_B).slice(0, 1900);
    }
    const LABELED = isLabeledProduct(txt, d && d.hasText, APP);
    if (LABELED) { // v176: trava da frente do rótulo + sem órbita/giro nos clipes de potes, frascos e produtos com rótulo
      const L = " " + LABEL_RULE.trim();
      (out.shots || []).forEach((sh) => {
        let p = String(sh.prompt || "")
          .replace(/Camera: fast dynamic commercial dolly-in[^.]*\./i, "Camera: smooth gentle commercial push-in with at most 15 degrees of camera movement, never an orbital sweep, never a 360 turn.")
          .replace(/three-quarter view facing LEFT showing the opposite side\./i, "camera on the left side, product turned at most 15 degrees, front label facing the camera.");
        if (p.length + L.length > 2480) { p = p.slice(0, 2480 - L.length); const k = p.lastIndexOf(". "); if (k > 600) p = p.slice(0, k + 1); }
        sh.prompt = p + L;
        sh.klingNegative = (LABEL_NEG.slice(2) + ", " + (sh.klingNegative || "")).slice(0, 1600);
        sh.veoNegative = (LABEL_NEG.slice(2) + ", " + (sh.veoNegative || "")).slice(0, 1600);
      });
    }
    if (!SUPP && (!d || (d.hasText !== true && !LABELED))) {
      const U = " " + UNBRANDED_RULE.trim();
      (out.shots || []).forEach((sh) => {
        let p = String(sh.prompt || "");
        if (p.length + U.length > 2480) { p = p.slice(0, 2480 - U.length); const k = p.lastIndexOf(". "); if (k > 600) p = p.slice(0, k + 1); }
        sh.prompt = p + U;
        sh.klingNegative = (UNBRANDED_NEG.slice(2) + ", " + (sh.klingNegative || "")).slice(0, 1600);
        sh.veoNegative = (UNBRANDED_NEG.slice(2) + ", " + (sh.veoNegative || "")).slice(0, 1600);
      });
      out.negativePrompt = (UNBRANDED_NEG.slice(2) + ", " + String(out.negativePrompt || "")).slice(0, 1600);
      out.klingNegativePrompt = (UNBRANDED_NEG.slice(2) + ", " + String(out.klingNegativePrompt || "")).slice(0, 1600);
    }
  } catch (e) { /* mantém clipes do core */ }
  return out;
}
const RIGHT_CLIP_TXT_G = "Clip 1 angle: front or slightly three-quarter facing RIGHT. ";
function buildCleanDualVeoClipsCore(d = {}, fixPillars = []) {
  const fixList = (Array.isArray(fixPillars) ? fixPillars : []).filter((k, i, a) => VEO_PILLAR_FIXES[k] && a.indexOf(k) === i).map((k) => dropRotationSentences(VEO_PILLAR_FIXES[k]).split(/(?<=[.!?])\s+/).filter((x) => !/\b(hands?|fingers?|thumb)\b/i.test(x)).join(" ").trim()).filter(Boolean);
  const nicheKey = (d && d.nicheKey && CENARIOS_NICHO[d.nicheKey]) ? d.nicheKey : "universal";
  const nicheCfg = CENARIOS_NICHO[nicheKey] || CENARIOS_NICHO.universal;
  const LARGE = typeof (d && d.largeProduct) === "boolean" ? d.largeProduct : isLargeProductText(`${(d && d.productName) || ""} ${(d && d.visualDescription) || ""} ${(d && d.identity) || ""}`);
  const v = (d && d.variation) || {};
  const forbiddenEnv = (NICHE_FORBIDDEN_ENV && NICHE_FORBIDDEN_ENV[nicheKey]) || "";
  const perfil = extrairPerfilDinamicoProduto({
    nomeProduto: (d && d.productName) || (d && d.nicheText) || "",
    detalhesProduto: (d && d.visualDescription) || (d && d.identity) || "",
    detalheMacro: (d && d.macroDetail) || "",
    publicoInformado: (d && d.audience) || "",
    nichoForcado: nicheKey,
  });
  const subject = stripRotationWords(cleanInlineText(d && d.identity, 150) || cleanInlineText(d && d.productName, 80) || "the exact product from the reference image") || "the exact product from the reference image";
  const details = cutAtClause(
    [cleanInlineText(d && d.macroDetail, 120), Array.isArray(d && d.details) ? d.details.filter(Boolean).slice(0, 3).join(", ") : "", perfil.materiaisTexto].filter(Boolean).join("; "),
    130
  ) || "surface texture and finish";
  const detailsSafe = stripRotationWords(details) || "surface texture and finish";
  // CENÁRIO 3D REAL: universo escolhido (lockedEnvironment) → cenário do diretor → variação por semente → cenário do nicho
  const sceneRaw = [d && d.lockedEnvironment, d && d.cenario, v.cenario, nicheCfg.cenarios && nicheCfg.cenarios[0]].map((x) => cleanInlineText(x, 400)).find(Boolean) || "a sophisticated commercial studio set";
  const scene = cutAtClause(stripRotationWords(sceneRaw), 240);
  const precision = (d && d.precision) || perfil.precisao ? " Never simulate cutting or bending." : "";
  const setLine = "Cinematic commercial set: " + scene + ", sophisticated studio lighting with soft reflections and a softly blurred bokeh background; never a plain white or gray empty backdrop.";
  const rigid = "The product is a rigid, structurally locked object (it may float or turn smoothly as ONE whole body, but no component ever moves relative to the rest): identical shape, color and every original part including every front component (selector wheel, buttons, protrusions, transparent parts) kept visible and unchanged, no part of it moves on its own; standalone isolated product only, nothing touching or passing through the product, zero sticks, zero rods, zero hands, zero demonstration objects, completely untouched static rigid product; only the camera moves, in a straight line. Exact original product geometry, zero extra handles, zero mutated parts, no duplicate legs, no warped wheel, rigid solid object." + precision;
  const clean = "No text, logos or watermarks.";
  // Extras (correções de auditoria / ambientes proibidos) entram SOMENTE inteiros e só se couberem; nunca são cortados no meio da frase.
  const fit = (lead, allowHand) => {
    const join = (parts) => parts.join(" ").replace(/\s{2,}/g, " ").trim();
    let parts = [lead, setLine, allowHand ? rigid.replace("zero hands, ", "") : rigid, clean];
    const extras = [...fixList, forbiddenEnv && forbiddenEnv.length <= 80 ? "Exclude: " + forbiddenEnv + "." : ""].filter(Boolean);
    for (const ex of extras) {
      if (join([...parts, ex]).length <= DUAL_PROMPT_MAX) parts = [...parts, ex];
    }
    return join(parts);
  };
  const fitFree = (lead) => {
    const join = (parts) => parts.join(" ").replace(/\s{2,}/g, " ").trim();
    let parts = [lead, "Rigid product: identical shape, color and label, every part unchanged, never mirrored.", clean];
    const extras = [...fixList, forbiddenEnv && forbiddenEnv.length <= 80 ? "Exclude: " + forbiddenEnv + "." : ""].filter(Boolean);
    for (const ex of extras) { if (join([...parts, ex]).length <= DUAL_PROMPT_MAX) parts = [...parts, ex]; }
    return join(parts);
  };
  // v140: 4 CENAS REAIS em 10s (2 clipes de 5s, cada um fatiado em 2 cortes de 2,5s).
  // Clipe A (Keyframe A, plano aberto): Cena 1 (0–2,5s) push-in suave até o produto inteiro | Cena 4 (7,5–10s) hero final estável com leve zoom-out revelando produto + cenário.
  // Clipe B (Keyframe B, detalhes): Cena 2 (2,5–5s) close-up na cabeça funcional/detalhes com micro-movimento lateral | Cena 3 (5–7,5s) plano médio diagonal suave (arco <=15°).
  // v141: SOMENTE movimento linear de câmera (sem orbit/arc/360/rotate/turn/angles) — produto travado, nunca gira.
  const shot1Lead = "SHOT 1 — Dark cinematic studio: the background and set stay rock-steady and perfectly still with real depth of field, " + (LARGE ? "the camera keeps a wider distance so the product fills only about 52-58% of the frame height with lots of visible scenery around it, and " : "while ") + "the product " + subject + (LARGE ? " keeps its natural upright vertical axis stable (never leaning, tilted or toppling sideways like falling in the air) and starts" : " starts") + " in a 3/4 front view and floats in mid-air, turning smoothly to the RIGHT by about +18 degrees around its vertical axis (never more than 20) to reveal a little of its right side and natural curvature, with a dynamic specular reflection sweeping across the glass and finish as it turns, never reaching a 90 degree side view or an edge-on thin profile, fluid and independent of the background, with a slow gentle zoom-in toward the finish; the product is 100% rigid and keeps its exact shape, wheel completely frozen, no spinning dial, no opening handle, no moving parts.";
  const shot2Lead = "SHOT B — Locked static product, gentle horizontal camera slide left to right: close on the details of " + subject + " (" + detailsSafe + "), the camera glides in one continuous straight sideways move, shifting only slightly toward one side while staying on the face of the product that is already visible, across the functional part, the wheel, the blade and the ergonomic curve, while the product stays completely still, sharp and exact, with no invented text or numbers on its surface.";
  // v143: Clipe A recebe a MESMA trava física do Clipe B + negativos explícitos contra giro e cabo/partes abrindo sozinhos
  const CLIP_A_EXTRA_NEG = ", fast spinning, spinning like a top, endless rotation, 360 degree rotation, product tumbling, product falling over, open handle, handle opening by itself, moving parts, opening and closing handle, shaking background, shaking scene, handheld camera shake, jittery camera";
  const styleVis = d && d.styleVisual ? stripRotationWords(cleanInlineText(d.styleVisual, 130)) : "";
  const styleTail = styleVis ? " Look and mood: " + styleVis + "." : "";
  const DRIFT_TAIL = " The background never shakes or drifts: only the product moves, smoothly and independently, as one rigid body.";
  const RIGID_LOCK = "100% rigid product, zero shape deformation, zero mechanical movement, zero external objects; the set stays rock-steady; never mirrored or flipped, any marking keeps its correct reading orientation. ";
  const CAM1_TXT = "Camera: fast dynamic commercial dolly-in and 45-degree orbital camera sweep around the product, dramatic studio rim lighting, high-contrast reflections, crisp focus, continuous motion the whole clip, never static. ";
  const CAM2_TXT = "Camera: dynamic handheld-stabilized commercial tracking shot from the opposite left angle, fast smooth push-in showing real-world use, continuous motion, never static. ";
  const RIGHT_CLIP_TXT = "Clip 1 angle: front or slightly three-quarter facing RIGHT. ";
  const LEFT_CLIP_TXT = "Clip 2 angle: camera positioned on the opposite left side, subject angled toward the left of the frame, three-quarter view facing LEFT showing the opposite side. ";
  const TURN_RIGHT_NEG = ", turn right, turning right, facing right, rotating to the right";
  const shot1 = { key: "shot1_wide_pushin_hero", role: "push_in_full", imageRole: "frontal", seconds: DUAL_CLIP_SECONDS, prompt: fit(RIGHT_CLIP_TXT + CAM1_TXT + RIGID_LOCK + shot1Lead + DRIFT_TAIL + styleTail), klingNegative: (KLING25_NEGATIVE_PROMPT + CLIP_A_EXTRA_NEG).slice(0, 1600), veoNegative: DUAL_VEO_NEGATIVE_PROMPT + CLIP_A_EXTRA_NEG };
  const shot2 = { key: "shot2_detail_arc", role: "arc_detail", imageRole: "frontal", seconds: DUAL_CLIP_SECONDS, prompt: fit(shot2Lead) };
  // v148: 3 clipes (KF1 aberto, KF2 médio alternativo, KF3 macro) — produto rígido/imóvel, só câmera suave
  const shotMidLead = "SHOT MID — Locked static product, medium shot, gentle horizontal camera slide left to right: " + subject + " is 100% rigid and frozen in space, completely still, every part fixed, the entire product fully visible, the camera glides in one smooth straight sideways move with a very slight push-in, natural studio bokeh behind, no part opens, moves or changes.";
  const shotMacroLead = "SHOT 3 — Macro close-up from a different upper diagonal viewpoint: the background stays firm and steady with creamy bokeh while the product " + subject + " (" + detailsSafe + ") tilts and turns slightly and smoothly, revealing the gloss of the acrylic and the finish, with a slow gentle zoom-in; rigid product with a smooth clean surface exactly as in the reference, completely clean smooth surface, zero engraved text, zero stamped codes, no stamped letters, no gibberish characters, no gibberish markings on the wheel, consistent transparent acrylic cover, wheel completely frozen, no moving parts.";
  const shotMid = { key: "shot3_mid_slide", role: "mid_slide", imageRole: "frontal", seconds: DUAL_CLIP_SECONDS, prompt: fit(RIGID_LOCK + shotMidLead), klingNegative: (KLING25_NEGATIVE_PROMPT + CLIP_A_EXTRA_NEG).slice(0, 1600), veoNegative: (DUAL_VEO_NEGATIVE_PROMPT + CLIP_A_EXTRA_NEG).slice(0, 1600) };
  const shotUseLead = "SHOT 2 — Real use: the background environment stays firm and steady with real depth of field; a natural human hand with exactly five fingers holds " + subject + " strictly by the strap or the outer edges from behind (fingers never in front), and gently tilts the wrist by only a few degrees toward the LEFT side (at most 10 degrees, no forced rotation, no finger ever crossing in front of the product), with a soft specular reflection sliding across the glass and finish, keeping the natural curvature and never reaching a 90 degree side view or edge-on flat profile, slow and fluid; the product stays 100% rigid in the grip, wheel completely frozen, no spinning dial, no opening handle, no moving parts, and the front dial/face stays 100% unobstructed and visible: no thumb over the screen/glass, no hand covering the product. The product keeps its true-to-life real-world physical scale relative to the hand and fingers (a wristwatch case is a realistic 42-45mm watch size, cosmetics and bottles are realistic hand-held size), never oversized or giant.";
  const USE_RIGID = "100% rigid product, zero shape deformation, zero mechanical movement, no other external objects; the environment stays rock-steady; never mirrored or flipped, any marking keeps its correct reading orientation. ";
  const stripHands = (n) => String(n || "").replace(/\b(?:fingers?|hands?|people)\b,?\s*/gi, "").replace(/,\s*,/g, ",");
  const USE_NEG_EXTRA = ", extra fingers, six fingers, deformed hand, extra hands, floating hand, product slipping from the hand, face, person" + TURN_RIGHT_NEG;
  const shotUse = { key: "shot2_use_context", role: "use_context", imageRole: "frontal", seconds: DUAL_CLIP_SECONDS, prompt: fit(LEFT_CLIP_TXT + CAM2_TXT + USE_RIGID + shotUseLead + DRIFT_TAIL + styleTail, true), klingNegative: (stripHands(KLING25_NEGATIVE_PROMPT) + CLIP_A_EXTRA_NEG + USE_NEG_EXTRA).slice(0, 1600), veoNegative: (stripHands(DUAL_VEO_NEGATIVE_PROMPT) + CLIP_A_EXTRA_NEG + USE_NEG_EXTRA).slice(0, 1600) };
  { const BPC = conversionBlueprintFor(`${(d && d.productName) || ""} ${(d && d.visualDescription) || ""}`); if (BPC && !isUtilityText(`${(d && d.productName) || ""} ${(d && d.visualDescription) || ""}`)) shotUse.prompt = fitFree(LEFT_CLIP_TXT + CAM2_TXT + USE_RIGID + "SHOT 2 — Real use: " + BPC.clip2 + ", the exact product from the keyframe shown fully, never mirrored, nothing else invented." + DRIFT_TAIL + styleTail); }
  const shotMacro = { key: "shot4_macro_push", role: "macro_push", imageRole: "frontal", seconds: DUAL_CLIP_SECONDS, prompt: fit(RIGID_LOCK + shotMacroLead + DRIFT_TAIL + styleTail), klingNegative: (KLING25_NEGATIVE_PROMPT + CLIP_A_EXTRA_NEG).slice(0, 1600), veoNegative: (DUAL_VEO_NEGATIVE_PROMPT + CLIP_A_EXTRA_NEG).slice(0, 1600) };
  // v166: vestuário → clipes com modelo real UGC (movimento natural da modelo, câmera suave); demais nichos inalterados
  const APPAREL = typeof (d && d.apparelProduct) === "boolean" ? d.apparelProduct : isApparelText(`${(d && d.productName) || ""} ${(d && d.visualDescription) || ""}`);
  if (APPAREL) {
    const FOOTWEAR = typeof (d && d.footwearProduct) === "boolean" ? d.footwearProduct : isFootwearText(`${(d && d.productName) || ""} ${(d && d.visualDescription) || ""}`);
    const FITNESS = isFitnessWearText(`${(d && d.productName) || ""} ${(d && d.visualDescription) || ""}`);
    const MODEL = pickApparelModel(d && d.modelProfileIdx, (d && d.productName) || "");
    const UGC_LOCK = "A real authentic UGC creator model (" + MODEL + ") wears the exact garment from the keyframe (same color, cut and details, no logos or text). " + TWO_POSE_RULE + (FITNESS ? FIT_SNUG + FABRIC_ACTIVE : FABRIC_GENERIC) + UGC_ACTION_RULE + "Natural motion, perfect anatomy, garment always visible, never a mannequin or floating garment, never a bedroom or home. ";
    const UGC_NEG = ", mannequin, invisible body, floating garment, empty clothes in the air, disembodied hand, hand holding clothes without a body, extra limbs, extra fingers, deformed face, deformed body, changed garment color, garment morphing, fabric melting, extra clothing layers, rubber, latex, leather, vinyl, wet glossy shine, shiny plastic fabric, looking at the camera, staring at the lens, bedroom, bed, home interior, text, logos, mirrored, flipped horizontally" + TURN_RIGHT_NEG;
    shot1.prompt = fitFree(RIGHT_CLIP_TXT + CAM1_TXT + UGC_LOCK + "SHOT 1 — Gym mirror UGC: modern gym locker-room or fitness studio with a wide mirror, professional fitness lighting and blurred machines behind; the model stretches lightly or adjusts the waistband while looking at her reflection, steady background." + DRIFT_TAIL + styleTail);
    shotUse.prompt = fitFree(LEFT_CLIP_TXT + CAM2_TXT + UGC_LOCK + (FOOTWEAR ? "SHOT 2 — Footwear run: medium-low framing from the waist or knees down, the model walks or jogs lightly along a sunny park path or running track, the footwear stays razor-sharp inside the 30%-75% vertical zone, never a floating shoe." : "SHOT 2 — Outdoor workout: she jogs lightly or trains in a sunny park, track or outdoor gym area looking ahead, medium-full framing showing the fit of the fabric, sunlight, soft bokeh.") + DRIFT_TAIL + styleTail);
    shotMacro.prompt = fitFree(UGC_LOCK + "SHOT 3 — Fabric detail: smooth slow push-in on the garment worn by the model during light exercise, showing the real matte texture, stitching and snug fit of the fabric, shallow depth of field, steady background, the model stays natural and never looks at the lens." + DRIFT_TAIL + styleTail);
    [shot1, shotUse, shotMacro].forEach((sh) => { sh.klingNegative = ((sh.klingNegative || KLING25_NEGATIVE_PROMPT) + UGC_NEG).slice(0, 1600); sh.veoNegative = ((sh.veoNegative || DUAL_VEO_NEGATIVE_PROMPT) + UGC_NEG).slice(0, 1600); });
    return { clipSeconds: DUAL_CLIP_SECONDS, negativePrompt: (DUAL_VEO_NEGATIVE_PROMPT + UGC_NEG).slice(0, 1600), klingNegativePrompt: (KLING25_NEGATIVE_PROMPT + UGC_NEG).slice(0, 1600), shots: [shot1, shotUse, shotMacro], legacyShots: [shot1, shot2] };
  }
  // v168: utilidades portáteis → Clipe 1 bancada real (direita) / Clipe 2 mulher interagindo (esquerda)
  const UTILITY = !APPAREL && (typeof (d && d.utilityProduct) === "boolean" ? d.utilityProduct : isUtilityText(`${(d && d.productName) || ""} ${(d && d.visualDescription) || ""}`));
  if (UTILITY) {
    const usc = utilitySceneFor(`${(d && d.productName) || ""} ${(d && d.identity) || ""}`);
    const U_DRINK = (conversionBlueprintFor(`${(d && d.productName) || ""} ${(d && d.identity) || ""}`) || {}).key === "bebidas";
    const U_LOCK = UTIL_FIDELITY + UTIL_SOLID + "Rigid product, identical shape, color, buttons and label from the keyframe, never mirrored. ";
    const U_NEG = ", open lid, lid removed, removed lid, loose lid, detached parts, disassembled product, opened product, separate pieces, exploded view, invented parts, generic white bottle, redesigned product, knife, knives, cutting board, chopping fruit, kitchen tools, extra objects, mannequin, extra fingers, deformed hand, changed product color, product morphing, text, logos, mirrored, flipped horizontally";
    const U_NEG_HAND = ", face, woman looking at the camera, staring at the lens, hand covering the label, hand covering the product, home video, slow amateur video";
    shot1.prompt = fitFree(RIGHT_CLIP_TXT + CAM1_TXT + U_LOCK + "SHOT 1 — Hollywood macro studio: the exact product stands perfectly still on " + usc.counter + ", the camera moves and the product stays frozen, no hands, no people, razor-sharp macro detail, rich contrast." + DRIFT_TAIL + styleTail);
    shotUse.prompt = fitFree(LEFT_CLIP_TXT + CAM2_TXT + U_LOCK + "SHOT 2 — Elegant lifestyle: only a feminine hand with a natural manicure holds the exact product by its body or base in " + usc.hand + ", no face, nobody looking at the lens, the hand never covering the label, " + (U_DRINK ? "a glass beside it with fruits and liquid visibly swirling and mixing in motion (only the drink moves, the product stays rigid and closed)." : "nothing else in the scene.") + DRIFT_TAIL + styleTail);
    shotMacro.prompt = fitFree(U_LOCK + "SHOT 3 — Macro close-up: smooth fast push-in on the finish and detail of the exact product on " + usc.counter + ", shallow depth of field, steady scene, nobody in the frame." + DRIFT_TAIL + styleTail);
    [shot1, shotUse, shotMacro].forEach((sh) => { const extra = U_NEG + (sh === shotUse ? U_NEG_HAND + TURN_RIGHT_NEG : ""); sh.klingNegative = ((sh.klingNegative || KLING25_NEGATIVE_PROMPT) + extra).slice(0, 1600); sh.veoNegative = ((sh.veoNegative || DUAL_VEO_NEGATIVE_PROMPT) + extra).slice(0, 1600); if (U_DRINK && sh === shotUse) { sh.klingNegative = sh.klingNegative.replace(", extra objects", ""); sh.veoNegative = sh.veoNegative.replace(", extra objects", ""); } });
    return { clipSeconds: DUAL_CLIP_SECONDS, negativePrompt: (DUAL_VEO_NEGATIVE_PROMPT + U_NEG).slice(0, 1600), klingNegativePrompt: (KLING25_NEGATIVE_PROMPT + U_NEG).slice(0, 1600), shots: [shot1, shotUse, shotMacro], legacyShots: [shot1, shot2] };
  }
  const relaxSpin = (n) => String(n || "").split(",").map((x) => x.trim()).filter((x) => x && !["spinning", "rotating object", "rotating product", "self-rotation", "turntable", "product spinning on its axis"].includes(x.toLowerCase())).join(", ");
  const FLAT_NEG = (LARGE ? "product tilted sideways, toppling over, falling sideways, leaning 40 degrees, product crowding the frame edges, product too close to camera, " : "") + "edge-on view, flat thin side profile, 90 degree side view, stretched, elongated ruler-like shape, squashed, flattened product, ";
  const HAND_NEG = "thumb over the screen, thumb on the dial, finger covering the dial, fingers over the glass, hand covering the front face, hand covering the product, fingers in front of the product, ";
  [shot1, shotUse, shotMacro].forEach((sh) => { const PRE = (sh === shotUse ? HAND_NEG : "") + FLAT_NEG; sh.klingNegative = (PRE + MECH_NEG + ", engraved text, stamped letters, stamped codes, codes, scribbles, gibberish characters, gibberish markings on the wheel, inconsistent acrylic cover, acrylic cover changing shape, mirrored, flipped horizontally, reversed text, " + relaxSpin(sh.klingNegative || KLING25_NEGATIVE_PROMPT)).slice(0, 1600); sh.veoNegative = (PRE + MECH_NEG + ", engraved text, stamped letters, stamped codes, codes, scribbles, gibberish characters, gibberish markings on the wheel, inconsistent acrylic cover, acrylic cover changing shape, mirrored, flipped horizontally, reversed text, " + relaxSpin(sh.veoNegative || DUAL_VEO_NEGATIVE_PROMPT)).slice(0, 1600); });
  return { clipSeconds: DUAL_CLIP_SECONDS, negativePrompt: (MECH_NEG + ", " + relaxSpin(DUAL_VEO_NEGATIVE_PROMPT)).slice(0, 1600), klingNegativePrompt: (MECH_NEG + ", " + relaxSpin(KLING25_NEGATIVE_PROMPT)).slice(0, 1600), shots: [shot1, shotUse, shotMacro], legacyShots: [shot1, shot2] };
}

// Compat: prompt de 1 tomada (Diretor/fallback) = shot do índice informado (par = Shot 1, ímpar = Shot 2).
function buildVeoSixBlockPrompt(d, shotIdx = 0, shotTotal = 1, fixPillars = []) {
  const dual = buildCleanDualVeoClips(d, fixPillars);
  return dual.shots[Math.max(0, shotIdx | 0) % 3].prompt;
}

const HASHTAG_SPAM_RX = /^(fyp|foryou|foryoupage|viral|viralvideo|parati|followforfollow|f4f|l4l|like4like|trending|explore|comprar|barato|gratis|promocao|promocaorelampago|ultimaunidade|urgente|oferta|fretegratis|desconto|imperdivel|liquidacao|melhorpreco)$/;
// Exatamente 3 hashtags, do MENOR para o MAIOR volume de busca (nicho → categoria → ampla). Sem spam/promessas.
function finalThreeHashtags(list, productName = "") {
  const norm = (h) => String(h || "").replace(/^#+/, "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9_]/g, "");
  const out = [];
  const push = (h) => {
    const w = norm(h);
    if (w.length < 4 || w.length > 28 || HASHTAG_SPAM_RX.test(w) || hasTrademark(w) || out.includes(`#${w}`)) return;
    out.push(`#${w}`);
  };
  (Array.isArray(list) ? list : []).forEach(push);
  const first = norm(String(productName || "").split(/\s+/).find((x) => norm(x).length >= 4) || "");
  if (out.length < 3 && first) push(first);
  ["achadinhostiktok", "tiktokshopbrasil", "tiktokshop"].forEach((h) => { if (out.length < 3) push(h); });
  return out.slice(0, 3);
}

// Texto do kit de venda: sem preço/moeda/promessas absolutas
function cleanKitText(v, max) {
  const t = sanitizeCopyClaims(sanitizeTrademarks(String(v || ""), "pt").text);
  return cutAtBoundary(t.replace(/\s{2,}/g, " "), max);
}

const DIRECTOR_COMPLIANCE_SYSTEM_PROMPT =
  "Você é o Diretor Criativo de Performance e Auditor de Compliance do TikTok Shop seguindo o padrão cinematográfico decupado da NEXORA.AI. " +
  "Analise o produto enviado e retorne ESTRITAMENTE um JSON válido, sem markdown, seguindo estas regras: " +
  "1) Adapte cenário tátil, iluminação comercial de 3 pontos limpos (softbox neutra + luz lateral escultórica + sombra de contato) e demonstração física funcional ao nicho real do produto. " +
  "2) Proibido incluir preços, descontos, marcas externas, promessas médicas/milagrosas, micro-textos inventados em macro ou textos na tela. " +
  "3) Estruture em 6 a 8 cenas distintas (cadência 1.5s–2.0s nas fases Abertura Hero → Leitura 3D Lateral → Macro 100mm → Prova de Uso Real com mão funcional de 5 dedos → Fecho Hero Contínuo sem congelar, produto centralizado na zona segura vertical 20%–80%). " +
  "4) Os prompts visuais em inglês devem exigir fidelidade geométrica absoluta ao PNG de referência, apoio físico estável (proibido flutuar, cair sozinho ou gesto ocioso de mão) e incluir obrigatoriamente: " +
  "'vertical commercial shot, clean straight cut, studio product lighting, photorealistic, locked product geometry, no text, no subtitles, no captions, no watermark, no gibberish, no voiceover'.";

const DIRECTOR_SCENE_MANDATORY_SUFFIX =
  "vertical commercial shot, clean straight cut, studio product lighting, photorealistic, locked product geometry, no text, no subtitles, no captions, no watermark, no gibberish, no voiceover";

function normalizeDirectorScenes(rawScenes, fallbackIdentity, surfaceHint, handHint) {
  const safeId = cleanInlineText(fallbackIdentity, 120) || "exact product from reference PNG";
  const safeSurf = cleanInlineText(surfaceHint, 80) || "clean studio tabletop surface";
  const safeHand = cleanInlineText(handHint, 40) || "clean natural hand";
  const ensureSuffix = (txt) => {
    const cleaned = sanitizeTrademarks(String(txt || ""), "en").text.replace(/\s+/g, " ").trim();
    if (!cleaned) return "";
    return cleaned.toLowerCase().includes("locked product geometry")
      ? cleaned
      : `${cleaned.replace(/[.]+$/, "")}, ${DIRECTOR_SCENE_MANDATORY_SUFFIX}`;
  };
  const valid = (Array.isArray(rawScenes) ? rawScenes : [])
    .map((sc, idx) => {
      const vp = ensureSuffix(sc && (sc.visual_prompt || sc.prompt || sc.description || ""));
      if (!vp) return null;
      const dur = Math.min(2.0, Math.max(1.5, Number(sc?.duration_sec || sc?.duration) || 1.7));
      return {
        scene: idx + 1,
        duration_sec: Number(dur.toFixed(1)),
        camera_move: cleanInlineText(sc?.camera_move || sc?.camera || "punch zoom", 48),
        visual_prompt: vp.slice(0, 420),
      };
    })
    .filter(Boolean)
    .slice(0, 8);
  if (valid.length >= 6) return valid;

  const defaultBeats = [
    { camera_move: "punch zoom", desc: `Medium hero establishing view of ${safeId} resting stably on ${safeSurf} with grounded contact shadow and crisp punch zoom` },
    { camera_move: "macro whip zoom", desc: `Razor-sharp macro close-up of real material texture and contour edges on ${safeId} resting stably on ${safeSurf}` },
    { camera_move: "three-quarter glide", desc: `Elevated three-quarter studio view showcasing exact proportions and finish of ${safeId} resting flat on ${safeSurf}` },
    { camera_move: "ergonomic demo", desc: `Natural ${safeHand} with five realistic fingers demonstrating steady ergonomic grip of ${safeId} without deforming the product` },
    { camera_move: "macro detail pass", desc: `Tight macro detail pass highlighting authentic visible seams and craftsmanship of ${safeId} firmly supported on ${safeSurf}` },
    { camera_move: "hero pull-back", desc: `Stabilized low-angle hero push-in revealing the complete uncropped ${safeId} firmly grounded on ${safeSurf}` },
  ];
  return defaultBeats.map((b, idx) => ({
    scene: idx + 1,
    duration_sec: idx < 2 ? 1.5 : 1.7,
    camera_move: b.camera_move,
    visual_prompt: `${b.desc}, ${DIRECTOR_SCENE_MANDATORY_SUFFIX}`,
  }));
}

async function veoDirector(body, falKey) {
  const img = normalizeSingleImage(body?.image || body?.imageUrl || body?.directorImage, "image/jpeg");
  const nome = stripDemonstratives(sanitizeTrademarks(String(body?.productName || body?.nomeProduto || "").trim(), "pt").text) || "";
  const det = cutAtBoundary(sanitizeTrademarks(String(body?.visualDescription || body?.detalhesProduto || "").trim(), "pt").text, 240);
  const macro = cutAtBoundary(String(body?.macroDetail || body?.detalheMacro || ""), 160);
  const dirNiche = detectarCategoriaProduto(nome, det);
  const dirVar = variacaoPorSemente(String(body?.variationSeed || crypto.randomUUID()), 0, dirNiche);
  const dirPerfil = extrairPerfilDinamicoProduto({ nomeProduto: nome, detalhesProduto: det, detalheMacro: macro, nichoForcado: dirNiche });
  const dirPrecision = ehProdutoDePrecisao(`${nome} ${det} ${macro}`);
  const dirElongated = Boolean(dirPerfil.alongadoOuComCabo || hasElongatedHandleOrGrip(`${nome} ${det} ${macro}`));
  const defaultPosture = dirElongated
    ? "lying flat horizontally on its broad side directly on the clean niche tabletop (NEVER standing upright, NEVER on any acrylic stand, pedestal, or display holder)"
    : "resting firmly on its own real widest stable base directly on the clean niche surface (NEVER on any invented acrylic stand, pedestal, or riser)";
  const fallback = {
    audience: dirPerfil.publico,
    identity: [nome, det].filter(Boolean).join(", "),
    hand: dirPerfil.mao,
    surface: dirVar.apoio || "",
    support_posture: defaultPosture,
    elongatedOrHandled: dirElongated,
    details: macro ? [macro] : [],
    scenes: normalizeDirectorScenes([], [nome, det].filter(Boolean).join(", "), dirVar.apoio, dirPerfil.mao),
  };
  const fb = () => ({ ok: true, fallback: true, fields: fallback, scenes: fallback.scenes, hashtags: finalThreeHashtags([], nome), prompt: buildVeoSixBlockPrompt(fallback, 0, 1) });
  if (!img) return fb();
  const prompt = [
    "Analyze the CLEAN isolated reference product PNG (transparent/white cutout BEFORE scene composition) and return ONLY a single valid JSON object (no markdown, no code fences). SINGLE-VARIATION RULE: if multiple units or color variations appear, isolate and describe STRICTLY ONE (1) single primary unit in ONE (1) single color/variation only:",
    nome ? `Product name (Portuguese): ${nome}.` : "",
    det ? `Known physical description: ${det}.` : "",
    macro ? `Key macro detail: ${macro}.` : "",
    'Required JSON schema: {"audience":"neutral target buyer (do not assume unstated gender), max 10 words","identity":"exact physical description of EVERY visible part from the PNG (color, texture, proportions, finish) INCLUDING the EXACT COUNT of each component (e.g. exactly 2 handles, 3 buttons, 1 wheel), max 65 words, zero invented parts, no brand names","hand":"clean natural hand description matching the product","surface":"realistic flat niche surface where the product rests DIRECTLY with grounded contact shadow — NEVER mention stands, pedestals, acrylic holders, risers, or easels, max 16 words","support_posture":"realistic physical resting posture coherent with this exact product (elongated/handled items MUST lie flat horizontally on their broad side; never propped upright or on an invented stand), max 22 words","details":["4 to 5 REAL visible physical details, each max 8 words"],"scenes":[{"scene":1,"duration_sec":1.5,"camera_move":"punch zoom | whip zoom | macro close-up | three-quarter glide | low-angle push-in | ergonomic demo","visual_prompt":"Rich English commercial scene prompt with distinct angle/framing, locked geometry to the reference PNG, real physical support directly on the surface (ZERO acrylic stands, pedestals, floating, or tipping), ending with: 9:16 vertical commercial shot, clean straight cut, studio product lighting, photorealistic, locked product geometry, no text, no subtitles, no captions, no watermark, no gibberish, no voiceover"}],"hashtags":["exactly 3 Brazilian Portuguese hashtags without spaces, lowest to highest search volume, no spam"],"niche":"one word","caption":"Brazilian Portuguese SEO caption, max 130 chars, no price, no discounts, no medical/miracle promises","pinnedComment":"Brazilian Portuguese pinned comment, max 110 chars, no carrinho laranja, no price"}',
    `Divide scenes into 6 to 8 DISTINCT commercial cuts of 1.5s to 2.0s alternating wide/medium hero, tight macro detail, lateral 45-degree angle, overhead/low-angle, and natural ergonomic presentation so every cut looks visually distinct. Unique creative seed ${String(body?.variationSeed || "").slice(0, 8)} (niche inspiration: ${dirVar.cenario}; caption hook style: ${dirVar.gancho}).`,
    dirPrecision ? "PRECISION PRODUCT: describe only its real visible construction; never any cutting, closing, bending or fitting simulation." : "",
  ].filter(Boolean).join("\n");
  const r = await falSyncFetch(
    "fal-ai/any-llm/vision",
    falKey,
    {
      model: LLM_PRIMARY_MODEL,
      tier: "lite",
      system_prompt: DIRECTOR_COMPLIANCE_SYSTEM_PROMPT,
      image_urls: [img],
      prompt,
      temperature: 0.45,
      max_tokens: 450,
    },
    40000
  );
  const txt = r.ok ? extractTextOutput(r.data) : "";
  const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
  if (!m) return fb();
  try {
    const p = JSON.parse(m[0]);
    const identityClean = String(p.identity || "") || fallback.identity;
    const rawSurface = String(p.surface || "").replace(/\b(?:acrylic|clear|transparent|plastic)?\s*(?:display\s+)?(?:stand|pedestal|riser|holder|easel)\b/gi, "flat surface").trim();
    const surfaceClean = rawSurface || fallback.surface;
    const handClean = String(p.hand || "") || fallback.hand;
    const postureClean = cleanInlineText(String(p.support_posture || ""), 160) || defaultPosture;
    const scenes = normalizeDirectorScenes(p.scenes, identityClean, surfaceClean, handClean);
    const fields = {
      audience: String(p.audience || "") || fallback.audience,
      identity: identityClean,
      hand: handClean,
      surface: surfaceClean,
      support_posture: postureClean,
      elongatedOrHandled: dirElongated || hasElongatedHandleOrGrip(`${identityClean} ${nome} ${det}`),
      details: Array.isArray(p.details) ? p.details.map(String) : fallback.details,
      scenes,
    };
    return {
      ok: true,
      fallback: false,
      model: r.data?.model,
      niche: String(p.niche || dirNiche),
      caption: cleanKitText(p.caption, 130),
      pinnedComment: cleanKitText(p.pinnedComment, 110),
      fields,
      scenes,
      hashtags: finalThreeHashtags(p.hashtags, nome),
      prompt: buildVeoSixBlockPrompt(fields, 0, 1),
    };
  } catch (_) {
    return fb();
  }
}

// ============================================================================
// CAMADA 3 — GATE DE AUTO-AUDITORIA VISUAL (GEMINI VISION) ANTES DE ENTREGAR AO USUÁRIO
// Usa GEMINI_API_KEY diretamente na API oficial do Gemini 2.5 Flash quando configurada no Cloudflare Pages,
// com fallback automático transparente para OpenRouter (google/gemini-2.5-flash) caso GEMINI_API_KEY não esteja presente.
// Avalia os 5 critérios obrigatórios (nota >= 9.5 para aprovação, meta >= 9.8; regera até 2x se reprovar).
// ============================================================================
let GEMINI_API_KEY = "";

async function imageUrlToInlinePart(src) {
  const s = String(src || "").trim();
  if (!s) return null;
  const dm = s.match(/^data:([^;]+);base64,(.+)$/i);
  if (dm) return { inline_data: { mime_type: dm[1], data: dm[2] } };
  if (/^https?:\/\//i.test(s)) {
    try {
      const resp = await fetch(s, { signal: AbortSignal.timeout(12000) });
      if (!resp.ok) return null;
      const mime = (resp.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
      const buf = new Uint8Array(await resp.arrayBuffer());
      let bin = "";
      const chunk = 0x8000;
      for (let i = 0; i < buf.length; i += chunk) {
        bin += String.fromCharCode.apply(null, buf.subarray(i, i + chunk));
      }
      return { inline_data: { mime_type: mime, data: btoa(bin) } };
    } catch (_) {
      return null;
    }
  }
  return null;
}

async function callGeminiDirectVision(imageUrls, prompt, timeoutMs = 35000) {
  if (!GEMINI_API_KEY) return null;
  const parts = [{ text: prompt }];
  for (let idx = 0; idx < imageUrls.length; idx++) {
    const p = await imageUrlToInlinePart(imageUrls[idx]);
    if (p) parts.push(p);
  }
  if (parts.length < 2) return null;
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { temperature: 0, maxOutputTokens: 700, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const text = (data?.candidates?.[0]?.content?.parts || []).map((x) => x?.text || "").join("\n").trim();
    if (!text) return null;
    return { ok: true, text, provider: "gemini-direct:gemini-2.5-flash" };
  } catch (_) {
    return null;
  }
}

async function auditVideoPillars(body, falKey) {
  const frames = (Array.isArray(body?.frames) ? body.frames : []).map((f) => normalizeSingleImage(f, "image/jpeg")).filter(Boolean).slice(0, 6);
  const ref = normalizeSingleImage(body?.referenceImage, "image/jpeg");
  const cleanMode = body?.cleanVideoMode !== false;
  if (!frames.length) return { ok: false, error: "envie frames" };
  const frameLabels = frames.length >= 5
    ? "Frame 1 = 00:00.0 (start frame 0), Frame 2 = ~00:02.5, Frame 3 = ~00:05.0 (mid/demo), Frame 4 = ~00:07.6, Frame 5 = ~00:09.6 (end of final 2.5s)."
    : "Frames ordered chronologically from start (00:00) to end (00:10).";
  const prompt = [
    ref
      ? `Image 1 is the ORIGINAL REFERENCE PRODUCT (Hero PNG). The following ${frames.length} images are chronological frames extracted from the generated 10s video. ${frameLabels}`
      : `The ${frames.length} images are chronological frames extracted from a generated 10s product video. ${frameLabels}`,
    `Mode: ${cleanMode ? "STRICT CLEAN VIDEO MODE (ZERO burned-in subtitles, text, captions, prices, or watermarks allowed)" : "FULL MODE"}.`,
    "Be a ruthless quality auditor (meta >= 9.8/10; any visible defect MUST score below 9.0). Return ONLY a single valid JSON object:",
    '{"clean_no_text":0-10 (10 ONLY if ZERO burned-in subtitles, captions, random words, gibberish, prices, watermarks or graphic overlays exist; <7 if ANY subtitle/text/watermark appears in clean mode),' +
      '"zero_ghosting_start":0-10 (inspect Frame 1 at 00:00 strictly: 10 ONLY if 100% opaque, razor-sharp, single clean frame; <7 if ANY cross-dissolve, fade-in transparency, black bleed, or double-exposure ghosting appears at 00:00),' +
      '"product_fidelity":0-10 (compare strictly against Image 1 Reference: 10 ONLY if 100% identical silhouette, exact component count, EVERY front component of the reference still present and unchanged (selector wheel, buttons, protrusions, transparent parts — any removed/smoothed/simplified component scores <=4), ZERO extra legs/handles/tabs, ZERO incoherent disassembly, ZERO horizontal mirror flip, and strictly 5 natural fingers on every visible hand),' +
      '"continuous_motion_end":0-10 (compare Frame 4 [~7.6s] vs Frame 5 [~9.6s]: 10 ONLY if clear continuous camera movement or live action continues to 00:10; <7 if the last 2.5 seconds look frozen, static, or identical),' +
      '"real_use_demo":0-10 (10 ONLY if the presentation looks stable, rigid and natural — a clean floating/levitating studio presentation is ALLOWED — with zero tipping, falling, wobbling, deformation, idle purposeless hands or impossible product behavior),' +
      '"corrective_hint_en":"concise English corrective directive targeting ONLY the failing criteria (empty string if all >= 9.5)",' +
      '"issues":["short Brazilian Portuguese notes describing exact defects found, max 4"]}',
  ].join("\n");

  const imgBundle = [...(ref ? [ref] : []), ...frames];
  let txt = "";
  let provider = "openrouter:gemini-2.5-flash";
  const direct = await callGeminiDirectVision(imgBundle, prompt, 38000);
  if (direct && direct.ok && direct.text) {
    txt = direct.text;
    provider = direct.provider;
  } else {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model: LLM_PRIMARY_MODEL, tier: "flash", image_urls: imgBundle, prompt, temperature: 0, max_tokens: 700 }, 40000);
    txt = r.ok ? extractTextOutput(r.data) : "";
    if (r?.data?.model) provider = `openrouter:${r.data.model}`;
  }
  const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
  if (!m) return { ok: false, error: "auditoria indisponível" };
  try {
    const p = parseLooseJson(m[0]) || JSON.parse(m[0]);
    const n = (v) => {
      if (v === true || String(v).toLowerCase() === "true") return 10;
      if (v === false || String(v).toLowerCase() === "false") return 0;
      const x = Number(String(v).replace(",", "."));
      return Number.isFinite(x) ? Math.min(10, Math.max(0, x)) : 0;
    };
    const coreKeys = ["clean_no_text", "zero_ghosting_start", "product_fidelity", "continuous_motion_end", "real_use_demo"];
    const grades = {
      clean_no_text: n(p.clean_no_text ?? p.watermark_free),
      zero_ghosting_start: n(p.zero_ghosting_start ?? p.dynamic_pace),
      product_fidelity: n(p.product_fidelity),
      continuous_motion_end: n(p.continuous_motion_end ?? p.dynamic_pace),
      real_use_demo: n(p.real_use_demo ?? p.physics_ok),
    };
    const pillars = {};
    coreKeys.forEach((k) => { pillars[k] = grades[k] >= 9.0; });
    const score = coreKeys.filter((k) => pillars[k]).length;
    const score10 = Math.round((coreKeys.reduce((s, k) => s + grades[k], 0) / coreKeys.length) * 100) / 100;
    const pass = score10 >= VEO_AUDIT_MIN_SCORE && coreKeys.every((k) => grades[k] >= 9.0);
    const fixPillars = pass ? [] : coreKeys.filter((k) => grades[k] < 9.5);
    const autoFixText = fixPillars.map((k) => VEO_PILLAR_FIXES[k]).filter(Boolean).join(" ");
    const llmHint = cleanInlineText(String(p.corrective_hint_en || ""), 260);
    const correctivePrompt = pass ? "" : cleanInlineText([llmHint, autoFixText].filter(Boolean).join(" "), 480);
    return {
      ok: true,
      provider,
      cleanMode,
      pillars: {
        ...pillars,
        // Retrocompatibilidade com clientes antigos
        watermark_free: pillars.clean_no_text,
        physics_ok: pillars.real_use_demo,
        five_fingers: pillars.product_fidelity,
        dynamic_pace: pillars.continuous_motion_end && pillars.zero_ghosting_start,
      },
      grades,
      score,
      totalCriteria: coreKeys.length,
      score10,
      minScore: VEO_AUDIT_MIN_SCORE,
      targetScore: VEO_AUDIT_TARGET_SCORE,
      pass,
      fixPillars,
      correctivePrompt,
      issues: (Array.isArray(p.issues) ? p.issues : []).map((x) => String(x).slice(0, 140)).slice(0, 4),
    };
  } catch (_) {
    return { ok: false, error: "auditoria inválida" };
  }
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
// Modelos LLM/visão suportados (fal-ai/any-llm): principal + fallback automático
// v99: a cascata de modelos fica DENTRO de callOpenRouterVisionOrText; aqui so existe um rotulo (evita chamadas duplicadas)
const LLM_PRIMARY_MODEL = "openrouter-cascade";
const LLM_MODELS = [LLM_PRIMARY_MODEL];
const SCRIPT_LLM_MODELS = LLM_MODELS;

// ===========================================================================
// v112: TODA IA de texto, visão analítica, prints, descrição, nicho, roteiro e SEO
// passa 100% EXCLUSIVAMENTE pelo OpenRouter (google/gemini-2.5-flash-lite + fallback interno OpenRouter).
// ZERO chamadas à fal.ai para tarefas de texto/visão/SEO/prints!
// ===========================================================================
let OPENROUTER_API_KEY = "";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_LITE_MODELS = [
  "google/gemini-2.5-flash-lite",
  "google/gemini-2.5-flash",
  "google/gemini-2.0-flash-001",
];
const OPENROUTER_FLASH_MODELS = [
  "google/gemini-2.5-flash-lite",
  "google/gemini-2.5-flash",
  "google/gemini-2.0-flash-001",
];
const OPENROUTER_MAX_TOKENS = 450; // teto: evita reserva excessiva de créditos no OpenRouter
const OPENROUTER_MAX_TOKENS_SEO = 750; // exceção só para o JSON de SEO (multi-plataforma): em 450 o JSON era cortado ("JSON inválido")

function isLlmEndpoint(endpointPath) {
  return /^\/?(?:fal-ai\/any-llm(\/vision)?|openrouter(\/.*)?)\/?$/.test(String(endpointPath || ""));
}
async function callOpenRouterVisionOrText(bodyObj, timeoutMs) {
  if (!OPENROUTER_API_KEY) {
    return { ok: false, status: 500, data: { error: "OPENROUTER_API_KEY não configurada no servidor" } };
  }
  const imgs = [];
  (Array.isArray(bodyObj?.image_urls) ? bodyObj.image_urls : []).forEach((u) => { if (u) imgs.push(String(u)); });
  if (bodyObj?.image_url) imgs.push(String(bodyObj.image_url));
  const content = [{ type: "text", text: String(bodyObj?.prompt || "") }];
  imgs.slice(0, 6).forEach((u) => content.push({ type: "image_url", image_url: { url: u } }));
  const messages = [];
  if (bodyObj?.system_prompt) messages.push({ role: "system", content: String(bodyObj.system_prompt) });
  messages.push({ role: "user", content: imgs.length ? content : String(bodyObj?.prompt || "") });
  let last = { ok: false, status: 502, data: { error: "nenhum modelo OpenRouter respondeu" } };
  const t0 = Date.now();
  const models = bodyObj?.tier === "flash" ? OPENROUTER_FLASH_MODELS : OPENROUTER_LITE_MODELS;
  for (const model of models) {
    const left = (timeoutMs || 30000) - (Date.now() - t0);
    if (left < 4000 && last.status !== 502) break;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.max(6000, left));
    try {
      const resp = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${OPENROUTER_API_KEY}`, "Content-Type": "application/json", "X-Title": "NEXORA" },
        body: JSON.stringify({
          model,
          messages,
          temperature: typeof bodyObj?.temperature === "number" ? bodyObj.temperature : 0.4,
          max_tokens: Math.min(bodyObj?.seo_json ? OPENROUTER_MAX_TOKENS_SEO : OPENROUTER_MAX_TOKENS, Math.max(50, Number(bodyObj?.max_tokens) || 800)),
        }),
        signal: ctrl.signal,
      });
      const json = await resp.json().catch(() => ({}));
      const txt = json?.choices?.[0]?.message?.content;
      const out = Array.isArray(txt) ? txt.map((x) => x?.text || "").join("") : String(txt || "");
      if (resp.ok && out.trim()) return { ok: true, status: 200, data: { status: "COMPLETED", output: out.trim(), model, provider: "openrouter" } };
      const msg = json?.error?.message || (resp.ok ? "resposta vazia do OpenRouter" : `HTTP ${resp.status}`);
      last = { ok: false, status: resp.ok ? 502 : resp.status, data: { error: `OpenRouter (${model}): ${msg}` } };
      // chave invalida / sem credito no OpenRouter: nao adianta cascatear outros modelos
      if (resp.status === 401 || resp.status === 402) break;
    } catch (err) {
      last = { ok: false, status: 504, data: { error: `OpenRouter (${model}): ${err?.message || "timeout"}` } };
    } finally {
      clearTimeout(timer);
    }
  }
  return last;
}

async function falSyncFetch(endpointPath, falKey, bodyObj, timeoutMs = 25000) {
  // ROTEAMENTO ESTRITO: 100% das tarefas LLM/visão analítica vão EXCLUSIVAMENTE ao OpenRouter (NUNCA caem para fal.ai!)
  if (isLlmEndpoint(endpointPath)) {
    return callOpenRouterVisionOrText(bodyObj, timeoutMs);
  }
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

// v154: remove contagens de ajustes/modos/funções que NÃO constam na ficha do produto (ex.: "3 ajustes" inventados)
function stripInventedCounts(text, sourceText) {
  const NUMW = "(?:\\d+|um|uma|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|doze)";
  const rx = new RegExp("\\b(" + NUMW + ")\\s+(?:diferentes\\s+)?(ajustes?|modos?|fun[cç][oõ]es|n[ií]veis|velocidades|programas|op[cç][oõ]es|posi[cç][oõ]es|intensidades|temperaturas)\\b", "gi");
  const src = String(sourceText || "").toLowerCase();
  return String(text || "").replace(rx, (m, num, noun) => {
    const n = String(num).toLowerCase();
    const found = new RegExp("\\b" + n + "\\s+(?:diferentes\\s+)?" + noun.toLowerCase().slice(0, 4), "i").test(src);
    return found ? m : (noun.charAt(0) === noun.charAt(0).toUpperCase() ? noun.charAt(0).toUpperCase() + noun.slice(1) : noun);
  });
}
// v163: nunca inventar dosagem/tabela nutricional/especificação numérica que não esteja escrita na descrição real do produto
function stripInventedDosages(text, sourceText) {
  const src = String(sourceText || "").toLowerCase();
  let out = String(text || "");
  const rxNum = /\b\d+(?:[.,]\d+)?\s?(?:mg|mcg|µg|g|kg|ml|l|kcal|cal|%|porções?|doses?|cápsulas?|capsulas?|gramas?|miligramas?)\b/gi;
  out = out.replace(rxNum, (m) => (src.includes(m.toLowerCase().replace(/\s+/g, "")) || src.includes(m.toLowerCase()) ? m : ""));
  const rxClaim = /\b(?:zero|sem|0)\s+(?:de\s+)?(?:s[óo]dio|a[çc][úu]car|gordura|lactose|gl[úu]ten|calorias?|carboidratos?)\b/gi;
  out = out.replace(rxClaim, (m) => (src.includes(m.toLowerCase()) ? m : ""));
  return out.replace(/\s+,/g, ",").replace(/,\s*,/g, ",").replace(/\s{2,}/g, " ").trim();
}
// ============================================================================
// CALIBRAÇÃO DE ROTEIRO POR DURAÇÃO (ritmo comercial 1,18x, folga de ~0,5s no fim) + INTEGRIDADE DO TEXTO
// 10s: 130–175 | 15s: 220–280 | 20s: 290–370 | 30s: 430–550 caracteres. Estrutura: SUPER GANCHO (2,5s) → PROVA/BENEFÍCIO → SUPER CTA (2,5s).
// ============================================================================
function scriptRangeFor(sec) {
  const s = Number(sec) || 10;
  return s <= 12 ? { min: 150, target: 175, max: 200 }
    : s <= 17 ? { min: 260, target: 290, max: 320 } // 15s: ritmo de TV, fala termina entre 13,6s e 14,4s
    : s <= 24 ? { min: 340, target: 380, max: 420 }
    : { min: 500, target: 560, max: 620 };
}
const SCRIPT_DANGLING_RX = /(?:^|\s)(?:a|o|as|os|e|ou|de|da|do|das|dos|em|na|no|nas|nos|com|sem|para|pra|por|que|um|uma|seu|sua|seus|suas|ao|aos|mas)$/i;
// remove sentenças truncadas (terminam em artigo/preposição, ex.: "Escolha a." / "garanta a!") e sentenças sem pontuação final
function dropBrokenSentences(text) {
  const t = String(text || "").replace(/\s{2,}/g, " ").trim();
  if (!t) return t;
  const sents = (t.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [t]).map((x) => x.trim()).filter(Boolean);
  const ok = sents.filter((x, i) => {
    const body = x.replace(/[.!?]+$/, "").trim();
    if (!body) return false;
    if (SCRIPT_DANGLING_RX.test(body)) return false;
    if (!/[.!?]$/.test(x) && i < sents.length - 1) return false;
    return true;
  });
  let out = (ok.length ? ok : sents).join(" ").trim();
  if (out && !/[.!?]$/.test(out)) out = out.replace(/[,;:\-–—\s]+$/, "") + ".";
  return out;
}
// corta SOMENTE em fronteira de frase (nunca no meio); preserva a primeira frase (gancho) e a última (CTA)
function fitSentencesToMax(text, max) {
  const sents = (String(text || "").match(/[^.!?]+[.!?]+/g) || []).map((x) => x.trim());
  if (!sents.length) return String(text || "").trim();
  const len = () => sents.join(" ").length;
  while (len() > max && sents.length > 2) {
    let drop = 1, longest = 0;
    for (let i = 1; i < sents.length - 1; i++) if (sents[i].length > longest) { longest = sents[i].length; drop = i; }
    sents.splice(drop, 1);
  }
  return sents.join(" ");
}
// V5.3: nome comercial real do produto (ex.: "Creatina Hardcore Integralmédica") — tokens distintivos que a locução precisa citar
function commercialNameTokens(nome) {
  const stop = /^(?:de|da|do|das|dos|em|com|para|por|sem|e|ou|a|o|as|os|um|uma|po|pote|kg|g|gr|mg|ml|un|und|sabor|original|oficial|novo|nova|kit|unidade|unidades|\d+[a-z]*)$/;
  const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ");
  return norm(nome).split(/\s+/).filter((w) => w.length >= 3 && !stop.test(w)).slice(0, 3);
}
const SCRIPT_GENERIC_PACK_RX = /\b(?:pote|embalagem|frasco|tubo|caixa)\s+(?:vermelh[oa]|preto|preta|branc[oa]|azul|amarel[oa]|verde|laranja|intens[oa]|dourad[oa]|prateado|prateada)\b|selo\s+de\s+qualidade|embalagem\s+(?:marcante|chamativa|exclusiva)/i;
const SCRIPT_FALSE_SCARCITY_RX = /[úu]ltimas?\s+unidades|enquanto\s+(?:tem|houver)\s+estoque|estoque\s+(?:limitado|acabando)|antes\s+que\s+acabe|acaba\s+hoje|[úu]ltimas?\s+pe[çc]as|s[óo]\s+hoje|lote\s+limitado|promo[çc][ãa]o\s+rel[âa]mpago/i;
// V5.5: clichês proibidos e alegações sem respaldo (ex.: creatina NÃO é estimulante de efeito imediato nem "pura energia")
const SCRIPT_CLICHE_RX = /todo\s+dia\s+conta|sem\s+atalhos|cada\s+treino\s+conta|qualidade\s+que\s+impressiona|voc[êe]\s+merece\s+o\s+melhor|entra\s+na\s+sua\s+rotina|olha\s+s[óo](?![a-zà-ú])|fa[çc]a\s+a\s+sua\s+escolha|pare\s+tudo|produto\s+entra|dose\s+confi[áa]vel|const[âa]ncia|sem\s+promessas|medida\s+certa|cada\s+dia\s+conta|tr[êe]s\s+segundos|voc[êe]\s+precisa\s+conhecer/i;
// v9.3: narração UGC nunca descreve rótulo/ficha técnica nem usa tom de locutor ("conheça", "com a inscrição", "há também informações sobre", "300 gramas de")
const SCRIPT_LABEL_RX = /inscri[çc][ãa]o|inscri[çc][õo]es|informa[çc][õo]es?\s+(?:sobre|nutricionais?|do\s+r[óo]tulo|da\s+embalagem|t[ée]cnicas?)|h[áa]\s+tamb[ée]m\s+informa|conhe[çc]a(?![a-zà-ú])|conhe[çc]am(?![a-zà-ú])|r[óo]tulo|detalhes?\s+gr[áa]ficos?|informa[çc][õo]es?\s+como|\d+(?:[.,]\d+)?\s*gramas?|gramatura|tabela\s+nutricional|ficha\s+t[ée]cnica|gramas?\s+de(?![a-zà-ú])|\b\d+(?:[.,]\d+)?\s*(?:g|kg|mg|ml)(?![a-zà-ú])|na\s+embalagem|composi[çc][ãa]o\s+(?:[ée]|do|da)(?![a-zà-ú])|por[çc][õo]es\s+por/i;
const SCRIPT_UNSUPPORTED_CLAIM_RX = /(?:pura|muita|explos[ãa]o\s+de|dose\s+de)\s+energia|energia\s+(?:imediata|instant[âa]nea|na\s+hora)|efeito\s+(?:imediato|instant[âa]neo)|resultado\s+(?:garantido|imediato|em\s+\d+\s+dias)|estimulante|queima\s+gordura|emagrece/i;
// remove determinísticamente frases com clichê/alegação sem respaldo (mantém sempre >= 3 frases, a CTA final e o gancho)
function stripClichesAndClaims(text) {
  const sents = String(text || "").match(/[^.!?]+[.!?]+/g);
  if (!sents || sents.length < 4) return text;
  const keep = sents.filter((x, i) => i === 0 || i === sents.length - 1 || !(SCRIPT_CLICHE_RX.test(x) || SCRIPT_LABEL_RX.test(x) || SCRIPT_UNSUPPORTED_CLAIM_RX.test(x)));
  return keep.length >= 3 ? keep.map((x) => x.trim()).join(" ") : text;
}
function scriptIntegrityIssues(text, range, nome) {
  const t = String(text || "").trim(), issues = [];
  if (!t) return ["vazio"];
  if (range && t.length < range.min) issues.push("curto");
  if (range && t.length > range.max) issues.push("longo");
  if (!/[.!?]$/.test(t)) issues.push("sem_pontuacao_final");
  const sents = t.match(/[^.!?]+[.!?]+/g) || [];
  if (sents.some((x) => SCRIPT_DANGLING_RX.test(x.replace(/[.!?]+$/, "").trim()))) issues.push("frase_cortada");
  if (SCRIPT_GENERIC_PACK_RX.test(t)) issues.push("descricao_generica_da_embalagem");
  if (SCRIPT_FALSE_SCARCITY_RX.test(t)) issues.push("falsa_escassez");
  if (SCRIPT_CLICHE_RX.test(t)) issues.push("cliche_proibido");
  if (SCRIPT_LABEL_RX.test(t)) issues.push("descricao_de_rotulo");
  if (SCRIPT_UNSUPPORTED_CLAIM_RX.test(t)) issues.push("alegacao_sem_respaldo");
  if (nome) {
    const toks = commercialNameTokens(nome), nt = t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const hit = toks.filter((w) => nt.includes(w)).length;
    if (toks.length && hit < Math.min(2, toks.length)) issues.push("sem_nome_comercial");
  }
  return issues;
}

async function generateNarrationScript(body, falKey) {
  // v51: nunca "esse este relógio" — remove demonstrativos iniciais antes de montar o roteiro
  const nome = stripDemonstratives(sanitizeTrademarks(String(body.productName || body.nomeProduto || "").trim(), "pt").text) || "produto";
  const curto = stripDemonstratives(sanitizeTrademarks(String(body.shortName || "").trim(), "pt").text) || nome;
  const visual = cutAtBoundary(sanitizeTrademarks(String(body.visualDescription || body.detalhesProduto || "").trim(), "pt").text, 240);
  const macro = cutAtBoundary(String(body.macroDetail || body.detalheMacro || ""), 140);
  const specs = cutAtBoundary(sanitizeTrademarks(String(body.specsSummary || "").trim(), "pt").text, 480);
  const restricoes = (Array.isArray(body.restrictions) ? body.restrictions : [])
    .map((x) => cutAtBoundary(String(x || ""), 80))
    .filter(Boolean)
    .slice(0, 6);
  const sec = Math.min(60, Math.max(5, Number(body.durationSec || body.duration || 10) || 10));
  const range = scriptRangeFor(sec); // 10s 150–200 | 15s 260–320 | 20s 340–420 | 30s 500–620 (v7.6: igual ao diretor)
  const targetChars = range.target;
  const platform = String(body.platform || "tiktok").toLowerCase();
  const isTikTokShop = !platform || platform.includes("tiktok");
  const nicho = detectarCategoriaProduto(`${nome} ${visual}`, "");
  const estiloCriativo = resolveCreativeStyle(body.creativeStyle, nicho, `${nome}|${nicho}`);
  const copy = sortearAnguloCopy(Array.isArray(body.usedCopyAngles) ? body.usedCopyAngles.slice(-4) : []);
  const vari = variacaoPorSemente(String(body.variationSeed || body.variationNonce || crypto.randomUUID()), 0, "universal");
  const anteriores = (Array.isArray(body.previousScripts) ? body.previousScripts : [])
    .slice(-3)
    .map((t) => String(t || "").slice(0, 160))
    .filter(Boolean);
  const temperature = Math.min(1.3, Math.max(0.2, Number(body.temperature ?? 0.95)));
  const ctaPlat =
    platform.includes("insta") || platform.includes("reels")
      ? "encerre OBRIGATORIAMENTE nos últimos 2 segundos com CTA direta chamando para tocar no botão aqui embaixo ou no link marcado"
      : platform.includes("shopee")
        ? "encerre OBRIGATORIAMENTE nos últimos 2 segundos chamando para tocar no botão aqui embaixo"
        : platform.includes("whats")
          ? "encerre OBRIGATORIAMENTE nos últimos 2 segundos chamando para mandar mensagem no WhatsApp aqui embaixo"
          : platform.includes("face")
            ? "encerre OBRIGATORIAMENTE nos últimos 2 segundos chamando para tocar em Saiba Mais aqui embaixo"
            : "encerre OBRIGATORIAMENTE nos últimos 2 segundos (" + (sec - 2).toFixed(1) + "s–" + sec.toFixed(1) + "s) com UMA frase final de CTA forte para TikTok Shop contendo EXATAMENTE a expressão 'clique na sacolinha aqui embaixo' (ex.: 'Garanta o seu agora, clique na sacolinha aqui embaixo!'; grafia correta 'embaixo', nunca 'no botão'), PROIBIDO citar 'carrinho', 'botão laranja', 'link abaixo', preços, marcas externas ou falsa escassez (nada de 'últimas unidades', 'estoque limitado', 'antes que acabe')";

  const systemPrompt =
    "Você é um locutor e copywriter brasileiro especialista em comerciais vibrantes de TV e vídeos campeões de vendas no TikTok Shop. Escreve narrações enérgicas, naturais, dinâmicas em português do Brasil, sem clichês robóticos e na contagem EXATA de caracteres solicitada.";
  const prompt = [
    `Escreva UMA narração inédita em português do Brasil em RITMO VIBRANTE DE COMERCIAL DE TV para um vídeo vertical de ${sec} segundos vendendo: "${curto}".`,
    visual ? `Características físicas reais: ${visual}.` : "",
    macro ? `Detalhe físico de destaque: ${macro}.` : "",
    specs ? `Ficha técnica REAL do anúncio (use só estes fatos): ${specs}.` : "",
    restricoes.length ? `Restrições reais — NUNCA prometa o contrário: ${restricoes.join("; ")}.` : "",
    `Nicho: ${nicho}. Ângulo de copy obrigatório: ${copy.nome} — ${copy.instrucao}.`,
    nome !== "produto" ? `NOME COMERCIAL OBRIGATÓRIO: a narração TEM de citar o nome comercial real "${nome}" (marca + produto, exatamente como escrito) pelo menos uma vez, de preferência na 1ª metade do texto; é PROIBIDO substituí-lo por termos genéricos como "este suplemento", "esse produto", "esse item" ou "essa embalagem".` : "",
    `SUPERGANCHO (0 a 2 s): a 1ª frase (até 8 palavras) deve prender na hora — pergunta provocadora, quebra de padrão ou dor real do público resolvida de imediato — e já pode trazer o nome do produto; sem exagero, sem promessa de resultado e sem clichês. INTERPRETAÇÃO: escreva para ser FALADO com energia — frases curtas e diretas, pontuação expressiva (! e ?) só onde cabe, tom empolgante, confiante e profissional de apresentador de TV, sem soar gritado. PROIBIDO citar dosagem, gramas, porção, quantidade, percentual, prazo ou número de resultado (ex.: "5 gramas", "em 7 dias") que não esteja LITERALMENTE na descrição/ficha verificada acima; sem alegação comercial sem comprovação.`,
    `Estilo de abertura (gancho): ${vari.gancho}. Nunca cite preço.`,
    NEXORA_HOOK_CTA_ENFORCED_V3,
    NEXORA_MANDATORY_HOOK_AND_CTA,
    "REGRA N.º 1 DO ROTEIRO — GANCHO FORTÍSSIMO NOS 2 PRIMEIROS SEGUNDOS: a primeiríssima frase da narração (até 8 palavras) TEM de ser um gancho de impacto imediato — quebra de padrão ou dor direta resolvida na hora (ex.: 'Chega de perder tempo com isso!', 'Isso resolve em segundos o que você mais odeia!'). PROIBIDO abertura morna ou descritiva (ex.: 'Apare suas unhas com precisão'), elogio, nome do produto primeiro, 'nojo' ou ofensas. Em seguida, apresente o produto resolvendo essa dor e feche com a CTA padrão 'clique na sacolinha aqui embaixo'. PROIBIDO gancho genérico ou de outro nicho, como 'pesa na pele', 'cansou de produto que não funciona', 'você merece o melhor' ou 'olha esse produto'. Para ferramentas, alicates, cortadores e acessórios, fale de corte, precisão, firmeza, pegada, acabamento e durabilidade — nunca de pele, hidratação ou cuidado facial. A narração termina com a CTA do TikTok Shop indicada acima.",
    ehProdutoDePrecisao(`${nome} ${visual} ${macro}`) ? "PRODUTO SÓLIDO/MECÂNICO (utensílio de cuidado pessoal): fale exclusivamente de precisão, corte limpo, praticidade mecânica, acabamento, ergonomia e durabilidade. PROIBIDO usar: aplica, espalha, pele, hidrata, sérum, creme, frasco, pump, loção, textura." : "",
    "ESTILO: comercial de cinema de superprodução — vocabulário épico, sensorial e de alta conversão (impacto, precisão, presença, acabamento, brilho), frases curtas e ritmadas, sem exageros proibidos.",
    "GANCHO (0–2s): a PRIMEIRA frase (até 8 palavras) é um super gancho estratégico de QUEBRA DE PADRÃO que prende a atenção desde o frame 1 — nunca abertura morna, nunca saudação.",
    "ZERO NÚMEROS INVENTADOS: NUNCA cite quantidades de ajustes, modos, funções, níveis, velocidades ou programas (ex.: '3 ajustes', '5 modos') se esse número NÃO constar literalmente na descrição/ficha do produto abaixo.",
    "CTA (últimos 2s): fecha com uma chamada matadora, direta e emocional que contenha EXATAMENTE a expressão 'clique na sacolinha aqui embaixo'.",
    `ESTILO CRIATIVO «${estiloCriativo.name}»: gatilho psicológico = ${estiloCriativo.trigger}. Use esse gatilho para construir o gancho (primeira frase) e a estrutura da narração, sempre sem preços, sem marcas, sem falsa escassez e sem prometer resultados absolutos.`,
    `Estrutura: gancho forte e vibrante na primeira frase (até 8 palavras) → benefício concreto ligado às características físicas → prova visual e desejo → CTA final que ${ctaPlat}.`,
    `TAMANHO OBRIGATÓRIO: o texto final DEVE ter EXATAMENTE entre ${range.min} e ${range.max} caracteres contando espaços (alvo ideal ${targetChars}), já com folga de ~0,5s no fim — sem ficar curto nem passar do limite.`,
    "ESTRUTURA EM 3 ATOS (obrigatória): ATO 1 — SUPER GANCHO nos primeiros 2,5s: pergunta ou afirmação de quebra de padrão ligada à dor ou ao desejo REAL do nicho (ex.: 'Cansado de treinar pesado e sentir que a força trava na metade da série?'); PROIBIDO abrir com clichê vazio como 'Cada treino conta', 'Você merece', 'Descubra'. ATO 2 — PROVA E BENEFÍCIO DIRETO no meio: o diferencial concreto do produto em linguagem falada natural do Brasil, sem preço. ATO 3 — SUPER CTA nos últimos 2,5s: chamada urgente, direta e natural, terminando com a expressão exata 'clique na sacolinha aqui embaixo'.",
    "V5.4 — LOCUÇÃO DE COMERCIAL DE TV: tom vibrante e persuasivo; benefícios reais e concretos do produto (função, pegada, resultado percebido) — PROIBIDO frases vagas como 'Qualidade que impressiona de perto', clichês como 'Sem atalhos' e 'Cada treino conta', descrição genérica de embalagem (cor do pote, selo) e falsa escassez; a CTA completa fecha o texto. V8.4 — PROIBIDO também: 'O produto entra na sua rotina', 'Olha só', 'Pare tudo', 'Faça a sua escolha' e qualquer frase que sirva para qualquer produto. V9.3 — NARRAÇÃO UGC PURA: fale como um amigo/criador no PT-BR coloquial e acelerado; o PRIMEIRO segundo é um choque/dor/curiosidade, sem saudação (nada de 'Oi', 'Olá', 'Conheça'); foque em dor, benefício, transformação, quebra de objeção e urgência honesta; é PROIBIDO ler rótulo/embalagem/ficha técnica (gramas, 300 g, medidas, composição, porções, 'conheça', 'inscrição', 'detalhes gráficos', 'informações como…') e descrever elementos visuais da cena. Cada frase precisa conter um argumento ESPECÍFICO e verificável deste produto (função, modo de uso, resultado percebido) ou um desejo concreto de compra; abertura = supergancho próprio do nicho/público (pergunta, contraste, detalhe oculto ou dor real), nunca fórmula repetida; ritmo rápido e confiante; NUNCA cortar palavras para caber — ajuste a quantidade de texto à duração.",
    "INTEGRIDADE: frases completas, cada uma terminando em ponto, exclamação ou interrogação; NUNCA termine frase em artigo/preposição (ex.: 'garanta a', 'escolha a').",
    "Regras: NUNCA invente dosagens, tabela nutricional ou especificações numéricas (ex.: '5000mg', 'zero sódio', '100% puro', quantidades de ingrediente) que não estejam escritas explicitamente na descrição real do produto — na dúvida, fale só do benefício geral sem número; USE OBRIGATORIAMENTE o nome comercial real do produto exatamente como informado (produto + marca/linha que constem no nome, ex.: 'Creatina Hardcore Integralmédica'), nunca um termo genérico como 'creatina monohidratada em pó'; NUNCA cite marcas de concorrentes nem lojas externas; PROIBIDO descrever a embalagem de forma genérica (ex.: 'pote vermelho intenso', 'selo de qualidade') e inventar selos, certificações ou benefícios; PROIBIDO citar 'carrinho', 'botão laranja', 'link abaixo' ou 'link na bio' (a ÚNICA menção permitida é a CTA final 'clique na sacolinha aqui embaixo'); NÃO invente preço, desconto, frete ou falsa escassez (proibido 'últimas unidades', 'enquanto tem estoque', 'estoque limitado'); ENCERRE OBRIGATORIAMENTE nos últimos 2 segundos com a CTA 'clique na sacolinha aqui embaixo' (ex.: 'Garanta o seu agora, clique na sacolinha aqui embaixo!'); NUNCA afirme característica ausente da ficha técnica (ex.: à prova d'água); não use dois pronomes demonstrativos seguidos (esse este); não prometa resultados médicos; sem emojis, sem hashtags, sem aspas, sem rótulos como 'Gancho:'; um único parágrafo corrido pronto para locução rápida de TV.",
    anteriores.length ? `Não repita ganchos nem frases destes roteiros anteriores: ${anteriores.map((t) => `«${t}»`).join(" ")}` : "",
    `Variação #${String(body.variationNonce || Date.now()).slice(-12)}. Responda SOMENTE com o texto da narração.`,
  ]
    .filter(Boolean)
    .join("\n");

  // Concordância do imperativo comercial ("você"): corrige "Para tudo e garante o seu", "garante o seu", "toca no botão", "não perde tempo", "clica".
  const normalizeCtaImperative = (txt) => String(txt || "")
    .replace(/\bpara\s+tudo\s+e\s+(?:garante|garanta)\b/gi, "Garanta")
    .replace(/\b([Gg])arante\s+(o|a)\s+(seu|sua)\b/g, (m, c, a, b) => c + "aranta " + a + " " + b)
    .replace(/\bn[ãa]o\s+perde\s+tempo\b/gi, (m) => m.replace(/perde/i, "perca"))
    .replace(/\b([Tt])oca\s+(no|em)\s+bot[ãa]o\b/g, (m, c, p) => c + "oque " + p + " botão")
    .replace(/\bclica\b/gi, (m) => (m[0] === "C" ? "Clique" : "clique"));
  const ensureCommercialLengthAndCta = (rawText) => {
    let t = normalizeCtaImperative(String(rawText || "").replace(/\s{2,}/g, " ").trim());
    // CTA OBRIGATÓRIA e segura nos últimos 2s (8.0s–10.0s) para TikTok Shop:
    // ZERO 'sacolinha', ZERO 'carrinho', ZERO preços, ZERO marcas externas, ZERO falsa escassez.
    // v142: CTA padrão TikTok Shop com a expressão exata "clique na sacolinha aqui embaixo"
    const closingBank = [
      "Garanta o seu agora, clique na sacolinha aqui embaixo!",
      "Chegou a sua vez: clique na sacolinha aqui embaixo e leve o seu hoje!",
      "Não deixa pra depois: clique na sacolinha aqui embaixo e garanta o seu agora!",
      "Garanta o seu hoje mesmo, clique na sacolinha aqui embaixo!",
    ];
    const GOOD_CTA_RX = /clique\s+na\s+sacolinha\s+aqui\s+embaixo/i;
    t = t
      .replace(/\b(?:clique|clica|toque|toca|aperte|aperta)\s+(?:na|no|em)\s+(?:sacolinha|bot[ãa]o)(?:\s+(?:da\s+tela|aqui\s+em\s?baixo|embaixo|abaixo))?/gi, "clique na sacolinha aqui embaixo")
      .replace(/\bem\s+baixo\b/gi, "embaixo");
    const BAD_CTA_RX = /((?:(?:adicion\w*|colo[cq]\w*|jog\w*|pon\w*|clic\w*|toqu\w*|aperte\w*|acess\w*|v[aá]|vai|ir|finaliz\w*|compr\w*|garant\w*)\s+(?:\S+\s+){0,3}?(?:no|ao|pelo|[àa]o)\s+carrinhos?(?!\s+(?:de|do|da|infantil|infantis|el[eé]tric\w*|autom\w*|rosa|azul|vermelho|preto|branco))|carrinhos?\s+(?:laranja|amarelo|abaixo|aqui\s+embaixo|do\s+tiktok|da\s+loja)|(?:bot[aã]o|[ií]cone)\s+(?:d[oe]\s+)?carrinho)|bot[ãa]o\s+laranja|link\s+(?:na|da)\s+bio|antes\s+que\s+acabe|[uú]ltimas?\s+unidades|estoque|promo[cç][aã]o|desconto|pre[cç]o|R\$|shopee|mercado\s*livre|amazon|aliexpress|shein|temu)|link\s+(?:abaixo|aqui\s+embaixo)/i;
    const bigramsOf = (s) => {
      const w = String(s || "").toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter((x) => x.length > 1);
      const set = new Set();
      for (let i = 0; i < w.length - 1; i++) set.add(w[i] + " " + w[i + 1]);
      return set;
    };
    const STOP_BIGRAM = /^(de |da |do |em |o |a |e |no |na |para |com |um |uma |seu |sua )|( de| da| do| em| o| a| e| no| na| para| com)$/;
    const sharesPhrase = (closing, rest) => {
      const rb = bigramsOf(rest);
      for (const bg of bigramsOf(closing)) if (rb.has(bg) && !STOP_BIGRAM.test(bg)) return true;
      return false;
    };
    const closingPick0 = (String(curto).length + String(body.variationNonce || "").length + sec) % closingBank.length;
    // PÓS-GERAÇÃO: qualquer sentença que ainda cite sacolinha/carrinho/botão laranja/link na bio é removida (entra CTA segura obrigatória)
    let cartTailRemoved = false;
    {
      const CART_RX = /\b(?:(?:(?:adicion\w*|colo[cq]\w*|jog\w*|pon\w*|clic\w*|toqu\w*|aperte\w*|acess\w*|v[aá]|vai|ir|finaliz\w*|compr\w*|garant\w*)\s+(?:\S+\s+){0,3}?(?:no|ao|pelo|[àa]o)\s+carrinhos?(?!\s+(?:de|do|da|infantil|infantis|el[eé]tric\w*|autom\w*|rosa|azul|vermelho|preto|branco))|carrinhos?\s+(?:laranja|amarelo|abaixo|aqui\s+embaixo|do\s+tiktok|da\s+loja)|(?:bot[aã]o|[ií]cone)\s+(?:d[oe]\s+)?carrinho)|bot[ãa]o\s+laranja|link\s+(?:na\s+bio|da\s+bio|na\s+descri[cç][aã]o|abaixo))/i;
      const sents = t.split(/(?<=[.!?])\s+/);
      if (sents.some((x) => CART_RX.test(x))) cartTailRemoved = CART_RX.test(sents[sents.length - 1]);
      if (sents.some((x) => CART_RX.test(x))) t = sents.filter((x) => !CART_RX.test(x)).join(" ").trim();
    }
    if (isTikTokShop) {
      const lastM = t.match(/([^.!?]+[.!?])\s*$/);
      const lastSent = lastM ? lastM[1] : "";
      const restText = lastM ? t.slice(0, lastM.index) : t;
      const lastGood = lastM && GOOD_CTA_RX.test(lastSent) && !BAD_CTA_RX.test(lastSent) && !sharesPhrase(lastSent, restText);
      if (!lastGood) {
        if (lastM && !cartTailRemoved && /(\bgaranta\b|\baproveite\b|\bclique\b|\btoque\b|\bleve\b|\bpegue\b)/i.test(lastSent)) {
          t = t.slice(0, lastM.index).trim();
        }
        if (t && !/[.!?]$/.test(t)) t += ".";
        let pick = closingBank[closingPick0];
        for (let k = 0; k < closingBank.length; k++) {
          const cand = closingBank[(closingPick0 + k) % closingBank.length];
          if (!sharesPhrase(cand, t)) { pick = cand; break; }
        }
        t = `${t} ${pick}`.trim();
      }
      // Anti-repetição abertura/fecho: "em segundos" etc. no começo E no fim -> remove do corpo final
      const firstS = (t.match(/^[^.!?]+[.!?]/) || [""])[0];
      for (const ph of ["em segundos", "na palma da sua mão", "de verdade", "todo dia"]) {
        if (firstS.toLowerCase().includes(ph) && t.toLowerCase().lastIndexOf(ph) > firstS.length) {
          const idx = t.toLowerCase().lastIndexOf(ph);
          t = (t.slice(0, idx) + t.slice(idx + ph.length)).replace(/\s{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
        }
      }
    }
    // V5.4: remove frases-clichê/vagas/escassez falsa e descrição genérica de embalagem (o preenchimento abaixo recompõe o tamanho)
    {
      const BAN_SENT = /sem\s+atalhos|cada\s+treino\s+conta|todo\s+dia\s+conta|qualidade\s+que\s+impressiona|acabamento\s+firme|faz\s+diferen[çc]a|monohidratad[ao]\s+em\s+p[óo]|selo\s+de\s+qualidade|\b(?:pote|embalagem|frasco|tubo)\s+(?:vermelh|pret|branc|azul|amarel|verd|laranj|intens|dourad)\w*|[úu]ltimas?\s+unidades|enquanto\s+(?:tem|houver)\s+estoque|estoque\s+(?:limitado|acabando)|antes\s+que\s+acabe|lote\s+limitado|s[óo]\s+hoje/i;
      const parts = t.match(/[^.!?]+[.!?]+/g);
      if (parts && parts.length > 2) {
        const kept = parts.filter((x, i) => i === 0 || i === parts.length - 1 || !BAN_SENT.test(x));
        if (kept.length >= 2) t = kept.join(" ").replace(/\s{2,}/g, " ").trim();
      }
    }
    const fillers = [
      "Acabamento de alto padrão que entrega presença real em cada detalhe.",
      "Design firme, prático e pensado para facilitar sua rotina todos os dias.",
      "Detalhe real que você nota assim que pega.",
      "Firmeza e precisão de verdade.",
      "Praticidade que surpreende.",
      "Pegada firme e uso simples, do primeiro ao último dia.",
      "Mais praticidade para resolver a sua rotina sem complicação.",
      "Feito para usar todo dia.",
    ];
    const usedF = new Set();
    let fg = 0;
    while (t.length < range.min && fg++ < 8) {
      const needMin = range.min - t.length - 1;
      const needMax = range.max - t.length - 1;
      const avail = fillers.filter((s) => !usedF.has(s) && !t.toLowerCase().includes(s.slice(0, 18).toLowerCase()));
      if (!avail.length) break;
      let pick = avail.find((s) => s.length >= needMin && s.length <= needMax);
      if (!pick) {
        const under = avail.filter((s) => s.length <= needMax).sort((a, b) => b.length - a.length);
        pick = under[0] || avail.sort((a, b) => a.length - b.length)[0];
      }
      if (!pick) break;
      usedF.add(pick);
      const mCta = isTikTokShop ? t.match(/([^.!?]+[.!?])\s*$/) : null;
      if (mCta) {
        const bodyPart = t.slice(0, mCta.index).trim();
        t = `${bodyPart} ${pick} ${mCta[1].trim()}`.replace(/\s{2,}/g, " ").trim();
      } else {
        t = `${t} ${pick}`.replace(/\s{2,}/g, " ").trim();
      }
    }
    if (t.length > range.max) t = fitSentencesToMax(t, range.max); // só em fronteira de frase (gancho e CTA preservados)
    // v170: no TikTok Shop a ÚLTIMA frase absoluta do roteiro é SEMPRE "Clique na sacolinha aqui embaixo." (nada depois dela)
    if (isTikTokShop) {
      const mC = t.match(GOOD_CTA_RX);
      let head = (mC ? t.slice(0, mC.index) : t).replace(/[\s,;:\-–—]+$/, "").replace(/\s+(?:e|mas|então|agora)$/i, "").trim();
      if (head && !/[.!?]$/.test(head)) head += ".";
      t = `${head} Clique na sacolinha aqui embaixo.`.trim();
    }
    if (t.length > range.max) t = fitSentencesToMax(t, range.max);
    return t;
  };

  let lastErr = "";
  let removedBrandsLast = [];
  for (const model of SCRIPT_LLM_MODELS) {
    let feedback = "";
    let bestText = "", bestDist = Infinity;
    // até 3 tentativas por modelo: a 1ª + 2 reescritas se vier abaixo do mínimo, acima do máximo ou com frase cortada
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await falSyncFetch("fal-ai/any-llm", falKey, {
        model,
        tier: "lite",
        system_prompt: systemPrompt,
        prompt: feedback ? `${prompt}\n${feedback}` : prompt,
        temperature,
        max_tokens: 700,
      });
      const raw = r.ok ? extractTextOutput(r.data) : "";
      if (!r.ok && isFalBalanceExhausted(r.data)) {
        return { ok: false, status: 503, code: "FAL_BALANCE_EXHAUSTED", billingUrl: FAL_BALANCE_BILLING_URL, error: `Falha fal.ai (${r?.status || 0}): ${r?.data?.detail || r?.data?.error || "verifique FAL_KEY/endpoint"}` };
      }
      if (!raw) { lastErr = formatFalError(r.data, `HTTP ${r.status}`); break; }
      const cleaned = cleanScriptOutput(raw);
      const scan = sanitizeTrademarks(cleaned, "pt");
      const base = stripInventedDosages(stripInventedCounts(sanitizeCopyClaims(scan.text, { specs: specs }), `${nome} ${visual} ${macro} ${specs}`), `${nome} ${visual} ${macro} ${specs}`).replace(/\s{2,}/g, " ").trim();
      const rawIssues = scriptIntegrityIssues(base, range, nome);
      const dist = base.length < range.min ? range.min - base.length : base.length > range.max ? base.length - range.max : 0;
      if (base.length >= 60 && dist < bestDist) { bestDist = dist; bestText = base; removedBrandsLast = scan.removed; }
      if (!rawIssues.length) { bestText = base; removedBrandsLast = scan.removed; break; }
      if (attempt < 2) {
        feedback = `CORREÇÃO OBRIGATÓRIA: sua versão anterior tinha ${base.length} caracteres (${rawIssues.join(", ")}). Reescreva do zero com entre ${range.min} e ${range.max} caracteres, frases completas terminando em pontuação, mantendo gancho, prova e CTA. Responda SOMENTE com o texto.`;
      }
    }
    if (!bestText) continue;
    // ajuste final determinístico (só em fronteira de frase) — vale também para produtos esportivos
    let text = nxFixSpeechText(ensureCommercialLengthAndCta(dropBrokenSentences(stripClichesAndClaims(bestText))));
    text = nxFixSpeechText(dropBrokenSentences(text));
    if (text.length > range.max) text = fitSentencesToMax(text, range.max);
    if (text.length < 60) {
      lastErr = "roteiro curto demais";
      continue;
    }
    return { ok: true, text, model, copy, nicho, removedBrands: removedBrandsLast, temperature, issues: scriptIntegrityIssues(text, range, nome) };
  }
  return { ok: false, error: lastErr || "Falha ao gerar roteiro na IA." };
}

// ============================================================================
// v51: PRINTS DO ANÚNCIO → dados reais do produto (Gemini Vision)
// ============================================================================
// Remove pronomes demonstrativos iniciais ("este", "esse", "aquele"...), inclusive repetidos ("esse este relógio").
function stripDemonstratives(text) {
  let s = String(text || "").trim();
  const rx = /^\s*(?:est[ea]s?|ess[ea]s?|aquel(?:e|a|es|as)|isto|isso|aquilo)\s+/i;
  for (let i = 0; i < 4 && rx.test(s); i++) s = s.replace(rx, "");
  return s.trim();
}

// Corta em fronteira de palavra/oração (nunca no meio de uma palavra) e remove conectivos pendurados no fim.
// Parser tolerante de JSON vindo de LLM: remove cercas markdown, vírgulas finais, aspas tipográficas e fecha JSON truncado
function parseLooseJson(raw) {
  const s = String(raw || "").replace(/```(?:json|JSON)?/g, "").trim();
  const a = s.indexOf("{");
  if (a < 0) return null;
  const b = s.lastIndexOf("}");
  const body = b > a ? s.slice(a, b + 1) : s.slice(a);
  const noTrail = (t) => t.replace(/,\s*([}\]])/g, "$1");
  const tries = [body, noTrail(body), noTrail(body.replace(/[“”]/g, '"').replace(/[‘’]/g, "'"))];
  for (const t of tries) {
    try { return JSON.parse(t); } catch (_) { /* tenta o próximo reparo */ }
  }
  try {
    let t = noTrail(body.replace(/,\s*$/, ""));
    const quotes = (t.match(/(?<!\\)"/g) || []).length;
    if (quotes % 2) t += '"';
    const openB = (t.match(/{/g) || []).length - (t.match(/}/g) || []).length;
    const openA = (t.match(/\[/g) || []).length - (t.match(/\]/g) || []).length;
    t += "]".repeat(Math.max(0, openA)) + "}".repeat(Math.max(0, openB));
    return JSON.parse(t);
  } catch (_) {
    return null;
  }
}

function cutAtBoundary(text, max) {
  let s = String(text || "").replace(/\s+/g, " ").trim();
  if (s.length > max) {
    s = s.slice(0, max);
    const cut = Math.max(s.lastIndexOf(","), s.lastIndexOf(";"), s.lastIndexOf("."), s.lastIndexOf(" "));
    if (cut > max * 0.55) s = s.slice(0, cut);
  }
  return s
    .replace(/\s+(de|da|do|das|dos|e|com|em|para|a|o|ou|um|uma|and|with|of)$/i, "")
    .replace(/^[,;.\s]+|[,;.\s]+$/g, "")
    .trim();
}

// Texto majoritariamente em inglês / "mistura de idiomas"
function looksEnglish(text) {
  const t = String(text || "").toLowerCase();
  if (!t) return false;
  const en = (t.match(/\b(the|with|and|of|shows?|image|this|that|features?|made|has|is|are|for|in a|on a|watch|stainless|steel|black|silver|gold)\b/g) || []).length;
  const pt = (t.match(/\b(de|da|do|com|e|em|para|um|uma|aço|inox|preto|prata|dourado|tampa|caixa|pulseira|botões?|lente)\b/g) || []).length;
  return en >= 2 && en > pt;
}

// ============================================================================
// V53: SEO COMPLETO (TikTok Shop, Instagram Reels, YouTube Shorts, Facebook) — título, descrição e hashtags
// ============================================================================
const SEO_PLATFORMS = {
  tiktok: { label: "TikTok Shop", titleMax: 80, descMax: 300, tags: [4, 6] },
  instagram: { label: "Instagram Reels", titleMax: 90, descMax: 400, tags: [5, 8] },
  youtube: { label: "YouTube Shorts", titleMax: 95, descMax: 400, tags: [3, 5] },
  facebook: { label: "Facebook", titleMax: 90, descMax: 300, tags: [2, 4] },
};

function cleanSeoText(v, max) {
  const t = sanitizeCopyClaims(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ""), "pt").text);
  return cutAtBoundary(t.replace(/#[\p{L}\p{N}_]+/gu, "").replace(/\s+/g, " "), max);
}

function cleanSeoHashtags(list, extra, max) {
  const raw = Array.isArray(list) ? list : String(list || "").split(/[\s,]+/);
  const out = [];
  for (const h of [...raw, ...extra]) {
    const w = String(h || "").replace(/^#+/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (w.length < 3 || w.length > 30 || hasTrademark(w) || out.includes(`#${w}`)) continue;
    out.push(`#${w}`);
    if (out.length >= max) break;
  }
  return out;
}

async function generateSeoPack(body, falKey) {
  const nome = stripDemonstratives(sanitizeTrademarks(String(body.productName || body.nomeProduto || "").trim(), "pt").text) || "produto";
  const visual = cutAtBoundary(sanitizeTrademarks(String(body.visualDescription || body.detalhesProduto || "").trim(), "pt").text, 240);
  const macro = cutAtBoundary(String(body.macroDetail || body.detalheMacro || ""), 160);
  const specs = cutAtBoundary(sanitizeTrademarks(String(body.specsSummary || "").trim(), "pt").text, 480);
  const restricoes = (Array.isArray(body.restrictions) ? body.restrictions : []).map((x) => cutAtBoundary(String(x || ""), 80)).filter(Boolean).slice(0, 6);
  const prompt = [
    `Crie SEO em português do Brasil para vender: "${nome}".`,
    visual ? `Características físicas reais: ${visual}.` : "",
    macro ? `Detalhe de destaque: ${macro}.` : "",
    specs ? `Ficha técnica REAL (use só estes fatos): ${specs}.` : "",
    restricoes.length ? `Restrições reais — NUNCA afirme o contrário: ${restricoes.join("; ")}.` : "",
    'Responda APENAS com JSON válido (sem markdown) neste formato: {"tiktok":{"title":"","description":"","hashtags":[]},"instagram":{"title":"","description":"","hashtags":[]},"youtube":{"title":"","description":"","hashtags":[]},"facebook":{"title":"","description":"","hashtags":[]}}.',
    `Limites: título e descrição objetivos e naturais; tiktok título até ${SEO_PLATFORMS.tiktok.titleMax} e descrição até ${SEO_PLATFORMS.tiktok.descMax} caracteres; instagram título até ${SEO_PLATFORMS.instagram.titleMax}, descrição até ${SEO_PLATFORMS.instagram.descMax}; youtube título até ${SEO_PLATFORMS.youtube.titleMax}, descrição até ${SEO_PLATFORMS.youtube.descMax}; facebook título até ${SEO_PLATFORMS.facebook.titleMax}, descrição até ${SEO_PLATFORMS.facebook.descMax}. Em CADA plataforma devolva EXATAMENTE 3 hashtags.`,
    "Regras: palavras-chave de busca no início do título; benefícios concretos ligados às características reais; NUNCA cite marcas registradas, concorrentes (Shopee, Mercado Livre, Amazon, Shein, Temu), escassez falsa (últimas unidades, enquanto tem estoque), preço, frete grátis, desconto ou promessas médicas/garantidas nem características ausentes da ficha (ex.: à prova d'água); sem emojis; sem repetir palavras em sequência; hashtags sem espaços e sem o símbolo # nas strings; em CADA plataforma use EXATAMENTE 3 hashtags, ordenadas rigorosamente do MENOR para o MAIOR volume de busca (nicho → categoria → ampla), sem spam (fyp/viral/oferta/barato).",
    `Variação #${String(body.variationNonce || Date.now()).slice(-10)}. Estilo de abertura da legenda: ${variacaoPorSemente(String(body.variationSeed || crypto.randomUUID()), 0, "universal").gancho}.`,
  ].filter(Boolean).join("\n");

  let lastErr = "";
  for (const model of SCRIPT_LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm", falKey, {
      model,
      system_prompt: "Você é especialista em SEO de e-commerce e vídeos curtos no Brasil. Responde somente JSON válido.",
      prompt,
      temperature: Math.min(1.2, Math.max(0.3, Number(body.temperature ?? 0.8))),
      seo_json: true,
      max_tokens: 750,
    }, 40000);
    const raw = r.ok ? extractTextOutput(r.data) : "";
    if (!r.ok && isFalBalanceExhausted(r.data)) {
      return { ok: false, status: 503, code: "FAL_BALANCE_EXHAUSTED", billingUrl: FAL_BALANCE_BILLING_URL, error: `Falha fal.ai (${r?.status || 0}): ${r?.data?.detail || r?.data?.error || "verifique FAL_KEY/endpoint"}` };
    }
    const m = String(raw || "").replace(/```json|```/gi, "").match(/\{[\s\S]*/);
    if (!m) {
      lastErr = formatFalError(r.data, "resposta sem JSON");
      continue;
    }
    let parsed;
    try {
      parsed = parseLooseJson(m[0]);
      if (!parsed) throw new Error("json");
    } catch (_) {
      lastErr = "JSON inválido";
      continue;
    }
    const baseTags = [nome.split(/\s+/)[0], "tiktokshopbrasil", "tiktokshop", "achadinhostiktok"].filter(Boolean);
    const seo = {};
    for (const [key, cfg] of Object.entries(SEO_PLATFORMS)) {
      const src = parsed[key] || {};
      const title = cleanSeoText(src.title, cfg.titleMax);
      const description = cleanSeoText(src.description, cfg.descMax);
      if (!title && !description) continue;
      const extra = key === "youtube" ? ["shorts", ...baseTags] : baseTags;
      seo[key] = { label: cfg.label, title, description, hashtags: finalThreeHashtags(cleanSeoHashtags(src.hashtags, extra, 8), nome) };
    }
    if (Object.keys(seo).length) return { ok: true, seo, model };
    lastErr = "SEO vazio";
  }
  return { ok: false, error: lastErr || "Falha ao gerar o SEO." };
}

// ============================================================================
// V53: IMPORTAÇÃO POR LINK (TikTok Shop / loja) — segue redirecionamentos, extrai og:tags + JSON estruturado,
// escolhe a melhor foto com Gemini Vision e devolve os campos prontos. Bloqueio (captcha/code 100000) → aviso amigável.
// ============================================================================
const LINK_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";

function isPrivateHost(host) {
  const h = String(host || "").toLowerCase();
  if (!h || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || !h.includes(".")) return true;
  if (h.includes(":")) return true;
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  }
  return false;
}

async function fetchFollowing(urlStr, { accept = "text/html,application/xhtml+xml", maxBytes = 2_000_000, referer = "", maxHops = 6, timeoutMs = 15000 } = {}) {
  let url = urlStr;
  for (let hop = 0; hop <= maxHops; hop++) {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || isPrivateHost(u.hostname)) throw new Error("Link inválido.");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    let resp;
    try {
      resp = await fetch(url, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: { "User-Agent": LINK_UA, Accept: accept, "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.5", ...(referer ? { Referer: referer } : {}) },
      });
    } finally {
      clearTimeout(timer);
    }
    if (resp.status >= 300 && resp.status < 400 && resp.headers.get("location")) {
      url = new URL(resp.headers.get("location"), url).toString();
      continue;
    }
    const buf = await resp.arrayBuffer();
    return { finalUrl: url, status: resp.status, contentType: String(resp.headers.get("content-type") || ""), bytes: new Uint8Array(buf.byteLength > maxBytes ? buf.slice(0, maxBytes) : buf) };
  }
  throw new Error("Redirecionamentos demais.");
}

function decodeHtmlEntities(t) {
  return String(t || "")
    .replace(/&([aeiouAEIOU])(acute|grave|circ|tilde);/g, (m, v, k) => ({ a: { acute: "á", grave: "à", circ: "â", tilde: "ã" }, e: { acute: "é", circ: "ê" }, i: { acute: "í" }, o: { acute: "ó", circ: "ô", tilde: "õ" }, u: { acute: "ú" }, A: { acute: "Á", grave: "À", circ: "Â", tilde: "Ã" }, E: { acute: "É", circ: "Ê" }, I: { acute: "Í" }, O: { acute: "Ó", circ: "Ô", tilde: "Õ" }, U: { acute: "Ú" } }[v] || {})[k] || m)
    .replace(/&ccedil;/g, "ç").replace(/&Ccedil;/g, "Ç")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
}

function metaContents(html, prop) {
  const out = [];
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*?content=["']([^"']*)["']`, "gi");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*?(?:property|name)=["']${prop}["']`, "gi");
  for (const re of [re1, re2]) {
    let m;
    while ((m = re.exec(html))) out.push(decodeHtmlEntities(m[1]).trim());
  }
  return out.filter(Boolean);
}

function collectJsonLdProducts(html) {
  const found = [];
  const re = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(walk);
    const type = [].concat(n["@type"] || []).join(",");
    if (/Product/i.test(type)) found.push(n);
    Object.values(n).forEach((v) => typeof v === "object" && walk(v));
  };
  while ((m = re.exec(html))) {
    try { walk(JSON.parse(m[1])); } catch (_) {}
  }
  return found;
}

const BAD_IMAGE_RX = /(avatar|emoji|favicon|sprite|logo|icon|badge|tos-cn-avt|placeholder|qrcode|banner-ad)/i;

function collectImageUrls(html, baseUrl) {
  const urls = [];
  const add = (u) => {
    try {
      const abs = new URL(decodeHtmlEntities(String(u)), baseUrl).toString();
      if (/^https?:/i.test(abs) && !BAD_IMAGE_RX.test(abs) && !urls.includes(abs)) urls.push(abs);
    } catch (_) {}
  };
  ["og:image", "og:image:secure_url", "twitter:image"].forEach((p) => metaContents(html, p).forEach(add));
  for (const p of collectJsonLdProducts(html)) [].concat(p.image || []).forEach((i) => add(typeof i === "string" ? i : i && i.url));
  const flat = html.replace(/\\u002F/gi, "/").replace(/\\\//g, "/");
  const re = /https?:\/\/[^"'\\\s<>)]+?\.(?:jpe?g|png|webp)(?:\?[^"'\\\s<>)]*)?/gi;
  let m;
  while ((m = re.exec(flat)) && urls.length < 30) add(m[0]);
  return urls.slice(0, 12);
}

function looksBlockedPage(status, html) {
  const head = html.slice(0, 250000);
  if ([401, 403, 429, 503].includes(status)) return true;
  return /captcha|verify-?center|security check|access denied|px-captcha|"code"\s*:\s*100000|slide to verify/i.test(head);
}

function bytesToDataUrl(bytes, mime) {
  let bin = "";
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return `data:${mime};base64,${btoa(bin)}`;
}

// Detecta o formato real pelos primeiros bytes (CDNs às vezes devolvem application/octet-stream)
function sniffImageMime(b) {
  if (b.length > 12) {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
    if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
    if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && b[8] === 0x61 && b[9] === 0x76 && b[10] === 0x69) return "image/avif";
  }
  return "";
}

async function downloadImageAsDataUrl(imgUrl, referer, { allowAvif = false } = {}) {
  try {
    const r = await fetchFollowing(imgUrl, { accept: "image/avif,image/webp,image/*,*/*;q=0.8", maxBytes: 6_000_000, referer, timeoutMs: 20000 });
    const declared = r.contentType.split(";")[0].trim().toLowerCase();
    const sniffed = sniffImageMime(r.bytes);
    const mime = sniffed || declared;
    const okType = /^image\/(jpeg|png|webp)$/.test(mime) || (allowAvif && mime === "image/avif");
    if (r.status !== 200 || !okType || r.bytes.length < 4000 || r.bytes.length >= 6_000_000) return "";
    return bytesToDataUrl(r.bytes, mime);
  } catch (_) {
    return "";
  }
}

// Dados do anúncio a partir de HTML (fetch direto / ScraperAPI)
function extractFromHtml(html, baseUrl) {
  const ldProducts = collectJsonLdProducts(html);
  const title = decodeHtmlEntities((metaContents(html, "og:title")[0] || (ldProducts[0] && ldProducts[0].name) || (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || "")).trim();
  const description = (metaContents(html, "og:description")[0] || metaContents(html, "description")[0] || (ldProducts[0] && ldProducts[0].description) || "").toString().trim();
  const props = ldProducts.flatMap((p) => [].concat(p.additionalProperty || [])).map((x) => x && x.name && x.value ? `${x.name}: ${x.value}` : "").filter(Boolean).join("; ");
  return { title, description, props, images: collectImageUrls(html, baseUrl) };
}

// Dados do anúncio a partir do markdown do Jina Reader (título, descrição, ficha técnica e imagens)
function extractFromMarkdown(md, baseUrl) {
  const text = String(md || "");
  const title = ((text.match(/^Title:\s*(.+)$/m) || text.match(/^#\s+(.+)$/m) || [])[1] || "").replace(/\s*[|\-–]\s*TikTok.*$/i, "").trim();
  const body = text
    .replace(/^(Title|URL Source|Published Time|Markdown Content|Warning):.*$/gim, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*_`>#]+/g, " ");
  const lines = body.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const specs = [];
  const prose = [];
  for (const l of lines) {
    const m = l.match(/^[-•\s]*([^:]{2,40}):\s*(.{1,90})$/);
    if (m && specs.length < 14) specs.push(`${m[1].trim()}: ${m[2].trim()}`);
    else if (l.length >= 25) prose.push(l);
  }
  return { title, description: prose.join(" ").slice(0, 700), props: specs.join("; "), images: collectImageUrls(text, baseUrl) };
}

const enoughProductData = (d) => !!(d && d.images.length && (d.title || d.description));

function markdownLooksBlocked(md) {
  return /captcha|verify to continue|security check|access denied|slide to verify|"code"\s*:\s*100000|verification required/i.test(String(md || "").slice(0, 4000));
}

async function fetchViaJina(url) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 28000);
    try {
      const r = await fetch(`https://r.jina.ai/${url}`, {
        signal: ctrl.signal,
        headers: { Accept: "text/markdown", "X-Return-Format": "markdown", "X-With-Images-Summary": "true", "X-Locale": "pt-BR" },
      });
      if (!r.ok) return null;
      const md = (await r.text()).slice(0, 400000);
      if (md.length < 80 || markdownLooksBlocked(md)) return null;
      return extractFromMarkdown(md, url);
    } finally {
      clearTimeout(timer);
    }
  } catch (_) {
    return null;
  }
}

async function fetchViaScraperApi(url, apiKey, diag = []) {
  if (!apiKey) return null;
  const tiktok = isTikTokHost(new URL(url).hostname);
  // TikTok exige proxies residenciais "ultra_premium" (que já inclui premium); demais lojas usam render padrão
  const attempts = tiktok ? ["&ultra_premium=true&render=true", "&premium=true&render=true"] : ["&render=true", "&premium=true&render=true"];
  for (const flags of attempts) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 40000);
      try {
        const r = await fetch(`https://api.scraperapi.com?api_key=${encodeURIComponent(apiKey)}&url=${encodeURIComponent(url)}${flags}&country_code=br`, { signal: ctrl.signal });
        if (!r.ok) { diag.push({ stage: "scraperapi", flags, ok: false, status: r.status }); continue; }
        const html = (await r.text()).slice(0, 2_000_000);
        const d = extractFromHtml(html, url);
        if (looksBlockedPage(r.status, html) && !enoughProductData(d)) { diag.push({ stage: "scraperapi", flags, ok: false, note: "página bloqueada/sem dados" }); continue; }
        if (enoughProductData(d)) { diag.push({ stage: "scraperapi", flags, ok: true }); return d; }
        diag.push({ stage: "scraperapi", flags, ok: false, note: "sem título/fotos no HTML" });
      } finally {
        clearTimeout(timer);
      }
    } catch (_) {}
  }
  return null;
}

function isTikTokHost(host) {
  return /(^|\.)tiktok\.com$|(^|\.)tiktokv\.com$|(^|\.)tiktokshop\.com$/i.test(String(host || ""));
}

// URL canônica: remove parâmetros de rastreio (utm_*, share_*, _r, _t, checksum, sec_*, ...) e fragmento
function canonicalProductUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    u.hash = "";
    const keepShop = new Set(["region", "locale", "language", "sku_id", "product_id"]);
    const drop = /^(utm_|share_|social_|sec_|_r$|_t$|_d$|_svg$|u_code$|link_reason$|checksum$|timestamp$|user_id$|enter_from$|enter_method$|refer$|referer$|source$|is_copy_url$|is_from_webapp$|sender_device$|sender_web_id$|tt_from$|ug_|share$|app$|did$|iid$|ref$|fbclid$|gclid$|igshid$|spm$|scm$)/i;
    for (const k of [...u.searchParams.keys()]) {
      const isShop = isTikTokHost(u.hostname) && /\/(view\/)?product\//i.test(u.pathname);
      if (drop.test(k) || (isTikTokHost(u.hostname) && !isShop) || (isShop && !keepShop.has(k.toLowerCase()))) u.searchParams.delete(k);
    }
    return u.toString();
  } catch (_) {
    return urlStr;
  }
}

// Converte um item JSON do Apify (formato variável entre actors) em {title, description, props, images}
function extractFromApifyItems(items, baseUrl) {
  const list = (Array.isArray(items) ? items : []).filter((x) => x && typeof x === "object");
  if (!list.length) return null;
  const pick = (o, keys) => { for (const k of keys) { const v = o[k]; if (typeof v === "string" && v.trim()) return v.trim(); } return ""; };
  const imgs = [];
  const addImg = (v) => {
    if (!v) return;
    if (typeof v === "string") { if (/^https?:|^\/\//i.test(v)) try { const a = new URL(v, baseUrl).toString(); if (!BAD_IMAGE_RX.test(a) && !imgs.includes(a)) imgs.push(a); } catch (_) {} return; }
    if (Array.isArray(v)) return v.forEach(addImg);
    if (typeof v === "object") {
      const u = v.url || v.src || v.originUrl || v.origin_url || v.hd || v.large || (Array.isArray(v.urlList) ? v.urlList[0] : "") || (Array.isArray(v.url_list) ? v.url_list[0] : "");
      addImg(u);
    }
  };
  let title = "", description = "";
  const specs = [];
  for (const it of list.slice(0, 3)) {
    const pi = it.product_info && Array.isArray(it.product_info.products) ? it.product_info.products[0] : null;
    let o = it.product && typeof it.product === "object" ? { ...it, ...it.product } : it;
    if (pi && typeof pi === "object") {
      o = { ...o, ...pi };
      if (pi.media) { addImg(pi.media.image_urls); addImg(pi.media.images); }
      if (!pick(o, ["description", "desc"]) && pi.additional && typeof pi.additional === "object") description = description || pick(pi.additional, ["description", "product_description", "desc"]);
    }
    title = title || pick(o, ["title", "name", "productName", "product_name", "productTitle"]);
    description = description || pick(o, ["description", "productDescription", "desc", "subtitle", "summary"]);
    for (const k of ["images", "imageUrls", "image_urls", "gallery", "imageList", "image_list", "productImages", "photos", "thumbnails", "image", "imageUrl", "cover", "coverUrl", "mainImage", "main_image"]) addImg(o[k]);
    const attrs = o.specifications || o.specs || o.attributes || o.productAttributes || o.properties || o.details;
    if (Array.isArray(attrs)) attrs.forEach((a) => { if (a && typeof a === "object") { const n = a.name || a.key || a.title || a.attribute; const v = a.value || a.val || (Array.isArray(a.values) ? a.values.join(", ") : ""); if (n && v) specs.push(`${n}: ${v}`); } else if (typeof a === "string") specs.push(a); });
    else if (attrs && typeof attrs === "object") Object.entries(attrs).forEach(([k, v]) => { if (typeof v === "string" || typeof v === "number") specs.push(`${k}: ${v}`); });
  }
  const text = (description || "").slice(0, 900);
  return { title: title.slice(0, 200), description: text, props: specs.slice(0, 16).join("; "), images: imgs.slice(0, 12) };
}

function apifyToken(env) {
  return env && (env.APIFY_TOKEN || env.APIFY_API_TOKEN) ? String(env.APIFY_TOKEN || env.APIFY_API_TOKEN) : "";
}
function scraperKey(env) {
  return env && (env.SCRAPER_API_KEY || env.SCRAPERAPI_KEY) ? String(env.SCRAPER_API_KEY || env.SCRAPERAPI_KEY) : "";
}
// product_id numérico do TikTok Shop (…/product/<id>, ?product_id=<id> ou "product_id":"<id>" no HTML)
function extractTikTokProductId(urlStr, html = "") {
  try {
    const u = new URL(urlStr);
    const m = u.pathname.match(/\/product\/(\d{8,})/i) || u.pathname.match(/\/(\d{12,})(?:\/|$)/);
    if (m) return m[1];
    const q = u.searchParams.get("product_id") || u.searchParams.get("productId");
    if (q && /^\d{8,}$/.test(q)) return q;
  } catch (_) {}
  const h = String(html || "").match(/"product_?[iI]d"\s*:\s*"?(\d{12,})/);
  return h ? h[1] : "";
}
// O link curto do TikTok Shop termina em https://www.tiktok.com/login?redirect_url=<produto codificado várias vezes>.
// Esse redirect carrega o product_id e o og_info (título + foto principal do cartão do produto): dá para ler sem login.
function unwrapTikTokLogin(urlStr) {
  try {
    const u = new URL(urlStr);
    if (!isTikTokHost(u.hostname) || !/^\/login/i.test(u.pathname)) return null;
    let target = String(u.searchParams.get("redirect_url") || "");
    for (let i = 0; i < 4 && target && !/^https?:\/\//i.test(target); i++) {
      try { target = decodeURIComponent(target); } catch (_) { break; }
    }
    if (!/^https?:\/\//i.test(target)) return null;
    const t = new URL(target);
    const productId = extractTikTokProductId(target) || String(t.searchParams.get("product_id") || "");
    let og = String(t.searchParams.get("og_info") || "");
    for (let i = 0; i < 4 && og && !/^\s*\{/.test(og); i++) {
      try { og = decodeURIComponent(og); } catch (_) { break; }
    }
    let title = "", image = "";
    try {
      const j = JSON.parse(og);
      title = String(j.title || "").replace(/\+/g, " ").trim();
      image = String(j.image || "").trim();
      for (let i = 0; i < 3 && image && !/^https?:\/\//i.test(image); i++) { try { image = decodeURIComponent(image); } catch (_) { break; } }
    } catch (_) {}
    if (!productId && !title) return null;
    return { productId, title, image: /^https:\/\//i.test(image) ? image : "", target };
  } catch (_) {
    return null;
  }
}
// Atores do Apify com input schema conferido na API pública (https://api.apify.com/v2/acts/<ator>/builds/default).
// O ator antigo clockworks~tiktok-shop-scraper só aceita "keywords" (busca) e devolvia 400 invalid-input para URL.
//  1) cunning_soil~tiktok-shop-product-scraper-mobile-api: productInput/productIds (ID ou URL) + region (aceita BR), sem navegador, ~US$0,01/produto
//  2) herus13~tiktok-shop-scraper: product_urls (aceita o link de compartilhamento /view/product/<id>), region; NÃO suporta BR (usa US)
function apifyActorPlans(env, url, productId) {
  const plans = [];
  const custom = env && env.APIFY_ACTOR ? String(env.APIFY_ACTOR).replace(/\//g, "~") : "";
  if (custom) plans.push({ id: custom, query: "timeout=50", input: { startUrls: [{ url }], productUrls: [url], urls: [url], ...(productId ? { productId, productIds: [productId] } : {}) } });
  plans.push({
    id: "cunning_soil~tiktok-shop-product-scraper-mobile-api",
    query: "timeout=35&memory=512",
    input: { productInput: productId || url, ...(productId ? { productIds: [productId] } : {}), region: "BR", outputMode: "full_readable" },
  });
  plans.push({
    id: "herus13~tiktok-shop-scraper",
    query: "timeout=45",
    input: { product_urls: [productId ? `https://www.tiktok.com/view/product/${productId}` : url], region: "US" },
  });
  return plans;
}
async function fetchViaApify(url, env, productId = "", diag = []) {
  const token = apifyToken(env);
  if (!token) return null;
  const deadline = Date.now() + 80000;
  for (const plan of apifyActorPlans(env, url, productId)) {
    if (Date.now() > deadline - 8000) break;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), Math.min(55000, deadline - Date.now()));
      try {
        const auth = { Authorization: `Bearer ${token}` };
        // run assíncrono: start + waitForFinish=25 (devolve assim que termina), depois lê o dataset; nunca fica preso em run-sync
        const r = await fetch(`https://api.apify.com/v2/acts/${plan.id}/runs?${plan.query}&waitForFinish=25`, {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", ...auth },
          body: JSON.stringify(plan.input),
        });
        if (!r.ok) {
          const et = (await r.text().catch(() => "")).slice(0, 200).replace(/\s+/g, " ");
          diag.push({ stage: "apify", actor: plan.id, ok: false, status: r.status, error: et });
          continue;
        }
        let run = ((await r.json().catch(() => ({}))) || {}).data || {};
        if (run.id && !/^(SUCCEEDED|FAILED|ABORTED|TIMED-OUT)$/.test(run.status || "")) {
          const r2 = await fetch(`https://api.apify.com/v2/actor-runs/${run.id}?waitForFinish=20`, { signal: ctrl.signal, headers: auth });
          run = ((await r2.json().catch(() => ({}))) || {}).data || run;
        }
        if (run.status !== "SUCCEEDED" || !run.defaultDatasetId) {
          if (run.id && run.status === "RUNNING") fetch(`https://api.apify.com/v2/actor-runs/${run.id}/abort`, { method: "POST", headers: auth }).catch(() => {});
          diag.push({ stage: "apify", actor: plan.id, ok: false, status: run.status || "sem-run" });
          continue;
        }
        const ri = await fetch(`https://api.apify.com/v2/datasets/${run.defaultDatasetId}/items?clean=true&limit=3`, { signal: ctrl.signal, headers: auth });
        const items = await ri.json().catch(() => null);
        const d = extractFromApifyItems(items, url);
        const ok = enoughProductData(d);
        diag.push({ stage: "apify", actor: plan.id, ok, items: Array.isArray(items) ? items.length : 0, images: d ? d.images.length : 0 });
        if (ok) return d;
      } finally {
        clearTimeout(timer);
      }
    } catch (e) {
      diag.push({ stage: "apify", actor: plan.id, ok: false, error: String((e && e.message) || e).slice(0, 120) });
    }
  }
  return null;
}

// V106 (cost-router): cache dos dados do link TikTok Shop por product_id no Supabase (tabela tiktok_link_cache; ver supabase/tiktok_link_cache.sql).
// Qualquer falha (tabela ausente, rede) é silenciosa: o fluxo segue para os scrapers como antes.
const LINK_CACHE_TTL_MS = 30 * 24 * 3600 * 1000;
async function linkCacheGet(env, productId) {
  try {
    if (!productId || !/^\d{6,24}$/.test(productId) || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/tiktok_link_cache?product_id=eq.${productId}&select=data,updated_at&limit=1`, {
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
    });
    if (!r.ok) return null;
    const row = (await r.json())?.[0];
    if (!row || !row.data || Date.now() - Date.parse(row.updated_at) > LINK_CACHE_TTL_MS) return null;
    return row.data;
  } catch (_) {
    return null;
  }
}
async function linkCachePut(env, productId, data) {
  try {
    if (!productId || !/^\d{6,24}$/.test(productId) || !data || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return;
    await fetch(`${env.SUPABASE_URL}/rest/v1/tiktok_link_cache?on_conflict=product_id`, {
      method: "POST",
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ product_id: productId, data, updated_at: new Date().toISOString() }),
    });
  } catch (_) {}
}

async function fetchProductLink(body, falKey, env = {}) {
  const raw = String(body.url || body.link || "").trim();
  let startUrl;
  try {
    startUrl = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).toString();
  } catch (_) {
    return { ok: false, status: 400, error: "Cole um link válido do produto (https://...)." };
  }
  if (isPrivateHost(new URL(startUrl).hostname)) return { ok: false, status: 400, error: "Cole um link válido do produto (https://...)." };

  // 1) resolve o link curto (vt.tiktok.com) seguindo Location com UA mobile até a URL canônica do produto + tenta ler a página
  let finalUrl = startUrl;
  let data = null;
  let source = "direto";
  let productId = "";
  let loginSeed = null;
  const diag = [];
  try {
    // a) segue o redirect do link curto (vt.tiktok.com) com UA mobile até a URL canônica e pega o product_id
    const page = await fetchFollowing(startUrl);
    finalUrl = canonicalProductUrl(page.finalUrl);
    const html = new TextDecoder("utf-8", { fatal: false }).decode(page.bytes);
    productId = extractTikTokProductId(page.finalUrl, html);
    const un = unwrapTikTokLogin(page.finalUrl);
    if (un) {
      loginSeed = un;
      productId = un.productId || productId;
      finalUrl = un.productId ? `https://www.tiktok.com/view/product/${un.productId}` : canonicalProductUrl(un.target);
      diag.push({ stage: "redirect", note: "link curto → tela de login; product_id e og_info extraídos", productId: !!un.productId, hasTitle: !!un.title, hasImage: !!un.image });
    }
    data = loginSeed ? null : extractFromHtml(html, page.finalUrl);
    if (html.length < 500 || !enoughProductData(data) || (looksBlockedPage(page.status, html) && !enoughProductData(data))) data = null;
  } catch (_) {
    data = null;
    finalUrl = canonicalProductUrl(startUrl);
    productId = extractTikTokProductId(startUrl);
  }
  const safeFinal = !isPrivateHost(new URL(finalUrl).hostname);
  const onTikTok = isTikTokHost(new URL(finalUrl).hostname);
  // URL canônica limpa para os scrapers
  const scrapeUrl = onTikTok && productId && !/\/(view\/)?product\/\d+/i.test(new URL(finalUrl).pathname) ? `https://www.tiktok.com/view/product/${productId}` : finalUrl;

  // b) cascata com renderização completa: 1º Apify (proxy residencial BR) → 2º ScraperAPI render+premium BR → 3º Jina Reader
  diag.push({ stage: "config", apifyConfigured: !!apifyToken(env), scraperApiConfigured: !!scraperKey(env) });
  let cacheHit = false;
  if (!data && productId) {
    const cached = await linkCacheGet(env, productId);
    if (cached && enoughProductData(cached)) { data = cached; source = "cache"; cacheHit = true; diag.push({ stage: "cache", hit: true }); }
  }
  if (!data && safeFinal && onTikTok && apifyToken(env)) {
    const ap = await fetchViaApify(scrapeUrl, env, productId, diag);
    if (enoughProductData(ap)) { data = ap; source = "apify"; }
  }
  if (!data && safeFinal && scraperKey(env)) {
    const sc = await fetchViaScraperApi(scrapeUrl, scraperKey(env), diag);
    if (enoughProductData(sc)) { data = sc; source = "scraperapi"; }
  }
  if (!data && safeFinal) {
    const j = await fetchViaJina(scrapeUrl);
    diag.push({ stage: "jina", ok: enoughProductData(j) });
    if (enoughProductData(j)) { data = j; source = "jina"; }
  }
  if (data && !cacheHit && source !== "link-compartilhado" && productId) await linkCachePut(env, productId, data);
  // 4) Sem scraper pago: usa título + foto principal do próprio link compartilhado (og_info do redirect de login)
  if (!data && loginSeed && loginSeed.image && loginSeed.title) {
    data = { title: loginSeed.title, description: "", props: "", images: [loginSeed.image] };
    source = "link-compartilhado";
  } else if (data && loginSeed && loginSeed.image && !data.images.includes(loginSeed.image)) {
    data.images.push(loginSeed.image);
  }

  if (!data) {
    return { ok: true, blocked: true, diagnostics: diag, message: "O TikTok bloqueou a leitura automática desse link (verificação anti-robô) e as alternativas gratuitas não trouxeram dados. Use o upload de Foto + Prints logo abaixo — funciona igual." };
  }
  const { title, description, props, images } = data;
  const page = { finalUrl };

  // Gemini Vision: analisa TODAS as imagens da galeria (até 12), descarta automaticamente fotos com múltiplas unidades/cores lado a lado e escolhe a foto mais limpa de 1 ÚNICA UNIDADE
  const hint = stripDemonstratives(sanitizeTrademarks(title.slice(0, 140), "pt").text);
  const candidates = images.slice(0, 12);
  const visionPrompt =
    `Você recebeu ${candidates.length} fotos da galeria completa de um anúncio de produto (numeradas de 0 a ${candidates.length - 1}, na ordem enviada). ` +
    `Título da página: "${hint}". Descrição: "${description.slice(0, 500)}". Especificações: "${props.slice(0, 500)}". ` +
    "REGRA ABSOLUTA DE TRIAGEM: inspecione TODAS as fotos e classifique cada uma com unit_count (quantas unidades/itens do produto aparecem), is_multi_variant (true se houver múltiplas unidades/cores lado a lado, mosaico de variações, kit/combo ou colagem promocional) e has_text_overlay (true se houver texto promocional/infográfico grande), além de face e back_dominant. " + NX_FACE_PROMPT_RULE +
    "Para bestIndex, DESCARTE obrigatoriamente qualquer foto com múltiplas unidades ou variações lado a lado (is_multi_variant=true ou unit_count>1) sempre que existir pelo menos 1 foto individual limpa de APENAS 1 ÚNICA UNIDADE na galeria. " +
    "Extraia SOMENTE fatos presentes nos dados; se uma característica aparece como Nenhum/Não, nunca a afirme (coloque em restrictions). " +
    'Responda APENAS com JSON válido, em português do Brasil, com EXATAMENTE as chaves: {"bestIndex": 0, "photos": [{"index": 0, "unit_count": 1, "is_multi_variant": false, "has_text_overlay": false, "face": "front", "back_dominant": false}], "productName": "2 a 6 palavras, sem marca registrada, sem preço, sem este/esse no início", "specsSummary": "ficha técnica real até 420 caracteres", "restrictions": [], "macroDetail": "60 a 140 caracteres com detalhes físicos reais para macro 100mm", "visualDescription": "80 a 220 caracteres, só características físicas visíveis de 1 ÚNICA unidade, sem texto de venda"}';

  let parsed = null;
  let model = "";
  if (candidates.length) {
    for (const m of LLM_MODELS) {
      const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model: m, image_urls: candidates, prompt: visionPrompt, temperature: 0.1, max_tokens: 650 }, 55000);
      const txt = r.ok ? extractTextOutput(r.data) : "";
      const mm = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
      if (!mm) continue;
      try { parsed = parseLooseJson(mm[0]) || JSON.parse(mm[0]); model = m; break; } catch (_) {}
    }
  }

  const scrub = (v, max) => cutAtBoundary(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""), "pt").text, max);
  const specsSummary = scrub(parsed?.specsSummary || props, 480);
  const restrictions = (Array.isArray(parsed?.restrictions) ? parsed.restrictions : []).map((x) => scrub(x, 80)).filter((x) => x.length > 2).slice(0, 6);
  const claimSpecs = `${specsSummary} ${restrictions.join(" ")}`;
  const productName = cutAtBoundary(stripDemonstratives(scrub(parsed?.productName || title, 60)), 52);
  let macroDetail = cutAtBoundary(sanitizeCopyClaims(scrub(parsed?.macroDetail, 160), { specs: claimSpecs }), 140);
  let visualDescription = cutAtBoundary(sanitizeCopyClaims(scrub(parsed?.visualDescription || description, 240), { specs: claimSpecs }), 220);

  // Classificação rigorosa de unidade única vs variações múltiplas lado a lado
  const photoAudit = new Map();
  (Array.isArray(parsed?.photos) ? parsed.photos : []).forEach((ph) => {
    const idxVal = Math.floor(Number(ph?.index));
    if (!Number.isFinite(idxVal) || idxVal < 0 || idxVal >= candidates.length) return;
    const uCount = Math.max(0, Math.floor(Number(ph?.unit_count)) || 0);
    const isMulti = ph?.is_multi_variant === true || String(ph?.is_multi_variant).toLowerCase() === "true" || uCount > 1;
    const hasTxt = ph?.has_text_overlay === true || String(ph?.has_text_overlay).toLowerCase() === "true";
    photoAudit.set(idxVal, { unit: uCount, multi: isMulti, text: hasTxt, back: nxIsBackPhoto(ph) });
  });
  const singleCleanIndexes = [];
  const singleAnyIndexes = [];
  const multiUnitIndexes = [];
  for (let i = 0; i < candidates.length; i++) {
    const f = photoAudit.get(i);
    if (!f) continue;
    if (f.unit === 1 && !f.multi) {
      singleAnyIndexes.push(i);
      if (!f.text) singleCleanIndexes.push(i);
    } else if (f.multi || f.unit > 1) {
      multiUnitIndexes.push(i);
    }
  }
  // v185: verso/tabela nutricional penalizado — sai dos pools se existir foto frontal equivalente
  const anyFrontAudited = [...photoAudit.values()].some((f) => !f.back);
  const dropBack = (arr) => { const f = arr.filter((i) => !(photoAudit.get(i) && photoAudit.get(i).back)); return f.length ? f : arr; };
  singleCleanIndexes.splice(0, singleCleanIndexes.length, ...dropBack(singleCleanIndexes));
  singleAnyIndexes.splice(0, singleAnyIndexes.length, ...dropBack(singleAnyIndexes));
  const needsFrontPhoto = photoAudit.size > 0 && !anyFrontAudited;
  const rawBest = Math.min(Math.max(0, Math.floor(Number(parsed?.bestIndex) || 0)), Math.max(0, candidates.length - 1));
  let bestIdx = rawBest;
  let needsIsolation = false;
  if (singleCleanIndexes.length) {
    bestIdx = singleCleanIndexes.includes(rawBest) ? rawBest : singleCleanIndexes[0];
  } else if (singleAnyIndexes.length) {
    bestIdx = singleAnyIndexes.includes(rawBest) ? rawBest : singleAnyIndexes[0];
  } else if (photoAudit.size) {
    // Todas as imagens da galeria têm múltiplas unidades/variações -> sinaliza isolamento obrigatório via FLUX 3 Edit + birefnet
    const noTextPool = [...photoAudit.keys()].filter((i) => !photoAudit.get(i).text);
    bestIdx = noTextPool.length ? noTextPool[0] : rawBest;
    needsIsolation = true;
  }

  {
    const visualRefImgs = (singleCleanIndexes.length ? singleCleanIndexes : (singleAnyIndexes.length ? singleAnyIndexes : [bestIdx])).slice(0, 3).map((i) => candidates[i]).filter(Boolean);
    const fx = await ensureVisualFields({ macroDetail, visualDescription }, { title: productName || title, description, specs: specsSummary || props }, visualRefImgs.length ? visualRefImgs : candidates.slice(0, 3), falKey);
    macroDetail = fx.macroDetail; visualDescription = fx.visualDescription;
  }

  // Tenta baixar primeiro as fotos individuais válidas (nunca baixa foto multi-variação se houver foto de 1 unidade acessível)
  const downloadOrder = [
    bestIdx,
    ...singleCleanIndexes.filter((i) => i !== bestIdx),
    ...singleAnyIndexes.filter((i) => i !== bestIdx && !singleCleanIndexes.includes(i)),
    ...candidates.map((_, i) => i).filter((i) => i !== bestIdx && !singleAnyIndexes.includes(i)),
  ].slice(0, 5);
  let imageUrl = "";
  let imageDataUrl = "";
  let pickedFinalIdx = bestIdx;
  const referer = new URL(page.finalUrl).origin + "/";
  for (const i of downloadOrder) {
    imageDataUrl = await downloadImageAsDataUrl(candidates[i], referer);
    if (imageDataUrl) { imageUrl = candidates[i]; pickedFinalIdx = i; break; }
  }
  if (!imageDataUrl) {
    return { ok: true, blocked: true, message: "Achei o produto, mas o servidor da loja não liberou o download das fotos. Use o upload de Foto + Prints logo abaixo." };
  }
  if (multiUnitIndexes.includes(pickedFinalIdx)) needsIsolation = true;
  return {
    ok: true,
    blocked: false,
    diagnostics: diag,
    finalUrl: page.finalUrl,
    pageTitle: title,
    productName,
    specsSummary,
    restrictions,
    macroDetail,
    visualDescription,
    images: candidates,
    bestIndex: pickedFinalIdx,
    singleUnitIndexes: singleAnyIndexes,
    multiUnitIndexes,
    needsIsolation: needsIsolation && !needsFrontPhoto,
    needsFrontPhoto,
    frontPhotoWarning: needsFrontPhoto ? NX_FRONT_PHOTO_WARNING : "",
    imageUrl,
    imageDataUrl,
    model: model || "sem-visao",
    source,
  };
}

// Gemini Vision: diz quais fotos mostram APENAS UMA unidade do produto (e quais são kits com várias unidades/cores)
async function pickSingleUnitPhoto(body, falKey) {
  const mime = typeof body?.mimeType === "string" && body.mimeType.startsWith("image/") ? body.mimeType : "image/jpeg";
  const imgs = (Array.isArray(body?.images) ? body.images : [])
    .map((x) => normalizeSingleImage(x, mime))
    .filter(Boolean)
    .slice(0, 8);
  if (!imgs.length) return { ok: false, singleUnitIndexes: [], multiUnitIndexes: [], bestIndex: -1, error: "sem imagens" };
  const prompt =
    `Você recebeu ${imgs.length} foto(s) do MESMO produto, numeradas de 0 a ${imgs.length - 1} na ordem enviada. ` +
    "Para CADA foto, diga se ela mostra EXATAMENTE UMA única unidade do produto (single) ou se mostra 2 ou mais unidades, variações de cor lado a lado, kit, combo ou colagem (multi). " +
    "Fotos com o produto sozinho, inteiro e nítido, mesmo com fundo branco, são single só se houver UM produto, SEM caixa, embalagem, blister ou cartela ao lado; se aparecerem 2 ou mais produtos (ex.: um preto, um rosa e um branco juntos) OU o produto junto da caixa/embalagem, é multi. " +
    NX_FACE_PROMPT_RULE +
    'Responda APENAS com JSON válido: {"single":[índices],"multi":[índices],"back":[índices de fotos de verso/tabela nutricional],"best":índice da melhor foto single FRONTAL (produto inteiro, único, nítido, sem texto promocional grande) ou -1}.';
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: imgs, prompt, temperature: 0.1, max_tokens: 300 }, 40000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const clean = (a) => (Array.isArray(a) ? a.map((n) => Math.floor(Number(n))).filter((n) => Number.isFinite(n) && n >= 0 && n < imgs.length) : []);
      const single = clean(p.single);
      const multi = clean(p.multi).filter((n) => !single.includes(n));
      const backIdx = clean(p.back);
      const frontSingles = single.filter((n) => !backIdx.includes(n));
      let best = Math.floor(Number(p.best));
      const pool = frontSingles.length ? frontSingles : single;
      if (!pool.includes(best)) best = pool.length ? pool[0] : -1;
      const needsFrontPhoto = backIdx.length > 0 && imgs.every((_, n) => backIdx.includes(n) || multi.includes(n)); // v185: só verso/tabela enviada
      return { ok: true, singleUnitIndexes: single, multiUnitIndexes: multi, backIndexes: backIdx, frontIndexes: frontSingles, bestIndex: best, needsFrontPhoto, frontPhotoWarning: needsFrontPhoto ? NX_FRONT_PHOTO_WARNING : "", model };
    } catch (_) {}
  }
  return { ok: false, singleUnitIndexes: [], multiUnitIndexes: [], bestIndex: -1, error: "visão indisponível" };
}

// Texto genérico/placeholder ou em inglês nunca vale para os campos de direção visual
const GENERIC_FIELD_RX = /textura do material|bordas e encaixes|detalhes? do produto|acabamento do produto|the image shows|this image|the product (?:is|has)|a imagem mostra/i;
const fieldBad = (txt, min) => { const t = String(txt || "").trim(); return t.length < min || looksEnglish(t) || GENERIC_FIELD_RX.test(t); };

// 1 chamada extra (só quando faltou/veio genérico/inglês): reescreve os dois campos em PT-BR, específicos e com UMA única unidade
async function rewriteVisualFields(ctx, imgs, falKey) {
  const prompt =
    `Produto: "${String(ctx.title || "").slice(0, 160)}". Descrição do anúncio: "${String(ctx.description || "").slice(0, 600)}". Especificações: "${String(ctx.specs || "").slice(0, 500)}". ` +
    "Olhe as fotos (se houver) e escreva em PORTUGUÊS DO BRASIL, nunca em inglês, sem marcas registradas. " +
    '1) macro_detail: os 3 detalhes físicos reais mais impressionantes DESTE produto específico (materiais reais, acabamento, mecanismo, lâmina, engrenagem, costura, textura, LED etc.), separados por vírgula, 80 a 200 caracteres, NUNCA genérico como uma frase genérica que serviria para qualquer objeto. ' +
    "2) visual_description: 200 a 340 caracteres descrevendo UMA ÚNICA unidade na cor principal: formato exato, peças, botões, proporções, materiais e funcionalidades; nunca descreva par, kit ou duplicata; nunca comece com \"A imagem mostra\". " +
    'Responda APENAS com JSON válido: {"macro_detail": "...", "visual_description": "..."}';
  for (const model of LLM_MODELS) {
    const payload = imgs && imgs.length ? { model, image_urls: imgs.slice(0, 4), prompt, temperature: 0.2, max_tokens: 700 } : { model, prompt, temperature: 0.2, max_tokens: 700 };
    const r = await falSyncFetch(imgs && imgs.length ? "fal-ai/any-llm/vision" : "fal-ai/any-llm", falKey, payload, 30000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const sc = (v, max) => cutAtBoundary(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""), "pt").text, max);
      const macroDetail = singleUnitText(sc(p.macro_detail, 200)), visualDescription = singleUnitText(sc(p.visual_description, 340));
      if (!fieldBad(macroDetail, 20) || !fieldBad(visualDescription, 40)) return { macroDetail: fieldBad(macroDetail, 20) ? "" : macroDetail, visualDescription: fieldBad(visualDescription, 40) ? "" : visualDescription };
    } catch (_) {}
  }
  return { macroDetail: "", visualDescription: "" };
}
async function ensureVisualFields(fields, ctx, imgs, falKey) {
  let { macroDetail, visualDescription } = fields;
  if (fieldBad(macroDetail, 20)) macroDetail = "";
  if (fieldBad(visualDescription, 40)) visualDescription = "";
  if (!macroDetail || !visualDescription) {
    const r = await rewriteVisualFields(ctx, imgs, falKey);
    macroDetail = macroDetail || r.macroDetail;
    visualDescription = visualDescription || r.visualDescription;
  }
  return { macroDetail, visualDescription };
}

// UMA chamada Gemini 2.5 Flash: varre TODA a galeria (até 12 fotos), descarta variações múltiplas lado a lado, escolhe a foto limpa de 1 ÚNICA UNIDADE, prints de specs e campos reais
// v185: TRIAGEM FRONTAL OBRIGATÓRIA — face frontal (marca/logotipo/nome) vs verso/lateral (tabela nutricional, código de barras, bula, ANVISA, texto legal)
const NX_FACE_PROMPT_RULE =
  "CLASSIFIQUE a FACE de cada foto em face: \"front\" (frente principal com marca/logotipo/nome do produto em destaque), \"back\" (verso/lateral dominado por tabela nutricional, código de barras, bula, registro ANVISA, lista de ingredientes ou texto legal) ou \"side\" (lateral sem marca) e informe back_dominant (true se tabela nutricional/código de barras/bula/texto legal domina a imagem). " +
  "NUNCA escolha como foto principal uma foto de verso/tabela nutricional se existir qualquer foto frontal do produto. ";
function nxIsBackPhoto(ph) {
  if (!ph) return false;
  const face = String(ph.face || "").toLowerCase();
  const bd = ph.back_dominant === true || String(ph.back_dominant).toLowerCase() === "true";
  return bd || /^(back|verso|rear|traseira|costas|legal)/.test(face);
}
const NX_FRONT_PHOTO_WARNING = "Só encontrei foto do VERSO/tabela nutricional do produto. Envie a foto FRONTAL (com marca/logotipo/nome do produto) antes de gerar o Hero PNG — a NEXORA não inventa rótulo.";

async function triageProductPhotos(body, falKey) {
  const mime = typeof body?.mimeType === "string" && body.mimeType.startsWith("image/") ? body.mimeType : "image/jpeg";
  const imgs = (Array.isArray(body?.images) ? body.images : [])
    .map((x) => normalizeSingleImage(x, mime))
    .filter(Boolean)
    .slice(0, 8); // v173: até 8 miniaturas (512px no navegador) numa única chamada de visão
  if (!imgs.length) return { ok: false, error: "sem imagens" };
  const hint = stripDemonstratives(sanitizeTrademarks(String(body.productHint || "").slice(0, 120), "pt").text);
  const ctxTitle = String(body.pageTitle || "").slice(0, 160), ctxDesc = String(body.pageDescription || "").slice(0, 500), ctxSpecs = String(body.pageSpecs || "").slice(0, 400);
  const prompt =
    `Você recebeu ${imgs.length} foto(s) da galeria completa de um anúncio do MESMO produto, numeradas de 0 a ${imgs.length - 1} na ordem enviada. ` +
    (hint ? `Dica do vendedor: "${hint}". ` : "") +
    "Tarefas: (1) clean_product_index = índice da foto mais limpa que mostra SOMENTE APENAS 1 ÚNICA UNIDADE do produto sozinho, SEM várias cores/unidades lado a lado, SEM mosaico de variações, SEM colagem promocional e SEM caixa/embalagem (NUNCA escolha foto com múltiplas variações se existir qualquer foto individual na galeria). " +
    "PRIORIDADE PRODUTO MONTADO: se existirem fotos com o produto COMPLETO/MONTADO com seu acessório principal encaixado (ex.: aspirador com bocal extensor montado, ferramenta com broca/ponteira, copo com tampa e canudo), escolha essa foto como clean_product_index (ainda de 1 única unidade); NUNCA escolha só o corpo desmontado quando houver foto montada. " +
    "(2) print_indices = até 3 índices (diferentes do clean_product_index) de fotos com texto, tabelas de especificações ou detalhes técnicos. " +
    "(3) product_name = nome comercial curto (2 a 6 palavras) em português, sem marcas registradas, sem preço, sem emojis. " +
    (ctxTitle || ctxDesc || ctxSpecs ? `Dados do anúncio — título: "${ctxTitle}"; descrição: "${ctxDesc}"; especificações: "${ctxSpecs}". ` : "") +
    '(4) macro_detail = os 3 detalhes físicos reais mais impressionantes DESTE produto específico (materiais reais, acabamento, mecanismo, lâmina, engrenagem, costura, textura, LED etc.), separados por vírgula, 80 a 200 caracteres, NUNCA genérico. ' +
    "(5) visual_description = 200 a 340 caracteres descrevendo UMA ÚNICA unidade na cor principal: formato exato, peças, botões, proporções, materiais e funcionalidades vistos nas fotos e no anúncio; nunca descreva par, kit ou duplicata; nunca comece com \"A imagem mostra\"; sem texto de venda e sem marcas. " +
    "(6) photos = para CADA foto (todas de 0 a " + (imgs.length - 1) + ") informe unit_count (número exato de unidades visíveis), is_multi_variant (true se houver múltiplas unidades/cores lado a lado, mosaico de variações, kit/combo ou colagem promocional) e has_text_overlay (true se tem texto promocional, infográfico, selo ou tabela) e is_assembled (true se o produto aparece COMPLETO, inteiro e MONTADO com o acessório principal encaixado/acoplado; false se for só o corpo desmontado ou só o acessório solto), além de face e back_dominant. " + NX_FACE_PROMPT_RULE +
    "Tudo em português do Brasil. Responda APENAS com JSON válido, sem markdown: " +
    '{"clean_product_index": 0, "print_indices": [1, 2], "product_name": "...", "macro_detail": "...", "visual_description": "...", "photos": [{"index": 0, "unit_count": 1, "is_multi_variant": false, "has_text_overlay": false, "is_assembled": true, "face": "front", "back_dominant": false}]}';
  let lastErr = "";
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: imgs, prompt, temperature: 0.1, max_tokens: 700 }, 50000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*/);
    if (!m) { lastErr = "resposta sem JSON"; continue; }
    let p;
    p = parseLooseJson(m[0]);
    if (!p) { lastErr = "JSON inválido"; continue; }
    const idx = (n) => { n = Math.floor(Number(n)); return Number.isFinite(n) && n >= 0 && n < imgs.length ? n : -1; };
    const clean = idx(p.clean_product_index);
    const prints = (Array.isArray(p.print_indices) ? p.print_indices : []).map(idx).filter((n, i, a) => n >= 0 && n !== clean && a.indexOf(n) === i).slice(0, 3);
    const scrub = (v, max) => cutAtBoundary(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""), "pt").text, max);
    const productName = cutAtBoundary(stripDemonstratives(scrub(p.product_name, 60)), 52);
    const fixed = await ensureVisualFields(
      { macroDetail: singleUnitText(cutAtBoundary(scrub(p.macro_detail, 220), 200)), visualDescription: singleUnitText(cutAtBoundary(scrub(p.visual_description, 360), 340)) },
      { title: productName || ctxTitle || hint, description: ctxDesc, specs: ctxSpecs },
      imgs,
      falKey
    );
    if (clean < 0 && !productName) { lastErr = "triagem vazia"; continue; }
    // v116: BLINDAGEM ABSOLUTA — descarta automaticamente qualquer foto com múltiplas unidades/cores lado a lado ou colagem promocional;
    // hierarquia: (1) unit===1 && !multi && !text → (2) unit===1 && !multi → (3) se todas forem multi, needsIsolation=true (FLUX 3 Edit + birefnet).
    const info = new Map();
    (Array.isArray(p.photos) ? p.photos : []).forEach((ph) => {
      const i = idx(ph && ph.index);
      if (i < 0) return;
      const unit = Math.max(0, Math.floor(Number(ph.unit_count)) || 0);
      const multi = ph.is_multi_variant === true || String(ph.is_multi_variant).toLowerCase() === "true" || unit > 1;
      const text = ph.has_text_overlay === true || String(ph.has_text_overlay).toLowerCase() === "true";
      const asm = ph.is_assembled === true || String(ph.is_assembled).toLowerCase() === "true";
      info.set(i, { unit, multi, text, asm, back: nxIsBackPhoto(ph) });
    });
    const sizeOf = (i) => String(imgs[i] || "").length;
    const validClean = [];
    const validSingleAny = [];
    const multiUnitIndexes = [];
    for (let i = 0; i < imgs.length; i++) {
      const f = info.get(i);
      if (!f) continue;
      if (f.unit === 1 && !f.multi) {
        validSingleAny.push(i);
        if (!f.text) validClean.push(i);
      } else if (f.multi || f.unit > 1) {
        multiUnitIndexes.push(i);
      }
    }
    // v185: penalização severa de verso/tabela nutricional — só entra nos pools se NÃO houver nenhuma foto frontal equivalente
    const frontOnly = (arr) => { const f = arr.filter((i) => !(info.get(i) && info.get(i).back)); return f.length ? f : arr; };
    const frontClean = frontOnly(validClean), frontSingle = frontOnly(validSingleAny);
    validClean.splice(0, validClean.length, ...frontClean); validSingleAny.splice(0, validSingleAny.length, ...frontSingle);
    let chosen = clean >= 0 && !(info.get(clean) && info.get(clean).back && [...info.values()].some((f) => !f.back)) ? clean : 0;
    let needsIsolation = false;
    // v173: foto MONTADA (acessório encaixado) de 1 única unidade tem prioridade absoluta sobre o critério de tamanho
    const asmClean = validClean.filter((i) => info.get(i).asm), asmAny = validSingleAny.filter((i) => info.get(i).asm);
    const anyAssembled = [...info.values()].some((f) => f.asm);
    if (asmClean.length) {
      chosen = asmClean.slice().sort((a, b) => sizeOf(b) - sizeOf(a))[0];
    } else if (asmAny.length) {
      chosen = asmAny.slice().sort((a, b) => sizeOf(b) - sizeOf(a))[0];
    } else if (validClean.length) {
      chosen = validClean.slice().sort((a, b) => sizeOf(b) - sizeOf(a))[0];
    } else if (validSingleAny.length) {
      // Ainda assim é 1 única unidade (melhor que foto multi-variação lado a lado!)
      chosen = validSingleAny.slice().sort((a, b) => sizeOf(b) - sizeOf(a))[0];
    } else if (info.size) {
      // TODAS as fotos da galeria têm múltiplas variações -> isola obrigatoriamente 1 unidade principal via FLUX 3 Edit + birefnet
      const noText = [...info.keys()].filter((i) => !info.get(i).text);
      const pool = noText.length ? noText : [...info.keys()];
      chosen = pool.slice().sort((a, b) => sizeOf(b) - sizeOf(a))[0];
      needsIsolation = true;
    }
    const unitCounts = imgs.map((_, i) => (info.get(i) ? info.get(i).unit : null));
    const frontIndexes = [...info.keys()].filter((i) => !info.get(i).back), backIndexes = [...info.keys()].filter((i) => info.get(i).back);
    const needsFrontPhoto = info.size > 0 && frontIndexes.length === 0 && backIndexes.length > 0; // v185: só verso/tabela enviada → pedir a frontal
    if (needsFrontPhoto) needsIsolation = false;
    // v173: nenhuma foto com acessório acoplado, mas o anúncio cita bocal/escova/2 em 1 → descrição pede o produto completo montado (ativa a regra no KF1/KF2)
    let visDesc = fixed.visualDescription;
    if (!anyAssembled && accessoryCueFor(`${ctxTitle} ${ctxDesc} ${ctxSpecs} ${productName}`) && !ACCESSORY_CUE_RX.test(String(visDesc || ""))) visDesc = cutAtBoundary(String(visDesc || "") + " Produto completo com o bocal/acessório padrão encaixado.", 340);
    return {
      ok: true,
      model,
      cleanProductIndex: chosen,
      singleUnitIndexes: validSingleAny,
      multiUnitIndexes,
      printIndices: prints.filter((n) => n !== chosen),
      productName,
      macroDetail: fixed.macroDetail,
      visualDescription: visDesc,
      needsIsolation,
      unitCounts,
      assembledFound: anyAssembled,
      frontIndexes,
      backIndexes,
      needsFrontPhoto,
      frontPhotoWarning: needsFrontPhoto ? NX_FRONT_PHOTO_WARNING : "",
    };
  }
  return { ok: false, error: lastErr || "visão indisponível" };
}

// v97: preenche DE VERDADE macro + descricao visual (PT-BR especificos) lendo a foto da unica unidade + titulo + prints
// V107: a descrição descreve EXCLUSIVAMENTE a unidade única isolada — corta qualquer menção a várias unidades/cores/kit
const MULTI_UNIT_RX = /(\b(dois|duas|tr[eê]s|quatro|cinco|seis|2|3|4|5|6)\s+(produtos?|unidades?|pe[cç]as?|cortadores?|itens?|cores|modelos?|op[cç][oõ]es|varia[cç][oõ]es)\b|\b(kit|conjunto|combo|par)\s+(com|de)\b|\b(v[aá]rias|diversas|m[uú]ltiplas)\s+(unidades?|cores|op[cç][oõ]es|varia[cç][oõ]es)\b|\bvaria[cç][oõ]es\s+de\s+cor\b|\bop[cç][oõ]es\s+de\s+cores?\b|\bunidades?\s+coloridas?\b|\bmodelos?\s+diferentes\b|\blado a lado\b|\b(em|nas)\s+(v[aá]rias|diversas)\s+cores\b)/gi;
function singleUnitText(text) {
  const t = String(text || "").split(/(?<=[.;!?])\s+/).filter((sn) => !(new RegExp(MULTI_UNIT_RX.source, "i")).test(sn)).join(" ").trim();
  return t;
}

async function fillVisualFields(body, falKey) {
  const mime = "image/jpeg";
  const main = normalizeSingleImage(body?.image, mime);
  if (!main) return { ok: false, error: "envie image" };
  const prints = (Array.isArray(body?.prints) ? body.prints : []).slice(0, 3).map((x) => normalizeSingleImage(x, mime)).filter(Boolean);
  const imgs = [main, ...prints];
  const ctx = {
    title: stripDemonstratives(sanitizeTrademarks(String(body?.productName || "").slice(0, 160), "pt").text),
    description: String(body?.pageDescription || body?.description || "").slice(0, 500),
    specs: String(body?.pageSpecs || body?.specsSummary || "").slice(0, 400),
  };
  const r = await rewriteVisualFields(ctx, imgs, falKey);
  const macro = singleUnitText(cutAtBoundary(String(r?.macroDetail || ""), 200));
  const visual = singleUnitText(cutAtBoundary(String(r?.visualDescription || ""), 340));
  if (fieldBad(macro, 20) || fieldBad(visual, 40)) return { ok: false, error: "campos genericos" };
  return { ok: true, macroDetail: macro, visualDescription: visual };
}

// Gemini 2.5 Flash compara um ângulo gerado com o Frontal (Imagem 1): mesma unidade, peças salientes/rodas/discos/botões intactos e visíveis?
async function verifyAngleFidelity(body, falKey) {
  const mime = "image/jpeg";
  const ref = normalizeSingleImage(body?.referenceImage, mime);
  const cand = normalizeSingleImage(body?.candidateImage, mime);
  if (!ref || !cand) return { ok: false, error: "envie referenceImage e candidateImage" };
  const prompt =
    "Image 0 is the reference product (front view). Image 1 is a generated angle of the same product. " +
    "Does Image 1 show the EXACT same single product with all protruding parts, wheels, dials, buttons, and silhouette intact and clearly visible (not hidden in a narrow edge-on view and not missing parts)? " +
    'Also answer faithful=false if there are duplicate units, a different color, packaging, hands, or a different product. Answer ONLY with JSON: {"faithful": true or false, "reason": "short reason"}';
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: [ref, cand], prompt, temperature: 0, max_tokens: 200 }, 25000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      return { ok: true, faithful: p.faithful !== false && String(p.faithful).toLowerCase() !== "false", reason: String(p.reason || "").slice(0, 200), model };
    } catch (_) {}
  }
  return { ok: false, error: "visão indisponível" };
}

// ===========================================================================
// v96: DIRETOR CRIATIVO IA (Gemini 2.5 Flash com VISAO) — essencia real do produto + roteiro PT-BR + cenario unico, sem caixas de nicho
// ===========================================================================
const DIRECTOR_STYLE_DNA =
  "Estilo cinematografico (apenas camera, ritmo, luz e composicao, nunca o conteudo): cortes secos de ~2,5s, movimento de camera suave e continuo (dolly, punch zoom, whip zoom), luz de estudio suave e direcional com reflexos controlados, composicao Hollywood com produto em destaque, fundo desfocado com profundidade, paleta coerente do inicio ao fim.";
const DIRECTOR_INCOMPAT_RX = /(espalh\w*|absorv\w*|textura\s+leve|pele\s+hidratad\w*|hidrat\w*|s[eé]rum|serum|cremos\w*|creme|lo[cç][aã]o|f[oó]rmula|aplic(a|ar|ando|[aá]vel)\b|sabor|del[ií]cios\w*|caimento|tecido)/i;
// v8.6 — avaliação EDITORIAL heurística de roteiros (especificidade, clareza, desejo, persuasão, credibilidade, naturalidade, intenção comercial). NÃO é taxa de conversão comprovada.
const V86_CLAIM_RX = /(?:[úu]ltim[ao]s?\s+unidades|s[óo]\s+hoje|oferta\s+rel[âa]mpago|corre\s+que|estoque\s+acabando|milhares\s+de\s+clientes|clientes\s+(?:amaram|aprovam)|depoimento|o\s+melhor\s+do\s+(?:mundo|brasil)|n[úu]mero\s+1|resultado\s+garantido|garantimos|100\s*%\s+(?:eficaz|garantido)|milagr)/i;
function v86ScoreScript(text, name) {
  const t = String(text || ""), words = t.split(/\s+/).filter(Boolean), sents = t.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (V86_CLAIM_RX.test(t)) return -1;
  const cliche = (t.match(new RegExp(SCRIPT_CLICHE_RX.source, "gi")) || []).length, uniq = new Set(words.map((w) => w.toLowerCase())).size / Math.max(1, words.length);
  const spec = (t.match(/\b\d+[\d.,]*\s*(?:g|kg|ml|mah|w|h|cm|mm|x|horas?|dias?|doses?|n[íi]veis)\b/gi) || []).length;
  let sc = 4 + Math.min(3, spec) + (/[?!]/.test(sents[0] || "") ? 1.5 : 0) + uniq * 2 + (/(clique|toque|garanta|pe[çc]a|compre|chame|acesse|confira)/i.test(t) ? 1.5 : 0) + (name && t.toLowerCase().includes(String(name).toLowerCase()) ? 1 : 0);
  sc -= cliche * 2 + Math.max(0, (words.length / Math.max(1, sents.length)) - 12) * 0.4; return Number(sc.toFixed(2));
}
// v8.6 — direção vocal por energia comercial. Só parâmetros REALMENTE suportados: ElevenLabs multilingual-v2 (stability, similarity_boost, style, speed) e MiniMax speech-02-hd (voice_setting.emotion, speed, pitch; pausa "<#s#>" no texto).
function v86VoiceDirection(body) {
  const th = String(body?.theme || body?.niche || body?.kind || "").toLowerCase(), hi = /sport|fit|supl|tech|auto|tool|gamer|energ/.test(th), lo = /beauty|luxo|luxury|perfum|joia|jewel|skin|home|decor/.test(th);
  return { stability: hi ? 0.32 : lo ? 0.5 : 0.4, style: hi ? 0.55 : lo ? 0.3 : 0.42, similarity: 0.8, speedBias: hi ? 1.06 : lo ? 1.0 : 1.03, emotion: hi ? "happy" : "neutral", pauseAfterHook: 0.28 };
}
async function creativeDirector(body, falKey) {
  const img = normalizeSingleImage(body?.image || body?.directorImage, "image/jpeg");
  if (!img) return { ok: false, error: "envie a foto do produto (image)" };
  const nome = cleanInlineText(String(body?.productName || body?.nomeProduto || ""), 160);
  const desc = cleanInlineText(String(body?.description || body?.visualDescription || ""), 400);
  const specs = cleanInlineText(String(body?.specsSummary || ""), 500);
  const macroField = cleanInlineText(String(body?.macroDetail || ""), 240);
  const sec = Number(body?.durationSec || body?.sec || 10) || 10;
  const targetChars = scriptRangeFor(sec).target;
  const universe = cleanInlineText(String(body?.universeScene || ""), 300);
  const ctaPlat = String(body?.platform || "tiktok").toLowerCase().includes("shopee") ? "termine com UMA CTA forte de benefício" : "abra com um GANCHO FORTÍSSIMO nos 2 primeiros segundos (quebra de padrão ou dor direta resolvida na hora; nunca abertura morna/descritiva) e termine com UMA CTA contendo exatamente 'clique na sacolinha aqui embaixo' (PROIBIDO 'carrinho', 'link abaixo', 'link na bio', falsa escassez e repetir na CTA expressões da abertura)";
  const extraImgs = (Array.isArray(body?.images) ? body.images : []).slice(0, 2).map((x) => normalizeSingleImage(x, "image/jpeg")).filter(Boolean);
  const imageUrls = [img, ...extraImgs];

  const build = (rejected) => [
    "Voce e o DIRETOR CRIATIVO de anuncios de TikTok Shop. Olhe a(s) foto(s) do produto e o titulo e descreva APENAS o que o objeto realmente e.",
    nome ? `Titulo do anuncio: "${nome}".` : "",
    desc ? `Descricao visual: ${desc}.` : "",
    macroField ? `Detalhe tecnico para super macro: ${macroField}.` : "",
    specs ? `Ficha tecnica real: ${specs}.` : "",
    DIRECTOR_STYLE_DNA,
    universe ? `O usuario escolheu manualmente o universo visual: "${universe}". O cenario DEVE usar esse universo (ele e a ancora de universo/paleta; cada corte variara o micro-ambiente dentro dele).` : "O cenario unico deve ser sob medida para o produto visto na foto sobre uma superficie natural limpa (bancada de marmore, madeira escovada ou concreto polido), SEM pedestais, SEM suportes plasticos e SEM brilho ou aura neon artificial.",
    `Responda SOMENTE com JSON valido (sem markdown) com EXATAMENTE as chaves: {"productName": "nome comercial curto em portugues", "productCategoryType": "solid_tool_device" | "cosmetic_liquid" | "wearable_accessory" | "home_decor" | "food_beverage" | "automotive" | "pet" | "general", "macroDetail": "6 a 18 palavras em portugues com os 3 detalhes fisicos REAIS e visiveis deste produto para macro 100mm (material, mecanismo, acabamento, costura, lamina, LED...)", "visualDescription": "somente caracteristicas fisicas visiveis em portugues (formato, cor, materiais, partes)", "realProductEssence": "em portugues, 1 a 3 frases: o que o produto e, como funciona na pratica e seus beneficios reais; PROIBIDO inventar atributos de cosmetico, creme, comida ou roupa se o objeto nao for isso", "isCosmeticOrLiquid": true ou false (true SOMENTE se for creme, liquido, sérum, perfume ou cosmetico), "narrationScriptPTBR": "roteiro comercial persuasivo em portugues do Brasil, entre ${Math.round(targetChars * 0.9)} e ${Math.round(targetChars * 1.1)} caracteres, falando 100% das funcoes reais do produto visto na foto: gancho forte (ate 8 palavras) > beneficio concreto > prova > CTA final em que voce ${ctaPlat}. Sem marcas registradas, sem preco, sem escassez falsa", "scriptAlternatives": ["TRES roteiros alternativos completos, cada um com abordagem diferente (dor→solucao, desejo/aspiracao, demonstracao/diferencial), cada um iniciando por um dos 5 superganchos ESPECIFICOS ao produto que voce considerou (nunca frases genericas), mesmas regras de tamanho, CTA final e proibicoes: nenhuma urgencia/escassez/depoimento/beneficio inventado"], "singleUnifiedStudioScene": "(lockedStudioScene) em INGLES, 1 UNICO cenario cinematografico de estudio, com elementos fixos de primeiro plano e de segundo plano (fundo desfocado), sem pessoas, sem maos, SEM comida, carne, manteiga, prato, fogao, geladeira ou pia, sem outros produtos"}.`,
    rejected ? `ATENCAO: a versao anterior foi REJEITADA por conter palavras incompativeis com este objeto (${rejected}). Reescreva sem elas, falando so das funcoes reais do produto.` : "",
  ].filter(Boolean).join("\n");

  let rejected = "";
  let last = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    let parsed = null;
    let usedModel = "";
    for (const model of LLM_MODELS) {
      const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, tier: "flash", image_urls: imageUrls, prompt: build(rejected), temperature: attempt === 0 ? 0.6 : 0.9, max_tokens: 1300 }, 40000);
      const txt = r.ok ? extractTextOutput(r.data) : "";
      const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
      if (!m) continue;
      try { parsed = parseLooseJson(m[0]);
      if (!parsed) throw new Error("json"); usedModel = model; break; } catch (_) {}
    }
    if (!parsed) continue;
    const essence = cleanInlineText(String(parsed.realProductEssence || ""), 600);
    const scene = cleanInlineText(String(parsed.singleUnifiedStudioScene || ""), 500);
    const catType = String(parsed.productCategoryType || "general").toLowerCase().trim();
    const isCosmetic = catType === "cosmetic_liquid" || (!parsed.productCategoryType && (parsed.isCosmeticOrLiquid === true || String(parsed.isCosmeticOrLiquid).toLowerCase() === "true"));
    const dirName = cleanInlineText(String(parsed.productName || ""), 120);
    const dirMacro = cleanInlineText(String(parsed.macroDetail || ""), 220);
    const dirVisual = cleanInlineText(String(parsed.visualDescription || ""), 400);
    let script = String(parsed.narrationScriptPTBR || "").replace(/\s+/g, " ").trim();
    script = sanitizeCopyClaims(sanitizeTrademarks(script, "pt").text, { specs });
    { /* v8.6: escolhe o melhor entre o roteiro principal e as 3 alternativas por avaliação editorial (não é taxa de conversão) */
      const alts = (Array.isArray(parsed.scriptAlternatives) ? parsed.scriptAlternatives : []).map((x) => sanitizeCopyClaims(sanitizeTrademarks(String(x || "").replace(/\s+/g, " ").trim(), "pt").text, { specs })).filter((x) => x.length >= 60 && x.length <= targetChars * 1.3);
      let bestSc = v86ScoreScript(script, dirName); for (const c of alts) { const v = v86ScoreScript(c, dirName); if (v > bestSc) { bestSc = v; script = c; } }
    }
    last = { essence, scene, isCosmetic, script, usedModel, catType, dirName, dirMacro, dirVisual };
    const bad = !isCosmetic && script ? (script.match(new RegExp(DIRECTOR_INCOMPAT_RX.source, "gi")) || []) : [];
    if (script.length >= 60 && scene && !bad.length) {
      return { ok: true, productName: dirName, productCategoryType: catType, macroDetail: dirMacro, visualDescription: dirVisual, lockedStudioScene: scene, realProductEssence: essence, isCosmeticOrLiquid: isCosmetic, narrationScriptPTBR: expandPtBrUnitsForSpeech(script), singleUnifiedStudioScene: scene, model: usedModel, attempts: attempt + 1 };
    }
    rejected = bad.length ? Array.from(new Set(bad.map((w) => w.toLowerCase()))).join(", ") : "roteiro ou cenario vazio";
  }
  if (last && last.scene) {
    // ultimo recurso: remove as frases incompativeis; se sobrar pouco, devolve sem roteiro (o cliente usa o modelo local)
    const sentences = last.script.split(/(?<=[.!?])\s+/).filter((sn) => last.isCosmetic || !DIRECTOR_INCOMPAT_RX.test(sn));
    const cleaned = sentences.join(" ").trim();
    return { ok: true, productName: last.dirName, productCategoryType: last.catType, macroDetail: last.dirMacro, visualDescription: last.dirVisual, lockedStudioScene: last.scene, realProductEssence: last.essence, isCosmeticOrLiquid: last.isCosmetic, narrationScriptPTBR: cleaned.length >= 120 ? expandPtBrUnitsForSpeech(cleaned) : "", singleUnifiedStudioScene: last.scene, model: last.usedModel, attempts: 3, scriptRejected: cleaned.length < 120 };
  }
  return { ok: false, error: "visão indisponível" };
}

// v7.8: auditoria VISUAL do still de ação ANTES de gerar o vídeo: luvas/boxe em cena que não é de combate e anatomia deformada reprovam o still (a prova é a imagem, não o prompt)
// v10.0: SEGUNDA ANÁLISE VISUAL independente (semântica) — há mão/dedos/braço/pessoa humana REAL em quadros de um clipe de PRODUTO? Distingue pele de embalagem vermelha/dourada, madeira, reflexo quente e luz.
// Retorna hand: true | false | null (null = análise indisponível/inconclusiva — nunca aprova nem reprova sozinha).
async function handPresenceCheck(body, falKey) {
  const imgs = (Array.isArray(body?.images) ? body.images : []).slice(0, 4).map((x) => normalizeSingleImage(x, "image/jpeg")).filter(Boolean);
  if (!imgs.length) return { hand: null, skipped: "sem imagens" };
  const prompt = "These are frames from a product commercial clip (frames in time order). Decide ONLY whether a REAL HUMAN hand, fingers, arm or person is visible in ANY frame. " +
    "Do NOT confuse with: red/orange/gold/brown packaging or labels, wooden surfaces, warm reflections, golden light, skin-colored product parts, or the product itself. " +
    'Answer ONLY with JSON: {"human_hand_or_body_visible": true|false, "frames_with_human": [frame indexes starting at 0], "confidence": 0..1, "what_the_warm_colored_regions_are": "short text"}';
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: imgs, prompt, temperature: 0, max_tokens: 200 }, 30000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try { const p = JSON.parse(m[0]), t = (x) => x === true || String(x).toLowerCase() === "true", conf = Number(p.confidence); return { hand: t(p.human_hand_or_body_visible), frames: Array.isArray(p.frames_with_human) ? p.frames_with_human.slice(0, 8) : [], confidence: Number.isFinite(conf) ? conf : null, regions: String(p.what_the_warm_colored_regions_are || "").slice(0, 120), model }; } catch (_) {}
  }
  return { hand: null, skipped: "visão indisponível" };
}
async function sceneActivityCheck(body, falKey) {
  const img = normalizeSingleImage(body?.image, "image/jpeg");
  if (!img) return { ok: true, skipped: "sem imagem" };
  const cat = v5ActCat(String(body?.activityId || "")), isCombat = cat === "combat";
  const prompt = "Inspect this photo of a person doing a physical activity. Answer ONLY with JSON: " +
    '{"boxing_gloves": true|false, "punching_or_boxing_action": true|false, "boxing_ring_or_heavy_bag": true|false, "deformed_hands_or_limbs": true|false (extra/missing fingers, fused or twisted limbs), "people_count": integer, "activity": "max 6 words"}';
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: [img], prompt, temperature: 0, max_tokens: 160 }, 25000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]), t = (x) => x === true || String(x).toLowerCase() === "true", issues = [];
      if (!isCombat && (t(p.boxing_gloves) || t(p.punching_or_boxing_action) || t(p.boxing_ring_or_heavy_bag))) issues.push("luvas/boxe em cena que não é de combate");
      if (t(p.deformed_hands_or_limbs)) issues.push("anatomia deformada");
      return { ok: issues.length === 0, issues, activity: String(p.activity || "").slice(0, 60), category: cat, model };
    } catch (_) {}
  }
  return { ok: true, skipped: "visão indisponível" };
}

// Auditoria Gemini 2.5 Flash: conta unidades do produto e detecta creme/liquido/frasco na mao ANTES de gastar GPU de video
async function countProducts(body, falKey) {
  const img = normalizeSingleImage(body?.image || body?.candidateImage, "image/jpeg");
  if (!img) return { ok: false, error: "envie image" };
  const prompt =
    "Count how many separate units of the main product appear in this image (including copies lying down, in the background, or reflections shown as a separate object). " +
    "Also say whether any hand in the image has cream, lotion, a white drop, liquid, or a small bottle/tube on or in it. " +
    'Answer ONLY with JSON: {"product_count": integer, "has_cream_or_bottle": true or false}';
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: [img], prompt, temperature: 0, max_tokens: 120 }, 25000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const n = Math.max(0, Math.floor(Number(p.product_count)) || 0);
      return { ok: true, product_count: n, has_cream_or_bottle: p.has_cream_or_bottle === true || String(p.has_cream_or_bottle).toLowerCase() === "true", model };
    } catch (_) {}
  }
  return { ok: false, error: "visão indisponível" };
}

// Auditoria do frame-base de cena (Gemini 2.5 Flash) ANTES de qualquer modelo de video
async function auditSceneFrame(body, falKey) {
  const img = normalizeSingleImage(body?.image, "image/jpeg");
  const ref = normalizeSingleImage(body?.referenceImage, "image/jpeg");
  if (!img) return { ok: false, error: "envie image" };
  const auditRole = String(body?.shotAngleRole || "").toLowerCase();
  const isMacroAudit = auditRole === "macro_closeup" || auditRole === "kf_scene_detail"; // v140: Keyframe B é close intencional (recorte nas bordas esperado)
  const isDemoAudit = auditRole === "ergonomic_demo" || auditRole === "kf_scene_use"; // v152: mão natural de 5 dedos esperada na cena de uso
  // v168b: KF2 UGC de utilidades portáteis — valida SÓ a identidade estrutural; mão, cozinha/bancada e conteúdo natural (suco/frutas em copo transparente) são esperados
  const isUtilityUgc = (auditRole === "kf_scene_use" || auditRole === "kf_scene_float") && !isApparelText(`${body?.productName || ""} ${body?.visualDescription || ""}`) && (typeof body?.utilityProduct === "boolean" ? body.utilityProduct : isUtilityText(`${body?.productName || ""} ${body?.visualDescription || ""}`));
  const prompt =
    (ref ? "Image 0 is the reference product. Image 1 is the frame to audit. " : "Audit this frame. ") +
    (auditRole === "kf_scene_mid" ? "NOTE: Image 1 is an intentional alternative viewpoint (frontal or slightly from the left side) of the same product, so a different perspective is expected and NOT shape_altered; still flag any missing, invented, duplicated or merged part. " : "") +
    (isMacroAudit ? "NOTE: Image 1 is an intentional tight macro close-up shot, so cropping edges of the product is expected and NOT shape_altered. " : "") +
    (isUtilityUgc ? "NOTE: Image 1 is an intentional cinematic scene of a portable utility product: either a premium dark marble studio countertop with softly blurred frozen water/juice splashes behind the product, or an elegant feminine hand holding the product in a bright modern interior, and natural content such as juice, fruit, splashes or a drink inside a transparent cup or jar is EXPECTED and is NOT has_bottle_or_prop, NOT has_cream_or_drop, NOT has_food_or_meat and NOT shape_altered. Judge ONLY the structural identity against Image 0 (same overall shape, lid, base and color of the product). Set product_count above 1 only if the product itself is truly duplicated, and shape_altered true only for a severe structural deformation or mirrored/inverted text on the product. " : "") +
    (isDemoAudit ? "NOTE: Image 1 is an intentional real-use demo shot, so a clean natural human hand with 5 realistic fingers holding the product is expected and NOT has_bottle_or_prop. " : "") +
    "Answer ONLY with JSON: {\"has_cream_or_drop\": true/false (cream, lotion, white drop or liquid anywhere on a hand or surface), \"has_bottle_or_prop\": true/false (any bottle, tube, jar or extra object that is not the product), \"has_invented_stand\": true/false (any clear acrylic stand, plastic pedestal, display holder, easel, or riser supporting the product that is NOT part of Image 0), \"has_food_or_meat\": true/false, \"product_count\": integer (units of the main product, including copies lying down or reflected as separate objects), \"shape_altered\": true/false" +
    (ref ? " (true if the visible product geometry differs from Image 0: deformed structure, invented parts, OR ANY component of Image 0 that is missing, removed, smoothed over, merged or simplified — e.g. a selector wheel, dial, button, protrusion, gear or transparent part present in Image 0 but absent or flattened in Image 1 — or upside-down)" : " (true if the product looks deformed or upside down)") + "}";
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, tier: "lite", image_urls: ref ? [ref, img] : [img], prompt, temperature: 0, max_tokens: 180 }, 25000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const t = (v) => v === true || String(v).toLowerCase() === "true";
      const out = {
        has_cream_or_drop: t(p.has_cream_or_drop),
        has_bottle_or_prop: t(p.has_bottle_or_prop),
        has_invented_stand: t(p.has_invented_stand),
        has_food_or_meat: t(p.has_food_or_meat),
        product_count: Math.floor(Number(p.product_count)) || 0,
        shape_altered: t(p.shape_altered),
      };
      out.clean = isUtilityUgc
        ? (!out.has_invented_stand && out.product_count === 1 && !out.shape_altered) // v168b: mão, cenário e conteúdo natural não reprovam
        : (!out.has_cream_or_drop && !out.has_bottle_or_prop && !out.has_invented_stand && !out.has_food_or_meat && out.product_count === 1 && !out.shape_altered);
      return { ok: true, ...out, model };
    } catch (_) {}
  }
  return { ok: false, error: "visão indisponível" };
}

// O novo angulo e a mesma pose do Frontal (ou a geometria foi distorcida)?
async function verifyDistinctAngle(body, falKey) {
  const ref = normalizeSingleImage(body?.referenceImage, "image/jpeg");
  const cand = normalizeSingleImage(body?.candidateImage, "image/jpeg");
  if (!ref || !cand) return { ok: false, error: "envie referenceImage e candidateImage" };
  const prompt = "Are these two images showing the same camera angle/pose, or is the product geometry/star-wheel distorted? Return JSON: { \"is_duplicate_pose\": boolean, \"geometry_faithful\": boolean }";
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: [ref, cand], prompt, temperature: 0, max_tokens: 100 }, 25000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const t = (v) => v === true || String(v).toLowerCase() === "true";
      return { ok: true, is_duplicate_pose: t(p.is_duplicate_pose), geometry_faithful: p.geometry_faithful === undefined ? true : t(p.geometry_faithful), model };
    } catch (_) {}
  }
  return { ok: false, error: "visão indisponível" };
}

// CDNs de imagem aceitas pelo proxy anti-CORS (TikTok e principais lojas) — evita virar proxy aberto
const PROXY_IMAGE_HOSTS_RX = /(^|\.)(tiktokcdn(-us|-eu)?\.com|ttcdn(-us|-eu)?\.com|tiktokv\.(com|us)|ibytedtos\.com|byteoversea\.com|ttwstatic\.com|muscdn\.com|byteimg\.com|ibyteimg\.com|shopee\.(com|com\.br|com\.mx|sg|co\.id|ph|vn|co\.th|tw)|shopeemobile\.com|susercontent\.com|mlstatic\.com|mercadolibre\.com(\.[a-z]{2})?|mercadolivre\.com\.br|media-amazon\.com|ssl-images-amazon\.com|alicdn\.com|aliexpress\.(com|us)|aliexpress-media\.com|magazineluiza\.com\.br)$/i;

async function proxyImage(body) {
  let u;
  try {
    u = new URL(String(body.url || "").trim());
  } catch (_) {
    return { ok: false, status: 400, error: "URL de imagem inválida." };
  }
  if (u.protocol !== "https:" || isPrivateHost(u.hostname) || !PROXY_IMAGE_HOSTS_RX.test(u.hostname)) {
    return { ok: false, status: 403, error: "Domínio de imagem não permitido pelo proxy." };
  }
  const referer = isTikTokHost(u.hostname) || /(tiktok|byte|muscdn|ttw)/i.test(u.hostname) ? "https://www.tiktok.com/" : `${u.origin}/`;
  const dataUrl = await downloadImageAsDataUrl(u.toString(), referer, { allowAvif: true });
  if (!dataUrl) return { ok: false, status: 502, error: "Não consegui baixar essa imagem (a loja bloqueou ou o formato não é suportado)." };
  return { ok: true, dataUrl };
}

async function analyzeProductScreenshots(body, falKey) {
  const images = extractImageInputList({ ...body, referenceImages: body.screenshots || body.referenceImages, imageUrls: body.imageUrls || body.image_urls })
    .slice(0, 3);
  if (!images.length) return { ok: false, status: 400, error: "Envie de 1 a 3 prints do anúncio do produto." };

  const hint = stripDemonstratives(sanitizeTrademarks(String(body.productHint || body.productName || "").slice(0, 120), "pt").text);
  const visionPrompt =
    "Você recebeu de 1 a 3 PRINTS de uma página de anúncio de produto (TikTok Shop, Shopee, Mercado Livre ou similar). " +
    "Leia o título, a descrição, as tabelas de especificações e as fotos. Extraia SOMENTE fatos que aparecem nos prints; nunca invente. Se a tabela de especificações disser \"Nenhum\", \"Não\" ou equivalente para uma característica (ex.: resistência à água), NUNCA afirme essa característica e coloque-a em restrictions. " +
    "REGRA DO PRODUTO MONTADO: se os prints mostrarem múltiplas vistas, descreva o produto COMPLETO e MONTADO com o acessório principal encaixado (ex.: aspirador com bocal extensor montado), nunca apenas o corpo desmontado. " +
    "REGRA DE VARIAÇÃO ÚNICA: se o anúncio ou os prints mostrarem múltiplas unidades, kits com várias peças ou várias cores/variações lado a lado, foque e descreva EXCLUSIVAMENTE UMA (1) única unidade/variação principal limpa (uma única cor principal), sem misturar múltiplas variações nem citar várias unidades juntas. " +
    (hint ? `Dica do vendedor sobre o produto: "${hint}". ` : "") +
    "Responda APENAS com JSON válido (sem markdown, sem crases, sem texto extra), tudo em português do Brasil (nunca misture idiomas), com EXATAMENTE estas chaves: " +
    '{"productName": "nome comercial limpo e curto (2 a 6 palavras, ex: Relógio Cronógrafo Prata). SEM marcas registradas (use termo genérico), SEM preço, SEM emojis e SEM pronomes demonstrativos no início (nada de este/esse/aquele)", ' +
    '"specsSummary": "ficha técnica REAL em até 420 caracteres: materiais, movimento/tipo, funções, medidas, o que acompanha na caixa e RESTRIÇÕES explícitas (ex: não resistente à água, não acompanha carregador). Só o que está nos prints", ' +
    '"restrictions": ["cada limitação que o produto TEM, curta, ex: não resistente à água; se não houver, lista vazia"], ' +
    '"macroDetail": "texto técnico rico (60 a 140 caracteres) com os melhores detalhes FÍSICOS reais para um macro 100mm: partes, texturas, acabamentos e mecanismos visíveis. Frase completa, sem cortes", ' +
    '"visualDescription": "descrição visual fiel (80 a 220 caracteres) só com características físicas visíveis: formato, cores, materiais e partes. Sem texto de venda, sem marcas, frase completa, sem cortes"}';

  const models = LLM_MODELS;
  let lastErr = "";
  for (const model of models) {
    const r = await falSyncFetch(
      "fal-ai/any-llm/vision",
      falKey,
      { model, image_urls: images, prompt: visionPrompt, temperature: 0.2, max_tokens: 450 },
      50000
    );
    const raw = r.ok ? extractTextOutput(r.data) : "";
    if (!r.ok && isFalBalanceExhausted(r.data)) {
      return { ok: false, status: 503, code: "FAL_BALANCE_EXHAUSTED", billingUrl: FAL_BALANCE_BILLING_URL, error: `Falha fal.ai (${r?.status || 0}): ${r?.data?.detail || r?.data?.error || "verifique FAL_KEY/endpoint"}` };
    }
    if (!raw) {
      lastErr = formatFalError(r.data, `HTTP ${r.status}`);
      continue;
    }
    const m = raw.replace(/```json|```/gi, "").match(/\{[\s\S]*/);
    if (!m) {
      lastErr = "resposta sem JSON";
      continue;
    }
    let parsed;
    try {
      parsed = parseLooseJson(m[0]);
      if (!parsed) throw new Error("json");
    } catch (_) {
      lastErr = "JSON inválido";
      continue;
    }
    const scrub = (v, max) => cutAtBoundary(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""), "pt").text, max);
    const productName = cutAtBoundary(stripDemonstratives(scrub(parsed.productName ?? parsed.product_name, 60)), 52);
    const specsSummary = scrub(parsed.specsSummary ?? parsed.specs_summary, 480);
    const restrictions = (Array.isArray(parsed.restrictions) ? parsed.restrictions : [])
      .map((x) => scrub(x, 80))
      .filter((x) => x.length > 2)
      .slice(0, 6);
    const claimSpecs = `${specsSummary} ${restrictions.join(" ")}`;
    let macroDetail = singleUnitText(cutAtBoundary(sanitizeCopyClaims(scrub(parsed.macroDetail ?? parsed.macro_detail, 160), { specs: claimSpecs }), 140)) || cutAtBoundary(sanitizeCopyClaims(scrub(parsed.macroDetail ?? parsed.macro_detail, 160), { specs: claimSpecs }), 140);
    let visualDescription = singleUnitText(cutAtBoundary(sanitizeCopyClaims(scrub(parsed.visualDescription ?? parsed.visual_description, 240), { specs: claimSpecs }), 220)) || cutAtBoundary(sanitizeCopyClaims(scrub(parsed.visualDescription ?? parsed.visual_description, 240), { specs: claimSpecs }), 220);
    // mistura de idiomas / texto truncado → devolve vazio para o cliente completar com o padrão coerente do nicho
    {
      const fx = await ensureVisualFields({ macroDetail, visualDescription }, { title: productName || hint, description: "", specs: specsSummary }, images, falKey);
      macroDetail = fx.macroDetail; visualDescription = fx.visualDescription;
    }
    if (!productName && !specsSummary && !macroDetail && !visualDescription) {
      lastErr = "nada extraído dos prints";
      continue;
    }
    return { ok: true, model, productName, specsSummary, restrictions, macroDetail, visualDescription, imagesRead: images.length };
  }
  return { ok: false, status: 502, error: lastErr || "Não foi possível ler os prints. Tente prints mais nítidos." };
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
      "Cache-Control": "no-store, no-cache, must-revalidate",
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

  return proxyMediaResponse(urlObj.searchParams.get("proxyUrl"));
}

// v182: proxy de mídia compartilhado (GET legado ?proxyUrl= e POST action:"proxy_media" { url }) — só hosts externos allowlisted, nunca o próprio origin
async function proxyMediaResponse(proxyUrl) {
  // v183: desembrulha '/api/generate?proxyUrl=https%3A%2F%2F...' recebido por engano
  for (let i = 0; i < 3 && proxyUrl && !/^https:\/\//i.test(proxyUrl) && /[?&](proxyUrl|url)=/i.test(proxyUrl); i++) {
    try {
      const q = new URL(proxyUrl, "https://x.invalid").searchParams;
      proxyUrl = q.get("proxyUrl") || q.get("url") || "";
    } catch { break; }
  }
  if (!proxyUrl) {
    return jsonResponse({ error: "Parâmetro proxyUrl ausente." }, 400);
  }
  try {
    const parsed = new URL(proxyUrl);
    if (parsed.protocol !== "https:") {
      return jsonResponse({ error: "Somente URLs https externas são permitidas no proxy." }, 400);
    }
    const allowedHosts = ["fal.media", "storage.googleapis.com", "queue.fal.run", "fal.run"];
    const okHost = allowedHosts.some(
      (h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`)
    );
    if (!okHost) {
      return jsonResponse({ error: "Host não permitido no proxy." }, 403);
    }
    // v181: UA moderno + Accept de mídia, segue redirects e valida o corpo (ftyp p/ MP4) antes de repassar
    const resp = await fetch(proxyUrl, {
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "video/mp4,video/*;q=0.9,audio/*;q=0.9,image/*;q=0.8,*/*;q=0.5",
      },
    });
    const ctype = resp.headers.get("Content-Type") || "application/octet-stream";
    const diag = (reason, headBytes) => {
      let preview = "";
      try { preview = new TextDecoder().decode(headBytes || new Uint8Array(0)).replace(/\s+/g, " ").slice(0, 200); } catch {}
      return jsonResponse({ error: reason, upstreamStatus: resp.status, contentType: ctype, bodyPreview: preview, url: parsed.hostname + parsed.pathname }, 502);
    };
    const reader = resp.body ? resp.body.getReader() : null;
    let first = new Uint8Array(0);
    if (reader) {
      const r = await reader.read();
      if (r.value) first = r.value;
    }
    if (!resp.ok) { try { reader && reader.cancel(); } catch {} return diag("Upstream respondeu HTTP " + resp.status, first); }
    const wantsMp4 = /^video\//i.test(ctype) || /\.mp4(\?|$)/i.test(parsed.pathname + parsed.search);
    if (/^(text\/|application\/json)/i.test(ctype)) { try { reader && reader.cancel(); } catch {} return diag("Upstream devolveu " + ctype + " (não é mídia)", first); }
    if (wantsMp4) {
      const box = String.fromCharCode(...Array.from(first.slice(4, 8)));
      if (!["ftyp", "moov", "mdat", "free", "wide", "styp"].includes(box)) {
        try { reader && reader.cancel(); } catch {}
        return diag("Conteúdo recebido não é MP4 válido (sem box ftyp)", first);
      }
    }
    const rest = new ReadableStream({
      start(controller) { if (first.length) controller.enqueue(first); },
      async pull(controller) {
        if (!reader) { controller.close(); return; }
        const { done, value } = await reader.read();
        if (done) controller.close(); else controller.enqueue(value);
      },
      cancel() { try { reader && reader.cancel(); } catch {} },
    });
    return new Response(rest, {
      status: 200,
      headers: {
        "Content-Type": ctype,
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
  const nichoPadrao = {
    nicho: detectarCategoriaProduto(`${nomeProduto} ${detalhesProduto}`, ""),
    visual_description: "exact physical geometry, colors and finish identical to the clean reference photo",
    macro_detail: "the real surface finish, edges and proportions",
  };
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
  if (isLlmEndpoint(endpointPath) && method !== "GET") return callOpenRouterVisionOrText(bodyObj, 45000);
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
  const singleVoiceSubmission = method === "POST" && /elevenlabs\/tts\/|minimax\/speech-|kokoro\//.test(cleanPath);
  let lastResult = { ok: false, status: 502, data: { error: "Falha de conexão fal.ai" } };
  for (let attempt = 0; attempt < (singleVoiceSubmission ? 1 : 2); attempt++) {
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

// ============================================================================
// HOMOLOGAÇÃO V5.0 — 3 TESTES ISOLADOS (não gera comercial; fluxo do comercial completo INTOCADO)
// Ações: homolog_start | homolog_step | homolog_ocr. Prompts 100% do servidor (o cliente só escolhe step/engine).
// Teto de custo TRAVADO por teste via token HMAC (uid + teste + gasto acumulado + passos feitos): cada passo reserva
// o custo dos passos obrigatórios restantes, então um teste nunca excede o teto nem fica incompleto.
// Sem débito de créditos do usuário (custo do dono): exige login + e-mail em env.HOMOLOG_ADMIN_EMAILS (lista separada por vírgula).
// Preços USD (fal.ai/pricing, conservadores) sobrescrevíveis por env.HOMOLOG_PRICES_JSON.
// ============================================================================
const HOMOLOG_CAPS_USD = { 1: 0.50, 2: 0.70, 3: 0.85, 4: 0.42 }; // v7.9: teste 4 = mockup premium (imagens apenas)
const HOMOLOG_PRICE_DEFAULT = { flux2_edit: 0.03, nbp_edit: 0.15, birefnet: 0.01, t2i: 0.05, ocr: 0.01, kling26_s: 0.07, kling3_s: 0.14, veo31fast_s: 0.15 };
const HOMOLOG_PLAN = { 1: ["t1_hand", "t1_cutout", "t1_bg", "t1_video"], 2: ["t2_frame", "t2_video"], 3: ["t3_start", "t3_stage", "t3_video"], 4: ["t4_nbp", "t4_flux2"] };
const HOMOLOG_VIDEO_ENGINES = {
  kling26: { endpoint: CLIP_MODEL_KLING26_PRO, seconds: 5, priceKey: "kling26_s", flf: "end_image_url" },
  kling3: { endpoint: "fal-ai/kling-video/v3/pro/image-to-video", seconds: 5, priceKey: "kling3_s", flf: "end_image_url" },
  veo31fast: { endpoint: "fal-ai/veo3.1/fast/first-last-frame-to-video", seconds: 4, priceKey: "veo31fast_s", flf: "native" },
};
const HOMOLOG_NEG_VIDEO = "text changes, new text, morphing, deformed label, extra objects, hands, fingers, people, spinning product, wobble, flicker, strobe, blur, distort, low quality, watermark, logo";
const HOMOLOG_PROMPTS = {
  t4_mockup: "Transform the original photograph of the product into an extremely luxurious premium mockup image, professional studio lighting, SONY A7 IV photographic aesthetic, 85mm f/1.4 lens. Keep rigorously every real detail of the product: exact brand, logo, label text, typography, shape, colors, proportions, materials, textures, components and finishes - do NOT redraw, rewrite, add or remove anything on the product. Improve only the photography and the light: large softbox key light with a rim light, sophisticated soft reflections, natural soft shadows and a real contact shadow where the product touches a believable premium surface, cinematic shallow depth of field, extraordinary sharpness, coherent perspective, physically integrated with the environment (the product must look photographed there, never cut out and pasted). Vertical 9:16 composition, product centered between 20% and 80% of the height, no text, no watermark, no extra objects on the product.",
  t1_hand: "Photo edit, strictly minimal: remove ONLY the human hand, fingers and fingernails touching or holding the product, and reconstruct the small hidden part of the container behind them (same color, material and curvature as the visible side of the container). Keep EVERY other pixel of the product identical: front label, brand name, product name, typography, colors, seals, lid and proportions must stay exactly as photographed; do not redraw, repaint, translate, blur, restyle, recolor or move anything. Plain light background, ONE single product unit, no people, no hands, no added text, no props.",
  t1_bg: "Photorealistic 9:16 vertical empty premium product photography studio: seamless dark graphite backdrop and a brushed-steel tabletop in the lower third, large soft key light from the upper left, subtle cool rim light on the right, gentle volumetric haze, shallow depth of field, calm EMPTY center area on the tabletop reserved for a product, nothing on the surface. No product, no jar, no people, no hands, no text, no letters, no logos, no watermark.",
  t1_video: "Premium commercial product shot. The product container is a rigid object that stays perfectly still, upright and centered; its label, brand text, colors and geometry never change. ONLY the camera moves: a slow, smooth, very limited orbit of about 12 degrees around the product with a gentle push-in of about 4 percent, while a soft moving light sweep and a dynamic rim light glide across the studio background and the steel surface, with a few floating dust particles in the background only. Cinematic shallow depth of field, stable, no flicker, no cuts.",
  t2_frame: "Photorealistic 9:16 vertical cinematic photograph shot on a full-frame camera with an 85mm lens at f/2: a muscular adult woman athlete mid-stride sprinting forward inside a dark industrial gym hall, dynamic three-quarter side view, correct anatomy, five fingers per hand, natural skin texture and sweat, strong side rim light plus warm key light, volumetric haze, background rack lights as soft bokeh, graphite and red accents. No text, no letters, no logos, no watermark, no products, no packaging, no jar.",
  t2_video: "One single continuous shot of a real sprint: the athlete runs forward with a natural arm and leg cycle, correct technique and perfect anatomy; the camera performs a real parallel tracking move at her speed, keeping her in frame, with subtle handheld energy; background lights streak with real depth parallax, shallow depth of field, cinematic rim lighting, sweat particles in the air. No cuts, no flicker.",
  t3_start: "Photorealistic 9:16 vertical cinematic frame of explosive athletic energy: an adult woman boxer throwing a powerful punch toward the camera in a dark gym, sweat spray, chalk dust and warm sparks frozen in a hard side light beam, strong motion energy, correct anatomy, five fingers per hand, shallow depth of field, graphite and red accents. No text, no letters, no logos, no watermark, no products, no packaging.",
  t3_video: "One continuous immersive cinematic transition from the first frame to the last frame: the camera pushes forward through the energy of the first scene; the punch motion, chalk particles and light streaks sweep across the lens and turn into volumetric light beams that reveal a polished metal stage; the camera then settles into a slow gentle push-in on the stage where the product stands rigid, unchanged and centered. Particles and light only travel through the scene and never cover, distort or alter the product or its label. Smooth, no flicker, no strobe, no cross-dissolve ghosting.",
  ocr: "Image 1 is the ORIGINAL product photo. The remaining images are frames extracted from a generated video of the same product. For EACH image, transcribe ALL legible text printed on the product label exactly as seen (one line per text line, keep accents). If no text is legible write an empty string. Return ONLY a single valid JSON object: {\"images\":[{\"index\":1,\"text\":\"...\"},{\"index\":2,\"text\":\"...\"}]}",
};

function homologPrices(env) {
  let extra = {};
  try { extra = JSON.parse(String(env?.HOMOLOG_PRICES_JSON || "{}")) || {}; } catch (_) { extra = {}; }
  const out = { ...HOMOLOG_PRICE_DEFAULT };
  for (const k of Object.keys(out)) { const n = Number(extra[k]); if (Number.isFinite(n) && n >= 0) out[k] = n; }
  return out;
}
function homologAllowed(env, user) {
  const list = String(env?.HOMOLOG_ADMIN_EMAILS || "").toLowerCase().split(/[,;\s]+/).filter(Boolean);
  return list.length > 0 && list.includes(String(user?.email || "").toLowerCase());
}
function homologStepCost(step, engine, P) {
  if (step === "t1_hand") return engine === "nbp" ? P.nbp_edit : P.flux2_edit;
  if (step === "t1_cutout") return P.birefnet;
  if (step === "t4_nbp") return P.nbp_edit;
  if (step === "t4_flux2") return P.flux2_edit;
  if (step === "t1_bg" || step === "t2_frame" || step === "t3_start" || step === "t3_stage") return P.t2i;
  if (step === "t1_video" || step === "t2_video" || step === "t3_video") {
    const v = HOMOLOG_VIDEO_ENGINES[engine];
    return v ? Number((P[v.priceKey] * v.seconds).toFixed(4)) : NaN;
  }
  if (step === "ocr") return P.ocr;
  return NaN;
}
// custo mínimo dos passos obrigatórios ainda não feitos (exclui o passo atual): motores mais baratos
function homologReserve(test, done, current, P) {
  let sum = 0;
  for (const s of HOMOLOG_PLAN[test] || []) {
    if (s === current || done.includes(s)) continue;
    sum += homologStepCost(s, s === "t1_hand" ? "flux2" : "kling26", P);
  }
  return sum;
}
async function signHomologToken(env, payload) {
  const secret = fallbackSecret(env);
  if (!secret) return "";
  const body = b64urlEncode(JSON.stringify({ ...payload, k: "homolog", exp: Math.floor(Date.now() / 1000) + 3600 }));
  return `${body}.${await hmacHex(secret, body)}`;
}
async function verifyHomologToken(env, token, uid) {
  try {
    const [body, sig] = String(token || "").split(".");
    const secret = fallbackSecret(env);
    if (!body || !sig || !secret || (await hmacHex(secret, body)) !== sig) return null;
    const p = JSON.parse(b64urlDecode(body));
    return p && p.k === "homolog" && p.uid === uid && Number(p.exp) >= Date.now() / 1000 ? p : null;
  } catch (_) { return null; }
}
async function homologHostImage(falKey, src) {
  const s = String(src || "");
  if (/^data:/i.test(s)) { const hosted = await uploadDataUrlToFalStorage(falKey, s); return hosted || s; }
  return s;
}
function homologImg(v) { return normalizeSingleImage(v, "image/png") || ""; }

async function handleHomologAction(action, body, ctx) {
  const { env, falKey, user } = ctx;
  if (!homologAllowed(env, user)) {
    return jsonResponse({ error: "Modo de homologação restrito: defina HOMOLOG_ADMIN_EMAILS (e-mails autorizados, separados por vírgula) nas variáveis do Cloudflare Pages.", code: "HOMOLOG_FORBIDDEN" }, 403);
  }
  const P = homologPrices(env);
  if (action === "homolog_start") {
    const test = Math.floor(Number(body.test));
    if (!HOMOLOG_CAPS_USD[test]) return jsonResponse({ error: "Teste inválido (1, 2, 3 ou 4).", code: "HOMOLOG_BAD_TEST" }, 400);
    const token = await signHomologToken(env, { uid: user.id, test, cap: HOMOLOG_CAPS_USD[test], spent: 0, done: [], id: crypto.randomUUID() });
    if (!token) return jsonResponse({ error: "Segredo de assinatura ausente no servidor.", code: "HOMOLOG_NO_SECRET" }, 500);
    return jsonResponse({ ok: true, test, token, capUsd: HOMOLOG_CAPS_USD[test], spentUsd: 0, plan: HOMOLOG_PLAN[test], prices: P });
  }
  const tk = await verifyHomologToken(env, body.token, user.id);
  if (!tk) return jsonResponse({ error: "Token de homologação inválido ou expirado — reinicie o teste.", code: "HOMOLOG_BAD_TOKEN" }, 400);
  const step = String(body.step || (action === "homolog_ocr" ? "ocr" : "")).trim();
  const engine = String(body.engine || "").trim();
  const plan = HOMOLOG_PLAN[tk.test] || [];
  if (step !== "ocr" && !plan.includes(step)) return jsonResponse({ error: "Passo não pertence a este teste.", code: "HOMOLOG_BAD_STEP" }, 400);
  if (step === "ocr" && tk.test === 2) return jsonResponse({ error: "OCR não se aplica ao Teste 02.", code: "HOMOLOG_BAD_STEP" }, 400);
  if (tk.done.includes(step)) return jsonResponse({ error: "Passo já executado neste teste (reinicie para repetir).", code: "HOMOLOG_STEP_DONE" }, 409);
  if (step !== "ocr") { const idx = plan.indexOf(step); if (plan.slice(0, idx).some((s) => !tk.done.includes(s))) return jsonResponse({ error: "Execute os passos anteriores primeiro.", code: "HOMOLOG_ORDER" }, 409); }
  else if (!tk.done.includes(plan[plan.length - 1])) return jsonResponse({ error: "OCR só após o vídeo do teste.", code: "HOMOLOG_ORDER" }, 409);

  const isVideo = step.endsWith("_video");
  const okEngines = step === "t3_video" ? ["kling3", "kling26", "veo31fast"] : isVideo ? ["kling26", "kling3"] : step === "t1_hand" ? ["flux2", "nbp"] : [""];
  const eng = isVideo ? (engine || (step === "t3_video" ? "kling3" : "kling26")) : step === "t1_hand" ? (engine || "flux2") : "";
  if (!okEngines.includes(eng)) return jsonResponse({ error: "Motor não permitido neste passo.", code: "HOMOLOG_BAD_ENGINE" }, 400);
  const cost = homologStepCost(step, eng, P);
  const reserve = step === "ocr" ? 0 : homologReserve(tk.test, tk.done, step, P);
  if (!Number.isFinite(cost) || tk.spent + cost + reserve > tk.cap + 1e-9) {
    return jsonResponse({ error: `Teto de custo do Teste ${tk.test} (US$ ${tk.cap.toFixed(2)}) seria excedido: gasto US$ ${tk.spent.toFixed(2)} + passo US$ ${cost.toFixed(2)} + reserva dos passos restantes US$ ${reserve.toFixed(2)}. Escolha um motor mais barato.`, code: "HOMOLOG_CAP", capUsd: tk.cap, spentUsd: tk.spent }, 402);
  }

  const done = (r) => ({ spent: Number((tk.spent + cost).toFixed(4)), done: [...tk.done, step], ...r });
  const nextToken = async () => signHomologToken(env, { uid: user.id, test: tk.test, cap: tk.cap, spent: Number((tk.spent + cost).toFixed(4)), done: [...tk.done, step], id: tk.id });

  if (step === "ocr") {
    const imgs = (Array.isArray(body.images) ? body.images : []).map((f) => normalizeSingleImage(f, "image/jpeg")).filter(Boolean).slice(0, 4);
    if (imgs.length < 2) return jsonResponse({ error: "Envie a foto original e ao menos 1 frame.", code: "HOMOLOG_BAD_INPUT" }, 400);
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model: LLM_PRIMARY_MODEL, tier: "flash", image_urls: imgs, prompt: HOMOLOG_PROMPTS.ocr, temperature: 0, max_tokens: 700 }, 45000);
    const txt = r && r.ok ? extractTextOutput(r.data) : "";
    let parsed = null;
    try { const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/); parsed = m ? (parseLooseJson(m[0]) || JSON.parse(m[0])) : null; } catch (_) { parsed = null; }
    if (!parsed || !Array.isArray(parsed.images)) return jsonResponse({ error: "OCR indisponível agora.", code: "HOMOLOG_OCR_FAIL" }, 502);
    return jsonResponse({ ok: true, images: parsed.images.map((x) => ({ index: Number(x.index) || 0, text: String(x.text || "").slice(0, 600) })), token: await nextToken(), spentUsd: Number((tk.spent + cost).toFixed(4)), capUsd: tk.cap, stepCostUsd: cost });
  }

  let endpoint = "";
  let payload = null;
  if (step === "t4_nbp" || step === "t4_flux2") {
    const img = homologImg(body.imageUrl);
    if (!img) return jsonResponse({ error: "Envie a foto ORIGINAL do produto.", code: "HOMOLOG_BAD_INPUT" }, 400);
    // v7.9: SEMPRE a foto original (nunca recorte); sem image_size: preserva a proporção/rótulo
    if (step === "t4_nbp") { endpoint = ANGLE_MODEL_NB_PRO_EDIT; payload = { prompt: HOMOLOG_PROMPTS.t4_mockup, image_urls: [img], num_images: 1, output_format: "png", resolution: "1K", aspect_ratio: "9:16" }; }
    else { endpoint = ANGLE_MODEL_FLUX2_EDIT; payload = { prompt: HOMOLOG_PROMPTS.t4_mockup, image_urls: [img], num_images: 1, output_format: "png" }; }
  } else if (step === "t1_hand") {
    const img = homologImg(body.imageUrl);
    if (!img) return jsonResponse({ error: "Envie a foto frontal do produto.", code: "HOMOLOG_BAD_INPUT" }, 400);
    // image_size/aspect_ratio omitidos de propósito: preserva a proporção da foto original (rótulo sem reenquadrar)
    if (eng === "nbp") { endpoint = ANGLE_MODEL_NB_PRO_EDIT; payload = { prompt: HOMOLOG_PROMPTS.t1_hand, image_urls: [img], num_images: 1, output_format: "png", resolution: "1K" }; }
    else { endpoint = ANGLE_MODEL_FLUX2_EDIT; payload = { prompt: HOMOLOG_PROMPTS.t1_hand, image_urls: [img], num_images: 1, output_format: "png" }; }
  } else if (step === "t1_cutout") {
    const img = homologImg(body.imageUrl);
    if (!img) return jsonResponse({ error: "Imagem sem mão ausente.", code: "HOMOLOG_BAD_INPUT" }, 400);
    endpoint = "fal-ai/birefnet"; // birefnet travado (mesmo payload do remove_bg padrão)
    payload = { image_url: img, output_format: "png" };
  } else if (step === "t1_bg" || step === "t2_frame" || step === "t3_start" || step === "t3_stage") {
    endpoint = DEFAULT_SCENE_MODEL_T2I; // T2I puro: NUNCA recebe foto do produto (zero contaminação de rótulo)
    const prompt = step === "t3_stage" ? SPORT_STILLS.bg_scene9_stage : HOMOLOG_PROMPTS[step];
    payload = { prompt, image_size: "portrait_16_9", num_images: 1, output_format: "jpeg" };
  } else {
    const v = HOMOLOG_VIDEO_ENGINES[eng];
    endpoint = v.endpoint;
    if (step === "t3_video") {
      const first = homologImg(body.firstFrameUrl), last = homologImg(body.lastFrameUrl);
      if (!first || !last) return jsonResponse({ error: "Envie o quadro inicial e o final.", code: "HOMOLOG_BAD_INPUT" }, 400);
      const [f, l] = await Promise.all([homologHostImage(falKey, first), homologHostImage(falKey, last)]);
      if (eng === "veo31fast") payload = { prompt: HOMOLOG_PROMPTS.t3_video, first_frame_url: f, last_frame_url: l, aspect_ratio: "9:16", duration: "4s", resolution: "720p", generate_audio: false, negative_prompt: HOMOLOG_NEG_VIDEO };
      else payload = { prompt: HOMOLOG_PROMPTS.t3_video, start_image_url: f, end_image_url: l, duration: "5", generate_audio: false, negative_prompt: HOMOLOG_NEG_VIDEO };
    } else {
      const img = homologImg(body.imageUrl);
      if (!img) return jsonResponse({ error: "Imagem inicial ausente.", code: "HOMOLOG_BAD_INPUT" }, 400);
      payload = { prompt: HOMOLOG_PROMPTS[step], start_image_url: await homologHostImage(falKey, img), duration: "5", generate_audio: false, negative_prompt: step === "t2_video" ? "extra limbs, extra fingers, deformed hands, morphing, text, logos, watermark, product, jar, cut, flicker, blur, distort, low quality" : HOMOLOG_NEG_VIDEO };
    }
  }
  const up = await falFetch(endpoint, falKey, "POST", payload);
  if (!up || !up.ok) {
    const errMsg = formatFalError(up?.data, "Falha ao iniciar passo de homologação.");
    return jsonResponse({ error: `${errMsg} [HTTP ${Number(up?.status || 0)}]`, code: isFalBalanceExhausted(up?.data) ? "FAL_BALANCE_EXHAUSTED" : "HOMOLOG_UPSTREAM", capUsd: tk.cap, spentUsd: tk.spent }, isFalBalanceExhausted(up?.data) ? 503 : 502);
  }
  const upData = up.data || {};
  const statusUrl = normalizeFalQueueUrl(upData.status_url || upData.statusUrl) || buildQueueUrlFromRequestId(endpoint, upData.request_id || upData.requestId);
  const responseUrl = normalizeFalQueueUrl(upData.response_url || upData.responseUrl) || (statusUrl ? statusUrl.replace(/\/status\/?$/, "") : "");
  const media = extractMediaUrls(upData);
  return jsonResponse({
    ...upData, ok: true, step, engine: endpoint, statusUrl: await nxOwnedQueueUrl(env,user.id,statusUrl), status_url: await nxOwnedQueueUrl(env,user.id,statusUrl), responseUrl,
    ...(media.imageUrl ? { imageUrl: media.imageUrl } : {}), ...(media.videoUrl ? { videoUrl: media.videoUrl } : {}),
    token: await nextToken(), spentUsd: done({}).spent, capUsd: tk.cap, stepCostUsd: cost, charged: 0,
  });
}

// ============================================================================
// COMERCIAL V5.0 — 3 BLOCOS (motores homologados nos Testes 01/02/03 ligados ao fluxo principal "Gerar Vídeo")
//   Bloco 1 (gancho + transição imersiva): Kling 3.0 Pro first-last-frame (quadro temático do nicho -> Hero PNG limpo no palco)
//   Bloco 2 (prova de uso): Kling 2.6 Pro image-to-video, cena humana/lifestyle 100% SEM produto (T2I puro, nenhuma foto do produto enviada)
//   Bloco 3 (hero blindado): FLUX.2 Edit (remove só mão/dedos) + birefnet + Kling 2.6 Pro; rótulo = pixels do Hero PNG
// Ações: v5_start | v5_step. Prompts 100% do servidor (o cliente só escolhe passo/tema da allowlist).
// Créditos: debitados SÓ nos passos de vídeo (mesma função/RPC do fluxo atual) com estorno automático se o envio à fila falhar
// e `charged` devolvido para o estorno do poll. Passos de imagem são gratuitos, mas exigem token assinado (uid + plano) emitido
// em v5_start, que só sai com saldo suficiente para o comercial inteiro.
// ============================================================================
const V5_CREDITS = { video_b1: 5, video_b2: 3, video_bp: 3, video_b3: 3 };
V5_CREDITS.video_ugc = 3; // layout 3 (UGC): mesmo valor unitário de video_bp/video_b2 (tabela original intocada)
// V5.6.1: cenas de PRODUTO isolado (plataforma premium / hero): cena de estúdio estritamente vazia — o modelo nunca pode inventar mãos pegando o produto
const V5_EMPTY_SCENE = "strictly empty studio scene, zero humans, zero hands, zero fingers, zero arms, zero skin, untouched standalone product on surface. ";
const V5_NEG_PRODUCT_EXTRA = "any human, person, hand, hands, finger, fingers, fingernails, arm, wrist, skin, body part entering the frame, someone touching, holding, grabbing or picking up the product, product lifted, product moved, ";
const V5_NEG_HERO = "floating product, levitating, pasted flat photo, sticker look, text changes, new text, morphing, deformed label, mirrored text, extra objects, hands, fingers, people, spinning product, wobble, tilting, flicker, strobe, blur, distort, low quality, watermark, logo, subtitles";
const V5_NEG_FX = "light beams, yellow light streaks, blue light streaks, laser beams, neon streaks, lens flare, glowing particles, sparks, energy effects, video-game look, CGI overlay"; // v8.4: nenhum efeito artificial (feixes amarelos/azuis, flares, partículas) — publicidade premium, não videogame
const V5_NEG_POWDER = "spilled powder, powder pile, powder mess, powder dust cloud, overflowing scoop, excess powder, powder on the counter, powder explosion";
const V5_NEG_DEMO = "text, letters, logos, brand names, watermark, subtitles, price, extra limbs, extra fingers, deformed hands, fused fingers, morphing, flicker, strobe, blur, distort, low quality, cross-dissolve, hanging cables, floating objects, " + V5_NEG_POWDER + ", " + V5_NEG_FX;
const V5_NEG_ACTION = "cables, wires, ropes hanging in the air, floating rods, floating equipment, product, jar, bottle, tub, container, packaging, box, label, text, letters, logos, watermark, subtitles, extra limbs, extra fingers, deformed hands, fused fingers, morphing, flicker, strobe, blur, distort, low quality, cross-dissolve, " + V5_NEG_FX;
const V5_STILL_TAIL = " Photorealistic 9:16 vertical cinematic frame, correct human anatomy with five fingers per hand when hands are visible, shallow depth of field. No text, no letters, no logos, no watermark, no products, no packaging, no jar, no bottle.";
const V5_THEMES = {
  sport: {
    accent: "graphite and red",
    hook: "explosive athletic energy: an adult woman boxer throwing a powerful punch toward the camera in a dark gym, sweat spray and a little chalk dust in a hard side light, no light beams, no sparks.",
    action: [
      "a muscular adult woman athlete mid-stride sprinting forward inside a dark industrial gym hall, dynamic three-quarter side view, natural skin texture and sweat, strong side rim light plus warm key light, volumetric haze.",
      "a fit adult man performing a powerful barbell deadlift in a dark gym with chalk dust rising, dynamic low angle, strong side rim light, volumetric haze.",
    ],
  },
  beauty: {
    accent: "soft rose and champagne gold",
    hook: "one elegant splash of clear serum droplets frozen in mid-air against a soft blurred rose-gold bokeh, natural studio light, no glowing particles, a luxurious beauty commercial moment.",
    action: [
      "a radiant adult woman with healthy glowing skin smiling and softly touching her cheek with bare hands in a bright elegant bathroom with soft window light, empty hands, nothing held.",
      "a close portrait of an adult woman brushing her hair back and looking at the camera with a confident smile in warm vanity mirror light, empty hands, nothing held.",
    ],
  },
  tech: {
    accent: "electric blue and violet",
    hook: "a slow cinematic push-in on a dark polished studio set with glossy black stone reflections and a discreet soft rim light, no light streaks, no lens flares, no glowing particles, a high-tech premium commercial moment.",
    action: [
      "an adult person walking through a modern city street at night with neon reflections on wet asphalt, tracking side view, natural motion, empty hands, nothing held.",
      "an adult person at a modern desk typing on a laptop with a monitor glow in a dim creative studio, close dynamic angle, nothing else on the desk.",
    ],
  },
  fashion: {
    accent: "warm cream and deep black",
    hook: "a burst of fabric-like flowing light ribbons and golden dust particles sweeping across a dark elegant fashion studio with a hard side light beam, a luxury runway impact moment.",
    action: [
      "an adult model walking confidently toward the camera in a bright minimalist loft with soft window light, fluid movement, empty hands, nothing held.",
      "an adult woman turning and adjusting her jacket in front of a clean concrete wall in golden hour light, dynamic three-quarter angle, empty hands.",
    ],
  },
  home: {
    accent: "warm wood and soft white",
    hook: "a burst of warm sunlight rays and floating dust particles sweeping through a cozy modern living room, light beams and gentle golden sparkles, a home lifestyle impact moment.",
    action: [
      "an adult person happily walking through a bright modern kitchen opening a window to morning light, fluid tracking movement, empty hands, nothing held, clean uncluttered counters.",
      "an adult person relaxing on a sofa in a cozy sunlit living room, stretching and smiling, close dynamic angle, nothing else in frame.",
    ],
  },
  auto: {
    accent: "steel grey and amber",
    hook: "a burst of amber light streaks and sparks sweeping across a dark garage studio with a hard side light beam and metallic reflections, a high-performance automotive impact moment.",
    action: [
      "an adult driver walking toward a parked dark car at golden hour on an empty road, low tracking angle, empty hands, nothing held.",
      "an adult person closing a car door and smiling in a clean modern garage with warm light, dynamic three-quarter angle, empty hands.",
    ],
  },
  pet: {
    accent: "warm green and sunlight yellow",
    hook: "a burst of sunlit golden particles and floating grass seeds sweeping through a bright park with a strong side light beam, a joyful pet lifestyle impact moment.",
    action: [
      "an adult person running joyfully with a happy golden retriever across a sunny park, low tracking side view, natural motion, empty hands.",
      "an adult person crouching and petting a calm happy dog on a sunlit living room floor, close warm light, empty hands.",
    ],
  },
  luxury: {
    accent: "deep black, brushed steel and warm gold",
    hook: "a burst of slow golden light flares and glittering dust drifting across a dark polished-stone studio with a hard raking side light and mirror-like reflections, an ultra-premium luxury campaign opening moment.",
    action: [
      "an adult person in an elegant dark tailored outfit walking slowly through a minimalist marble lobby with soft raking light, refined movement, empty hands, nothing held.",
      "an adult person adjusting a plain dark jacket cuff in front of a tall window at dusk with warm city bokeh, close elegant angle, empty hands, nothing held.",
    ],
  },
  food: {
    accent: "warm wood, tomato red and herb green",
    hook: "a burst of warm steam, golden crumbs and glistening droplets sweeping across a rustic wooden table in soft window light, a mouth-watering gastronomic commercial opening moment.",
    action: [
      "an adult cook's hands arranging fresh plain ingredients on a rustic wooden board in a sunny kitchen, steam rising, close dynamic angle, no branded packaging.",
      "an adult person smiling and savoring a plain plated dish at a sunlit table, shallow depth of field, warm light, nothing branded in frame.",
    ],
  },
  appliance: {
    accent: "brushed steel and bright white",
    hook: "a burst of rising steam and bright warm light sweeping across a spotless modern kitchen counter with sparkling highlights on steel surfaces, a premium television-commercial opening moment.",
    action: [
      "an adult person happily preparing fresh plain ingredients on a bright modern kitchen counter, fluid tracking movement, no appliance in frame, clean uncluttered counters.",
      "an adult family sharing a freshly cooked plain meal at a bright dining table, warm natural light, dynamic three-quarter angle, nothing branded.",
    ],
  },
  tools: {
    accent: "steel grey and safety orange",
    hook: "a burst of golden sparks, wood dust and metal glints flying toward the camera in a gritty workshop with a hard side light beam, a rugged industrial commercial opening moment.",
    action: [
      "an adult craftsperson in plain work clothes sanding a wooden plank on a sturdy workbench with dust in the hard side light, low dynamic angle, no branded tools in frame.",
      "an adult person measuring and marking a plain wooden board in a tidy garage workshop, close handheld angle, warm tungsten light, nothing branded.",
    ],
  },
  kids: {
    accent: "bright primary colors and warm sunlight",
    hook: "a burst of colorful confetti and soft glitter floating in a bright playful living room with warm sun rays, a joyful family commercial opening moment.",
    action: [
      "an adult sitting on a bright play-room rug with a small child (shown from behind or out of focus), building with plain colorful blocks, low camera at the child's eye level, warm light.",
      "an adult and a small child laughing together in a sunlit living room tossing a plain soft ball, camera low and playful, faces soft and out of focus.",
    ],
  },
  outdoor: {
    accent: "forest green and sunrise amber",
    hook: "a burst of golden sunrise rays, floating mist and drifting pollen across a mountain trail with a strong side light beam, an epic adventure commercial opening moment.",
    action: [
      "an adult hiker in plain technical clothes walking along a ridge trail at sunrise with mist below, wide tracking shot, empty hands, nothing branded.",
      "an adult person warming their hands by a small campfire beside a tent at dusk, warm firelight, close intimate angle, nothing branded.",
    ],
  },
  generic: {
    accent: "graphite and warm gold",
    hook: "a burst of light streaks, glowing dust and sparks sweeping toward the camera in a dark premium studio with a hard side light beam, a high-impact commercial opening moment.",
    action: [
      "an adult person smiling and walking confidently through a bright modern space with soft window light, fluid tracking movement, empty hands, nothing held.",
      "an adult person in a lively everyday lifestyle moment, dynamic three-quarter close angle with natural light, empty hands, nothing held.",
    ],
  },
};
// V5.5: catálogo de ATIVIDADES por nicho — cada cena de ação usa UMA atividade, local, câmera e composição próprias (nunca repete a mesma atividade em cenas diferentes).
// Física limpa: equipamento sempre apoiado/segurado de forma realista (barra livre com anilhas dos dois lados, sem cabos/hastes/fios suspensos).
const V5_ACTIVITIES = {
  sport: [
    { id: "sp_deadlift", move: "pulling a free barbell with loaded plates on both ends from the floor in a powerful deadlift, back straight, chalk dust rising (a free barbell only: NO cables, NO wires, NO rods or poles hanging, nothing suspended)", setting: "dark industrial gym with a rubber floor and warm side light", camera: "low-angle wide shot with a slow push-in" },
    { id: "sp_ropes", move: "slamming two thick battle ropes anchored to a post in alternating waves with the whole body engaged", setting: "outdoor training yard at golden hour", camera: "high-angle three-quarter shot with a gentle orbit" },
    { id: "sp_cycling", move: "pedaling hard on a stationary spin bike out of the saddle with a determined expression", setting: "dark spinning studio with neon blue strip lights", camera: "over-the-shoulder shot with parallax depth" },
    { id: "sp_stretch", move: "flowing through a deep dynamic warm-up lunge-and-twist sequence on a mat", setting: "calm sunlit studio with wooden floor", camera: "wide shot with a very slow orbiting dolly" },
    { id: "sp_run", move: "sprinting hard on an outdoor track with powerful arm drive and focused breathing", setting: "open stadium track at sunrise with long shadows", camera: "side tracking shot with shallow depth of field" },
    { id: "sp_squat", move: "performing a deep barbell back squat with a controlled descent and a strong drive up", setting: "bright modern strength room with a mirror wall and soft top light", camera: "wide shot with a slow push-in" },
    { id: "sp_boxing", move: "throwing a fast combination of punches at a heavy bag, sweat spray frozen in the rim light", setting: "gritty boxing gym with a heavy bag on a solid chain and a red accent light", camera: "tight close-up on the face and shoulders with subtle handheld motion" },
    { id: "sp_kettlebell", move: "swinging a kettlebell between the legs and up to chest height with a full hip drive", setting: "bright modern functional-training box with large windows", camera: "side tracking shot at eye level with shallow depth of field" },
    { id: "sp_boxjump", move: "exploding into a high box jump onto a solid wooden plyo box and landing softly", setting: "clean white cross-training hall with soft top light", camera: "dynamic medium tracking shot at eye level" },
    { id: "sp_rowing", move: "driving a full stroke on a rowing machine with the legs, back and arms in sequence", setting: "modern gym with a glass wall and city skyline at dusk", camera: "side tracking shot with a slow glide" },
    { id: "sp_pullup", move: "doing explosive pull-ups on a fixed steel pull-up rig, chin clearing the bar", setting: "urban calisthenics park at dawn with cool backlight", camera: "low-angle shot looking up with parallax depth" },
    { id: "sp_medball", move: "slamming a medicine ball hard onto the floor and catching the rebound", setting: "raw concrete warehouse gym with hard window light", camera: "low front shot with a quick push-in" },
  ],
  beauty: [
    { id: "bt_mirror", move: "smiling at herself in a vanity mirror and softly pressing her fingertips on her cheek", setting: "warm vanity mirror with bulb lights", camera: "tight close-up with subtle handheld motion" },
    { id: "bt_hair", move: "brushing the hair back with one hand and turning her head toward the window light", setting: "bright elegant bedroom with sheer curtains", camera: "side tracking shot with shallow depth of field" },
    { id: "bt_robe", move: "walking out of a steamy bathroom in a robe and stretching with a relaxed smile", setting: "marble bathroom with soft morning light", camera: "dynamic medium tracking shot" },
    { id: "bt_towel", move: "patting the face dry with a plain towel and looking at the camera", setting: "clean white spa interior", camera: "high-angle three-quarter shot with a gentle orbit" },
    { id: "bt_dance", move: "dancing lightly while getting ready, spinning once with the hair flowing", setting: "sunlit loft with large windows", camera: "low-angle wide shot with a slow push-in" },
    { id: "bt_garden", move: "walking through a blooming garden touching the petals of a flower", setting: "outdoor garden in golden hour backlight", camera: "over-the-shoulder shot with parallax depth" },
    { id: "bt_pose", move: "turning slowly in a three-quarter portrait pose with natural glowing skin", setting: "colored seamless studio backdrop with soft light", camera: "slow orbit around the subject" },
    { id: "bt_laugh", move: "laughing with friends on a rooftop and tucking the hair behind the ear", setting: "sunlit rooftop terrace with skyline bokeh", camera: "handheld medium shot" },
  ],
  tech: [
    { id: "th_walk", move: "walking through a neon-lit city street at night with a natural stride", setting: "wet asphalt with neon reflections", camera: "side tracking shot at walking speed" },
    { id: "th_desk", move: "typing fast on a laptop and glancing at a glowing monitor", setting: "dim creative studio with a monitor glow", camera: "over-the-shoulder shot with parallax depth" },
    { id: "th_gamer", move: "playing an intense game with a controller, leaning forward with excitement", setting: "dark gaming room with colored LED strips", camera: "tight close-up with subtle handheld motion" },
    { id: "th_train", move: "riding a subway escalator while looking at the city lights", setting: "modern subway station with cool light", camera: "low-angle wide shot with a slow push-in" },
    { id: "th_bike", move: "riding a bicycle through a park path with the sun flickering through the trees", setting: "green park in golden hour", camera: "side tracking shot with shallow depth of field" },
    { id: "th_cafe", move: "working at a window table and stretching the arms with a satisfied smile", setting: "bright coffee shop with big windows", camera: "high-angle three-quarter shot" },
    { id: "th_run", move: "jogging along a riverside at sunrise with a steady rhythm", setting: "riverside promenade at sunrise", camera: "dynamic medium tracking shot at eye level" },
    { id: "th_studio", move: "making music at a desk, nodding to the beat and moving the hands over a keyboard", setting: "dark home studio with warm lamps", camera: "slow orbit around the subject" },
  ],
  fashion: [
    { id: "fs_runway", move: "walking confidently toward the camera with a fluid stride", setting: "minimalist loft with soft window light", camera: "low-angle wide shot with a slow push-in" },
    { id: "fs_jacket", move: "turning and adjusting a jacket collar in front of a clean concrete wall", setting: "concrete wall in golden hour", camera: "dynamic three-quarter angle" },
    { id: "fs_street", move: "crossing a busy crosswalk with a relaxed swagger", setting: "urban street at dusk with warm neon", camera: "side tracking shot at walking speed" },
    { id: "fs_spin", move: "spinning once so the fabric flows and laughing", setting: "colored seamless studio backdrop", camera: "slow orbit around the subject" },
    { id: "fs_stairs", move: "going up a stylish staircase with a light step looking over the shoulder", setting: "modern architectural stairs with hard light", camera: "high-angle three-quarter shot" },
    { id: "fs_cafe", move: "sitting down at a cafe table and crossing the legs with a confident look", setting: "cozy warm-lit cafe with wood textures", camera: "tight close-up with subtle handheld motion" },
    { id: "fs_roof", move: "walking along a rooftop railing with the hair moving in the wind", setting: "sunlit rooftop terrace with city skyline bokeh", camera: "over-the-shoulder shot with parallax depth" },
    { id: "fs_park", move: "strolling and twirling through a park in warm backlight", setting: "outdoor park in golden hour backlight", camera: "wide shot with a slow glide" },
  ],
  home: [
    { id: "hm_window", move: "opening a large window to the morning light and breathing in with a smile", setting: "bright modern kitchen with clean counters", camera: "fluid tracking shot" },
    { id: "hm_cook", move: "stirring a pot on a stove and tasting with a happy expression", setting: "warm cozy kitchen with wooden textures", camera: "tight close-up with subtle handheld motion" },
    { id: "hm_sofa", move: "stretching and relaxing on a sofa then laughing", setting: "cozy sunlit living room", camera: "low-angle shot with a slow push-in" },
    { id: "hm_clean", move: "mopping a shiny floor with long fluid strokes and dancing a little", setting: "bright open-plan living room", camera: "high-angle three-quarter shot with a gentle orbit" },
    { id: "hm_laundry", move: "folding a fresh white towel and hugging it", setting: "clean laundry room with soft window light", camera: "side tracking shot with shallow depth of field" },
    { id: "hm_plants", move: "watering plants on a balcony with a calm smile", setting: "sunlit balcony with greenery", camera: "over-the-shoulder shot with parallax depth" },
    { id: "hm_family", move: "playing with a child on the living room rug and tossing a soft ball", setting: "cozy living room with warm lamps", camera: "dynamic medium shot" },
    { id: "hm_bed", move: "tossing a clean sheet over a bed in one fluid motion", setting: "bright bedroom with sheer curtains", camera: "wide shot with a slow dolly" },
  ],
  auto: [
    { id: "au_door", move: "walking toward a parked dark car and opening the door with a smile", setting: "empty road at golden hour", camera: "low tracking angle" },
    { id: "au_garage", move: "closing a car door and smiling in a clean modern garage", setting: "clean modern garage with warm light", camera: "dynamic three-quarter angle" },
    { id: "au_wash", move: "polishing the car hood with long circular strokes", setting: "sunlit driveway", camera: "tight close-up with subtle handheld motion" },
    { id: "au_road", move: "driving along a coastal road with the wind in the hair and a relaxed grin", setting: "coastal road at sunset", camera: "side tracking shot at car speed" },
    { id: "au_hood", move: "checking under an open hood with a flashlight", setting: "dim garage with a hard side light", camera: "over-the-shoulder shot with parallax depth" },
    { id: "au_night", move: "walking through a neon-lit parking garage toward the car", setting: "concrete parking garage with neon", camera: "low-angle wide shot with a slow push-in" },
    { id: "au_moto", move: "putting on a helmet and starting a motorcycle", setting: "urban street at dawn", camera: "high-angle three-quarter shot" },
    { id: "au_trip", move: "loading a trunk and closing it with a satisfied look before a road trip", setting: "sunlit suburban street", camera: "wide shot with a slow glide" },
  ],
  pet: [
    { id: "pt_run", move: "running joyfully with a golden retriever across a field", setting: "sunny park", camera: "low tracking side view" },
    { id: "pt_pet", move: "crouching and petting a calm happy dog on the floor", setting: "sunlit living room floor", camera: "close warm light shot" },
    { id: "pt_walk", move: "walking a dog on a leash along a tree-lined street", setting: "autumn street with golden light", camera: "side tracking shot at walking speed" },
    { id: "pt_play", move: "throwing a plain ball for a dog to chase", setting: "green backyard", camera: "wide shot with a slow glide" },
    { id: "pt_cat", move: "stroking a relaxed cat on the sofa while it stretches", setting: "cozy warm-lit room", camera: "tight close-up with shallow depth of field" },
    { id: "pt_beach", move: "playing in the shallow water with a dog on a beach", setting: "beach at golden hour", camera: "dynamic medium tracking shot" },
    { id: "pt_trick", move: "teaching a dog to sit and giving a high five", setting: "bright modern interior with large windows", camera: "low-angle shot with a slow push-in" },
    { id: "pt_hug", move: "hugging a dog warmly and laughing", setting: "outdoor park in golden hour backlight", camera: "over-the-shoulder shot" },
  ],
  luxury: [
    { id: "lx_lobby", move: "walking slowly through a marble lobby with a composed elegant stride", setting: "minimalist marble hotel lobby with raking light", camera: "low-angle wide shot with a slow push-in" },
    { id: "lx_window", move: "turning toward a tall window and adjusting a jacket cuff", setting: "penthouse window at dusk with city bokeh", camera: "tight close-up with a slow lateral glide" },
    { id: "lx_car", move: "stepping out of a dark car under a covered entrance and buttoning a jacket", setting: "evening entrance with warm lanterns", camera: "side tracking shot at walking speed" },
    { id: "lx_stairs", move: "ascending a grand staircase with a light unhurried step", setting: "classic stone staircase with hard window light", camera: "high-angle three-quarter shot" },
    { id: "lx_lounge", move: "sitting down in a leather armchair and settling back calmly", setting: "dim lounge with warm amber lamps", camera: "slow orbit around the subject" },
    { id: "lx_gallery", move: "pausing in front of a large abstract painting with a composed posture", setting: "quiet gallery with soft overhead light", camera: "wide shot with a slow dolly" },
  ],
  food: [
    { id: "fd_board", move: "arranging fresh ingredients on a wooden board with quick precise hands", setting: "sunny rustic kitchen", camera: "top-down shot with a slow glide" },
    { id: "fd_serve", move: "serving a plated dish onto a table with steam rising", setting: "sunlit dining table with linen", camera: "tight close-up with subtle handheld motion" },
    { id: "fd_bite", move: "taking a first bite and closing the eyes with a satisfied smile", setting: "warm cozy kitchen counter", camera: "low-angle close shot with shallow depth of field" },
    { id: "fd_toast", move: "clinking two plain glasses at a laid table with friends", setting: "garden table in golden hour", camera: "dynamic medium shot" },
    { id: "fd_market", move: "choosing fresh produce at a colorful open-air market", setting: "morning farmers market", camera: "side tracking shot at walking speed" },
    { id: "fd_stir", move: "stirring a simmering pot and tasting from a wooden spoon", setting: "warm kitchen with copper textures", camera: "over-the-shoulder shot with parallax depth" },
  ],
  appliance: [
    { id: "ap_prep", move: "chopping fresh vegetables on a counter in a fluid rhythm", setting: "bright modern kitchen", camera: "side tracking shot with shallow depth of field" },
    { id: "ap_table", move: "carrying a hot dish to a family table while everyone reacts happily", setting: "sunlit dining room", camera: "dynamic medium shot" },
    { id: "ap_window", move: "opening a kitchen window to morning light and breathing in with a smile", setting: "airy white kitchen", camera: "fluid tracking shot" },
    { id: "ap_taste", move: "tasting from a spoon and nodding with approval", setting: "warm kitchen island with wood textures", camera: "tight close-up with subtle handheld motion" },
    { id: "ap_clean", move: "wiping a shiny steel counter with one smooth stroke", setting: "spotless modern kitchen", camera: "low-angle shot with a slow push-in" },
    { id: "ap_family", move: "kids and an adult laughing while setting the table", setting: "cozy dining area with warm lamps", camera: "wide shot with a slow dolly" },
  ],
  tools: [
    { id: "tl_sand", move: "sanding a wooden plank with long even strokes, dust rising", setting: "workshop bench with hard side light", camera: "low-angle close shot" },
    { id: "tl_measure", move: "measuring and marking a board with a pencil", setting: "tidy garage workshop", camera: "over-the-shoulder shot with parallax depth" },
    { id: "tl_carry", move: "carrying a wooden beam across a construction site at golden hour", setting: "building site with scaffolding", camera: "side tracking shot at walking speed" },
    { id: "tl_clamp", move: "tightening a clamp on a workpiece with firm determination", setting: "industrial workshop with warm tungsten lamps", camera: "tight close-up with subtle handheld motion" },
    { id: "tl_paint", move: "rolling paint onto a wall in smooth vertical strokes", setting: "bright renovated room with plastic sheets", camera: "dynamic medium shot" },
    { id: "tl_done", move: "stepping back to admire finished woodwork with satisfaction", setting: "workshop at dusk with warm light", camera: "slow orbit around the subject" },
  ],
  kids: [
    { id: "kd_blocks", move: "building a colorful tower of blocks on a rug with a child", setting: "bright playroom with soft daylight", camera: "low camera at the child eye level" },
    { id: "kd_ball", move: "tossing a soft ball back and forth and laughing", setting: "sunlit living room", camera: "dynamic medium shot with playful motion" },
    { id: "kd_read", move: "reading a picture book together on a cozy bean bag", setting: "warm reading corner with fairy lights", camera: "slow push-in" },
    { id: "kd_park", move: "running across a green park lawn with a child, hands joined", setting: "sunny city park", camera: "low tracking side view" },
    { id: "kd_draw", move: "drawing on a big sheet of paper on the floor with colored crayons", setting: "playroom with big windows", camera: "top-down shot with a slow glide" },
    { id: "kd_bubbles", move: "blowing soap bubbles in a garden while a child chases them", setting: "garden in golden hour backlight", camera: "wide shot with a slow glide" },
  ],
  outdoor: [
    { id: "od_ridge", move: "hiking along a ridge trail with a steady stride", setting: "mountain ridge at sunrise with mist", camera: "wide tracking shot with a slow push" },
    { id: "od_tent", move: "pitching a tent in a forest clearing with quick coordinated movements", setting: "forest clearing in morning light", camera: "side tracking shot at eye level" },
    { id: "od_fire", move: "warming the hands by a small campfire and smiling", setting: "campsite at dusk with warm firelight", camera: "tight close-up with subtle handheld motion" },
    { id: "od_river", move: "crossing a shallow stream by stepping across stones", setting: "clear mountain stream in golden light", camera: "low-angle shot with a gentle orbit" },
    { id: "od_summit", move: "reaching a summit and raising the arms to the horizon", setting: "rocky summit with wide valley view", camera: "slow orbit around the subject" },
    { id: "od_bike", move: "riding a mountain bike down a dirt trail with dust behind", setting: "forest single track at golden hour", camera: "side tracking shot with shallow depth of field" },
  ],
  generic: [
    { id: "gn_walk", move: "walking confidently through a bright modern space", setting: "bright modern interior with large windows and soft morning light", camera: "dynamic medium tracking shot at eye level" },
    { id: "gn_city", move: "crossing a city street at dusk with a relaxed smile", setting: "urban street at dusk with warm neon reflections", camera: "side tracking shot at walking speed" },
    { id: "gn_roof", move: "stretching the arms wide and breathing deep on a rooftop", setting: "sunlit rooftop terrace with city skyline bokeh", camera: "low-angle wide shot with a slow push-in" },
    { id: "gn_cafe", move: "laughing and turning a page while seated at a cafe table", setting: "cozy warm-lit room with wooden textures", camera: "tight close-up with subtle handheld motion" },
    { id: "gn_park", move: "jogging lightly and then jumping over a small step with joy", setting: "outdoor park in golden hour backlight", camera: "over-the-shoulder shot with parallax depth" },
    { id: "gn_studio", move: "dancing freely and spinning once with confidence", setting: "clean minimal studio with a colored seamless backdrop", camera: "slow orbit around the subject" },
    { id: "gn_stairs", move: "climbing a staircase two steps at a time with energy", setting: "modern architectural stairs with hard light", camera: "high-angle three-quarter shot" },
    { id: "gn_friends", move: "high-fiving a friend and laughing on a sunny terrace", setting: "sunny terrace with greenery", camera: "handheld medium shot" },
  ],
};
// V5.5: DEMONSTRAÇÃO REAL contextualizada ao nicho (1 cena por comercial). Só objetos GENÉRICOS e sem marca/texto — nunca inventa propriedade do produto.
const V5_DEMOS = {
  powder: { still: "a close dynamic shot of an adult athlete's hands pouring ONE single modest level scoop (a small realistic serving, never exaggerated, never overflowing) of plain white powder into a plain translucent unbranded shaker bottle, a thin controlled stream of powder falling straight into the shaker in a hard side light, a spotless clean counter with NO spilled powder, NO powder cloud and NO dust in the air", motion: "the hands pour ONE modest level scoop of powder (a small realistic serving) into the plain shaker, a splash of water joins, the lid closes and the shaker is shaken with real fluid motion; the powder stays inside the scoop and the shaker, the counter stays completely clean (no spilled powder, no clouds of powder)" },
  capsule: { still: "a close shot of an adult's hand pouring plain water from a plain glass pitcher into a plain glass beside a small plain dish, bright kitchen morning light", motion: "the hand lifts the plain glass, water pours and splashes, the person drinks with a satisfied expression, natural motion" },
  liquid: { still: "a close shot of an adult's hands pouring a clear plain liquid into a plain glass on a counter with sparkling droplets in a hard side light", motion: "the liquid pours in a continuous stream, the glass fills with splashes and the hand lifts it" },
  cream: { still: "a close shot of an adult's fingertips gently smoothing a plain white cream on the back of the hand in soft window light", motion: "the fingertips smooth the plain cream in slow circular motions until it is absorbed, the skin gleams softly" },
  device: { still: "a close shot of an adult's hands pressing and sliding on a plain unbranded device with a blank dark screen on a desk, soft rim light", motion: "the thumbs and fingers operate the plain device with real continuous precise gestures, a soft light reflection moves over it" },
  apparel: { still: "a close shot of an adult pulling and adjusting a plain unbranded fabric garment on the shoulders in front of a clean wall, soft window light", motion: "the person tugs, smooths and turns showing the fabric flowing and fitting naturally" },
  tool: { still: "a close shot of an adult's hands using a plain unbranded hand tool on a clean wooden workbench with a hard side light", motion: "the hands operate the plain tool with real continuous functional motion and wood dust particles flying" },
  food: { still: "a close shot of an adult's hands preparing food on a wooden board with steam and sunlight, plain unbranded ingredients", motion: "the hands chop and mix the plain ingredients with real continuous motion and rising steam" },
  pet: { still: "a close shot of an adult's hands pouring plain pet food into a plain bowl while a happy dog waits, warm indoor light", motion: "the hands pour the food, the dog's tail wags and it starts eating with natural motion" },
  generic: { still: "a close shot of an adult's hands interacting with a plain unbranded everyday object on a clean table in soft window light", motion: "the hands operate and handle the plain object with real continuous purposeful motion" },
};
const V5_DEMO_BY_THEME = { sport: "powder", beauty: "cream", tech: "device", fashion: "apparel", home: "tool", auto: "tool", pet: "pet", luxury: "generic", food: "food", appliance: "food", tools: "tool", kids: "generic", outdoor: "tool", generic: "generic" };
function v5Theme(key) { return V5_THEMES[String(key || "")] ? String(key) : "generic"; }
function v5DemoKey(themeKey, demoKey) {
  const k = String(demoKey || "");
  return V5_DEMOS[k] ? k : V5_DEMO_BY_THEME[v5Theme(themeKey)] || "generic";
}
// V5.8: categoria semântica da atividade — duas cenas da MESMA categoria no mesmo comercial são reprovadas no planejamento (antes de gastar créditos)
const V5_ACT_CAT = { sp_deadlift: "strength", sp_kettlebell: "strength", sp_pullup: "strength", sp_boxing: "combat", sp_ropes: "conditioning", sp_medball: "conditioning", sp_boxjump: "conditioning", sp_cycling: "cardio", sp_rowing: "cardio", sp_stretch: "mobility", sp_run: "running", sp_squat: "legs" };
const V5_HOOK_CAT = { sport: "combat" }; // o gancho do nicho esportivo já é uma boxeadora: nenhuma cena de ação pode repetir a categoria
function v5ActCat(id) { return V5_ACT_CAT[id] || String(id || ""); }
function v5ValidateActivityPlan(themeKey, ids) {
  const seen = {}, bad = [], hook = V5_HOOK_CAT[v5Theme(themeKey)] || "";
  (ids || []).forEach((id) => { const c = v5ActCat(id); if (!id) return; if (seen[c] !== undefined || c === hook) bad.push({ id, cat: c, reason: c === hook ? "repete a categoria do gancho" : "categoria repetida" }); else seen[c] = id; });
  return { ok: bad.length === 0, bad };
}
// atividade da cena: determinística por índice; em regeneração evita as atividades/categorias já usadas (`avoid`) para nunca repetir
// v8.4.2: classe de enquadramento da cena (geral/medio/close/macro) — usada para auditar variedade de planos; NAO altera a escolha (a regra de categoria unica por comercial tem prioridade)
function v5ShotSize(camera) { const c = String(camera || "").toLowerCase(); if (/macro|extreme close/.test(c)) return "macro"; if (/close/.test(c)) return "close"; if (/wide/.test(c)) return "wide"; return "medium"; }
function v5PickActivity(themeKey, idx, salt, avoid) {
  const list = V5_ACTIVITIES[v5Theme(themeKey)] || V5_ACTIVITIES.generic;
  const used = new Set((Array.isArray(avoid) ? avoid : []).map((x) => String(x || "")));
  const usedCat = new Set([...used].map(v5ActCat)), hook = V5_HOOK_CAT[v5Theme(themeKey)] || "";
  const start = (Math.abs(idx | 0) + 3 * Math.abs(salt | 0)) % list.length;
  for (let k = 0; k < list.length; k++) { const a = list[(start + k) % list.length]; if (!used.has(a.id) && !usedCat.has(v5ActCat(a.id)) && v5ActCat(a.id) !== hook) return a; }
  for (let k = 0; k < list.length; k++) { const a = list[(start + k) % list.length]; if (!used.has(a.id) && v5ActCat(a.id) !== hook) return a; } // v8.5: nunca repete a categoria do gancho (boxe) mesmo quando as categorias distintas se esgotam
  for (let k = 0; k < list.length; k++) { const a = list[(start + k) % list.length]; if (!used.has(a.id)) return a; }
  return list[start];
}
function v5FindActivity(themeKey, id) {
  const list = V5_ACTIVITIES[v5Theme(themeKey)] || V5_ACTIVITIES.generic;
  return list.find((a) => a.id === String(id || "")) || null;
}
// V5.2: pessoa diferente por cena
const V5_PERSONS = [
  "an adult woman in her late 20s with dark curly hair", "an adult man in his 30s with a short beard", "an adult woman in her 40s with short silver-blonde hair",
  "a young adult man with a shaved head and a relaxed smile", "an adult woman with long straight black hair", "a middle-aged man with grey temples and a confident expression",
];
// V5.5: plataformas premium (produto sempre APOIADO em superfície com sombra de contato — zero flutuando)
const V5_PLATFORMS = [
  "a polished black marble pedestal with fine gold veining and a mirror-like reflective top",
  "a brushed-titanium plinth with thin amber edge-light lines and a softly reflective satin top",
  "a frosted-glass podium with a glowing edge light and a glossy dark reflective base",
  "a dark slate slab with a thin film of water mirroring the light and a brushed-steel border",
];
// V5.6: superfícies de apresentação VARIADAS (nunca a mesma plataforma circular): bancada escura texturizada, metal, pedra arquitetônica, vidro, madeira, concreto, acrílico
const V5_SURFACES = [
  "a dark textured stone workbench top, hard side rim light",
  "a wide brushed-metal tabletop with a long soft linear reflection and a cool edge light from the side",
  "an architectural travertine stone ledge with warm raking side light grazing the stone texture",
  "a black matte concrete slab with a thin film of water mirroring the light",
  "a dark walnut wood bench with a soft amber lamp glow and a softly blurred warm background",
  "a polished black marble counter with fine gold veining and a mirror-like reflective top",
  "a frosted-glass shelf with a glowing edge light and a glossy dark reflective base",
  "a charcoal slate slab with a thin brushed-steel border and cool backlight",
  "a wide anodized-titanium rectangular plinth with thin amber edge-light lines and a satin top",
  "a smoked-mirror acrylic surface with long soft reflections and a single sharp side light",
];
function v5Surface(themeKey, kind, idx, salt) {
  let h = 0; for (const ch of String(v5Theme(themeKey))) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const off = { stage: 0, studio: 3, platform: 5 }[kind] || 0;
  return V5_SURFACES[(h + off + 3 * Math.abs(idx | 0) + Math.abs(salt | 0)) % V5_SURFACES.length] + ", a wide flat surface seen from a slightly elevated eye level with ONE sharp, clearly visible horizontal front edge where the surface ends (never a round or circular podium)";
}
// v6.5: politica por TIPO de produto (allowlist do diretor). "rigid" = embalagem/frasco (padrao, nada muda); "wear" = peca de roupa (sem orbita, sem "rotulo");
// "timepiece" = relogio/joia (dial e detalhes, orbita curta); "fragrance" = frasco de vidro. So reescreve o texto dos prompts de produto (bp/b3).
const V5_KINDS = { rigid: 1, wear: 1, timepiece: 1, fragrance: 1 };
function v5Kind(k) { return V5_KINDS[String(k || "")] ? String(k) : "rigid"; }
function v5KindAdapt(prompt, kind) {
  kind = v5Kind(kind);
  if (kind === "rigid") return prompt;
  let out = String(prompt);
  if (kind === "wear") {
    out = out.replace(/The product container is a rigid object resting firmly on the premium platform/g, "The garment is presented neatly and still on the premium platform")
      .replace(/a controlled orbital arc of 5 to 12 degrees around the product with a slow 4 to 8 percent push-in, never hiding the front label/g, "a slow 4 to 8 percent push-in with a slight lateral glide of about 3 percent, no orbit")
      .replace(/with a controlled orbital arc of 5 to 12 degrees that never hides the front label, then/g, "with a slight lateral glide, then")
      .replace(/the front label|its front label|the label|label text|label geometry|its label/g, "the fabric and front details").replace(/brand text, /g, "")
      .replace(/ONLY the camera moves:/g, "ONLY the camera moves (the garment keeps its exact shape, never morphing, never gaining or losing seams, buttons, pockets or straps):");
  } else if (kind === "timepiece") {
    out = out.replace(/The product container is a rigid object/g, "The timepiece is a rigid object").replace(/the front label|its front label|the label/g, "the dial and case").replace(/label text|label geometry|its label/g, "dial markings and hands")
      .replace(/ONLY the camera moves:/g, "ONLY the camera moves (the hands, markers and crown stay exactly as in the reference, nothing animated):");
  } else if (kind === "fragrance") {
    out = out.replace(/The product container is a rigid object/g, "The glass bottle is a rigid object").replace(/ONLY the camera moves:/g, "ONLY the camera moves (the glass, cap and sprayer stay exactly as in the reference):");
  }
  return out;
}
// ============================================================================
// v8.0 — MOCKUP PREMIUM (Nano Banana Pro Edit) integrado ao fluxo real. Recebe SEMPRE a foto original higienizada (pixels reais do produto), nunca um recorte.
// 4 direções fotográficas complementares (supergancho • lateral • detalhe • hero final); cenário/luz adaptados ao TIPO de produto e ao nicho. Fidelidade é auditada
// por visão (mockup_fidelity_check) e, se reprovar duas vezes, o cliente volta ao quadro composto protegido (nunca entrega produto adulterado).
// ============================================================================
const V5_MOCKUP_BASE = "Transform the original photograph of the product into an extremely luxurious premium mockup image, professional studio lighting, SONY A7 IV photographic aesthetic, 85mm f/1.4 lens. Keep rigorously every real detail of the product: exact brand, logo, label text, typography, words, shape, colors, proportions, materials, textures, cap/lid, components and finishes - do NOT redraw, rewrite, translate, add or remove anything on the product, and never invent text or details that are not visible in the original. Improve only the photography and the light: sophisticated softbox key light with rim light, professional soft reflections, natural soft shadows and a real contact shadow exactly where the product touches a believable surface (the product is always physically resting on it, never floating), cinematic shallow depth of field, cinematic contrast, extraordinary sharpness, correct perspective, realistic textures, physically integrated with the environment so it looks photographed there and never cut out and pasted. PHOTOGRAPHIC INTEGRATION (mandatory, v8.4): the product is lit by the SAME lights as the environment - matching color temperature, a soft light wrap on its edges, ambient occlusion where it touches the surface, a faithful glossy reflection of its base on the surface, colored bounce light from the surface on its lower edge, identical grain, sharpness falloff and depth of field on product and background; one large softbox key light, a thin strip-light rim and a subtle fill; true photographic microcontrast with visible micro-texture of plastic, metal, glass and paper; no plastic CGI sheen, no HDR halo. Absolutely no light beams, no colored light streaks, no lens flare, no glowing particles, no smoke, no fog. Every direction must use a DIFFERENT environment; never repeat the same background. International luxury advertising campaign look. Vertical 9:16 composition, product fully visible, centered in the vertical safe area (between 20% and 80% of the height), no text, no watermark, no props covering the product.";
const V5_MOCKUP_DIRS = [
  "DIRECTION 1 - SUPER-HOOK REVEAL: dramatic low camera angle (hero perspective), a strong thin strip-light rim and one warm kicker against a deep, richly graded dark background with soft blurred premium bokeh, the product occupies 40-50% of the frame and is razor sharp, an unexpected cinematic composition (never a plain centered catalog shot), powerful and luxurious first impression.",
  "DIRECTION 2 - SIDE-LIT ELEGANCE: the product keeps the SAME viewing side as in the photo; light comes sharply from the left with long soft gradients and elegant reflections, slightly off-center placement with generous negative space on one side, lighter airy mood than direction 1.",
  "DIRECTION 3 - DETAIL FOCUS: tighter framing (the product fills about 60-70% of the frame), very shallow depth of field, raking light that reveals the real finish and texture of the visible surfaces; do not invent any surface or text that is not visible in the photo.",
  "DIRECTION 4 - FINAL HERO COMPOSITION: the most luxurious frame of the whole campaign, clearly superior to the opening shot: {{HERO_SURFACE}}, a large overhead softbox plus a thin strip-light rim and a subtle fill, deep graded dark background with layered softly blurred bokeh, perfect contact shadow and physically coherent reflections, clean negative space below the product for the call to action, in a different environment and color temperature from the other directions.",
];
const V5_MOCKUP_KIND = {
  timepiece: "Environment: dark polished stone or black velvet with crisp specular reflections on glass and metal; keep the dial, hands, indices and bezel exactly as photographed.",
  fragrance: "Environment: mirror-polished dark glass surface, backlit glow through the glass, subtle caustics; keep the bottle shape, liquid color, cap and printed label exactly as photographed.",
  wear: "Environment: editorial still-life, the garment neatly presented on a premium neutral surface or hanger with soft raking light revealing fabric weave; keep pattern, color, cut, seams and prints exactly as photographed.",
  rigid: "Environment: a premium studio set with layered depth (surface, softly blurred background planes), crisp reflections and a believable contact shadow; keep the container shape, cap and printed label exactly as photographed.",
};
// v8.5.1: materiais/ambientes do HERO por nicho (3 variantes por tema, escolhidas por tema+salt) — nunca o mesmo mármore preto/pedestal para tudo
const V5_HERO_MATERIALS = {
  sport: ["a raw poured-concrete ledge with a thin brushed-steel edge, cool window light from the left and a soft blurred gym interior", "a brushed anodized-aluminum plinth with a warm amber rim light and a dark graded studio background", "a dark walnut bench top with a satin finish, warm practical lights and a softly blurred locker-room depth"],
  beauty: ["a pale travertine slab with a soft blush-to-cream gradient backdrop and gentle diffused daylight", "a frosted-glass shelf lit from behind with a soft pearl glow and a clean blurred vanity background", "a satin-finish ivory ceramic tile surface with a soft window light and a delicate shadow gradient"],
  tech: ["a matte graphite desk surface with a thin cool edge light and a blurred minimalist workspace behind", "a brushed-metal tabletop with a long soft linear reflection and a deep blue-graded background", "a smoked-glass shelf with crisp reflections and a faint neutral-gray studio gradient"],
  fashion: ["a pale oak platform with soft raking window light and a warm neutral editorial backdrop", "a stone-gray plaster step with a gentle side light and a softly blurred loft interior", "a cream linen-covered block with delicate fabric texture and a clean light gradient behind"],
  home: ["a warm light-oak kitchen counter with soft morning window light and a softly blurred cozy interior", "a honed limestone surface with a clean diffused light and a muted neutral background", "a white satin-lacquer shelf with a thin warm edge light and a blurred living-room depth"],
  auto: ["a dark textured asphalt-gray slab with cool rim lights and a softly blurred garage background", "a brushed-steel workbench with a hard side light and a graded charcoal backdrop", "a carbon-gray satin surface with a thin red-amber edge light and clean negative space"],
  pet: ["a warm natural-wood floor corner with soft sunlight and a softly blurred cozy living room", "a pale rattan-textured surface with gentle daylight and a clean cream background", "a light-gray felt-textured block with soft window light and blurred greenery behind"],
  luxury: ["a honed champagne-toned stone plinth with a thin gold-tinted rim light and a deep neutral gradient", "a mirror-polished smoked-glass surface with long soft reflections and a single sharp side light", "a brushed-bronze plate with a warm edge light and a dark graded background"],
  food: ["a rustic light-wood table with warm window light and a softly blurred kitchen background", "a matte slate board with a soft side light and a clean neutral backdrop", "a ceramic-tile counter with bright natural light and gentle shadows"],
  appliance: ["a clean white-quartz counter with soft top light and a blurred bright kitchen behind", "a light-oak surface with a diffused window light and a neutral warm background", "a matte stainless-steel surface with crisp soft reflections and a clean gradient"],
  tools: ["a dark scarred-oak workbench with a hard raking side light and a blurred workshop behind", "a brushed-steel plate with a cool edge light and a charcoal gradient", "a raw concrete block with a warm practical light and clean negative space"],
  kids: ["a soft pastel painted-wood platform with warm daylight and a blurred playful room behind", "a cream felt surface with gentle window light and clean negative space", "a pale beech-wood shelf with soft diffused light and a light blurred background"],
  outdoor: ["a mossy-stone ledge with golden backlight and a softly blurred forest background", "a weathered timber plank with warm low sun and blurred greenery", "a granite slab with cool morning light and a hazy-free blurred landscape"],
  generic: ["a honed light-stone slab with soft raking light and a clean blurred studio background", "a warm oak surface with a soft window light and neutral graded backdrop", "a satin-lacquer surface with a thin edge light and long soft reflections"],
};
function v5HeroSurface(themeKey, salt) {
  const L = V5_HERO_MATERIALS[v5Theme(themeKey)] || V5_HERO_MATERIALS.generic; let h = 0; for (const ch of String(v5Theme(themeKey))) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return L[(h + Math.abs(salt | 0)) % L.length] + ", with a physically coherent reflection and a soft realistic contact shadow";
}
function v5MockupPrompt(themeKey, kind, dir, salt, strict) {
  const d = Math.min(3, Math.max(0, dir | 0)), k = V5_MOCKUP_KIND[v5Kind(kind)];
  const surf = v5Surface(themeKey, "platform", d + 1, salt || 0);
  return V5_MOCKUP_BASE + " " + V5_MOCKUP_DIRS[d].replace("{{HERO_SURFACE}}", v5HeroSurface(themeKey, salt)) + " " + k + " Surface and set: " + surf + "." +
    (strict ? " STRICT IDENTITY MODE: copy the brand, label, every word and every graphic of the product pixel-faithfully from the photo; if unsure about any detail leave it exactly as in the photo." : "");
}
async function mockupFidelityCheck(body, falKey) {
  const a = normalizeSingleImage(body?.original, "image/jpeg"), b = normalizeSingleImage(body?.result, "image/png");
  if (!a || !b) return { ok: true, inconclusive: true, skipped: "sem imagens" };
  const prompt = "Image 1 is the ORIGINAL product photo. Image 2 is a generated premium mockup of the SAME product. Compare ONLY the product. Answer ONLY with JSON: " +
    '{"original_text": "all legible label/brand text in image 1", "result_text": "all legible label/brand text in image 2", "text_identical": true|false, "logo_or_brand_changed": true|false, "shape_proportions_changed": true|false, "colors_changed": true|false, "parts_added_or_removed": true|false, "invented_text_or_details": true|false, "looks_like_pasted_cutout": true|false, "product_floating_without_contact_shadow": true|false, "product_count": integer}';
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: [a, b], prompt, temperature: 0, max_tokens: 500 }, 30000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]), t = (x) => x === true || String(x).toLowerCase() === "true", issues = [];
      if (!t(p.text_identical)) issues.push("texto do rótulo diferente do original");
      if (t(p.logo_or_brand_changed)) issues.push("marca/logotipo alterado");
      if (t(p.shape_proportions_changed)) issues.push("formato/proporções alterados");
      if (t(p.colors_changed)) issues.push("cores alteradas");
      if (t(p.parts_added_or_removed)) issues.push("componentes adicionados/removidos");
      if (t(p.invented_text_or_details)) issues.push("texto/detalhe inventado");
      if (t(p.looks_like_pasted_cutout)) issues.push("aparência de recorte colado");
      if (t(p.product_floating_without_contact_shadow)) issues.push("produto flutuando/sem sombra de contato");
      if (Number(p.product_count) > 1) issues.push("mais de uma unidade do produto");
      return { ok: issues.length === 0, issues, originalText: String(p.original_text || "").slice(0, 300), resultText: String(p.result_text || "").slice(0, 300), model, note: "auditoria por visão: NÃO substitui a revisão humana" };
    } catch (_) {}
  }
  return { ok: true, inconclusive: true, skipped: "visão indisponível" };
}

// v9.2 — prompts do layout 3 (servidor = fonte da verdade; equivalem às cenas de nexora-ugc.js). Cena por índice: 0 gancho, 1 prova, 2 close-up, 3 objeção, 4 fechamento, 5 fechamento (2º hero).
const V5_UGC_SCENES = [
  "Scene 1 (hook, immediate action): the product enters action right away or a before-and-after happens in front of the camera, real domestic or everyday setting, natural window light, authentic UGC look, ZERO plain white background, fast approaching camera move (firm push-in with light handheld energy).",
  "Scene 2 (visual proof): practical demonstration of the main benefit actually happening in a human hand or in real use, real functional hand action with five natural fingers, natural side light, medium shot with a gentle lateral glide.",
  "Scene 3 (quality close-up): finish, texture or fit detail in a 100mm macro with shallow depth of field and a micro-glide; geometry, label text and proportions strictly locked to the reference image (never change weight, text or proportions); product resting on a tactile real surface with a soft contact shadow.",
  "Scene 4 (objection breaker / unboxing): complementary view, real packaging or contents, or resistance in everyday use, on a real everyday table or bench in natural light, smooth three-quarter lateral move.",
  "Scene 5 (dynamic closing hero): the product highlighted on a real surface with a real contact shadow, three-point commercial lighting, continuous camera movement (slow push-in or dolly-out) until the very last frame, NEVER a frozen or static frame.",
  "Scene 5b (second hero clip): the same hero product from a DIFFERENT angle and camera direction than the previous clip, slow diagonal dolly, continuous movement until the last frame, never frozen.",
];
const V5_UGC_COMMON = " Strict reference: reproduce exactly the product of the image (shape, proportions, colors, materials, exact component count), nothing invented, rigid object without morphing. Never floating or balanced on a thin tip: resting on a real surface or held by a five-finger human hand in functional action. No text, subtitles, logos of other brands, prices or watermarks; keep only the real label unchanged. Continuous movement until the last frame, no sound. Photorealistic 9:16 vertical.";
const V5_NEG_UGC = "floating product, levitating, pasted flat photo, sticker look, text changes, new text, morphing, deformed label, mirrored text, extra or missing parts, deformed hands, extra fingers, white background, black background, frozen frame, wobble, flicker, strobe, blur, distort, low quality, watermark, logo, subtitles, spoken voice";
function v5UgcPrompt(idx, sec) {
  const n = v5UgcClipCount(sec), i = Math.min(Math.max(0, idx | 0), n - 1);
  return "Independent short clip " + (i + 1) + " of " + n + " of a vertical UGC commercial. " + V5_UGC_SCENES[Math.min(i, V5_UGC_SCENES.length - 1)] + V5_UGC_COMMON;
}
function v5Prompts(themeKey, actionIdx, salt, opts) {
  opts = opts || {};
  const t = V5_THEMES[v5Theme(themeKey)];
  const act = opts.activity || v5PickActivity(themeKey, actionIdx, salt, opts.avoid);
  const isDemo = Boolean(opts.demo), demo = V5_DEMOS[v5DemoKey(themeKey, opts.demoKey)];
  const platStage = v5Surface(themeKey, "stage", 0, salt), platStudio = v5Surface(themeKey, "studio", 0, salt), platPlat = v5Surface(themeKey, "platform", actionIdx, salt);
  const person = V5_PERSONS[(Math.abs(actionIdx | 0) + 7 * Math.abs(salt | 0)) % V5_PERSONS.length];
  const kd = v5Kind(opts.kind);
  const out = {
    activityId: isDemo ? "demo_" + v5DemoKey(themeKey, opts.demoKey) : act.id,
    still_hook: "Photorealistic 9:16 vertical cinematic frame of " + t.hook + " Palette: " + t.accent + "." + V5_STILL_TAIL,
    still_stage: "Luxury advertising photograph shot on a Sony A7 IV with an 85mm f/1.4 lens, professional studio softboxes and backlight. Photorealistic 9:16 vertical empty premium stage: " + platStage + " in the lower third, two soft volumetric spotlight beams from above, subtle " + t.accent + " rim light, gentle haze, calm EMPTY center of the surface reserved for a product, nothing on the surface. No product, no people, no hands, no text, no letters, no logos, no watermark.",
    still_studio: "Luxury advertising photograph shot on a Sony A7 IV with an 85mm f/1.4 lens, professional studio softboxes and backlight. Photorealistic 9:16 vertical empty ultra-premium product photography set: " + platStudio + " in the lower third on a seamless dark graphite backdrop, large soft key light from the upper left, cool rim light on the right with " + t.accent + " accents, volumetric haze shafts, mirror-like reflections, a few discreet golden dust particles in the background only, shallow depth of field, calm EMPTY center area on the surface reserved for a product, nothing on it. No product, no jar, no people, no hands, no text, no letters, no logos, no watermark.",
    still_platform: "Luxury advertising photograph shot on a Sony A7 IV with an 85mm f/1.4 lens, professional studio softboxes and backlight. Photorealistic 9:16 vertical empty luxury product stage: " + platPlat + " in the lower half, soft volumetric spotlight beams from above, rim light with " + t.accent + " accents, realistic glossy reflections on the surface, subtle haze and a few discreet floating particles in the background only, shallow depth of field, calm EMPTY center of the surface reserved for a product, nothing on it. No product, no people, no hands, no text, no letters, no logos, no watermark.",
    still_action: isDemo
      ? "Photorealistic 9:16 vertical cinematic photograph shot on a full-frame camera with an 85mm lens at f/2. REAL PRODUCT-USE DEMONSTRATION: " + demo.still + ". Leave a clear EMPTY flat area of the counter in the right third of the frame (about 30% of the frame width), nothing on it. Only plain generic unbranded objects, correct hand anatomy with five fingers per hand. No text, no letters, no logos, no watermark, no brand, no price, no packaging graphics, no hanging cables."
      : "Photorealistic 9:16 vertical cinematic photograph shot on a full-frame camera with an 85mm lens at f/2. Mood of the commercial (inspiration only): " + t.hook + " THIS shot must be visually distinct from every other shot of the commercial, so use exactly: the person is " + person + "; activity: " + act.move + "; location: " + act.setting + "; camera: " + act.camera + ". Natural skin texture, authentic lifestyle moment. Clean physics: equipment is always properly supported or held, no cables, no wires, no rods or poles hanging in the air, nothing floating." + V5_STILL_TAIL,
    hand: "Photo edit, strictly minimal: remove ONLY the human hand, fingers and fingernails touching or holding the product (if there is none, change nothing), and reconstruct the small hidden part of the container behind them (same color, material and curvature as the visible side). Keep EVERY other pixel of the product identical: front label, brand name, product name, typography, colors, seals, lid and proportions must stay exactly as photographed; do not redraw, repaint, translate, blur, restyle, recolor or move anything. Plain light background, ONE single product unit, no people, no hands, no added text, no props.",
    hand_strict: "Photo edit, second and STRICT pass: the product MUST end up completely free of any human skin. Remove every hand, finger, thumb, fingernail, palm, wrist and arm part, including every shadow or skin-colored patch they leave on the product, and reconstruct the hidden part of the container behind them with the same color, material and curvature as the visible side, with the label continuing naturally. Keep the front label, brand name, product name, typography, colors, seals, lid and proportions exactly as photographed; do not redraw or restyle anything else. Plain light background, ONE single product unit, no people, no hands, no added text, no props.",
    video_b1: "One continuous immersive cinematic transition from the first frame to the last frame: the camera pushes forward through the energy of the first scene; a soft, low-intensity light sweep crosses the frame and reveals a polished metal stage; the camera then settles into a slow gentle push-in on the stage where the product stands rigid, unchanged and centered, label facing the camera. FAST IMPACT: any light sweep lasts AT MOST 0.2 seconds and stays subtle; right after that the stage, the product and its label are 100% sharp, clean and fully readable for the rest of the clip. Restrained effects only: NO radial starburst rays, NO full-screen flash, NO lightning, NO energy waves, NO exaggerated sparks, NO dense particles, NO thick smoke; nothing ever covers, distorts or alters the product or its label. Smooth, no flicker, no strobe, no cross-dissolve ghosting.",
    video_b2: isDemo
      ? "One single continuous shot of a REAL product-use demonstration: " + demo.motion + ". Real continuous functional hand and object motion the entire time, correct anatomy with five fingers per hand, natural physics, dynamic camera with subtle handheld energy and shallow depth of field. The real product container already standing in the right third of the frame stays perfectly still, rigid and completely unchanged (its label, shape and colors never change, it is never touched, moved or deformed). Every other object is plain and unbranded: no text, no logos, no packaging graphics anywhere else. No cuts, no flicker."
      : "One single continuous shot of real, powerful human motion: the person performs this activity: " + act.move + "; visible full-body or arm movement the entire time, never standing still, never only blinking or smiling; correct anatomy, perfect hands with five fingers, natural weight and momentum; clean physics, equipment properly supported or held, no cables, wires, rods or poles hanging or floating; the camera performs a real dynamic move (" + act.camera + ") with subtle handheld energy and real depth parallax, shallow depth of field, cinematic rim lighting. Only generic unbranded equipment appears: no commercial product, jar, bottle, packaging, logo or text anywhere. No cuts, no flicker.",
    video_bp: V5_EMPTY_SCENE + (Math.abs(actionIdx | 0) % 2 === 0
      ? "Premium luxury commercial product shot. The product container is a rigid object resting firmly on the premium platform with a realistic soft contact shadow and glossy reflections; it stays perfectly still, upright, with its front label readable and its geometry, label text and colors never changing. ONLY the camera moves: a controlled orbital arc of 5 to 12 degrees around the product with a slow 4 to 8 percent push-in, never hiding the front label, while volumetric light shafts glide across the background and a few discreet particles drift behind the product. Cinematic shallow depth of field, stable, no flicker, no cuts, ends settling toward the front label. Look: Sony A7 IV with an 85mm f/1.4 lens, refined creamy bokeh, volumetric studio lighting, a specular highlight sweeping across the label, one smooth rack-focus onto the brand name. The label geometry stays perfectly flat and locked during the orbit: no lateral stretching, bending or warping of any letter or logo."
      : "Premium luxury commercial macro product shot. The product container is a rigid object resting firmly on the premium platform with a realistic soft contact shadow and glossy reflections; it stays perfectly still, with its label text, colors and geometry never changing. ONLY the camera moves: a smooth macro approach that closes 8 to 15 percent toward the front label with a slight lateral drift of about 4 percent, shallow depth of field with the label sharp and readable, volumetric light sweeping across the surface, a few discreet particles behind the product. No flicker, no cuts, no morphing of any text. Look: Sony A7 IV with an 85mm f/1.4 lens, creamy bokeh, a specular highlight sweeping across the label, locked label geometry with no lateral distortion of letters or logo."),
    video_b3: V5_EMPTY_SCENE + "Premium luxury commercial hero product shot. The product container is a rigid object resting firmly on the premium platform with a realistic soft contact shadow and glossy reflections (never floating, never a pasted photo); it stays perfectly still, upright and centered with its front label facing the camera, and its label, brand text, colors and geometry never change; the label stays sharp and readable until the last frame. ONLY the camera moves: a smooth push-in of 4 to 8 percent with a controlled orbital arc of 5 to 12 degrees that never hides the front label, then the camera slowly stabilizes on a calm frontal hero frame for the final second, while volumetric light shafts glide across the studio and a few discreet golden particles drift in the background only. Cinematic shallow depth of field, no flicker, no cuts. Look: Sony A7 IV with an 85mm f/1.4 lens, international luxury campaign finish, volumetric studio light, elegant specular reflections gliding over the label, a slow progressive approach toward the label, the label geometry locked (no lateral distortion of letters or logo), final hero frame calm and sharp. Preserve every original detail of the product exactly as in the reference image: every printed marking, color, texture, seam, cap, seal and proportion stays identical, nothing is redrawn, restyled, simplified or invented, and no extra text or glyph appears anywhere.",
  };
  if (!isDemo && v5ActCat(act.id) !== "combat") { const NC = " This is NOT a combat sport: no boxing gloves, no punching, no boxing ring and no heavy bag anywhere in the shot."; out.video_b2 += NC; out.still_action += NC; } // v7.4: só a cena de combate pode ter luvas
  out.video_bp = v5KindAdapt(out.video_bp, kd); out.video_b3 = v5KindAdapt(out.video_b3, kd);
  return out;
}
// V5.5: PRODUTO = ~60% do tempo de tela. 15s = Bloco 1 (impacto + palco do produto) + clipes de ação (vídeo real) + clipes de PRODUTO (plataforma premium) + Hero.
// O total de clipes pagos por duração é o mesmo da V5.4 (4/6/7/11), apenas redistribuído: custo em créditos inalterado.
// v9.0: FONTE ÚNICA do plano. Layout 2 (padrão, V8.8+): produto protagonista (15 s = b1 + 4 produto + 1 demo + 2 personagens + b3). Layout 1 (≤ V8.7): 5 ação + 2 produto.
// O cliente envia o plano (kind:variant) em v5_start; o servidor VALIDA contra os layouts conhecidos ANTES de qualquer chamada paga e grava o layout no token (retomadas usam o plano ORIGINAL do manifesto).
// v9.2 — layout 3 ("ugc"): clipes independentes (1 cena por prompt), sem b1/b3/b2/bp. 12 s = 5 clipes (2,5/2,5/2,5/2,5/2,0); 15 s+ = 6 (a cena de fechamento vira 2 clipes hero). Aditivo: layouts 1 e 2 intactos.
function v5UgcClipCount(sec) { return (Number(sec) || 15) <= 12.5 ? 5 : 6; }
function v5BlockCount(sec, layout) {
  const s = Number(sec) || 15;
  if (Number(layout) === 3) { const n = v5UgcClipCount(s); return { actions: 0, products: 0, ugc: n, stills: 0, total: n }; }
  const total = s <= 12 ? 4 : s <= 17 ? 7 : s <= 24 ? 7 : 11; // total de clipes pagos (b2 + bp) — idêntico nos dois layouts
  const products = Number(layout) === 1 ? (s <= 12 ? 1 : s <= 17 ? 2 : s <= 24 ? 3 : 4) : (s <= 12 ? 2 : s <= 24 ? 4 : 6);
  return { actions: total - products, products, stills: 0, total };
}
function v5LayoutFromPlan(sec, plan) { // plan: ["b1:0","bp:0","b2:0",...] ou {actions, products}; devolve 1|2 ou 0 (inválido); sem plano => 2
  if (plan === undefined || plan === null) return 2;
  if (Array.isArray(plan) && plan.length && plan.every((x) => /^ugc:\d{1,2}$/.test(String(x || "")))) { // layout 3: exatamente os índices 0..n-1, sem repetição
    const n = v5UgcClipCount(sec), idxs = plan.map((x) => Number(String(x).split(":")[1])).sort((u, v) => u - v);
    return plan.length === n && idxs.every((v, i) => v === i) ? 3 : 0;
  }
  let a = 0, p = 0, b1 = 0, b3 = 0;
  if (Array.isArray(plan)) { for (const x of plan.slice(0, 40)) { const k = String(x || "").split(":")[0]; if (k === "b2") a++; else if (k === "bp") p++; else if (k === "b1") b1++; else if (k === "b3") b3++; else return 0; } if (b1 !== 1 || b3 !== 1) return 0; }
  else if (typeof plan === "object") { a = Number(plan.actions); p = Number(plan.products); }
  else return 0;
  for (const l of [2, 1]) { const bc = v5BlockCount(sec, l); if (bc.actions === a && bc.products === p) return l; }
  return 0;
}
function v5DemoVariant(sec, layout) { return Math.floor(v5BlockCount(sec, layout).actions / 2); }
function v5TotalCredits(sec, layout) {
  const bc = v5BlockCount(sec, layout);
  if (Number(layout) === 3) return V5_CREDITS.video_ugc * bc.ugc;
  return V5_CREDITS.video_b1 + V5_CREDITS.video_b3 + V5_CREDITS.video_b2 * bc.actions + V5_CREDITS.video_bp * bc.products;
}
function v5StepAllowed(step, sec, layout) {
  const bc = v5BlockCount(sec, layout);
  if (Number(layout) === 3) { // layout 3: higienização/recorte/mockup + clipes video_ugc:0..n-1; nenhum outro vídeo
    if (["hand", "cutout"].includes(step) || /^mockup:[0-3]$/.test(step)) return true;
    const u = /^video_ugc:(\d+)$/.exec(step); return !!u && Number(u[1]) < bc.ugc;
  }
  if (["hand", "cutout", "still_hook", "still_stage", "still_studio", "video_b1", "video_b3"].includes(step)) return true;
  if (/^mockup:[0-3]$/.test(step)) return true; // v8.0: mockup premium (Nano Banana Pro), 4 direções
  const m = /^(still_action|video_b2|still_platform|video_bp):(\d+)$/.exec(step);
  if (!m) return false;
  if (m[1] === "still_platform" || m[1] === "video_bp") return Number(m[2]) < bc.products;
  return Number(m[2]) < bc.actions;
}
// V5.2c: validade da sessão 6h (mínimo exigido: 60 min) — o cliente ainda renova a sessão sem custo se ela expirar
const V5_SESSION_TTL_SEC = 6 * 3600;
async function signV5Token(env, payload) {
  const secret = fallbackSecret(env);
  if (!secret) return "";
  const body = b64urlEncode(JSON.stringify({ ...payload, k: "v5", exp: Math.floor(Date.now() / 1000) + V5_SESSION_TTL_SEC }));
  return `${body}.${await hmacHex(secret, body)}`;
}
async function verifyV5Token(env, token, uid) {
  try {
    const [body, sig] = String(token || "").split(".");
    const secret = fallbackSecret(env);
    if (!body || !sig || !secret || (await hmacHex(secret, body)) !== sig) return null;
    const p = JSON.parse(b64urlDecode(body));
    return p && p.k === "v5" && p.uid === uid && Number(p.exp) >= Date.now() / 1000 ? p : null;
  } catch (_) { return null; }
}
async function readUserCredits(env, userId) {
  try {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=credits`, {
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
    });
    if (!r.ok) return null;
    const rows = await r.json();
    const n = Number(rows?.[0]?.credits);
    return Number.isFinite(n) ? n : null;
  } catch (_) { return null; }
}

// V5.10: FILA PERSISTENTE NO SERVIDOR (tabela nx_v5_jobs; ver supabase/nx_v5_jobs.sql). Só REGISTRA e LISTA jobs — nunca altera débito/estorno. Qualquer falha é silenciosa.
const V5_JOB_TTL_MS = 30 * 60 * 1000;
const V5_RESUME_TTL_MS = 7 * 24 * 3600 * 1000; // v8.2: janela de RETOMADA explícita (só jobs 'done' do mesmo usuário e da mesma produção)
const v5RunId = (x) => String(x || "").replace(/[^A-Za-z0-9_|:.\-]/g, "").slice(0, 80);
function v5JobHeaders(env, extra) { return { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(extra || {}) }; }
async function v5JobPut(env, userId, clientRun, step, fields) {
  try {
    const run = v5RunId(clientRun);
    if (!run || !userId || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return false;
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_v5_jobs?on_conflict=user_id,client_run,step`, {
      method: "POST", headers: v5JobHeaders(env, { Prefer: "resolution=merge-duplicates,return=minimal" }), signal: AbortSignal.timeout(2500),
      body: JSON.stringify({ user_id: userId, client_run: run, step: String(step).slice(0, 40), updated_at: new Date().toISOString(), ...fields }),
    });
    return r.ok;
  } catch (_) { return false; }
}
async function v5JobList(env, userId, clientRun, resume) {
  try {
    const run = v5RunId(clientRun);
    if (!run || !userId || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return [];
    const since = new Date(Date.now() - (resume ? V5_RESUME_TTL_MS : V5_JOB_TTL_MS)).toISOString();
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_v5_jobs?user_id=eq.${encodeURIComponent(userId)}&client_run=eq.${encodeURIComponent(run)}&updated_at=gte.${encodeURIComponent(since)}&state=${resume ? "eq.done" : "neq.failed"}&select=step,status_url,response_url,charged,regen_token,video_url,state`, { headers: v5JobHeaders(env), signal: AbortSignal.timeout(3000) });
    return r.ok ? await r.json() : [];
  } catch (_) { return []; }
}
// v8.2: produções recuperáveis do PRÓPRIO usuário (7 dias): agrupa jobs 'done' por client_run. Nunca lista outro usuário, nunca 'usdpool', nunca registros de regeneração.
async function v5RunList(env, userId) {
  try {
    if (!userId || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return [];
    const since = new Date(Date.now() - V5_RESUME_TTL_MS).toISOString();
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_v5_jobs?user_id=eq.${encodeURIComponent(userId)}&updated_at=gte.${encodeURIComponent(since)}&state=eq.done&client_run=neq.usdpool&select=client_run,step,charged,updated_at&limit=2000`, { headers: v5JobHeaders(env), signal: AbortSignal.timeout(3500) });
    if (!r.ok) return [];
    const by = {};
    for (const x of await r.json()) { if (/\|regen$/.test(x.client_run)) continue; const g = by[x.client_run] || (by[x.client_run] = { clientRun: x.client_run, clips: 0, credits: 0, updatedAt: x.updated_at }); g.clips++; g.credits += Number(x.charged) || 0; if (x.updated_at > g.updatedAt) g.updatedAt = x.updated_at; }
    return Object.values(by).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).slice(0, 10);
  } catch (_) { return []; }
}
// ============================================================================
// v8.1 — CONTROLE FINANCEIRO NO SERVIDOR (não depende do navegador). Ativo quando env.V5_USD_BUDGET (pool global autorizado, US$) e/ou env.V5_USD_PER_RUN (teto por produção) > 0.
// RESERVA ANTES da chamada paga: grava uma linha "reserved" em nx_v5_jobs (client_run="usdpool"; o custo estimado vai codificado no nome do passo), soma as reservas
// não-falhas (pool global e por produção) e, se passar do teto, LIBERA a reserva e recusa (HTTP 402, V5_USD_BUDGET) sem chamar a fal. Atualizar a página ou limpar o
// localStorage NÃO renova o orçamento (o saldo vive no banco). Falha ao persistir/consultar = bloqueia (fail-closed). Reservas simultâneas só podem SOBRE-contar (nunca estouram).
// Falha no envio à fal libera a reserva (não cobrou). Custos são ESTIMADOS (tabela abaixo); o custo efetivo cobrado pela fal não é devolvido nesta API.
// O pool só é renovado pelo dono (aumentando V5_USD_BUDGET ou apagando as linhas client_run="usdpool"). Nenhum plano/preço de créditos é alterado.
// ============================================================================
const V5_USD_STEP = { hand: 0.03, cutout: 0.01, still_hook: 0.05, still_stage: 0.05, still_studio: 0.05, still_platform: 0.05, still_action: 0.05, mockup: 0.15, video_b1: 0.70, video_b2: 0.35, video_bp: 0.35, video_b3: 0.35, video_ugc: 0.35 }; // video_ugc: Kling 2.6 Pro de 5 s (a fal cobra 5 s; a montagem usa a janela de 1,5–2,5 s)
function v5UsdCost(base, body) { if (base === "mockup" && String(body?.engine || "") === "flux2") return 0.03; const c = V5_USD_STEP[base]; return Number.isFinite(c) ? c : 0.05; }
function v5UsdCfg(env) { const p = Number(env?.V5_USD_BUDGET), r = Number(env?.V5_USD_PER_RUN); return { pool: p > 0 ? p : 0, run: Math.min(0.60, r > 0 ? r : 0.60) }; }
function v5UsdParse(step) { const m = /^u[a-z0-9]+\|([a-z0-9_]+)\|([a-f0-9]{0,8})\|(\d{1,4})$/.exec(String(step || "")); return m ? { base: m[1], run: m[2], cost: Number(m[3]) / 100 } : null; }
async function v5UsdRows(env) {
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
    const r = await fetch(env.SUPABASE_URL + "/rest/v1/nx_v5_jobs?client_run=eq.usdpool&state=neq.failed&select=step&limit=20000", { headers: v5JobHeaders(env), signal: AbortSignal.timeout(4000) });
    return r.ok ? await r.json() : null;
  } catch (_) { return null; }
}
// v8.3.2: decisão PURA (testável): soma as reservas não-falhas (já inclui a própria, gravada ANTES da soma — por isso reservas simultâneas só podem SOBRE-contar, nunca estourar o teto)
function v5UsdDecide(rows, cfg, run8) {
  let pool = 0, perRun = 0;
  for (const r of rows || []) { const p = v5UsdParse(r.step); if (!p) continue; pool += p.cost; if (p.run === run8) perRun += p.cost; }
  return { pool, perRun, over: Boolean((cfg.pool && pool > cfg.pool + 1e-9) || (cfg.run && perRun > cfg.run + 1e-9)) };
}
// v9.1: ADMINISTRADOR (mesma lista de me.js: ADMIN_EMAIL, ADMIN_EMAILS e o e-mail comercial padrão) NÃO sofre o teto de pool/produção (V5_USD_BUDGET/V5_USD_PER_RUN) — sem alterar variáveis no Cloudflare nem redeploy.
// O livro de reservas continua sendo gravado (contabilidade/auditoria) e a proteção contra cobrança duplicada (token de sessão, regenToken, clientRun, guarda de duplo clique) permanece. Usuários comuns continuam sujeitos ao teto.
function v5IsAdmin(env, user) {
  const e = String(user?.email || "").trim().toLowerCase(); if (!e) return false;
  return [env?.ADMIN_EMAIL, ...String(env?.ADMIN_EMAILS || "").split(/[,;\s]+/), "comercial@jcaatacadista.com"].map((x) => String(x || "").trim().toLowerCase()).filter(Boolean).includes(e);
}
async function v5UsdReserve(env, user, tk, base, body) {
  const cfg = v5UsdCfg(env); if (!cfg.pool && !cfg.run) return { enabled: false, ok: true };
  const cost = v5UsdCost(base, body), run8 = String(tk?.id || "").replace(/[^a-f0-9]/gi, "").slice(0, 8).toLowerCase();
  const key = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4) + "|" + base + "|" + run8 + "|" + Math.round(cost * 100);
  const release = () => v5JobPut(env, user.id, "usdpool", key, { state: "failed" });
  if (!(await v5JobPut(env, user.id, "usdpool", key, { state: "reserved" }))) return { enabled: true, ok: false, why: "persist", cfg };
  const rows = await v5UsdRows(env);
  if (!rows) { await release(); return { enabled: true, ok: false, why: "persist", cfg }; }
  const { pool, perRun, over } = v5UsdDecide(rows, cfg, run8);
  if (over) { await release(); return { enabled: true, ok: false, why: "budget", cost, spentPool: Number((pool - cost).toFixed(2)), spentRun: Number((perRun - cost).toFixed(2)), cfg }; }
  return { enabled: true, ok: true, key, cost, spentPool: Number(pool.toFixed(2)), spentRun: Number(perRun.toFixed(2)), cfg, release };
}

async function handleV5Action(action, body, ctx) {
  const { env, falKey, user } = ctx;
  if (action === "v5_start") {
    const sec = Math.min(60, Math.max(5, Number(body.durationSec || body.sec) || 15));
    const layout = v5LayoutFromPlan(sec, body.plan);
    if (!layout) return jsonResponse({ error: "Plano da produção incompatível com o servidor (V5_PLAN_MISMATCH). Nada foi gerado nem cobrado; atualize a página (Ctrl+F5).", code: "V5_PLAN_MISMATCH", charged: 0, esperado: [2, 1].map((l) => v5BlockCount(sec, l)) }, 400);
    const need = v5TotalCredits(sec, layout);
    const bal = await readUserCredits(env, user.id);
    if (bal !== null && bal < need) {
      return jsonResponse({ error: `Seus créditos não cobrem o comercial V5.0 de ${sec}s (necessário: ${need}, saldo: ${bal}). Recarregue seu saldo ou assine um plano.`, code: "INSUFFICIENT_CREDITS", credits: bal }, 402);
    }
    const token = await signV5Token(env, { uid: user.id, sec, layout, id: crypto.randomUUID() });
    if (!token) return jsonResponse({ error: "Segredo de assinatura ausente no servidor.", code: "V5_NO_SECRET" }, 500);
    return jsonResponse({ ok: true, token, sec, layout, admin: v5IsAdmin(ctx.env, user), plan: v5BlockCount(sec, layout), actions: v5BlockCount(sec, layout).actions, creditsNeeded: need, charged: 0 });
  }
  const tk = await verifyV5Token(env, body.token, user.id);
  if (!tk) return jsonResponse({ error: "Sessão do comercial V5.0 inválida ou expirada — gere novamente.", code: "V5_BAD_TOKEN" }, 400);
  if (action === "v5_jobs") return jsonResponse({ ok: true, jobs: await v5JobList(env, user.id, body.clientRun, body.resume === true), charged: 0 });
  if (action === "v5_manifest") { // v8.3: manifesto da produção (roteiro, plano, voz, trilha, configurações) no PRÓPRIO nx_v5_jobs (coluna regen_token, texto) — sem migração, sem novo serviço; binários (locução/mockups) NÃO cabem aqui
    const mrun = v5RunId(body.clientRun); if (!mrun || mrun === "usdpool" || /\|regen$/.test(mrun)) return jsonResponse({ error: "clientRun inválido", code: "V5_BAD_RUN" }, 400);
    if (body.manifest && typeof body.manifest === "object") {
      const txt = JSON.stringify(body.manifest).slice(0, 14000);
      return jsonResponse({ ok: await v5JobPut(env, user.id, mrun, "manifest", { state: "submitted", regen_token: txt, video_url: null }), bytes: txt.length, charged: 0 });
    }
    try {
      if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return jsonResponse({ ok: true, manifest: null, charged: 0 });
      const mr = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_v5_jobs?user_id=eq.${encodeURIComponent(user.id)}&client_run=eq.${encodeURIComponent(mrun)}&step=eq.manifest&select=regen_token,updated_at&limit=1`, { headers: v5JobHeaders(env), signal: AbortSignal.timeout(3000) });
      const row = mr.ok ? (await mr.json())[0] : null; let man = null; try { man = row && row.regen_token ? JSON.parse(row.regen_token) : null; } catch (_) {}
      return jsonResponse({ ok: true, manifest: man, updatedAt: row ? row.updated_at : null, charged: 0 });
    } catch (_) { return jsonResponse({ ok: true, manifest: null, charged: 0 }); }
  }
  if (action === "v5_budget") { // v8.3.2: consulta PRÉVIA (somente leitura, sem reserva e sem custo) do saldo do orçamento em US$
    // O teto também se aplica ao administrador.
    const cfg = v5UsdCfg(env); if (!cfg.pool && !cfg.run) return jsonResponse({ ok: true, enabled: false, charged: 0 });
    const rows = await v5UsdRows(env); if (!rows) return jsonResponse({ ok: false, enabled: true, error: "Controle financeiro indisponível.", code: "V5_USD_BUDGET", charged: 0 }, 402);
    const run8 = String(tk?.id || "").replace(/[^a-f0-9]/gi, "").slice(0, 8).toLowerCase(), d = v5UsdDecide(rows, cfg, run8), r2 = (x) => Number(x.toFixed(2));
    return jsonResponse({ ok: true, enabled: true, cap: cfg.pool || null, capRun: cfg.run || null, spentPool: r2(d.pool), spentRun: r2(d.perRun), remainingPool: cfg.pool ? r2(cfg.pool - d.pool) : null, remainingRun: cfg.run ? r2(cfg.run - d.perRun) : null, charged: 0 });
  }
  if (action === "v5_runs") return jsonResponse({ ok: true, runs: await v5RunList(env, user.id), charged: 0 });
  const step = String(body.step || "").trim();
  if (!v5StepAllowed(step, tk.sec, tk.layout)) return jsonResponse({ error: "Passo V5.0 não permitido.", code: "V5_BAD_STEP" }, 400);
  if (action === "v5_job_mark") { // o cliente informa o desfecho do job (concluído com a URL do vídeo, ou falho) — só informativo
    const done = body.state === "done" && /^https:\/\/[a-z0-9.-]*fal\.(media|run|ai)\//i.test(String(body.videoUrl || ""));
    await v5JobPut(env, user.id, body.clientRun, step, done ? { state: "done", video_url: String(body.videoUrl).slice(0, 600) } : { state: "failed" });
    return jsonResponse({ ok: true, charged: 0 });
  }
  const base = step.split(":")[0];
  const idx = Number(step.split(":")[1] || 0) || 0;
  const salt = Math.min(5, Math.max(0, Number(body.salt) || 0));
  // V5.5: atividade distinta por cena (o cliente repassa a atividade já escolhida ao passo de vídeo e as já usadas em `avoid`); demo real = 1 cena por comercial
  const idRx = /^[a-z0-9_]{2,24}$/;
  const avoid = (Array.isArray(body.avoid) ? body.avoid : []).map((x) => String(x || "")).filter((x) => idRx.test(x)).slice(0, 16);
  const isDemoScene = (base === "still_action" || base === "video_b2") && idx === v5DemoVariant(tk.sec, tk.layout);
  const chosen = v5FindActivity(body.theme, body.activity);
  const P = v5Prompts(body.theme, idx, salt, { avoid, activity: chosen || undefined, demo: isDemoScene, demoKey: body.demoKey, kind: body.kind });
  const isVideo = base.startsWith("video_");
  let creditCost = isVideo ? V5_CREDITS[base] : 0;
  // regeração seletiva de UM bloco reprovado na auditoria: sem cobrança duplicada (token assinado uid+sessão+bloco, emitido no 1º envio pago)
  const regenKey = `${tk.id}:${step}`;
  if (isVideo && body.regenToken && await verifyRegenToken(env, body.regenToken, user.id, regenKey)) creditCost = 0;

  let endpoint = "";
  let payload = null;
  if (base === "hand") {
    const img = homologImg(body.imageUrl);
    if (!img) return jsonResponse({ error: "Envie a foto frontal do produto.", code: "V5_BAD_INPUT" }, 400);
    endpoint = ANGLE_MODEL_FLUX2_EDIT; // sem image_size: preserva a proporção/rótulo da foto original
    payload = { prompt: salt > 0 || body.strict ? P.hand_strict : P.hand, image_urls: [img], num_images: 1, output_format: "png" };
  } else if (base === "cutout") {
    const img = homologImg(body.imageUrl);
    if (!img) return jsonResponse({ error: "Imagem sem mão ausente.", code: "V5_BAD_INPUT" }, 400);
    endpoint = "fal-ai/birefnet"; // birefnet travado
    payload = { image_url: img, output_format: "png" };
  } else if (base === "mockup") {
    const img = homologImg(body.imageUrl);
    if (!img) return jsonResponse({ error: "Envie a foto ORIGINAL higienizada do produto.", code: "V5_BAD_INPUT" }, 400);
    // v8.0: Nano Banana Pro (padrão aprovado, 9,2/10) ou FLUX.2 Edit (alternativa preservada) — sempre a foto original, nunca recorte
    const prompt = v5MockupPrompt(body.theme, body.kind, idx, salt, Boolean(body.strict));
    if (body.engine === "flux2") { endpoint = ANGLE_MODEL_FLUX2_EDIT; payload = { prompt, image_urls: [img], num_images: 1, output_format: "png" }; }
    else { endpoint = ANGLE_MODEL_NB_PRO_EDIT; payload = { prompt, image_urls: [img], num_images: 1, output_format: "png", resolution: "1K", aspect_ratio: "9:16" }; }
  } else if (base.startsWith("still_")) {
    endpoint = DEFAULT_SCENE_MODEL_T2I; // T2I puro: nunca recebe foto do produto
    payload = { prompt: P[base], image_size: "portrait_16_9", num_images: 1, output_format: "jpeg" };
  } else if (base === "video_b1") {
    const first = homologImg(body.firstFrameUrl), last = homologImg(body.lastFrameUrl);
    if (!first || !last) return jsonResponse({ error: "Envie o quadro inicial e o final do Bloco 1.", code: "V5_BAD_INPUT" }, 400);
  } else {
    const img = homologImg(body.imageUrl);
    if (!img) return jsonResponse({ error: "Imagem inicial ausente.", code: "V5_BAD_INPUT" }, 400);
  }

  // v8.1: reserva de orçamento em US$ ANTES de qualquer cobrança/chamada paga
  const usd = await v5UsdReserve(env, user, tk, base, body);
  if (!usd.ok) {
    const why = usd.why === "persist" ? "Controle financeiro indisponível (não foi possível registrar a reserva); nenhuma chamada paga foi feita." : `Orçamento autorizado esgotado: gasto estimado US$ ${usd.spentPool.toFixed(2)} (pool US$ ${usd.cfg.pool || "—"}; por produção US$ ${usd.cfg.run || "—"}) + passo ${step} US$ ${usd.cost.toFixed(2)}. Nenhuma chamada paga foi feita.`;
    return jsonResponse({ error: why, code: "V5_USD_BUDGET", usd: { spentPool: usd.spentPool ?? null, spentRun: usd.spentRun ?? null, cap: usd.cfg.pool || null, capRun: usd.cfg.run || null } }, 402);
  }
  let debited = 0;
  if (creditCost > 0) {
    const debit = await deductUserCredits(env, user.id, creditCost, "v5_" + base, "Comercial V5.0 (" + base + ")");
    if (!debit.ok) { if (usd.release) await usd.release(); return jsonResponse({ error: "Seus créditos acabaram! Recarregue seu saldo ou assine um plano para continuar gerando.", code: "INSUFFICIENT_CREDITS", credits: debit.newBalance }, 402); }
    debited = creditCost;
  }
  try {
    if (base === "video_b1") {
      const [f, l] = await Promise.all([homologHostImage(falKey, homologImg(body.firstFrameUrl)), homologHostImage(falKey, homologImg(body.lastFrameUrl))]);
      endpoint = HOMOLOG_VIDEO_ENGINES.kling3.endpoint;
      payload = { prompt: P.video_b1, start_image_url: f, end_image_url: l, duration: "5", generate_audio: false, negative_prompt: V5_NEG_HERO };
    } else if (base === "video_ugc") { // v9.2: clipe independente (Kling 2.6 Pro, 5 s: duração mínima do modelo; a montagem usa a janela de 1,5–2,5 s da cena)
      endpoint = CLIP_MODEL_KLING26_PRO;
      payload = { prompt: v5UgcPrompt(idx, tk.sec), start_image_url: await homologHostImage(falKey, homologImg(body.imageUrl)), duration: "5", generate_audio: false, negative_prompt: V5_NEG_UGC };
    } else if (base === "video_b2" || base === "video_b3" || base === "video_bp") {
      endpoint = CLIP_MODEL_KLING26_PRO;
      payload = { prompt: base === "video_b2" ? P.video_b2 : base === "video_bp" ? P.video_bp : P.video_b3, start_image_url: await homologHostImage(falKey, homologImg(body.imageUrl)), duration: "5", generate_audio: false, negative_prompt: base === "video_b2" ? (isDemoScene ? V5_NEG_DEMO : V5_NEG_ACTION) : (base === "video_bp" || base === "video_b3") ? V5_NEG_PRODUCT_EXTRA + V5_NEG_HERO : V5_NEG_HERO };
    }
    const up = await falFetch(endpoint, falKey, "POST", payload);
    if (!up || !up.ok) {
      if (debited > 0) await refundUserCredits(env, user.id, debited, "v5_" + base, "Falha ao iniciar passo V5.0");
      if (usd.release) await usd.release(); // v8.1: não chegou a cobrar na fal — libera a reserva
      const errMsg = formatFalError(up?.data, "Falha ao iniciar passo do comercial V5.0.");
      const bal = isFalBalanceExhausted(up?.data);
      return jsonResponse({ error: `${errMsg} [HTTP ${Number(up?.status || 0)}]`, code: bal ? "FAL_BALANCE_EXHAUSTED" : "V5_UPSTREAM", refunded: debited > 0 }, bal ? 503 : 502);
    }
    const upData = up.data || {};
    const statusUrl = normalizeFalQueueUrl(upData.status_url || upData.statusUrl) || buildQueueUrlFromRequestId(endpoint, upData.request_id || upData.requestId);
    const responseUrl = normalizeFalQueueUrl(upData.response_url || upData.responseUrl) || (statusUrl ? statusUrl.replace(/\/status\/?$/, "") : "");
    const media = extractMediaUrls(upData);
    if (isVideo && statusUrl && body.clientRun && salt > 0) await v5JobPut(env, user.id, v5RunId(body.clientRun).slice(0, 73) + "|regen", step.slice(0, 22) + "#" + Date.now().toString(36), { status_url: statusUrl, response_url: responseUrl || null, charged: debited, state: "submitted", video_url: null }); // v8.2: regeneração (salt) registrada em livro SEPARADO — nunca sobrescreve o job original
    else if (isVideo && statusUrl && body.clientRun) await v5JobPut(env, user.id, body.clientRun, step, { status_url: statusUrl, response_url: responseUrl || null, charged: debited, state: "submitted", video_url: null });
    return jsonResponse({
      ...upData, ok: true, step, engine: endpoint, statusUrl: await nxOwnedQueueUrl(env,user.id,statusUrl), status_url: await nxOwnedQueueUrl(env,user.id,statusUrl), responseUrl,
      ...(media.imageUrl ? { imageUrl: media.imageUrl } : {}), ...(media.videoUrl ? { videoUrl: media.videoUrl } : {}),
      charged: debited, creditCost: debited, activity: P.activityId, demo: isDemoScene,
      ...(usd.enabled ? { usd: { estimadoPasso: usd.cost, spentPool: usd.spentPool, spentRun: usd.spentRun, cap: usd.cfg.pool || null, capRun: usd.cfg.run || null } } : {}),
      ...(isVideo ? { regenToken: await signRegenToken(env, user.id, regenKey) } : {}),
    });
  } catch (e) {
    if (debited > 0) await refundUserCredits(env, user.id, debited, "v5_" + base, "Erro inesperado V5.0");
    if (usd.release) await usd.release();
    return jsonResponse({ error: "Falha ao iniciar passo do comercial V5.0: " + String(e && e.message || e).slice(0, 200), code: "V5_ERROR", refunded: debited > 0 }, 502);
  }
}


// NX_ECO_060 — one video and one paid voice per confirmed run, no automatic paid retries.
// A quote is an estimate, not a provider price lock. Reserves: video $0.50, voice $0.10.
const NX_ECO_VIDEO = "minimax/h3-max-turbo/image-to-video";
const NX_ECO_TOTAL = 0.60;
async function nxEcoPayloads(body) {
  const image = String(body.image || "");
  if (!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(image) || image.length > 3500000) throw Error("Envie uma foto JPEG preparada de um único produto.");
  const product = String(body.productName || "").trim().slice(0,120);
  if (!product) throw Error("Informe o produto.");
  if (Number(body.durationSec) !== 10) throw Error("O orçamento de US$ 0,60 é exclusivo do vídeo de 10 segundos.");
  const desc = String(body.description || "").trim().slice(0,300);
  const script = String(body.text || "").trim();
  if (!script || script.length > 250) throw Error("Roteiro obrigatório, máximo 250 caracteres em 10s.");
  const ttsLang=nxLangCfg(body).code;
  const scan=sanitizeTrademarks(script,ttsLang);
  const textClean=(ttsLang==="pt" ? expandPtBrUnitsForSpeech(sanitizeCopyClaims(scan.text,{specs:desc})) : scan.text).replace(/\s+/g," ").trim();
  if(!textClean || textClean.length>250)throw Error("Revise o roteiro após sanitização (máx. 250 caracteres).");
  const voiceIdRaw=String(body.voiceId||"");
  const customVoiceId="";
  const gender=String(body.gender||"male");
  if (/^(pf_|pm_|af_|am_|ef_|em_|kokoro)/i.test(voiceIdRaw)) throw Error("Selecione uma voz paga do catálogo ElevenLabs ou MiniMax.");
  const video={image_url:image,duration:10,resolution:"768P",generate_audio:false,enable_safety_checker:true,prompt_expansion_mode:"fast",
    prompt:"Create a premium vertical 9:16 product advertisement, 10 seconds. Product: "+product+". Verified description: "+desc+". Keep the original product identical to reference, accurate shape, material, colors, markings and proportions. Six varied real cinematic shots with five clear hard cuts, restrained push-ins, close texture, final hero product. Natural motion, no static slides, no invented features, no repeated shot, no on-screen text or captions, no logos added, no audio. Maintain safe lower-center space for subtitles."};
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
      
  const d=v86VoiceDirection(body);
  const voiceEndpoint=isMiniMaxChoice?"fal-ai/minimax/speech-02-hd":"fal-ai/elevenlabs/tts/multilingual-v2";
  const voice=isMiniMaxChoice?{text:textClean,voice_setting:{voice_id:miniVoice,speed:1.5,vol:1,pitch:0,emotion:d.emotion},language_boost:nxLangCfg(body).boost}:{text:textClean,voice:elevenVoice,stability:d.stability,similarity_boost:d.similarity,style:d.style,speed:1.2,...(ttsLang!=="pt"?{language_code:ttsLang}:{})};
  return {video:{endpoint_id:NX_ECO_VIDEO,input:video},voice:{endpoint_id:voiceEndpoint,input:voice},textClean};
}
async function nxEcoQuote(items,key){
  const response=await fetch("https://api.fal.ai/v1/models/pricing/estimate?expand=account_pricing",{
    method:"POST",headers:{Authorization:"Key "+key,"Content-Type":"application/json"},body:JSON.stringify({items}),signal:AbortSignal.timeout(12000)});
  const q=await response.json().catch(()=>null);
  if(!response.ok||!q||q.status!=="complete"||q.currency!=="USD"||!Array.isArray(q.items)||q.items.length!==items.length)throw Error("Cotação exata indisponível. Nenhuma geração iniciada.");
  const prices=items.map(item=>{
    const v=q.items.find(z=>z.endpoint_id===item.endpoint_id);
    if(!v||v.status!=="complete"||v.cost_total===null||v.cost_total===undefined||v.cost_total==="")throw Error("Cotação incompleta. Nenhuma geração iniciada.");
    const n=Number(v.cost_total);
    const cap=item.endpoint_id===NX_ECO_VIDEO?0.46:0.06;
    if(!Number.isFinite(n)||n<0||n>cap+1e-9)throw Error("Cotação acima da margem de segurança: US$ "+String(v.cost_total)+". Nenhuma geração iniciada.");
    return n;
  });
  if(prices.reduce((a,b)=>a+b,0)>NX_ECO_TOTAL)throw Error("Teto de produção excedido.");
  return prices;
}
// NX_ECO_RECOVERY: authenticated, read-only, no generation/debit/refund.
async function nxEcoHistory(body,{env,falKey,user}){
  const valid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const runId=body.runId==null?"":String(body.runId);
  if(runId&&!valid.test(runId))return jsonResponse({error:"Identificação inválida."},400);
  const params=new URLSearchParams({user_id:"eq."+user.id,client_run:runId?"eq.eco:"+runId:"like.eco:*",step:"in.(eco_video,eco_voice)",select:"client_run,step,state,status_url,response_url,video_url,charged,updated_at",order:"updated_at.desc",limit:runId?"2":"60"});
  const safeMedia=value=>{
    try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&["fal.media","storage.googleapis.com","fal.run"].some(h=>u.hostname===h||u.hostname.endsWith("."+h))?u.href:"";}catch{return "";}
  };
  const safeQueue=value=>{
    try{const u=new URL(normalizeFalQueueUrl(value));return u.origin==="https://queue.fal.run"&&!u.username&&!u.password&&!u.search&&!u.hash&&/\/requests\/[A-Za-z0-9_-]+(?:\/status)?\/?$/.test(u.pathname)?u.href:"";}catch{return "";}
  };
  try{
    const response=await fetch(env.SUPABASE_URL+"/rest/v1/nx_v5_jobs?"+params,{method:"GET",headers:v5JobHeaders(env),signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error("history");
    const rows=(await response.json()).filter(row=>typeof row.client_run==="string"&&row.client_run.startsWith("eco:")&&valid.test(row.client_run.slice(4))&&["eco_video","eco_voice"].includes(row.step)&&(!runId||row.client_run==="eco:"+runId));
    const jobs=new Map();
    for(const row of rows){
      const id=row.client_run.slice(4), job=jobs.get(id)||{runId:id,updatedAt:row.updated_at,video:null,voice:null};
      const part={state:row.state,credits:Number(row.charged)||0,mediaAvailable:!!safeMedia(row.video_url)||!!safeQueue(row.status_url)};
      if(runId&&["submitted","done"].includes(row.state)){
        part.url=safeMedia(row.video_url);
        if(!part.url&&falKey){
          const statusUrl=safeQueue(row.status_url);
          if(statusUrl&&/\/status\/?$/.test(statusUrl)){
            const expected=statusUrl.replace(/\/status\/?$/,"");
            const resultUrl=safeQueue(row.response_url)||expected;
            if(resultUrl.replace(/\/$/,"")===expected.replace(/\/$/,"")){
              try{
                const get=url=>fetchFalQueueNoRedirect(url,falKey,AbortSignal.timeout(8000));
                const st=await get(statusUrl);
                const status=st.ok?await st.json():null;
                part.providerStatus=status?.status||"UNAVAILABLE";
                if(status?.status==="COMPLETED"){
                  const res=await get(resultUrl);
                  if(res.ok){const media=extractMediaUrls(await res.json());part.url=safeMedia(row.step==="eco_video"?media.videoUrl:media.audioUrl);}
                }
              }catch{part.providerStatus="UNAVAILABLE";}
            }
          }
        }
      }
      job[row.step==="eco_video"?"video":"voice"]=part;jobs.set(id,job);
    }
    if(runId&&!jobs.has(runId))return jsonResponse({error:"Produção não encontrada na sua conta."},404);
    return jsonResponse({ok:true,jobs:Array.from(jobs.values()),charged:0});
  }catch{return jsonResponse({error:"Histórico indisponível. Use os arquivos já baixados; não gere novamente."},503);}
}

async function nxEcoAction(action,body,{env,falKey,user}){
  const fail=(error,code="NX_ECO_BLOCKED",status=409)=>jsonResponse({error,code},status);
  try{
    const p=await nxEcoPayloads(body);
    if(action==="nx_economy_quote"){
      const prices=await nxEcoQuote(body.reuseVoice===true?[p.video]:[p.video,p.voice],falKey);
      return jsonResponse({ok:true,video:prices[0],voice:prices[1]||0,total:prices.reduce((a,b)=>a+b,0),cap:NX_ECO_TOTAL,narrationText:p.textClean,creditCost:body.reuseVoice===true?3:4});
    }
    const runId=String(body.runId||"");
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(runId))return fail("Identificação da produção inválida.");
    const run="eco:"+runId;
    const step=action==="nx_economy_clip"?"eco_video":"eco_voice", item=step==="eco_video"?p.video:p.voice;
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(item))))).map(x=>x.toString(16).padStart(2,"0")).join("");
    const base=env.SUPABASE_URL+"/rest/v1/nx_v5_jobs";
    const filter="?user_id=eq."+encodeURIComponent(user.id)+"&client_run=eq."+encodeURIComponent(run)+"&step=eq."+step+"&select=state,status_url,response_url,video_url,regen_token,charged";
    const existing=await fetch(base+filter,{headers:v5JobHeaders(env),signal:AbortSignal.timeout(5000)});
    if(!existing.ok)return fail("Livro financeiro indisponível. Nada iniciado.");
    const rows=await existing.json();
    const row=rows[0];
    if(row){
      if(row.regen_token!==hash)return fail("Esta produção já foi vinculada a outros dados. Não será cobrada novamente.");
      if(row.state==="submitted"&&(row.status_url||row.video_url))return jsonResponse({ok:true,statusUrl:row.status_url,responseUrl:row.response_url,videoUrl:step==="eco_video"?row.video_url:undefined,audioUrl:step==="eco_voice"?row.video_url:undefined,narrationText:p.textClean,charged:row.charged,reused:true});
      return fail("Esta etapa já foi reservada ou falhou. Não haverá reenvio pago automático; confira o histórico.");
    }
    // Requote both parts to avoid sending an otherwise unaffordable plan.
    const prices=await nxEcoQuote(body.reuseVoice===true&&step==="eco_video"?[p.video]:[p.video,p.voice],falKey);
    if(step==="eco_voice"){
      const vr=await fetch(base+filter.replace("step=eq.eco_voice","step=eq.eco_video"),{headers:v5JobHeaders(env),signal:AbortSignal.timeout(5000)});
      if(!vr.ok||!(await vr.json()).some(z=>z.state==="submitted"))return fail("A voz só é liberada após a etapa de vídeo desta produção.");
    }
    const reserved=await fetch(env.SUPABASE_URL+"/rest/v1/rpc/nx_economy_reserve",{method:"POST",headers:v5JobHeaders(env),signal:AbortSignal.timeout(8000),body:JSON.stringify({p_user_id:user.id,p_run:run,p_step:step,p_hash:hash})});
    if(!reserved.ok)return fail("Reserva financeira indisponível. Nenhuma nova chamada paga.");
    const reservation=await reserved.json();
    if(!reservation?.ok)return reservation?.reason==="insufficient"?fail("Saldo de créditos insuficiente.","INSUFFICIENT_CREDITS",402):fail("Reserva não confirmada ou duplicada. Nenhuma nova chamada paga.");
    const amount=step==="eco_video"?3:1;
    if(reservation.charged!==amount)return fail("Reserva financeira inconsistente. Nenhuma nova chamada paga.");
    // Exactly one POST. On timeout or ambiguity keep reservation; never retry blindly.
    let response;
    try{response=await fetch(FAL_QUEUE_BASE+"/"+item.endpoint_id,{method:"POST",headers:{Authorization:"Key "+falKey,"Content-Type":"application/json"},body:JSON.stringify(item.input),signal:AbortSignal.timeout(25000)});}
    catch(e){return fail("Envio sem confirmação do provedor. Reserva mantida; não gere novamente.","NX_ECO_UNCERTAIN",502);}
    const data=await response.json().catch(()=>({}));
    if(!response.ok){
      if(response.status>=400&&response.status<500&&response.status!==408&&response.status!==429){
        try{
          const refund=await fetch(env.SUPABASE_URL+"/rest/v1/rpc/nx_economy_refund",{method:"POST",headers:v5JobHeaders(env),signal:AbortSignal.timeout(8000),body:JSON.stringify({p_user_id:user.id,p_run:run,p_step:step,p_hash:hash})});
          if(!refund.ok||!(await refund.json())?.ok)return fail("Rejeição confirmada; estorno ainda não confirmado. Confira o histórico.","NX_ECO_REFUND_PENDING",502);
        }catch{return fail("Rejeição confirmada; estorno ainda não confirmado. Confira o histórico.","NX_ECO_REFUND_PENDING",502);}
      }
      return fail("Provedor não confirmou a solicitação (HTTP "+response.status+"). Sem repetição automática.","NX_ECO_PROVIDER",502);
    }
    const media=extractMediaUrls(data);
    const statusUrl=normalizeFalQueueUrl(data.status_url||data.statusUrl)||buildQueueUrlFromRequestId(item.endpoint_id,data.request_id||data.requestId);
    const responseUrl=normalizeFalQueueUrl(data.response_url||data.responseUrl)||(statusUrl?statusUrl.replace(/\/status\/?$/,""):"");
    const direct=step==="eco_video"?media.videoUrl:media.audioUrl;
    if(!statusUrl&&!direct)return fail("Provedor não retornou identificador. Reserva mantida.","NX_ECO_UNCERTAIN",502);
    if(!await v5JobPut(env,user.id,run,step,{state:"submitted",status_url:statusUrl||null,response_url:responseUrl||null,video_url:direct||null,charged:amount,regen_token:hash}))return fail("Solicitação enviada, mas recibo não persistido. Não repita.","NX_ECO_UNCERTAIN",502);
    return jsonResponse({ok:true,statusUrl,responseUrl,videoUrl:step==="eco_video"?direct:undefined,audioUrl:step==="eco_voice"?direct:undefined,narrationText:p.textClean,charged:amount,estimatedUsd:step==="eco_video"?prices[0]:prices[1],engine:item.endpoint_id});
  }catch(e){return fail(String(e?.message||e).slice(0,250));}
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    configureTrademarkExtras(env);
    OPENROUTER_API_KEY = String(env.OPENROUTER_API_KEY || "").trim();
    GEMINI_API_KEY = String(env.GEMINI_API_KEY || "").trim();
    const runtimeCfg = getRuntimeConfig(env);

    const body = await request.json();
    const rawAction = String(body.action || body.mode || body.task || "").trim().toLowerCase();
    const action = ACTION_ALIASES[rawAction] || rawAction;
    const sportStillKey = rawAction === "sport_scene_still" ? String(body.stillKey || "").trim() : ""; // v189: allowlist — o cliente só escolhe a chave, o prompt é montado aqui
    if (rawAction === "sport_scene_still" && !SPORT_STILLS[sportStillKey]) return jsonResponse({ error: "stillKey inválida.", code: "BAD_STILL_KEY" }, 400);

    // v8.5.3: chamada PAGA exige intenção explícita do usuário (cabeçalho x-nx-intent: user, só enviado pelo cliente após gesto confiável/lease); recarga, login e restauração nunca gastam
    if (NX_PAID_INTENT.has(action) || NX_PAID_INTENT.has(rawAction)) {
      if (String(request.headers.get("x-nx-intent") || "").toLowerCase() !== "user") return jsonResponse({ error: "Chamada paga bloqueada: falta autorização explícita do usuário.", code: "PAID_NOT_AUTHORIZED", charged: 0 }, 412);
    }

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

    // v182: download de mídia (fal.media/fal.run) via POST — POST nunca cai no fallback SPA (index.html) do Pages
    if (action === "proxy_media") {
      return proxyMediaResponse(String(body.url || body.proxyUrl || "").trim());
    }

    if (action === "sanitize_script") {
      const lang = String(body.lang || "pt").toLowerCase() === "en" ? "en" : "pt";
      const result = sanitizeTrademarks(String(body.text ?? body.script ?? ""), lang);
      const finalText = lang === "pt" ? sanitizeCopyClaims(result.text, { specs: body.specsSummary || "" }) : result.text;
      return jsonResponse({ ok: true, text: finalText, removedBrands: result.removed });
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

    const OPENROUTER_ONLY_ACTIONS = new Set([
      "generate_script",
      "analyze_product_screenshots",
      "triage_product_photos",
      "fill_visual_fields",
      "count_products",
      "scene_activity_check",
      "mockup_fidelity_check",
      "hand_presence_check",
      "verify_angle",
      "audit_scene_frame",
      "verify_distinct_angle",
      "creative_director",
      "veo_director",
      "audit_video_pillars",
      "generate_seo",
      "describe_product",
      "fetch_product_link",
      "proxy_image",
    ]);
    const falKey = String(env.FAL_KEY || "").trim();
    if (!falKey && action !== "nx_economy_history" && !OPENROUTER_ONLY_ACTIONS.has(action)) {
      return jsonResponse({ error: "Chave de geração fal.ai não configurada no servidor." }, 500);
    }

    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return jsonResponse({ error: "Configuração do banco de dados incompleta no servidor." }, 500);
    }

    const token = getBearerToken(request);
    const user = await getAuthenticatedUser(env, token);
    if (!user) {
      return jsonResponse({ error: "Faça login para gerar imagens, vídeos ou narrações." }, 401);
    }

    if (action === "nx_economy_history") return nxEcoHistory(body,{env,falKey,user});
    if (action === "nx_economy_quote" || action === "nx_economy_clip" || action === "nx_economy_voice") return nxEcoAction(action,body,{env,falKey,user});
    if (["v5_step","submit_clip","homolog_step"].includes(action)) return jsonResponse({error:"Motor legado bloqueado pelo teto de US$ 0,60. Use a produção econômica de 10 segundos ou importe vídeo existente.",code:"NX_ECO_LEGACY_BLOCKED",charged:0},402);
    if (String(body.clientRun||"").startsWith("eco:")) return jsonResponse({error:"Registro financeiro reservado ao motor econômico.",charged:0},403);
    const resolvedImageList = extractImageInputList(body);
    const resolvedImageUrl = resolvedImageList[0] || "";

    // HOMOLOGAÇÃO V5.0: ações isoladas, tratadas ANTES de qualquer débito e sem tocar no fluxo do comercial completo
    if (action === "homolog_start" || action === "homolog_step" || action === "homolog_ocr") {
      return handleHomologAction(action, body, { env, falKey, user });
    }

    // COMERCIAL V5.0 (3 blocos): passos tratados aqui; débito de créditos só nos vídeos, com estorno
    if (action === "v5_start" || action === "v5_step" || action === "v5_jobs" || action === "v5_runs" || action === "v5_budget" || action === "v5_manifest" || action === "v5_job_mark") {
      return handleV5Action(action, body, { env, falKey, user });
    }

    // v48: roteiro de narração inédito (0 créditos, exige login)
    if (action === "generate_script") {
      if (body.useCreativeDirector === true && (body.directorImage || body.image)) {
        const dir = await creativeDirector({ ...body, productName: body.productName || body.nomeProduto, description: body.visualDescription || body.description, macroDetail: body.macroDetail }, falKey);
        const dirRange = scriptRangeFor(Number(body.durationSec || body.duration || 10) || 10);
        if (dir.ok && dir.narrationScriptPTBR && scriptIntegrityIssues(dir.narrationScriptPTBR, dirRange).length) {
          // roteiro do diretor fora da faixa/truncado: reescreve com a calibração por duração (até 3 tentativas) e mantém os dados do diretor
          const regen = await generateNarrationScript(body, falKey);
          if (regen.ok) {
            const nt = expandPtBrUnitsForSpeech(regen.text);
            return jsonResponse({ ok: true, status: "COMPLETED", script: nt, narrationText: nt, text: nt, engine: `openrouter:${regen.model}`, director: true, realProductEssence: dir.realProductEssence, singleUnifiedStudioScene: dir.singleUnifiedStudioScene, isCosmeticOrLiquid: dir.isCosmeticOrLiquid, anguloCopy: regen.copy, charged: 0 });
          }
        }
        if (dir.ok && dir.narrationScriptPTBR) {
          return jsonResponse({ ok: true, status: "COMPLETED", script: dir.narrationScriptPTBR, narrationText: dir.narrationScriptPTBR, text: dir.narrationScriptPTBR, engine: `openrouter:${dir.model}`, director: true, realProductEssence: dir.realProductEssence, singleUnifiedStudioScene: dir.singleUnifiedStudioScene, isCosmeticOrLiquid: dir.isCosmeticOrLiquid, charged: 0 });
        }
      }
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
        engine: `openrouter:${gen.model}`,
        temperature: gen.temperature,
        anguloCopy: gen.copy,
        nicho: gen.nicho,
        removedBrands: gen.removedBrands,
        charged: 0,
      });
    }

    // v51: prints do anúncio → nome/ficha técnica/macro/descrição visual (0 créditos, exige login)
    if (action === "analyze_product_screenshots") {
      const out = await analyzeProductScreenshots(body, falKey);
      if (!out.ok) {
        return jsonResponse({
          error: out.error,
          code: out.code || "SCREENSHOTS_ANALYSIS_FAILED",
          ...(out.billingUrl ? { billingUrl: out.billingUrl } : {}),
        }, out.status || 502);
      }
      return jsonResponse({
        ok: true,
        status: "COMPLETED",
        productName: out.productName,
        specsSummary: out.specsSummary,
        restrictions: out.restrictions,
        macroDetail: out.macroDetail,
        visualDescription: out.visualDescription,
        imagesRead: out.imagesRead,
        engine: `openrouter:${out.model}`,
        charged: 0,
      });
    }

    if (action === "triage_product_photos") {
      const out = await triageProductPhotos(body, falKey);
      if (!out.ok) return jsonResponse({ error: out.error, code: "TRIAGE_FAILED" }, 502);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "fill_visual_fields") {
      const out = await fillVisualFields(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "creative_director") {
      const out = await creativeDirector(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "veo_director") {
      const out = await veoDirector(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "audit_video_pillars") {
      const out = await auditVideoPillars(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "audit_scene_frame") {
      const out = await auditSceneFrame(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "verify_distinct_angle") {
      const out = await verifyDistinctAngle(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "mockup_fidelity_check") {
      const out = await mockupFidelityCheck(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "hand_presence_check") {
      const out = await handPresenceCheck(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "scene_activity_check") {
      const out = await sceneActivityCheck(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "count_products") {
      const out = await countProducts(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "verify_angle_fidelity") {
      const out = await verifyAngleFidelity(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "pick_single_unit_photo") {
      const out = await pickSingleUnitPhoto(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "proxy_image") {
      const out = await proxyImage(body);
      if (!out.ok) return jsonResponse({ error: out.error, code: "PROXY_IMAGE_FAILED" }, out.status || 502);
      return jsonResponse({ status: "COMPLETED", charged: 0, dataUrl: out.dataUrl });
    }

    if (action === "fetch_product_link") {
      const out = await fetchProductLink(body, falKey, env);
      if (out.ok === false) return jsonResponse({ error: out.error, code: "LINK_INVALID" }, out.status || 400);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "generate_seo") {
      const out = await generateSeoPack(body, falKey);
      if (!out.ok) {
        return jsonResponse({
          error: out.error,
          code: out.code || "SEO_FAILED",
          ...(out.billingUrl ? { billingUrl: out.billingUrl } : {}),
        }, out.status || 502);
      }
      return jsonResponse({ ok: true, status: "COMPLETED", seo: out.seo, engine: `openrouter:${out.model}`, charged: 0 });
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

      // v49: plano seguro assinado (nxfb) → nunca vai para a fal; se o job original já foi
      // re-roteado por bloqueio do content checker, consulta o job de fallback no lugar dele.
      const ownedStatus = nxSplitQueueOwner(statusUrl);
      const fbStatus = splitFallbackToken(ownedStatus.url);
      statusUrl = fbStatus.url;
      let fbToken = fbStatus.token;
      if (responseUrl) {
        const fbResp = splitFallbackToken(responseUrl);
        responseUrl = fbResp.url;
        fbToken = fbToken || fbResp.token;
      }
      // Accept only the exact HTTPS queue, status endpoint and matching result.
      // Authentication headers must never follow a redirect.
      function verifiedQueuePath(value, status) {
        try {
          const u = new URL(value);
          const re = status ? /\/requests\/[A-Za-z0-9_-]+\/status\/?$/ : /\/requests\/[A-Za-z0-9_-]+\/?$/;
          if (u.origin !== "https://queue.fal.run" || u.username || u.password || u.search || u.hash || !re.test(u.pathname)) return "";
          return u.href.replace(/\/$/, "");
        } catch { return ""; }
      }
      statusUrl = verifiedQueuePath(statusUrl, true);
      if (!statusUrl) return jsonResponse({error:"URL de consulta inválida."},400);
      if (responseUrl) {
        responseUrl = verifiedQueuePath(responseUrl, false);
        if (!responseUrl || responseUrl !== statusUrl.replace(/\/status$/, "")) return jsonResponse({error:"URL de resultado não corresponde à solicitação."},400);
      }
      if (!await nxQueueOwner(env,user,statusUrl,ownedStatus.token)) return jsonResponse({error:"Consulta não autorizada ou recibo indisponível. Consulte o histórico da sua conta.",code:"NX_QUEUE_NOT_OWNED"},403);
      const origReqId = requestIdFromQueueUrl(statusUrl);
      const reroutedJob = null; // No auto-reroute or cross-job lookup in the cost-capped release.
      if (reroutedJob?.statusUrl) {
        statusUrl = verifiedQueuePath(reroutedJob.statusUrl, true);
        responseUrl = reroutedJob.responseUrl ? verifiedQueuePath(reroutedJob.responseUrl, false) : "";
        if (!statusUrl || (reroutedJob.responseUrl && responseUrl !== statusUrl.replace(/\/status$/, ""))) return jsonResponse({error:"Consulta de recuperação inválida."},400);
      }

      const tryContentReroute = async (errLike) => {
        return null; // NX_ECO_060: nunca reenviar com custo sem nova autorização.

        if (!fbToken || reroutedJob || !origReqId || !isContentFlagged(errLike)) return null;
        const plan = await verifyFallbackPlan(env, fbToken, user.id);
        if (!plan) return null;
        const sub = await falFetch(plan.endpoint, falKey, "POST", plan.payload);
        if (!sub || !sub.ok) return null;
        const d = sub.data || {};
        const fbStatusUrl = normalizeFalQueueUrl(d.status_url || d.statusUrl) || buildQueueUrlFromRequestId(plan.endpoint, d.request_id || d.requestId);
        if (!fbStatusUrl) return null;
        const fbResponseUrl = normalizeFalQueueUrl(d.response_url || d.responseUrl) || fbStatusUrl.replace(/\/status\/?$/, "");
        await fallbackMapSet(env, origReqId, { statusUrl: fbStatusUrl, responseUrl: fbResponseUrl, endpoint: plan.endpoint, at: Date.now() });
        return jsonResponse({
          status: "IN_QUEUE",
          queue_position: 0,
          queuePosition: 0,
          rerouted: true,
          safeFallback: true,
          engine: plan.endpoint,
          reason: "content_checker",
        });
      };

      const stResp = await fetchFalQueueNoRedirect(statusUrl, falKey);
      const stJson = await stResp.json().catch(() => ({}));

      if (!stResp.ok && stResp.status >= 400 && stResp.status < 500) {
        const rr = await tryContentReroute(stJson);
        if (rr) return rr;
        // Poll is read-only. Reconcile refunds exclusively from server-owned receipts.
        return jsonResponse({
          error: formatFalError(stJson, "Falha ao consultar fila na IA."),
          refunded: false, refundPendingReview: true,
        }, 400);
      }

      if (stJson?.status === "FAILED") {
        let failInfo = stJson;
        if (fbToken && !reroutedJob && !isContentFlagged(stJson) && responseUrl) {
          // o motivo do bloqueio costuma vir só no corpo do resultado
          failInfo = await fetchFalQueueNoRedirect(responseUrl, falKey)
            .then((r) => r.json())
            .catch(() => stJson);
        }
        const rr = await tryContentReroute(failInfo);
        if (rr) return rr;
        // Poll is read-only. Reconcile refunds exclusively from server-owned receipts.
        return jsonResponse({
          status: "FAILED",
          error: formatFalError(stJson, "Falha no processamento da mídia."),
          refunded: false, refundPendingReview: true,
        });
      }

      if (stJson?.status === "COMPLETED") {
        const finalUrl = responseUrl || statusUrl.replace(/\/status\/?$/, "");
        const resResp = await fetchFalQueueNoRedirect(finalUrl, falKey);
        const resJson = await resResp.json().catch(() => ({}));

        if (!resResp.ok) {
          const rr = await tryContentReroute(resJson);
          if (rr) return rr;
          const errDetail = formatFalError(resJson, `Erro no resultado da IA (HTTP ${resResp.status})`);
          // Poll is read-only. Reconcile refunds exclusively from server-owned receipts.
          return jsonResponse({
            status: "FAILED",
            error: errDetail,
            refunded: false, refundPendingReview: true,
          });
        }

        const media = extractMediaUrls(resJson);
        return jsonResponse({
          status: "COMPLETED",
          ...(reroutedJob ? { safeFallback: true, engine: reroutedJob.endpoint } : {}),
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

    const isSceneKeyframe = action === "generate_angle" && body.sceneKeyframe === true; // v96: keyframe de cena (master + follow) via kontext
    if ((action === "remove_bg" || action === "generate_angle" || action === "describe_product") && !resolvedImageUrl) {
      return jsonResponse({ error: "Envie a imagem do produto primeiro." }, 400);
    }

    if (action === "submit_tts") {
      if (Number(body.engineIndex || 0) !== 0) return jsonResponse({error:"Fallback automático de voz desativado. Utilize a voz selecionada.",code:"VOICE_FALLBACK_DISABLED"},409);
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

    const resolvedSceneModel = sportStillKey ? DEFAULT_SCENE_MODEL_T2I : resolveAllowedSceneModel(body, resolvedImageList.length > 0); // v189: stills esportivos = FLUX T2I puro (sem produto)
    const promptText = resolvePromptCandidate(body);

    // Planejamento do clipe (v48): motor primário do VIDEO_ENGINE (orçamento apenas informativo, salvo enforce=true)
    let clipPlan = null;
    let videoEngine = VIDEO_ENGINE;
    const totalVideoSeconds = resolveTotalVideoSeconds(body);
    if (action === "submit_clip") {
      videoEngine = resolveVideoEngine(body, runtimeCfg);
      const primaryModel = allowedClipChain(videoEngine, runtimeCfg.costTable)[0];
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
    // retry automático do Kit 3D (mesmo ângulo / mesmo recorte): não cobra de novo — o kit é cobrado 1x
    if ((action === "generate_angle" || action === "remove_bg") && body.kitRetry === true) creditCost = 0;
    if (isSceneKeyframe) creditCost = 0; // keyframes fazem parte do custo do clipe
    if (sportStillKey) creditCost = 0; // v189: stills fotorrealistas (allowlist de 6 chaves, prompt do servidor) fazem parte do custo do vídeo esportivo — a cobrança de créditos dos clipes não muda
    if (action === "submit_clip" && body.auditRetry === true && Number(body.auditAttempt) <= 2) creditCost = 0; // V104: regeração automática da auditoria (máx. 2x) já está no preço do clipe
    // v186: regeração seletiva de um corte já pago na sessão (token assinado uid+corte, validade 1h) não cobra duas vezes
    const regenKey = action === "submit_clip" ? String(body.regenKey || `${body.generationRunId || "run"}:${Number.isFinite(Number(body.sceneIndex)) ? Number(body.sceneIndex) : 0}`).slice(0, 80) : "";
    if (action === "submit_clip" && body.regenToken && await verifyRegenToken(env, body.regenToken, user.id, regenKey)) creditCost = 0;

    if (action === "submit_clip" && clipPlan) {
      const baseTier = CLIP_MODEL_TIERS[clipPlan.model] || 3;
      creditCost = isVeoModel(clipPlan.model) && clipPlan.clipSeconds <= 4
        ? Math.max(1, Math.ceil((baseTier * clipPlan.clipSeconds) / 8))
        : baseTier;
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
    let fallbackToken = ""; // v49: plano seguro assinado (content checker no resultado)

    if (action === "submit_scene" || action === "generate_angle") {
      usedEndpoint = action === "generate_angle" ? DEFAULT_SCENE_MODEL_EDIT : resolvedSceneModel;
      const outFmt = "png"; // 9:16, sempre
      const nicheKey = detectarCategoriaProduto(`${body.nomeProduto || body.productName || ""} ${body.detalhesProduto || ""}`, "");
      const debrand = true;
      const isUseScene = false;
      const epicApplied = false;
      const epicSet = "";
      const promptHasEpic = false;
      const isHeroPng = action === "generate_angle" && !isSceneKeyframe && body.heroPng === true;
      const isSideAnglePng = action === "generate_angle" && !isSceneKeyframe && body.sideAnglePng === true;
      const clientPrompt = sanitizeTrademarks(String(promptText || ""), "en").text;
      let finalScenePrompt;
      if (sportStillKey) {
        finalScenePrompt = SPORT_STILLS[sportStillKey];
      } else if (isHeroPng) {
        const heroName = sanitizeTrademarks(String(body.productName || body.nomeProduto || "").trim(), "en").text;
        const heroDesc = sanitizeTrademarks(String(body.visualDescription || body.detalhesProduto || "").trim(), "en").text;
        const heroSpec = sanitizeTrademarks(String(body.specsSummary || "").trim(), "en").text;
        finalScenePrompt = [
          "PURE STRAIGHT-ON FRONTAL STUDIO HERO PRODUCT PHOTOGRAPH (0-degree centered front view, NEVER angled or cropped).",
          heroName ? `Product identity: ${heroName}.` : "",
          heroDesc ? `Exact physical details: ${heroDesc}.` : "",
          heroSpec ? `Verified listing specs: ${heroSpec.slice(0, 220)}.` : "",
          clientPrompt,
          "ORIENTATION: keep the product in the same natural, stable orientation shown in the reference photo (no forced lying-down or standing pose), entire product fully visible and uncropped, rigid solid object, never tipping over or balanced precariously on a thin tip, no invented parts, stands or supports.",
          "MANDATORY SINGLE-UNIT & SINGLE-VARIATION ISOLATION RULE: Cross-analyze the provided reference photo(s) and render STRICTLY ONE (1) single isolated product unit centered in the frame in ONE (1) single primary color/variation ONLY. If the reference image shows multiple units, kits, sizes, or color variants side by side, pick ONLY the single central/primary variation and COMPLETELY ERASE all other units and color variants. Keep silhouette, materials, buttons, proportions, and finish completely unchanged with clean blank hub free of any embossed text, micro-lettering, numbers, or watermarks, on a pure solid white #FFFFFF seamless background for transparent PNG cutout. HAND & BACKGROUND REMOVAL: if the reference photo shows a hand, fingers, arm, a shelf or a store background, COMPLETELY REMOVE them and reconstruct the hidden parts of the container (clean original side of the product, same color and material), keeping the FRONT LABEL 100% preserved (brand, name, typography, colors and textures exactly as in the reference) and the product whole, isolated and with no hand attached. NEVER show multiple color variants side by side, NEVER duplicate the product, NEVER show collage, split-screen, mirror effect, boxes, packaging, blisters, hands, people, props, brand logos, text, numbers, or watermarks. Vertical 9:16."
        ].filter(Boolean).join(" ").trim();
      } else if (isSideAnglePng) {
        const sideName = sanitizeTrademarks(String(body.productName || body.nomeProduto || "").trim(), "en").text;
        const sideDesc = sanitizeTrademarks(String(body.visualDescription || body.detalhesProduto || "").trim(), "en").text;
        finalScenePrompt = [
          "OPPOSITE REAR-SIDE 3/4 PROFILE STUDIO PRODUCT PHOTOGRAPH: opposite rear-side 3/4 profile view (camera orbited 135 to 180 degrees from the front), showing the opposite angle and functional depth of the exact same isolated product on pure clean background, clearly distinct perspective from the front view; the front face must NOT face the camera, NEVER cropped.",
          sideName ? `Product identity: ${sideName}.` : "",
          sideDesc ? `Exact physical details: ${sideDesc}.` : "",
          clientPrompt,
          "ORIENTATION: keep the product in the same natural, stable orientation shown in the reference photo (no forced lying-down or standing pose), entire product fully visible and uncropped, rigid solid object, never tipping over or balanced precariously on a thin tip, no invented parts, stands or supports.",
          "MANDATORY SINGLE-UNIT 3D CONSISTENCY RULE: Keep 100% identical product geometry, proportions, single color, and materials from the Frontal Hero reference, rotated cleanly to a natural 45-degree side-profile/detail perspective, strictly ONE (1) single isolated unit centered alone on a pure solid white #FFFFFF seamless background for transparent PNG cutout. Clean blank hub free of any embossed text, micro-lettering, engraved gibberish, numbers, brand logos, or watermarks. NO split-screen, NO mirror effect, NO duplicate units, NO hands, NO packaging. Vertical 9:16."
        ].filter(Boolean).join(" ").trim();
      } else if (action === "generate_angle" && !isSceneKeyframe) {
        // Galeria 6 Ângulos (ferramenta MANUAL de imagem): mesma unidade, mesma cor, só muda o ponto de vista
        const raw = String(promptText || "");
        let persp = "";
        if (/\bREAR\b|back_180|180-degree/i.test(raw)) persp = "Rear three-quarter back view showing the back side of the product.";
        else if (/top-down|from above|\bABOVE\b/i.test(raw)) persp = "High-angle top-down view looking down at the product.";
        else if (/upward|low-angle|from below|\bBELOW\b/i.test(raw)) persp = "Low-angle upward hero view from base level.";
        else if (/Pure LEFT side|LEFT 3\/4 PROFILE|facing\s+left|left[-\s]facing/i.test(raw)) persp = "Left side profile view.";
        else if (/Pure RIGHT side|facing\s+right|right[-\s]facing|right\s+3\/4/i.test(raw)) persp = "Right side profile view.";
        finalScenePrompt = `${persp} ${clientPrompt} Keep exactly 1 single unit with its single identical color and exact geometry; erase every logo, brand name, text and number; nothing else in the picture. Never an edge-on narrow view: open three-quarter view with every part visible.`.trim();
      } else {
        // V106: TODA cena/keyframe = produto inteiro com âncora universal + direção do veoDirector (PNG limpo), apoio físico real, ZERO suportes inventados
        const kfAnchor = buildProductIdentityAnchor({
          productName: body.productName || body.nomeProduto || "",
          visualDescription: body.visualDescription || body.detalhesProduto || "",
          macroDetail: body.macroDetail || body.detalheMacro || "",
          specsSummary: body.specsSummary || "",
          directorIdentity: body.directorIdentity || "",
        });
        const kfPerfil = extrairPerfilDinamicoProduto({
          nomeProduto: body.productName || body.nomeProduto || "",
          detalhesProduto: body.visualDescription || body.detalhesProduto || body.directorIdentity || "",
          detalheMacro: body.macroDetail || body.detalheMacro || "",
          nichoForcado: nicheKey,
        });
        finalScenePrompt = buildCleanBenchKeyframePrompt(
          Number(body.shotIdx) || 0,
          clientPrompt,
          kfAnchor,
          String(body.shotAngleRole || ""),
          {
            directorSurface: body.directorSurface || "",
            directorIdentity: body.directorIdentity || "",
            directorPosture: body.directorPosture || "",
            directorHand: body.directorHand || "",
            directorScenePrompt: body.directorScenePrompt || "",
            macroDetail: body.macroDetail || body.detalheMacro || "",
            samePngAsShot0: body.samePngAsShot0 === true,
            largeProduct: typeof body.largeProduct === "boolean" ? body.largeProduct : undefined,
            apparelProduct: typeof body.apparelProduct === "boolean" ? body.apparelProduct : undefined,
            utilityProduct: typeof body.utilityProduct === "boolean" ? body.utilityProduct : undefined,
            hasText: typeof body.hasText === "boolean" ? body.hasText : undefined,
            modelProfileIdx: body.modelProfileIdx,
            footwearProduct: typeof body.footwearProduct === "boolean" ? body.footwearProduct : undefined,
            productName: body.productName || body.nomeProduto || "",
            visualDescription: body.visualDescription || body.detalhesProduto || "",
            elongatedOrHandled: typeof body.elongatedOrHandled === "boolean"
              ? body.elongatedOrHandled
              : Boolean(kfPerfil.alongadoOuComCabo || hasElongatedHandleOrGrip(`${body.productName || ""} ${body.visualDescription || ""} ${body.directorIdentity || ""}`)),
            nicheKey,
            styleVisual: resolveCreativeStyle(body.creativeStyle, nicheKey, `${body.productName || body.nomeProduto || ""}|${nicheKey}`).visual,
          }
        );
      }
      if (isHeroPng && body.preserveLabel === true) { // v189: produto rotulado (suplemento) — rótulo ORIGINAL preservado pixel a pixel, sem redesenho, sem tarja
        finalScenePrompt = finalScenePrompt.replace(/clean blank hub free of any embossed text, micro-lettering, numbers, or watermarks/i, "LABEL INTEGRITY MANDATE: copy the original front label, brand name, product name, seals, weight text and artwork PIXEL-IDENTICAL from the reference photo; never redraw, repaint, blur, translate or replace the label; never add black bars or strips; keep the exact container geometry") + " Keep every printed word, seal and logo of the original packaging exactly as photographed; do not erase or invent any text.";
      }
      finalScenePrompt = toFalSafePrompt(sanitizeVideoPositivePrompt(finalScenePrompt, ["kf_scene_float", "kf_scene_mid", "kf_scene_use", "kf_scene_detail"].includes(String(body.shotAngleRole || "")) ? 2800 : 2100, { appendShield: !["kf_scene_float", "kf_scene_mid", "kf_scene_use", "kf_scene_detail"].includes(String(body.shotAngleRole || "")) }), ["kf_scene_float", "kf_scene_mid", "kf_scene_use", "kf_scene_detail"].includes(String(body.shotAngleRole || "")) ? 2800 : 2100);
      if (sportStillKey) finalScenePrompt = SPORT_STILLS[sportStillKey]; // v189: prompt do servidor, sem escudos/sanitização de produto
      // Prompt de emergência 100% focado no produto (usado se o content checker bloquear)
      const safeScenePrompt = finalScenePrompt;
      const safeSceneRefs = resolvedImageList.slice(0, 1);
      const buildLegacySafePayload = () => ({ prompt: safeScenePrompt, image_urls: safeSceneRefs, aspect_ratio: "9:16", num_images: 1, output_format: outFmt });

      sceneMeta = {
        niche: nicheKey,
        epicSetApplied: epicApplied || (Boolean(epicSet) && promptHasEpic),
        geometryLock: true,
        debranded: debrand,
        useScene: isUseScene,
        safePrompt: true,
      };

      let inputPayload;
      const isEditChainModel = SCENE_EDIT_CHAIN.includes(usedEndpoint) || (action === "generate_angle" && usedEndpoint === DEFAULT_SCENE_MODEL_EDIT);

      if (isEditChainModel && resolvedImageList.length > 0) {
        // v115: Camada 1 — Keyframes fotorrealistas 9:16 com FLUX 3 Image Edit (blackforestlabs/flux-3/edit-image) → FLUX Kontext → FLUX 2 Edit → Nano Banana Pro
        const isDualKfRole = isSceneKeyframe && ["kf_scene_float", "kf_scene_mid", "kf_scene_use", "kf_scene_detail"].includes(String(body.shotAngleRole || ""));
        const chainAll = isDualKfRole
          ? [ANGLE_MODEL_NB_PRO_EDIT, ANGLE_MODEL_KONTEXT, SCENE_MODEL_FLUX3_EDIT, ANGLE_MODEL_FLUX2_EDIT]
          : isSceneKeyframe
          ? (resolvedImageList.length > 1
            ? [SCENE_MODEL_FLUX3_EDIT, ANGLE_MODEL_KONTEXT_MULTI, ANGLE_MODEL_KONTEXT, ANGLE_MODEL_FLUX2_EDIT, ANGLE_MODEL_NB_PRO_EDIT]
            : [SCENE_MODEL_FLUX3_EDIT, ANGLE_MODEL_KONTEXT, ANGLE_MODEL_FLUX2_EDIT, ANGLE_MODEL_NB_PRO_EDIT])
          : isHeroPng
            ? (resolvedImageList.length > 1 ? [SCENE_MODEL_FLUX3_EDIT, ANGLE_MODEL_KONTEXT, ANGLE_MODEL_KONTEXT_MULTI, ANGLE_MODEL_NB_PRO_EDIT, ANGLE_MODEL_FLUX2_EDIT, SCENE_MODEL_NB_EDIT_LEGACY] : [SCENE_MODEL_FLUX3_EDIT, ANGLE_MODEL_KONTEXT, ANGLE_MODEL_NB_PRO_EDIT, ANGLE_MODEL_FLUX2_EDIT, ANGLE_MODEL_SEEDREAM_EDIT, SCENE_MODEL_NB_EDIT_LEGACY])
            : action === "generate_angle"
              ? [SCENE_MODEL_FLUX3_EDIT, ANGLE_MODEL_KONTEXT, ANGLE_MODEL_FLUX2_EDIT, ANGLE_MODEL_SEEDREAM_EDIT, ANGLE_MODEL_NB_PRO_EDIT, SCENE_MODEL_NB_EDIT_LEGACY]
              : SCENE_EDIT_CHAIN;
        const editImgs = isSceneKeyframe ? resolvedImageList.slice(0, 2) : isHeroPng ? resolvedImageList.slice(0, 2) : (action === "generate_angle" ? resolvedImageList.slice(0, 1) : resolvedImageList);
        const startIdx = chainAll.indexOf(usedEndpoint);
        const chain = startIdx >= 0 ? chainAll.slice(startIdx) : chainAll;
        const tried = [];
        for (const ep of chain) {
          let payload;
          if (ep === ANGLE_MODEL_NB_PRO_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", num_images: 1, output_format: "png", resolution: "1K" };
          } else if (ep === ANGLE_MODEL_FLUX2_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, image_size: "portrait_16_9", num_images: 1, output_format: "png", enable_safety_checker: false };
          } else if (ep === ANGLE_MODEL_SEEDREAM_EDIT) {
            payload = { prompt: finalScenePrompt, image_url: editImgs[0], image_urls: editImgs, image_size: "portrait_16_9", num_images: 1 };
          } else if (ep === ANGLE_MODEL_KONTEXT_MULTI) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", num_images: 1, output_format: "png" };
          } else if (ep === ANGLE_MODEL_KONTEXT) {
            payload = { prompt: finalScenePrompt, image_url: isSceneKeyframe ? editImgs[editImgs.length - 1] : editImgs[0], aspect_ratio: "9:16", num_images: 1, output_format: "png" };
          } else if (ep === SCENE_MODEL_NB21_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", num_images: 1, output_format: outFmt, resolution: action === "generate_angle" ? "1K" : "2K", limit_generations: true };
          } else if (ep === SCENE_MODEL_FLUX3_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", resolution: isSceneKeyframe || action === "generate_angle" ? "1k" : "2k", output_format: outFmt === "png" ? "png" : "jpeg" };
          } else {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", num_images: 1, output_format: outFmt };
          }
          upstream = await falFetch(ep, falKey, "POST", payload);
          const flagged = !upstream?.ok && isContentFlagged(upstream?.data);
          const balExhaustedNow = !upstream?.ok && isFalBalanceExhausted(upstream?.data);
          tried.push({ endpoint: ep, ok: Boolean(upstream?.ok), status: upstream?.status, ...(flagged ? { flagged: true } : {}), ...(balExhaustedNow ? { balanceExhausted: true } : {}) });
          usedEndpoint = ep;
          if (upstream && upstream.ok) break;
          if (balExhaustedNow) break; // saldo fal.ai esgotado: não insiste em outros endpoints fal.ai!
          if (flagged) {
            usedEndpoint = SCENE_MODEL_NB_EDIT_LEGACY;
            upstream = await falFetch(usedEndpoint, falKey, "POST", buildLegacySafePayload());
            tried.push({ endpoint: usedEndpoint, ok: Boolean(upstream?.ok), status: upstream?.status, safeFallback: true });
            sceneMeta.contentCheckerFallback = true;
            break;
          }
        }
        sceneMeta.engineChain = tried;
    const hitFalBalance = !upstream?.ok && (isFalBalanceExhausted(upstream?.data) || tried.some((x) => x.balanceExhausted));
    if (hitFalBalance) {
      if (creditCost > 0) {
        try { await refundUserCredits(env, user.id, creditCost, action, `Falha fal.ai (${upstream?.status || 0}): ${upstream?.data?.detail || upstream?.data?.error || "verifique FAL_KEY/endpoint"}`); } catch {}
      }
      return jsonResponse({
        error: `Falha fal.ai (${upstream?.status || 0}): ${upstream?.data?.detail || upstream?.data?.error || "verifique FAL_KEY/endpoint"}`,
        code: "FAL_BALANCE_EXHAUSTED",
        billingUrl: FAL_BALANCE_BILLING_URL,
        refunded: creditCost > 0,
        sceneMeta,
      }, 503);
    }
    if ((isSceneKeyframe || isHeroPng) && (!upstream || !upstream.ok)) {
      const directImg = isHeroPng
        ? ((Array.isArray(editImgs) && editImgs[0]) || resolvedImageUrl || "")
        : ((Array.isArray(editImgs) && editImgs[editImgs.length - 1]) || resolvedImageUrl || "");
      if (directImg && !(isHeroPng && body.strictSingleUnitRequired === true)) {
        if (isHeroPng && creditCost > 0) {
          try { await refundUserCredits(env, user.id, creditCost, action, "Fallback automático Hero PNG (foto original mantida)"); } catch {}
        }
        return jsonResponse({ ok: true, imageUrl: directImg, directPassthrough: true, heroFallback: isHeroPng, sceneMeta });
      }
    }

        // Bloqueio que só aparece no RESULTADO: plano seguro assinado vai junto do statusUrl
        if (upstream?.ok && usedEndpoint !== SCENE_MODEL_NB_EDIT_LEGACY && safeSceneRefs.length) {
          fallbackToken = await signFallbackPlan(env, {
            uid: user.id,
            exp: Math.floor(Date.now() / 1000) + FALLBACK_TTL_SEC,
            kind: "image",
            endpoint: SCENE_MODEL_NB_EDIT_LEGACY,
            payload: buildLegacySafePayload(),
          });
        }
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
        "Analyze the exact physical product in this image (identify its product type first). Return ONLY valid JSON with five keys (the text keys in Brazilian Portuguese) (no markdown, no code fences, no extra text): " +
          '{"product_name": "nome comercial curto e claro em português com tipo de produto e peso/volume se visível (2 a 6 palavras, ex: Creatina 300g, Relógio Cronógrafo Prata, Fone Bluetooth TWS). NUNCA inclua marcas registradas (Invicta, Rolex, Apple, Nike, Dior etc.) — use termo genérico", ' +
          '"visual_description": "SOMENTE características físicas visíveis em português: formato, cores, materiais, partes (ex.: caixa, bisel, mostrador, botões, portas, tampa, alças, solado) em 80 a 200 caracteres (frase completa, sem cortes, sem misturar idiomas), sem texto de venda e sem marcas", ' +
          '"macro_detail": "6 a 18 palavras em português (60 a 140 caracteres, frase completa, sem cortes) com os melhores detalhes FÍSICOS para macro 100mm, coerentes com o tipo do produto. Exemplos: relógio → mostrador com subdiais, parafusos do bisel e coroa; eletrônico/fone → botões, portas e grade do alto-falante; perfume → facetas do vidro e válvula spray; tênis → costura do cabedal e solado; roupa → trama do tecido e costuras; joia → fecho e brilho do metal; pote/suplemento/cosmético → textura do produto, tampa e lacre. Use rótulo APENAS se for embalagem com rótulo impresso.", ' +
          '"multiple_units": "true se a foto mostra 2 ou mais unidades OU variações de cor do mesmo produto lado a lado (kit, combo, várias cores); caso contrário false", ' +
          '"commercial_product_name": "V5.4: LEIA o rótulo, a embalagem ou a gravação física impressa no produto e devolva a MARCA + NOME COMERCIAL EXATO como está escrito (ex.: Creatina Hardcore Integralmédica; Fone Bluetooth JBL Tune 510BT) em 2 a 7 palavras, em Title Case, sem peso/preço/claims. Só preencha se a marca/nome estiver LEGÍVEL na imagem; se o produto não tiver marca ou o texto estiver ilegível/ambíguo devolva string vazia — NUNCA invente nem deduza marca a partir do formato."}';

      // 100% OpenRouter (google/gemini-2.5-flash-lite + cascata interna OpenRouter — ZERO chamadas à fal.ai / florence-2!)
      usedEndpoint = "openrouter/vision";
      upstream = await callOpenRouterVisionOrText({
        model: "google/gemini-2.5-flash-lite",
        tier: "lite",
        image_urls: [resolvedImageUrl],
        prompt: visionPrompt,
        temperature: 0.2,
        max_tokens: 700,
      }, 45000);
      if (upstream?.data?.model) usedEndpoint = `openrouter:${upstream.data.model}`;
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

      // V104: pipeline 100% Veo 3.1 (lite → fast). Prompt = Arquitetura Modular de 6 Blocos; sem motores/prompt legados.
      // V105: semente única por vídeo (UUID do cliente) → cenário/luz travados nas tomadas do mesmo vídeo, nunca iguais entre vídeos
      const variationSeed = String(body?.variationSeed || crypto.randomUUID()).slice(0, 80);
      const seed = Number.isFinite(Number(body?.seed)) && Number(body.seed) >= 0 ? Math.floor(Number(body.seed)) : stableSeed(`${user.id}|${variationSeed}`);
      const nicheText = `${body?.nomeProduto || body?.productName || ""} ${body?.detalhesProduto || body?.visualDescription || ""}`;
      const nicheKey = detectarCategoriaProduto(nicheText, String(body?.detalheMacro || body?.macroDetail || ""));
      const variation = variacaoPorSemente(variationSeed, Math.max(0, Math.floor(stitch.cutIndex || 0)), nicheKey);
      const mold6000 = selecionarMoldeDuplaCamada({
        nomeProduto: body?.nomeProduto || body?.productName || "",
        detalhesProduto: body?.detalhesProduto || body?.visualDescription || "",
        detalheMacro: body?.detalheMacro || body?.macroDetail || "",
        categoriaForcada: nicheKey,
        semente: variationSeed,
        tomada: Math.max(0, Math.floor(stitch.cutIndex || 0)),
      });
      const chain = allowedClipChain(videoEngine, runtimeCfg.costTable);
      const veoNativeAudio = videoEngine === "veo-3.1-native";
      const veoFields = body?.veoDirector && typeof body.veoDirector === "object" ? body.veoDirector : {};
      const cutIdxSafe = Math.max(0, Math.floor(stitch.cutIndex || 0));
      const promptFix = cutAtBoundary(cleanInlineText(sanitizeTrademarks(String(body?.promptFix || ""), "en").text, 360), 300);
      const extractedIdentity = sanitizeTrademarks(
        [body?.nomeProduto || body?.productName, body?.detalhesProduto || body?.visualDescription, body?.specsSummary].filter(Boolean).join(", "),
        "en"
      ).text;
      const shotAngleRole = cutIdxSafe % 2 === 1 ? "slider_glide_34_texture" : "dolly_in_frontal";
      const identityAnchorClip = buildProductIdentityAnchor({
        productName: body?.nomeProduto || body?.productName || "",
        visualDescription: body?.detalhesProduto || body?.visualDescription || "",
        macroDetail: body?.detalheMacro || body?.macroDetail || "",
        specsSummary: body?.specsSummary || "",
        directorIdentity: veoFields.identity || "",
      });
      let veoClipSeconds = resolveVeoClipSeconds(body);
      const veoPromptRaw = `${buildVeoSixBlockPrompt(
            {
              ...veoFields,
              nicheKey,
              styleVisual: resolveCreativeStyle(body?.creativeStyle, nicheKey, `${body?.nomeProduto || body?.productName || ""}|${nicheKey}`).visual,
              variation,
              mold6000,
              shotAngleRole,
              clipSeconds: veoClipSeconds,
              precision: ehProdutoDePrecisao(`${nicheText} ${body?.detalheMacro || body?.macroDetail || ""}`),
              nicheText,
              productName: body?.nomeProduto || body?.productName || "",
              visualDescription: body?.detalhesProduto || body?.visualDescription || "",
              specsSummary: body?.specsSummary || "",
              lockedEnvironment: sanitizeTrademarks(String(body?.lockedEnvironmentPrompt || ""), "en").text,
              macroDetail: sanitizeTrademarks(String(body?.detalheMacro || body?.macroDetail || ""), "en").text,
              identity: identityAnchorClip,
              details: veoFields.details || [body?.detalheMacro || body?.macroDetail || ""].filter(Boolean),
            },
            cutIdxSafe,
            Math.max(1, Math.floor(Number(body?.sceneTotal) || 1)),
            Array.isArray(body?.veoFixPillars) ? body.veoFixPillars.slice(0, 5) : []
          )}${promptFix ? ` Mandatory audit correction: ${promptFix}.` : ""}`;
      const veoPromptFinal = toFalSafePrompt(sanitizeVideoPositivePrompt(veoPromptRaw, 3400), 3400);
      // Veo bloqueado pelo content checker: o cliente recebe o erro e o crédito é estornado abaixo
      const attempts = [];
      let usedModel = "";
      let sentPayloadPrompt = "";
      const chainSkip = Math.floor(clampNum(body?.clipChainSkip, 0, Math.max(0, chain.length - 1), 0));
      // Referências multi-ângulo / 3 Keyframes FLUX 3 Edit para Seedance 2.5 Reference-to-Video (ou 2 refs para H3 Max)
      const refImages = [];
      for (const arr of [body?.keyframeImages, body?.referenceImages, body?.kitAngleUrls]) {
        if (!Array.isArray(arr)) continue;
        for (const v of arr) {
          const n = normalizeSingleImage(v, "image/png");
          if (n && !refImages.includes(n)) refImages.push(n);
        }
      }
      const refMotionGuide = resolveReferenceMotionGuide(nicheKey, body, env);
      const refVideoUrls = refMotionGuide.videoUrl ? [refMotionGuide.videoUrl] : [];
      const auditCorrectiveEn = cleanInlineText(sanitizeTrademarks(String(body?.correctivePrompt || ""), "en").text, 420);
      const compactRaw = composeCompactVideoPrompt(veoPromptRaw);
      const effectiveChain = chain;
      let veoContinuousMeta = null;
      // v135: monta prompt/negative do shot (par = Shot 1, ímpar = Shot 2) uma única vez, compartilhado por Kling 2.5 e fallback Veo
      const buildDualMeta = () => {
          const perfilClip = extrairPerfilDinamicoProduto({
            nomeProduto: body?.nomeProduto || body?.productName || "",
            detalhesProduto: body?.detalhesProduto || body?.visualDescription || "",
            detalheMacro: body?.detalheMacro || body?.macroDetail || "",
            publicoInformado: veoFields?.audience || "",
            nichoForcado: nicheKey,
          });
          const dualClips = buildCleanDualVeoClips({
            ...veoFields,
            nicheKey,
            styleVisual: resolveCreativeStyle(body?.creativeStyle, nicheKey, `${body?.nomeProduto || body?.productName || ""}|${nicheKey}`).visual,
            variation,
            precision: ehProdutoDePrecisao(`${nicheText} ${body?.detalheMacro || body?.macroDetail || ""}`),
            nicheText,
            largeProduct: typeof body?.largeProduct === "boolean" ? body.largeProduct : undefined,
            apparelProduct: typeof body?.apparelProduct === "boolean" ? body.apparelProduct : undefined,
            utilityProduct: typeof body?.utilityProduct === "boolean" ? body.utilityProduct : undefined,
            hasText: typeof body?.hasText === "boolean" ? body.hasText : undefined,
            modelProfileIdx: body?.modelProfileIdx,
            footwearProduct: typeof body?.footwearProduct === "boolean" ? body.footwearProduct : undefined,
            productName: body?.nomeProduto || body?.productName || "",
            visualDescription: body?.detalhesProduto || body?.visualDescription || "",
            specsSummary: body?.specsSummary || "",
            lockedEnvironment: sanitizeTrademarks(String(body?.lockedEnvironmentPrompt || ""), "en").text,
            macroDetail: sanitizeTrademarks(String(body?.detalheMacro || body?.macroDetail || ""), "en").text,
            identity: identityAnchorClip,
            details: veoFields.details || [body?.detalheMacro || body?.macroDetail || ""].filter(Boolean),
            audience: veoFields?.audience || perfilClip.publico,
          }, [...(Array.isArray(body?.veoFixPillars) ? body.veoFixPillars.slice(0, 5) : [])]);
          const dualShot = dualClips.shots[Math.min(2, Math.max(0, cutIdxSafe | 0))]; // v152: 0 hook aberto | 1 uso real | 2 macro
          return {
            prompt: `${dualShot.prompt}${[dropRotationSentences(promptFix), dropRotationSentences(auditCorrectiveEn)].filter(Boolean).length ? ` Mandatory audit correction: ${[dropRotationSentences(promptFix), dropRotationSentences(auditCorrectiveEn)].filter(Boolean).join(" ")}.` : ""}`,
            negativePrompt: dualShot.veoNegative || dualClips.negativePrompt,
            klingNegativePrompt: dualShot.klingNegative || dualClips.klingNegativePrompt,
            assinatura: dualShot.key,
          };
      };
      let veoRefUsedFallback = false;
      let klingDebug = null;
      for (const model of effectiveChain.slice(chainSkip)) {
        let payload;
        if (model === CLIP_MODEL_KLING25_TURBO_PRO) {
          // v135: Kling 2.5 Turbo Pro (5s, 9:16) — mesma imageUrl Hero única dos 2 shots; só a câmera se move
          if (!veoContinuousMeta) veoContinuousMeta = buildDualMeta();
          veoClipSeconds = DUAL_CLIP_SECONDS;
          let klingImage = stitch.imageUrl;
          let klingImageKind = /^data:/i.test(klingImage) ? "data_url" : "https_url";
          if (klingImageKind === "data_url") {
            const hosted = await uploadDataUrlToFalStorage(falKey, klingImage);
            if (hosted) { klingImage = hosted; klingImageKind = "fal_storage_url"; }
          }
          payload = buildKling25TurboPayload({
            prompt: toFalSafePrompt(veoContinuousMeta.prompt, 2480),
            negativePrompt: veoContinuousMeta.klingNegativePrompt,
            imageUrl: klingImage,
          });
          klingDebug = {
            imageKind: klingImageKind,
            imageChars: String(klingImage).length,
            promptChars: payload.prompt.length,
            negativeChars: payload.negative_prompt.length,
            duration: payload.duration,
            fields: Object.keys(payload),
          };
        } else if (isVeoModel(model)) {
          // fallback Veo 3.1 Fast/Lite do modo dual: clipe de 4s (Veo só aceita 4/6/8), 1 imagem base, sem 2ª referência
          veoClipSeconds = DUAL_VEO_FALLBACK_SECONDS;
          if (isVeoRefModel(model)) {
            attempts.push({ model, ok: false, status: 0, error: "Motor dual v134 usa apenas image-to-video — pulando reference-to-video" });
            continue;
          }
          if (!veoContinuousMeta) veoContinuousMeta = buildDualMeta();
          payload = buildVeoPayload({
            prompt: toFalSafePrompt(veoContinuousMeta.prompt, 4000),
            negativePrompt: veoContinuousMeta.negativePrompt,
            imageUrl: stitch.imageUrl,
            seed,
            durationSeconds: DUAL_VEO_FALLBACK_SECONDS,
          });
        } else if (isSeedanceModel(model)) {
          const refs = (refImages.length ? refImages : [stitch.imageUrl]).slice(0, 4);
          if (stitch.imageUrl && !refs.includes(stitch.imageUrl) && refs.length < 4) refs.unshift(stitch.imageUrl);
          const seedanceDur = Number(resolveSeedanceDuration(body, totalVideoSeconds));
          const seedancePrompt = buildSeedanceContinuousPrompt({
            basePrompt: compactRaw,
            refCount: refs.length,
            hasVideoRef: refVideoUrls.length > 0,
            refGuide: refMotionGuide,
            identityAnchor: identityAnchorClip,
            realUseDesc: extrairPerfilDinamicoProduto({
              nomeProduto: body?.nomeProduto || body?.productName || "",
              detalhesProduto: body?.detalhesProduto || body?.visualDescription || "",
              detalheMacro: body?.detalheMacro || body?.macroDetail || "",
              nichoForcado: nicheKey,
            }).usoReal,
            correctivePrompt: [promptFix, auditCorrectiveEn].filter(Boolean).join(" "),
          });
          payload = buildSeedance25RefPayload({
            prompt: seedancePrompt,
            imageUrls: refs,
            videoUrls: refVideoUrls,
            durationSeconds: seedanceDur,
            seed,
          });
          veoClipSeconds = seedanceDur;
        } else if (model === CLIP_MODEL_H3_MAX_REF) {
          const refs = (refImages.length ? refImages : [stitch.imageUrl]).slice(0, 2);
          const lead = refs.length >= 2
            ? "Image 1 is the frontal hero view and Image 2 is the opposite rear-side profile of the SAME single rigid product: keep its exact geometry, component count, color and parts identical in both, transitioning via clean hard cuts without impossible mirror/chiral morphing across the body. "
            : "Image 1 is the exact single rigid product: keep its geometry, component count, color and parts identical. ";
          const body1 = toFalSafePrompt(sanitizeVideoPositivePrompt(`${compactRaw}${auditCorrectiveEn ? ` ${auditCorrectiveEn}` : ""}`, 1800), 1830);
          payload = buildH3MaxRefPayload({ prompt: `${lead}${body1}`.slice(0, 2000), imageUrls: refs, firstFrameUrl: stitch.imageUrl, seed });
          veoClipSeconds = H3_MAX_DURATION;
        } else if (model === CLIP_MODEL_H3_MAX) {
          const body1 = toFalSafePrompt(sanitizeVideoPositivePrompt(`${compactRaw}${auditCorrectiveEn ? ` ${auditCorrectiveEn}` : ""}`, 1950), 1990);
          payload = buildH3MaxPayload({ prompt: body1.slice(0, 2000), imageUrl: stitch.imageUrl, seed });
          veoClipSeconds = H3_MAX_DURATION;
        } else if (model === CLIP_MODEL_KLING26_PRO) {
          const body1 = toFalSafePrompt(sanitizeVideoPositivePrompt(`${compactRaw}${auditCorrectiveEn ? ` ${auditCorrectiveEn}` : ""}`, 2300), 2350);
          payload = buildKlingPayload({ prompt: body1, negativePrompt: VEO_NEGATIVE_PROMPT, imageUrl: stitch.imageUrl });
          veoClipSeconds = KLING_CLIP_SECONDS;
        } else {
          veoClipSeconds = resolveVeoClipSeconds(body);
          payload = buildVeoPayload({ prompt: `${veoPromptFinal}${auditCorrectiveEn ? ` ${auditCorrectiveEn}` : ""}`, negativePrompt: VEO31_NEGATIVE_PROMPT, imageUrl: stitch.imageUrl, seed, durationSeconds: veoClipSeconds });
        }
        sentPayloadPrompt = payload.prompt;
        try {
          upstream = await falFetch(model, falKey, "POST", payload);
        } catch (fetchErr) {
          upstream = { ok: false, status: 502, data: { error: fetchErr?.message || "Erro de conexão fal.ai" } };
        }
        const validUpstreamResponse = Boolean(
          upstream &&
          upstream.ok &&
          upstream.data &&
          (upstream.data.request_id || upstream.data.video?.url || upstream.data.url || upstream.data.status_url)
        );
        attempts.push({
          model,
          ok: validUpstreamResponse,
          status: upstream?.status || 0,
          ...(validUpstreamResponse ? {} : { error: formatFalError(upstream?.data, "schema/endpoint recusado — aplicando fallback") }),
        });
        if (validUpstreamResponse) {
          usedModel = model;
          break;
        }
        if (isVeoRefModel(model)) veoRefUsedFallback = true;
      }
      usedEndpoint = usedModel || chain[chain.length - 1];
      if (usedModel && usedModel !== clipPlan.model) {
        clipPlan = planClip(totalVideoSeconds, runtimeCfg, usedModel, veoClipSeconds);
      }

      clipMeta = {
        model: usedEndpoint,
        label: CLIP_MODEL_LABELS[usedEndpoint],
        videoEngine,
        engineAttempts: attempts,
        klingDebug,
        pipeline: PIPELINE_VERSION,
        veoNativeAudio: false,
        generateAudio: false,
        resolution: "720p",
        clipSeconds: veoClipSeconds,
        clipsNeeded: clipPlan.clipsNeeded,
        totalVideoSeconds,
        estPerClipUsd: clipPlan.perClipUsd,
        estPerClipBrl: clipPlan.perClipBrl,
        stitchSource: stitch.source,
        cutIndex: stitch.cutIndex,
        seed,
        veoMatrixSignature: veoContinuousMeta?.assinatura || "",
                referenceGuideFile: refMotionGuide.file,
        referenceVideoAttached: refVideoUrls.length > 0,
        prompt: sentPayloadPrompt || veoPromptFinal,
        pipelineAudit: {
          endpoint: usedEndpoint,
          fallbackChain: chain,
          pngAnchorMode: isVeoRefModel(usedEndpoint) ? "veo31_manual_2refs_720x1280" : (isVeoModel(usedEndpoint) ? (veoRefUsedFallback ? "veo31_fast_1img_fallback" : "veo31_single_real_image_rigid") : (isSeedanceModel(usedEndpoint) ? "flux3_3keyframes_reference_to_video" : "single_angle_per_shot")),
          shotAngleRole,
          durationParam: `${veoClipSeconds}s`,
          imageParam: (isSeedanceModel(usedEndpoint) || isVeoRefModel(usedEndpoint)) ? "image_urls" : (usedEndpoint === CLIP_MODEL_H3_MAX_REF ? "reference_image_urls" : (usedEndpoint === CLIP_MODEL_KLING26_PRO ? "start_image_url" : "image_url")),
          aspectRatioParam: "9:16",
          referenceImagesSent: isSeedanceModel(usedEndpoint) ? Math.min(4, Math.max(1, refImages.length)) : (isVeoRefModel(usedEndpoint) ? Math.min(3, Math.max(2, refImages.length)) : 1),
          veoRefFallbackTriggered: veoRefUsedFallback,
          referenceVideoSent: refVideoUrls.length,
          generateAudioParam: false,
          veoMatrixSignature: veoContinuousMeta?.assinatura || "",
          maxUsdPerSec: videoEngine === "seedance-2.5" ? MAX_SEEDANCE_USD_PER_SEC : (videoEngine === "veo-3.1-ultra" ? MAX_VEO_ULTRA_USD_PER_SEC : MAX_CLIP_USD_PER_SEC),
          promptChars: (sentPayloadPrompt || veoPromptFinal).length,
          negativePromptChars: (veoContinuousMeta?.negativePrompt || VEO31_NEGATIVE_PROMPT).length,
        },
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

      const musicCalmNiche = /\b(bebe|baby|recem|sono|dormir|sleep|meditac\w*|relax\w*|aromaterapia|mindful)\b/.test(normalizarTexto(`${body.nomeProduto || ""} ${body.productName || ""} ${body.detalhesProduto || ""}`));
      const finalMusicPrompt = (musicCalmNiche ? "" : "Upbeat, energetic, modern-beat TV commercial track, bright and dynamic from the first second, no slow intro, ") + (usarPromptDoBanco ? selecaoTrilha.lyriaPrompt : promptText);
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
      const ttsLang = nxLangCfg(body).code;
      const brandScan = sanitizeTrademarks(String(body.text || ""), ttsLang);
      // PT-BR: pipeline original (claims + unidades por extenso). EN/ES: só remove marcas e normaliza espaços (os roteiros EN/ES já saem do motor AIDA sem alegações; unidades em PT não se aplicam).
      const textClean = (ttsLang === "pt" ? expandPtBrUnitsForSpeech(sanitizeCopyClaims(brandScan.text, { specs: body.specsSummary || "" })) : String(brandScan.text).replace(/\s+/g, " ").trim()).slice(0, 800);
      if (!textClean) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Texto vazio após remover marcas");
        return jsonResponse({
          error: "O roteiro ficou vazio após remover marcas registradas. Descreva o produto com termos genéricos.",
          refunded: creditCost > 0,
        }, 400);
      }
      ttsMeta = { narrationText: textClean, brandsRemoved: brandScan.removed, timing: NX_VOICE_TIMING };

      const voiceIdRaw = String(body.voiceId || body.voice || "").trim();
      const customVoiceId = String(body.customVoiceId || "").trim();
      const gender = String(body.gender || "male").toLowerCase();
      const engIdx = Number(body.engineIndex || 0);
      const reqSpeed = Number(body.speed || 1.18);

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
      const kokoroPlan = nxKokoroPlan(ttsLang, voiceIdRaw, gender);
      const kokoroVoice = kokoroPlan.voice;
      const wantsEconomicKokoro =
        body.economicTts === true ||
        String(body.ttsMode || "").toLowerCase() === "economic" ||
        /^kokoro/i.test(voiceIdRaw) || kokoroPlan.ownVoice;

      if (wantsEconomicKokoro && engIdx === 0 && !customVoiceId) {
        usedEndpoint = kokoroPlan.endpoint;
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          prompt: textClean,
          voice: kokoroVoice,
          speed: Math.min(1.35, Math.max(0.75, reqSpeed)),
        });
      } else if ((engIdx === 0 && isMiniMaxChoice) || (engIdx === 1 && !isMiniMaxChoice)) {
        usedEndpoint = "fal-ai/minimax/speech-02-hd";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          text: textClean,
          voice_setting: {
            voice_id: miniVoice,
            speed: Math.min(1.5, Math.max(0.7, reqSpeed * v86VoiceDirection(body).speedBias)),
            vol: 1,
            pitch: 0,
            emotion: v86VoiceDirection(body).emotion,
          },
          language_boost: nxLangCfg(body).boost,
        });
      } else if (engIdx === 0 || (engIdx === 1 && isMiniMaxChoice)) {
        usedEndpoint = "fal-ai/elevenlabs/tts/multilingual-v2";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          text: textClean,
          voice: elevenVoice,
          stability: v86VoiceDirection(body).stability,
          similarity_boost: v86VoiceDirection(body).similarity,
          style: v86VoiceDirection(body).style,
          speed: Math.min(1.2, Math.max(0.7, reqSpeed * v86VoiceDirection(body).speedBias)),
          ...(ttsLang !== "pt" ? { language_code: ttsLang } : {}),
        });
      } else {
        usedEndpoint = kokoroPlan.endpoint;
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
        language: nxLangCfg(body).asr,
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
      const isBal = isFalBalanceExhausted(upstream?.data) || isFalBalanceExhausted(errMsg);
      // Ambiguous TTS submission might have reached the provider. Do not falsely promise a refund.
      const uncertainVoice = action === "submit_tts" && (!upstream || [408,429,500,502,503,504].includes(Number(upstream.status)));
      if (uncertainVoice) return jsonResponse({error:"Envio de voz sem confirmação do provedor. Consulte o histórico; nenhuma repetição automática.",code:"VOICE_SUBMISSION_UNCERTAIN",refundPendingReview:true},502);
      if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, errMsg);
      const upStatus = Number(upstream?.status || 0);
      const outStatus = isBal ? 503 : (upStatus >= 400 && upStatus < 500 && ![401, 402, 403, 429].includes(upStatus) ? 422 : 502);
      return jsonResponse({
        error: `${errMsg} [HTTP ${upStatus}]`,
        ...(clipMeta ? { debug: { engineAttempts: clipMeta.engineAttempts, klingDebug: clipMeta.klingDebug || null, pipeline: clipMeta.pipeline } } : {}),
        
        ...(typeof debit.newBalance === "number" ? { credits: debit.newBalance + creditCost } : {}),
        refunded: creditCost > 0,
      }, outStatus);
    }

    const upData = upstream.data || {};
    const statusUrl =
      normalizeFalQueueUrl(upData.status_url || upData.statusUrl) ||
      buildQueueUrlFromRequestId(usedEndpoint, upData.request_id || upData.requestId);

    const responseUrl =
      normalizeFalQueueUrl(upData.response_url || upData.responseUrl) ||
      (statusUrl ? statusUrl.replace(/\/status\/?$/, "") : "");

    const directMedia = extractMediaUrls(upData);
    // v49: token do plano seguro viaja no statusUrl (o frontend o devolve em cada poll)
    const statusUrlOut = await nxOwnedQueueUrl(env,user.id,statusUrl);

    const regenTokenOut = action === "submit_clip" ? await signRegenToken(env, user.id, regenKey) : "";
    return jsonResponse({
      ...upData,
      ...(regenTokenOut ? { regenToken: regenTokenOut, regenKey } : {}),
      engine: usedEndpoint,
      statusUrl: statusUrlOut,
      status_url: statusUrlOut,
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