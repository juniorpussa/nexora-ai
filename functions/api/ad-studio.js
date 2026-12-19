// NEXORA AD STUDIO (modo publicitário com texto incorporado pelo modelo). Rota NOVA e independente do núcleo.
// O núcleo cinematográfico V8 (nexora-cinematic-core/) NÃO é alterado: aqui apenas lemos helpers do motor
// (tamanhos, custo, regra de bloqueio) e reutilizamos o MESMO modelo e a MESMA chamada de edição de imagem.
//
// Ações:
//   plan     GRATUITA. Valida textos, CTA e destino, devolve o prompt que seria enviado e o custo previsto.
//            Não chama o fornecedor e não grava no livro-razão.
//   generate PAGA. Exige AD_STUDIO_ENABLED=1, header x-nx-intent: user (senão 412), usuário autenticado,
//            foto de referência do produto e reserva de orçamento no livro-razão ANTES do envio.
//
// Travas: AD_STUDIO_ENABLED=1 (padrão DESLIGADO → 403) • x-nx-intent: user em generate (412) •
// STUDIO_USD_BUDGET obrigatório (fail-closed) • textos reproduzidos exatamente (validados antes da cobrança).
import S from "../../nexora-cinematic-core/v8/studio-engine.js";
import { headlineBlock, validateSelection, resolveTypography } from "../../anuncio/typo-library.js";

const OPENAI_EDITS_URL = "https://api.openai.com/v1/images/edits";
// Mesmo modelo homologado do núcleo V8 (não verificado em /v1/models: confirmar antes da 1ª geração paga).
const DEFAULT_MODEL = "gpt-image-2.6-sunburst";
const MAX_IMG_BYTES = 8 * 1024 * 1024;
const MAX_OUT_BYTES = 14 * 1024 * 1024;
const DATA_RX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY_RX = /^[a-zA-Z0-9_-]{8,64}$/;

// Espelho de anuncio/nx-ad-engine.js (BANNED e SPELL). Um teste gratuito confere que as listas são iguais.
const BANNED = [
  /[úu]ltim[ao]s?\s+(unidades|pe[cç]as|dias|vagas)/i, /s[óo]\s+hoje/i, /promo[cç][ãa]o/i, /desconto/i, /oferta\s+(imperd[ií]vel|rel[âa]mpago)/i,
  /depoimento/i, /cliente\s+(diz|disse|aprovou)/i, /melhor\s+do\s+mundo/i, /\bnúmero\s+1\b/i, /\b100\s?%/i, /resultado\s+garantido/i, /\bcura\b/i, /milagr/i,
  /link\s+(da\s+bio|abaixo|na\s+bio)/i, /carrinho/i
];
const CLAIM_WORDS = [/artesanal|artesanais|artesanato/i, /feito\s+[àa]\s+m[ãa]o/i, /exclusiv/i, /conforto/i, /original/i, /importado/i, /premium/i];
const SPELL = [/\bvoce\b/i, /\bsao\b/i, /\bnao\b/i, /\bja\b/i, /\bate\b(?!\s+(o|a)\b)/i, /\bcoleçao\b/i, /\bvc\b/i];
const CTA_BANK = {
  whatsapp: ["Chame no WhatsApp", "Peça o seu agora pelo WhatsApp"],
  loja: ["Garanta o seu agora", "Quero o meu"],
  link: ["Garanta o seu agora", "Descubra agora"],
  perfil: ["Saiba mais no perfil", "Descubra no perfil"],
  tiktok_shop: ["Clique na sacolinha aqui embaixo"]
};
const DIRECTION = {
  moda: "Summer swimwear advertisement with premium social-media typography: the headline is set in heavy uppercase condensed sans on a painterly deep-red brush-stroke banner, the key word filled with a metallic gold gradient; a short accent phrase in a flowing white script; a thin gold swash underline beneath the headline; the call to action is a gold-rimmed deep-red pill with depth, soft light and a small chat or bag icon. Keep the palette warm and sunlit, harmonised with the beach light of the photograph. Do not add any phone number, price, badge or logo.",
  perfume: "Luxury fragrance campaign: deep, cinematic, sophisticated; elegant italic serif headline; metallic gold gradient typography and fine gold hairline accents.",
  acessorio: "Premium accessory campaign: sharp, editorial, refined; modern sans headline with a metallic silver or gold accent on key words; subtle brushed-metal texture.",
  eletronico: "Technology campaign: clean, futuristic, precise; geometric sans headline with a cyan glow on accent words.",
  ferramenta: "Professional tools campaign: bold, high-contrast, confident; heavy condensed sans headline with a strong accent colour bar.",
  beleza: "Beauty campaign: soft, luminous, elegant; expressive script or serif accent word combined with a clean sans; rose or champagne tones.",
  decoracao: "Interior lifestyle campaign: warm, inviting, editorial; refined serif headline; generous negative space.",
  alimento: "Food and drink campaign: appetising, warm, energetic; playful but premium headline typography with a bold accent colour.",
  generico: "Premium commercial campaign: clean editorial layout, strong headline hierarchy, one accent colour harmonised with the photograph."
};
const CATEGORY_RX = [
  ["moda", /biqu|roupa|vestid|camis|moda|praia|lingerie|blusa|saia|bermuda|short|conjunto/],
  ["perfume", /perfum|fragranc|colonia|essenc/],
  ["acessorio", /relogi|joia|bolsa|oculos|pulseira|anel|colar|acessori|carteira|brinco/],
  ["eletronico", /fone|celular|smart|carregador|tablet|notebook|eletron|caixa de som|camera|teclado|mouse/],
  ["ferramenta", /ferrament|furadeir|parafusad|serra|alicate|martelo|chave de|lixadeir/],
  ["beleza", /maquia|batom|creme|skin|cabelo|shampoo|hidratant|cosmet|serum|esmalte|pele/],
  ["decoracao", /vaso|luminari|decor|almofada|quadro|tapete|cortina|sousplat|espelho/],
  ["alimento", /cafe|chocolate|tempero|suplement|bebida|snack|alimento|doce|cha\b|biscoit/]
];

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const fail = (code, status, extra) => json({ ok: false, code, charged: 0, ...(extra || {}) }, status);
const clean = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const norm = (s) => clean(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const letters = (s) => norm(s).replace(/[^a-z]/g, "");
export async function onRequestOptions() { return new Response(null, { status: 204 }); }

async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u && UUID_RX.test(String(u.id || "")) ? u : null;
}

