// NEXORA CREATIVE STUDIO V2.0 — rota isolada /api/creative-studio (POST JSON {action,...}).
// Motor publicitário principal: OpenAI gpt-image (ação ad). FLUX.2 (backdrop) preservado para rollback,
// desativado por padrão (STUDIO_LEGACY_FLUX=1 o religa).
// Ações:
//   quote     (gratuita) estimativa de custo + estado do orçamento
//   ad        (paga) peça publicitária completa via OpenAI Images Edits, com a foto original do produto como referência
//   backdrop  (paga, LEGADO) fundo de estúdio SEM produto: FLUX.2 Edit / Nano Banana Pro Edit — só com STUDIO_LEGACY_FLUX=1
//   cutout    (paga) recorte BiRefNet quando a Biblioteca não tem recorte
//   vision    (paga) verificação de fidelidade/alegações com Vision AI (OpenRouter)
// Travas: CREATIVE_STUDIO_ENABLED=1 (padrão DESLIGADO) • x-nx-intent: user em toda ação paga (senão 412, charged 0) •
// STUDIO_PREMIUM_ENABLED=1 para o modo premium • orçamento em US$ no servidor (STUDIO_USD_BUDGET obrigatório; sem ele, fail-closed) •
// STUDIO_USD_PER_RUN opcional • livro-razão nx_studio_ledger: reserva ANTES do envio, mesmo stepKey nunca paga duas vezes.
// Nenhuma chave é devolvida ao navegador. Sem decisão de produto aqui: produto original é sempre composto no cliente com pixels reais.
import S from "../../studio-engine.js";

const FAL_BASE = "https://fal.run";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const VISION_MODEL = "google/gemini-2.5-flash";
const FLUX_EDIT = "fal-ai/flux-2/edit";
const NBP_EDIT = "fal-ai/nano-banana-pro/edit";
const BIREFNET = "fal-ai/birefnet";
const OPENAI_EDITS_URL = "https://api.openai.com/v1/images/edits";
// Modelo solicitado pelo proprietário. Não verificado contra /v1/models: confirmar antes do 1º teste pago (ou definir OPENAI_IMAGE_MODEL).
const OPENAI_DEFAULT_MODEL = "gpt-image-2.6-sunburst";
const MAX_REQ = 16 * 1024 * 1024;
const MAX_IMG_BYTES = 8 * 1024 * 1024;
const MAX_OUT_BYTES = 14 * 1024 * 1024;
const DATA_RX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const KEY_RX = /^[a-zA-Z0-9_-]{8,64}$/;
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const fail = (code, status, extra) => json({ ok: false, code, charged: 0, ...(extra || {}) }, status);
export async function onRequestOptions() { return new Response(null, { status: 204 }); }

async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u && UUID_RX.test(String(u.id || "")) ? u : null;
}

/* ───── livro-razão de orçamento (Supabase, service role) ───── */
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
  return {
    pool: spentOf(rows),
    run: spentOf(rows.filter((x) => x.user_id === uid && x.run_id === runId)),
  };
}
async function reserve(env, uid, { stepKey, runId, kind, model, est }) {
  const cfg = budgetCfg(env);
  if (!cfg.capUsd) return { ok: false, code: "BUDGET_NOT_CONFIGURED", status: 402 };
  const t = await totals(env, uid, runId);
  const dec = S.budgetDecision({ capUsd: cfg.capUsd, perRunUsd: cfg.perRunUsd, spentPoolUsd: t.pool, spentRunUsd: t.run, estUsd: est });
  if (!dec.ok) return { ok: false, code: dec.code, status: dec.status };
  const ins = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger`, {
    method: "POST", headers: sbH(env, { Prefer: "return=representation" }),
    body: JSON.stringify({ user_id: uid, run_id: runId, step_key: stepKey, kind, model, usd_est: est, status: "reserved" }),
  });
  if (ins.status === 409) return { ok: false, code: "STEP_ALREADY_EXISTS", status: 409 };
  if (!ins.ok) return { ok: false, code: "LEDGER_WRITE", status: 503 };
  const row = ((await ins.json().catch(() => [])) || [])[0];
  // revalidação após gravar (protege contra duas requisições simultâneas que passaram na mesma verificação)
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
/* liberação só quando NENHUMA chamada foi enviada ao fornecedor (falha de validação/envio antes do fetch) */
async function release(env, rowId) {
  await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger?id=eq.${rowId}`, { method: "DELETE", headers: sbH(env) }).catch(() => {});
}

