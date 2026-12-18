// Testes GRATUITOS do modo publicitário (functions/api/ad-studio.js). fetch simulado: nenhuma chamada real.
const assert = require("assert");
const path = require("path");
const fs = require("fs");
const { pathToFileURL } = require("url");

const FILE = path.join(__dirname, "..", "functions", "api", "ad-studio.js");
let pass = 0, fail = 0;
const ok = (n) => { pass++; console.log("  ok  " + n); };
const ko = (n, e) => { fail++; console.log("  FALHOU " + n + " :: " + e.message); };
async function t(name, fn) { try { await fn(); ok(name); } catch (e) { ko(name, e); } }

const UID = "11111111-2222-3333-4444-555555555555";
const ENV_BASE = { AD_STUDIO_ENABLED: "1", SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "srv", OPENAI_API_KEY: "sk-test-nao-real", STUDIO_USD_BUDGET: "2.00" };
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const B64_OUT = Buffer.from("fake-png-output").toString("base64");

function makeFetch(opts = {}) {
  const calls = [];
  const fake = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || "GET" });
    const u = String(url);
    if (u.startsWith("https://sb.test/auth/v1/user")) {
      if (opts.noAuth) return new Response("{}", { status: 401 });
      return new Response(JSON.stringify({ id: UID }), { status: 200 });
    }
    if (u.includes("/rest/v1/nx_studio_ledger") && (init.method || "GET") === "GET") return new Response(JSON.stringify(opts.ledger || []), { status: 200 });
    if (u.includes("/rest/v1/nx_studio_ledger") && init.method === "POST") return new Response(JSON.stringify([{ id: 42 }]), { status: 201 });
    if (u.includes("/rest/v1/nx_studio_ledger") && init.method === "PATCH") return new Response("", { status: 204 });
    if (u.includes("/rest/v1/nx_studio_ledger") && init.method === "DELETE") return new Response("", { status: 204 });
    if (u.startsWith("https://api.openai.com/v1/models/")) return new Response("{}", { status: 200 }); // validação gratuita do modelo
    if (u === "https://api.openai.com/v1/images/edits") {
      if (opts.openaiFail) return new Response(JSON.stringify({ error: { message: "falha simulada" } }), { status: 500 });
      return new Response(JSON.stringify({ data: [{ b64_json: B64_OUT }], usage: { input_tokens: 1000, output_tokens: 500 } }), { status: 200 });
    }
    return new Response("nao esperado: " + u, { status: 599 });
  };
  return { fake, calls };
}

async function run(env, body, headers, fetchOpts) {
  const mod = await import(pathToFileURL(FILE).href);
  const { fake, calls } = makeFetch(fetchOpts);
  const real = globalThis.fetch;
  globalThis.fetch = fake;
  try {
    const req = new Request("https://x.test/api/ad-studio", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer tok", ...(headers || {}) }, body: JSON.stringify(body) });
    const res = await mod.onRequestPost({ request: req, env });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data, calls };
  } finally { globalThis.fetch = real; }
}
const openaiCalls = (calls) => calls.filter((c) => c.url.includes("api.openai.com") && !c.url.includes("/v1/models/")); // GET de modelo é gratuito
const ledgerWrites = (calls) => calls.filter((c) => c.url.includes("nx_studio_ledger") && c.method !== "GET");

const PRODUTO = { productName: "Perfume", benefits: ["Frasco de cristal azul", "Detalhes dourados artesanais"], niche: "perfume", audience: "" };
const COPIA = { headline: "TODO MUNDO VAI PERGUNTAR ONDE COMPROU.", complement: "Frasco de cristal azul, pensado para quem repara nos detalhes.", cta: "Garanta o seu agora" };
const base = (extra) => ({ action: "plan", fmt: "9:16", platform: "instagram", destination: "loja", productName: PRODUTO.productName, benefits: PRODUTO.benefits, niche: "perfume", copy: COPIA, ...extra });