/* ───── livro-razão (mesma tabela do estúdio; reserva ANTES do envio) ───── */
const sbH = (env, extra) => ({ apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(extra || {}) });
function budgetCfg(env) {
  const cap = Number(env.STUDIO_USD_BUDGET), run = Number(env.STUDIO_USD_PER_RUN);
  return { capUsd: cap > 0 ? cap : 0, perRunUsd: run > 0 ? run : 0 };
}
async function ledgerRows(env) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger?select=id,user_id,run_id,status,usd_est,usd_actual&status=neq.void&limit=100000`, { headers: sbH(env), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw Object.assign(new Error("LEDGER_READ"), { code: "LEDGER_UNAVAILABLE" });
  return (await r.json().catch(() => [])) || [];
}
const spentOf = (rows) => rows.reduce((s, x) => s + Number(x.usd_actual ?? x.usd_est ?? 0), 0);
async function totals(env, uid, runId) {
  const rows = await ledgerRows(env);
  return { pool: spentOf(rows), run: spentOf(rows.filter((x) => x.user_id === uid && x.run_id === runId)) };
}
async function reserve(env, uid, { stepKey, runId, est, kind = "backdrop" }) {
  const cfg = budgetCfg(env);
  if (!cfg.capUsd) return { ok: false, code: "BUDGET_NOT_CONFIGURED", status: 402 };
  const t = await totals(env, uid, runId);
  const dec = S.budgetDecision({ capUsd: cfg.capUsd, perRunUsd: cfg.perRunUsd, spentPoolUsd: t.pool, spentRunUsd: t.run, estUsd: est });
  if (!dec.ok) return { ok: false, code: dec.code, status: dec.status };
  const ins = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger`, {
    method: "POST", headers: sbH(env, { Prefer: "return=representation" }),
    body: JSON.stringify({ user_id: uid, run_id: runId, step_key: stepKey, kind, model: kind === "vision" ? SUGGEST_MODEL : DEFAULT_MODEL, usd_est: est, status: "reserved" }),
  });
  if (ins.status === 409) return { ok: false, code: "STEP_ALREADY_EXISTS", status: 409 };
  if (!ins.ok) return { ok: false, code: "LEDGER_WRITE", status: 503 };
  const row = ((await ins.json().catch(() => [])) || [])[0];
  const after = await totals(env, uid, runId).catch(() => null);
  if (!after || after.pool > cfg.capUsd + 1e-9 || (cfg.perRunUsd > 0 && after.run > cfg.perRunUsd + 1e-9)) {
    await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger?id=eq.${row.id}`, { method: "DELETE", headers: sbH(env) }).catch(() => {});
    return { ok: false, code: "BUDGET_CONCURRENT", status: 402 };
  }
  return { ok: true, rowId: row.id };
}
async function settle(env, rowId, status, usdActual) {
  const body = { status };
  if (Number.isFinite(usdActual)) body.usd_actual = usdActual;
  await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger?id=eq.${rowId}`, { method: "PATCH", headers: sbH(env), body: JSON.stringify(body) }).catch(() => {});
}

/* ───── validação dos textos (roda ANTES de qualquer cobrança) ───── */
function claimUnsupported(text, product) {
  const base = letters((product.productName || "") + " " + (product.benefits || []).join(" ") + " " + (product.niche || ""));
  const out = [];
  CLAIM_WORDS.forEach((rx) => {
    const m = clean(text).match(rx);
    if (m) {
      const key = letters(m[0]);
      let ok = base.indexOf(key.slice(0, Math.max(5, key.length - 2))) >= 0;
      if (key.indexOf("feitoamao") === 0 && base.indexOf("artesan") >= 0) ok = true;
      if (!ok) out.push(m[0]);
    }
  });
  return out;
}
function validateTexts({ product, copy, platform, destination, whatsapp }) {
  const issues = [];
  const texts = { headline: clean(copy.headline), complement: clean(copy.complement), cta: clean(copy.cta) };
  if (!texts.headline) issues.push({ layer: "headline", type: "vazio" });
  if (texts.headline.split(" ").length > 8) issues.push({ layer: "headline", type: "titulo_longo" });
  if (texts.headline.length > 70) issues.push({ layer: "headline", type: "titulo_longo_caracteres" });
  if (texts.complement.length > 110) issues.push({ layer: "complement", type: "complemento_longo" });
  if (texts.cta.length > 42) issues.push({ layer: "cta", type: "cta_longa" });
  if (!texts.cta) issues.push({ layer: "cta", type: "vazio" });
  Object.keys(texts).forEach((k) => {
    BANNED.forEach((rx) => { const m = texts[k].match(rx); if (m) issues.push({ layer: k, type: "proibido", detail: m[0] }); });
    SPELL.forEach((rx) => { const m = texts[k].match(rx); if (m) issues.push({ layer: k, type: "ortografia", detail: m[0] }); });
    if (S.claimIssues(texts[k]).length) issues.push({ layer: k, type: "alegacao_bloqueada", detail: S.claimIssues(texts[k])[0] });
    claimUnsupported(texts[k], product).forEach((c) => issues.push({ layer: k, type: "alegacao_nao_sustentada", detail: c }));
    if (/\d+([.,]\d+)?\s?(g|kg|mg|ml|l|cm|mm|w|v|gb|tb)\b/i.test(texts[k]) && k !== "cta") issues.push({ layer: k, type: "descricao_tecnica" });
    // Links e telefones nunca no texto da arte (o destino fica nos metadados; o número da CTA só é autorizado à parte)
    if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|br|net|org|io|me)\b/i.test(texts[k])) issues.push({ layer: k, type: "url_proibida" });
    if (k !== "cta" && /\(?\d{2}\)?\s?9?\d{4}-?\d{4}/.test(texts[k])) issues.push({ layer: k, type: "telefone_proibido" });
  });
  // "sacolinha" só existe no modo TikTok Shop (regra v7.5/v188): proibida nos demais destinos, em qualquer camada
  if (destination !== "tiktok_shop") Object.keys(texts).forEach((k) => { if (/sacolinha/i.test(texts[k])) issues.push({ layer: k, type: "sacolinha_fora_do_tiktok_shop" }); });
  if (destination === "tiktok_shop" && !["tiktok", "tiktok_shop"].includes(platform)) issues.push({ layer: "cta", type: "cta_incompativel", detail: "sacolinha só no TikTok Shop" });
  if (destination === "whatsapp" && !/^\d{12,13}$/.test(String(whatsapp || "").replace(/\D/g, ""))) issues.push({ layer: "cta", type: "cta_incompativel", detail: "WhatsApp sem número do cliente" });
  return { ok: issues.length === 0, issues, texts };
}

