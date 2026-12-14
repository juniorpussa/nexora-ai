// NEXORA.AI — Etapa 2 (PILOTO 8 s): vídeo UGC gerado a partir do PNG do produto + PROMPT OCULTO (hidden-prompt-engine.js).
//   POST /api/hidden-video       cria o job (retorna 202 + id NA HORA; nunca espera o vídeo → sem estourar timeout do Pages)
//   GET  /api/hidden-video?id=   status (queued | running | done | failed), consulta o fornecedor a cada poll (cliente: 5–10 s)
//   GET  /api/hidden-video?id=&download=1   entrega o MP4 (proxy do servidor; a chave do fornecedor NUNCA vai ao navegador)
// Travas: cabeçalho x-nx-intent: user (senão 412 PAID_NOT_AUTHORIZED, charged 0) • interruptor HIDDEN_VIDEO_ENABLED=1 (padrão DESLIGADO: nenhuma chamada paga) •
// 1 job ativo por usuário (índice único) • créditos debitados ANTES do envio e estornados UMA vez em qualquer falha (reivindicação atômica) • o prompt/briefing nunca sai do servidor.
// O adaptador do fornecedor (omniSubmit/omniPoll/omniVideo) está isolado e NÃO foi verificado contra a API real: validar no 1º teste autorizado.
import engine from "../../hidden-prompt-engine.js";

const PILOT_SEC = 8;                       // duração base do piloto
const ALLOWED_SEC = [8, 10];              // durações liberadas (1 clipe único do fornecedor); 15–30 s = montagem V5 (etapa futura)
const DEFAULT_CREDITS = 6;                 // PLACEHOLDER de preço (créditos); sobrescreva com env HIDDEN_VIDEO_CREDITS — a decisão de preço é do proprietário
const STALE_MS = 20 * 60 * 1000;           // job ativo mais velho que isto é encerrado com estorno
const POLL_MS = 8000;
const OMNI_MODEL = "gemini-omni-1.2-flash";
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization, x-nx-intent" };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS } });
export async function onRequestOptions() { return new Response(null, { status: 204, headers: CORS }); }

const sbH = (env, extra) => ({ apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(extra || {}) });
const sb = (env, path, init) => fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, init);
const credits = (env, dur) => { const n = Number(env.HIDDEN_VIDEO_CREDITS), base = Number.isFinite(n) && n > 0 && n <= 1000 ? n : DEFAULT_CREDITS; return Math.max(1, Math.round(base * (Number(dur) || PILOT_SEC) / PILOT_SEC)); }; // preço proporcional à duração (base = 8 s)

async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } });
  if (!r.ok) return null; const u = await r.json().catch(() => null); return u && u.id ? u : null;
}
async function deduct(env, userId, amount, ref) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/deduct_credits`, { method: "POST", headers: sbH(env), body: JSON.stringify({ p_user_id: userId, p_amount: amount, p_task: "hidden_video", p_description: "Vídeo UGC (piloto 8 s)", p_reference_id: `hv_${ref}` }) });
  if (!r.ok) return { ok: false, error: await r.text().catch(() => "") };
  const d = await r.json().catch(() => null), row = Array.isArray(d) ? d[0] : d; return { ok: Boolean(row && row.ok), newBalance: Number(row && (row.new_balance ?? row.credits ?? 0)) };
}
async function refund(env, userId, amount, ref, reason) {
  if (!userId || !(amount > 0)) return false;
  try {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/add_credits`, { method: "POST", headers: sbH(env), body: JSON.stringify({ p_user_id: userId, p_amount: amount, p_task: "hidden_video_refund", p_description: `Estorno automático: ${reason}`, p_reference_id: `hvr_${ref}` }) });
    return r.ok;
  } catch (_) { return false; }
}
/* encerra o job como falho e estorna UMA vez: a reivindicação é atômica (PATCH condicionado a state ativo + refunded=false) */
async function failJob(env, job, code, msg) {
  const r = await sb(env, `nx_hidden_jobs?id=eq.${job.id}&user_id=eq.${job.user_id}&state=in.(queued,running)&refunded=eq.false`, { method: "PATCH", headers: sbH(env, { Prefer: "return=representation" }), body: JSON.stringify({ state: "failed", refunded: true, error_code: code, error_msg: String(msg || "").slice(0, 380), finished_at: new Date().toISOString(), updated_at: new Date().toISOString() }) });
  const rows = r.ok ? await r.json().catch(() => []) : []; if (!rows.length) return { claimed: false, refunded: false };
  const amount = Number(rows[0].charged || 0), ok = amount > 0 ? await refund(env, job.user_id, amount, job.id, code) : true;
  return { claimed: true, refunded: ok, amount };
}
async function reapStale(env, userId) {
  const cut = new Date(Date.now() - STALE_MS).toISOString();
  const r = await sb(env, `nx_hidden_jobs?user_id=eq.${userId}&state=in.(queued,running)&created_at=lt.${encodeURIComponent(cut)}&select=id,user_id,charged`, { headers: sbH(env) });
  const rows = r.ok ? await r.json().catch(() => []) : []; for (const j of rows) await failJob(env, j, "TIMEOUT", "Tempo máximo excedido sem resultado do fornecedor.");
}

