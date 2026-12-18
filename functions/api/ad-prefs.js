// NEXORA — preferências de CTA por cliente (contatos, links e plataforma). Rota /api/ad-prefs.
// GET: lê as preferências do próprio dono. PUT: grava (valida tudo com sanitizePrefs antes de salvar).
// O dono é SEMPRE o usuário do token (/auth/v1/user). Nenhum campo do corpo define user_id.
// Nunca grava credenciais, nunca aceita URL insegura (validateLink). Sem IA, sem cobrança.
import { sanitizePrefs } from "../../anuncio/cta-engine.js";

const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY = 4096;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

export async function onRequestOptions() { return new Response(null, { status: 204 }); }

async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u && UUID_RX.test(String(u.id || "")) ? u : null;
}

const sbH = (env, extra) => ({ apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(extra || {}) });

// Mensagem do provedor sem segredos: sem tokens/JWT e com tamanho limitado.
function providerMsg(text) {
  return String(text || "").replace(/eyJ[A-Za-z0-9._-]+/g, "[oculto]").replace(/sb_[A-Za-z0-9_-]+/g, "[oculto]").slice(0, 240);
}
// Tabela ausente ⇒ 503 explícito (não cai em silêncio).
function missing(r, text) { return r.status === 404 || /PGRST205|42P01|does not exist/i.test(text); }

export async function onRequestGet({ request, env }) {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) return json({ ok: false, code: "PREFS_NAO_CONFIGURADO" }, 503);
  const u = await authUser(env, request);
  if (!u) return json({ ok: false, code: "NAO_AUTENTICADO" }, 401);
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_ad_cta_prefs?user_id=eq.${u.id}&select=data`, { headers: sbH(env), signal: AbortSignal.timeout(8000) });
  const text = await r.text();
  if (missing(r, text)) return json({ ok: false, code: "PREFS_TABLE_MISSING" }, 503);
  if (!r.ok) return json({ ok: false, code: "PREFS_LEITURA_FALHOU", providerStatus: r.status, providerMessage: providerMsg(text) }, 502);
  const rows = JSON.parse(text || "[]");
  return json({ ok: true, prefs: sanitizePrefs((rows[0] && rows[0].data) || {}) });
}

export async function onRequestPut({ request, env }) {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) return json({ ok: false, code: "PREFS_NAO_CONFIGURADO" }, 503);
  const u = await authUser(env, request);
  if (!u) return json({ ok: false, code: "NAO_AUTENTICADO" }, 401);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ ok: false, code: "CORPO_GRANDE" }, 413);
  let body; try { body = JSON.parse(raw || "{}"); } catch (_) { return json({ ok: false, code: "JSON_INVALIDO" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ ok: false, code: "CORPO_INVALIDO" }, 400);
  // Só campos de preferência passam pelo saneamento; user_id e qualquer outro campo são descartados.
  const prefs = sanitizePrefs(body);
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_ad_cta_prefs?on_conflict=user_id`, {
    method: "POST",
    headers: sbH(env, { Prefer: "resolution=merge-duplicates,return=minimal" }),
    body: JSON.stringify([{ user_id: u.id, data: prefs, updated_at: new Date().toISOString() }]),
    signal: AbortSignal.timeout(8000),
  });
  const text = r.ok ? "" : await r.text();
  if (!r.ok && missing(r, text)) return json({ ok: false, code: "PREFS_TABLE_MISSING" }, 503);
  if (!r.ok) return json({ ok: false, code: "PREFS_GRAVACAO_FALHOU", providerStatus: r.status, providerMessage: providerMsg(text) }, 502);
  return json({ ok: true, prefs });
}