function categoryOf(product) {
  const t = norm((product.productName || "") + " " + (product.niche || "") + " " + (product.benefits || []).join(" "));
  for (const [id, rx] of CATEGORY_RX) if (rx.test(t)) return id;
  return "generico";
}

/* ───── prompt do modo publicitário (inglês para o layout; textos exatos em português) ───── */
function buildPrompt({ fmt, platform, product, texts, category, highlights, typo, logoName, layout }) {
  const hl = (highlights || []).slice(0, 2);
  // V2.1 (opt-in): composição por regiões. Sem layout="v21" o prompt aprovado fica idêntico.
  // V22: o texto superior (headline/subheadline) é desenhado pelo sistema (cta-overlay.js drawTop). A IA NÃO escreve texto.
  const isV22 = layout === "v22";
  const textLines = isV22 ? [] : [
    "TEXT (mandatory): reproduce these Brazilian Portuguese texts EXACTLY, character for character, with correct accents, spelling and punctuation. Do not add any other words.",
    `HEADLINE (largest, premium advertising typography): "${texts.headline}"`,
    `SUPPORTING TEXT (smaller, elegant, integrated): "${texts.complement}"`
  ];
  const zoneV22 = "COMPOSITION V22 (mandatory): TOP (0% to 30% of the height): only a decorative brush-stroke banner in the premium style, with NO letters, NO words, NO ornaments and NO text of any kind; the system writes the headline there afterwards. MIDDLE (30% to 75%): only the product and its photographic setting, fully free of any text or overlay. BOTTOM (77% to 100%): completely clear background, no button, no text, no logo. Keep the product fully unobstructed and centred.";
  const zoneBlock = isV22 ? zoneV22 : layout === "v21" ? "COMPOSITION V2.1 (mandatory): three regions. TOP (about 10% to 30% of the height): only the headline and at most one short supporting line, nothing else. MIDDLE (about 30% to 75%): only the product and its photographic setting; no text of any kind over or under the product. BOTTOM (about 77% to 100%): completely clear background, no button, no text, no logo; the call-to-action is added by the system afterwards. Keep 10% top and 15% bottom safety margins and at least 30% of the frame free of advertising text. Do not add any other words." : "";
  // V2.1: a CTA é desenhada de forma determinística pelo sistema (cta-overlay.js); a IA só faz o botão vazio.
  const ctaLine = (layout === "v21" || isV22)
    ? "CALL TO ACTION: none in this image. Keep the band from 77% to 100% of the height completely clear background: no button, no text, no logo, no object. The system adds the call-to-action on that band afterwards."
    : `CALL TO ACTION (premium button with depth, light and a fine border): "${texts.cta}"`;
  // Logotipo oficial enviado como 2ª referência (somente quando o cliente o incluiu; sem ele o prompt não muda)
  const logoBlock = logoName ? `LOGO (mandatory): the second reference image is the official ${logoName} logo. Incorporate it artistically into the call-to-action area as a small branded badge or icon. Keep its shape, proportions and official colours exactly; do not redraw, recolour, distort or add any text to the logo.` : "";
  // Bloco tipográfico SÓ entra quando o cliente escolheu estilo; sem ele o prompt aprovado fica idêntico.
  const typoBlock = typo ? headlineBlock(typo, highlights) : "";
  const hlLine = hl.length ? `Give visual emphasis (accent colour and heavier weight) to the words: ${hl.map((w) => `"${w}"`).join(", ")}.` : "";
  return [
    `Create one finished, professional social-media advertisement (${fmt}, ${platform || "social"} format) using the supplied product photograph as the only source of the product.`,
    "PRODUCT FIDELITY (mandatory): keep the product exactly as in the photograph: same shape, colours, materials, components and count. Do not redraw, duplicate, add, remove or distort any part, and do not invent logos, labels, prices, watermarks or any other text.",
    `ART DIRECTION: ${DIRECTION[category] || DIRECTION.generico} Harmonise the lighting, colour palette and contrast of the typography with the photograph. Commercial quality, sharp and clean.`,
    ...textLines,
    ctaLine,
    hlLine,
    `PLACEMENT: put the texts only in free areas. Never cover any person's face, the product, its labels, markings or important details. Respect the platform safe areas: keep the headline and CTA away from the top 14% and bottom 27% of the frame.`,
    `Product context for the copy, not to be printed: ${clean(product.productName)}; ${(product.benefits || []).join("; ")}.`,
    zoneBlock,
    logoBlock,
    typoBlock
  ].filter(Boolean).join("\n");
}

