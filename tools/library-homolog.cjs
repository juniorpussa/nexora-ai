#!/usr/bin/env node
/* NEXORA.AI — MINHA BIBLIOTECA v3 · HOMOLOGAÇÃO REAL (Supabase de staging). Sem simulação: fetch real, Auth real, Storage real, Postgres real.
 * Credenciais por variável de ambiente (nunca em arquivo, nunca impressas):
 *   NX_HOMOLOG_SUPABASE_URL          https://<ref>.supabase.co  (projeto de STAGING)
 *   NX_HOMOLOG_ANON_KEY              anon key do staging
 *   NX_HOMOLOG_SERVICE_ROLE_KEY      service role do staging (usada só para criar/apagar usuários de teste e conferir o Storage)
 *   NX_HOMOLOG_CONFIRM=staging       obrigatório
 *   NX_HOMOLOG_PROD_REF              (opcional) ref do projeto de PRODUÇÃO: o script recusa se a URL o contiver
 * Não gera imagens com IA, não chama fornecedores de mídia, não consome créditos. Cria 2 usuários de teste e os remove ao final.
 *   node tools/library-homolog.cjs */
const fs = require("fs"), path = require("path"), url = require("url"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const SB = (process.env.NX_HOMOLOG_SUPABASE_URL || "").replace(/\/+$/, "");
const ANON = process.env.NX_HOMOLOG_ANON_KEY || "", SRK = process.env.NX_HOMOLOG_SERVICE_ROLE_KEY || "";
const BUCKET = "nx-library-private";
const die = (msg, code = 2) => { console.error("RECUSADO: " + msg); process.exit(code); };
if (!SB || !ANON || !SRK) die("defina NX_HOMOLOG_SUPABASE_URL, NX_HOMOLOG_ANON_KEY e NX_HOMOLOG_SERVICE_ROLE_KEY (valores não são exibidos).");
if (process.env.NX_HOMOLOG_CONFIRM !== "staging") die("defina NX_HOMOLOG_CONFIRM=staging para confirmar que o alvo é o projeto de staging.");
if (!/^https:\/\/[a-z0-9]{10,40}\.supabase\.co$/.test(SB)) die("URL do Supabase inválida (esperado https://<ref>.supabase.co).");
const REF = SB.slice(8, SB.indexOf("."));
if (process.env.NX_HOMOLOG_PROD_REF && REF === process.env.NX_HOMOLOG_PROD_REF) die("a URL aponta para o projeto de PRODUÇÃO. Abortado.", 3);

let pass = 0, fail = 0;
const ok = (n, c, info) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (info !== undefined ? " — " + JSON.stringify(info).slice(0, 240) : "")); } };

// ---- imagens sintéticas válidas (não são geradas por IA) ----
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = CRC_T[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, "ascii"), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function png(w, h, ct = 6, padBytes = 0, seed = "") {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = ct;
  const parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", Buffer.from([0x78, 0x9c, 0x63, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01]))];
  if (seed) parts.push(chunk("aXXd", Buffer.from(seed.padEnd(8, " "))));
  if (padBytes) parts.push(chunk("aXXd", Buffer.alloc(padBytes, 0x41)));
  parts.push(chunk("IEND", Buffer.alloc(0)));
  return Buffer.concat(parts);
}
function jpeg(w, h) { const sof = Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08, (h >> 8) & 0xff, h & 0xff, (w >> 8) & 0xff, w & 0xff, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01]); return Buffer.concat([Buffer.from([0xff, 0xd8]), sof, Buffer.from([0xff, 0xd9])]); }
function webp(w, h) { const data = Buffer.alloc(10); data[0] = 0x00; data.writeUIntLE(w - 1, 4, 3); data.writeUIntLE(h - 1, 7, 3); const body = Buffer.concat([Buffer.from("WEBP"), Buffer.from("VP8X"), Buffer.from([10, 0, 0, 0]), data]); const riff = Buffer.alloc(8); riff.write("RIFF", 0, "ascii"); riff.writeUInt32LE(body.length, 4); return Buffer.concat([riff, body]); }
const dURL = (b, m) => `data:${m};base64,${b.toString("base64")}`;
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const imagesFor = (seed, pad = 0) => ({ transparent: dURL(png(720, 1280, 6, pad, seed), "image/png"), clean: dURL(jpeg(64, 64), "image/jpeg"), original: dURL(jpeg(64, 64), "image/jpeg"), thumb: dURL(webp(64, 64), "image/webp") });

