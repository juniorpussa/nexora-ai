// Testes SIMULADOS da sugestão de textos por IA (action "suggest") e do logotipo de referência na geração.
// Supabase, OpenRouter e OpenAI são fakes locais: nenhuma chamada real, nenhum custo.
const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log("  ok  " + name); } catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); } }

const USER = "11111111-2222-3333-4444-555555555555";
const CATALOG = [{ id: "google/gemini-3.1-flash-lite", architecture: { input_modalities: ["text", "image", "video", "file", "audio"], output_modalities: ["text"] } }];
const PNG = "data:image/png;base64,iVBORw0KGgo=";
const JPG = "data:image/jpeg;base64,/9j/4AAQ";

function makeFake(scn) {
  const calls = []; const rows = []; let seq = 0;
  const f = async (url, init = {}) => {
    const u = String(url), m = (init.method || "GET").toUpperCase();
    calls.push({ url: u, method: m, body: init.body });
    if (u.includes("/auth/v1/user")) return new Response(JSON.stringify({ id: USER }), { status: 200 });
    if (u.includes("/rest/v1/nx_studio_ledger")) {
      if (m === "GET") return new Response(JSON.stringify(rows), { status: 200 });
      if (m === "POST") { const row = { id: "row" + (++seq), ...JSON.parse(init.body), status: "reserved" }; rows.push(row); return new Response(JSON.stringify([row]), { status: 201 }); }
      if (m === "PATCH") { const id = new URL(u).searchParams.get("id").replace("eq.", ""); const r = rows.find((x) => x.id === id); Object.assign(r, JSON.parse(init.body)); return new Response("", { status: 204 }); }
      if (m === "DELETE") return new Response("", { status: 204 });
    }
    // validação GRATUITA de modelos (catálogo / lista de modelos), antes de qualquer rota paga
    if (u.endsWith("/api/v1/models")) return scn.catalog === null ? new Response("", { status: 503 }) : new Response(JSON.stringify({ data: scn.catalog || CATALOG }), { status: 200 });
    if (u.includes("api.openai.com/v1/models/")) return new Response("{}", { status: scn.openaiModelStatus || 200 });
    if (u.includes("openrouter.ai")) return scn.openrouter(init);
    if (u.includes("api.openai.com")) return scn.openai(init);
    return new Response("", { status: 599 });
  };
  return { f, calls, rows };
}

const ENV = (extra = {}) => ({ AD_STUDIO_ENABLED: "1", SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "srv", STUDIO_USD_BUDGET: "5", OPENROUTER_API_KEY: "or-test", OPENAI_API_KEY: "oa-test", ...extra });
const BASE = { productName: "Perfume", benefits: ["Frasco de cristal azul", "Detalhes dourados"], niche: "perfume", platform: "instagram", destination: "loja", fmt: "9:16", highlights: ["cristal"] };

async function call(H, body, env, intent = true, scn) {
  const real = globalThis.fetch; const fake = makeFake(scn); globalThis.fetch = fake.f;
  try {
    const headers = { "content-type": "application/json", authorization: "Bearer t" };
    if (intent) headers["x-nx-intent"] = "user";
    const res = await H.onRequestPost({ request: new Request("https://x.test/api/ad-studio", { method: "POST", headers, body: JSON.stringify(body) }), env });
    return { status: res.status, j: await res.json(), fake };
  } finally { globalThis.fetch = real; }
}

const orOk = (sugestoes, cost) => () => new Response(JSON.stringify({ choices: [{ message: { content: "```json\n" + JSON.stringify({ sugestoes }) + "\n```" } }], usage: cost !== undefined ? { cost } : undefined }), { status: 200 });

