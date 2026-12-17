/* NEXORA.AI — MINHA BIBLIOTECA v3 (rota /api/library). Privada por usuário.
 * - Dono SEMPRE do token (/auth/v1/user). O corpo nunca define user_id.
 * - Bytes das imagens no Storage PRIVADO (NX_LIBRARY_BUCKET, padrão "nx-library-private"); o banco guarda só metadados/referências.
 * - Cota ATÔMICA: nx_library_reserve (trava por usuário) antes do upload; nx_library_commit grava registro e consome a reserva na mesma transação.
 * - Consistência: objetos antigos só são removidos DEPOIS do commit; falhas removem só o que foi enviado nesta operação.
 * - Exclusão em dois estágios (status 'deleting' → arquivos → linha); reconcile finaliza pendências e órfãos antigos.
 * - Validação real de PNG (CRC, IHDR/IEND), JPEG (SOF, EOI) e WEBP (RIFF, VP8/VP8L/VP8X). Hero: PNG/WEBP com alfa e 720×1280.
 * - Imagens remotas: allowlist de CDN do marketplace, HTTPS, sem IP privado, redirecionamentos revalidados, limites e formato.
 * - Nenhuma chamada a fornecedor de mídia; nenhuma cobrança.
 * Ações (POST JSON): list {q?, cursor?, limit?} · get {id} · save {id?, name, link, externalId?, data, images, remoteImages?} · delete {id} · repair {id} · reconcile {}. */
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const BUCKET_DEFAULT = "nx-library-private";
const KINDS = ["original", "clean", "transparent", "side", "listing", "thumb"];
const MAX_IMG = 8 * 1024 * 1024;
const MAX_THUMB = 256 * 1024;
const MAX_REMOTE = 3 * 1024 * 1024;
const MAX_REMOTE_COUNT = 12;
const MAX_REQ_BYTES = 40 * 1024 * 1024;
const MAX_DIM = 4096;
const HERO_W = 720, HERO_H = 1280;
const QUOTA_DEFAULT_MB = 300;
const SIGN_TTL = 600;
const ORPHAN_AGE_MS = 15 * 60 * 1000;
const PAGE_DEFAULT = 24, PAGE_MAX = 50;
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DURL_RX = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;
const BUCKET_RX = /^[a-z0-9][a-z0-9_-]{2,62}$/;
const ISO_RX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;
// Mesma allowlist de CDN do proxy de imagem do motor (generate.js › PROXY_IMAGE_HOSTS_RX). Cópia deliberada: generate.js é arquivo congelado.
const REMOTE_HOSTS_RX = /(^|\.)(tiktokcdn(-us|-eu)?\.com|ttcdn(-us|-eu)?\.com|tiktokv\.(com|us)|ibytedtos\.com|byteoversea\.com|ttwstatic\.com|muscdn\.com|byteimg\.com|ibyteimg\.com|shopee\.(com|com\.br|com\.mx|sg|co\.id|ph|vn|co\.th|tw)|shopeemobile\.com|susercontent\.com|mlstatic\.com|mercadolibre\.com(\.[a-z]{2})?|mercadolivre\.com\.br|media-amazon\.com|ssl-images-amazon\.com|alicdn\.com|aliexpress\.(com|us)|aliexpress-media\.com|magazineluiza\.com\.br)$/i;

export async function onRequestOptions() { return new Response(null, { status: 204, headers: CORS }); }

// ---------- auth & configuração ----------
async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u && UUID_RX.test(String(u.id || "")) ? u : null;
}
function cfg(env) {
  const bucket = String(env.NX_LIBRARY_BUCKET || BUCKET_DEFAULT).trim();
  const q = Number(env.NX_LIBRARY_QUOTA_MB);
  return { bucket: BUCKET_RX.test(bucket) ? bucket : BUCKET_DEFAULT, quotaBytes: (q > 0 ? q : QUOTA_DEFAULT_MB) * 1024 * 1024 };
}

