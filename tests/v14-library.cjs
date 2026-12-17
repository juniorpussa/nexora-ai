#!/usr/bin/env node
/* NEXORA.AI — MINHA BIBLIOTECA v3 · testes do SERVIDOR (functions/api/library.js).
 * Banco: PostgreSQL REAL (PGlite, WASM) com o SQL de supabase/nx_product_library.sql aplicado SOMENTE nesta instância local.
 * Storage e CDN: simulados em memória (sem rede). Fornecedores de mídia: bloqueados (contagem = 0).
 * Tradutor PostgREST→SQL cobre apenas os padrões que a rota usa; RLS/privilégios são verificados no catálogo do Postgres.
 *   node tests/v14-library.cjs */
const fs = require("fs"), path = require("path"), url = require("url");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i).slice(0, 300)) : "")); } };

const SB = "https://sb.test", BUCKET = "nx-library-private";
const USERS = { tokA: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", tokB: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" };
const S = { objects: new Map(), remote: new Map(), remoteCalls: [], mediaCalls: 0, storageMissing: false, failDelete: false, failUpload: false, failRpc: null };

// ---------- geradores de imagem com estrutura real (CRC, IHDR/IEND, SOF/EOI, RIFF) ----------
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC_T[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function pngChunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, "ascii"), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); }
// pad: bytes em chunk ancilar (aXXd) ANTES do IEND (PNG válido com tamanho controlado); trailing: bytes APÓS o IEND (inválido)
function pngBytes(w, h, ct = 6, { badCrc = false, trailing = 0, pad = 0 } = {}) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = ct;
  const idat = Buffer.from([0x78, 0x9c, 0x63, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01]);
  const parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk("IHDR", ihdr), pngChunk("IDAT", idat)];
  if (pad) parts.push(pngChunk("aXXd", Buffer.alloc(pad, 0x41)));
  parts.push(pngChunk("IEND", Buffer.alloc(0)));
  const out = Buffer.concat(parts);
  if (badCrc) out[out.length - 16] ^= 0xff; // 1º byte do CRC do IDAT (IDAT CRC termina em L-13, IEND ocupa L-12..L-1)
  return trailing ? Buffer.concat([out, Buffer.alloc(trailing, 0x41)]) : out;
}
function jpegBytes(w, h, { noEoi = false } = {}) {
  const sof = Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08, (h >> 8) & 0xff, h & 0xff, (w >> 8) & 0xff, w & 0xff, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), sof, Buffer.from(noEoi ? [0x00] : [0xff, 0xd9])]);
}
function webpVP8X(w, h, alpha) {
  const data = Buffer.alloc(10);
  data[0] = alpha ? 0x10 : 0x00;
  data.writeUIntLE(w - 1, 4, 3); data.writeUIntLE(h - 1, 7, 3);
  const chunk = Buffer.concat([Buffer.from("VP8X", "ascii"), Buffer.from([10, 0, 0, 0]), data]);
  const body = Buffer.concat([Buffer.from("WEBP", "ascii"), chunk]);
  const riff = Buffer.alloc(8); riff.write("RIFF", 0, "ascii"); riff.writeUInt32LE(body.length, 4);
  return Buffer.concat([riff, body]);
}
const dURL = (buf, mime) => `data:${mime};base64,${Buffer.from(buf).toString("base64")}`;
const HERO = dURL(pngBytes(720, 1280, 6), "image/png");
const JPG = dURL(jpegBytes(64, 64), "image/jpeg");
const WEBP = dURL(webpVP8X(64, 64, false), "image/webp");

// ---------- banco: PGlite (Postgres real) ----------
const { PGlite } = require(path.join(ROOT, "v14", "node_modules", "@electric-sql", "pglite", "dist", "index.cjs"));
const SQL_FILE = fs.readFileSync(path.join(ROOT, "supabase", "nx_product_library.sql"), "utf8");
const JSONB = new Set(["data", "images", "gallery"]);
const COLS = new Set(["id", "user_id", "platform", "external_id", "product_key", "name", "link", "data", "images", "gallery", "bytes", "status", "created_at", "updated_at", "max_bytes"]);
const TABLES = new Set(["nx_product_library", "nx_library_quota"]);
const RPCS = new Set(["nx_library_usage", "nx_library_reserve", "nx_library_release", "nx_library_commit"]);

