// Testes SIMULADOS da persistência de CTA por cliente (functions/api/ad-prefs.js + supabase/nx_ad_cta_prefs.sql).
// Supabase falso em memória. Nenhuma chamada real.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log("  ok  " + name); } catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); } }

const UA = "aaaaaaaa-0000-4000-8000-000000000001", UB = "bbbbbbbb-0000-4000-8000-000000000002";
const TOK = { "tok-a": UA, "tok-b": UB };
const ENV = { SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "srv" };

function fakeSupabase({ tableMissing = false } = {}) {
  const store = new Map(); const calls = [];
  const f = async (url, init = {}) => {
    const u = String(url), m = (init.method || "GET").toUpperCase();
    calls.push({ u, m });
    if (u.includes("/auth/v1/user")) {
      const tok = (init.headers.Authorization || "").replace("Bearer ", "");
      return TOK[tok] ? new Response(JSON.stringify({ id: TOK[tok] }), { status: 200 }) : new Response("", { status: 401 });
    }
    if (u.includes("/rest/v1/nx_ad_cta_prefs")) {
      if (tableMissing) return new Response(JSON.stringify({ code: "PGRST205", message: "does not exist" }), { status: 404 });
      if (m === "GET") {
        const uid = new URL(u).searchParams.get("user_id").replace("eq.", "");
        const row = store.get(uid);
        return new Response(JSON.stringify(row ? [{ data: row }] : []), { status: 200 });
      }
      if (m === "POST") {
        const rows = JSON.parse(init.body);
        for (const r of rows) store.set(r.user_id, r.data);
        return new Response("", { status: 201 });
      }
    }
    return new Response("", { status: 599 });
  };
  return { f, store, calls };
}

async function req(mod, method, token, body, env = ENV, shared = null) {
  const real = globalThis.fetch; const sb = shared || fakeSupabase(env.__missing ? { tableMissing: true } : {}); globalThis.fetch = sb.f;
  try {
    const headers = { authorization: token ? "Bearer " + token : "" };
    if (method === "PUT") headers["content-type"] = "application/json";
    const request = new Request("https://x.test/api/ad-prefs", { method, headers, body: method === "PUT" ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined });
    const res = method === "GET" ? await mod.onRequestGet({ request, env }) : await mod.onRequestPut({ request, env });
    return { status: res.status, j: await res.json(), sb };
  } finally { globalThis.fetch = real; }
}

