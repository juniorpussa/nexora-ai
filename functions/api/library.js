/* NEXORA.AI — MINHA BIBLIOTECA (rota /api/library). Privada por usuário.
 * - O dono vem SEMPRE do token (/auth/v1/user); o corpo nunca define user_id.
 * - Imagens (bytes originais, sem recompressão) ficam no Storage PRIVADO (bucket NX_LIBRARY_BUCKET, padrão "nx-library-private").
 *   O banco guarda só metadados e referências (caminho, mime, bytes, dimensões, canal alfa, hash). Nunca data URL no banco.
 * - Identidade: plataforma + ID original do produto (tiktok/shopee/mercadolivre) ou, sem ID, chave do link normalizado.
 *   Nunca identifica produto pela foto.
 * - Imagens remotas: só hosts da allowlist de CDN de marketplace, HTTPS, sem IP/localhost, redirecionamentos revalidados, limite de bytes e formato por assinatura.
 * - Cota por usuário: NX_LIBRARY_QUOTA_MB (padrão 300) ou override em nx_library_quota.
 * - Nenhuma chamada a fornecedor de mídia, nenhuma cobrança. Ações (POST JSON): list · get · save · delete · repair. */
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const BUCKET_DEFAULT = "nx-library-private";
const KINDS = ["original", "clean", "transparent", "side", "listing", "thumb"];
const MAX_IMG = 8 * 1024 * 1024;        // por imagem enviada pelo cliente
const MAX_THUMB = 256 * 1024;
const MAX_REMOTE = 3 * 1024 * 1024;     // por imagem remota (galeria do anúncio)
const MAX_REMOTE_COUNT = 12;
const MAX_REQ_BYTES = 40 * 1024 * 1024; // total decodificado por requisição
const MAX_DIM = 4096;
const QUOTA_DEFAULT_MB = 300;
const SIGN_TTL = 600;
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DURL_RX = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;
const BUCKET_RX = /^[a-z0-9][a-z0-9_-]{2,62}$/;
// Mesma allowlist de CDN de marketplace do proxy de imagem do motor (generate.js › PROXY_IMAGE_HOSTS_RX). Cópia deliberada: generate.js é arquivo congelado.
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