// Filtros PostgREST → SQL (valores sempre parametrizados; '*' do PostgREST vira '%' do ILIKE)
function splitTop(s) { const out = []; let d = 0, cur = "", q = false; for (const ch of s) { if (ch === '"') q = !q; if (!q && ch === "(") d++; if (!q && ch === ")") d--; if (!q && ch === "," && d === 0) { out.push(cur); cur = ""; } else cur += ch; } if (cur) out.push(cur); return out; }
function parseGroup(expr, params) {
  const m = /^(and|or)\((.*)\)$/s.exec(expr);
  if (!m) throw new Error("filtro inválido: " + expr);
  const parts = splitTop(m[2]).map((p) => {
    if (/^(and|or)\(/.test(p)) return parseGroup(p, params);
    const mm = /^([a-z_]+)\.(eq|lt|ilike)\.(.*)$/.exec(p);
    if (!mm || !COLS.has(mm[1])) throw new Error("filtro não permitido: " + p);
    let v = mm[3]; if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
    if (mm[2] === "ilike") v = v.replace(/\*/g, "%");
    params.push(v); const ph = `$${params.length}`;
    return mm[2] === "eq" ? `${mm[1]} = ${ph}` : mm[2] === "lt" ? `${mm[1]} < ${ph}` : `${mm[1]}::text ilike ${ph}`;
  });
  return "(" + parts.join(m[1] === "and" ? " and " : " or ") + ")";
}
function whereOf(qs, params) {
  const clauses = [];
  for (const [k, v] of qs.entries()) {
    if (["select", "order", "limit", "offset"].includes(k)) continue;
    if (k === "and" || k === "or") { clauses.push(parseGroup(`${k}${v}`, params)); continue; }
    const mm = /^(eq|lt|ilike)\.(.*)$/.exec(v);
    if (!COLS.has(k) || !mm) throw new Error("filtro não permitido: " + k + "=" + v);
    let val = mm[2]; if (mm[1] === "ilike") val = val.replace(/\*/g, "%");
    params.push(val);
    clauses.push(mm[1] === "eq" ? `${k} = $${params.length}` : mm[1] === "lt" ? `${k} < $${params.length}` : `${k}::text ilike $${params.length}`);
  }
  return clauses.length ? " where " + clauses.join(" and ") : "";
}

let db = null;
async function dbInit() {
  db = new PGlite();
  await db.exec("create role anon nologin; create role authenticated nologin; create role service_role nologin;");
  await db.exec(SQL_FILE);
}
// Fiel ao PostgREST: timestamptz sai como "YYYY-MM-DDTHH:MM:SS.mmm+00:00" (nunca "Z"). Isso exercita o caminho real do cursor.
const plain = (row) => { const o = {}; for (const [k, v] of Object.entries(row)) o[k] = v instanceof Date ? v.toISOString().replace("Z", "+00:00") : typeof v === "bigint" ? Number(v) : v; return o; };
const errOut = (e) => ({ ok: false, status: e.code === "23505" ? 409 : e.message && e.message.includes("RESERVATION_LOST") ? 409 : 400, text: JSON.stringify({ message: e.message, code: e.code || "" }) });
async function dbRest(method, table, qs, body, prefer) {
  const ret = prefer && /representation/.test(prefer) ? " returning *" : "";
  try {
    let sql, p = [];
    if (method === "GET") {
      const select = qs.get("select") || "*";
      const cols = select === "*" ? "*" : select.split(",").map((c) => c.replace(/^\w+:/, "").trim()).filter((c) => COLS.has(c)).join(", ");
      const where = whereOf(qs, p);
      const order = qs.get("order") ? " order by " + qs.get("order").split(",").map((o) => { const [c, d] = o.split("."); if (!COLS.has(c)) throw new Error("order inválido"); return `${c} ${d === "desc" ? "desc" : "asc"}`; }).join(", ") : "";
      const limit = qs.get("limit") ? ` limit ${Math.max(0, parseInt(qs.get("limit"), 10) || 0)}` : "";
      sql = `select ${cols} from ${table}${where}${order}${limit}`;
    } else if (method === "POST") {
      const b = Array.isArray(body) ? body[0] : body;
      const keys = Object.keys(b);
      p = keys.map((k) => (JSONB.has(k) && b[k] !== null ? JSON.stringify(b[k]) : b[k]));
      sql = `insert into ${table} (${keys.join(",")}) values (${keys.map((k, i) => `$${i + 1}${JSONB.has(k) ? "::jsonb" : ""}`).join(",")})${ret}`;
    } else if (method === "PATCH") {
      const keys = Object.keys(body);
      p = keys.map((k) => (JSONB.has(k) && body[k] !== null ? JSON.stringify(body[k]) : body[k]));
      const sets = keys.map((k, i) => `${k} = $${i + 1}${JSONB.has(k) ? "::jsonb" : ""}`);
      const where = whereOf(qs, p); // numeração continua após os valores do SET
      sql = `update ${table} set ${sets.join(", ")}${where}${ret}`;
    } else if (method === "DELETE") {
      const where = whereOf(qs, p);
      sql = `delete from ${table}${where}${ret}`;
    } else throw new Error("método " + method);
    const r = await db.query(sql, p);
    const rows = (r.rows || []).map(plain);
    return { ok: true, status: method === "POST" ? 201 : 200, text: JSON.stringify(rows) };
  } catch (e) { return errOut(e); }
}
async function dbRpc(fn, args) {
  if (!RPCS.has(fn)) throw new Error("rpc não permitida: " + fn);
  const keys = Object.keys(args);
  const ph = keys.map((k, i) => `${k} => $${i + 1}${k === "p_row" ? "::jsonb" : ""}`).join(", ");
  const vals = keys.map((k) => (k === "p_row" ? JSON.stringify(args[k]) : args[k] === undefined ? null : args[k]));
  try {
    const r = await db.query(`select public.${fn}(${ph}) as v`, vals);
    let v = r.rows[0].v; if (typeof v === "bigint") v = Number(v);
    return { ok: true, status: 200, text: JSON.stringify(v) };
  } catch (e) { return errOut(e); }
}
const dbDirect = async (sql, params = []) => (await db.query(sql, params)).rows.map(plain);
const cnt = async (sql, params = []) => Number((await dbDirect(sql, params))[0].n);

// ---------- fetch simulado: Auth, PostgREST+Postgres, Storage, CDN ----------
globalThis.fetch = async (u, opt = {}) => {
  u = String(u);
  const method = (opt.method || "GET").toUpperCase();
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (u.startsWith(SB + "/auth/v1/user")) {
    const tok = String((opt.headers || {}).Authorization || "").replace("Bearer ", "");
    return USERS[tok] ? J({ id: USERS[tok] }) : J({ msg: "bad jwt" }, 401);
  }
  if (u.startsWith(SB + "/rest/v1/")) {
    const x = new URL(u); const seg = x.pathname.replace("/rest/v1/", "");
    try {
      if (seg.startsWith("rpc/")) {
        const fn = seg.slice(4);
        if (S.failRpc && fn === S.failRpc.fn && S.failRpc.n-- > 0) return J({ message: "falha simulada de rede/RPC" }, 500);
        const r = await dbRpc(fn, opt.body ? JSON.parse(opt.body) : {});
        return new Response(r.text, { status: r.status, headers: { "content-type": "application/json" } });
      }
      if (!TABLES.has(seg)) return J({ message: "tabela não permitida" }, 400);
      const r = await dbRest(method, seg, x.searchParams, opt.body ? JSON.parse(opt.body) : null, (opt.headers || {}).Prefer);
      return new Response(r.text, { status: r.status, headers: { "content-type": "application/json" } });
    } catch (e) { return J({ message: e.message }, 400); }
  }
  if (u.startsWith(SB + "/storage/v1/")) {
    const p = new URL(u).pathname.replace("/storage/v1/", "");
    if (S.storageMissing) return J({ message: "Bucket not found" }, 404);
    if (method === "POST" && p.startsWith("object/list/")) {
      const prefix = JSON.parse(opt.body).prefix;
      const names = new Map();
      for (const [k, v] of S.objects) {
        if (!k.startsWith(prefix)) continue;
        const rest = k.slice(prefix.length); const seg = rest.split("/")[0];
        if (rest.includes("/")) names.set(seg, { name: seg, id: null });
        else names.set(seg, { name: seg, id: "f", created_at: new Date(v.t).toISOString(), updated_at: new Date(v.t).toISOString() });
      }
      return J([...names.values()]);
    }
    if (method === "POST" && p.startsWith("object/sign/")) {
      const key = decodeURIComponent(p.slice("object/sign/".length + BUCKET.length + 1));
      return S.objects.has(key) ? J({ signedURL: `/object/sign/${BUCKET}/${key}?token=t` }) : J({ message: "Object not found" }, 400);
    }
    if (method === "GET" && p.startsWith("object/info/")) {
      const key = decodeURIComponent(p.slice("object/info/".length + BUCKET.length + 1));
      return S.objects.has(key) ? J({ name: key }) : J({ message: "not found" }, 404);
    }
    if (method === "POST" && p.startsWith("object/" + BUCKET + "/")) {
      if (S.failUpload) return J({ message: "falha de upload simulada" }, 500);
      const key = decodeURIComponent(p.slice(("object/" + BUCKET + "/").length));
      S.objects.set(key, { b: Buffer.from(opt.body), t: Date.now() }); return J({ Key: key });
    }
    if (method === "DELETE" && p === "object/" + BUCKET) {
      if (S.failDelete) return J({ message: "boom" }, 500);
      for (const k of JSON.parse(opt.body).prefixes) S.objects.delete(k);
      return J([]);
    }
  }
  if (/fal\.(run|ai|media)|queue\.fal|openrouter/.test(u)) { S.mediaCalls++; return J({ error: "bloqueado no teste" }, 500); }
  if (u.startsWith("https://")) { // CDN remota simulada: registra a chamada e responde o que o teste preparou
    S.remoteCalls.push(u);
    const r = S.remote.get(u);
    if (!r) return new Response("nf", { status: 404 });
    if (r.location) return new Response(null, { status: 302, headers: { location: r.location } });
    return new Response(r.body, { status: 200, headers: { "content-type": r.mime || "image/png", ...(r.len ? { "content-length": String(r.len) } : {}) } });
  }
  return J({ error: "rota não simulada: " + u }, 500);
};

const reqOf = (token, body) => new Request("https://x.test/api/library", { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) });
const baseEnv = () => ({ SUPABASE_URL: SB, SUPABASE_ANON_KEY: "anon-test", SUPABASE_SERVICE_ROLE_KEY: "service-test" });
const userObjs = (uid) => [...S.objects.keys()].filter((k) => k.startsWith(uid + "/"));
const rowsOf = (uid) => dbDirect("select * from public.nx_product_library where user_id = $1 order by created_at", [uid]);
async function reset() {
  await db.exec("truncate public.nx_product_library, public.nx_library_reservations, public.nx_library_quota");
  S.objects.clear(); S.remote.clear(); S.remoteCalls = []; S.storageMissing = false; S.failDelete = false; S.failUpload = false; S.failRpc = null;
}