(async () => {
  console.log("ad-studio (gratuitos):");

  await t("desligado por padrão: 403 sem chamadas", async () => {
    const r = await run({ ...ENV_BASE, AD_STUDIO_ENABLED: "0" }, base());
    assert.strictEqual(r.status, 403); assert.strictEqual(r.calls.length, 0);
  });

  await t("sem autenticação: 401", async () => {
    const r = await run(ENV_BASE, base(), {}, { noAuth: true });
    assert.strictEqual(r.status, 401); assert.strictEqual(openaiCalls(r.calls).length, 0);
  });

  await t("plan é GRATUITO: nenhuma chamada ao fornecedor nem ao livro-razão", async () => {
    const r = await run(ENV_BASE, base());
    assert.strictEqual(r.status, 200); assert.strictEqual(r.data.charged, 0);
    assert.strictEqual(openaiCalls(r.calls).length, 0); assert.strictEqual(ledgerWrites(r.calls).length, 0);
  });

  await t("plan devolve prompt com os textos EXATOS e acentos preservados", async () => {
    const r = await run(ENV_BASE, base({ highlights: ["Dourados"] }));
    const p = r.data.prompt;
    assert.ok(p.includes(`"${COPIA.headline}"`), "headline");
    assert.ok(p.includes(`"${COPIA.complement}"`), "complemento");
    assert.ok(p.includes(`"${COPIA.cta}"`), "CTA");
    assert.ok(p.includes('"Dourados"'), "destaque preserva caixa original");
    assert.ok(/PRODUCT FIDELITY/.test(p) && /PLACEMENT/.test(p), "fidelidade e posicionamento");
    assert.ok(/face/.test(p), "proibição de cobrir rosto");
  });

  await t("categoria e direção de arte vêm dos dados do produto (perfume → luxo)", async () => {
    const r = await run(ENV_BASE, base());
    assert.strictEqual(r.data.category, "perfume");
    assert.ok(/metallic gold/i.test(r.data.prompt));
  });

  await t("alegação 'artesanal' sustentada pelos dados passa; 'feito à mão' sem suporte é reprovado", async () => {
    const sem = await run(ENV_BASE, base({ benefits: ["Relógio de aço"], productName: "Relógio", copy: { headline: "FEITO À MÃO PARA VOCÊ BRILHAR.", complement: "Aço inoxidável.", cta: "Garanta o seu agora" } }));
    assert.strictEqual(sem.data.validation.ok, false);
    assert.ok(sem.data.validation.issues.some((i) => i.type === "alegacao_nao_sustentada"));
    const com = await run(ENV_BASE, base({ copy: { headline: "FEITO À MÃO PARA VOCÊ BRILHAR.", complement: "Detalhes dourados artesanais.", cta: "Garanta o seu agora" } }));
    assert.ok(!com.data.validation.issues.some((i) => i.type === "alegacao_nao_sustentada"));
  });

  await t("falsa escassez/promoção/'carrinho' são reprovados", async () => {
    const r = await run(ENV_BASE, base({ copy: { headline: "ÚLTIMAS UNIDADES HOJE", complement: "Desconto especial.", cta: "Compre no carrinho" } }));
    assert.strictEqual(r.data.validation.ok, false);
    const types = r.data.validation.issues.map((i) => i.type);
    assert.ok(types.includes("proibido"));
  });

  await t("sacolinha só em TikTok Shop; WhatsApp exige número do cliente", async () => {
    const a = await run(ENV_BASE, base({ destination: "tiktok_shop", platform: "instagram" }));
    assert.ok(a.data.validation.issues.some((i) => i.type === "cta_incompativel"));
    const b = await run(ENV_BASE, base({ destination: "whatsapp", whatsapp: "" }));
    assert.ok(b.data.validation.issues.some((i) => i.detail === "WhatsApp sem número do cliente"));
    const c = await run(ENV_BASE, base({ destination: "whatsapp", whatsapp: "5511988887777" }));
    assert.ok(!c.data.validation.issues.some((i) => i.type === "cta_incompativel"));
  });

  await t("generate SEM x-nx-intent: 412 e zero chamadas pagas", async () => {
    const r = await run(ENV_BASE, base({ action: "generate", stepKey: "step-aaaaaaaa", runId: "run-aaaaaaaa", refDataUrl: PNG }));
    assert.strictEqual(r.status, 412); assert.strictEqual(openaiCalls(r.calls).length, 0); assert.strictEqual(ledgerWrites(r.calls).length, 0);
  });

  await t("generate com texto reprovado: 400 antes de qualquer cobrança", async () => {
    const r = await run(ENV_BASE, base({ action: "generate", stepKey: "step-aaaaaaaa", runId: "run-aaaaaaaa", refDataUrl: PNG, copy: { headline: "ÚLTIMAS UNIDADES", complement: "x", cta: "y" } }), { "x-nx-intent": "user" });
    assert.strictEqual(r.status, 400); assert.strictEqual(openaiCalls(r.calls).length, 0); assert.strictEqual(ledgerWrites(r.calls).length, 0);
  });

  await t("generate sem orçamento configurado: 402 e zero chamadas pagas", async () => {
    const r = await run({ ...ENV_BASE, STUDIO_USD_BUDGET: "" }, base({ action: "generate", stepKey: "step-aaaaaaaa", runId: "run-aaaaaaaa", refDataUrl: PNG }), { "x-nx-intent": "user" });
    assert.strictEqual(r.status, 402); assert.strictEqual(r.data.code, "BUDGET_NOT_CONFIGURED"); assert.strictEqual(openaiCalls(r.calls).length, 0);
  });

  await t("generate sem chave do fornecedor: 503 sem chamada", async () => {
    const r = await run({ ...ENV_BASE, OPENAI_API_KEY: "" }, base({ action: "generate", stepKey: "step-aaaaaaaa", runId: "run-aaaaaaaa", refDataUrl: PNG }), { "x-nx-intent": "user" });
    assert.strictEqual(r.status, 503); assert.strictEqual(openaiCalls(r.calls).length, 0);
  });

  await t("generate válido (fetch simulado): reserva ANTES, uma chamada, tamanho do núcleo, liquidação", async () => {
    const r = await run(ENV_BASE, base({ action: "generate", stepKey: "step-aaaaaaaa", runId: "run-aaaaaaaa", refDataUrl: PNG }), { "x-nx-intent": "user" });
    assert.strictEqual(r.status, 200, JSON.stringify(r.data));
    const oa = openaiCalls(r.calls);
    assert.strictEqual(oa.length, 1, "exatamente uma chamada");
    const writes = ledgerWrites(r.calls);
    assert.strictEqual(writes[0].method, "POST", "reserva antes do envio");
    assert.ok(r.calls.indexOf(writes[0]) < r.calls.indexOf(oa[0]), "ordem reserva → envio");
    assert.ok(writes.some((w) => w.method === "PATCH"), "liquidação gravada");
    assert.strictEqual(r.data.requested.size, "1024x1536");
    assert.ok(r.data.imageDataUrl.startsWith("data:image/png;base64,"));
    assert.ok(r.data.charged > 0 && r.data.chargedKind === "real");
  });

  await t("falha do fornecedor libera a reserva como 'failed' e não entrega imagem", async () => {
    const r = await run(ENV_BASE, base({ action: "generate", stepKey: "step-aaaaaaaa", runId: "run-aaaaaaaa", refDataUrl: PNG }), { "x-nx-intent": "user" }, { openaiFail: true });
    assert.strictEqual(r.status, 502); assert.strictEqual(r.data.imageDataUrl, undefined);
    assert.ok(ledgerWrites(r.calls).some((w) => w.method === "PATCH"));
  });

  await t("listas de bloqueio do servidor iguais às do motor do anúncio (sem divergência)", async () => {
    const srv = fs.readFileSync(FILE, "utf8");
    const eng = fs.readFileSync(path.join(__dirname, "..", "anuncio", "nx-ad-engine.js"), "utf8");
    const grab = (src, name) => { const m = new RegExp("(?:var|const) " + name + " = \\[([\\s\\S]*?)\\];").exec(src); assert.ok(m, name); return m[1].replace(/\s+/g, " ").trim(); };
    const srvBanned = grab(srv, "BANNED"), engBanned = grab(eng, "BANNED");
    assert.strictEqual(srvBanned, engBanned);
  });

  await t("tipo gravado no livro-razão é aceito pela tabela (kind in backdrop/cutout/vision)", async () => {
    const srv = fs.readFileSync(FILE, "utf8");
    const sql = fs.readFileSync(path.join(__dirname, "..", "supabase", "nx_studio_ledger.sql"), "utf8");
    // reserve recebe o tipo por parâmetro (padrão "backdrop"); a sugestão de texto usa "vision". Ambos devem ser aceitos pela tabela.
    const m = /async function reserve\(env, uid, \{[^}]*kind = "([a-z_]+)"/.exec(srv);
    assert.ok(m, "padrão de kind não encontrado no reserve");
    assert.ok(srv.includes('kind: "vision"'), "tipo vision não usado");
    const allowed = /kind in \(([^)]*)\)/.exec(sql)[1].replace(/'/g, "").split(",").map((s) => s.trim());
    for (const k of [m[1], "vision"]) assert.ok(allowed.includes(k), "kind '" + k + "' não aceito: " + allowed.join("/"));
  });

  console.log(`\nad-studio: ${pass} ok, ${fail} falha(s)`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