/* ───── tamanho e custo (reaproveita a tabela do motor; reserva conservadora) ───── */
function sizeFor(fmt) {
  if (!S.AD_SIZES || !S.AD_SIZES[fmt]) return null;
  return S.adRequestSize(fmt);
}

function dataUrlToBlob(dataUrl) {
  const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(String(dataUrl));
  const bin = atob(m[2]); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: m[1] });
}

function parseBody(body) {
  const fmt = String(body.fmt || "9:16");
  const platform = String(body.platform || "instagram");
  const destination = String(body.destination || "loja");
  const product = {
    productName: clean(body.productName).slice(0, 80),
    benefits: (Array.isArray(body.benefits) ? body.benefits : []).map(clean).filter(Boolean).slice(0, 6),
    niche: clean(body.niche).slice(0, 80), audience: clean(body.audience).slice(0, 80)
  };
  const copy = body.copy && typeof body.copy === "object" ? body.copy : {};
  // Logotipo oficial (PNG, até 1 MB, 1 unidade). Qualquer outro formato ou tamanho é descartado.
  const logos = (Array.isArray(body.logos) ? body.logos : []).slice(0, 1)
    .filter((l) => l && typeof l.dataUrl === "string" && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(l.dataUrl) && l.dataUrl.length * 0.75 <= 1024 * 1024)
    .map((l) => ({ name: clean(l.name).slice(0, 40) || "da plataforma", dataUrl: l.dataUrl }));
  const typography =body.typography && typeof body.typography === "object"
    ? { typeface: clean(body.typography.typeface), finish: clean(body.typography.finish), direction: clean(body.typography.direction) }
    : null;
  return { logos, typography, fmt, platform, destination, product, copy, whatsapp: String(body.whatsapp || ""), highlights:(Array.isArray(body.highlights) ? body.highlights : []).map((w) => clean(w).slice(0, 40)).filter(Boolean).slice(0, 2), stepKey: String(body.stepKey || ""), runId: String(body.runId || ""), ref: body.refDataUrl, layout: ["v21", "v22"].includes(body.layout) ? body.layout : "" };
}

/* ───── sugestão de textos por IA (modelo de linguagem do projeto via OpenRouter) ─────
   Custa dinheiro: exige x-nx-intent: user, chave do OpenRouter, orçamento reservado ANTES da chamada (tipo "vision").
   Nunca gera imagem. Cada sugestão passa pelas MESMAS regras de validateTexts; as reprovadas são descartadas. */
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
// Modelo de texto/visão: validado no catálogo do OpenRouter (entrada texto+imagem, saída texto) ANTES de qualquer reserva.
const TEXT_MODEL = "google/gemini-3.1-flash-lite";
const SUGGEST_MODEL = TEXT_MODEL;
const VERIFY_MODEL = TEXT_MODEL;
const SUGGEST_USD_EST = 0.01;
const MODEL_TTL_MS = 10 * 60 * 1000;
let MODEL_CACHE = { at: 0, catalog: null, openai: null, openaiAt: 0 };
// Só para testes: limpa o cache de validação de modelos.
export function _resetModelCache() { MODEL_CACHE = { at: 0, catalog: null, openai: null, openaiAt: 0 }; }
const providerMsg = (t) => String(t || "").replace(/sk-[A-Za-z0-9_-]+/g, "[oculto]").replace(/eyJ[A-Za-z0-9._-]+/g, "[oculto]").slice(0, 300);