(async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, "functions", "api", "ad-prefs.js")).href);
  console.log("ad-prefs (CTA por cliente, simulado):");

  await t("sem token: 401 em leitura e gravação", async () => {
    assert.strictEqual((await req(mod, "GET", null)).status, 401);
    assert.strictEqual((await req(mod, "PUT", null, { plataforma: "whatsapp" })).status, 401);
  });

  await t("token inválido: 401 (nada gravado)", async () => {
    const r = await req(mod, "PUT", "token-falso", { plataforma: "whatsapp" });
    assert.strictEqual(r.status, 401); assert.strictEqual(r.sb.store.size, 0);
  });

  await t("gravar e ler o próprio dono: dados validados voltam", async () => {
    const sb = fakeSupabase();
    const r = await req(mod, "PUT", "tok-a", { plataforma: "instagram", cc: "55", national: "(11) 91234-5678", mensagem: "Oi", url: "https://instagram.com/loja" }, ENV, sb);
    assert.strictEqual(r.status, 200, JSON.stringify(r.j));
    assert.deepStrictEqual(r.j.prefs, { plataforma: "instagram", cc: "55", national: "11912345678", mensagem: "Oi", url: "https://instagram.com/loja" });
    const g = await req(mod, "GET", "tok-a", null, ENV, sb);
    assert.strictEqual(g.status, 200);
    assert.deepStrictEqual(g.j.prefs, r.j.prefs, "leitura não devolveu o que foi gravado (entre dispositivos)");
  });

  await t("ISOLAMENTO: o usuário B não lê os dados do usuário A", async () => {
    const sb = fakeSupabase();
    const realFetch = globalThis.fetch; globalThis.fetch = sb.f;
    try {
      await mod.onRequestPut({ request: new Request("https://x/api/ad-prefs", { method: "PUT", headers: { authorization: "Bearer tok-a", "content-type": "application/json" }, body: JSON.stringify({ plataforma: "tiktok_shop", url: "https://tiktok.com/@loja" }) }), env: ENV });
      const b = await mod.onRequestGet({ request: new Request("https://x/api/ad-prefs", { headers: { authorization: "Bearer tok-b" } }), env: ENV });
      assert.deepStrictEqual(await b.json(), { ok: true, prefs: {} });
      const a = await mod.onRequestGet({ request: new Request("https://x/api/ad-prefs", { headers: { authorization: "Bearer tok-a" } }), env: ENV });
      assert.strictEqual((await a.json()).prefs.plataforma, "tiktok_shop");
    } finally { globalThis.fetch = realFetch; }
  });

  await t("corpo não define o dono: user_id no corpo de B é ignorado ao gravar com token de A", async () => {
    const sb = fakeSupabase(); const realFetch = globalThis.fetch; globalThis.fetch = sb.f;
    try {
      await mod.onRequestPut({ request: new Request("https://x/api/ad-prefs", { method: "PUT", headers: { authorization: "Bearer tok-a", "content-type": "application/json" }, body: JSON.stringify({ user_id: UB, plataforma: "youtube" }) }), env: ENV });
      assert.ok(sb.store.has(UA), "gravou fora do dono do token");
      assert.ok(!sb.store.has(UB), "user_id do corpo foi aceito");
    } finally { globalThis.fetch = realFetch; }
  });

  await t("URL insegura é descartada antes de gravar (javascript:, data:, credenciais)", async () => {
    for (const ruim of ["javascript:alert(1)", "data:text/html,x", "https://u:p@site.com"]) {
      const r = await req(mod, "PUT", "tok-a", { plataforma: "outra", url: ruim });
      assert.strictEqual(r.status, 200); assert.strictEqual(r.j.prefs.url, undefined, "gravou: " + ruim);
    }
  });

  await t("campos de credencial e lixo não são gravados", async () => {
    const r = await req(mod, "PUT", "tok-a", { plataforma: "whatsapp", token: "sb-segredo", access_token: "x", lixo: 1 });
    assert.deepStrictEqual(r.j.prefs, { plataforma: "whatsapp" });
  });

  await t("corpo inválido: 400; corpo grande: 413; sem configuração: 503", async () => {
    assert.strictEqual((await req(mod, "PUT", "tok-a", "{nao-json")).status, 400);
    assert.strictEqual((await req(mod, "PUT", "tok-a", "[1,2]")).status, 400);
    assert.strictEqual((await req(mod, "PUT", "tok-a", "x".repeat(5000))).status, 413);
    const semCfg = await mod.onRequestGet({ request: new Request("https://x/api/ad-prefs", { headers: { authorization: "Bearer tok-a" } }), env: { SUPABASE_URL: "x" } });
    assert.strictEqual(semCfg.status, 503);
  });

  await t("tabela ausente (SQL ainda não aplicado): 503 PREFS_TABLE_MISSING, não silencioso", async () => {
    const r = await req(mod, "PUT", "tok-a", { plataforma: "whatsapp" }, { ...ENV, __missing: true });
    assert.strictEqual(r.status, 503); assert.strictEqual(r.j.code, "PREFS_TABLE_MISSING");
  });

  await t("SQL: RLS ativo, sem acesso anônimo, políticas só do próprio dono (auth.uid() = user_id)", () => {
    const sql = fs.readFileSync(path.join(ROOT, "supabase", "nx_ad_cta_prefs.sql"), "utf8");
    assert.ok(/enable row level security/.test(sql));
    assert.ok(/revoke all on public\.nx_ad_cta_prefs from anon/.test(sql));
    for (const op of ["select", "insert", "update", "delete"]) assert.ok(new RegExp("nx_ad_cta_prefs_" + op + "_own").test(sql), "política " + op + " ausente");
    assert.ok((sql.match(/auth\.uid\(\) = user_id/g) || []).length >= 5, "políticas sem vínculo ao dono");
    assert.ok(!/to public|using \(true\)/i.test(sql), "política aberta");
  });

  console.log(`\nad-prefs: ${pass} ok, ${fail} falha(s)`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