// ---------- banco (service role; tabela/função ausente ⇒ LIB_MISSING) ----------
async function sb(env, table, qs, init = {}) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${table}${qs}`, {
    ...init,
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(init.headers || {}) },
    signal: AbortSignal.timeout(8000),
  });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (_) {}
  if (!r.ok && (r.status === 404 || /PGRST205|42P01|PGRST202|does not exist/i.test(text))) throw Object.assign(new Error("LIB_MISSING"), { missing: true });
  return { ok: r.ok, status: r.status, data, text };
}
const lib = (env, qs, init) => sb(env, "nx_product_library", qs, init);
async function rpc(env, fn, args) {
  const r = await sb(env, `rpc/${fn}`, "", { method: "POST", body: JSON.stringify(args) });
  return r;
}

// ---------- Storage privado ----------
const encPath = (p) => p.split("/").map(encodeURIComponent).join("/");
const stHeaders = (env, extra) => ({ apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, ...(extra || {}) });
async function stUpload(env, bucket, path, bytes, mime) {
  const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${bucket}/${encPath(path)}`, {
    method: "POST", headers: stHeaders(env, { "Content-Type": mime, "x-upsert": "true", "Cache-Control": "max-age=31536000" }), body: bytes, signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    if (r.status === 404 && /bucket/i.test(t)) throw Object.assign(new Error("LIB_STORAGE_MISSING"), { storageMissing: true });
    return false;
  }
  return true;
}
async function stSign(env, bucket, path) {
  const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/sign/${bucket}/${encPath(path)}`, {
    method: "POST", headers: stHeaders(env, { "Content-Type": "application/json" }), body: JSON.stringify({ expiresIn: SIGN_TTL }), signal: AbortSignal.timeout(8000),
  });
  const d = await r.json().catch(() => null);
  const s = d && (d.signedURL || d.signedUrl);
  return r.ok && s ? `${env.SUPABASE_URL}/storage/v1${s}` : "";
}
async function stExists(env, bucket, path) {
  const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/info/${bucket}/${encPath(path)}`, { headers: stHeaders(env), signal: AbortSignal.timeout(8000) });
  return r.ok;
}
async function stDelete(env, bucket, paths) {
  if (!paths.length) return true;
  const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${bucket}`, {
    method: "DELETE", headers: stHeaders(env, { "Content-Type": "application/json" }), body: JSON.stringify({ prefixes: paths }), signal: AbortSignal.timeout(15000),
  });
  return r.ok;
}
async function stList(env, bucket, prefix) {
  const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/list/${bucket}`, {
    method: "POST", headers: stHeaders(env, { "Content-Type": "application/json" }), body: JSON.stringify({ prefix, limit: 1000, offset: 0, sortBy: { column: "name", order: "asc" } }), signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw new Error("STORAGE_LIST");
  return (await r.json().catch(() => [])) || [];
}

// ---------- utilidades ----------
const txt = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function sha256Hex(bytes) { return hex(await crypto.subtle.digest("SHA-256", bytes)); }
function safeLink(v) {
  const s = txt(v, 800);
  if (!s) return "";
  try { const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); return /^https?:$/.test(u.protocol) ? u.toString().slice(0, 800) : ""; } catch (_) { return ""; }
}
function identify(link, hintId) {
  if (!link) return { platform: "manual", externalId: "", key: "" };
  let u; try { u = new URL(link); } catch (_) { return { platform: "other", externalId: "", key: "" }; }
  const h = u.hostname.toLowerCase().replace(/^www\./, ""), p = u.pathname;
  let platform = "other", externalId = "";
  if (/(^|\.)tiktok\.com$/.test(h)) {
    platform = "tiktok";
    const m = /\/product\/(\d{6,24})/.exec(p);
    if (m) externalId = m[1];
    else if (/^\d{6,24}$/.test(String(hintId || ""))) externalId = String(hintId);
  } else if (/(^|\.)(shopee\.[a-z.]+|shopeemobile\.com)$/.test(h)) {
    platform = "shopee";
    const m = /-i\.(\d+)\.(\d+)/.exec(p); if (m) externalId = `${m[1]}.${m[2]}`;
  } else if (/(^|\.)(mercadolivre\.com\.br|mercadolibre\.com(\.[a-z]{2})?)$/.test(h)) {
    platform = "mercadolivre";
    const m = /(MLB)-?(\d{6,})/i.exec(p); if (m) externalId = `MLB${m[2]}`;
  }
  const key = externalId
    ? `${platform}:${externalId}`
    : `link:${h}${p.replace(/\/+$/, "").toLowerCase()}`.replace(/[^a-z0-9:._\/-]/g, "_").slice(0, 200);
  return { platform, externalId, key };
}