// ---- Auth/Storage/Postgres REAIS (fetch real) ----
const admin = (p, init = {}) => fetch(SB + p, { ...init, headers: { apikey: SRK, authorization: "Bearer " + SRK, "content-type": "application/json", ...(init.headers || {}) } });
async function makeUser(tag) {
  const email = `nx-homolog-${tag}-${Date.now()}@example.invalid`, password = crypto.randomBytes(18).toString("base64url");
  const r = await admin("/auth/v1/admin/users", { method: "POST", body: JSON.stringify({ email, password, email_confirm: true }) });
  if (!r.ok) throw new Error("criar usuário de teste falhou (status " + r.status + ")");
  const u = await r.json();
  const t = await fetch(SB + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  if (!t.ok) throw new Error("login de teste falhou (status " + t.status + ")");
  return { id: u.id, token: (await t.json()).access_token };
}
async function deleteUser(id) { await admin("/auth/v1/admin/users/" + id, { method: "DELETE" }).catch(() => {}); }
async function storageExists(key) { const r = await admin(`/storage/v1/object/info/${BUCKET}/${key}`); return r.ok; }
async function storageRemove(keys) { return admin(`/storage/v1/object/${BUCKET}`, { method: "DELETE", body: JSON.stringify({ prefixes: keys }) }); }

(async () => {
  console.log(`== Minha Biblioteca v3 · HOMOLOGAÇÃO REAL · projeto ref ${REF} (staging confirmado por NX_HOMOLOG_CONFIRM) ==`);
  const src = path.join(ROOT, "functions", "api", "library.js");
  const tmp = path.join(ROOT, "functions", "api", "__nx_homolog_library.mjs");
  fs.writeFileSync(tmp, fs.readFileSync(src, "utf8"));
  process.on("exit", () => { try { fs.unlinkSync(tmp); } catch (_) {} });
  const L = await import(url.pathToFileURL(tmp).href);
  const env = { SUPABASE_URL: SB, SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SRK };
  const call = async (token, body, extraEnv = {}) => {
    const h = { "content-type": "application/json" }; if (token) h.authorization = "Bearer " + token;
    const r = await L.onRequestPost({ request: new Request("https://homolog.invalid/api/library", { method: "POST", headers: h, body: JSON.stringify(body) }), env: { ...env, ...extraEnv } });
    return { s: r.status, j: await r.json().catch(() => ({})) };
  };
  const created = []; // para limpeza garantida
  let A, B;
  try {
    A = await makeUser("a"); B = await makeUser("b");
    console.log("  usuários de teste criados (ids não exibidos)");

    console.log("\n[1] Autenticação");
    ok("sem token → 401", (await call(null, { action: "list" })).s === 401);
    ok("token inválido → 401", (await call("token-invalido-123", { action: "list" })).s === 401);
    ok("token válido → 200 na lista", (await call(A.token, { action: "list" })).s === 200);

    console.log("\n[2] Salvar (Storage privado + Postgres real)");
    const link = `https://www.tiktok.com/view/product/${Date.now()}1`;
    const s1 = await call(A.token, { action: "save", name: "Homolog A1", link, data: { desc: "teste" }, images: imagesFor("hA1") });
    ok("salvar produto → created", s1.s === 200 && s1.j.action === "created", s1.j);
    const idA1 = s1.j.id; created.push({ tok: A.token, id: idA1 });
    const g0 = await call(A.token, { action: "get", id: idA1 });
    ok("get devolve as 4 imagens com disponibilidade", g0.s === 200 && ["transparent", "clean", "original", "thumb"].every((k) => g0.j.item.images[k] && g0.j.item.images[k].available === true), g0.j.item && Object.fromEntries(Object.entries(g0.j.item.images).map(([k, v]) => [k, v.available])));
    ok("get não expõe caminho bruto do Storage", !JSON.stringify(g0.j).includes('"path"'));
    ok("resposta de get não contém base64 nem data URL", !JSON.stringify(g0.j).includes("data:image") && !JSON.stringify(g0.j).includes("base64"));

    console.log("\n[3] Recuperar e reutilizar imagens (bytes reais do Storage)");
    const heroUrl = new URL(g0.j.item.images.transparent.url, SB).toString();
    const heroBytes = Buffer.from(await (await fetch(heroUrl)).arrayBuffer());
    ok("URL assinada devolve o Hero idêntico ao enviado (sha256)", heroBytes.length > 0 && sha(heroBytes) === sha(png(720, 1280, 6, 0, "hA1")), { bytes: heroBytes.length });
    const reuse = await call(A.token, { action: "get", id: idA1 });
    const reuseBytes = reuse.s === 200 ? Buffer.from(await (await fetch(new URL(reuse.j.item.images.transparent.url, SB).toString())).arrayBuffer()) : Buffer.alloc(0);
    ok("reuso sem reprocessar: nova leitura baixa o MESMO Hero (sha256 idêntico)", reuseBytes.length > 0 && sha(reuseBytes) === sha(heroBytes));

    console.log("\n[4] Isolamento entre usuários (dados reais)");
    const lB = await call(B.token, { action: "list" });
    ok("usuário B não vê o produto de A", !(lB.j.items || []).some((x) => x.id === idA1), lB.j.items && lB.j.items.length);
    ok("B: get do produto de A → 404", (await call(B.token, { action: "get", id: idA1 })).s === 404);
    ok("B: delete do produto de A → 404 e nada removido", (await call(B.token, { action: "delete", id: idA1 })).s === 404 && (await call(A.token, { action: "get", id: idA1 })).s === 200);
    const sB = await call(B.token, { action: "save", name: "Mesmo link do A", link, images: imagesFor("hB1") });
    ok("B salva o MESMO link → registro próprio (identidade por usuário)", sB.s === 200 && sB.j.action === "created" && sB.j.id !== idA1, sB.j);
    if (sB.j.id) created.push({ tok: B.token, id: sB.j.id });

    console.log("\n[5] Recuperação após perda de objeto (Storage removido manualmente)");
    const pre = await call(A.token, { action: "repair", id: idA1 });
    ok("repair sem perdas → nada a fazer", pre.s === 200 && pre.j.needsReprocess === false, pre.j);
    // remove a foto 'clean' real: a chave é <uid>/<rowId>/clean-<sha16>.jpg; listamos o prefixo do produto
    const lst = await admin(`/storage/v1/object/list/${BUCKET}`, { method: "POST", body: JSON.stringify({ prefix: `${A.id}/${idA1}/`, limit: 100 }) });
    const files = lst.ok ? (await lst.json()).map((x) => `${A.id}/${idA1}/${x.name}`) : [];
    const cleanFile = files.find((f) => /\/clean-/.test(f));
    ok("localizei a foto 'clean' no Storage pelo prefixo do produto", !!cleanFile, { count: files.length });
    if (cleanFile) await storageRemove([cleanFile]);
    const rep = await call(A.token, { action: "repair", id: idA1 });
    ok("repair detecta a foto perdida → needsReprocess (sem gerar nada)", rep.s === 200 && rep.j.needsReprocess === true && (rep.j.missingImages || []).includes("clean"), rep.j);
    const g1 = await call(A.token, { action: "get", id: idA1 });
    ok("get reflete a perda (clean available:false) sem quebrar as demais", g1.j.item.images.clean.available === false && g1.j.item.images.transparent.available === true);

    console.log("\n[6] Paginação real (6 produtos, página de 2)");
    const saveStatus = [];
    for (let i = 2; i <= 5; i++) { const r = await call(A.token, { action: "save", name: "Homolog A" + i, link: `https://www.tiktok.com/view/product/${Date.now()}${i}`, images: imagesFor("hA" + i) }); saveStatus.push(r.s); if (r.j.id) created.push({ tok: A.token, id: r.j.id }); }
    ok("paginação: 4 produtos extras de A gravados com 200", saveStatus.every((s) => s === 200), saveStatus);
    const seen = []; let cur = null, pages = 0; const listStatus = [];
    do { const r = await call(A.token, { action: "list", limit: 2, ...(cur ? { cursor: cur } : {}) }); listStatus.push(r.s); seen.push(...(r.j.items || []).map((x) => x.id)); cur = r.j.nextCursor; pages++; if (pages > 10) break; } while (cur);
    ok("paginação: TODAS as páginas respondem 200 (erro nunca encerra a lista em silêncio)", listStatus.every((s) => s === 200), listStatus);
    ok("paginação: 5 produtos de A em páginas de 2, sem perda e sem duplicata", seen.length === 5 && new Set(seen).size === 5 && pages === 3, { pages, n: seen.length });

    console.log("\n[7] Cota (limite de 1 MB via NX_LIBRARY_QUOTA_MB=1)");
    const countB = async () => { const r = await admin(`/storage/v1/object/list/${BUCKET}`, { method: "POST", body: JSON.stringify({ prefix: `${B.id}/`, limit: 1000 }) }); return r.ok ? (await r.json()).length : -1; };
    const beforeB = await countB();
    const big = await call(B.token, { action: "save", name: "Grande", link: `https://www.tiktok.com/view/product/${Date.now()}9`, images: imagesFor("hBig", 1200000) }, { NX_LIBRARY_QUOTA_MB: "1" });
    ok("produto acima de 1 MB → 413 LIB_QUOTA com uso e limite", big.s === 413 && big.j.code === "LIB_QUOTA" && big.j.limitBytes === 1048576, big.j);
    ok("cota recusada não cria pasta/objeto no Storage do usuário B", (await countB()) === beforeB, { beforeB, afterB: await countB() });

    console.log("\n[8] Exclusão real (arquivos e linha)");
    const dl = await call(A.token, { action: "delete", id: idA1 });
    ok("delete → 200 e produto some da lista", dl.s === 200 && !(await call(A.token, { action: "list" })).j.items.some((x) => x.id === idA1), dl.j);
    const gone = await call(A.token, { action: "get", id: idA1 });
    ok("get após exclusão → 404", gone.s === 404);
    const lst2 = await admin(`/storage/v1/object/list/${BUCKET}`, { method: "POST", body: JSON.stringify({ prefix: `${A.id}/${idA1}/`, limit: 100 }) });
    const left = lst2.ok ? (await lst2.json()).length : -1;
    ok("arquivos do produto excluído removidos do Storage", left === 0, { left });
  } catch (e) {
    fail++; console.log("  ✘ erro de execução: " + String(e.message || e).slice(0, 200));
  } finally {
    console.log("\n[limpeza] removendo produtos e usuários de teste");
    for (const c of created) { try { await L.onRequestPost({ request: new Request("https://homolog.invalid/api/library", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + c.tok }, body: JSON.stringify({ action: "delete", id: c.id }) }), env }); } catch (_) {} }
    if (A) await deleteUser(A.id); if (B) await deleteUser(B.id);
    console.log("  limpeza concluída");
  }
  console.log(`\n${pass} passaram · ${fail} falharam`);
  process.exit(fail ? 1 : 0);
})();