// Validação GRATUITA dos modelos configurados (catálogo público do OpenRouter e lista de modelos da OpenAI).
// Fail-closed: se não der para confirmar, a chamada paga NÃO acontece.
async function openRouterCatalog() {
  if (MODEL_CACHE.catalog && Date.now() - MODEL_CACHE.at < MODEL_TTL_MS) return MODEL_CACHE.catalog;
  const r = await fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!r || !r.ok) return null;
  const j = await r.json().catch(() => null);
  if (!j || !Array.isArray(j.data)) return null;
  MODEL_CACHE.catalog = new Map(j.data.map((m) => [m.id, m])); MODEL_CACHE.at = Date.now();
  return MODEL_CACHE.catalog;
}
async function checkTextModel(id, needImage) {
  const cat = await openRouterCatalog();
  if (!cat) return { id, ok: false, code: "CATALOGO_INDISPONIVEL" };
  const m = cat.get(id);
  if (!m) return { id, ok: false, code: "MODELO_INEXISTENTE" };
  const arch = m.architecture || {}, inp = arch.input_modalities || [], out = arch.output_modalities || [];
  if (!inp.includes("text") || !out.includes("text") || (needImage && !inp.includes("image"))) return { id, ok: false, code: "MODELO_INCOMPATIVEL" };
  return { id, ok: true };
}
async function checkImageModel(env) {
  const id = DEFAULT_MODEL;
  if (!env.OPENAI_API_KEY) return { id, ok: false, code: "OPENAI_NAO_CONFIGURADO" };
  if (MODEL_CACHE.openai && Date.now() - MODEL_CACHE.openaiAt < MODEL_TTL_MS) return MODEL_CACHE.openai;
  const r = await fetch(`https://api.openai.com/v1/models/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, signal: AbortSignal.timeout(8000) }).catch(() => null);
  let res;
  if (!r) res = { id, ok: false, code: "MODELO_NAO_VERIFICADO" };
  else if (r.status === 404) res = { id, ok: false, code: "MODELO_INEXISTENTE" };
  else if (!r.ok) res = { id, ok: false, code: "MODELO_NAO_VERIFICADO", providerStatus: r.status };
  else res = { id, ok: true };
  if (res.ok) { MODEL_CACHE.openai = res; MODEL_CACHE.openaiAt = Date.now(); }
  return res;
}
// Diagnóstico gratuito (GET): status dos modelos configurados. Não expõe chaves.
export async function onRequestGet({ env }) {
  return json({ ok: true, modelos: { texto: await checkTextModel(TEXT_MODEL, true), imagem: await checkImageModel(env) } });
}
// Liberação: falha com resposta HTTP do provedor = nenhuma cobrança ⇒ reserva liberada (usd_actual 0).
// Timeout/resposta ilegível = faturamento desconhecido ⇒ a reserva fica contabilizada (conservador).
const released = (r) => !!r && !r.ok;
const ANGLES = ["dor resolvida na hora", "desejo e presença", "praticidade no dia a dia", "sofisticação acessível", "sensação e memória", "diferencial real do produto", "autoconfiança ao usar", "presente que surpreende"];

function parseSuggestions(content) {
  try {
    const raw = String(content).replace(/```(?:json)?/gi, "");
    const ini = raw.indexOf("{"), fim = raw.lastIndexOf("}");
    if (ini < 0 || fim <= ini) return [];
    const obj = JSON.parse(raw.slice(ini, fim + 1));
    const lista = Array.isArray(obj.sugestoes) ? obj.sugestoes : [];
    return lista.filter((s) => s && typeof s === "object").map((s) => ({ headline: String(s.headline || ""), complement: String(s.complement || ""), cta: String(s.cta || "") }));
  } catch (_) { return []; }
}

async function handleSuggest(env, request, uid, p, body) {
  if (String(request.headers.get("x-nx-intent") || "") !== "user") return fail("PAID_NOT_AUTHORIZED", 412);
  if (!env.OPENROUTER_API_KEY) return fail("TEXTO_IA_NAO_CONFIGURADO", 503);
  if (!KEY_RX.test(p.stepKey) || !KEY_RX.test(p.runId)) return fail("CHAVE_INVALIDA", 400);
  const avoid = (Array.isArray(body.avoid) ? body.avoid : []).map((x) => clean(x).slice(0, 80)).filter(Boolean).slice(0, 12);
  const angle = clean(body.angle).slice(0, 60) || ANGLES[Math.floor(Math.random() * ANGLES.length)];
  const category = categoryOf(p.product);
  const mt = await checkTextModel(SUGGEST_MODEL, false);
  if (!mt.ok) return fail(mt.code, 503, { modelo: mt.id }); // nada reservado, nada cobrado
  const rsv = await reserve(env, uid.id, { stepKey: p.stepKey, runId: p.runId, est: SUGGEST_USD_EST, kind: "vision" });
  if (!rsv.ok) return fail(rsv.code, rsv.status);
  const system = [
    "Você é diretor de redação publicitária brasileiro. Escreva textos de anúncio em português do Brasil: claros, persuasivos, verdadeiros.",
    "Use APENAS as informações fornecidas (produto, benefícios, nicho). Nunca invente desconto, oferta, escassez, depoimento, prêmio, número, garantia, preço, telefone ou link.",
    "Proibido: 'artesanal', 'original', 'premium', 'exclusivo', 'importado', 'melhor do mundo', 'cura', 'milagre', 'carrinho', 'link na bio'.",
    "Cada conjunto deve usar argumento e abordagem diferentes dos títulos a evitar.",
    "Limites: headline até 6 palavras em CAIXA ALTA; complement até 110 caracteres; cta até 42 caracteres.",
    "A palavra 'sacolinha' só pode aparecer se o destino for tiktok_shop, e então a CTA deve ser exatamente 'Clique na sacolinha aqui embaixo'.",
    'Responda SOMENTE com JSON válido, sem texto fora dele: {"sugestoes":[{"headline":"...","complement":"...","cta":"..."},{...},{...}]}'
  ].join("\n");
  const user = JSON.stringify({
    produto: p.product.productName, beneficios: p.product.benefits, nicho: p.product.niche, categoria: category,
    plataforma: p.platform, destino: p.destination, angulo_desejado: angle, titulos_a_evitar: avoid
  });
  let r, data;
  try {
    r = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: SUGGEST_MODEL, temperature: 0.9, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
      signal: AbortSignal.timeout(60000),
    });
    data = await r.json().catch(() => ({}));
  } catch (_) { await settle(env, rsv.rowId, "failed"); return fail("TEXTO_IA_TIMEOUT", 504, { charged: SUGGEST_USD_EST, chargedKind: "desconhecido" }); }
  const content = data?.choices?.[0]?.message?.content;
  if (released(r)) { await settle(env, rsv.rowId, "failed", 0); return fail("TEXTO_IA_FALHOU", 502, { providerStatus: r.status, providerMessage: providerMsg(data?.error?.message), charged: 0, chargedKind: "liberado" }); }
  if (typeof content !== "string") { await settle(env, rsv.rowId, "failed"); return fail("TEXTO_IA_FALHOU", 502, { providerStatus: r.status, charged: SUGGEST_USD_EST, chargedKind: "desconhecido" }); }
  const realCost = Number(data?.usage?.cost);
  const usd = Number.isFinite(realCost) && realCost >= 0 ? realCost : SUGGEST_USD_EST;
  await settle(env, rsv.rowId, "done", usd);
  const lista = parseSuggestions(content);
  const evitar = new Set(avoid.map(norm));
  const validas = [];
  for (const s of lista) {
    const vv = validateTexts({ product: p.product, copy: s, platform: p.platform, destination: p.destination, whatsapp: p.whatsapp });
    if (vv.ok && !evitar.has(norm(vv.texts.headline))) validas.push({ headline: vv.texts.headline, complement: vv.texts.complement, cta: vv.texts.cta });
  }
  if (!validas.length) return fail("SUGESTAO_INVALIDA", 502, { charged: usd, descartadas: lista.length });
  return json({ ok: true, action: "suggest", charged: usd, chargedKind: Number.isFinite(realCost) ? "real" : "estimado", model: SUGGEST_MODEL, angle, category, sugestoes: validas.slice(0, 3), descartadas: lista.length - validas.length });
}