// ---------- validação de imagens (estrutura real, não só assinatura) ----------
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b, from, to) { let c = 0xffffffff; for (let i = from; i < to; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
const ascii = (b, from, to) => String.fromCharCode(...b.subarray(from, to));
function pngInfo(b) {
  const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 33 || SIG.some((v, i) => b[i] !== v)) return { error: "PNG inválido." };
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let p = 8, first = true, w = 0, h = 0, ct = 0, trns = false, idat = false, ended = false;
  while (p + 12 <= b.length) {
    const len = dv.getUint32(p);
    const type = ascii(b, p + 4, p + 8);
    if (p + 12 + len > b.length) return { error: "PNG truncado." };
    if (crc32(b, p + 4, p + 8 + len) !== dv.getUint32(p + 8 + len)) return { error: "PNG corrompido (checksum de bloco inválido)." };
    if (first) {
      if (type !== "IHDR" || len !== 13) return { error: "PNG sem cabeçalho IHDR." };
      w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); ct = b[p + 17];
      if (![0, 2, 3, 4, 6].includes(ct)) return { error: "PNG com tipo de cor inválido." };
      first = false;
    }
    if (type === "tRNS") trns = true;
    if (type === "IDAT") idat = true;
    p += 12 + len;
    if (type === "IEND") { ended = true; break; }
  }
  if (!ended || !idat) return { error: "PNG incompleto (sem IDAT/IEND)." };
  if (p !== b.length) return { error: "PNG com bytes após IEND." };
  return { w, h, alpha: trns || ct === 4 || ct === 6 };
}
function jpegInfo(b) {
  if (b.length < 20 || b[0] !== 0xff || b[1] !== 0xd8) return { error: "JPEG inválido." };
  if (b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) return { error: "JPEG incompleto (sem EOI)." };
  let p = 2;
  while (p + 4 <= b.length) {
    if (b[p] !== 0xff) return { error: "JPEG corrompido (marcador inválido)." };
    const m = b[p + 1];
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { p += 2; continue; }
    const len = (b[p + 2] << 8) | b[p + 3];
    if (len < 2 || p + 2 + len > b.length) return { error: "JPEG corrompido (segmento inválido)." };
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      const h = (b[p + 5] << 8) | b[p + 6], w = (b[p + 7] << 8) | b[p + 8];
      if (!w || !h) return { error: "JPEG sem dimensões." };
      return { w, h, alpha: false };
    }
    if (m === 0xda) break;
    p += 2 + len;
  }
  return { error: "JPEG sem marcador de dimensões (SOF)." };
}
function webpInfo(b) {
  if (b.length < 30 || ascii(b, 0, 4) !== "RIFF" || ascii(b, 8, 12) !== "WEBP") return { error: "WEBP inválido." };
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (dv.getUint32(4, true) + 8 !== b.length) return { error: "WEBP com tamanho RIFF inconsistente (corrompido)." };
  const kind = ascii(b, 12, 16);
  if (kind === "VP8X") {
    const flags = b[20];
    return { w: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), h: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)), alpha: (flags & 0x10) !== 0 };
  }
  if (kind === "VP8L") {
    if (b[20] !== 0x2f) return { error: "WEBP VP8L inválido." };
    const bits = dv.getUint32(21, true);
    return { w: (bits & 0x3fff) + 1, h: ((bits >>> 14) & 0x3fff) + 1, alpha: ((bits >>> 28) & 1) === 1 };
  }
  if (kind === "VP8 ") {
    if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return { error: "WEBP VP8 inválido." };
    return { w: (b[26] | (b[27] << 8)) & 0x3fff, h: (b[28] | (b[29] << 8)) & 0x3fff, alpha: false };
  }
  return { error: "WEBP sem chunk de imagem reconhecido." };
}
function imageMeta(b) {
  let s = null, info;
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50) { s = { mime: "image/png", ext: "png" }; info = pngInfo(b); }
  else if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8) { s = { mime: "image/jpeg", ext: "jpg" }; info = jpegInfo(b); }
  else if (b.length > 12 && ascii(b, 0, 4) === "RIFF") { s = { mime: "image/webp", ext: "webp" }; info = webpInfo(b); }
  else return { error: "Conteúdo não é PNG, JPEG ou WEBP." };
  if (info.error) return { error: info.error };
  if (!info.w || !info.h) return { error: "Imagem sem dimensões válidas." };
  if (info.w > MAX_DIM || info.h > MAX_DIM) return { error: `Dimensão acima de ${MAX_DIM}px.` };
  return { mime: s.mime, ext: s.ext, bytes: b.length, w: info.w, h: info.h, alpha: Boolean(info.alpha) };
}
function decodeDataUrl(s, maxBytes) {
  if (typeof s !== "string") return { error: "Imagem inválida." };
  const m = DURL_RX.exec(s);
  if (!m) return { error: "Formato não suportado (use PNG, JPEG ou WEBP em base64)." };
  if (s.length > Math.ceil(maxBytes * 4 / 3) + 64) return { error: "Imagem acima do limite de tamanho." };
  const bin = atob(m[2]);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  if (b.length > maxBytes) return { error: "Imagem acima do limite de tamanho." };
  const meta = imageMeta(b);
  if (meta.error) return meta;
  if (meta.mime !== m[1]) return { error: "Tipo declarado não confere com o conteúdo." };
  return { bytes: b, meta };
}
// Hero: fundo removido de verdade (alfa) e formato fixo 720×1280 do motor
function heroError(meta) {
  if (!meta.alpha) return "Hero sem transparência (PNG com alfa ou WEBP com alfa são obrigatórios).";
  if (meta.w !== HERO_W || meta.h !== HERO_H) return `Hero deve ser ${HERO_W}×${HERO_H} (recebido ${meta.w}×${meta.h}).`;
  return "";
}

// ---------- imagens remotas: SSRF, redirecionamento revalidado, limite e formato ----------
class RemoteError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
function isPrivateHost(host) {
  const h = String(host || "").toLowerCase();
  if (!h || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || !h.includes(".")) return true;
  if (h.includes(":") || h.startsWith("[")) return true;
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
  }
  return false;
}
function assertRemoteUrl(u) {
  if (u.protocol !== "https:") throw new RemoteError("REMOTE_BLOCKED", "Só HTTPS.");
  if (u.username || u.password) throw new RemoteError("REMOTE_BLOCKED", "URL com credenciais.");
  if (u.port && u.port !== "443") throw new RemoteError("REMOTE_BLOCKED", "Porta não permitida.");
  if (isPrivateHost(u.hostname) || !REMOTE_HOSTS_RX.test(u.hostname)) throw new RemoteError("REMOTE_BLOCKED", "Domínio de imagem não permitido.");
}
async function readLimited(r, max) {
  const reader = r.body.getReader();
  const chunks = []; let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) { try { await reader.cancel(); } catch (_) {} throw new RemoteError("REMOTE_TOO_LARGE", "Imagem remota acima do limite."); }
    chunks.push(value);
  }
  const out = new Uint8Array(n); let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}