/* ───── fornecedores ───── */
async function falRun(env, model, payload) {
  const r = await fetch(`${FAL_BASE}/${model}`, {
    method: "POST", headers: { Authorization: `Key ${env.FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(90000),
  });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}
function b64(buf) {
  const u8 = new Uint8Array(buf); let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
// Retorna { dataUrl } ou { reason } (motivo exato, para diagnóstico sem gasto extra). Segue redirecionamentos do CDN do fal.
async function fetchAsDataUrl(url, mimeFallback = "image/png") {
  let r;
  try { r = await fetch(url, { signal: AbortSignal.timeout(45000) }); }
  catch (e) { return { reason: "DOWNLOAD_" + (e && e.name ? e.name : "ERR") }; }
  if (!r.ok) return { reason: "DOWNLOAD_HTTP_" + r.status };
  const buf = await r.arrayBuffer().catch(() => null);
  if (!buf) return { reason: "DOWNLOAD_BODY" };
  if (buf.byteLength > MAX_OUT_BYTES) return { reason: "DOWNLOAD_TOO_LARGE" };
  const mime = (r.headers.get("content-type") || mimeFallback).split(";")[0];
  return { dataUrl: `data:${/^image\//.test(mime) ? mime : mimeFallback};base64,${b64(buf)}` };
}

function parseImageInput(v, name) {
  const s = String(v || "");
  if (!DATA_RX.test(s)) return { error: `${name}_INVALIDA` };
  if (s.length * 0.75 > MAX_IMG_BYTES) return { error: `${name}_GRANDE` };
  return { value: s };
}

/* ───── ações ───── */
async function actQuote(env, uid, body) {
  const formats = (Array.isArray(body.formats) ? body.formats : []).filter((f) => S.FORMATS[f]);
  if (!formats.length) return fail("FORMATO_INVALIDO", 400);
  const engine = body.engine === "premium" ? "premium" : body.engine === "openai" ? "openai" : "profissional";
  const q = S.quote({ formats, engine, cutout: body.cutout === true, vision: body.vision === true });
  const cfg = budgetCfg(env);
  const t = cfg.capUsd ? await totals(env, uid, String(body.runId || "")).catch(() => null) : null;
  return json({
    ok: true, charged: 0, quote: q, engine,
    premiumEnabled: env.STUDIO_PREMIUM_ENABLED === "1",
    budget: { capUsd: cfg.capUsd || null, perRunUsd: cfg.perRunUsd || null, spentPoolUsd: t ? round4(t.pool) : null, spentRunUsd: t ? round4(t.run) : null },
  });
}
const round4 = (x) => Math.round(x * 10000) / 10000;

async function actBackdrop(env, uid, body) {
  // LEGADO (V1.0): suspenso como motor principal na V2.0. Só roda com STUDIO_LEGACY_FLUX=1 (rollback).
  if (env.STUDIO_LEGACY_FLUX !== "1") return fail("LEGADO_DESATIVADO", 403);
  const fmt = String(body.fmt || "");
  if (!S.FORMATS[fmt]) return fail("FORMATO_INVALIDO", 400);
  const engine = body.engine === "premium" ? "premium" : "profissional";
  if (engine === "premium" && env.STUDIO_PREMIUM_ENABLED !== "1") return fail("PREMIUM_DISABLED", 403);
  const stepKey = String(body.stepKey || ""), runId = String(body.runId || "");
  if (!KEY_RX.test(stepKey) || !KEY_RX.test(runId)) return fail("CHAVE_INVALIDA", 400);
  const ref = parseImageInput(body.refDataUrl, "REF");
  if (ref.error) return fail(ref.error, 400);
  const style = S.STYLES[body.style] ? body.style : "solido";
  const dirIds = (Array.isArray(body.directionIds) ? body.directionIds : []).map(String).slice(0, 3);
  const prompt = S.backdropPrompt({ fmt, style, directionIds: dirIds });
  const f = S.FORMATS[fmt];
  const est = S.backdropUsd(engine, fmt);
  const model = engine === "premium" ? NBP_EDIT : FLUX_EDIT;
  const payload = engine === "premium"
    ? { prompt, image_urls: [ref.value], aspect_ratio: fmt, resolution: "2K", num_images: 1, output_format: "png" }
    : { prompt, image_urls: [ref.value], image_size: { width: f.w, height: f.h }, num_images: 1, output_format: "png", enable_safety_checker: true };
  const rsv = await reserve(env, uid, { stepKey, runId, kind: "backdrop", model, est });
  if (!rsv.ok) return fail(rsv.code, rsv.status);
  let res;
  try { res = await falRun(env, model, payload); }
  catch (_) { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_TIMEOUT", 504, { charged: est }); }
  const url = res.data?.images?.[0]?.url;
  if (!res.ok || !url) { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_FALHOU", 502, { providerStatus: res.status, charged: est }); }
  const got = await fetchAsDataUrl(url, "image/png");
  const out = got.dataUrl || null;
  if (!out) { await settle(env, rsv.rowId, "failed"); return fail("SAIDA_INVALIDA", 502, { charged: est, detail: got.reason }); }
  await settle(env, rsv.rowId, "done", est);
  return json({ ok: true, charged: est, chargedKind: "estimado", model, engine, fmt, width: f.w, height: f.h, exactSize: engine === "profissional", imageDataUrl: out, promptVersion: "v1" });
}

/* V2.0 — peça publicitária completa pelo OpenAI Images Edits (foto original do produto como referência).
 * O modelo gera cena, produto, tipografia e CTA. Nada é inventado: só entram os textos informados/validados. */
function dataUrlToBlob(dataUrl) {
  const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(String(dataUrl));
  const bin = atob(m[2]); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: m[1] });
}
/* ───── histórico permanente (V9.1) — ATIVO só com STUDIO_HISTORY_DB=1 (tabela nx_studio_history aplicada). ───── */
const HIST_ON = (env) => env.STUDIO_HISTORY_DB === "1";
const HIST_CONSTRAINTS = { nx_studio_history_scene: "CENARIO_REPETIDO", nx_studio_history_pose: "POSICAO_REPETIDA", nx_studio_history_angle: "ANGULO_REPETIDO", nx_studio_history_step: "STEP_ALREADY_EXISTS" };
// INSERT com status 'reservado' ANTES da reserva financeira: a UNIQUE do banco recusa repetição sem envio nem cobrança.
async function histInsert(env, uid, row) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_history`, { method: "POST", headers: sbH(env, { Prefer: "return=representation" }), body: JSON.stringify({ user_id: uid, ...row }), signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!r) return { ok: false, code: "HISTORY_UNAVAILABLE", status: 503 };
  if (r.status === 409) {
    const txt = await r.text().catch(() => "");
    const hit = Object.keys(HIST_CONSTRAINTS).find((k) => txt.includes(k));
    return { ok: false, code: hit ? HIST_CONSTRAINTS[hit] : "HISTORY_CONFLICT", status: 409 };
  }
  if (!r.ok) return { ok: false, code: "HISTORY_UNAVAILABLE", status: 503 };
  const rows = await r.json().catch(() => []);
  return { ok: true, id: rows && rows[0] ? rows[0].id : null };
}
async function histSet(env, id, status) { await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_history?id=eq.${id}`, { method: "PATCH", headers: sbH(env), body: JSON.stringify({ status }) }).catch(() => {}); }
// liberação só quando o fornecedor recusou sem gerar (4xx): o cenário volta a ficar disponível
async function histRelease(env, id) { await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_history?id=eq.${id}`, { method: "DELETE", headers: sbH(env) }).catch(() => {}); }

async function actAd(env, uid, body) {
  const fmt = String(body.fmt || "");
  if (!S.FORMATS[fmt]) return fail("FORMATO_INVALIDO", 400);
  const stepKey = String(body.stepKey || ""), runId = String(body.runId || "");
  if (!KEY_RX.test(stepKey) || !KEY_RX.test(runId)) return fail("CHAVE_INVALIDA", 400);
  if (!env.OPENAI_API_KEY) return fail("OPENAI_NAO_CONFIGURADO", 503);
  const model = String(env.OPENAI_IMAGE_MODEL || OPENAI_DEFAULT_MODEL);
  if (!/^[a-z0-9.\-]{3,60}$/i.test(model)) return fail("MODELO_INVALIDO", 500);
  const ref = parseImageInput(body.refDataUrl, "REF");
  if (ref.error) return fail(ref.error, 400);
  const copy = S.buildCopy({ productName: body.productName, benefits: body.benefits }, 0);
  if (!copy.ok) return fail("BRIEF_INVALIDO", 400, { issues: copy.issues });
  let headline = copy.headline;
  if (typeof body.headline === "string" && body.headline.trim()) {
    headline = body.headline.replace(/\s+/g, " ").trim().slice(0, 64);
    if (S.claimIssues(headline).length) return fail("ALEGACAO_PROIBIDA", 400);
  }
  const cta = S.buildCta({ type: body.ctaType, whatsapp: body.whatsapp, text: body.ctaText, commercialSupport: body.commercialSupport === true });
  if (!cta.ok) return fail("CTA_INVALIDO", 400, { issue: cta.issue });
  const style = S.STYLES[body.style] ? body.style : "solido";
  const dirIds = (Array.isArray(body.directionIds) ? body.directionIds : []).map(String).slice(0, 3);
  // Placa visual SEM texto: headline/benefícios/CTA são desenhados no navegador (editáveis sem nova geração).
  const cmdIds = S.cleanCommandIds(Array.isArray(body.commandIds) ? body.commandIds.map(String) : []);
  // V7: cenário/posição validados no catálogo e NÃO repetidos para o produto (bloqueio antes de qualquer cobrança)
  const sceneId = typeof body.sceneId === "string" ? body.sceneId : "", poseId = typeof body.poseId === "string" ? body.poseId : "";
  if (sceneId && !S.photoSceneById(sceneId)) return fail("CENARIO_INVALIDO", 400);
  if (poseId && !S.photoPoseById(poseId)) return fail("POSICAO_INVALIDA", 400);
  const hist = Array.isArray(body.history) ? body.history.slice(0, 300).map((x) => ({ sceneId: String((x && x.sceneId) || ""), poseId: String((x && x.poseId) || "") })) : [];
  const repeated = S.photoRepeatIssue(hist, S.photoSceneById(sceneId), S.photoPoseById(poseId));
  if (repeated) return fail(repeated, 409);
  // V14 · motor híbrido (produto rígido): a IA cria SOMENTE o cenário (referência = cinza neutro, sem produto);
  // o produto é o recorte original composto no navegador (pixels reais). Exige a proporção do recorte.
  const hybrid = body.hybrid === true;
  const cutAspect = Number(body.cutAspect);
  if (hybrid && !(cutAspect >= 0.2 && cutAspect <= 5)) return fail("RECORTE_INVALIDO", 400);
  const prompt = S.adPlatePrompt({
    fmt, style, directionIds: dirIds, commandIds: cmdIds, sceneId: sceneId, poseId: poseId, paletteSeed: Number(body.paletteSeed) || 0,
    niche: String(body.niche || "").slice(0, 80), audience: String(body.audience || "").slice(0, 80),
    platform: String(body.platform || "").slice(0, 40), human: typeof body.human === "string" ? body.human : undefined,
    plateOnly: hybrid, cutAspect: hybrid ? cutAspect : undefined, hasBenefits: body.hasBenefits === true,
  });
  const size = S.adRequestSize(fmt);
  const est = S.adUsd();
  // V9.1: histórico permanente (transacional) ANTES do dinheiro — só com STUDIO_HISTORY_DB=1
  let histId = null;
  if (HIST_ON(env)) {
    const psig = typeof body.productSig === "string" ? body.productSig : "";
    if (!/^[A-Za-z0-9_-]{8,128}$/.test(psig)) return fail("PRODUTO_INVALIDO", 400);
    const scn = sceneId ? S.photoSceneById(sceneId) : null, pz = poseId ? S.photoPoseById(poseId) : null;
    if (!scn || !pz) return fail("CENARIO_E_POSE_OBRIGATORIOS", 400);
    const hr = await histInsert(env, uid, { product_sig: psig, run_id: runId, step_key: stepKey, scene_id: scn.id, pose_id: pz.id, angle_family: S.poseFamily(pz.id), is_person: !!pz.people, scene_cat: scn.cat, command_ids: cmdIds, status: "reservado" });
    if (!hr.ok) return fail(hr.code, hr.status);
    histId = hr.id;
  }
  const rsv = await reserve(env, uid, { stepKey, runId, kind: "backdrop", model, est });
  if (!rsv.ok) { if (histId) await histRelease(env, histId); return fail(rsv.code, rsv.status); }
  const form = new FormData();
  form.append("model", model);
  form.append("prompt", prompt);
  form.append("size", size.req);
  form.append("n", "1");
  form.append("image", dataUrlToBlob(ref.value), "produto.png");
  let r, data;
  try {
    r = await fetch(OPENAI_EDITS_URL, { method: "POST", headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: form, signal: AbortSignal.timeout(180000) });
    data = await r.json().catch(() => ({}));
  } catch (_) { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_TIMEOUT", 504, { charged: est }); }
  const b64 = data?.data?.[0]?.b64_json;
  if (!r.ok || typeof b64 !== "string" || !b64) {
    // V9.1: erro 4xx do fornecedor = requisição recusada antes da geração ⇒ comprovadamente não cobrada: libera a reserva inteira.
    // 5xx/timeout ⇒ não há como provar que não houve cobrança: mantém a reserva conservadora ('failed' com custo estimado).
    const notCharged = r.status >= 400 && r.status < 500;
    if (notCharged) await release(env, rsv.rowId); else await settle(env, rsv.rowId, "failed");
    if (histId && notCharged) await histRelease(env, histId);
    // mensagem do fornecedor truncada (sem chaves: o erro não ecoa o cabeçalho de autorização)
    return fail("PROVEDOR_FALHOU", 502, {
      providerStatus: r.status, providerError: String(data?.error?.code || data?.error?.type || "").slice(0, 60),
      providerMessage: String(data?.error?.message || "").replace(/sk-[A-Za-z0-9_-]+/g, "[oculto]").slice(0, 300), charged: notCharged ? 0 : est, notCharged,
    });
  }
  if (b64.length * 0.75 > MAX_OUT_BYTES) { await settle(env, rsv.rowId, "failed"); return fail("SAIDA_INVALIDA", 502, { charged: est, detail: "OUTPUT_TOO_LARGE" }); }
  // custo real a partir dos tokens devolvidos pela API (tabela pública); sem usage ⇒ mantém a reserva
  const real = S.adCostFromUsage(data.usage);
  const usd = real !== null ? real : est;
  await settle(env, rsv.rowId, "done", usd);
  if (histId) await histSet(env, histId, "concluido");
  return json({
    ok: true, charged: usd, chargedKind: real !== null ? "real" : "estimado", note: S.AD_NOTE, model, engine: "openai", fmt,
    requested: { w: size.w, h: size.h, size: size.req }, crop: size.crop, exactSize: false,
    usage: { inputTokens: Number(data.usage?.input_tokens) || null, outputTokens: Number(data.usage?.output_tokens) || null },
    imageDataUrl: `data:image/png;base64,${b64}`, promptVersion: hybrid ? "v3-hibrido-cenario" : "v2.1-placa-sem-texto", hybrid,
  });
}

/* DIAGNÓSTICO sem geração: envia a MESMA requisição de edição (modelo, tamanho, prompt) com uma imagem 1×1,
 * que não pode produzir peça. Não grava no livro-razão. Se o fornecedor aceitar e gerar algo, isso é reportado. */
const PROBE_PNG_1x1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
async function actProbe(env) {
  if (!env.OPENAI_API_KEY) return fail("OPENAI_NAO_CONFIGURADO", 503);
  const model = String(env.OPENAI_IMAGE_MODEL || OPENAI_DEFAULT_MODEL);
  const form = new FormData();
  form.append("model", model); form.append("prompt", "diagnostic probe, no image produced");
  form.append("size", "1024x1536"); form.append("n", "1");
  form.append("image", dataUrlToBlob(PROBE_PNG_1x1), "probe.png");
  let r, data;
  try {
    r = await fetch(OPENAI_EDITS_URL, { method: "POST", headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: form, signal: AbortSignal.timeout(60000) });
    data = await r.json().catch(() => ({}));
  } catch (_) { return fail("PROVEDOR_TIMEOUT", 504); }
  const produced = r.ok && Array.isArray(data?.data) && data.data.length > 0;
  return json({
    ok: !produced, charged: 0, probe: true, model, size: "1024x1536",
    providerStatus: r.status,
    providerError: String(data?.error?.code || data?.error?.type || "").slice(0, 60),
    providerMessage: String(data?.error?.message || "").replace(/sk-[A-Za-z0-9_-]+/g, "[oculto]").slice(0, 400),
    producedImage: produced,
    code: produced ? "PROBE_GEROU_IMAGEM_CONFERIR_COBRANCA" : null,
  }, produced ? 500 : 200);
}

/* Verificação GRATUITA: valida a chave do servidor e lista os modelos de imagem da conta (GET /v1/models). Sem geração. */
async function actModels(env) {
  if (!env.OPENAI_API_KEY) return fail("OPENAI_NAO_CONFIGURADO", 503);
  let r, data;
  try {
    r = await fetch("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, signal: AbortSignal.timeout(20000) });
    data = await r.json().catch(() => ({}));
  } catch (_) { return fail("PROVEDOR_TIMEOUT", 504); }
  if (r.status === 401 || r.status === 403) return fail("OPENAI_AUTH_FALHOU", 502, { providerStatus: r.status });
  if (!r.ok) return fail("PROVEDOR_FALHOU", 502, { providerStatus: r.status });
  const ids = (Array.isArray(data.data) ? data.data : []).map((m) => String(m.id)).filter((id) => /image/i.test(id)).sort();
  const model = String(env.OPENAI_IMAGE_MODEL || OPENAI_DEFAULT_MODEL);
  return json({ ok: true, charged: 0, authOk: true, model, modelAvailable: ids.includes(model), imageModels: ids });
}

async function actCutout(env, uid, body) {
  const stepKey = String(body.stepKey || ""), runId = String(body.runId || "");
  if (!KEY_RX.test(stepKey) || !KEY_RX.test(runId)) return fail("CHAVE_INVALIDA", 400);
  const img = parseImageInput(body.imageDataUrl, "IMAGEM");
  if (img.error) return fail(img.error, 400);
  const est = S.PRICE.birefnetEst;
  const rsv = await reserve(env, uid, { stepKey, runId, kind: "cutout", model: BIREFNET, est });
  if (!rsv.ok) return fail(rsv.code, rsv.status);
  let res;
  try { res = await falRun(env, BIREFNET, { image_url: img.value, output_format: "png" }); }
  catch (_) { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_TIMEOUT", 504, { charged: est }); }
  const url = res.data?.image?.url || res.data?.images?.[0]?.url;
  if (!res.ok || !url) { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_FALHOU", 502, { providerStatus: res.status, charged: est }); }
  const got = await fetchAsDataUrl(url, "image/png");
  const out = got.dataUrl || null;
  if (!out) { await settle(env, rsv.rowId, "failed"); return fail("SAIDA_INVALIDA", 502, { charged: est, detail: got.reason }); }
  await settle(env, rsv.rowId, "done", est);
  return json({ ok: true, charged: est, chargedKind: "estimado", model: BIREFNET, imageDataUrl: out });
}

const VISION_PROMPT = (b) => [
  "Você é auditor de anúncio. A imagem é uma composição final de um produto real sobre um fundo gerado.",
  `Produto declarado: "${b.productName}". Benefícios informados pelo anunciante (únicos permitidos): ${JSON.stringify(b.benefits)}. Texto de CTA: "${b.ctaText}".`,
  "Responda SOMENTE um JSON com as chaves: texto_inventado (bool: há texto/letras além do headline, benefícios e CTA declarados), logo_inventado (bool), objeto_extra (bool: objetos ou partes do produto extras/duplicados no fundo), produto_deformado (bool), alegacao_nao_declarada (bool: promessa, desconto, estoque, depoimento ou selo que não foi informado), aprovado (bool: true somente se tudo estiver limpo), motivos (lista curta em português).",
].join("\n");
async function actVision(env, uid, body) {
  const stepKey = String(body.stepKey || ""), runId = String(body.runId || "");
  if (!KEY_RX.test(stepKey) || !KEY_RX.test(runId)) return fail("CHAVE_INVALIDA", 400);
  const img = parseImageInput(body.compositeDataUrl, "COMPOSICAO");
  if (img.error) return fail(img.error, 400);
  const copy = S.buildCopy({ productName: body.productName, benefits: body.benefits }, 0);
  if (!copy.ok) return fail("BRIEF_INVALIDO", 400, { issues: copy.issues });
  const est = S.PRICE.visionEst;
  const rsv = await reserve(env, uid, { stepKey, runId, kind: "vision", model: VISION_MODEL, est });
  if (!rsv.ok) return fail(rsv.code, rsv.status);
  let r, data;
  try {
    r = await fetch(OPENROUTER_URL, {
      method: "POST", headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "Content-Type": "application/json", "X-Title": "NEXORA" },
      body: JSON.stringify({ model: VISION_MODEL, temperature: 0, max_tokens: 400, usage: { include: true }, response_format: { type: "json_object" },
        messages: [{ role: "user", content: [{ type: "text", text: VISION_PROMPT({ productName: copy.productName, benefits: copy.benefits, ctaText: String(body.ctaText || "").slice(0, 60) }) }, { type: "image_url", image_url: { url: img.value } }] }] }),
      signal: AbortSignal.timeout(60000),
    });
    data = await r.json().catch(() => ({}));
  } catch (_) { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_TIMEOUT", 504, { charged: est }); }
  const text = data?.choices?.[0]?.message?.content;
  if (!r.ok || typeof text !== "string") { await settle(env, rsv.rowId, "failed"); return fail("PROVEDOR_FALHOU", 502, { providerStatus: r.status, charged: est }); }
  let verdict = null;
  try { verdict = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch (_) { verdict = null; }
  const actual = Number(data?.usage?.cost);
  const usd = Number.isFinite(actual) && actual >= 0 ? actual : est;
  await settle(env, rsv.rowId, "done", usd);
  if (!verdict || typeof verdict.aprovado !== "boolean") return json({ ok: true, charged: usd, chargedKind: Number.isFinite(actual) ? "real" : "estimado", verdict: null, inconclusive: true, note: "Resposta da Vision AI fora do formato; revisão humana obrigatória." });
  return json({ ok: true, charged: usd, chargedKind: Number.isFinite(actual) ? "real" : "estimado", verdict: { aprovado: verdict.aprovado === true && !verdict.texto_inventado && !verdict.logo_inventado && !verdict.objeto_extra && !verdict.produto_deformado && !verdict.alegacao_nao_declarada, detalhes: verdict } });
}

/* ───── entrada ───── */
export async function onRequestPost({ request, env }) {
  if (env.CREATIVE_STUDIO_ENABLED !== "1") return fail("STUDIO_DISABLED", 403);
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_REQ) return fail("PAYLOAD_GRANDE", 413);
  let body;
  try { body = await request.json(); } catch (_) { return fail("JSON_INVALIDO", 400); }
  const action = String(body?.action || "");
  const user = await authUser(env, request);
  if (!user) return fail("NAO_AUTENTICADO", 401);
  const paid = ["ad", "backdrop", "cutout", "vision"].includes(action);
  if (paid && String(request.headers.get("x-nx-intent") || "") !== "user") return fail("PAID_NOT_AUTHORIZED", 412);
  try {
    if (action === "quote") return await actQuote(env, user.id, body);
    if (action === "models") return await actModels(env);
    if (action === "probe") return await actProbe(env);
    if (action === "ad") return await actAd(env, user.id, body);
    if (action === "backdrop") return await actBackdrop(env, user.id, body);
    if (action === "cutout") return await actCutout(env, user.id, body);
    if (action === "vision") return await actVision(env, user.id, body);
    return fail("ACAO_INVALIDA", 400);
  } catch (e) {
    if (e && e.code === "LEDGER_UNAVAILABLE") return fail("LEDGER_UNAVAILABLE", 503);
    return fail("ERRO_INTERNO", 500);
  }
}
