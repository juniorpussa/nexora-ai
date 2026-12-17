/* NEXORA.AI — ETAPA 4: MINHA BIBLIOTECA (rota /api/library). Privada por usuário.
 * O dono do registro vem SEMPRE do token (/auth/v1/user), nunca do corpo da requisição.
 * Só Supabase (service role, tabela nx_product_library, RLS forçado). Nenhuma chamada a fornecedor de mídia, nenhuma cobrança.
 * Ações (POST JSON): list {q?} · get {id} · save {name, link, data, images} · delete {id}. */
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const IMG_KEYS = ["original", "clean", "transparent", "side", "listing", "thumb"];
const IMG_RX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMG = 2600000, MAX_THUMB = 60000, MAX_TOTAL = 9000000;
const DATA_KEYS = ["desc", "macro", "specs", "orientation", "directorProfile", "commercialName"];
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function onRequestOptions() { return new Response(null, { status: 204, headers: CORS }); }

async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u && UUID_RX.test(String(u.id || "")) ? u : null;
}

// Acesso à tabela só pela service role; se a tabela ainda não foi criada, sinaliza LIB_MISSING (503) sem derrubar nada.
async function sb(env, qs, init = {}) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_product_library${qs}`, {
    ...init,
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(init.headers || {}) },
    signal: AbortSignal.timeout(8000),
  });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (_) {}
  if (!r.ok && (r.status === 404 || /PGRST205|42P01|does not exist/i.test(text))) throw Object.assign(new Error("LIB_MISSING"), { missing: true });
  return { ok: r.ok, status: r.status, data };
}

const txt = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
async function sha256Hex(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeLink(v) {
  const s = txt(v, 800);
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return /^https?:$/.test(u.protocol) ? u.toString().slice(0, 800) : "";
  } catch (_) { return ""; }
}
// Chave de duplicidade: produto TikTok (id numérico) > host+caminho do link > hash da foto principal
function productKey(link, srcHash) {
  if (link) {
    const m = /\/product\/(\d{6,24})/.exec(link);
    if (m) return "tt:" + m[1];
    try {
      const u = new URL(link);
      return ("url:" + u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "")).toLowerCase().replace(/[^a-z0-9:._\/-]/g, "_").slice(0, 200);
    } catch (_) {}
  }
  return "img:" + srcHash;
}
function cleanImages(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const k of IMG_KEYS) {
    const v = src[k];
    if (typeof v !== "string" || !v) continue;
    if (!IMG_RX.test(v)) return { error: `Imagem inválida (${k}).` };
    if (v.length > (k === "thumb" ? MAX_THUMB : MAX_IMG)) return { error: `Imagem muito grande (${k}).` };
    out[k] = v;
  }
  return { images: out };
}
const totalChars = (images) => Object.values(images).reduce((a, v) => a + String(v).length, 0);
function cleanData(raw) {
  const d = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const k of DATA_KEYS) if (d[k] != null) out[k] = txt(d[k], 4000);
  out.restrictions = Array.isArray(d.restrictions) ? d.restrictions.slice(0, 20).map((x) => txt(x, 300)).filter(Boolean) : [];
  return out;
}

async function libSave(env, uid, body) {
  const name = txt(body.name, 160);
  if (!name) return J({ error: "Informe o nome do produto.", code: "LIB_NAME" }, 400);
  const link = safeLink(body.link);
  const data = cleanData(body.data);
  const r = cleanImages(body.images);
  if (r.error) return J({ error: r.error, code: "LIB_IMAGE" }, 400);
  const images = r.images;
  if (!images.transparent) return J({ error: "Salve somente produtos com Hero PNG pronto (processamento concluído).", code: "LIB_NOT_READY" }, 400);
  if (totalChars(images) > MAX_TOTAL) return J({ error: "Produto grande demais para a biblioteca.", code: "LIB_TOO_LARGE" }, 413);
  const srcHash = await sha256Hex(images.transparent);
  const key = productKey(link, srcHash);
  const now = new Date().toISOString();

  // Duplicidade: mesmo produto (chave) OU mesma foto principal com outro link → atualiza o registro existente (nunca duplica)
  const look = await sb(env, `?user_id=eq.${uid}&or=(product_key.eq."${key}",src_hash.eq."${srcHash}")&select=id,product_key,images&limit=1`);
  const found = look.ok ? (look.data || [])[0] : null;
  if (!look.ok) return J({ error: "Não consegui consultar a biblioteca agora.", code: "LIB_READ" }, 502);

  if (found) {
    const merged = { ...(found.images || {}), ...images };
    if (totalChars(merged) > MAX_TOTAL) return J({ error: "Produto grande demais para a biblioteca.", code: "LIB_TOO_LARGE" }, 413);
    const up = await sb(env, `?id=eq.${found.id}&user_id=eq.${uid}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ name, link: link || null, src_hash: srcHash, data, images: merged, updated_at: now }) });
    if (!up.ok) return J({ error: "Não consegui atualizar a biblioteca agora.", code: "LIB_WRITE" }, 502);
    return J({ ok: true, id: found.id, duplicate: true, action: "updated" });
  }
  const ins = await sb(env, "", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ user_id: uid, product_key: key, src_hash: srcHash, name, link: link || null, data, images, updated_at: now }) });
  if (ins.status === 409) return J({ ok: true, duplicate: true, action: "exists" });
  if (!ins.ok) return J({ error: "Não consegui salvar na biblioteca agora.", code: "LIB_WRITE" }, 502);
  return J({ ok: true, id: (ins.data || [])[0]?.id || null, duplicate: false, action: "created" });
}