async function fetchRemoteImage(startUrl, fetchFn = fetch) {
  let u = new URL(startUrl);
  for (let hop = 0; hop <= 3; hop++) {
    assertRemoteUrl(u);
    const r = await fetchFn(u.toString(), {
      redirect: "manual",
      headers: { Accept: "image/png,image/jpeg,image/webp,image/*;q=0.8", "User-Agent": "Mozilla/5.0", Referer: /tiktok|byte|muscdn|ttw/i.test(u.hostname) ? "https://www.tiktok.com/" : `${u.origin}/` },
      signal: AbortSignal.timeout(12000),
    });
    if (r.status >= 300 && r.status < 400) {
      const loc = r.headers.get("location");
      if (!loc) throw new RemoteError("REMOTE_FAILED", "Redirecionamento sem destino.");
      u = new URL(loc, u);
      continue;
    }
    if (!r.ok) throw new RemoteError("REMOTE_FAILED", `Loja respondeu HTTP ${r.status}.`);
    const cl = Number(r.headers.get("content-length") || 0);
    if (cl > MAX_REMOTE) throw new RemoteError("REMOTE_TOO_LARGE", "Imagem remota acima do limite.");
    const bytes = await readLimited(r, MAX_REMOTE);
    const meta = imageMeta(bytes);
    if (meta.error) throw new RemoteError("REMOTE_FORMAT", meta.error);
    return { bytes, meta, host: u.hostname };
  }
  throw new RemoteError("REMOTE_BLOCKED", "Redirecionamentos demais.");
}

// ---------- cota e uso ----------
async function quotaLimit(env, uid, c) {
  try {
    const r = await sb(env, "nx_library_quota", `?user_id=eq.${uid}&select=max_bytes&limit=1`);
    const v = r.ok && r.data && r.data[0] && Number(r.data[0].max_bytes);
    if (v > 0) return v;
  } catch (e) { if (!e.missing) throw e; }
  return c.quotaBytes;
}
async function usageOf(env, uid) {
  const r = await rpc(env, "nx_library_usage", { p_user: uid });
  if (!r.ok) throw Object.assign(new Error("LIB_READ"), { read: true });
  return Number(r.data) || 0;
}
const rowBytes = (row) => Number(row.bytes) || 0;
const galleryBytes = (g) => (Array.isArray(g) ? g : []).reduce((a, x) => a + (Number(x.bytes) || 0), 0);
const imagesBytes = (imgs) => Object.values(imgs || {}).reduce((a, m) => a + (Number(m.bytes) || 0), 0);

// ---------- helpers de gravação ----------
// Limpeza de falha: NUNCA remove caminho que a linha atual continua referenciando (conteúdo idêntico reaproveita o caminho)
async function cleanupUploaded(env, bucket, paths, protectedPaths = []) {
  const keep = new Set(protectedPaths);
  const del = paths.filter((p) => !keep.has(p));
  if (del.length) await stDelete(env, bucket, del).catch(() => false);
}
function mapCommitError(r) {
  if (/RESERVATION_LOST/.test(r.text || "")) return J({ error: "A reserva de armazenamento expirou. Tente salvar de novo.", code: "LIB_RESERVATION_LOST" }, 409);
  if (r.status === 409 || /23505|duplicate key/i.test(r.text || "")) return J({ error: "Este produto já está na sua biblioteca com outro registro.", code: "LIB_DUPLICATE" }, 409);
  return J({ error: "Não consegui salvar na biblioteca agora.", code: "LIB_WRITE" }, 502);
}
// Sobe os objetos NOVOS (caminho = hash do conteúdo; nunca sobrescreve objeto existente de outro conteúdo)
async function uploadBlobs(env, bucket, uid, rowId, items, uploaded) {
  const out = {};
  for (const it of items) {
    const sha = await sha256Hex(it.bytes);
    const path = `${uid}/${rowId}/${it.label}-${sha.slice(0, 16)}.${it.meta.ext}`;
    if (!(await stUpload(env, bucket, path, it.bytes, it.meta.mime))) throw new Error("UPLOAD");
    uploaded.push(path);
    out[it.key] = { path, mime: it.meta.mime, bytes: it.bytes.length, w: it.meta.w, h: it.meta.h, alpha: it.meta.alpha, sha256: sha, host: it.host || null, sourceUrl: it.sourceUrl || null };
  }
  return out;
}
const pathsOf = (images, gallery) => [...Object.values(images || {}).map((m) => m && m.path), ...(Array.isArray(gallery) ? gallery.map((g) => g.path) : [])].filter(Boolean);
function cleanData(raw) {
  const d = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const k of ["desc", "macro", "specs", "orientation", "directorProfile", "commercialName"]) if (d[k] != null) out[k] = txt(d[k], 4000);
  out.restrictions = Array.isArray(d.restrictions) ? d.restrictions.slice(0, 20).map((x) => txt(x, 300)).filter(Boolean) : [];
  return out;
}

