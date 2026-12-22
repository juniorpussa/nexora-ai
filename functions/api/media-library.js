// NEXORA — módulo isolado "Minha Biblioteca": lista, registra (upload binário privado) e exclui mídias do usuário.
// Não toca nos motores aprovados (Superprodução, Creative Studio, Checkout). Escrita só com service role, sempre filtrando por user_id.
import { PRIVATE_BUCKET as BUCKET, LEGACY_BUCKET, ownedPath, locator, signItems, libraryRef } from "../_lib/library-storage.js";
const MAX_BYTES = 50 * 1024 * 1024;
const TYPES = { "image/png": ["image", "png"], "image/jpeg": ["image", "jpg"], "image/webp": ["image", "webp"], "video/mp4": ["video", "mp4"] };
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLS = "id,media_type,source_module,title,file_url,storage_path,mime_type,width,height,created_at,product_context,storage_bucket";

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const fail = (code, status, extra) => json({ ok: false, code, ...(extra || {}) }, status);
const sbH = (env, extra) => ({ apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(extra || {}) });
const sbUrl = (env, path) => `${env.SUPABASE_URL}/rest/v1/${path}`;
const redact = (t) => String(t || "").replace(/(apikey|Bearer|service_role)["'=:\s]+[A-Za-z0-9._~+\/-]{8,}/gi, "$1=***").replace(/\s+/g, " ").trim().slice(0, 300);
const clean = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const dim = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 && n <= 20000 ? n : null; };

function isPublicHttps(v) {
  try {
    const u = new URL(String(v || ""));
    const h = u.hostname.toLowerCase();
    return u.protocol === "https:" && !u.username && !u.password && !u.port && h.includes(".") && !/^(localhost|.*\.local|.*\.internal)$/.test(h) && !/^[\d.]+$/.test(h) && !h.startsWith("[");
  } catch (_) { return false; }
}
function productContext(raw) {
  const p = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [key, max] of Object.entries({ name: 500, description: 16000, visual: 8000, macro: 4000, niche: 250, specsSummary: 16000 })) {
    if (typeof p[key] === "string" && p[key].trim()) out[key] = clean(p[key], max);
  }
  if (typeof p.sourceUrl === "string" && p.sourceUrl.length <= 4000 && isPublicHttps(p.sourceUrl)) out.sourceUrl = p.sourceUrl;
  if (Array.isArray(p.imageUrls)) out.imageUrls = p.imageUrls.filter(u => typeof u === "string" && u.length <= 4000 && isPublicHttps(u)).slice(0, 12);
  if (Array.isArray(p.restrictions)) out.restrictions = p.restrictions.filter(x => typeof x === "string").slice(0, 30).map(x => clean(x, 1000));
  return out;
}
async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } }).catch(() => null);
  if (!r?.ok) return null;
  const u = await r.json().catch(() => null);
  return u && UUID_RX.test(String(u.id || "")) ? u : null;
}
// Erro real do Supabase (nunca mascarado), sem segredos.
async function dbError(r, err) {
  if (!r) return redact("Falha de rede ao falar com o Supabase: " + (err?.message || err || ""));
  const raw = await r.text().catch(() => ""); let j = null; try { j = JSON.parse(raw); } catch (_) {}
  return redact(`HTTP ${r.status}` + (j ? ` ${j.code || ""} ${j.message || ""} ${j.details || ""} ${j.hint || ""}` : " " + raw));
}

async function actList(env, user, url) {
  const type = url.searchParams.get("type") || "all";
  if (!["all", "video", "image"].includes(type)) return fail("TIPO_INVALIDO", 400);
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "60", 10) || 60));
  const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0", 10) || 0);
  const q = clean(url.searchParams.get("q"), 80).replace(/[%*,()\\]/g, " ").trim();
  let qs = `user_id=eq.${user.id}&select=${COLS}&order=created_at.desc&limit=${limit}&offset=${offset}`;
  if (type !== "all") qs += `&media_type=eq.${type}`;
  const id = url.searchParams.get("id");
  if (id !== null) { if (!UUID_RX.test(id)) return fail("ID_INVALIDO", 400); qs += "&id=eq." + id; }
  if (q) qs += `&or=(title.ilike.*${encodeURIComponent(q)}*,source_module.ilike.*${encodeURIComponent(q)}*)`;
  const r = await fetch(sbUrl(env, `user_media_library?${qs}`), { headers: sbH(env, { Prefer: "count=exact" }) }).catch((e) => ({ _err: e }));
  if (!r || r._err || !r.ok) return fail("LISTAR_FALHOU", 502, { message: "Não foi possível listar a biblioteca. Motivo: " + await dbError(r?._err ? null : r, r?._err) });
  const items = await r.json().catch(() => []);
  const total = Number(/\/(\d+)$/.exec(r.headers.get("content-range") || "")?.[1]);
  return json({ ok: true, items: await signItems(env, user.id, Array.isArray(items) ? items : []), total: Number.isFinite(total) ? total : (Array.isArray(items) ? items.length : 0), limit, offset });
}