/* ───── adaptador do fornecedor (Gemini Omni Flash, Interactions API) — ISOLADO e NÃO verificado contra a API real ───── */
const gHeaders = (env) => ({ "Content-Type": "application/json", "x-goog-api-key": String(env.GEMINI_API_KEY || "") });
async function omniSubmit(env, { prompt, imageB64, mime, dur }) {
  const r = await fetch(`${GEMINI_BASE}/interactions`, { method: "POST", headers: gHeaders(env), body: JSON.stringify({
    model: OMNI_MODEL, background: true, store: true,
    input: [{ type: "image", data: imageB64, mime_type: mime }, { type: "text", text: prompt }],
    response_format: { type: "video", aspect_ratio: "9:16", duration: (dur || PILOT_SEC) + "s", resolution: "720p" } }) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) return { ok: false, status: r.status, error: String((j && (j.error && j.error.message || j.message)) || `HTTP ${r.status}`).slice(0, 300) };
  const id = j.id || j.name || (j.interaction && j.interaction.id); if (!id) return { ok: false, status: 502, error: "fornecedor não devolveu o id da interação" };
  return { ok: true, ref: String(id).replace(/^.*interactions\//, "") };
}
const findVideo = (o, d = 0) => { if (!o || typeof o !== "object" || d > 8) return null; if (o.type === "video" && (o.data || o.uri)) return o; for (const k of Object.keys(o)) { const v = findVideo(o[k], d + 1); if (v) return v; } return null; };
async function omniGet(env, ref) { return fetch(`${GEMINI_BASE}/interactions/${encodeURIComponent(ref)}`, { headers: gHeaders(env) }); }
async function omniPoll(env, ref) {
  const r = await omniGet(env, ref), j = await r.json().catch(() => null);
  if (!r.ok || !j) return r.status === 404 || r.status === 400 ? { status: "failed", code: "PROVIDER_" + r.status, error: "interação não encontrada no fornecedor" } : { status: "running", transient: true };
  const st = String(j.status || j.state || "").toLowerCase();
  if (/fail|error|cancel|block|reject/.test(st)) return { status: "failed", code: "PROVIDER_FAILED", error: String((j.error && j.error.message) || j.error || st).slice(0, 300) };
  if (st === "completed" || st === "succeeded" || st === "done") return findVideo(j) ? { status: "done" } : { status: "failed", code: "NO_VIDEO", error: "fornecedor concluiu sem vídeo (possível bloqueio de segurança)" };
  return { status: "running" };
}
async function omniVideo(env, ref) {
  const r = await omniGet(env, ref), j = await r.json().catch(() => null), v = j && findVideo(j); if (!v) return null;
  if (v.data) { const bin = atob(String(v.data)), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return { body: u8, mime: v.mime_type || "video/mp4" }; }
  const d = await fetch(String(v.uri), { headers: { "x-goog-api-key": String(env.GEMINI_API_KEY || "") } }); if (!d.ok) return null; return { body: d.body, mime: d.headers.get("content-type") || v.mime_type || "video/mp4" };
}

const pub = (j) => ({ ok: true, id: j.id, state: j.state, durationSec: j.duration_sec, credits: j.credits, charged: j.charged, refunded: !!j.refunded, ...(j.state === "failed" ? { code: j.error_code || null, error: j.error_msg || null } : {}), ...(j.state === "done" ? { downloadUrl: `/api/hidden-video?id=${j.id}&download=1` } : {}), pollAfterMs: j.state === "queued" || j.state === "running" ? POLL_MS : 0 });

export async function onRequestPost({ request, env }) {
  try {
    if (String(request.headers.get("x-nx-intent") || "").toLowerCase() !== "user") return json({ error: "Chamada paga bloqueada: falta autorização explícita do usuário.", code: "PAID_NOT_AUTHORIZED", charged: 0 }, 412);
    if (String(env.HIDDEN_VIDEO_ENABLED || "") !== "1") return json({ error: "Geração de vídeo (piloto) desativada no servidor.", code: "HIDDEN_VIDEO_DISABLED", charged: 0 }, 403);
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.GEMINI_API_KEY) return json({ error: "Servidor sem configuração para o piloto.", code: "HIDDEN_VIDEO_NOT_CONFIGURED", charged: 0 }, 503);
    const user = await authUser(env, request); if (!user) return json({ error: "Não autenticado.", code: "UNAUTHENTICATED", charged: 0 }, 401);
    const body = await request.json().catch(() => ({}));
    const dur = Number(body.durationSec || PILOT_SEC); if (!ALLOWED_SEC.includes(dur)) return json({ error: `Duração liberada no piloto: ${ALLOWED_SEC.join(" ou ")} s.`, code: "HIDDEN_DURATION_PILOT", charged: 0 }, 400);
    const title = String(body.title || "").trim(); if (!title) return json({ error: "title é obrigatório.", code: "BAD_INPUT", charged: 0 }, 400);
    const png = String(body.heroPngBase64 || "").trim(), mimeM = png.match(/^data:(image\/(?:png|jpeg|webp));base64,/i), imageB64 = png.replace(/^data:image\/\w+;base64,/i, "");
    if (!imageB64 || imageB64.length < 100 || imageB64.length > 14_000_000 || /[^A-Za-z0-9+/=\s]/.test(imageB64)) return json({ error: "heroPngBase64 ausente ou inválido (PNG limpo do produto, até ~10 MB).", code: "BAD_IMAGE", charged: 0 }, 400);
    const mime = mimeM ? mimeM[1].toLowerCase() : "image/png";

    /* prompt oculto: montado SOMENTE aqui; falha de montagem ⇒ nada é cobrado */
    let built; try { built = await engine.buildHiddenVideoPrompt({ title, description: String(body.description || ""), category: String(body.category || ""), durationSec: dur, heroPngBase64: imageB64 }, { env }); } catch (e) { return json({ error: "Falha ao montar o prompt do vídeo.", code: "PROMPT_FAILED", charged: 0 }, 500); }

    await reapStale(env, user.id);
    const cost = credits(env, dur);
    const ins = await sb(env, "nx_hidden_jobs", { method: "POST", headers: sbH(env, { Prefer: "return=representation" }), body: JSON.stringify({ user_id: user.id, state: "queued", duration_sec: dur, credits: cost, provider: "gemini-omni", model: OMNI_MODEL, prompt: built.prompt, meta: { niche: built.meta.niche, cuts: built.meta.cuts, blocks: built.meta.timeBlocks, briefSource: built.meta.briefSource } }) });
    if (ins.status === 409) return json({ error: "Já existe um vídeo em geração para esta conta.", code: "ACTIVE_JOB", charged: 0 }, 409);
    const insBody = await ins.json().catch(() => null), rows = ins.ok && Array.isArray(insBody) ? insBody : []; const job = rows[0];
    if (!job) { /* devolve o MOTIVO do Supabase/PostgREST (status, code, message, hint — sem segredos) para diagnóstico; nada foi cobrado */
      const up = { status: ins.status, code: insBody && insBody.code ? String(insBody.code).slice(0, 40) : null, message: insBody && insBody.message ? String(insBody.message).slice(0, 300) : (ins.ok ? "insert retornou sem linha (verifique o cabeçalho Prefer/permissões)" : null), hint: insBody && insBody.hint ? String(insBody.hint).slice(0, 200) : null, details: insBody && insBody.details ? String(insBody.details).slice(0, 200) : null };
      console.error("hidden-video insert:", JSON.stringify(up));
      return json({ error: "Fila indisponível (falha ao gravar em nx_hidden_jobs).", code: "QUEUE_UNAVAILABLE", charged: 0, upstream: up }, 503);
    }

    const ded = await deduct(env, user.id, cost, job.id);
    if (!ded.ok) { await sb(env, `nx_hidden_jobs?id=eq.${job.id}&user_id=eq.${user.id}`, { method: "PATCH", headers: sbH(env), body: JSON.stringify({ state: "failed", refunded: true, error_code: "NO_CREDITS", error_msg: "Saldo insuficiente.", finished_at: new Date().toISOString() }) }); return json({ error: "Créditos insuficientes.", code: "INSUFFICIENT_CREDITS", charged: 0, creditsNeeded: cost }, 402); }
    await sb(env, `nx_hidden_jobs?id=eq.${job.id}&user_id=eq.${user.id}`, { method: "PATCH", headers: sbH(env), body: JSON.stringify({ charged: cost, updated_at: new Date().toISOString() }) });
    job.charged = cost;

    let sub; try { sub = await omniSubmit(env, { prompt: built.prompt, imageB64, mime, dur }); } catch (e) { sub = { ok: false, status: 502, error: "falha de rede com o fornecedor" }; }
    if (!sub.ok) { const f = await failJob(env, job, "PROVIDER_SUBMIT", sub.error); return json({ error: "O fornecedor recusou o envio. Créditos estornados.", code: "PROVIDER_SUBMIT", charged: 0, refunded: f.refunded }, 502); }
    await sb(env, `nx_hidden_jobs?id=eq.${job.id}&user_id=eq.${user.id}`, { method: "PATCH", headers: sbH(env), body: JSON.stringify({ state: "running", provider_ref: sub.ref, updated_at: new Date().toISOString() }) });
    return json({ ok: true, id: job.id, state: "running", durationSec: dur, credits: cost, charged: cost, pollAfterMs: POLL_MS }, 202);
  } catch (e) { console.error("hidden-video:", e && e.message); return json({ error: "Erro interno.", code: "INTERNAL" }, 500); }
}

export async function onRequestGet({ request, env }) {
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Servidor sem configuração.", code: "HIDDEN_VIDEO_NOT_CONFIGURED" }, 503);
    const user = await authUser(env, request); if (!user) return json({ error: "Não autenticado.", code: "UNAUTHENTICATED" }, 401);
    const url = new URL(request.url), id = String(url.searchParams.get("id") || "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "id inválido.", code: "BAD_ID" }, 400);
    const get = async () => { const r = await sb(env, `nx_hidden_jobs?id=eq.${id}&user_id=eq.${user.id}&select=id,user_id,state,duration_sec,credits,charged,refunded,provider_ref,error_code,error_msg,created_at`, { headers: sbH(env) }); const a = r.ok ? await r.json().catch(() => []) : []; return a[0] || null; };
    let job = await get(); if (!job) return json({ error: "Job não encontrado.", code: "NOT_FOUND" }, 404);

    if (job.state === "queued" || job.state === "running") {
      if (Date.now() - Date.parse(job.created_at) > STALE_MS) { await failJob(env, job, "TIMEOUT", "Tempo máximo excedido sem resultado do fornecedor."); job = await get(); }
      else if (job.provider_ref && env.GEMINI_API_KEY) {
        let p; try { p = await omniPoll(env, job.provider_ref); } catch (_) { p = { status: "running", transient: true }; }
        if (p.status === "done") await sb(env, `nx_hidden_jobs?id=eq.${id}&user_id=eq.${user.id}&state=eq.running`, { method: "PATCH", headers: sbH(env), body: JSON.stringify({ state: "done", finished_at: new Date().toISOString(), updated_at: new Date().toISOString() }) });
        else if (p.status === "failed") await failJob(env, job, p.code || "PROVIDER_FAILED", p.error);
        job = await get() || job;
      }
    }
    if (url.searchParams.get("download") === "1") {
      if (job.state !== "done") return json({ error: "Vídeo ainda não está pronto.", code: "NOT_READY", state: job.state }, 409);
      const v = await omniVideo(env, job.provider_ref); if (!v) return json({ error: "Vídeo indisponível no fornecedor.", code: "VIDEO_UNAVAILABLE" }, 502);
      return new Response(v.body, { status: 200, headers: { "Content-Type": v.mime, "Cache-Control": "private, no-store", "Content-Disposition": `inline; filename="nexora-${id}.mp4"`, ...CORS } });
    }
    return json(pub(job));
  } catch (e) { console.error("hidden-video:", e && e.message); return json({ error: "Erro interno.", code: "INTERNAL" }, 500); }
}