// Grava a linha de forma atômica (commit RPC) e só então remove objetos substituídos.
async function persistRow(env, uid, c, { res, row, uploaded, oldImages, oldGallery, liveAfter }) {
  const r = await rpc(env, "nx_library_commit", { p_user: uid, p_res: res, p_row: row });
  if (!r.ok) {
    await cleanupUploaded(env, c.bucket, uploaded, pathsOf(oldImages, oldGallery));
    await rpc(env, "nx_library_release", { p_user: uid, p_res: res }).catch(() => {});
    return { error: mapCommitError(r) };
  }
  const oldPaths = pathsOf(oldImages, oldGallery).filter((p) => !liveAfter.has(p));
  let orphans = 0;
  if (oldPaths.length) { const okDel = await stDelete(env, c.bucket, oldPaths).catch(() => false); if (!okDel) orphans = oldPaths.length; }
  return { data: r.data, orphans };
}

// ---------- ações ----------
async function libSave(env, uid, body, c) {
  const name = txt(body.name, 160);
  if (!name) return J({ error: "Informe o nome do produto.", code: "LIB_NAME" }, 400);
  const link = safeLink(body.link);
  const ident = identify(link, body.externalId);
  let target = null;
  if (body.id !== undefined && body.id !== null && body.id !== "") {
    if (!UUID_RX.test(String(body.id))) return J({ error: "Produto inválido.", code: "LIB_ID" }, 400);
    const r = await lib(env, `?id=eq.${body.id}&user_id=eq.${uid}&select=*&limit=1`);
    if (!r.ok) return J({ error: "Não consegui consultar a biblioteca agora.", code: "LIB_READ" }, 502);
    target = (r.data || [])[0] || null;
    if (!target) return J({ error: "Produto não encontrado na sua biblioteca.", code: "LIB_NOT_FOUND" }, 404);
  } else if (ident.key) {
    const r = await lib(env, `?user_id=eq.${uid}&product_key=eq.${encodeURIComponent(ident.key)}&select=*&limit=1`);
    if (!r.ok) return J({ error: "Não consegui consultar a biblioteca agora.", code: "LIB_READ" }, 502);
    target = (r.data || [])[0] || null;
  }
  if (target && target.status === "deleting") return J({ error: "Este produto está sendo excluído. Tente de novo em instantes.", code: "LIB_BUSY" }, 409);
  const productKey = ident.key || (target && target.product_key) || `manual:${crypto.randomUUID()}`;

  // 1) validação completa dos bytes enviados (antes de qualquer rede/armazenamento)
  const incoming = {};
  let reqBytes = 0;
  const src = body.images && typeof body.images === "object" ? body.images : {};
  for (const k of KINDS) {
    if (!src[k]) continue;
    const d = decodeDataUrl(src[k], k === "thumb" ? MAX_THUMB : MAX_IMG);
    if (d.error) return J({ error: `${d.error} (${k})`, code: "LIB_IMAGE" }, 400);
    if (k === "transparent") {
      const he = heroError(d.meta);
      if (he) return J({ error: he, code: "LIB_HERO" }, 400);
    }
    incoming[k] = d;
    reqBytes += d.bytes.length;
  }
  const oldImages = (target && target.images) || {};
  if (!incoming.transparent && !oldImages.transparent)
    return J({ error: "Salve somente produtos com Hero PNG pronto (processamento concluído).", code: "LIB_NOT_READY" }, 400);

  // 2) galeria remota: validada antes de cada fetch; falhas individuais não derrubam o salvamento
  const remoteUrls = Array.isArray(body.remoteImages) ? body.remoteImages.slice(0, MAX_REMOTE_COUNT).map((x) => String(x || "")) : [];
  const gallery = [], skipped = [];
  for (const raw of remoteUrls) {
    let u;
    try { u = new URL(raw); assertRemoteUrl(u); } catch (_) { skipped.push({ reason: "REMOTE_BLOCKED" }); continue; }
    try {
      const f = await fetchRemoteImage(u.toString());
      gallery.push({ bytes: f.bytes, meta: f.meta, host: f.host, sourceUrl: u.toString() });
      reqBytes += f.bytes.length;
    } catch (e) { skipped.push({ reason: e.code || "REMOTE_FAILED" }); }
  }
  if (reqBytes > MAX_REQ_BYTES) return J({ error: "Produto grande demais numa única requisição.", code: "LIB_TOO_LARGE" }, 413);

  // 3) composição final da linha (o que sobra + o que é novo)
  const rowId = target ? target.id : crypto.randomUUID();
  const keptKeys = KINDS.filter((k) => !incoming[k] && oldImages[k]);
  const images = {};
  for (const k of keptKeys) images[k] = oldImages[k];
  const galleryReplaced = gallery.length > 0;
  const oldGallery = Array.isArray(target && target.gallery) ? target.gallery : [];
  const keptGallery = galleryReplaced ? [] : oldGallery;
  const rowTotal = imagesBytes(images) + Object.values(incoming).reduce((a, d) => a + d.bytes.length, 0) + galleryBytes(keptGallery) + gallery.reduce((a, g) => a + g.bytes.length, 0);

  // 4) RESERVA ATÔMICA de cota (exclui o próprio registro: o que ele ocupa hoje é substituído)
  const limit = await quotaLimit(env, uid, c);
  const rr = await rpc(env, "nx_library_reserve", { p_user: uid, p_bytes: rowTotal, p_limit: limit, p_exclude: target ? target.id : null });
  if (!rr.ok) return J({ error: "Não consegui reservar armazenamento agora. Tente de novo.", code: "LIB_READ" }, 502);
  const res = rr.data;
  if (!res) {
    const used = await usageOf(env, uid).catch(() => 0);
    return J({ error: "Cota de armazenamento da biblioteca atingida. Exclua produtos antigos para continuar.", code: "LIB_QUOTA", usedBytes: used, limitBytes: limit }, 413);
  }

  // 5) upload dos objetos novos (em caso de falha, remove só o que foi enviado aqui e libera a reserva)
  const uploaded = [];
  let newImages, newGallery;
  try {
    const items = [];
    for (const k of Object.keys(incoming)) items.push({ key: k, label: k, bytes: incoming[k].bytes, meta: incoming[k].meta });
    newImages = await uploadBlobs(env, c.bucket, uid, rowId, items, uploaded);
    newGallery = Object.values(await uploadBlobs(env, c.bucket, uid, rowId, gallery.map((g, i) => ({ key: "g" + i, label: "gallery", bytes: g.bytes, meta: g.meta, host: g.host, sourceUrl: g.sourceUrl })), uploaded));
  } catch (e) {
    await cleanupUploaded(env, c.bucket, uploaded, pathsOf(oldImages, oldGallery));
    await rpc(env, "nx_library_release", { p_user: uid, p_res: res }).catch(() => {});
    if (e && e.storageMissing) return J({ error: "Armazenamento da biblioteca não configurado (bucket privado ausente).", code: "LIB_STORAGE_MISSING" }, 503);
    return J({ error: "Não consegui gravar as imagens agora.", code: "LIB_STORAGE" }, 502);
  }
  Object.assign(images, newImages);
  const finalGallery = galleryReplaced ? newGallery : keptGallery;
  const bytes = imagesBytes(images) + galleryBytes(finalGallery);
  const live = new Set(pathsOf(images, finalGallery));
  const row = {
    id: rowId, platform: ident.platform, external_id: ident.externalId || null, product_key: productKey, name, link: link || null,
    data: cleanData(body.data), images, gallery: finalGallery, bytes,
  };
  const p = await persistRow(env, uid, c, { res, row, uploaded, oldImages, oldGallery: galleryReplaced ? oldGallery : [], liveAfter: live });
  if (p.error) return p.error;
  const used = await usageOf(env, uid).catch(() => null);
  return J({
    ok: true, id: rowId, action: target ? "updated" : "created", duplicate: Boolean(target),
    platform: ident.platform, bytes, usedBytes: used, limitBytes: limit,
    galleryKept: finalGallery.length, gallerySkipped: skipped.length, orphans: p.orphans,
  });
}