// ---------- banco (service role; tabela ausente ⇒ LIB_MISSING, sem derrubar nada) ----------
async function sb(env, table, qs, init = {}) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${table}${qs}`, {
    ...init,
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(init.headers || {}) },
    signal: AbortSignal.timeout(8000),
  });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (_) {}
  if (!r.ok && (r.status === 404 || /PGRST205|42P01|does not exist/i.test(text))) throw Object.assign(new Error("LIB_MISSING"), { missing: true });
  return { ok: r.ok, status: r.status, data };
}
const lib = (env, qs, init) => sb(env, "nx_product_library", qs, init);

// ---------- Storage privado (service role; objetos nunca públicos) ----------
const encPath = (p) => p.split("/").map(encodeURIComponent).join("/");
function stHeaders(env, extra) {
  return { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, ...(extra || {}) };
}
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

// ---------- utilidades ----------
const txt = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function sha256Hex(bytes) { return hex(await crypto.subtle.digest("SHA-256", bytes)); }
function safeLink(v) {
  const s = txt(v, 800);
  if (!s) return "";
  try { const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); return /^https?:$/.test(u.protocol) ? u.toString().slice(0, 800) : ""; } catch (_) { return ""; }
}
// Identidade: plataforma + ID original. Sem ID ⇒ host+caminho do link. A foto NUNCA identifica o produto.
function identify(link, hintId) {
  if (!link) return { platform: "manual", externalId: "", key: "" };
  let u; try { u = new URL(link); } catch (_) { return { platform: "other", externalId: "", key: "" }; }
  const h = u.hostname.toLowerCase().replace(/^www\./, ""), p = u.pathname;
  let platform = "other", externalId = "";
  if (/(^|\.)tiktok\.com$/.test(h)) {
    platform = "tiktok";
    const m = /\/product\/(\d{6,24})/.exec(p);
    if (m) externalId = m[1];
    else if (/^\d{6,24}$/.test(String(hintId || ""))) externalId = String(hintId); // link curto: o cliente informa o ID canônico já resolvido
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

// ---------- imagens: decodificação, assinatura de formato, dimensões e alfa ----------
function indexOfAscii(b, s, from, to) {
  outer: for (let i = from; i < Math.min(to, b.length - s.length); i++) {
    for (let j = 0; j < s.length; j++) if (b[i + j] !== s.charCodeAt(j)) continue outer;
    return i;
  }
  return -1;
}
function sniff(b) {
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: "image/png", ext: "png" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { mime: "image/webp", ext: "webp" };
  return null;
}
function imageMeta(b) {
  const s = sniff(b);
  if (!s) return { error: "Conteúdo não é PNG, JPEG ou WEBP válido." };
  const meta = { mime: s.mime, ext: s.ext, bytes: b.length, w: null, h: null, alpha: false };
  if (s.ext === "png") {
    if (indexOfAscii(b, "IHDR", 12, 16) !== 12) return { error: "PNG corrompido." };
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    meta.w = dv.getUint32(16); meta.h = dv.getUint32(20);
    const ct = b[25];
    meta.alpha = ct === 4 || ct === 6 || (ct === 3 && indexOfAscii(b, "tRNS", 33, 65536) >= 0);
    if (!meta.w || !meta.h) return { error: "PNG sem dimensões válidas." };
  }
  if (meta.w && (meta.w > MAX_DIM || meta.h > MAX_DIM)) return { error: `Dimensão acima de ${MAX_DIM}px.` };
  return meta;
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

// ---------- cota ----------
async function quotaLimit(env, uid, c) {
  try {
    const r = await sb(env, "nx_library_quota", `?user_id=eq.${uid}&select=max_bytes&limit=1`);
    const v = r.ok && r.data && r.data[0] && Number(r.data[0].max_bytes);
    if (v > 0) return v;
  } catch (e) { if (!e.missing) throw e; }
  return c.quotaBytes;
}
async function userRows(env, uid, cols) {
  const r = await lib(env, `?user_id=eq.${uid}&select=${cols}&limit=2000`);
  if (!r.ok) throw Object.assign(new Error("LIB_READ"), { read: true });
  return r.data || [];
}
const rowBytes = (row) => Number(row.bytes) || 0;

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
    target = r.ok ? (r.data || [])[0] || null : null;
    if (!target) return J({ error: "Produto não encontrado na sua biblioteca.", code: "LIB_NOT_FOUND" }, 404);
  } else if (ident.key) {
    const r = await lib(env, `?user_id=eq.${uid}&product_key=eq.${encodeURIComponent(ident.key)}&select=*&limit=1`);
    if (!r.ok) return J({ error: "Não consegui consultar a biblioteca agora.", code: "LIB_READ" }, 502);
    target = (r.data || [])[0] || null;
  }
  const productKey = ident.key || (target && target.product_key) || `manual:${crypto.randomUUID()}`;

  // imagens enviadas pelo cliente: decodificadas e validadas (bytes preservados, sem recompressão)
  const incoming = {};
  let reqBytes = 0;
  const src = body.images && typeof body.images === "object" ? body.images : {};
  for (const k of KINDS) {
    if (!src[k]) continue;
    const d = decodeDataUrl(src[k], k === "thumb" ? MAX_THUMB : MAX_IMG);
    if (d.error) return J({ error: `${d.error} (${k})`, code: "LIB_IMAGE" }, 400);
    incoming[k] = d;
    reqBytes += d.bytes.length;
  }
  if (!incoming.transparent && !(target && target.images && target.images.transparent))
    return J({ error: "Salve somente produtos com Hero PNG pronto (processamento concluído).", code: "LIB_NOT_READY" }, 400);

  // galeria remota: cada URL é validada ANTES de qualquer fetch; falhas individuais não derrubam o salvamento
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

  // cota por usuário (antes de qualquer upload)
  const rowId = target ? target.id : crypto.randomUUID();
  const others = (await userRows(env, uid, "id,bytes")).filter((r) => r.id !== rowId).reduce((a, r) => a + rowBytes(r), 0);
  const oldImages = (target && target.images) || {};
  const oldGallery = (target && Array.isArray(target.gallery)) ? target.gallery : [];
  const keptImages = KINDS.filter((k) => !incoming[k] && oldImages[k]);
  const keptBytes = keptImages.reduce((a, k) => a + (Number(oldImages[k].bytes) || 0), 0);
  const newGalleryBytes = gallery.reduce((a, g) => a + g.bytes.length, 0);
  const galleryReplaced = gallery.length > 0; // galeria antiga só é trocada se pelo menos uma imagem nova foi validada e baixada
  const galleryKeepBytes = galleryReplaced ? 0 : oldGallery.reduce((a, g) => a + (Number(g.bytes) || 0), 0);
  const newBytes = Object.values(incoming).reduce((a, d) => a + d.bytes.length, 0);
  const totalAfter = others + keptBytes + newBytes + (galleryReplaced ? newGalleryBytes : galleryKeepBytes);
  const limit = await quotaLimit(env, uid, c);
  if (totalAfter > limit) return J({ error: "Cota de armazenamento da biblioteca atingida. Exclua produtos antigos para continuar.", code: "LIB_QUOTA", usedBytes: totalAfter, limitBytes: limit }, 413);

  // upload para o Storage privado (caminho sempre gerado no servidor: <uid>/<rowId>/<tipo>-<hash>.<ext>)
  const uploaded = [];
  const newImages = {};
  const newGallery = [];
  try {
    for (const k of Object.keys(incoming)) {
      const d = incoming[k];
      const sha = await sha256Hex(d.bytes);
      const path = `${uid}/${rowId}/${k}-${sha.slice(0, 16)}.${d.meta.ext}`;
      if (!(await stUpload(env, c.bucket, path, d.bytes, d.meta.mime))) throw new Error("UPLOAD");
      uploaded.push(path);
      newImages[k] = { path, mime: d.meta.mime, bytes: d.bytes.length, w: d.meta.w, h: d.meta.h, alpha: d.meta.alpha, sha256: sha };
    }
    for (const g of gallery) {
      const sha = await sha256Hex(g.bytes);
      const path = `${uid}/${rowId}/gallery-${sha.slice(0, 16)}.${g.meta.ext}`;
      if (!(await stUpload(env, c.bucket, path, g.bytes, g.meta.mime))) throw new Error("UPLOAD");
      uploaded.push(path);
      newGallery.push({ path, mime: g.meta.mime, bytes: g.bytes.length, w: g.meta.w, h: g.meta.h, sha256: sha, host: g.host, sourceUrl: g.sourceUrl });
    }
  } catch (e) {
    await stDelete(env, c.bucket, uploaded).catch(() => {});
    if (e && e.storageMissing) return J({ error: "Armazenamento da biblioteca não configurado (bucket privado ausente).", code: "LIB_STORAGE_MISSING" }, 503);
    return J({ error: "Não consegui gravar as imagens agora.", code: "LIB_STORAGE" }, 502);
  }

  const images = {};
  for (const k of keptImages) images[k] = oldImages[k];
  Object.assign(images, newImages);
  const finalGallery = galleryReplaced ? newGallery : oldGallery;
  const bytes = KINDS.reduce((a, k) => a + (Number(images[k] && images[k].bytes) || 0), 0) + finalGallery.reduce((a, g) => a + (Number(g.bytes) || 0), 0);
  const fields = { name, link: link || null, platform: ident.platform, external_id: ident.externalId || null, data: cleanData(body.data), images, gallery: finalGallery, bytes, updated_at: new Date().toISOString() };

  let write;
  if (target) {
    write = await lib(env, `?id=eq.${rowId}&user_id=eq.${uid}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...fields, product_key: productKey }) });
  } else {
    write = await lib(env, "", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...fields, id: rowId, user_id: uid, product_key: productKey }) });
  }
  if (!write.ok) {
    await stDelete(env, c.bucket, uploaded).catch(() => {});
    if (write.status === 409) return J({ error: "Este produto já está na sua biblioteca com outro registro.", code: "LIB_DUPLICATE" }, 409);
    return J({ error: "Não consegui salvar na biblioteca agora.", code: "LIB_WRITE" }, 502);
  }
  // troca: objetos substituídos são removidos (falha aqui deixa órfão, nunca quebra o salvamento)
  // caminhos são derivados do hash do conteúdo: se o arquivo novo tem o mesmo caminho do antigo, ele NÃO pode ser removido
  const liveNow = new Set([...Object.values(images).map((m) => m.path), ...finalGallery.map((g) => g.path)]);
  const replaced = [...Object.keys(newImages).filter((k) => oldImages[k]).map((k) => oldImages[k].path), ...(galleryReplaced ? oldGallery.map((g) => g.path) : [])].filter((p) => p && !liveNow.has(p));
  let orphans = 0;
  if (replaced.length) { const okDel = await stDelete(env, c.bucket, replaced).catch(() => false); if (!okDel) orphans = replaced.length; }
  return J({
    ok: true, id: rowId, action: target ? "updated" : "created", duplicate: Boolean(target),
    platform: ident.platform, bytes, usedBytes: totalAfter, limitBytes: limit,
    galleryKept: finalGallery.length, gallerySkipped: skipped.length, orphans,
  });
}