(async () => {
  const src = path.join(ROOT, "functions", "api", "library.js");
  const tmp = path.join(ROOT, "functions", "api", "__nx_tmp_library.mjs");
  fs.writeFileSync(tmp, fs.readFileSync(src, "utf8"));
  process.on("exit", () => { try { fs.unlinkSync(tmp); } catch (_) {} });
  const L = await import(url.pathToFileURL(tmp).href);
  await dbInit();
  const call = async (token, body, env = baseEnv()) => { const r = await L.onRequestPost({ request: reqOf(token, body), env }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  const save = (token, extra = {}, env) => call(token, { action: "save", name: "Creme X", link: "https://www.tiktok.com/view/product/1234567890123", data: { desc: "Creme" }, images: { transparent: HERO, clean: JPG, original: JPG, thumb: WEBP }, ...extra }, env);
  // Erro esperado de uma chamada SQL direta (ou null se não falhar)
  const sqlErr = async (sql, params) => { try { await db.query(sql, params); return null; } catch (e) { return e.message || String(e); } };

  console.log("== Minha Biblioteca v3 · servidor (Postgres real via PGlite; Storage/CDN simulados) ==");
  await reset();

  console.log("\n[A] Privilégios e RLS (catálogo do Postgres)");
  const rls = await dbDirect("select relname, relrowsecurity, relforcerowsecurity from pg_class where relname in ('nx_product_library','nx_library_reservations','nx_library_quota') order by relname");
  ok("RLS ligado e FORÇADO nas 3 tabelas", rls.length === 3 && rls.every((r) => r.relrowsecurity && r.relforcerowsecurity), rls);
  ok("nenhuma policy nas tabelas da biblioteca (acesso negado por padrão)", (await cnt("select count(*) n from pg_policies where tablename like 'nx_%'")) === 0);
  ok("authenticated/anon sem SELECT na biblioteca", (await dbDirect("select has_table_privilege('authenticated','public.nx_product_library','select') a, has_table_privilege('anon','public.nx_product_library','select') b"))[0].a === false && (await dbDirect("select has_table_privilege('anon','public.nx_product_library','select') b"))[0].b === false);
  ok("service_role tem os privilégios necessários", (await dbDirect("select has_table_privilege('service_role','public.nx_product_library','select,insert,update,delete') a"))[0].a === true);
  ok("funções de cota NÃO executáveis por anon/authenticated", (await dbDirect("select has_function_privilege('authenticated','public.nx_library_reserve(uuid,bigint,bigint,uuid,integer)','execute') a, has_function_privilege('anon','public.nx_library_commit(uuid,uuid,jsonb)','execute') b"))[0].a === false);
  ok("SET ROLE authenticated → SELECT negado na prática (42501)", (await (async () => { try { await db.exec("set role authenticated"); await db.query("select count(*) from public.nx_product_library"); return "lido"; } catch (e) { return e.code; } finally { await db.exec("reset role"); } })()) === "42501");

  console.log("\n[B] Validação de imagens (estrutura real)");
  ok("sem token → 401", (await call(null, { action: "list" })).s === 401);
  ok("ação desconhecida → 400", (await call("tokA", { action: "hack" })).s === 400);
  ok("sem Hero → LIB_NOT_READY", (await save("tokA", { images: { clean: JPG } })).j.code === "LIB_NOT_READY");
  ok("PNG com CRC corrompido → LIB_IMAGE", (await save("tokA", { images: { transparent: dURL(pngBytes(720, 1280, 6, { badCrc: true }), "image/png") } })).j.code === "LIB_IMAGE");
  ok("PNG sem IEND (truncado) → LIB_IMAGE", (await save("tokA", { images: { transparent: dURL(pngBytes(720, 1280, 6).subarray(0, 50), "image/png") } })).j.code === "LIB_IMAGE");
  ok("PNG com bytes após IEND → LIB_IMAGE", (await save("tokA", { images: { transparent: dURL(pngBytes(720, 1280, 6, { trailing: 4 }), "image/png") } })).j.code === "LIB_IMAGE");
  ok("JPEG sem EOI (truncado) → LIB_IMAGE", (await save("tokA", { images: { original: dURL(jpegBytes(64, 64, { noEoi: true }), "image/jpeg") } })).j.code === "LIB_IMAGE");
  const badRiff = webpVP8X(64, 64, false); badRiff.writeUInt32LE(999, 4);
  ok("WEBP com RIFF inconsistente → LIB_IMAGE", (await save("tokA", { images: { thumb: dURL(badRiff, "image/webp") } })).j.code === "LIB_IMAGE");
  ok("tipo declarado ≠ conteúdo (JPEG como PNG) → LIB_IMAGE", (await save("tokA", { images: { original: "data:image/png;base64," + jpegBytes(8, 8).toString("base64") } })).j.code === "LIB_IMAGE");
  ok("formato não suportado (GIF) → LIB_IMAGE", (await save("tokA", { images: { original: "data:image/gif;base64,R0lGOD" } })).j.code === "LIB_IMAGE");
  ok("dimensão acima de 4096 → LIB_IMAGE", (await save("tokA", { images: { original: dURL(pngBytes(5000, 10), "image/png") } })).j.code === "LIB_IMAGE");
  ok("imagem acima de 8 MB → LIB_IMAGE", (await save("tokA", { images: { original: "data:image/png;base64," + "A".repeat(11200000) } })).j.code === "LIB_IMAGE");
  ok("Hero SEM transparência (RGB) → LIB_HERO", (await save("tokA", { images: { transparent: dURL(pngBytes(720, 1280, 2), "image/png") } })).j.code === "LIB_HERO");
  ok("Hero com tamanho errado (100×100) → LIB_HERO", (await save("tokA", { images: { transparent: dURL(pngBytes(100, 100, 6), "image/png") } })).j.code === "LIB_HERO");
  ok("Hero WEBP VP8X com alfa 720×1280 é aceito", (await save("tokB", { name: "Webp hero", link: "https://www.tiktok.com/view/product/5555555555555", images: { transparent: dURL(webpVP8X(720, 1280, true), "image/webp") } })).j.action === "created");
  ok("nenhuma imagem inválida chegou ao Storage (tokA)", userObjs(USERS.tokA).length === 0);

  console.log("\n[C] Persistência, metadados e identidade");
  await reset();
  const s1 = await save("tokA", { user_id: USERS.tokB, data: { desc: "x", evil: "y" } });
  const row = (await rowsOf(USERS.tokA))[0];
  ok("salvar: created; dono = token (user_id do corpo ignorado)", s1.j.action === "created" && !!row && (await rowsOf(USERS.tokB)).length === 0, s1.j);
  ok("plataforma e ID original (tiktok:1234567890123)", row.platform === "tiktok" && row.external_id === "1234567890123" && row.product_key === "tiktok:1234567890123", row);
  ok("banco não contém data URL/base64 de imagem", !JSON.stringify(row).includes("data:image") && !JSON.stringify(row).includes("base64"));
  ok("4 imagens no bucket privado sob <uid>/<id>/", userObjs(USERS.tokA).length === 4 && userObjs(USERS.tokA).every((k) => k.startsWith(`${USERS.tokA}/${row.id}/`)), userObjs(USERS.tokA));
  ok("bytes do Hero preservados (idênticos ao enviado)", S.objects.get(row.images.transparent.path).b.equals(pngBytes(720, 1280, 6)));
  ok("metadados do Hero: 720×1280, alfa=true, sha256", row.images.transparent.w === 720 && row.images.transparent.h === 1280 && row.images.transparent.alpha === true && /^[0-9a-f]{64}$/.test(row.images.transparent.sha256), row.images.transparent);
  ok("soma de bytes da linha = bytes reais dos objetos", Number(row.bytes) === Object.values(row.images).reduce((a, m) => a + Number(m.bytes), 0));
  const d1 = await save("tokA", { link: "https://www.tiktok.com/view/product/1234567890123?share=1" });
  ok("mesmo ID → atualiza, não duplica", d1.j.action === "updated" && (await rowsOf(USERS.tokA)).length === 1);
  const d2 = await save("tokA", { link: "https://vt.tiktok.com/ZZZ/", externalId: "1234567890123" });
  ok("link curto + ID canônico → mesmo produto (atualiza)", d2.j.action === "updated" && (await rowsOf(USERS.tokA)).length === 1, d2.j);
  const d3 = await save("tokA", { name: "Outro", link: "https://www.tiktok.com/view/product/9999999999999" });
  ok("MESMA FOTO, outro ID → produto novo (identidade nunca pela foto)", d3.j.action === "created" && (await rowsOf(USERS.tokA)).length === 2);
  const d4 = await save("tokA", { name: "Sem link", link: "" });
  ok("sem link/ID → manual:<uuid>", d4.j.platform === "manual" && (await rowsOf(USERS.tokA)).some((r) => r.product_key.startsWith("manual:")), d4.j);
  const d5 = await save("tokA", { id: d4.j.id, name: "Sem link editado", link: "" });
  ok("reenvio por id atualiza o mesmo registro", d5.j.action === "updated" && (await rowsOf(USERS.tokA)).find((r) => r.id === d4.j.id).name === "Sem link editado");
  await save("tokA", { name: "Shopee", link: "https://shopee.com.br/Produto-i.111.222" });
  await save("tokA", { name: "ML", link: "https://www.mercadolivre.com.br/produto-MLB-1234567890" });
  ok("Shopee (shopid.itemid) e Mercado Livre (MLB) identificados", (await rowsOf(USERS.tokA)).some((r) => r.product_key === "shopee:111.222") && (await rowsOf(USERS.tokA)).some((r) => r.product_key === "mercadolivre:MLB1234567890"));
  const preHero = (await rowsOf(USERS.tokA))[0].images.transparent.path;
  await save("tokA", { images: { transparent: dURL(pngBytes(720, 1280, 6, { pad: 50 }), "image/png") } });
  const postRow = (await rowsOf(USERS.tokA))[0];
  ok("Hero substituído: caminho novo e objeto antigo removido após o commit", postRow.images.transparent.path !== preHero && !S.objects.has(preHero));

  console.log("\n[D] Atomicidade: nada se perde em falhas");
  await reset();
  const base = await save("tokA", { name: "Atômico", link: "https://www.tiktok.com/view/product/3333333333333" });
  const before = (await rowsOf(USERS.tokA))[0];
  // (1) COMMIT falha com o MESMO conteúdo: o caminho novo coincide com o atual → não pode ser apagado
  S.failRpc = { fn: "nx_library_commit", n: 1 };
  const cf = await save("tokA", { id: base.j.id, name: "Atômico 2", link: "https://www.tiktok.com/view/product/3333333333333" });
  const after = (await rowsOf(USERS.tokA))[0];
  ok("commit falha → erro e a linha antiga permanece íntegra", cf.s >= 400 && after.name === "Atômico" && Number(after.bytes) === Number(before.bytes), cf.j);
  ok("commit falha com conteúdo idêntico → objetos atuais AINDA existem", Object.values(before.images).every((m) => S.objects.has(m.path)));
  ok("commit falha → reserva liberada (sem vazamento de cota)", (await cnt("select count(*) n from public.nx_library_reservations")) === 0);
  // (2) UPLOAD falha: as fotos antigas permanecem e a reserva é liberada
  S.failUpload = true;
  const uf = await save("tokA", { id: base.j.id, images: { transparent: dURL(pngBytes(720, 1280, 6, { pad: 90 }), "image/png") } });
  S.failUpload = false;
  ok("upload falha → 502, sem reserva pendente e fotos antigas intactas", uf.s === 502 && Object.values(before.images).every((m) => S.objects.has(m.path)) && (await cnt("select count(*) n from public.nx_library_reservations")) === 0, uf.j);
  // (3) EXCLUSÃO: falha nos arquivos → registro volta a 'active' e nada se perde
  S.failDelete = true;
  const df = await call("tokA", { action: "delete", id: base.j.id });
  S.failDelete = false;
  const still = (await rowsOf(USERS.tokA))[0];
  ok("exclusão: falha nos arquivos → 502, registro 'active' e arquivos preservados", df.s === 502 && still.status === "active" && Object.values(still.images).every((m) => S.objects.has(m.path)), df.j);
  // (4) EXCLUSÃO: pendente ('deleting') é concluída pelo reconcile
  const d6 = await save("tokA", { name: "Para apagar", link: "https://www.tiktok.com/view/product/4444444444444" });
  await db.query("update public.nx_product_library set status = 'deleting' where id = $1", [d6.j.id]);
  const rec = await call("tokA", { action: "reconcile" });
  ok("reconcile conclui exclusão pendente (linha e arquivos removidos)", (await cnt("select count(*) n from public.nx_product_library where id = $1", [d6.j.id])) === 0 && !userObjs(USERS.tokA).some((k) => k.includes(`/${d6.j.id}/`)), rec.j);

  console.log("\n[E] Cota atômica (inclusive requisições simultâneas)");
  await reset();
  const e1 = { ...baseEnv(), NX_LIBRARY_QUOTA_MB: "1" };
  const big = (pad) => dURL(pngBytes(720, 1280, 6, { pad }), "image/png");
  const first = await save("tokA", { name: "Cota 1", link: "https://www.tiktok.com/view/product/7000000000001", images: { transparent: big(700000) } }, e1);
  ok("primeiro produto (≈700 KB) cabe na cota de 1 MB", first.s === 200, first.j);
  const over = await save("tokA", { name: "Cota 2", link: "https://www.tiktok.com/view/product/7000000000002", images: { transparent: big(700000) } }, e1);
  ok("segundo produto acima da cota → 413 LIB_QUOTA com uso e limite", over.s === 413 && over.j.code === "LIB_QUOTA" && over.j.limitBytes === 1048576 && over.j.usedBytes > 0 && over.j.usedBytes <= 1048576, over.j);
  ok("cota recusada não envia nada ao Storage", !userObjs(USERS.tokA).some((k) => k.includes("/" + over.j.id)) && (await rowsOf(USERS.tokA)).length === 1);
  await reset();
  const e2 = { ...baseEnv(), NX_LIBRARY_QUOTA_MB: "1" };
  // 8 requisições simultâneas de ~300 KB: só 3 cabem em 1 MB (≈900 KB); nenhuma pode estourar
  const burst = await Promise.all(Array.from({ length: 8 }, (_, i) => save("tokA", { name: "Burst " + i, link: `https://www.tiktok.com/view/product/810000000000${i}`, images: { transparent: big(300000) } }, e2)));
  const okN = burst.filter((r) => r.s === 200).length;
  const usedNow = Number((await dbDirect("select coalesce(sum(bytes),0)::bigint as s from public.nx_product_library where user_id = $1", [USERS.tokA]))[0].s);
  ok("8 concorrentes: nunca ultrapassa a cota (soma ≤ 1 MB)", usedNow <= 1048576, { usedNow, okN });
  ok("8 concorrentes: exatamente 3 aceitos e 5 recusados (413)", okN === 3 && burst.filter((r) => r.s === 413).length === 5, burst.map((r) => r.s));
  ok("sem reservas órfãs após a rajada", (await cnt("select count(*) n from public.nx_library_reservations")) === 0);
  await db.query("insert into public.nx_library_reservations (user_id, bytes, created_at) values ($1, 500000, now() - interval '2 hours')", [USERS.tokA]);
  ok("reserva antiga (2 h) expira e não bloqueia a cota", (await dbDirect("select public.nx_library_reserve($1::uuid, 10, 1048576, null, 900) as r", [USERS.tokA]))[0].r !== null && (await cnt("select count(*) n from public.nx_library_reservations where created_at < now() - interval '1 hour'")) === 0);
  await db.exec("delete from public.nx_library_reservations");
  await db.query("insert into public.nx_library_quota (user_id, max_bytes) values ($1, 10485760)", [USERS.tokA]);
  const ov = await save("tokA", { name: "Override", link: "https://www.tiktok.com/view/product/7100000000001", images: { transparent: big(900000) } }, e2);
  ok("override por usuário (nx_library_quota) libera o salvamento", ov.s === 200, ov.j);
  await db.exec("delete from public.nx_library_quota");
  // reserva e commit direto no SQL (estado limpo: sem produtos das seções anteriores)
  await db.exec("truncate public.nx_product_library, public.nx_library_reservations");
  const r1 = (await dbDirect("select public.nx_library_reserve($1::uuid, 600, 1000, null, 900) as r", [USERS.tokA]))[0].r;
  const r2 = (await dbDirect("select public.nx_library_reserve($1::uuid, 600, 1000, null, 900) as r", [USERS.tokA]))[0].r;
  ok("reserva: soma de reservas em voo respeita o limite (2º de 600 em 1000 → null)", r1 !== null && r2 === null);
  await db.exec("truncate public.nx_library_reservations");
  const rr = (await dbDirect("select public.nx_library_reserve($1::uuid, 100, 1000, null, 900) as r", [USERS.tokA]))[0].r;
  const com = await dbDirect("select public.nx_library_commit($1::uuid, $2::uuid, $3::jsonb) as c", [USERS.tokA, rr, { id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", platform: "manual", product_key: "manual:commit-ok", name: "Commit OK", bytes: 100, data: {}, images: {}, gallery: [] }]);
  ok("commit grava e consome a reserva na mesma transação", com[0].c.action === "created" && (await cnt("select count(*) n from public.nx_library_reservations where id = $1", [rr])) === 0);
  ok("commit com reserva inexistente → RESERVATION_LOST (nada gravado)", /RESERVATION_LOST/.test(await sqlErr("select public.nx_library_commit($1::uuid, $2::uuid, $3::jsonb)", [USERS.tokA, "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", { id: "ffffffff-ffff-4fff-8fff-fffffffffff1", platform: "manual", product_key: "manual:lost", name: "x", bytes: 1 }])) && (await cnt("select count(*) n from public.nx_product_library where product_key = 'manual:lost'")) === 0);
  const rr2 = (await dbDirect("select public.nx_library_reserve($1::uuid, 100, 1000, null, 900) as r", [USERS.tokA]))[0].r;
  const uniq = await sqlErr("select public.nx_library_commit($1::uuid, $2::uuid, $3::jsonb)", [USERS.tokA, rr2, { id: "99999999-9999-4999-8999-999999999999", platform: "manual", product_key: "manual:commit-ok", name: "Duplicada", bytes: 100 }]);
  ok("commit com chave duplicada (unique) → erro, linha original intacta e reserva MANTIDA (libera o servidor)", !!uniq && (await cnt("select count(*) n from public.nx_library_reservations where id = $1", [rr2])) === 1 && (await cnt("select count(*) n from public.nx_product_library where product_key = 'manual:commit-ok'")) === 1, uniq);
  await db.exec("truncate public.nx_library_reservations");
  ok("release devolve a cota (libera reserva)", (await dbDirect("select public.nx_library_release($1::uuid, $2::uuid) as r", [USERS.tokA, rr2]))[0].r === false);

  console.log("\n[F] Paginação completa e pesquisa segura");
  await reset();
  for (let i = 0; i < 60; i++) await db.query("insert into public.nx_product_library (user_id, platform, product_key, name, bytes, updated_at) values ($1, 'manual', $2, $3, 1, now() - ($4 || ' minutes')::interval)", [USERS.tokA, `manual:p${i}`, `Produto ${String(i).padStart(2, "0")}`, String(i)]);
  const seen = []; let cur = null, pages = 0; const statuses = [];
  do { const r = await call("tokA", { action: "list", limit: 20, ...(cur ? { cursor: cur } : {}) }); statuses.push(r.s); seen.push(...(r.j.items || []).map((x) => x.id)); cur = r.j.nextCursor; pages++; if (pages > 10) break; } while (cur);
  ok("paginação: todas as páginas respondem 200 (erro não pode encerrar a paginação em silêncio)", statuses.every((s) => s === 200), statuses);
  ok("paginação: 60 itens em 3 páginas, sem perda e sem duplicata", pages === 3 && seen.length === 60 && new Set(seen).size === 60, { pages, n: seen.length });
  const ord = (await call("tokA", { action: "list", limit: 50 })).j.items.map((x) => x.name);
  ok("ordem por mais recente (updated_at desc)", ord[0] === "Produto 00" && ord[1] === "Produto 01", ord.slice(0, 3));
  // "Produto 1" casa exatamente 10 nomes (10–19): com limit 5 são 2 páginas
  const q1 = await call("tokA", { action: "list", q: "Produto 1", limit: 5 });
  ok("busca restringe e a paginação funciona com busca (1ª página, cursor)", q1.j.items.length === 5 && q1.j.nextCursor !== null && q1.j.items.every((x) => x.name.startsWith("Produto 1")), q1.j.items && q1.j.items.length);
  const q2 = await call("tokA", { action: "list", q: "Produto 1", limit: 5, cursor: q1.j.nextCursor });
  ok("segunda página da busca traz o restante (5), sem repetir e fim do cursor", q2.j.items.length === 5 && q2.j.nextCursor === null && q2.j.items.every((x) => !q1.j.items.some((y) => y.id === x.id)), q2.j.items && q2.j.items.length);
  const inj = await call("tokA", { action: "list", q: '") ,user_id.neq.' + USERS.tokB + '%_*' });
  ok("busca com injeção de filtro/curingas é sanitizada (sem erro, só dados do dono)", inj.s === 200 && (inj.j.items || []).every((x) => x.name.startsWith("Produto")), inj.j);
  ok("cursor forjado/inválido → 400 LIB_CURSOR", (await call("tokA", { action: "list", cursor: "bogus!!" })).j.code === "LIB_CURSOR");
  ok("limite máximo 50 respeitado", (await call("tokA", { action: "list", limit: 999 })).j.items.length === 50);
  await reset();
  const pA = await save("tokA", { name: "Privado A", link: "https://www.tiktok.com/view/product/6000000000001" });
  ok("isolamento na lista: B não vê A", (await call("tokB", { action: "list" })).j.items.length === 0);
  ok("get/delete/repair de item alheio → 404", (await call("tokB", { action: "get", id: pA.j.id })).s === 404 && (await call("tokB", { action: "delete", id: pA.j.id })).s === 404 && (await call("tokB", { action: "repair", id: pA.j.id })).s === 404);
  ok("item alheio segue intacto após tentativas de B", (await rowsOf(USERS.tokA)).length === 1);

  console.log("\n[G] Galeria remota: SSRF, redirecionamentos e formato");
  await reset();
  const okUrl = "https://static.tiktokcdn.com/img/a.png";
  S.remote.set(okUrl, { body: pngBytes(800, 800, 2), mime: "image/png" });
  S.remote.set("https://p16.tiktokcdn.com/bad.jpg", { body: Buffer.from("<html>no</html>"), mime: "text/html" });
  S.remote.set("https://p16.tiktokcdn.com/big.png", { body: pngBytes(10, 10), mime: "image/png", len: 9 * 1048576 });
  S.remote.set("https://p16.tiktokcdn.com/redir.png", { location: "https://169.254.169.254/latest" });
  S.remote.set("https://p17.tiktokcdn.com/redir.png", { location: okUrl });
  const blocked = ["http://static.tiktokcdn.com/x.png", "https://169.254.169.254/x.png", "https://localhost/x.png", "https://evil.com/x.png", "https://tiktokcdn.com.evil.com/x.png", "https://user:pw@static.tiktokcdn.com/x.png", "https://static.tiktokcdn.com:8443/x.png", "https://10.0.0.5/x.png"];
  const g1 = await save("tokA", { remoteImages: [okUrl, "https://p16.tiktokcdn.com/bad.jpg", "https://p16.tiktokcdn.com/big.png", "https://p16.tiktokcdn.com/redir.png", "https://p17.tiktokcdn.com/redir.png", ...blocked] });
  ok("apenas hosts permitidos foram buscados (nada bloqueado chegou ao fetch)", S.remoteCalls.every((x) => x.startsWith("https://") && !/169\.254|localhost|evil|10\.0\.0\.5/.test(x)), S.remoteCalls);
  ok("redirect para IP privado não é seguido", !S.remoteCalls.some((x) => x.includes("169.254")));
  ok("imagem válida (redirect permitido) salva; inválidas puladas sem derrubar o salvamento", g1.s === 200 && g1.j.galleryKept === 2 && g1.j.gallerySkipped >= 6, g1.j);
  const gr = (await rowsOf(USERS.tokA))[0];
  ok("galeria registrada como referência (sourceUrl, host, path)", gr.gallery.length === 2 && gr.gallery.every((x) => x.sourceUrl && x.host && x.path), gr.gallery);
  const g2 = await save("tokA", { id: gr.id, remoteImages: ["https://evil.com/y.png"] });
  ok("galeria nova toda inválida NÃO apaga a galeria anterior", g2.j.galleryKept === 2 && (await rowsOf(USERS.tokA))[0].gallery.length === 2);

  console.log("\n[H] Recuperação, reconciliação e órfãos");
  // A galeria desta suíte tem 2 entradas com o MESMO conteúdo (mesmo caminho content-addressed): perder o objeto afeta as duas.
  const gBefore = (await rowsOf(USERS.tokA))[0].gallery;
  const gp = gBefore[0].path; S.objects.delete(gp);
  S.remoteCalls = [];
  const rp = await call("tokA", { action: "repair", id: gr.id });
  const lostEntries = gBefore.filter((x) => x.path === gp).length;
  ok("repair re-baixa só as fotos da galeria perdidas (origem remota, nada além)", rp.j.repaired === lostEntries && rp.j.failed === 0 && S.remoteCalls.length <= lostEntries + 1 && S.remoteCalls.every((u) => u.startsWith("https://")), { rp: rp.j, calls: S.remoteCalls });
  ok("repair restaura o objeto e a linha continua apontando para objetos EXISTENTES (defeito corrigido: não apagar caminho recém-regravado)", (await rowsOf(USERS.tokA))[0].gallery.every((x) => S.objects.has(x.path)) && S.objects.has(gp));
  const mainLost = (await rowsOf(USERS.tokA))[0].images.clean.path; S.objects.delete(mainLost);
  const rp2 = await call("tokA", { action: "repair", id: gr.id });
  ok("foto processada perdida → needsReprocess (nada é gerado nem cobrado)", rp2.j.needsReprocess === true && S.mediaCalls === 0, rp2.j);
  const orphanOld = `${USERS.tokA}/ffffffff-ffff-4fff-8fff-ffffffffffff/original-old.png`;
  S.objects.set(orphanOld, { b: Buffer.from("x"), t: Date.now() - 2 * 3600 * 1000 });
  const orphanNew = `${USERS.tokA}/ffffffff-ffff-4fff-8fff-fffffffffffe/original-new.png`;
  S.objects.set(orphanNew, { b: Buffer.from("y"), t: Date.now() });
  const rc = await call("tokA", { action: "reconcile" });
  ok("reconcile remove órfão antigo e preserva órfão recente (janela de 15 min)", !S.objects.has(orphanOld) && S.objects.has(orphanNew), rc.j);
  ok("reconcile nunca apaga objeto referenciado", (await rowsOf(USERS.tokA))[0].images.transparent && S.objects.has((await rowsOf(USERS.tokA))[0].images.transparent.path));

  console.log("\n[I] Exclusão, Storage ausente e isolamento de mídia");
  await reset();
  const dz = await save("tokA", { name: "Excluir", link: "https://www.tiktok.com/view/product/5000000000001" });
  const dres = await call("tokA", { action: "delete", id: dz.j.id });
  ok("exclusão remove arquivos e linha", dres.s === 200 && (await rowsOf(USERS.tokA)).length === 0 && userObjs(USERS.tokA).length === 0, dres.j);
  S.storageMissing = true;
  const sm = await save("tokA", { name: "Sem bucket", link: "https://www.tiktok.com/view/product/5000000000002" });
  ok("bucket privado ausente → 503 LIB_STORAGE_MISSING, sem linha", sm.s === 503 && sm.j.code === "LIB_STORAGE_MISSING" && (await rowsOf(USERS.tokA)).length === 0, sm.j);
  S.storageMissing = false;
  ok("sem configuração do Supabase → 503 LIB_CONFIG", (await call("tokA", { action: "list" }, { ...baseEnv(), SUPABASE_SERVICE_ROLE_KEY: "" })).j.code === "LIB_CONFIG");
  ok("nenhuma chamada a fornecedor de mídia no fluxo inteiro", S.mediaCalls === 0, S.mediaCalls);

  console.log(`\n${pass} passaram · ${fail} falharam`);
  await db.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("ERRO FATAL:", e); process.exit(1); });