async function signedFor(env, c, meta) {
  if (!meta || !meta.path) return { url: "", available: false };
  const url = await stSign(env, c.bucket, meta.path);
  return { url, available: Boolean(url) };
}

function encodeCursor(row) { return btoa(JSON.stringify({ u: row.updated_at, i: row.id })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function decodeCursor(s) {
  try {
    const j = JSON.parse(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")));
    if (ISO_RX.test(j.u) && UUID_RX.test(j.i)) return j;
  } catch (_) {}
  return null;
}
// Busca: só letras, números, espaço, ponto e hífen (sem curingas, vírgulas, parênteses ou aspas no filtro)
const safeSearch = (q) => txt(q, 60).replace(/[^\p{L}\p{N} .-]/gu, " ").replace(/\s+/g, " ").trim();

async function libList(env, uid, body, c) {
  const limit = Math.min(PAGE_MAX, Math.max(1, Math.floor(Number(body.limit)) || PAGE_DEFAULT));
  const q = safeSearch(body.q);
  let cur = null;
  if (body.cursor) { cur = decodeCursor(body.cursor); if (!cur) return J({ error: "Página inválida.", code: "LIB_CURSOR" }, 400); }
  const conds = [];
  if (q) conds.push(`or(name.ilike."*${q}*",link.ilike."*${q}*")`);
  if (cur) conds.push(`or(updated_at.lt."${cur.u}",and(updated_at.eq."${cur.u}",id.lt.${cur.i}))`);
  let qs = `?user_id=eq.${uid}&status=eq.active&select=id,name,link,platform,updated_at,images,bytes&order=updated_at.desc,id.desc&limit=${limit + 1}`;
  // Valor do filtro SEMPRE codificado: o cursor traz "+00:00" (timestamptz) e, sem encodeURIComponent, o "+" chega ao PostgREST como espaço → timestamp inválido → 502 na 2ª página.
  if (conds.length) qs += `&and=${encodeURIComponent(`(${conds.join(",")})`)}`;
  const r = await lib(env, qs);
  if (!r.ok) return J({ error: "Não consegui carregar a biblioteca agora.", code: "LIB_READ" }, 502);
  const rows = r.data || [];
  const page = rows.slice(0, limit);
  const items = await Promise.all(page.map(async (x) => {
    const th = await signedFor(env, c, x.images && x.images.thumb);
    return { id: x.id, name: x.name, link: x.link || "", platform: x.platform || "", updatedAt: x.updated_at, bytes: rowBytes(x), thumb: th.url };
  }));
  const nextCursor = rows.length > limit ? encodeCursor(page[page.length - 1]) : null;
  const usedBytes = await usageOf(env, uid).catch(() => null);
  const limitBytes = await quotaLimit(env, uid, c);
  return J({ ok: true, items, count: items.length, nextCursor, usedBytes, limitBytes });
}

async function loadRow(env, uid, id, { anyStatus = false } = {}) {
  if (!UUID_RX.test(String(id || ""))) return { error: J({ error: "Produto inválido.", code: "LIB_ID" }, 400) };
  const r = await lib(env, `?id=eq.${id}&user_id=eq.${uid}${anyStatus ? "" : "&status=eq.active"}&select=*&limit=1`);
  const row = r.ok ? (r.data || [])[0] : null;
  if (!row) return { error: J({ error: "Produto não encontrado na sua biblioteca.", code: "LIB_NOT_FOUND" }, 404) };
  return { row };
}

async function libGet(env, uid, body, c) {
  const got = await loadRow(env, uid, body.id);
  if (got.error) return got.error;
  const row = got.row, images = {};
  for (const k of Object.keys(row.images || {})) {
    const m = row.images[k], s = await signedFor(env, c, m);
    images[k] = { url: s.url, available: s.available, mime: m.mime, w: m.w, h: m.h, alpha: Boolean(m.alpha), bytes: m.bytes };
  }
  const gallery = [];
  for (const g of Array.isArray(row.gallery) ? row.gallery : []) {
    const s = await signedFor(env, c, g);
    gallery.push({ url: s.url, available: s.available, mime: g.mime, w: g.w, h: g.h, host: g.host, bytes: g.bytes });
  }
  return J({ ok: true, item: { id: row.id, name: row.name, link: row.link || "", platform: row.platform || "", data: row.data || {}, images, gallery, bytes: rowBytes(row), updatedAt: row.updated_at } });
}

// Recuperação: re-baixa SÓ fotos da galeria cuja origem remota é conhecida. Fotos processadas exigem reprocessamento (sem chamadas pagas).
async function libRepair(env, uid, body, c) {
  const got = await loadRow(env, uid, body.id);
  if (got.error) return got.error;
  const row = got.row;
  const gallery = Array.isArray(row.gallery) ? row.gallery.slice() : [];
  const missingImages = [];
  for (const k of Object.keys(row.images || {})) if (!(await stExists(env, c.bucket, row.images[k].path))) missingImages.push(k);
  const toFetch = [];
  for (let i = 0; i < gallery.length; i++) if (!(await stExists(env, c.bucket, gallery[i].path))) toFetch.push(i);
  let repaired = 0, failed = 0;
  if (toFetch.length) {
    const fetched = [];
    for (const i of toFetch) {
      try { const f = await fetchRemoteImage(gallery[i].sourceUrl); fetched.push({ i, f }); } catch (_) { failed++; }
    }
    const add = fetched.reduce((a, x) => a + x.f.bytes.length, 0);
    if (fetched.length) {
      const rowTotal = imagesBytes(row.images) + galleryBytes(gallery) - toFetch.reduce((a, i) => a + (Number(gallery[i].bytes) || 0), 0) + add;
      const rr = await rpc(env, "nx_library_reserve", { p_user: uid, p_bytes: rowTotal, p_limit: await quotaLimit(env, uid, c), p_exclude: row.id });
      if (!rr.ok || !rr.data) return J({ error: rr.ok ? "Cota de armazenamento atingida: não há espaço para recuperar as fotos." : "Não consegui reservar armazenamento agora.", code: rr.ok ? "LIB_QUOTA" : "LIB_READ" }, rr.ok ? 413 : 502);
      const uploaded = [];
      try {
        for (const { i, f } of fetched) {
          const up = await uploadBlobs(env, c.bucket, uid, row.id, [{ key: "g" + i, label: "gallery", bytes: f.bytes, meta: f.meta, host: f.host, sourceUrl: gallery[i].sourceUrl }], uploaded);
          gallery[i] = up["g" + i];
          repaired++;
        }
      } catch (_) {
        await cleanupUploaded(env, c.bucket, uploaded, pathsOf(row.images, gallery));
        await rpc(env, "nx_library_release", { p_user: uid, p_res: rr.data }).catch(() => {});
        return J({ error: "Não consegui gravar as fotos recuperadas.", code: "LIB_STORAGE" }, 502);
      }
      // Caminhos content-addressed: a foto re-baixada pode ter o MESMO conteúdo (mesmo caminho) → nunca apagar um caminho que a linha nova ainda referencia.
      const liveNow = new Set(gallery.map((g) => g && g.path));
      const oldPaths = [...new Set(toFetch.map((i) => got.row.gallery[i].path))].filter((p) => p && !liveNow.has(p));
      const bytes = imagesBytes(row.images) + galleryBytes(gallery);
      const p = await persistRow(env, uid, c, { res: rr.data, row: { id: row.id, platform: row.platform, external_id: row.external_id, product_key: row.product_key, name: row.name, link: row.link, data: row.data, images: row.images, gallery, bytes }, uploaded, oldImages: {}, oldGallery: [], liveAfter: new Set() });
      if (p.error) return p.error;
      if (oldPaths.length) await stDelete(env, c.bucket, oldPaths).catch(() => false);
    }
  }
  return J({ ok: true, repaired, failed, missingImages, needsReprocess: missingImages.length > 0 });
}

// Exclusão em dois estágios: status 'deleting' (oculta) → arquivos → linha. Falha em arquivos devolve 'active' (nada perdido).
async function finishDelete(env, c, row) {
  const paths = pathsOf(row.images, row.gallery);
  if (!(await stDelete(env, c.bucket, paths))) return { ok: false, stage: "files", filesRemoved: 0 };
  const r = await lib(env, `?id=eq.${row.id}&user_id=eq.${row.user_id}`, { method: "DELETE", headers: { Prefer: "return=representation" } });
  return r.ok ? { ok: true, filesRemoved: paths.length } : { ok: false, stage: "row", filesRemoved: paths.length };
}
async function libDelete(env, uid, body, c) {
  const got = await loadRow(env, uid, body.id, { anyStatus: true });
  if (got.error) return got.error;
  const row = got.row;
  if (row.status !== "deleting") {
    const mark = await lib(env, `?id=eq.${row.id}&user_id=eq.${uid}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status: "deleting" }) });
    if (!mark.ok) return J({ error: "Não consegui iniciar a exclusão. Tente de novo.", code: "LIB_WRITE" }, 502);
  }
  const f = await finishDelete(env, c, { ...row, user_id: uid });
  if (!f.ok) {
    // falha nos ARQUIVOS: a linha volta a 'active' (nada foi perdido). Falha na LINHA: fica 'deleting' e o reconcile conclui.
    if (f.stage === "files") await lib(env, `?id=eq.${row.id}&user_id=eq.${uid}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status: "active" }) }).catch(() => {});
    return J({ error: f.stage === "files" ? "Não consegui apagar os arquivos agora. Nada foi perdido; tente de novo." : "Exclusão iniciada; a conclusão será finalizada automaticamente.", code: "LIB_STORAGE" }, 502);
  }
  return J({ ok: true, deleted: 1, filesRemoved: f.filesRemoved });
}

