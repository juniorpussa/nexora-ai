#!/usr/bin/env node
/* NEXORA.AI — ETAPA 4 (MINHA BIBLIOTECA): testa o handler REAL functions/api/library.js com Supabase simulado em memória.
 * Prova: dono sempre do token (isolamento), dedupe por link e por foto, validações de imagem/tamanho, tabela ausente (503),
 * e que NENHUMA chamada a fornecedor de mídia (fal/OpenRouter) ocorre. Sem rede real.
 *   node tests/v14-library.cjs */
const fs = require("fs"), path = require("path"), url = require("url");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i).slice(0, 300)) : "")); } };

const SB = "https://sb.test";
const USERS = { tokA: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", tokB: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" };
const PNG = "data:image/png;base64,iVBORw0KGgo=";
const JPG = "data:image/jpeg;base64,/9j/4AAQ";
const WEBP = "data:image/webp;base64,UklGRg==";
const store = { rows: [], missing: false, mediaCalls: 0, sbCalls: [] };
let seq = 0;

function parseEq(v) { return v && v.startsWith("eq.") ? v.slice(3) : null; }
function matchOr(row, expr) {
  const inner = expr.replace(/^\(/, "").replace(/\)$/, "");
  return inner.split(/,(?=\w+\.(eq|ilike)\.)/).some((cl) => {
    let m = /^(\w+)\.eq\."(.*)"$/.exec(cl); if (m) return String(row[m[1]] ?? "") === m[2];
    m = /^(\w+)\.ilike\."\*(.*)\*"$/.exec(cl); if (m) return String(row[m[1]] ?? "").toLowerCase().includes(m[2].toLowerCase());
    return false;
  });
}
function filterRows(qs) {
  return store.rows.filter((row) => {
    for (const col of ["user_id", "id", "product_key", "src_hash"]) {
      const v = parseEq(qs.get(col)); if (v !== null && String(row[col]) !== v) return false;
    }
    const or = qs.get("or"); if (or && !matchOr(row, or)) return false;
    return true;
  });
}

globalThis.fetch = async (u, opt = {}) => {
  u = String(u);
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (/\/auth\/v1\/user/.test(u)) {
    const tok = String((opt.headers || {}).Authorization || "").replace("Bearer ", "");
    return USERS[tok] ? J({ id: USERS[tok], email: "x@test.dev" }) : J({ msg: "bad jwt" }, 401);
  }
  if (u.startsWith(SB + "/rest/v1/nx_product_library")) {
    store.sbCalls.push({ method: opt.method || "GET", u });
    if (store.missing) return new Response("{\"code\":\"PGRST205\",\"message\":\"Could not find the table 'public.nx_product_library' in the schema cache\"}", { status: 404 });
    const uu = new URL(u), qs = uu.searchParams, method = opt.method || "GET";
    const body = opt.body ? JSON.parse(opt.body) : null;
    if (method === "GET") {
      let rows = filterRows(qs).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      return J(rows.map((r) => ({ ...r, thumb: (r.images || {}).thumb || null })));
    }
    if (method === "POST") {
      if (store.rows.some((r) => r.user_id === body.user_id && r.product_key === body.product_key)) return J({ code: "23505" }, 409);
      const row = { id: `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`, created_at: new Date().toISOString(), ...body };
      store.rows.push(row);
      return J([row], 201);
    }
    if (method === "PATCH") {
      const hit = filterRows(qs); hit.forEach((r) => Object.assign(r, body));
      return new Response(null, { status: 204 });
    }
    if (method === "DELETE") {
      const hit = filterRows(qs);
      store.rows = store.rows.filter((r) => !hit.includes(r));
      return J(hit, 200);
    }
  }
  if (/fal\.(run|ai|media)|queue\.fal|openrouter/.test(u)) { store.mediaCalls++; return J({ error: "bloqueado no teste" }, 500); }
  return J({ error: "rota não simulada: " + u }, 500);
};

const reqOf = (token, body) => new Request("https://x.test/api/library", {
  method: "POST",
  headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) },
  body: JSON.stringify(body),
});
const env = { SUPABASE_URL: SB, SUPABASE_ANON_KEY: "anon-test", SUPABASE_SERVICE_ROLE_KEY: "service-test-secret" };