async function sha256Hex(buf) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function findByUrl(env, uid, fileUrl) {
  const r = await fetch(sbUrl(env, `user_media_library?user_id=eq.${uid}&file_url=eq.${encodeURIComponent(fileUrl)}&select=${COLS}&limit=1`), { headers: sbH(env) }).catch(() => null);
  return r?.ok ? (await r.json().catch(() => []))?.[0] || null : null;
}
// Registra a linha evitando duplicata (mesma file_url do mesmo usuário): devolve a existente, sem criar outra.
async function register(env, uid, row) {
  const dup = await findByUrl(env, uid, row.file_url);
  if (dup) return { item: dup, duplicate: true };
  const r = await fetch(sbUrl(env, "user_media_library"), { method: "POST", headers: sbH(env, { Prefer: "return=representation" }), body: JSON.stringify({ ...row, user_id: uid }) }).catch((e) => ({ _err: e }));
  if (r?.ok) { const it = (await r.json().catch(() => []))?.[0]; if (it?.id) return { item: it, duplicate: false }; }
  const again = await findByUrl(env, uid, row.file_url); // corrida: outra requisição inseriu antes (índice único)
  if (again) return { item: again, duplicate: true };
  return { error: await dbError(r?._err ? null : r, r?._err) };
}

async function createdResponse(env, uid, item, duplicate) {
  const [result] = await signItems(env, uid, [item]);
  if (!result.file_url) return fail("LINK_INDISPONIVEL", 503, {message:"Arquivo registrado, mas o link temporário ainda não está disponível. Atualize a biblioteca."});
  return json({ok:true, duplicate, item:result});
}