// Reconciliação: finaliza exclusões pendentes, mede referências ausentes e remove órfãos antigos (>15 min) do próprio usuário.
async function libReconcile(env, uid, body, c) {
  const all = await lib(env, `?user_id=eq.${uid}&select=id,user_id,status,images,gallery&limit=2000`);
  if (!all.ok) return J({ error: "Não consegui ler a biblioteca.", code: "LIB_READ" }, 502);
  const rows = all.data || [];
  let finished = 0, pending = 0, missingRefs = 0;
  for (const row of rows.filter((x) => x.status === "deleting")) {
    const f = await finishDelete(env, c, row);
    if (f.ok) finished++; else pending++;
  }
  const referenced = new Set();
  for (const row of rows.filter((x) => x.status !== "deleting")) {
    for (const p of pathsOf(row.images, row.gallery)) {
      referenced.add(p);
      if (!(await stExists(env, c.bucket, p))) missingRefs++;
    }
  }
  let orphansRemoved = 0;
  try {
    const now = Date.now();
    const folders = (await stList(env, c.bucket, `${uid}/`)).filter((x) => x && !x.id);
    const orphan = [];
    for (const f of folders.slice(0, 200)) {
      for (const file of (await stList(env, c.bucket, `${uid}/${f.name}/`)).filter((x) => x && x.id)) {
        const path = `${uid}/${f.name}/${file.name}`;
        const created = Date.parse(file.created_at || file.updated_at || "") || 0;
        if (!referenced.has(path) && created && now - created > ORPHAN_AGE_MS) orphan.push(path);
      }
    }
    if (orphan.length && (await stDelete(env, c.bucket, orphan))) orphansRemoved = orphan.length;
  } catch (_) {}
  return J({ ok: true, finishedDeletes: finished, pendingDeletes: pending, missingRefs, orphansRemoved });
}