function cleanData(raw) {
  const d = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const k of ["desc", "macro", "specs", "orientation", "directorProfile", "commercialName"]) if (d[k] != null) out[k] = txt(d[k], 4000);
  out.restrictions = Array.isArray(d.restrictions) ? d.restrictions.slice(0, 20).map((x) => txt(x, 300)).filter(Boolean) : [];
  return out;
}

async function signedFor(env, c, meta) {
  if (!meta || !meta.path) return { url: "", available: false };
  const url = await stSign(env, c.bucket, meta.path);
  return { url, available: Boolean(url) };
}

async function libList(env, uid, body, c) {
  const q = txt(body.q, 80).replace(/[,()"*\\%_]/g, " ").trim();
  let qs = `?user_id=eq.${uid}&select=id,name,link,platform,updated_at,images,bytes&order=updated_at.desc&limit=200`;
  if (q) qs += `&or=(name.ilike."*${q}*",link.ilike."*${q}*")`;
  const r = await lib(env, qs);
  if (!r.ok) return J({ error: "Não consegui carregar a biblioteca agora.", code: "LIB_READ" }, 502);
  const rows = r.data || [];
  const usedBytes = (await userRows(env, uid, "bytes")).reduce((a, x) => a + rowBytes(x), 0);
  const limitBytes = await quotaLimit(env, uid, c);
  const items = await Promise.all(rows.slice(0, 60).map(async (x) => {
    const th = await signedFor(env, c, x.images && x.images.thumb);
    return { id: x.id, name: x.name, link: x.link || "", platform: x.platform || "", updatedAt: x.updated_at, bytes: rowBytes(x), thumb: th.url };
  }));
  return J({ ok: true, items, count: items.length, usedBytes, limitBytes });
}

async function loadRow(env, uid, id) {
  if (!UUID_RX.test(String(id || ""))) return { error: J({ error: "Produto inválido.", code: "LIB_ID" }, 400) };
  const r = await lib(env, `?id=eq.${id}&user_id=eq.${uid}&select=*&limit=1`);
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

// Recuperação: só re-baixa itens cuja ORIGEM remota é conhecida (galeria). Imagens enviadas pelo cliente exigem reprocessamento.
async function libRepair(env, uid, body, c) {
  const got = await loadRow(env, uid, body.id);
  if (got.error) return got.error;
  const row = got.row;
  const gallery = Array.isArray(row.gallery) ? row.gallery.slice() : [];
  let repaired = 0, failed = 0;
  const missingImages = [];
  for (const k of Object.keys(row.images || {})) {
    if (!(await stExists(env, c.bucket, row.images[k].path))) missingImages.push(k);
  }
  for (let i = 0; i < gallery.length; i++) {
    const g = gallery[i];
    if (await stExists(env, c.bucket, g.path)) continue;
    try {
      const f = await fetchRemoteImage(g.sourceUrl);
      const sha = await sha256Hex(f.bytes);
      const path = `${uid}/${row.id}/gallery-${sha.slice(0, 16)}.${f.meta.ext}`;
      if (!(await stUpload(env, c.bucket, path, f.bytes, f.meta.mime))) throw new Error("UPLOAD");
      gallery[i] = { ...g, path, mime: f.meta.mime, bytes: f.bytes.length, w: f.meta.w, h: f.meta.h, sha256: sha };
      repaired++;
    } catch (_) { failed++; }
  }
  if (repaired) {
    const bytes = KINDS.reduce((a, k) => a + (Number(row.images[k] && row.images[k].bytes) || 0), 0) + gallery.reduce((a, g) => a + (Number(g.bytes) || 0), 0);
    await lib(env, `?id=eq.${row.id}&user_id=eq.${uid}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ gallery, bytes, updated_at: new Date().toISOString() }) });
  }
  return J({ ok: true, repaired, failed, missingImages, needsReprocess: missingImages.length > 0 });
}

async function libDelete(env, uid, body, c) {
  const got = await loadRow(env, uid, body.id);
  if (got.error) return got.error;
  const row = got.row;
  const paths = [...Object.values(row.images || {}).map((m) => m.path), ...(Array.isArray(row.gallery) ? row.gallery.map((g) => g.path) : [])].filter(Boolean);
  // primeiro os arquivos (se falhar, a linha permanece e o usuário tenta de novo); depois o registro
  if (!(await stDelete(env, c.bucket, paths))) return J({ error: "Não consegui apagar os arquivos agora. Tente de novo.", code: "LIB_STORAGE" }, 502);
  const r = await lib(env, `?id=eq.${row.id}&user_id=eq.${uid}`, { method: "DELETE", headers: { Prefer: "return=representation" } });
  if (!r.ok) return J({ error: "Não consegui excluir agora.", code: "LIB_WRITE" }, 502);
  return J({ ok: true, deleted: (r.data || []).length, filesRemoved: paths.length });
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
    return J({ error: "Ação desconhecida.", code: "LIB_ACTION" }, 400);
  } catch (e) {
    if (e && e.missing) return J({ error: "Minha Biblioteca ainda não foi ativada no banco (aplicar supabase/nx_product_library.sql).", code: "LIB_MISSING" }, 503);
    if (e && e.storageMissing) return J({ error: "Armazenamento da biblioteca não configurado.", code: "LIB_STORAGE_MISSING" }, 503);
    if (e && e.read) return J({ error: "Não consegui ler a biblioteca agora.", code: "LIB_READ" }, 502);
    return J({ error: "Falha temporária na biblioteca.", code: "LIB_ERROR" }, 502);
  }
}
