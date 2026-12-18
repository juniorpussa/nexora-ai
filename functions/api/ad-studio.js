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
async function reserve(env, uid, { stepKey, runId, est }) {
  const cfg = budgetCfg(env);
  if (!cfg.capUsd) return { ok: false, code: "BUDGET_NOT_CONFIGURED", status: 402 };
  const t = await totals(env, uid, runId);
  const dec = S.budgetDecision({ capUsd: cfg.capUsd, perRunUsd: cfg.perRunUsd, spentPoolUsd: t.pool, spentRunUsd: t.run, estUsd: est });
  if (!dec.ok) return { ok: false, code: dec.code, status: dec.status };
  const ins = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger`, {
    method: "POST", headers: sbH(env, { Prefer: "return=representation" }),
    body: JSON.stringify({ user_id: uid, run_id: runId, step_key: stepKey, kind: "backdrop", model: DEFAULT_MODEL, usd_est: est, status: "reserved" }),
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
  });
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
function buildPrompt({ fmt, platform, product, texts, category, highlights, typo }) {
  const hl = (highlights || []).slice(0, 2);
  // Bloco tipográfico SÓ entra quando o cliente escolheu estilo; sem ele o prompt aprovado fica idêntico.
  const typoBlock = typo ? headlineBlock(typo, highlights) : "";
  const hlLine = hl.length ? `Give visual emphasis (accent colour and heavier weight) to the words: ${hl.map((w) => `"${w}"`).join(", ")}.` : "";
  return [
    `Create one finished, professional social-media advertisement (${fmt}, ${platform || "social"} format) using the supplied product photograph as the only source of the product.`,
    "PRODUCT FIDELITY (mandatory): keep the product exactly as in the photograph: same shape, colours, materials, components and count. Do not redraw, duplicate, add, remove or distort any part, and do not invent logos, labels, prices, watermarks or any other text.",
    `ART DIRECTION: ${DIRECTION[category] || DIRECTION.generico} Harmonise the lighting, colour palette and contrast of the typography with the photograph. Commercial quality, sharp and clean.`,
    "TEXT (mandatory): reproduce these Brazilian Portuguese texts EXACTLY, character for character, with correct accents, spelling and punctuation. Do not add any other words.",
    `HEADLINE (largest, premium advertising typography): "${texts.headline}"`,
    `SUPPORTING TEXT (smaller, elegant, integrated): "${texts.complement}"`,
    `CALL TO ACTION (premium button with depth, light and a fine border): "${texts.cta}"`,
    hlLine,
    `PLACEMENT: put the texts only in free areas. Never cover any person's face, the product, its labels, markings or important details. Respect the platform safe areas: keep the headline and CTA away from the top 14% and bottom 27% of the frame.`,
    `Product context for the copy, not to be printed: ${clean(product.productName)}; ${(product.benefits || []).join("; ")}.`,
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
  const typography = body.typography && typeof body.typography === "object"
    ? { typeface: clean(body.typography.typeface), finish: clean(body.typography.finish), direction: clean(body.typography.direction) }
    : null;
  return { typography, fmt, platform, destination, product, copy, whatsapp: String(body.whatsapp || ""), highlights:(Array.isArray(body.highlights) ? body.highlights : []).map((w) => clean(w).slice(0, 40)).filter(Boolean).slice(0, 2), stepKey: String(body.stepKey || ""), runId: String(body.runId || ""), ref: body.refDataUrl };
}

export async function onRequestPost({ request, env }) {
  if (env.AD_STUDIO_ENABLED !== "1") return fail("AD_STUDIO_DISABLED", 403);
  let body;
  try { body = await request.json(); } catch (_) { return fail("JSON_INVALIDO", 400); }
  const action = body.action === "generate" ? "generate" : "plan";
  const uid = await authUser(env, request);
  if (!uid) return fail("NAO_AUTENTICADO", 401);
  const p = parseBody(body);
  if (!S.AD_SIZES[p.fmt]) return fail("FORMATO_INVALIDO", 400);
  const v = validateTexts({ product: p.product, copy: p.copy, platform: p.platform, destination: p.destination, whatsapp: p.whatsapp });
  // Tipografia: opcional. Se enviada, precisa existir na biblioteca (senão recusa antes de qualquer cobrança).
  if (p.typography && !validateSelection(p.typography)) return fail("TIPOGRAFIA_INVALIDA", 400);
  const typo = p.typography ? resolveTypography(p.typography) : null;
  const category = categoryOf(p.product);
  const prompt = buildPrompt({ fmt: p.fmt, platform: p.platform, product: p.product, texts: v.texts, category, highlights: p.highlights, typo: p.typography });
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

  const rsv = await reserve(env, uid.id, { stepKey: p.stepKey, runId: p.runId, est });
  if (!rsv.ok) return fail(rsv.code, rsv.status);
  const form = new FormData();
  form.append("model", DEFAULT_MODEL); form.append("prompt", prompt); form.append("size", size.req); form.append("n", "1");
  form.append("image", dataUrlToBlob(p.ref), "produto.png");
  let r, data;
  try {
    r = await fetch(OPENAI_EDITS_URL, { method: "POST", headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: form, signal: AbortSignal.timeout(180000) });
    data = await r.json().catch(() => ({}));
  } catch (_) { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_TIMEOUT", 504, { charged: est }); }
  const b64 = data?.data?.[0]?.b64_json;
  if (!r.ok || typeof b64 !== "string" || !b64) {
    await settle(env, rsv.rowId, "failed");
    return fail("PROVEDOR_FALHOU", 502, { providerStatus: r.status, providerMessage: String(data?.error?.message || "").replace(/sk-[A-Za-z0-9_-]+/g, "[oculto]").slice(0, 300), charged: est });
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