export async function onRequestPost({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.SUPABASE_ANON_KEY) return J({ error: "Biblioteca indisponível no momento.", code: "LIB_CONFIG" }, 503);
  const user = await authUser(env, request);
  if (!user) return J({ error: "Entre na sua conta para usar a Minha Biblioteca.", code: "AUTH_REQUIRED" }, 401);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return J({ error: "Requisição inválida.", code: "LIB_BAD_REQUEST" }, 400);
  const uid = String(user.id).toLowerCase();
  const c = cfg(env);
  try {
    if (body.action === "list") return await libList(env, uid, body, c);
    if (body.action === "get") return await libGet(env, uid, body, c);
    if (body.action === "save") return await libSave(env, uid, body, c);
    if (body.action === "delete") return await libDelete(env, uid, body, c);
    if (body.action === "repair") return await libRepair(env, uid, body, c);
    if (body.action === "reconcile") return await libReconcile(env, uid, body, c);
    return J({ error: "Ação desconhecida.", code: "LIB_ACTION" }, 400);
  } catch (e) {
    if (e && e.missing) return J({ error: "Minha Biblioteca ainda não foi ativada no banco (aplicar supabase/nx_product_library.sql).", code: "LIB_MISSING" }, 503);
    if (e && e.storageMissing) return J({ error: "Armazenamento da biblioteca não configurado.", code: "LIB_STORAGE_MISSING" }, 503);
    if (e && e.read) return J({ error: "Não consegui ler a biblioteca agora.", code: "LIB_READ" }, 502);
    return J({ error: "Falha temporária na biblioteca.", code: "LIB_ERROR" }, 502);
  }
}