/* ───── validação de texto renderizado por IA (visão). AUTORIZADA e PAGA: intent do usuário + orçamento.
   Não altera a imagem. Resultado consultivo: campo "divergente" ⇒ DIVERGENCIA; "ilegivel" ⇒ INCONCLUSIVO. */
const VERIFY_USD_EST = 0.02;
const FIELD_STATUS = ["ok", "divergente", "ilegivel"];
async function handleVerify(env, request, uid, body) {
  if (String(request.headers.get("x-nx-intent") || "") !== "user") return fail("PAID_NOT_AUTHORIZED", 412);
  if (!env.OPENROUTER_API_KEY) return fail("VERIFICACAO_IA_NAO_CONFIGURADA", 503);
  const stepKey = String(body.stepKey || ""), runId = String(body.runId || "");
  if (!KEY_RX.test(stepKey) || !KEY_RX.test(runId)) return fail("CHAVE_INVALIDA", 400);
  const img = body.imageDataUrl;
  if (typeof img !== "string" || !DATA_RX.test(img)) return fail("IMAGEM_INVALIDA", 400);
  if (img.length * 0.75 > MAX_OUT_BYTES) return fail("IMAGEM_GRANDE", 400);
  const esperado = {
    headline: clean(body.copy && body.copy.headline), complement: clean(body.copy && body.copy.complement), cta: clean(body.copy && body.copy.cta)
  };
  const mv = await checkTextModel(VERIFY_MODEL, true);
  if (!mv.ok) return fail(mv.code, 503, { modelo: mv.id }); // nada reservado, nada cobrado
  const rsv = await reserve(env, uid.id, { stepKey, runId, est: VERIFY_USD_EST, kind: "vision" });
  if (!rsv.ok) return fail(rsv.code, rsv.status);
  const system = [
    "Você verifica textos já renderizados numa imagem publicitária, em português do Brasil.",
    "Compare cada campo com o texto esperado (acentos e pontuação incluídos).",
    'Responda SOMENTE JSON: {"headline":"ok|divergente|ilegivel","complement":"ok|divergente|ilegivel","cta":"ok|divergente|ilegivel","erros":["descrição curta"]}.',
    "Use 'divergente' para palavra trocada, ausente ou com erro ortográfico; 'ilegivel' quando não der para ler com segurança. Nunca invente leitura."
  ].join("\n");
  let r, data;
  try {
    r = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: VERIFY_MODEL, temperature: 0, messages: [
        { role: "system", content: system },
        { role: "user", content: [{ type: "text", text: "Textos esperados: " + JSON.stringify(esperado) }, { type: "image_url", image_url: { url: img } }] }
      ] }),
      signal: AbortSignal.timeout(90000),
    });
    data = await r.json().catch(() => ({}));
  } catch (_) { await settle(env, rsv.rowId, "failed"); return fail("VERIFICACAO_TIMEOUT", 504, { charged: VERIFY_USD_EST, chargedKind: "desconhecido" }); }
  const content = data?.choices?.[0]?.message?.content;
  if (released(r)) { await settle(env, rsv.rowId, "failed", 0); return fail("VERIFICACAO_FALHOU", 502, { providerStatus: r.status, providerMessage: providerMsg(data?.error?.message), charged: 0, chargedKind: "liberado" }); }
  if (typeof content !== "string") { await settle(env, rsv.rowId, "failed"); return fail("VERIFICACAO_FALHOU", 502, { providerStatus: r.status, charged: VERIFY_USD_EST, chargedKind: "desconhecido" }); }
  const realCost = Number(data?.usage?.cost);
  const usd = Number.isFinite(realCost) && realCost >= 0 ? realCost : VERIFY_USD_EST;
  await settle(env, rsv.rowId, "done", usd);
  let obj = null;
  try { const raw = String(content).replace(/```(?:json)?/gi, ""); obj = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)); } catch (_) {}
  if (!obj) return json({ ok: true, action: "verify", resultado: "INCONCLUSIVO", campos: {}, erros: ["resposta da verificação ilegível"], charged: usd });
  const campos = {};
  for (const k of ["headline", "complement", "cta"]) campos[k] = FIELD_STATUS.includes(obj[k]) ? obj[k] : "ilegivel";
  const vals = Object.values(campos);
  const resultado = vals.includes("divergente") ? "DIVERGENCIA" : vals.includes("ilegivel") ? "INCONCLUSIVO" : "APROVADO_IA";
  return json({ ok: true, action: "verify", resultado, campos, erros: Array.isArray(obj.erros) ? obj.erros.slice(0, 6).map((x) => String(x).slice(0, 160)) : [], charged: usd, chargedKind: Number.isFinite(realCost) ? "real" : "estimado" });
}

/* ───── MODO COMPLEMENTAR "somente cenário" (V28) ─────
   Isolado do fluxo de anúncio: não recebe textos nem logotipo, não usa o prompt de anúncio.
   Edita a foto com MÁSCARA (área transparente = a IA regenera): remove produto, textos e CTA antigos e
   reconstrói a superfície limpa. dryRun=true é gratuito: valida tudo e NÃO reserva nem chama o provedor.
   Cobrança: mesma reserva/liquidação da geração (S.adUsd()), antes da chamada, com x-nx-intent: user. */
const SCENERY_PROMPT = "Edit this photograph. The transparent area must be regenerated as a clean, seamless continuation of the same background: the same deep red wall, the same soft light and the same pale marble surface, with identical colours, texture, perspective and lighting. Remove completely the perfume bottle that stood there and remove any text, letters, words, logos, buttons, pill shapes, brush strokes or graphic elements. Do not add any object, product, person, text, logo or label. Keep everything outside the transparent area exactly unchanged.";
const SCENERY_SIZES = { "1024x1536": true, "1024x1024": true, "1536x1024": true };
function pngSize(dataUrl) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+\/=]+)$/.exec(String(dataUrl || ""));
  if (!m) return null;
  const head = atob(m[1].slice(0, 64));
  if (head.charCodeAt(0) !== 0x89 || head.slice(12, 16) !== "IHDR") return null;
  const u = (i) => (head.charCodeAt(i) << 24 | head.charCodeAt(i + 1) << 16 | head.charCodeAt(i + 2) << 8 | head.charCodeAt(i + 3)) >>> 0;
  return { w: u(16), h: u(20), bytes: m[1].length * 0.75 };
}
async function handleScenery(env, request, uid, body) {
  const size = String(body.size || "");
  if (!SCENERY_SIZES[size]) return fail("TAMANHO_INVALIDO", 400);
  const [W, H] = size.split("x").map(Number);
  const ref = pngSize(body.refDataUrl), mask = pngSize(body.maskDataUrl);
  if (!ref || !mask) return fail("IMAGEM_INVALIDA", 400);
  if (ref.w !== W || ref.h !== H || mask.w !== W || mask.h !== H) return fail("DIMENSAO_DIFERENTE", 400, { esperado: size });
  if (ref.bytes > MAX_IMG_BYTES || mask.bytes > MAX_IMG_BYTES) return fail("IMAGEM_GRANDE", 400);
  const est = S.adUsd();
  const checks = { tamanhoOk: true, modeloCatalogo: null, reservaEstimada: est };
  if (body.dryRun === true) {
    const mi = await checkImageModel(env).catch(() => ({ ok: false, code: "MODELO_NAO_VERIFICADO", id: DEFAULT_MODEL }));
    checks.modeloCatalogo = mi.ok ? "ok" : mi.code;
    return json({ ok: true, dryRun: true, charged: 0, size, est, prompt: SCENERY_PROMPT, checks });
  }
  if (String(request.headers.get("x-nx-intent") || "") !== "user") return fail("PAID_NOT_AUTHORIZED", 412);
  if (!env.OPENAI_API_KEY) return fail("OPENAI_NAO_CONFIGURADO", 503);
  const stepKey = String(body.stepKey || ""), runId = String(body.runId || "");
  if (!KEY_RX.test(stepKey) || !KEY_RX.test(runId)) return fail("CHAVE_INVALIDA", 400);
  const mi = await checkImageModel(env);
  if (!mi.ok) return fail(mi.code, 503, { modelo: mi.id });
  const rsv = await reserve(env, uid.id, { stepKey, runId, est, kind: "backdrop" });
  if (!rsv.ok) return fail(rsv.code, rsv.status);
  const form = new FormData();
  form.append("model", DEFAULT_MODEL); form.append("prompt", SCENERY_PROMPT); form.append("size", size); form.append("n", "1");
  form.append("image", dataUrlToBlob(body.refDataUrl), "cena.png");
  form.append("mask", dataUrlToBlob(body.maskDataUrl), "mascara.png");
  let r, data;
  try {
    r = await fetch(OPENAI_EDITS_URL, { method: "POST", headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: form, signal: AbortSignal.timeout(180000) });
    data = await r.json().catch(() => ({}));
  } catch (_) { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_TIMEOUT", 504, { charged: est, chargedKind: "desconhecido" }); }
  const b64 = data?.data?.[0]?.b64_json;
  if (released(r)) {
    await settle(env, rsv.rowId, "failed", 0);
    return fail("PROVEDOR_FALHOU", 502, { providerStatus: r.status, providerMessage: providerMsg(data?.error?.message), charged: 0, chargedKind: "liberado" });
  }
  if (typeof b64 !== "string" || !b64) {
    await settle(env, rsv.rowId, "failed");
    return fail("PROVEDOR_FALHOU", 502, { providerStatus: r.status, providerMessage: providerMsg(data?.error?.message), charged: est, chargedKind: "desconhecido" });
  }
  if (b64.length * 0.75 > MAX_OUT_BYTES) { await settle(env, rsv.rowId, "failed"); return fail("SAIDA_INVALIDA", 502, { charged: est }); }
  const real = S.adCostFromUsage(data.usage);
  const usd = real !== null ? real : est;
  await settle(env, rsv.rowId, "done", usd);
  return json({ ok: true, action: "scenery", charged: usd, chargedKind: real !== null ? "real" : "estimado", model: DEFAULT_MODEL, size, imageDataUrl: `data:image/png;base64,${b64}` });
}

export async function onRequestPost({ request, env }) {
  if (env.AD_STUDIO_ENABLED !== "1") return fail("AD_STUDIO_DISABLED", 403);
  let body;
  try { body = await request.json(); } catch (_) { return fail("JSON_INVALIDO", 400); }
  if (body.action === "scenery") { const uidS = await authUser(env, request); if (!uidS) return fail("NAO_AUTENTICADO", 401); return handleScenery(env, request, uidS, body); }
  const action = body.action === "generate" ? "generate" : body.action === "suggest" ? "suggest" : body.action === "verify" ? "verify" : "plan";
  if (action === "verify") { const uidV = await authUser(env, request); if (!uidV) return fail("NAO_AUTENTICADO", 401); return handleVerify(env, request, uidV, body); }
  const uid = await authUser(env, request);
  if (!uid) return fail("NAO_AUTENTICADO", 401);
  const p = parseBody(body);
  if (action === "suggest") return handleSuggest(env, request, uid, p, body);
  if (!S.AD_SIZES[p.fmt]) return fail("FORMATO_INVALIDO", 400);
  const v = validateTexts({ product: p.product, copy: p.copy, platform: p.platform, destination: p.destination, whatsapp: p.whatsapp });
  // Tipografia: opcional. Se enviada, precisa existir na biblioteca (senão recusa antes de qualquer cobrança).
  if (p.typography && !validateSelection(p.typography)) return fail("TIPOGRAFIA_INVALIDA", 400);
  const typo = p.typography ? resolveTypography(p.typography) : null;
  const category = categoryOf(p.product);
  // V2.1: o logotipo e o botão são desenhados pelo sistema (cta-overlay.js); a IA NÃO recebe o logotipo.
  const logosModel = (p.layout === "v21" || p.layout === "v22") ? [] : p.logos;
  const prompt = buildPrompt({ fmt: p.fmt, platform: p.platform, product: p.product, texts: v.texts, category, highlights: p.highlights, typo: p.typography, logoName: logosModel[0] ? logosModel[0].name : "", layout: p.layout });
  const size = sizeFor(p.fmt);
  const est = S.adUsd();

  if (action === "plan") {
    return json({ ok: true, charged: 0, action: "plan", category, validation: v, prompt, typography: typo ? { typeface: typo.typeface.nome, finish: typo.finish.nome, direction: typo.direction.nome } : null, size: size ? size.req : null, estimateUsd: est, model: DEFAULT_MODEL, note: "Verificação gratuita: nada foi enviado ao modelo nem cobrado." });
  }

  // ── geração PAGA ──
  if (String(request.headers.get("x-nx-intent") || "") !== "user") return fail("PAID_NOT_AUTHORIZED", 412);
  if (!v.ok) return fail("TEXTO_REPROVADO", 400, { validation: v });
  if (!KEY_RX.test(p.stepKey) || !KEY_RX.test(p.runId)) return fail("CHAVE_INVALIDA", 400);
  if (!env.OPENAI_API_KEY) return fail("OPENAI_NAO_CONFIGURADO", 503);
  if (!size) return fail("FORMATO_INVALIDO", 400);
  if (typeof p.ref !== "string" || !DATA_RX.test(p.ref)) return fail("REF_INVALIDA", 400);
  if (p.ref.length * 0.75 > MAX_IMG_BYTES) return fail("REF_GRANDE", 400);
  const mi = await checkImageModel(env);
  if (!mi.ok) return fail(mi.code, 503, { modelo: mi.id }); // nada reservado, nada cobrado

  const rsv = await reserve(env, uid.id, { stepKey: p.stepKey, runId: p.runId, est });
  if (!rsv.ok) return fail(rsv.code, rsv.status);
  const form = new FormData();
  form.append("model", DEFAULT_MODEL); form.append("prompt", prompt); form.append("size", size.req); form.append("n", "1");
  if (logosModel.length) {
    // 2 referências: produto + logotipo oficial (sintaxe image[] validada no real: a rodada v8 com logotipo gerou o logo na CTA)
    form.append("image[]", dataUrlToBlob(p.ref), "produto.png");
    form.append("image[]", dataUrlToBlob(logosModel[0].dataUrl), "logotipo.png");
  } else {
    form.append("image", dataUrlToBlob(p.ref), "produto.png");
  }
  let r, data;
  try {
    r = await fetch(OPENAI_EDITS_URL, { method: "POST", headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: form, signal: AbortSignal.timeout(180000) });
    data = await r.json().catch(() => ({}));
  } catch (_) { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_TIMEOUT", 504, { charged: est, chargedKind: "desconhecido" }); }
  const b64 = data?.data?.[0]?.b64_json;
  if (released(r)) {
    // Resposta HTTP de erro do provedor: nenhuma imagem cobrada ⇒ reserva liberada.
    await settle(env, rsv.rowId, "failed", 0);
    return fail("PROVEDOR_FALHOU", 502, { providerStatus: r.status, providerMessage: providerMsg(data?.error?.message), charged: 0, chargedKind: "liberado" });
  }
  if (typeof b64 !== "string" || !b64) {
    await settle(env, rsv.rowId, "failed");
    return fail("PROVEDOR_FALHOU", 502, { providerStatus: r.status, providerMessage: providerMsg(data?.error?.message), charged: est, chargedKind: "desconhecido" });
  }
  if (b64.length * 0.75 > MAX_OUT_BYTES) { await settle(env, rsv.rowId, "failed"); return fail("SAIDA_INVALIDA", 502, { charged: est }); }
  const real = S.adCostFromUsage(data.usage);
  const usd = real !== null ? real : est;
  await settle(env, rsv.rowId, "done", usd);
  return json({
    ok: true, action: "generate", charged: usd, chargedKind: real !== null ? "real" : "estimado", model: DEFAULT_MODEL, category,
    requested: { size: size.req, crop: size.crop }, texts: v.texts, prompt,
    imageDataUrl: `data:image/png;base64,${b64}`
  });
}