async function libList(env, uid, body) {
  const q = txt(body.q, 80).replace(/[,()"*\\%_]/g, " ").trim();
  let qs = `?user_id=eq.${uid}&select=id,name,link,updated_at,thumb:images->>thumb&order=updated_at.desc&limit=200`;
  if (q) qs += `&or=(name.ilike."*${q}*",link.ilike."*${q}*")`;
  const r = await sb(env, qs);
  if (!r.ok) return J({ error: "Não consegui carregar a biblioteca agora.", code: "LIB_READ" }, 502);
  const items = (r.data || []).map((x) => ({ id: x.id, name: x.name, link: x.link || "", updatedAt: x.updated_at, thumb: x.thumb || "" }));
  return J({ ok: true, items, count: items.length });
}

async function libGet(env, uid, body) {
  const id = String(body.id || "");
  if (!UUID_RX.test(id)) return J({ error: "Produto inválido.", code: "LIB_ID" }, 400);
  const r = await sb(env, `?id=eq.${id}&user_id=eq.${uid}&select=id,name,link,data,images,updated_at&limit=1`);
  const row = r.ok ? (r.data || [])[0] : null;
  if (!row) return J({ error: "Produto não encontrado na sua biblioteca.", code: "LIB_NOT_FOUND" }, 404);
  return J({ ok: true, item: { id: row.id, name: row.name, link: row.link || "", data: row.data || {}, images: row.images || {}, updatedAt: row.updated_at } });
}

async function libDelete(env, uid, body) {
  const id = String(body.id || "");
  if (!UUID_RX.test(id)) return J({ error: "Produto inválido.", code: "LIB_ID" }, 400);
  const r = await sb(env, `?id=eq.${id}&user_id=eq.${uid}`, { method: "DELETE", headers: { Prefer: "return=representation" } });
  if (!r.ok) return J({ error: "Não consegui excluir agora.", code: "LIB_WRITE" }, 502);
  return J({ ok: true, deleted: (r.data || []).length });
}

export async function onRequestPost({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.SUPABASE_ANON_KEY) return J({ error: "Biblioteca indisponível no momento.", code: "LIB_CONFIG" }, 503);
  const user = await authUser(env, request);
  if (!user) return J({ error: "Entre na sua conta para usar a Minha Biblioteca.", code: "AUTH_REQUIRED" }, 401);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return J({ error: "Requisição inválida.", code: "LIB_BAD_REQUEST" }, 400);
  const uid = String(user.id).toLowerCase();
  try {
    if (body.action === "list") return await libList(env, uid, body);
    if (body.action === "get") return await libGet(env, uid, body);
    if (body.action === "save") return await libSave(env, uid, body);
    if (body.action === "delete") return await libDelete(env, uid, body);
    return J({ error: "Ação desconhecida.", code: "LIB_ACTION" }, 400);
  } catch (e) {
    if (e && e.missing) return J({ error: "Minha Biblioteca ainda não foi ativada no banco (aplicar supabase/nx_product_library.sql).", code: "LIB_MISSING" }, 503);
    return J({ error: "Falha temporária na biblioteca.", code: "LIB_ERROR" }, 502);
  }
}