async function actCreate(env, user, request) {
  let ct = String(request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  let bytes = null, mime = "", context = {};
  if (ct === "application/json") return fail("IMPORTACAO_PRIVADA_NECESSARIA", 400, {message:"Envie o arquivo binário: links externos não são armazenados como mídia privada."});
  if (ct === "multipart/form-data") {
    if (Number(request.headers.get("content-length") || 0) > MAX_BYTES + 256 * 1024) return fail("ARQUIVO_GRANDE", 413);
    const form = await request.formData().catch(() => null);
    const file = form?.get("file"), raw = form?.get("productContext") || "{}";
    if (!file || typeof file.arrayBuffer !== "function" || typeof raw !== "string" || raw.length > 256 * 1024) return fail("PAYLOAD_INVALIDO", 400);
    if (file.size > MAX_BYTES) return fail("ARQUIVO_GRANDE", 413);
    try { context = productContext(JSON.parse(raw)); } catch (_) { return fail("JSON_INVALIDO", 400); }
    ct = String(file.type || "").toLowerCase();
    bytes = await file.arrayBuffer();
  }
  const spec = TYPES[ct];
  if (!spec) return fail("TIPO_DE_ARQUIVO_INVALIDO", 415, { message: "Envie PNG, JPG, WebP ou MP4." });
  if (Number(request.headers.get("content-length") || 0) > MAX_BYTES) return fail("ARQUIVO_GRANDE", 413, { message: "Arquivo acima de 50 MB." });
  if (!bytes) bytes = await request.arrayBuffer(); mime = ct;
  if (!bytes.byteLength) return fail("ARQUIVO_VAZIO", 400);
  if (bytes.byteLength > MAX_BYTES) return fail("ARQUIVO_GRANDE", 413, { message: "Arquivo acima de 50 MB." });
  const hdr = (k) => { try { return decodeURIComponent(request.headers.get(k) || ""); } catch (_) { return ""; } };
  // Caminho determinístico pelo hash do conteúdo: o mesmo arquivo nunca é gravado/registrado duas vezes.
  const path = `library/${user.id}/${await sha256Hex(bytes)}.${spec[1]}`;
  const fileUrl = locator(env, BUCKET, path);
  const dup = await findByUrl(env, user.id, fileUrl);
  if (dup) return createdResponse(env, user.id, dup, true);
  const up = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": mime, "x-upsert": "true" }, body: bytes }).catch((e) => ({ _err: e }));
  if (!up || up._err || !up.ok) return fail("UPLOAD_FALHOU", 502, { message: "Não foi possível enviar a mídia ao Storage. Motivo: " + await dbError(up?._err ? null : up, up?._err) });
  const row = { media_type: spec[0], source_module: clean(hdr("x-source-module"), 60) || null, title: clean(hdr("x-title"), 160) || null, file_url: fileUrl, storage_path: path, storage_bucket: BUCKET, mime_type: mime, width: dim(hdr("x-width")), height: dim(hdr("x-height")), product_context: context };
  const out = await register(env, user.id, row);
  if (out.error) return fail("SALVAR_FALHOU", 502, { message: "Não foi possível salvar na biblioteca. Motivo: " + out.error });
  return createdResponse(env, user.id, out.item, out.duplicate);
}

async function actDelete(env, user, url) {
  const id = String(url.searchParams.get("id") || "");
  if (!UUID_RX.test(id)) return fail("ID_INVALIDO", 400);
  const r = await fetch(sbUrl(env, `user_media_library?id=eq.${id}&user_id=eq.${user.id}&select=id,storage_path,storage_bucket`), { headers: sbH(env) }).catch(() => null);
  const row = r?.ok ? (await r.json().catch(() => []))?.[0] : null;
  if (!row) return fail("NAO_ENCONTRADO", 404);
  const scheduled = await fetch(sbUrl(env, `scheduled_posts?user_id=eq.${user.id}&media_url=eq.${encodeURIComponent(libraryRef(id))}&status=eq.pending&select=id&limit=1`),{headers:sbH(env)}).catch(()=>null);
  const pending=scheduled?.ok?await scheduled.json().catch(()=>null):null;
  if(!Array.isArray(pending)) return fail("AGENDAMENTO_INDISPONIVEL",503,{message:"Não foi possível verificar os agendamentos. Tente novamente."});
  if(pending.length) return fail("MIDIA_AGENDADA",409,{message:"Esta mídia possui publicação agendada. Cancele o agendamento antes de excluir."});
  const d = await fetch(sbUrl(env, `user_media_library?id=eq.${id}&user_id=eq.${user.id}`), { method: "DELETE", headers: sbH(env) }).catch((e) => ({ _err: e }));
  if (!d || d._err || !d.ok) return fail("EXCLUIR_FALHOU", 502, { message: "Não foi possível excluir. Motivo: " + await dbError(d?._err ? null : d, d?._err) });
  let storageDeleted = false;
  // Só apaga o arquivo se pertence ao usuário (prefixo library/<uid>/) e nenhum outro item o referencia.
  if ([BUCKET, LEGACY_BUCKET].includes(row.storage_bucket) && ownedPath(user.id, row.storage_path)) {
    const rest = await fetch(sbUrl(env, `user_media_library?storage_path=eq.${encodeURIComponent(row.storage_path)}&storage_bucket=eq.${row.storage_bucket}&select=id&limit=1`), { headers: sbH(env) }).catch(() => null);
    const still = rest?.ok ? (await rest.json().catch(() => null)) : null;
    if (Array.isArray(still) && !still.length) {
      const s = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${row.storage_bucket}/${row.storage_path}`, { method: "DELETE", headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } }).catch(() => null);
      storageDeleted = !!s?.ok;
    }
  }
  return json({ ok: true, deleted: id, storageDeleted });
}

export async function onRequestOptions() { return new Response(null, { status: 204 }); }
async function handle({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return fail("SERVIDOR_NAO_CONFIGURADO", 503);
  try {
    const user = await authUser(env, request);
    if (!user) return fail("NAO_AUTENTICADO", 401);
    const url = new URL(request.url);
    if (request.method === "GET") return await actList(env, user, url);
    if (request.method === "POST") return await actCreate(env, user, request);
    if (request.method === "DELETE") return await actDelete(env, user, url);
    return fail("METODO_INVALIDO", 405);
  } catch (e) { return fail("ERRO_INTERNO", 500, { message: redact(e?.message) }); }
}
export const onRequestGet = handle, onRequestPost = handle, onRequestDelete = handle;