(async () => {
  const src = path.join(ROOT, "functions", "api", "library.js");
  const tmp = path.join(ROOT, "functions", "api", "__nx_tmp_library.mjs");
  fs.writeFileSync(tmp, fs.readFileSync(src, "utf8"));
  process.on("exit", () => { try { fs.unlinkSync(tmp); } catch (_) {} });
  const L = await import(url.pathToFileURL(tmp).href);
  const call = async (token, body, e = env) => { const r = await L.onRequestPost({ request: reqOf(token, body), env: e }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  const img = { transparent: PNG, clean: JPG, original: JPG, side: PNG, listing: JPG, thumb: WEBP };
  const base = { action: "save", name: "Creme Facial X", link: "https://www.tiktok.com/view/product/1234567890123", data: { desc: "Creme hidratante", macro: "textura", restrictions: ["uso externo"] }, images: img };

  console.log("== Etapa 4 · Minha Biblioteca (servidor) ==");
  ok("sem token → 401 AUTH_REQUIRED", (await call(null, { action: "list" })).s === 401);
  ok("token inválido → 401", (await call("tokX", { action: "list" })).s === 401);
  ok("ação desconhecida → 400", (await call("tokA", { action: "hack" })).s === 400);
  ok("salvar sem Hero PNG → 400 LIB_NOT_READY", (await call("tokA", { ...base, images: { clean: JPG } })).j.code === "LIB_NOT_READY");
  ok("imagem com formato inválido → 400 LIB_IMAGE", (await call("tokA", { ...base, images: { transparent: "javascript:alert(1)" } })).j.code === "LIB_IMAGE");
  ok("imagem acima do limite por arquivo → 400", (await call("tokA", { ...base, images: { transparent: "data:image/png;base64," + "A".repeat(2700000) } })).j.code === "LIB_IMAGE");
  const big = "data:image/png;base64," + "A".repeat(2500000);
  ok("total acima de 9 MB → 413 LIB_TOO_LARGE", (await call("tokA", { ...base, images: { transparent: big, clean: big, original: big, side: big } })).s === 413);
  ok("sem nome → 400", (await call("tokA", { ...base, name: "  " })).j.code === "LIB_NAME");

  const s1 = await call("tokA", { ...base, user_id: USERS.tokB, data: { ...base.data, evil: "x" } }); // tenta forjar o dono no corpo
  ok("salvar: 201-equivalente criado (created)", s1.s === 200 && s1.j.action === "created", s1);
  const rowA = store.rows[0];
  ok("dono = token (corpo com user_id forjado é ignorado)", rowA && rowA.user_id === USERS.tokA, rowA && rowA.user_id);
  ok("campos arbitrários do data são descartados", rowA && rowA.data.evil === undefined);
  ok("chave TikTok: tt:<id do produto>", rowA && rowA.product_key === "tt:1234567890123", rowA && rowA.product_key);

  const s2 = await call("tokA", { ...base, name: "Creme Facial X v2" });
  ok("mesmo link → atualiza, NÃO duplica", s2.j.action === "updated" && s2.j.duplicate === true && store.rows.length === 1, { s2: s2.j, n: store.rows.length });
  ok("atualização mantém o id original e troca o nome", store.rows[0].name === "Creme Facial X v2" && s2.j.id === rowA.id);

  const s3 = await call("tokA", { ...base, link: "https://vt.tiktok.com/ZZZ/", });
  ok("mesma FOTO com link diferente → atualiza (sem duplicar)", s3.j.action === "updated" && store.rows.length === 1, s3.j);

  const s4 = await call("tokB", { ...base, name: "Creme do outro usuário" });
  ok("outro usuário salva o mesmo produto → registro separado (isolado)", s4.j.action === "created" && store.rows.length === 2);

  const la = await call("tokA", { action: "list" });
  ok("list: só itens do próprio usuário (último envio vence)", la.j.items.length === 1 && la.j.items[0].name === "Creme Facial X", la.j);
  ok("list devolve miniatura (thumb) e NÃO devolve imagens grandes", la.j.items[0].thumb === WEBP && la.j.items[0].images === undefined);
  const lb = await call("tokB", { action: "list", q: "outro" });
  ok("busca (q) restringe e respeita isolamento", lb.j.items.length === 1 && lb.j.items[0].name.includes("outro"));
  const lbq = await call("tokB", { action: "list", q: "Creme Facial" });
  ok("usuário B não encontra produto de A pela busca", lbq.j.items.length === 0, lbq.j);

  const idA = la.j.items[0].id;
  const gA = await call("tokA", { action: "get", id: idA });
  ok("get do próprio produto devolve as imagens", gA.s === 200 && gA.j.item.images.transparent === PNG && gA.j.item.images.side === PNG);
  const gB = await call("tokB", { action: "get", id: idA });
  ok("get de produto ALHEIO → 404 (isolamento no servidor)", gB.s === 404 && gB.j.code === "LIB_NOT_FOUND");
  const dB = await call("tokB", { action: "delete", id: idA });
  ok("delete de produto ALHEIO não apaga nada", dB.j.deleted === 0 && store.rows.some((r) => r.id === idA));
  const dA = await call("tokA", { action: "delete", id: idA });
  ok("delete do próprio produto remove o registro", dA.j.deleted === 1 && !store.rows.some((r) => r.id === idA));
  ok("id inválido → 400 (sem injeção em filtro)", (await call("tokA", { action: "get", id: "x&user_id=neq.1" })).s === 400);

  store.missing = true;
  const miss = await call("tokA", { action: "list" });
  ok("tabela ausente → 503 LIB_MISSING (sem derrubar o app)", miss.s === 503 && miss.j.code === "LIB_MISSING", miss);
  store.missing = false;

  const noCfg = await call("tokA", { action: "list" }, { ...env, SUPABASE_SERVICE_ROLE_KEY: "" });
  ok("sem configuração do Supabase → 503 LIB_CONFIG", noCfg.s === 503 && noCfg.j.code === "LIB_CONFIG");

  ok("nenhuma chamada a fornecedor de mídia (fal/OpenRouter)", store.mediaCalls === 0, store.mediaCalls);
  ok("nenhuma chamada a fal/OpenRouter registrada no fluxo", store.sbCalls.every((c) => c.u.startsWith(SB + "/rest/v1/nx_product_library")));

  console.log(`\n${pass} passaram · ${fail} falharam`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("ERRO FATAL:", e); process.exit(1); });