(async () => {
  const H = await import(pathToFileURL(path.join(ROOT, "functions", "api", "ad-studio.js")).href);
  console.log("ad-ai (sugestão por IA e logotipo, simulado):");

  const SUG = [
    { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Frasco de cristal azul, pensado para quem repara nos detalhes.", cta: "Garanta o seu agora" },
    { headline: "DESCONTO IMPERDÍVEL HOJE", complement: "Frasco de cristal azul com oferta relâmpago.", cta: "Garanta o seu agora" },
    { headline: "UM DETALHE QUE CHAMA ATENÇÃO", complement: "Dourados que valorizam cada gesto no dia a dia.", cta: "Quero o meu" }
  ];

  await t("suggest SEM x-nx-intent: 412 e nenhuma chamada ao provedor", async () => {
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-00000001", runId: "run-00000001" }, ENV(), false, { openrouter: () => { throw new Error("não deveria chamar"); }, openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 412); assert.strictEqual(r.fake.calls.filter((c) => c.url.includes("openrouter")).length, 0);
  });

  await t("suggest sem chave do OpenRouter: 503 sem reserva nem chamada", async () => {
    const env = ENV({ OPENROUTER_API_KEY: "" });
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-00000002", runId: "run-00000002" }, env, true, { openrouter: () => { throw new Error("x"); }, openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 503); assert.strictEqual(r.j.code, "TEXTO_IA_NAO_CONFIGURADO");
    assert.strictEqual(r.fake.calls.filter((c) => c.method === "POST" && c.url.includes("ledger")).length, 0);
  });

  await t("suggest sem orçamento configurado: 402 sem chamada ao provedor (fail-closed)", async () => {
    const env = ENV({ STUDIO_USD_BUDGET: "" });
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-00000003", runId: "run-00000003" }, env, true, { openrouter: () => { throw new Error("x"); }, openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 402); assert.strictEqual(r.fake.calls.filter((c) => c.url.includes("chat/completions")).length, 0);
  });

  await t("suggest válido: reserva 'vision' ANTES da chamada; descarta sugestão com desconto; entrega as aprovadas", async () => {
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-00000004", runId: "run-00000004", avoid: [] }, ENV(), true,
      { openrouter: orOk(SUG, 0.0021), openai: () => { throw new Error("não deveria gerar imagem"); } });
    assert.strictEqual(r.status, 200, JSON.stringify(r.j));
    assert.strictEqual(r.j.sugestoes.length, 2, "deveria manter 2 de 3");
    assert.strictEqual(r.j.descartadas, 1);
    assert.ok(r.j.sugestoes.every((s) => !/desconto|oferta|hoje/i.test(s.headline + s.complement)), "entregou texto proibido");
    assert.strictEqual(r.j.charged, 0.0021); assert.strictEqual(r.j.chargedKind, "real");
    const idxIns = r.fake.calls.findIndex((c) => c.method === "POST" && c.url.includes("ledger"));
    const idxOr = r.fake.calls.findIndex((c) => c.url.includes("openrouter"));
    assert.ok(idxIns >= 0 && idxIns < idxOr, "reserva não foi antes da chamada de texto");
    assert.strictEqual(r.fake.rows[0].kind, "vision"); assert.strictEqual(r.fake.rows[0].status, "done");
    assert.strictEqual(r.fake.calls.filter((c) => c.url.includes("openai")).length, 0, "suggest não pode gerar imagem");
  });

  await t("sugestão que repete um título a evitar é descartada", async () => {
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-00000005", runId: "run-00000005", avoid: ["UM DETALHE QUE CHAMA ATENÇÃO"] }, ENV(), true,
      { openrouter: orOk(SUG, 0.002), openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 200);
    assert.ok(!r.j.sugestoes.some((s) => s.headline === "UM DETALHE QUE CHAMA ATENÇÃO"));
  });

  await t("resposta sem JSON válido ou todas reprovadas → 502 SUGESTAO_INVALIDA (nada é inventado)", async () => {
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-00000006", runId: "run-00000006" }, ENV(), true,
      { openrouter: orOk([{ headline: "DESCONTO HOJE", complement: "oferta relâmpago", cta: "Garanta" }], 0.001), openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 502); assert.strictEqual(r.j.code, "SUGESTAO_INVALIDA");
    const lixo = await call(H, { ...BASE, action: "suggest", stepKey: "sug-00000007", runId: "run-00000007" }, ENV(), true,
      { openrouter: () => new Response(JSON.stringify({ choices: [{ message: { content: "não consigo ajudar" } }] }), { status: 200 }), openai: () => { throw new Error("x"); } });
    assert.strictEqual(lixo.status, 502); assert.strictEqual(lixo.j.code, "SUGESTAO_INVALIDA");
  });

  await t("falha do provedor → 502, reserva liquidada como 'failed' (sem texto entregue)", async () => {
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-00000008", runId: "run-00000008" }, ENV(), true,
      { openrouter: () => new Response("erro", { status: 500 }), openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 502); assert.strictEqual(r.j.code, "TEXTO_IA_FALHOU");
    assert.strictEqual(r.fake.rows[0].status, "failed");
  });

  await t("sugestões entregues nunca contêm URL, telefone ou sacolinha fora do TikTok Shop", async () => {
    const comLink = [{ headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Veja em https://site.com.br agora.", cta: "Garanta o seu agora" },
      { headline: "UM DETALHE QUE CHAMA ATENÇÃO", complement: "Dourados que valorizam o dia.", cta: "Clique na sacolinha aqui embaixo" }];
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-00000009", runId: "run-00000009" }, ENV(), true, { openrouter: orOk(comLink, 0.002), openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 502, "sacolinha fora do TikTok Shop deveria ser descartada; link deveria ser descartado");
  });

  // ── logotipo de referência na geração ──
  const TEXTOS = { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Frasco de cristal azul, pensado para quem repara nos detalhes.", cta: "Garanta o seu agora" };
  const genBody = (extra) => ({ ...BASE, action: "generate", copy: TEXTOS, stepKey: "gen-00000001", runId: "run-gen-00001", refDataUrl: PNG, ...extra });
  const oaOk = () => new Response(JSON.stringify({ data: [{ b64_json: "iVBORw0KGgo=" }] }), { status: 200 });

  await t("geração SEM logotipo: 1 imagem ('image') e prompt sem bloco LOGO (padrão intacto)", async () => {
    let form = null;
    const r = await call(H, genBody({}), ENV(), true, { openrouter: () => { throw new Error("x"); }, openai: (init) => { form = init.body; return oaOk(); } });
    assert.strictEqual(r.status, 200, JSON.stringify(r.j));
    assert.strictEqual(form.getAll("image").length, 1); assert.strictEqual(form.getAll("image[]").length, 0);
    assert.ok(!r.j.prompt.includes("LOGO (mandatory)"));
  });

  await t("geração COM logotipo PNG: 2 referências ('image[]') e bloco LOGO no prompt", async () => {
    let form = null;
    const r = await call(H, genBody({ logos: [{ name: "WhatsApp", dataUrl: PNG }] }), ENV(), true, { openrouter: () => { throw new Error("x"); }, openai: (init) => { form = init.body; return oaOk(); } });
    assert.strictEqual(r.status, 200, JSON.stringify(r.j));
    assert.strictEqual(form.getAll("image[]").length, 2);
    assert.ok(r.j.prompt.includes("official WhatsApp logo") && r.j.prompt.includes("Keep its shape, proportions and official colours"));
    assert.ok(r.j.prompt.includes('"PRESENÇA QUE DESPERTA DESEJO"'), "título alterado");
  });

  await t("logotipo JPEG ou acima de 1 MB é descartado (geração segue só com o produto)", async () => {
    let form = null;
    const r = await call(H, genBody({ logos: [{ name: "X", dataUrl: JPG }] }), ENV(), true, { openrouter: () => { throw new Error("x"); }, openai: (init) => { form = init.body; return oaOk(); } });
    assert.strictEqual(r.status, 200); assert.strictEqual(form.getAll("image").length, 1);
    const grande = "data:image/png;base64," + "A".repeat(1400000);
    const r2 = await call(H, genBody({ logos: [{ name: "X", dataUrl: grande }], stepKey: "gen-00000002", runId: "run-gen-00002" }), ENV(), true, { openrouter: () => { throw new Error("x"); }, openai: (init) => { form = init.body; return oaOk(); } });
    assert.strictEqual(r2.status, 200); assert.strictEqual(form.getAll("image").length, 1);
  });

  await t("suggest e logotipo não alteram o prompt padrão do plan (snapshot preservado pelo regression)", async () => {
    const body = { ...BASE, action: "plan", copy: TEXTOS, logos: [] };
    const r = await call(H, body, ENV(), false, { openrouter: () => { throw new Error("x"); }, openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 200); assert.ok(!r.j.prompt.includes("LOGO (mandatory)"));
  });

  // ── validação de texto renderizado por IA (autorizada; testada com provedor simulado) ──
  const VER = { action: "verify", stepKey: "ver-00000001", runId: "run-ver-00001", imageDataUrl: PNG, copy: TEXTOS };
  const verOk = (campos, erros = []) => () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ ...campos, erros }) } }], usage: { cost: 0.003 } }), { status: 200 });

  await t("verify SEM x-nx-intent: 412 e nenhuma chamada ao provedor", async () => {
    const r = await call(H, VER, ENV(), false, { openrouter: () => { throw new Error("não deveria chamar"); }, openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 412);
  });

  await t("verify sem chave de visão: 503, sem reserva", async () => {
    const r = await call(H, VER, ENV({ OPENROUTER_API_KEY: "" }), true, { openrouter: () => { throw new Error("x"); }, openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 503); assert.strictEqual(r.fake.rows.length, 0);
  });

  await t("verify com imagem inválida: 400 antes de qualquer cobrança", async () => {
    const r = await call(H, { ...VER, imageDataUrl: "http://x/y.png" }, ENV(), true, { openrouter: () => { throw new Error("x"); }, openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 400); assert.strictEqual(r.j.code, "IMAGEM_INVALIDA");
  });

  await t("verify: campo divergente ⇒ DIVERGENCIA; reserva 'vision' antes do envio; imagem vai ao provedor", async () => {
    const r = await call(H, VER, ENV(), true, { openrouter: verOk({ headline: "ok", complement: "divergente", cta: "ok" }, ["complemento: 'vidro' em vez de 'cristal'"]), openai: () => { throw new Error("não gera imagem"); } });
    assert.strictEqual(r.status, 200); assert.strictEqual(r.j.resultado, "DIVERGENCIA");
    assert.strictEqual(r.j.campos.complement, "divergente"); assert.strictEqual(r.j.erros.length, 1);
    const idxIns = r.fake.calls.findIndex((c) => c.method === "POST" && c.url.includes("ledger"));
    const idxOr = r.fake.calls.findIndex((c) => c.url.includes("openrouter"));
    assert.ok(idxIns < idxOr, "reserva depois da chamada");
    const sent = JSON.parse(r.fake.calls[idxOr].body);
    assert.ok(sent.messages[1].content.some((x) => x.type === "image_url" && x.image_url.url === PNG), "imagem não foi enviada");
    assert.strictEqual(r.fake.rows[0].kind, "vision"); assert.strictEqual(r.fake.rows[0].status, "done");
    assert.strictEqual(r.fake.calls.filter((c) => c.url.includes("openai")).length, 0);
  });

  await t("verify: campo ilegível ⇒ INCONCLUSIVO (nunca aprovado)", async () => {
    const r = await call(H, VER, ENV(), true, { openrouter: verOk({ headline: "ilegivel", complement: "ok", cta: "ok" }), openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.j.resultado, "INCONCLUSIVO");
  });

  await t("verify: resposta fora do formato vira ilegível (não aprova por engano)", async () => {
    const r = await call(H, VER, ENV(), true, { openrouter: verOk({ headline: "perfeito!!", complement: "ok", cta: "ok" }), openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.j.campos.headline, "ilegivel"); assert.strictEqual(r.j.resultado, "INCONCLUSIVO");
  });

  await t("verify: todos ok ⇒ APROVADO_IA (consultivo; o proprietário decide)", async () => {
    const r = await call(H, VER, ENV(), true, { openrouter: verOk({ headline: "ok", complement: "ok", cta: "ok" }), openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.j.resultado, "APROVADO_IA");
  });

  await t("verify: falha do provedor ⇒ 502 e reserva liquidada como failed", async () => {
    const r = await call(H, VER, ENV(), true, { openrouter: () => new Response("x", { status: 503 }), openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 502); assert.strictEqual(r.fake.rows[0].status, "failed");
  });

  // ── v14.1: validação prévia de modelos e contabilização correta das falhas ──
  const noChat = (fk) => fk.calls.filter((c) => c.url.includes("chat/completions") || c.url.includes("images/edits")).length === 0;

  await t("modelo inexistente no catálogo ⇒ 503 MODELO_INEXISTENTE, sem reserva e sem chamada paga", async () => {
    H._resetModelCache();
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-0000000a", runId: "run-0000000a" }, ENV(), true,
      { catalog: [], openrouter: () => { throw new Error("não deveria chamar"); }, openai: () => { throw new Error("x"); } });
    H._resetModelCache();
    assert.strictEqual(r.status, 503); assert.strictEqual(r.j.code, "MODELO_INEXISTENTE"); assert.strictEqual(r.j.charged, 0);
    assert.strictEqual(r.fake.rows.length, 0, "não pode reservar orçamento para modelo inválido"); assert.ok(noChat(r.fake));
  });

  await t("catálogo indisponível ⇒ 503 CATALOGO_INDISPONIVEL (fail-closed), sem reserva", async () => {
    H._resetModelCache();
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-0000000b", runId: "run-0000000b" }, ENV(), true,
      { catalog: null, openrouter: () => { throw new Error("não deveria chamar"); }, openai: () => { throw new Error("x"); } });
    H._resetModelCache();
    assert.strictEqual(r.status, 503); assert.strictEqual(r.j.code, "CATALOGO_INDISPONIVEL");
    assert.strictEqual(r.fake.rows.length, 0); assert.ok(noChat(r.fake));
  });

  await t("verificação com modelo SEM entrada de imagem ⇒ 503 MODELO_INCOMPATIVEL, sem reserva", async () => {
    H._resetModelCache();
    const semImagem = [{ id: "google/gemini-3.1-flash-lite", architecture: { input_modalities: ["text"], output_modalities: ["text"] } }];
    const r = await call(H, VER, ENV(), true, { catalog: semImagem, openrouter: () => { throw new Error("não deveria chamar"); }, openai: () => { throw new Error("x"); } });
    H._resetModelCache();
    assert.strictEqual(r.status, 503); assert.strictEqual(r.j.code, "MODELO_INCOMPATIVEL");
    assert.strictEqual(r.fake.rows.length, 0); assert.ok(noChat(r.fake));
  });

  await t("erro HTTP do provedor ⇒ reserva LIBERADA (usd_actual 0) e charged 0 (sem cobrança real)", async () => {
    H._resetModelCache();
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-0000000c", runId: "run-0000000c" }, ENV(), true,
      { openrouter: () => new Response(JSON.stringify({ error: { message: "model not found sk-or-v1-SEGREDO" } }), { status: 404 }), openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.status, 502); assert.strictEqual(r.j.charged, 0); assert.strictEqual(r.j.chargedKind, "liberado");
    assert.strictEqual(r.fake.rows[0].status, "failed"); assert.strictEqual(r.fake.rows[0].usd_actual, 0);
    assert.ok(!JSON.stringify(r.j).includes("SEGREDO"), "mensagem do provedor não pode vazar chave");
    assert.strictEqual(r.j.providerStatus, 404);
  });

  await t("timeout do provedor ⇒ faturamento DESCONHECIDO: reserva mantida (sem usd_actual)", async () => {
    H._resetModelCache();
    const r = await call(H, { ...BASE, action: "suggest", stepKey: "sug-0000000d", runId: "run-0000000d" }, ENV(), true,
      { openrouter: () => { throw new Error("timeout simulado"); }, openai: () => { throw new Error("x"); } });
    assert.strictEqual(r.j.code, "TEXTO_IA_TIMEOUT"); assert.strictEqual(r.j.chargedKind, "desconhecido");
    assert.strictEqual(r.fake.rows[0].status, "failed"); assert.strictEqual(r.fake.rows[0].usd_actual, undefined);
  });

  await t("GET diagnóstico: status dos modelos (gratuito, sem chaves)", async () => {
    H._resetModelCache();
    const real = globalThis.fetch; const fk = makeFake({ openrouter: () => { throw new Error("x"); }, openai: () => { throw new Error("x"); } }); globalThis.fetch = fk.f;
    try {
      const res = await H.onRequestGet({ env: ENV() });
      const j = await res.json();
      assert.strictEqual(j.modelos.texto.ok, true); assert.strictEqual(j.modelos.texto.id, "google/gemini-3.1-flash-lite");
      assert.strictEqual(j.modelos.imagem.ok, true);
      assert.ok(!JSON.stringify(j).includes("oa-test") && !JSON.stringify(j).includes("or-test"), "não pode expor chave");
      assert.ok(noChat(fk), "diagnóstico não pode gerar chamada paga");
    } finally { globalThis.fetch = real; }
  });

  await t("composição V2.1 é opt-in: 'plan' com layout v21 inclui as regiões; sem ele o prompt não muda", async () => {
    const noProv = { openrouter: () => { throw new Error("plan não pode chamar provedor"); }, openai: () => { throw new Error("x"); } };
    const v21 = await call(H, { ...BASE, action: "plan", logos: [{ name: "WhatsApp", dataUrl: PNG }], copy: { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Sofisticação em cada detalhe.", cta: "CHAME NO WHATSAPP (11) 98727-8977" }, layout: "v21" }, ENV(), false, noProv);
    assert.strictEqual(v21.status, 200); assert.ok(v21.j.prompt.includes("COMPOSITION V2.1"), "bloco de zonas ausente");
    assert.ok(v21.j.prompt.includes("TOP (about 10% to 30%") && v21.j.prompt.includes("BOTTOM (about 77% to 100%)"));
    const padrao = await call(H, { ...BASE, action: "plan", copy: { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Sofisticação em cada detalhe.", cta: "Garanta o seu agora" } }, ENV(), false, noProv);
    assert.ok(!padrao.j.prompt.includes("COMPOSITION V2.1"), "prompt padrão não pode mudar");
    assert.ok(v21.j.prompt.includes("completely clear") && v21.j.prompt.includes("no button, no text, no logo"), "faixa da CTA deve ficar limpa no V2.1"); assert.ok(!v21.j.prompt.includes("LOGO (mandatory)"), "logotipo não vai ao modelo no V2.1 (o sistema desenha)");
    assert.ok(!v21.j.prompt.includes("CHAME NO WHATSAPP"), "a IA não pode escrever a CTA no V2.1 (sistema desenha)");
    assert.ok(!/\(11\)\s?98727/.test(v21.j.prompt), "número nunca vai ao prompt");
    assert.strictEqual(v21.j.charged, 0); assert.strictEqual(v21.fake.rows.length, 0);
  });

  await t("V22: a IA NÃO escreve headline/subheadline (sistema desenha o topo); faixa superior limpa; CTA determinística", async () => {
    const noProv = { openrouter: () => { throw new Error("plan não pode chamar provedor"); }, openai: () => { throw new Error("x"); } };
    const v22 = await call(H, { ...BASE, action: "plan", logos: [{ name: "WhatsApp", dataUrl: PNG }], copy: { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Sofisticação em cada detalhe.", cta: "CHAME NO WHATSAPP" }, layout: "v22" }, ENV(), false, noProv);
    assert.strictEqual(v22.status, 200); const pr = v22.j.prompt;
    assert.ok(pr.includes("COMPOSITION V22") && pr.includes("NO letters"), "bloco V22 ausente");
    assert.ok(!pr.includes("HEADLINE (largest") && !pr.includes("SUPPORTING TEXT") && !pr.includes("PRESENÇA QUE DESPERTA"), "a IA não pode receber o texto superior no V22");
    assert.ok(!pr.includes("LOGO (mandatory)") && !pr.includes("CHAME NO WHATSAPP"), "logotipo e CTA ficam com o sistema");
    assert.strictEqual(v22.j.charged, 0); assert.strictEqual(v22.fake.rows.length, 0);
  });

  console.log(`\nad-ai: ${pass} ok, ${fail} falha(s)`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
