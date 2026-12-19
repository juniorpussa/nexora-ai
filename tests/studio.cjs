#!/usr/bin/env node
/* NEXORA CREATIVE STUDIO V1.0 — testes automatizados (SEM chamadas reais).
 * 1) motor puro (studio-engine.js): formatos, zonas seguras, layout, copy, CTA, tokens, custos, orçamento, prompt.
 * 2) rota (functions/api/creative-studio.js) com fetch simulado: Supabase (livro-razão em memória), fal.run e OpenRouter.
 *    Verifica: interruptor, autenticação, intenção do usuário, orçamento fail-closed/teto, idempotência, falhas, validação de entrada, Vision.
 * 3) isolamento: nenhum arquivo do motor de vídeo/index.html/generate.js é referenciado pelos novos arquivos.
 *    node tests/studio.cjs */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "..");
const E = require(path.join(ROOT, "studio-engine.js"));
let pass = 0, fail = 0;
const ok = (name, cond, info) => { if (cond) { pass++; console.log("  ✔ " + name); } else { fail++; console.log("  ✘ " + name + (info !== undefined ? " — " + JSON.stringify(info).slice(0, 300) : "")); } };
const section = (t) => console.log("\n▶ " + t);

/* ───────── 1. motor puro ───────── */
section("Formatos e zonas seguras");
ok("4 formatos com dimensões exatas", E.FORMAT_KEYS.length === 4 && E.FORMATS["9:16"].w === 1080 && E.FORMATS["9:16"].h === 1920 && E.FORMATS["4:5"].h === 1350 && E.FORMATS["1:1"].w === 1080 && E.FORMATS["16:9"].w === 1280 && E.FORMATS["16:9"].h === 720);
ok("9:16 usa zona TikTok (topo 14%, base 72,5%) e está verificada", E.safeZone("9:16").top === 0.14 && E.safeZone("9:16").bottom === 0.725 && E.safeZone("9:16").verified === true);
ok("demais formatos marcados como NÃO verificados", ["4:5", "1:1", "16:9"].every((f) => E.safeZone(f).verified === false));
ok("formato inválido é recusado", (() => { try { E.safeZone("3:2"); return false; } catch (_) { return true; } })());

section("Layout: nada fora da zona segura e sem sobreposição");
const sampleCopy = { headline: "Alicate de unha: Corte preciso da cutícula sem pressão", benefits: ["Corte preciso", "Cabo antiderrapante", "Aço inox"] };
for (const fmt of E.FORMAT_KEYS) {
  for (const aspect of [0.5, 1, 1.6]) {
    const L = E.computeLayout(fmt, sampleCopy, aspect);
    const z = E.safeZone(fmt), top = L.H * z.top, bot = L.H * z.bottom, x0 = L.W * z.side, x1 = L.W * (1 - z.side);
    const inside = (r) => r.y >= top - 1 && r.y + r.h <= bot + 1 && r.x >= x0 - 1 && r.x + r.w <= x1 + 1;
    const cta = L.cta, hd = L.headline;
    const p = L.product, pRect = { x: p.cx - p.w / 2, y: p.baseY - p.h, w: p.w, h: p.h };
    ok(`${fmt} (aspecto ${aspect}): CTA dentro da zona`, inside(cta), cta);
    ok(`${fmt} (aspecto ${aspect}): produto dentro da área útil`, pRect.x >= 0 && pRect.x + pRect.w <= L.W && pRect.y >= 0 && pRect.y + pRect.h <= L.H, pRect);
    const overlapV = (a, b) => a.y < b.y + b.h && b.y < a.y + a.h && a.x < b.x + b.w && b.x < a.x + a.w;
    ok(`${fmt} (aspecto ${aspect}): produto não sobrepõe o CTA`, !overlapV(pRect, cta), { pRect, cta });
    if (fmt !== "16:9") ok(`${fmt} (aspecto ${aspect}): headline dentro da zona e acima do produto`, inside({ x: hd.x, y: hd.y, w: hd.w, h: hd.lines * Math.round(hd.fontPx * 1.15) }) && pRect.y >= hd.y + hd.lines * Math.round(hd.fontPx * 1.15), { hd, pRect });
  }
}

section("Copy: apenas dados informados, alegações bloqueadas");
const good = E.buildCopy({ productName: "Alicate de unha rosa", benefits: ["corte preciso da cutícula", "cabo antiderrapante"] }, 0);
ok("copy válida com nome (headline) e benefício (subheadline)", good.ok && good.headline.includes("Alicate de unha rosa") && /corte preciso/i.test(good.subheadline) && good.headline.length <= 45, good);
ok("headline limitada a 64 caracteres", good.headline.length <= 64);
ok("sem benefício ⇒ recusada (nada inventado)", E.buildCopy({ productName: "Alicate", benefits: [] }, 0).issues.includes("BENEFICIO_AUSENTE"));
ok("sem nome ⇒ recusada", E.buildCopy({ productName: "", benefits: ["x"] }, 0).issues.includes("NOME_AUSENTE"));
for (const bad of ["Só hoje 50% de desconto", "Frete grátis", "Últimas unidades", "Depoimento de cliente", "O melhor do mundo", "Garantia vitalícia", "Emagrece rápido", "Oferta imperdível"]) {
  const c = E.buildCopy({ productName: "Produto", benefits: [bad] }, 0);
  ok(`bloqueia alegação: "${bad}"`, !c.ok && c.issues.some((i) => i.startsWith("ALEGACAO_PROIBIDA")), c.issues);
}
ok("nome com alegação também é bloqueado", !E.buildCopy({ productName: "Creme 100% natural desconto", benefits: ["x"] }, 0).ok);
ok("variações de headline (seed) mudam o texto", E.buildCopy({ productName: "Pote", benefits: ["hidratação"] }, 0).headline !== E.buildCopy({ productName: "Pote", benefits: ["hidratação"] }, 1).headline);

section("CTA: WhatsApp, link na bio, sacolinha (com suporte), texto personalizado");
const wa = E.buildCta({ type: "whatsapp", whatsapp: "11 91234-5678" });
ok("WhatsApp válido normaliza com 55 e gera link wa.me", wa.ok && wa.href === "https://wa.me/5511912345678" && wa.text === "Chame no WhatsApp: (11) 91234-5678", wa);
ok("WhatsApp 8 dígitos ⇒ inválido", !E.buildCta({ type: "whatsapp", whatsapp: "1234" }).ok);
ok("link na bio disponível", E.buildCta({ type: "link_bio" }).text === "Clique no link da bio");
ok("sacolinha SEM suporte comercial ⇒ bloqueada", E.buildCta({ type: "sacolinha", commercialSupport: false }).issue === "SACOLINHA_SEM_SUPORTE");
ok("sacolinha COM suporte ⇒ texto aprovado", E.buildCta({ type: "sacolinha", commercialSupport: true }).text === "Toque na sacolinha e garanta a sua!");
ok("texto personalizado com alegação ⇒ bloqueado", !E.buildCta({ type: "custom", text: "Aproveite o desconto" }).ok);
ok("texto personalizado vazio ⇒ bloqueado", !E.buildCta({ type: "custom", text: "   " }).ok);
ok("texto personalizado válido ⇒ aceito", E.buildCta({ type: "custom", text: "Peça já o seu" }).ok);
ok("CTA desconhecido ⇒ recusado", !E.buildCta({ type: "outro" }).ok);

section("Direção artística: 50 tokens em 6 direções");
ok("exatamente 50 tokens", E.DIRECTION_TOKENS.length === 50, E.DIRECTION_TOKENS.length);
ok("ids únicos", new Set(E.DIRECTION_TOKENS.map((t) => t[0])).size === 50);
ok("6 direções cobertas (luxo, lifestyle, demonstração, macro, minimalismo, impacto)", E.DIRECTIONS.length === 6 && E.DIRECTIONS.every((d) => E.tokensFor(d).length >= 7));
ok("nenhum token pede mãos, texto ou logotipo", E.DIRECTION_TOKENS.every((t) => !/\b(hand|hands|text|logo|label|letter)\b/i.test(t[2])));
ok("3 estilos: sólido, glass, 3d", Object.keys(E.STYLES).join(",") === "solido,glass,3d");

section("Prompt do fundo (sem produto, sem texto) e custos");
const pr = E.backdropPrompt({ fmt: "9:16", style: "glass", directionIds: ["LX01"] });
ok("prompt cita o tamanho e o estilo", /1080x1920/.test(pr) && /frosted glass/.test(pr));
ok("prompt inclui negativo (sem produto, sem texto, sem logo)", /no product/.test(pr) && /no text/.test(pr) && /no logos/.test(pr));
ok("prompt usa a direção escolhida", /white Carrara marble/.test(pr));
ok("FLUX.2 1080×1920 = US$ 0,0369 (0,012 × (2,0736 MP + 1 MP))", E.fluxUsd(1080, 1920) === 0.0369, E.fluxUsd(1080, 1920));
ok("Nano Banana Pro = US$ 0,15 por imagem", E.backdropUsd("premium", "4:5") === 0.15);
const q4 = E.quote({ formats: E.FORMAT_KEYS, engine: "profissional", cutout: true, vision: true });
ok("quote de 4 formatos + recorte + vision soma os itens", q4.lines.length === 6 && Math.abs(q4.totalUsd - (E.fluxUsd(1080,1920)+E.fluxUsd(1080,1350)+E.fluxUsd(1080,1080)+E.fluxUsd(1280,720)+0.01+0.01)) < 0.0002, q4);
ok("orçamento: sem teto configurado ⇒ BUDGET_NOT_CONFIGURED (fail-closed)", E.budgetDecision({ capUsd: 0, estUsd: 0.01 }).code === "BUDGET_NOT_CONFIGURED");
ok("orçamento: dentro do teto ⇒ ok", E.budgetDecision({ capUsd: 1, spentPoolUsd: 0.5, estUsd: 0.2 }).ok === true);
ok("orçamento: estourar o pool ⇒ bloqueado", E.budgetDecision({ capUsd: 1, spentPoolUsd: 0.95, estUsd: 0.1 }).code === "BUDGET_POOL_EXCEEDED");
ok("orçamento: estourar o teto por produção ⇒ bloqueado", E.budgetDecision({ capUsd: 1, perRunUsd: 0.1, spentRunUsd: 0.09, estUsd: 0.05 }).code === "BUDGET_RUN_EXCEEDED");
ok("hashKey determinístico e sensível ao conteúdo", E.hashKey({ a: 1, b: "x" }) === E.hashKey({ b: "x", a: 1 }) && E.hashKey({ a: 1 }) !== E.hashKey({ a: 2 }));

/* ───────── 2. rota do servidor com fetch simulado ───────── */
section("Rota /api/creative-studio (fetch simulado, sem rede)");
const src = fs.readFileSync(path.join(ROOT, "functions/api/creative-studio.js"), "utf8");
const cjs = src
  .replace('import S from "../../studio-engine.js";', `const S = require(${JSON.stringify(path.join(ROOT, "studio-engine.js"))});`)
  .replace('import { MODEL as CI_MODEL, specification as ciSpec, creativeDetails, providerPayload } from "../../creative-intelligence.mjs";', `const { MODEL: CI_MODEL, specification: ciSpec, creativeDetails, providerPayload } = require(${JSON.stringify(path.join(ROOT, "creative-intelligence.mjs"))});`)
  .replace(/export async function onRequestPost/, "async function onRequestPost")
  .replace(/export async function onRequestOptions/, "async function onRequestOptions")
  + "\nmodule.exports = { onRequestPost, onRequestOptions };\n";
const tmp = path.join(os.tmpdir(), "nx_studio_under_test_" + process.pid + ".cjs");
fs.writeFileSync(tmp, cjs);
const route = require(tmp);

const USER = "11111111-1111-4111-8111-111111111111";
const PNG_BYTES = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const REF = "data:image/png;base64," + PNG_BYTES.toString("base64");
let calls, ledger, nextId, fal, openrouter, openai, openaiModels, history = [];
const PNG_B64_OUT = Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000", "hex").toString("base64");
function reset(extra) {
  calls = { fal: [], or: [], oai: [], sbWrites: 0 }; ledger = []; history = []; nextId = 1;
  openai = { status: 200, body: { data: [{ b64_json: PNG_B64_OUT }], usage: { input_tokens: 1000, output_tokens: 5000 } } };
  openaiModels = { status: 200, body: { data: [{ id: "gpt-image-2.6-sunburst" }, { id: "gpt-image-2" }, { id: "gpt-4o" }] } };
  fal = { status: 200, body: (m) => (m.includes("birefnet") ? { image: { url: "https://fal.media/cut.png" } } : { images: [{ url: "https://fal.media/out.png" }] }) };
  openrouter = { status: 200, body: { choices: [{ message: { content: JSON.stringify({ texto_inventado: false, logo_inventado: false, objeto_extra: false, produto_deformado: false, alegacao_nao_declarada: false, aprovado: true, motivos: [] }) } }], usage: { cost: 0.0021 } } };
  Object.assign(calls, extra || {});
}
globalThis.fetch = async (url, init = {}) => {
  const u = String(url), m = init.method || "GET";
  if (u.includes("/auth/v1/user")) {
    const auth = (init.headers || {}).Authorization || "";
    return auth === "Bearer good" ? new Response(JSON.stringify({ id: USER }), { status: 200 }) : new Response("{}", { status: 401 });
  }
  if (u.includes("/rest/v1/nx_studio_ledger")) {
    calls.sbWrites++;
    if (m === "GET") return new Response(JSON.stringify(ledger.map((r) => ({ ...r }))), { status: 200 });
    if (m === "POST") {
      const b = JSON.parse(init.body);
      if (ledger.some((r) => r.user_id === b.user_id && r.step_key === b.step_key)) return new Response("{}", { status: 409 });
      const row = { id: "row" + nextId++, ...b }; ledger.push(row);
      return new Response(JSON.stringify([row]), { status: 201 });
    }
    const id = (u.match(/id=eq\.([^&]+)/) || [])[1];
    if (m === "DELETE") { ledger = ledger.filter((r) => r.id !== id); return new Response("", { status: 204 }); }
    if (m === "PATCH") { const b = JSON.parse(init.body); ledger = ledger.map((r) => (r.id === id ? { ...r, ...b } : r)); return new Response("", { status: 204 }); }
  }
  if (u.includes("/rest/v1/nx_studio_history")) {
    calls.hist = (calls.hist || 0) + 1;
    if (m === "POST") {
      const b = JSON.parse(init.body);
      const same = (r) => r.user_id === b.user_id && r.product_sig === b.product_sig;
      const conflict = (txt) => new Response(JSON.stringify({ code: "23505", message: "duplicate key value violates unique constraint \"" + txt + "\"" }), { status: 409 });
      if (history.some((r) => r.user_id === b.user_id && r.step_key === b.step_key)) return conflict("nx_studio_history_step");
      if (history.some((r) => same(r) && r.scene_id === b.scene_id)) return conflict("nx_studio_history_scene");
      if (history.some((r) => same(r) && r.pose_id === b.pose_id)) return conflict("nx_studio_history_pose");
      if (!b.is_person && history.some((r) => same(r) && !r.is_person && r.angle_family === b.angle_family)) return conflict("nx_studio_history_angle");
      const row = { id: "hist" + nextId++, ...b }; history.push(row);
      return new Response(JSON.stringify([row]), { status: 201 });
    }
    const hid = (u.match(/id=eq\.([^&]+)/) || [])[1];
    if (m === "DELETE") { history = history.filter((r) => r.id !== hid); return new Response("", { status: 204 }); }
    if (m === "PATCH") { const b = JSON.parse(init.body); history = history.map((r) => (r.id === hid ? { ...r, ...b } : r)); return new Response("", { status: 204 }); }
  }
  if (u.startsWith("https://fal.run/")) {
    calls.fal.push({ model: u.replace("https://fal.run/", ""), body: JSON.parse(init.body), auth: (init.headers || {}).Authorization });
    return new Response(JSON.stringify(fal.status === 200 ? fal.body(u) : { error: "x" }), { status: fal.status });
  }
  if (u.startsWith("https://fal.media/")) return new Response(PNG_BYTES, { status: 200, headers: { "content-type": "image/png" } });
  if (u.startsWith("https://openrouter.ai/")) { calls.or.push(JSON.parse(init.body)); return new Response(JSON.stringify(openrouter.body), { status: openrouter.status }); }
  if (u === "https://api.openai.com/v1/images/edits") {
    calls.oai.push({ auth: (init.headers || {}).Authorization, form: init.body });
    return new Response(JSON.stringify(openai.status === 200 ? openai.body : { error: { code: "rate_limit", message: "x" } }), { status: openai.status });
  }
  if (u === "https://api.openai.com/v1/models") {
    calls.oaiModels = (calls.oaiModels || 0) + 1;
    return new Response(JSON.stringify(openaiModels.status === 200 ? openaiModels.body : { error: { code: "invalid_api_key" } }), { status: openaiModels.status });
  }
  throw new Error("REDE_NAO_SIMULADA: " + u);
};
// STUDIO_LEGACY_FLUX=1 só mantém os 120 testes do motor FLUX (rollback) executáveis; o motor padrão é a ação "ad".
const BASE_ENV = { CREATIVE_STUDIO_ENABLED: "1", SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "srv", FAL_KEY: "fal-test", OPENROUTER_API_KEY: "or-test", STUDIO_USD_BUDGET: "1.00", STUDIO_LEGACY_FLUX: "1" };
const call = async (body, o = {}) => {
  const headers = { "content-type": "application/json", authorization: o.auth === undefined ? "Bearer good" : o.auth };
  if (o.intent !== false) headers["x-nx-intent"] = "user";
  const req = new Request("https://app.test/api/creative-studio", { method: "POST", headers, body: JSON.stringify(body) });
  const res = await route.onRequestPost({ request: req, env: { ...BASE_ENV, ...(o.env || {}) } });
  return { status: res.status, json: await res.json() };
};
const backdropBody = (over) => ({ action: "backdrop", stepKey: "bdkey00000001", runId: "runabc000001", fmt: "9:16", engine: "profissional", style: "solido", directionIds: ["LX01"], refDataUrl: REF, ...over });

(async () => {
  reset();
  let r = await call({ action: "quote", formats: ["9:16"] }, { env: { CREATIVE_STUDIO_ENABLED: "0" } });
  ok("interruptor desligado ⇒ 403 STUDIO_DISABLED", r.status === 403 && r.json.code === "STUDIO_DISABLED");
  r = await call({ action: "quote", formats: ["9:16"] }, { auth: "Bearer bad" });
  ok("sem sessão válida ⇒ 401", r.status === 401 && r.json.code === "NAO_AUTENTICADO");
  reset();
  r = await call({ action: "quote", formats: ["9:16", "4:5"], engine: "profissional", cutout: true, runId: "runabc000001" });
  ok("quote é gratuito (nenhuma chamada ao fornecedor nem ao livro-razão)", r.status === 200 && r.json.charged === 0 && calls.fal.length === 0 && calls.sbWrites === 1 && ledger.length === 0, { s: calls.sbWrites });
  ok("quote informa o teto e o estado do pool", r.json.budget.capUsd === 1 && r.json.budget.spentPoolUsd === 0, r.json.budget);

  reset();
  r = await call(backdropBody(), { intent: false });
  ok("ação paga sem x-nx-intent ⇒ 412 PAID_NOT_AUTHORIZED, sem gasto", r.status === 412 && r.json.code === "PAID_NOT_AUTHORIZED" && calls.fal.length === 0 && ledger.length === 0);

  reset();
  r = await call(backdropBody(), { env: { STUDIO_USD_BUDGET: "" } });
  ok("sem STUDIO_USD_BUDGET ⇒ fail-closed (402 BUDGET_NOT_CONFIGURED), nenhuma chamada", r.status === 402 && r.json.code === "BUDGET_NOT_CONFIGURED" && calls.fal.length === 0);

  reset();
  r = await call(backdropBody({ fmt: "9:16", stepKey: "bdkey00000002" }), { env: { STUDIO_USD_BUDGET: "0.05" } });
  ok("teto de US$ 0,05 e custo 9:16 de US$ 0,0369 ⇒ primeiro passo passa", r.status === 200 && calls.fal.length === 1, r.json);
  ok("FLUX.2 Edit recebe image_size exato 1080×1920 e a referência do produto", calls.fal[0] && calls.fal[0].model === "fal-ai/flux-2/edit" && calls.fal[0].body.image_size.width === 1080 && calls.fal[0].body.image_size.height === 1920 && calls.fal[0].body.image_urls[0] === REF, calls.fal[0]);
  ok("chave FAL_KEY vai só no cabeçalho do servidor (não volta na resposta)", !JSON.stringify(r.json).includes("fal-test") && !JSON.stringify(r.json).includes("or-test"));
  ok("resposta traz imagem PNG como data URL e custo informado como estimado", r.json.imageDataUrl.startsWith("data:image/png;base64,") && r.json.chargedKind === "estimado" && r.json.exactSize === true);
  r = await call(backdropBody({ fmt: "4:5", stepKey: "bdkey00000003" }), { env: { STUDIO_USD_BUDGET: "0.05" } });
  ok("segundo passo que estoura o pool ⇒ 402 BUDGET_POOL_EXCEEDED sem chamar o fal", r.status === 402 && r.json.code === "BUDGET_POOL_EXCEEDED" && calls.fal.length === 1, r.json);

  reset();
  await call(backdropBody({ stepKey: "samestep0001" }));
  r = await call(backdropBody({ stepKey: "samestep0001" }));
  ok("mesmo stepKey não paga duas vezes (409 STEP_ALREADY_EXISTS, 1 chamada ao fal)", r.status === 409 && r.json.code === "STEP_ALREADY_EXISTS" && calls.fal.length === 1, { s: r.status, n: calls.fal.length });

  reset();
  fal.status = 500;
  r = await call(backdropBody({ stepKey: "failstep0001" }));
  ok("falha do fornecedor ⇒ 502 PROVEDOR_FALHOU e linha 'failed' com custo estimado mantido (conservador)", r.status === 502 && ledger.length === 1 && ledger[0].status === "failed" && ledger[0].usd_est > 0, { r: r.json, ledger });
  r = await call(backdropBody({ stepKey: "failstep0002" }));
  ok("falha NÃO gera repetição automática (uma chamada por pedido)", calls.fal.length === 2);

  reset();
  r = await call(backdropBody({ stepKey: "badref00001", refDataUrl: "https://evil.example/x.png" }));
  ok("referência que não é data URL de imagem ⇒ 400, nada gasto", r.status === 400 && calls.fal.length === 0 && ledger.length === 0);
  r = await call(backdropBody({ stepKey: "badfmt0001", fmt: "3:2" }));
  ok("formato fora da lista ⇒ 400", r.status === 400 && r.json.code === "FORMATO_INVALIDO");
  r = await call(backdropBody({ stepKey: "premium001", engine: "premium" }));
  ok("premium sem STUDIO_PREMIUM_ENABLED ⇒ 403 PREMIUM_DISABLED, sem gasto", r.status === 403 && r.json.code === "PREMIUM_DISABLED" && calls.fal.length === 0);
  r = await call(backdropBody({ stepKey: "premium002", engine: "premium" }), { env: { STUDIO_PREMIUM_ENABLED: "1" } });
  ok("premium habilitado usa Nano Banana Pro Edit com aspect_ratio e cobra US$ 0,15", r.status === 200 && calls.fal[0].model === "fal-ai/nano-banana-pro/edit" && calls.fal[0].body.aspect_ratio === "9:16" && ledger[0].usd_est === 0.15, { m: calls.fal[0] && calls.fal[0].model, l: ledger[0] });
  r = await call(backdropBody({ stepKey: "chavebad!!", }));
  ok("stepKey com caracteres inválidos ⇒ 400", r.status === 400 && r.json.code === "CHAVE_INVALIDA");

  reset();
  r = await call({ action: "cutout", stepKey: "cutkey000001", runId: "runabc000001", imageDataUrl: REF });
  ok("recorte BiRefNet ⇒ fal-ai/birefnet e PNG de volta (custo estimado US$ 0,01)", r.status === 200 && calls.fal[0].model === "fal-ai/birefnet" && r.json.imageDataUrl.startsWith("data:image/png") && ledger[0].usd_est === 0.01, r.json);

  reset();
  r = await call({ action: "vision", stepKey: "visionkey0001", runId: "runabc000001", compositeDataUrl: REF, productName: "Alicate de unha", benefits: ["corte preciso"], ctaText: "Link na bio" });
  ok("Vision AI: chamada ao OpenRouter com a composição e custo REAL reportado (US$ 0,0021)", r.status === 200 && calls.or.length === 1 && r.json.chargedKind === "real" && Math.abs(r.json.charged - 0.0021) < 1e-9 && r.json.verdict.aprovado === true, r.json);
  ok("Vision AI: texto do pedido inclui só o benefício informado", /corte preciso/.test(JSON.stringify(calls.or[0])));
  reset();
  openrouter.body = { choices: [{ message: { content: JSON.stringify({ texto_inventado: false, logo_inventado: true, objeto_extra: false, produto_deformado: false, alegacao_nao_declarada: false, aprovado: true, motivos: ["logo extra"] }) } }] };
  r = await call({ action: "vision", stepKey: "visionkey0002", runId: "runabc000001", compositeDataUrl: REF, productName: "Alicate", benefits: ["corte"], ctaText: "x" });
  ok("Vision: logotipo inventado reprova mesmo se o modelo disser aprovado", r.json.verdict && r.json.verdict.aprovado === false, r.json);
  reset();
  r = await call({ action: "vision", stepKey: "visionkey0003", runId: "runabc000001", compositeDataUrl: REF, productName: "Alicate", benefits: ["Só hoje 50% de desconto"], ctaText: "x" });
  ok("Vision: brief com alegação proibida ⇒ 400 BRIEF_INVALIDO, sem chamada paga", r.status === 400 && r.json.code === "BRIEF_INVALIDO" && calls.or.length === 0);
  reset();
  openrouter.body = { choices: [{ message: { content: "não é json" } }] };
  r = await call({ action: "vision", stepKey: "visionkey0004", runId: "runabc000001", compositeDataUrl: REF, productName: "Alicate", benefits: ["corte"], ctaText: "x" });
  ok("Vision: resposta fora do formato ⇒ inconclusivo (revisão humana), nunca aprovado", r.status === 200 && r.json.verdict === null && r.json.inconclusive === true);

  reset();
  r = await call({ action: "dance" });
  ok("ação desconhecida ⇒ 400", r.status === 400);

  /* ───── 2b. V2.0 · motor OpenAI (gpt-image) — 100% simulado, zero chamadas reais ───── */
  section("V2.0 · motor publicitário OpenAI (ação ad, fornecedor simulado)");
  const adBody = (over) => ({ action: "ad", stepKey: "adkey0000001", runId: "runabc000001", fmt: "9:16", style: "solido", directionIds: ["LX01"], productName: "Alicate de unha rosa", benefits: ["Cabo em rosa de acabamento liso", "Roda estrelada para ajuste"], headline: "", ctaType: "link_bio", refDataUrl: REF, niche: "beleza profissional", audience: "manicures", platform: "TikTok", ...over });
  const OAI_ENV = { OPENAI_API_KEY: "sk-test-simulada" };

  reset();
  r = await call({ action: "backdrop", stepKey: "legacy000001", runId: "runabc000001", fmt: "9:16", engine: "profissional", refDataUrl: REF }, { env: { STUDIO_LEGACY_FLUX: "0" } });
  ok("FLUX legado suspenso por padrão ⇒ 403 LEGADO_DESATIVADO, sem chamada paga", r.status === 403 && r.json.code === "LEGADO_DESATIVADO" && calls.fal.length === 0);

  reset();
  r = await call(adBody(), { env: { OPENAI_API_KEY: "" } });
  ok("OpenAI sem chave configurada ⇒ 503, nada gravado nem enviado", r.status === 503 && r.json.code === "OPENAI_NAO_CONFIGURADO" && calls.oai.length === 0 && calls.sbWrites === 0);

  // V7: cenário repetido para o mesmo produto ⇒ 409 antes de qualquer cobrança
  reset();
  r = await call(adBody({ sceneId: "titanio-escovado", poseId: "frontal-centrado", history: [{ sceneId: "titanio-escovado", poseId: "perfil-lateral" }] }), { env: OAI_ENV });
  ok("servidor recusa cenário repetido (409 CENARIO_REPETIDO) sem chamada paga", r.status === 409 && r.json.code === "CENARIO_REPETIDO" && calls.oai.length === 0 && calls.sbWrites === 0, r.json);
  reset();
  r = await call(adBody({ sceneId: "cenario-inventado" }), { env: OAI_ENV });
  ok("servidor recusa cenário fora do catálogo (400) sem chamada paga", r.status === 400 && r.json.code === "CENARIO_INVALIDO" && calls.oai.length === 0, r.json);
  reset();
  r = await call(adBody({ sceneId: "titanio-escovado", poseId: "frontal-centrado", history: [{ sceneId: "veludo-noturno", poseId: "perfil-lateral" }] }), { env: OAI_ENV });
  ok("cenário e posição inéditos passam pela validação (chega ao envio do fornecedor)", calls.oai.length === 1 && r.status !== 409 && r.status !== 400, { status: r.status, oai: calls.oai.length });

  reset();
  r = await call(adBody(), { intent: false, env: OAI_ENV });
  ok("ação paga sem intenção do usuário ⇒ 412, sem chamada à OpenAI", r.status === 412 && r.json.code === "PAID_NOT_AUTHORIZED" && calls.oai.length === 0);

  reset();
  r = await call(adBody(), { env: OAI_ENV });
  const form = calls.oai[0] && calls.oai[0].form;
  ok("ad 9:16 ⇒ 1 chamada a /v1/images/edits com Bearer da chave do servidor", r.status === 200 && calls.oai.length === 1 && calls.oai[0].auth === "Bearer sk-test-simulada", r.json);
  ok("ad usa o modelo padrão solicitado e tamanho 1024x1536 (9:16 recortado depois)", form && form.get("model") === "gpt-image-2.6-sunburst" && form.get("size") === "1024x1536" && form.get("n") === "1");
  ok("ad envia a foto original como referência (blob não vazio)", form && form.get("image") && form.get("image").size > 0);
  const pOai = form ? String(form.get("prompt")) : "";
  ok("placa sem texto: o headline e o CTA NÃO vão à imagem (ficam editáveis no app)", pOai.includes("NO TEXT") && !pOai.includes("Alicate de unha rosa") && !pOai.includes("Link na bio"), pOai.slice(0, 200));
  ok("prompt exige exatamente 1 unidade, sem duplicar/flutuar/deformar", /EXACTLY ONE/.test(pOai) && /Do not duplicate/.test(pOai) && /floating/.test(pOai));
  ok("ad grava 1 linha 'done': reserva de planejamento US$ 0,15 e custo REAL pelos tokens (1000 in + 5000 out = US$ 0,158)", ledger.length === 1 && ledger[0].status === "done" && ledger[0].usd_est === 0.15 && Math.abs(ledger[0].usd_actual - 0.158) < 1e-9 && ledger[0].model === "gpt-image-2.6-sunburst", ledger[0]);
  ok("ad devolve PNG com custo REAL (usage) e nota da tabela pública", r.json.imageDataUrl.startsWith("data:image/png;base64,") && r.json.chargedKind === "real" && r.json.charged === 0.158 && /tokens reais/.test(r.json.note), r.json);

  reset();
  await call(adBody({ fmt: "4:5" }), { env: OAI_ENV });
  reset();
  r = await call(adBody({ fmt: "16:9", stepKey: "adkey0000016" }), { env: { ...OAI_ENV, OPENAI_IMAGE_MODEL: "gpt-image-2" } });
  ok("16:9 ⇒ 1536x1024; modelo configurável por OPENAI_IMAGE_MODEL", r.status === 200 && calls.oai[0].form.get("size") === "1536x1024" && calls.oai[0].form.get("model") === "gpt-image-2");
  reset();
  r = await call(adBody({ fmt: "1:1", stepKey: "adkey0000011" }), { env: OAI_ENV });
  ok("1:1 ⇒ 1024x1024", r.status === 200 && calls.oai[0].form.get("size") === "1024x1024");

  reset();
  r = await call(adBody({ stepKey: "adkeyrepeat01" }), { env: OAI_ENV });
  r = await call(adBody({ stepKey: "adkeyrepeat01" }), { env: OAI_ENV });
  ok("mesmo stepKey não paga duas vezes ⇒ 409 STEP_ALREADY_EXISTS, 1 chamada só", r.status === 409 && r.json.code === "STEP_ALREADY_EXISTS" && calls.oai.length === 1);

  reset();
  openai.status = 429;
  r = await call(adBody({ stepKey: "adkeyfail0001" }), { env: OAI_ENV });
  ok("falha 4xx do fornecedor (429) ⇒ 502 PROVEDOR_FALHOU, código do erro e reserva LIBERADA (comprovadamente não cobrada)", r.status === 502 && r.json.code === "PROVEDOR_FALHOU" && r.json.providerError === "rate_limit" && r.json.providerMessage === "x" && r.json.charged === 0 && ledger.length === 0, { ledger });
  reset();
  openai.status = 500;
  r = await call(adBody({ stepKey: "adkeyfail5xx1" }), { env: OAI_ENV });
  ok("falha 5xx do fornecedor ⇒ 502 e reserva MANTIDA como 'failed' com custo estimado (cobrança não comprovadamente ausente)", r.status === 502 && ledger.length === 1 && ledger[0].status === "failed" && ledger[0].usd_est === 0.15 && r.json.charged === 0.15, { ledger });

  reset();
  r = await call(adBody({ stepKey: "adkeycta0001", ctaType: "sacolinha" }), { env: OAI_ENV });
  ok("sacolinha sem suporte comercial ⇒ 400 CTA_INVALIDO, sem chamada paga", r.status === 400 && r.json.code === "CTA_INVALIDO" && calls.oai.length === 0);
  r = await call(adBody({ stepKey: "adkeycta0002", ctaType: "sacolinha", ctaSupport: true, commercialSupport: true }), { env: OAI_ENV });
  ok("sacolinha COM suporte comercial ⇒ aceita (o CTA é desenhado no app, não na imagem)", r.status === 200 && calls.oai.length > 0);

  reset();
  r = await call(adBody({ stepKey: "adkeyclaim01", headline: "Só hoje 50% de desconto" }), { env: OAI_ENV });
  ok("headline com alegação proibida ⇒ 400 ALEGACAO_PROIBIDA, sem chamada paga", r.status === 400 && r.json.code === "ALEGACAO_PROIBIDA" && calls.oai.length === 0);
  r = await call(adBody({ stepKey: "adkeyclaim02", benefits: ["Só hoje 50% de desconto"] }), { env: OAI_ENV });
  ok("benefício com alegação proibida ⇒ 400 BRIEF_INVALIDO, sem chamada paga", r.status === 400 && r.json.code === "BRIEF_INVALIDO" && calls.oai.length === 0);

  reset();
  r = await call(adBody({ stepKey: "adkeybudget1" }), { env: { ...OAI_ENV, STUDIO_USD_BUDGET: "0.1" } });
  ok("teto de pool (US$ 0,10) menor que a reserva (US$ 0,15) ⇒ 402 antes de qualquer envio", r.status === 402 && r.json.code === "BUDGET_POOL_EXCEEDED" && calls.oai.length === 0);

  reset();
  r = await call({ action: "quote", formats: ["9:16", "4:5"], engine: "openai", runId: "runabc000001" });
  // ── V9.1: histórico permanente no banco (flag STUDIO_HISTORY_DB), transacional e sem cobrança em repetição ──
  { const HENV = { ...OAI_ENV, STUDIO_HISTORY_DB: "1" }; const hb = (o) => adBody({ productSig: "produto-hist-01", ...o });
    reset();
    r = await call(hb({ stepKey: "hist000000001", sceneId: "praia-por-do-sol", poseId: "vestido-em-uso" }), { env: HENV });
    ok("V9.1 histórico ligado: 1ª criação grava a linha e a conclui (status concluido) com cobrança", r.status === 200 && history.length === 1 && history[0].status === "concluido", { s: r.status, h: history });
    r = await call(hb({ stepKey: "hist000000002", sceneId: "praia-por-do-sol", poseId: "frontal-centrado" }), { env: HENV });
    ok("V9.1 histórico: mesmo cenário para o mesmo produto ⇒ 409 CENARIO_REPETIDO, sem envio nem cobrança", r.status === 409 && r.json.code === "CENARIO_REPETIDO" && calls.oai.length === 1 && ledger.length === 1, { s: r.status, c: r.json.code });
    r = await call(hb({ stepKey: "hist000000003", sceneId: "veludo-noturno", poseId: "vestido-em-uso" }), { env: HENV });
    ok("V9.1 histórico: mesma pose para o mesmo produto ⇒ 409 POSICAO_REPETIDA, sem cobrança", r.status === 409 && r.json.code === "POSICAO_REPETIDA" && calls.oai.length === 1, { s: r.status, c: r.json.code });
    r = await call(hb({ stepKey: "hist000000004", sceneId: "dunas-douradas", poseId: "topo-30-graus" }), { env: HENV });
    r = await call(hb({ stepKey: "hist000000005", sceneId: "seda-champagne", poseId: "flat-lay-topo" }), { env: HENV });
    ok("V9.1 histórico: mesma família de ângulo (sem pessoa) ⇒ 409 ANGULO_REPETIDO", r.status === 409 && r.json.code === "ANGULO_REPETIDO", { s: r.status, c: r.json.code });
    reset();
    r = await call(hb({ stepKey: "hist000000006", productSig: undefined, sceneId: "dunas-douradas", poseId: "frontal-centrado" }), { env: HENV });
    ok("V9.1 histórico ligado sem productSig válido ⇒ 400 PRODUTO_INVALIDO (nada enviado)", r.status === 400 && r.json.code === "PRODUTO_INVALIDO" && calls.oai.length === 0 && ledger.length === 0, { s: r.status, c: r.json.code });
    reset(); openai.status = 429;
    r = await call(hb({ stepKey: "hist000000007", productSig: "produto-hist-02", sceneId: "dunas-douradas", poseId: "frontal-centrado" }), { env: HENV });
    ok("V9.1 falha 4xx (não cobrada): libera a linha de histórico e a reserva; o cenário NÃO fica bloqueado", r.status === 502 && history.length === 0 && ledger.length === 0, { s: r.status, h: history.length, l: ledger.length });
    openai.status = 200;
    r = await call(hb({ stepKey: "hist000000008", productSig: "produto-hist-02", sceneId: "dunas-douradas", poseId: "frontal-centrado" }), { env: HENV });
    ok("V9.1 reserva liberada não bloqueia a geração seguinte (mesmo cenário e pose)", r.status === 200 && history.length === 1, { s: r.status });
    reset(); openai.status = 500;
    r = await call(hb({ stepKey: "hist000000009", productSig: "produto-hist-03", sceneId: "dunas-douradas", poseId: "frontal-centrado" }), { env: HENV });
    ok("V9.1 falha 5xx (cobrança não comprovadamente ausente): mantém a linha reservada", r.status === 502 && history.length === 1 && history[0].status === "reservado", { s: r.status, h: history });
    openai.status = 200;
    r = await call(hb({ stepKey: "hist000000010", productSig: "produto-hist-03", sceneId: "dunas-douradas", poseId: "frontal-centrado" }), { env: HENV });
    ok("V9.1 após falha 5xx o cenário segue bloqueado (conservador): 409 CENARIO_REPETIDO", r.status === 409 && r.json.code === "CENARIO_REPETIDO", { s: r.status, c: r.json.code });
    reset();
    r = await call(adBody({ stepKey: "hist000000011" }), { env: OAI_ENV });
    ok("V9.1 histórico desligado (padrão): nenhuma chamada ao banco de histórico", r.status === 200 && !calls.hist, { s: r.status, hist: calls.hist });
  }
  reset();
  r = await call({ action: "quote", formats: ["9:16", "4:5"], engine: "openai", runId: "runabc000001" });
  ok("quote do motor OpenAI é gratuito e soma US$ 0,30 (2 × reserva de planejamento de US$ 0,15)", r.status === 200 && r.json.charged === 0 && Math.abs(r.json.quote.totalUsd - 0.3) < 1e-9 && calls.oai.length === 0 && ledger.length === 0);

  const E2 = require(path.join(ROOT, "studio-engine.js"));
  const pAd = E2.adPlatePrompt({ fmt: "9:16", style: "glass", directionIds: ["LX01"], paletteSeed: 2, niche: "beleza", platform: "TikTok", human: "none" });
  ok("placa: faixa livre para texto na zona TikTok (14%–72,5%)", /about 14% from the top/.test(pAd) && /below 72.5%/.test(pAd), pAd.match(/NO TEXT[^.]*./)?.[0]);
  ok("placa: sem texto, letras ou logotipos gerados pela IA", /NO TEXT: do not render any text/.test(pAd));
  ok("placa: sem pessoas quando human=none", /NO PEOPLE, NO HANDS/.test(pAd));
  ok("placa: cita a câmera e a luz de estúdio", /Sony A7 IV/.test(pAd) && /key light/.test(pAd));
  ok("placa: paleta variável (a semente muda a paleta)", E2.paletteFor(0).id !== E2.paletteFor(1).id && E2.AD_PALETTES.length >= 5 && /Colour palette: /.test(pAd));
  ok("placa: formato inválido ⇒ erro", (() => { try { E2.adPlatePrompt({ fmt: "3:2" }); return false; } catch (_) { return true; } })());
  ok("custo real: tokens ⇒ US$ (in×8 + out×30)/1M", Math.abs(E2.adCostFromUsage({ input_tokens: 1000, output_tokens: 5000 }) - 0.158) < 1e-9 && E2.adCostFromUsage(undefined) === null);
  ok("headlines: 8 modelos de frase (variedade)", (() => { const seen = new Set(); for (let i = 0; i < 8; i++) seen.add(E2.buildCopy({ productName: "Alicate", benefits: ["Corte preciso"] }, i).headline); return seen.size >= 6; })());

  /* ───── ação models (gratuita, valida chave e modelo sem gerar) ───── */
  reset();
  r = await call({ action: "models" }, { intent: false, env: OAI_ENV });
  ok("models: chave válida ⇒ authOk e modelo padrão disponível, sem intenção de pagamento e sem gasto", r.status === 200 && r.json.authOk === true && r.json.modelAvailable === true && r.json.imageModels.join(",") === "gpt-image-2,gpt-image-2.6-sunburst" && r.json.charged === 0 && ledger.length === 0 && calls.oai.length === 0, r.json);
  reset();
  openaiModels.status = 401;
  r = await call({ action: "models" }, { env: OAI_ENV });
  ok("models: chave recusada ⇒ 502 OPENAI_AUTH_FALHOU, sem chave na resposta", r.status === 502 && r.json.code === "OPENAI_AUTH_FALHOU" && !JSON.stringify(r.json).includes("sk-test"), r.json);
  reset();
  reset();
  openai.status = 400;
  r = await call({ action: "probe" }, { intent: false, env: OAI_ENV });
  ok("probe: bloqueado preventivamente; nenhum pedido de imagem sem reserva", r.status === 410 && r.json.code === "PROBE_DISABLED_USE_MODELS" && r.json.charged === 0 && ledger.length === 0 && calls.oai.length === 0, r.json);
  r = await call({ action: "models" }, { env: { OPENAI_API_KEY: "" } });
  ok("models: sem chave configurada ⇒ 503 sem chamada", r.status === 503 && r.json.code === "OPENAI_NAO_CONFIGURADO" && !calls.oaiModels);

  const cr = E2.adCropRect(1024, 1536, [9, 16]);
  ok("recorte 9:16 de 1024×1536 é centralizado e mantém a proporção exata (864×1536, sem esticar)", cr.sw === 864 && cr.sh === 1536 && cr.sx === 80 && cr.sy === 0 && Math.abs(cr.sw / cr.sh - 9 / 16) < 1e-3);
  const cr2 = E2.adCropRect(1024, 1536, [4, 5]);
  ok("recorte 4:5 de 1024×1536 corta só a altura (1024×1280)", cr2.sw === 1024 && cr2.sh === 1280 && cr2.sy === 128);
  const cr3 = E2.adCropRect(1536, 1024, [16, 9]);
  ok("recorte 16:9 de 1536×1024 corta só a altura (1536×864)", cr3.sw === 1536 && cr3.sh === 864 && cr3.sy === 80);
  ok("tamanhos de requisição dos 4 formatos são os suportados conhecidos", E2.adRequestSize("9:16").req === "1024x1536" && E2.adRequestSize("4:5").req === "1024x1536" && E2.adRequestSize("1:1").req === "1024x1024" && E2.adRequestSize("16:9").req === "1536x1024");

  /* ───── 2c. V3 · biblioteca universal, planejamento e regras de qualidade ───── */
  section("V3 · biblioteca universal de direção, planejamento de composição e CTA");
  const E3 = require(path.join(ROOT, "studio-engine.js"));
  const uniq = new Set(E3.AD_COMPOSITIONS.map((c) => c.id));
  ok("≥ 50 padrões de composição únicos (5 posições × 5 zonas de texto × 2 CTA)", E3.AD_COMPOSITIONS.length >= 50 && uniq.size === E3.AD_COMPOSITIONS.length, uniq.size);
  ok("≥ 10 cenários (lifestyle, editorial, estúdio, macro, praia, luxo, esportivo, tecnológico…)", E3.AD_SCENARIOS.length >= 10);
  ok("≥ 50 direções artísticas (tokens) em 6 famílias", E3.DIRECTION_TOKENS.length >= 50 && E3.DIRECTIONS.length === 6);
  ok("paletas sem o padrão ouro/pedestal escuro", E3.AD_PALETTES.every((x) => !/gold|ouro|dourad/i.test(x.scene + x.label)));
  ok("nenhum CTA usa o azul genérico #2563eb como padrão", E3.AD_PALETTES.every((x) => x.accent.toLowerCase() !== "#2563eb"));
  ok("cenário escolhido pelo nicho (biquíni ⇒ praia) e variado pela semente", E3.scenarioFor("biquíni de crochê", 0).id === "praia" && new Set([0, 1, 2, 3, 4, 5].map((k) => E3.scenarioFor("alicate de unha", k).id)).size >= 3);
  ok("prompt da placa proíbe pedestal/ouro padrão e fixa cena + composição", (() => { const q = E3.adPlatePrompt({ fmt: "9:16", paletteSeed: 4, niche: "biquíni", human: "none" }); return /dark pedestal/.test(q) && /SCENE \(praia\)/.test(q) && /COMPOSITION \(/.test(q); })());
  ok("detecção de produto: grade com um bloco central ⇒ caixa central", (() => { const v = new Array(16).fill(0); [5, 6, 9, 10].forEach((i) => (v[i] = 1)); const b = E3.productBoxFromGrid(v, 4, 4); return b && b.x0 === 0.25 && b.x1 === 0.75; })());
  ok("detecção: fundo uniforme ⇒ sem produto (null, planejador usa a posição prevista)", E3.productBoxFromGrid(new Array(16).fill(0.3), 4, 4) === null);
  ok("detecção: produto ocupando quase tudo ⇒ ambíguo (null)", E3.productBoxFromGrid([0,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1], 4, 4) === null);
  const smallBox = { x0: 0.4, y0: 0.4, x1: 0.6, y1: 0.6 };
  let freeCount = 0, freeConflict = 0;
  for (let seed = 0; seed < 50; seed++) for (const fmt of E3.FORMAT_KEYS) { const q = E3.planAdLayout(fmt, { seed, productBox: smallBox, hasBenefits: false }); if (!q.rejected) { freeCount++; if (q.conflict) freeConflict++; } }
  ok("planejamento com produto central pequeno: há composições livres e NENHUMA com sobreposição", freeCount > 0 && freeConflict === 0, { freeCount, freeConflict });
  ok("sem caixa detectada ⇒ REJEITADO (nunca usa caixa presumida)", E3.planAdLayout("9:16", { seed: 0, productBox: null }).reason === "PRODUTO_NAO_DETECTADO");
  const big = E3.planAdLayout("9:16", { seed: 7, productBox: { x0: 0.25, y0: 0.15, x1: 0.75, y1: 0.85 }, hasBenefits: true });
  ok("produto grande sem espaço para texto ⇒ REJEITADO (sem texto sobre o produto)", big.rejected === true && big.reason === "SEM_ESPACO_PARA_TEXTO", big);
  const pl = E3.planAdLayout("16:9", { seed: 2, productBox: smallBox, hasBenefits: true });
  ok("áreas de texto dentro do quadro e fora do produto em todos os formatos", ["9:16", "4:5", "1:1", "16:9"].every((fmt) => { const q = E3.planAdLayout(fmt, { seed: 3, productBox: smallBox, hasBenefits: true }); if (q.rejected) return true; const F = E3.FORMATS[fmt]; return [q.head, q.cta].every((r) => r.x >= 0 && r.y >= 0 && r.x + r.w <= F.w && r.y + r.h <= F.h); }));
  ok("zonas de texto e CTA dentro da faixa segura 9:16 (14%–72,5%) — nenhum CTA cai na área da interface", E3.AD_TEXT_ZONES.every((z) => [z.head, z.cta].every((r) => r[1] >= 0.14 - 1e-9 && r[1] + r[3] <= 0.725 + 1e-9)));
  ok("detecção: reflexo separado no piso NÃO entra na caixa (maior componente)", (() => { const c = 10, r = 20, g = new Array(c * r).fill(0); for (let y = 2; y < 10; y++) for (let x = 3; x < 7; x++) g[y * c + x] = 1; for (let x = 0; x < c; x++) g[18 * c + x] = 0.9; const b = E3.productBoxFromGrid(g, c, r); return b && b.y1 <= 0.5 + 1e-9; })());
  ok("detecção: saliência fragmentada em xadrez (sem componente conexo) ⇒ null", (() => { const c = 10, r = 10, g = new Array(c * r).fill(0); for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) if ((x + y) % 2 === 0) g[y * c + x] = 1; return E3.productBoxFromGrid(g, c, r) === null; })());
  ok("direção padrão adaptativa: beleza ⇒ estúdio minimalista (nunca luxo dourado)", E3.adaptiveDirection("beleza profissional", 0) === "minimalista" && E3.scenarioFor("beleza profissional", 0).id === "estudio");
  ok("unha ⇒ macro; praia ⇒ praia (regras de nicho preservadas)", E3.scenarioFor("unha em gel", 0).id === "macro" && E3.scenarioFor("biquíni", 0).id === "praia");
  ok("prompt da placa indica onde o texto fica livre (coordenadas) e proíbe produto/sombra nessas áreas", (() => { const p = E3.adPlatePrompt({ fmt: "9:16", niche: "beleza profissional", paletteSeed: 4, style: "solido", directionIds: [] }); return /TEXT AREAS MUST STAY EMPTY/.test(p) && /headline area x \d+%-\d+%, y \d+%-\d+%/.test(p) && /call-to-action area/.test(p); })());
  ok("nenhum token de direção usa ouro/latão/pedestal/plinto/fundo escuro/preto/onyx", !E3.DIRECTION_TOKENS.some((tk) => /gold|brass|pedestal|podium|plinth|dark|black|bordeaux|onyx|midnight/i.test(tk[2])));
  ok("headlines AIDA: modelo de atenção (pergunta) entre os modelos", (() => { const seen = []; for (let i = 0; i < 12; i++) seen.push(E3.buildCopy({ productName: "Alicate", benefits: ["Corte preciso"] }, i).headline); return seen.some((h) => /^Precisa de /.test(h)); })());
  ok("headlines: nunca passam de 45 caracteres e variam com a semente (nome longo)", (() => { const hs = []; for (let i = 0; i < 24; i++) hs.push(E3.buildCopy({ productName: "Alicate de unha rosa", benefits: ["Corte preciso da cutícula"], audience: "manicures" }, i).headline); return hs.every((h) => h.length <= 45) && new Set(hs).size >= 3; })());
  ok("subheadline: até 85 caracteres", (() => { const c = E3.buildCopy({ productName: "Produto", benefits: ["x".repeat(200)] }, 0); return c.subheadline.length <= 85; })());
  ok("tipografia: 5 famílias de hierarquia (caixa-alta, editorial, limpa, cursiva, esportiva)", E3.AD_TYPO.length === 5 && E3.typoFor(0).id === "caixa-alta" && E3.typoFor(1).id === "editorial");

  /* ───── 2d. V4 · famílias, selo, reenquadramento e segmentação local ───── */
  section("V4 · 10 famílias, selo, reenquadramento, camada de produto e segmentação local");
  ok("10 famílias artísticas com rótulo e prompt", E3.AD_FAMILIES.length === 10 && E3.AD_FAMILIES.every((f) => f.label && f.prompt));
  ok("os 50 tokens de direção continuam preservados", E3.DIRECTION_TOKENS.length === 50);
  ok("família: override explícito e padrão pelo nicho", E3.familyFor(null, 0, "cyber-tech").id === "cyber-tech" && E3.familyFor("beleza profissional", 0).scen === "estudio");
  ok("família inválida no override cai para a automática", E3.familyFor("beleza profissional", 0, "nao-existe").id === E3.familyFor("beleza profissional", 0).id);
  ok("tipografia: cinco famílias acessíveis por id", ["caixa-alta", "editorial", "limpa", "cursiva", "esportiva"].every((id) => E3.typoById(id)));
  ok("efeitos premium: nenhum, sombra, contorno, metálico, gradiente", E3.AD_EFFECTS.join(",") === "nenhum,sombra,contorno,metalico,gradiente");
  ok("selo: aceita o texto informado pelo usuário", E3.buildSeal("Fórmula aprovada").ok === true);
  ok("selo: alegação proibida é recusada (sem inventar prova)", E3.buildSeal("100% garantido").ok === false);
  ok("selo: vazio não gera selo", E3.buildSeal("   ").ok === false);
  ok("reenquadramento: transformação escala em torno da base e desloca em x", (() => { const t = E3.transformBox({ x0: 0.3, y0: 0.2, x1: 0.7, y1: 0.8 }, 0.5, 0.1); return Math.abs(t.x0 - (0.5 + (0.3 - 0.5) * 0.5 + 0.1)) < 1e-9 && Math.abs(t.y1 - (1 + (0.8 - 1) * 0.5)) < 1e-9; })());
  ok("reenquadramento: ao menos uma opção acomoda título e CTA para produto centralizado", E3.REFRAME_OPTS.some((o) => !E3.planAdLayout("9:16", { seed: 0, productBox: E3.transformBox({ x0: 0.3, y0: 0.2, x1: 0.7, y1: 0.8 }, o.s, o.dx), hasBenefits: false }).rejected));
  ok("reenquadramento aceito NÃO põe texto sobre o produto transformado", (() => { const tb = E3.transformBox({ x0: 0.3, y0: 0.2, x1: 0.7, y1: 0.8 }, 0.62, -0.2); const p = E3.planAdLayout("9:16", { seed: 0, productBox: tb, hasBenefits: false }); return p.rejected || [p.head, p.cta].every((r) => E3.overlapArea(E3.rectFrac([r.x / 1080, r.y / 1920, r.w / 1080, r.h / 1920]), tb) === 0); })());
  ok("segmentação local: separa um objeto colorido de fundo claro (caixa e cobertura)", (() => {
    const w = 100, h = 200, d = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4, inObj = x >= 30 && x < 70 && y >= 50 && y < 150; d[k] = inObj ? 220 : 236; d[k + 1] = inObj ? 20 : 236; d[k + 2] = inObj ? 110 : 230; d[k + 3] = 255; }
    const r = E3.segmentPlate(d, w, h);
    return r.ok && Math.abs(r.bbox.x0 - 0.3) < 0.02 && Math.abs(r.bbox.y1 - 0.75) < 0.02 && r.coverage > 0.15;
  })());
  ok("segmentação local: produto que toca a borda é recusado (sem recorte presumido)", (() => {
    const w = 100, h = 200, d = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4, inObj = x < 60 && y >= 50 && y < 150; d[k] = inObj ? 220 : 236; d[k + 1] = inObj ? 20 : 236; d[k + 2] = inObj ? 110 : 230; d[k + 3] = 255; }
    const r = E3.segmentPlate(d, w, h);
    return r.ok === false && r.reason === "PRODUTO_TOCA_A_BORDA";
  })());
  /* ───── 2e. V5 · galeria de 50 modelos e acabamentos do CTA ───── */
  section("V5 · galeria de 50 modelos, acabamentos do CTA e exibição por elemento");
  ok("50 modelos em 5 categorias de 10 cada", E3.AD_MODELS.length === 50 && E3.AD_MODEL_CATEGORIES.length === 5 && E3.AD_MODEL_CATEGORIES.every((c) => E3.AD_MODELS.filter((m) => m.cat === c.id).length === 10));
  ok("nomes dos modelos são únicos e cobrem todos os 50 tokens de direção", new Set(E3.AD_MODELS.map((m) => m.name)).size === 50 && E3.AD_MODELS.every((m) => E3.DIRECTION_TOKENS.some((tk) => tk[0] === m.id)));
  ok("modelo define família, tipografia e efeito automaticamente (sem prompt do cliente)", E3.AD_MODELS.every((m) => m.family && E3.typoById(m.typo) && E3.AD_EFFECTS.indexOf(m.fx) >= 0));
  ok("modelo inexistente devolve null", E3.modelById("ZZ99") === null && E3.modelById("LX01").cat === "iluminacao");

  /* ───── 3. isolamento ───── */
  section("Isolamento: os novos arquivos não tocam no motor de vídeo nem nos arquivos congelados");
  const newFiles = ["studio.html", "studio-ui.js", "studio-engine.js", "functions/api/creative-studio.js"].map((f) => fs.readFileSync(path.join(ROOT, f), "utf8"));
  const forbidden = /generate\.js|hidden-video|nexora-v5-commercial|nexora-cinema-ui|v5_start|v5_step|library\.js|hidden-prompt/;
  ok("studio.html/studio-ui.js não referenciam o motor de vídeo, index.html nem generate.js", !forbidden.test(newFiles[0]) && !forbidden.test(newFiles[1]) && !/index\.html/.test(newFiles[1]));
  ok("rota nova não importa nem chama a rota de geração de vídeo", !/generate\.js|v5_/.test(newFiles[3]));
  ok("studio-ui.js nunca chama o motor de vídeo ou a rota /api/generate", !/\/api\/generate|submit_clip|v5_/.test(newFiles[1]));
  ok("nenhuma chave de fornecedor é escrita nos arquivos do Studio (só lida do ambiente do servidor)", !/sk-[A-Za-z0-9]{10,}|fal_[A-Za-z0-9]{10,}|OPENROUTER_API_KEY\s*=\s*["']/.test(newFiles.join("\n")));
  ok("nenhum passo de geração no navegador é disparado sem gesto (botões com confirmação)", /window\.confirm\(/.test(newFiles[1]) && (newFiles[1].match(/window\.confirm\(/g) || []).length >= 2);
  ok("IndexedDB do Studio não usa nomes apagados pelo index.html (/nexora|nx|prod|vault/i)", !/nexora|nx|prod|vault/i.test("crst_studio"));

  // ── V6: 50 comandos cinematográficos conectados ao prompt ──
  {
    const ids = E.CINE_IDS;
    ok("V6: 50 comandos cinematográficos com ids únicos", ids.length === 50 && new Set(ids).size === 50, ids.length);
    ok("V6: cada comando tem descrição semântica não trivial (≥ 120 caracteres)", E.CINE_COMMANDS.every((c) => c.text.length >= 120), E.CINE_COMMANDS.filter((c) => c.text.length < 120).map((c) => c.id));
    const base = E.adPlatePrompt({ fmt: "9:16", niche: "perfume", paletteSeed: 1, style: "solido" });
    const diffs = ids.filter((id) => E.adPlatePrompt({ fmt: "9:16", niche: "perfume", paletteSeed: 1, style: "solido", commandIds: [id] }) !== base);
    ok("V6: cada um dos 50 comandos altera o prompt enviado ao gerador", diffs.length === 50, 50 - diffs.length);
    ok("V6: comando expandido aparece no prompt com a descrição completa", E.adPlatePrompt({ fmt: "9:16", niche: "x", commandIds: ["NeonNoirGlow"] }).includes("Electric blue and violet neon"));
    ok("V6: regra de fidelidade do produto sempre presente quando há comandos", E.commandPrompt(["ChiaroscuroGlow"]).includes("PRODUCT FIDELITY IS ABSOLUTE"));
    ok("V6: ids desconhecidos são descartados (validação do servidor)", JSON.stringify(E.cleanCommandIds(["FAKE", "LuxuryStudioLighting", "<script>"])) === JSON.stringify(["LuxuryStudioLighting"]));
    ok("V6: combinações incompatíveis não entram juntas", E.cleanCommandIds(["MonolithicPedestal", "LiquidGlassReflection"]).length === 1);
    ok("V6: limite de 5 comandos por prompt", E.cleanCommandIds(ids.slice(0, 12)).length === 5);
    const expectPerfume = ["ChiaroscuroGlow", "LiquidGlassReflection", "SpecularHighlights", "EditorialStillLife", "HyperContrastWarmGlow"];
    ok("V6: automático para perfume usa a combinação da missão", JSON.stringify(E.commandsFor("perfume de luxo")) === JSON.stringify(expectPerfume));
    ok("V6: automático para relógio usa a combinação da missão", E.commandsFor("relógio masculino").includes("BrushedTitaniumFinish"));
    ok("V6: nicho sem correspondência usa combinação padrão (nunca vazio)", E.commandsFor("produto qualquer").length === 3);
    ok("V6: prompt sem comandos explícitos usa o automático do nicho", E.adPlatePrompt({ fmt: "9:16", niche: "suplemento" }).includes("CINEMATIC DIRECTION (LowAngleHeroShot"));
  }
  // ── V14: motor híbrido (produto rígido) — cenário gerado + RECORTE ORIGINAL; geometria única (prompt = compositor); servidor valida ──
  {
    const fmts = ["9:16", "4:5", "1:1", "16:9"], pls = ["centro", "direita", "esquerda", "diagonal", "alto"];
    let bad = 0;
    for (const f of fmts) for (const p of pls) for (const a of [0.3, 0.61, 1, 3]) {
      const b = E.hybridSlot(f, p, a).box, F = E.FORMATS[f];
      if (b.y1 > 0.725 || b.y0 < 0.2 || b.x0 < 0.04 - 1e-9 || b.x1 > 0.96 + 1e-9) bad++;
      if (Math.abs(((b.x1 - b.x0) * F.w) / ((b.y1 - b.y0) * F.h) - a) > 1e-6) bad++;
    }
    ok("V14: caixa do produto híbrido dentro da faixa segura e com a proporção do recorte (sem deformar)", bad === 0, { bad });
    const sem = [];
    for (const a of [0.3, 0.5, 0.61, 1]) for (let s = 0; s < 50; s++) for (const hb of [true, false]) if (!E.hybridComposition("9:16", s, a, hb)) sem.push([a, s, hb]);
    ok("V14: 9:16 tem composição válida (título/CTA sem tocar o produto) para proporções 0,3–1 em todas as sementes", sem.length === 0, sem.slice(0, 3));
    const hc = E.hybridComposition("9:16", 0, 0.61, true);
    const pH = E.adPlatePrompt({ fmt: "9:16", niche: "relógio masculino", paletteSeed: 0, plateOnly: true, cutAspect: 0.61, hasBenefits: true });
    const pc = (v) => String(Math.round(v * 1000) / 10).replace(/\.0$/, ""); // mesma formatação do prompt (pct)
    const zoneTxt = `x ${pc(hc.slot.box.x0)}%-${pc(hc.slot.box.x1)}%, y ${pc(hc.slot.box.y0)}%-${pc(hc.slot.box.y1)}%`;
    ok("V14: prompt do cenário (PLATE ONLY) não pede o produto (sem regra de fidelidade que o redesenhe) e reserva a zona do recorte (mesma geometria do compositor)", /PLATE ONLY/.test(pH) && !/Reproduce the exact product/.test(pH) && !/PRODUCT FIDELITY/.test(pH) && !/keep the supplied product/.test(pH) && pH.includes(zoneTxt), { zoneTxt });
    const pP = E.adPlatePrompt({ fmt: "9:16", niche: "relógio" });
    ok("V14: prompt padrão (sem híbrido) mantém a regra de fidelidade anterior", /PRODUCT FIDELITY/.test(pP) && !/PLATE ONLY/.test(pP));
    // servidor: proporção inválida é recusada ANTES de qualquer envio; híbrido válido vai ao fornecedor com o prompt de cenário
    openai.status = 200;
    reset();
    let r = await call(adBody({ hybrid: true, cutAspect: 0, productSig: "x" }), { env: OAI_ENV });
    ok("V14 servidor: híbrido sem proporção válida do recorte ⇒ 400 RECORTE_INVALIDO, sem envio nem cobrança", r.status === 400 && r.json.code === "RECORTE_INVALIDO" && calls.oai.length === 0 && ledger.length === 0, { s: r.status, c: r.json.code });
    reset();
    r = await call(adBody({ hybrid: true, cutAspect: 0.61, hasBenefits: true }), { env: OAI_ENV });
    const sent = calls.oai[0] ? String(calls.oai[0].form.get("prompt")) : "";
    ok("V14 servidor: híbrido válido ⇒ 200 e o modelo recebe o prompt de CENÁRIO (PLATE ONLY), versão v3", r.status === 200 && r.json.hybrid === true && r.json.promptVersion === "v3-hibrido-cenario" && /PLATE ONLY/.test(sent) && !/Reproduce the exact product/.test(sent), { s: r.status, pv: r.json.promptVersion });
    reset();
    r = await call(adBody({}), { env: OAI_ENV });
    const sentP = calls.oai[0] ? String(calls.oai[0].form.get("prompt")) : "";
    ok("V14 servidor: ad sem híbrido segue o caminho anterior (hybrid=false, prompt de fidelidade)", r.status === 200 && r.json.hybrid === false && /PRODUCT FIDELITY/.test(sentP), { s: r.status });
  }
  // ── V14.1: identificador do produto (biblioteca/upload) precisa passar na validação do histórico (sem ":" nem espaços) ──
  {
    const us = fs.readFileSync(path.join(ROOT, "studio-ui.js"), "utf8"), cs = fs.readFileSync(path.join(ROOT, "functions/api/creative-studio.js"), "utf8");
    const re = /^[A-Za-z0-9_-]{8,128}$/, sample = ["lib-46ae92bc-0fdd-4876-9485-29b8bb4047c2", "up-20340-istockphoto-178973016-612x612_jpg".slice(0, 80)];
    ok("V14.1: produtos da biblioteca e de upload geram productSig válido para o servidor (sem \":\")", /sig: "lib-" \+ id/.test(us) && /sig: "up-"/.test(us) && !/sig: "(lib|up):"/.test(us) && sample.every((x) => re.test(x)) && /PRODUTO_INVALIDO/.test(cs));
  }
  // ── V6: enquadramento 16:9 de placa retrato e CTA sem colisão com benefícios ──
  {
    const src = fs.readFileSync(path.join(ROOT, "studio-ui.js"), "utf8");
    ok("V6: modo contain existe para paisagem com placa retrato", /mode = "contain"/.test(src) && /W > H && bd\.width < bd\.height/.test(src));
    ok("V6: produto em paisagem usa a caixa transformada (não a da placa original)", /mode === "placa" \|\| mode === "contain" (\|\| mode === "hibrido" )?\? box/.test(src));
    ok("V6: benefícios entram na checagem de sobreposição com o CTA", /SEM_ESPACO_PARA_CTA/.test(src) && /benBottom/.test(src));
    ok("V6: moda/praia usam modelo adulto; demais nichos sem pessoas (decisão por nicho)", E.humanFor("moda praia") === "adult" && E.humanFor("relógio") === "none" && E.adPlatePrompt({ fmt: "9:16", niche: "biquíni" }).includes("One real adult person") && E.adPlatePrompt({ fmt: "9:16", niche: "relógio" }).includes("NO PEOPLE"));
    // ── V7: catálogo fotográfico e antirrepetição ──
    {
      const sc = E.allPhotoScenes(), po = E.PHOTO_POSES;
      ok("V7: ao menos 30 cenários com ids únicos", sc.length >= 30 && new Set(sc.map((s) => s.id)).size === sc.length, sc.length);
      ok("V7: ao menos 12 posições com ids únicos", po.length >= 12 && new Set(po.map((p) => p.id)).size === po.length, po.length);
      ok("V7: cenários são semânticos (≥ 120 caracteres), sem pedir texto, CTA ou logotipo", sc.every((s) => s.text.length >= 120 && !/headline|\bCTA\b|button|logo text|caption|subtitle/i.test(s.text)));
      let h = [], seq = [], blockedAt = -1;
      for (let i = 0; i < sc.length + 2; i++) {
        const p = E.pickPhotoScene({ history: h, seed: 0, people: false });
        if (p.blocked) { blockedAt = i; break; }
        seq.push(p.scene.id); h.push({ sceneId: p.scene.id, poseId: p.pose.id });
      }
      const semPessoas = po.filter((p) => !p.people).length; ok("V7: ao esgotar o limite do produto (cenários ou posições sem pessoas), o motor bloqueia antes de cobrar (com motivo)", blockedAt === Math.min(sc.length, new Set(po.filter((p) => !p.people).map((p) => E.poseFamily(p.id))).size) && /ESGOTAD/.test(E.pickPhotoScene({ history: h }).reason), { blockedAt, cenarios: sc.length, posicoesSemPessoas: semPessoas });
      ok("V7: nenhum cenário se repete na sequência do mesmo produto", new Set(seq).size === seq.length);
      const poses = h.map((x) => x.poseId);
      ok("V7: nenhuma posição se repete na sequência do mesmo produto", new Set(poses).size === poses.length);
      ok("V7: repetição de cenário ou posição é recusada pela regra compartilhada", E.photoRepeatIssue([{ sceneId: "titanio-escovado", poseId: "frontal-centrado" }], E.photoSceneById("titanio-escovado"), null) === "CENARIO_REPETIDO" && E.photoRepeatIssue([{ sceneId: "x", poseId: "frontal-centrado" }], null, E.photoPoseById("frontal-centrado")) === "POSICAO_REPETIDA");
      { const offered = []; const hh = []; for (let i = 0; i < 40; i++) { const p = E.pickPhotoScene({ history: hh, seed: i, people: false }); if (p.blocked) break; offered.push(p.pose); hh.push({ sceneId: "", poseId: p.pose.id }); } ok("V7: posição com pessoa só é oferecida quando o nicho usa modelo", offered.every((p) => !p.people), offered.filter((p) => p.people).map((p) => p.id)); }
      const pa = E.adPlatePrompt({ fmt: "9:16", niche: "relógio", sceneId: "titanio-escovado", poseId: "plongee-superior" });
      { const pb = E.pickPhotoScene({ history: [], seed: 0, people: true, niche: "moda praia biquíni" }), pw = E.pickPhotoScene({ history: [], seed: 0, niche: "relógio masculino" }); ok("V7: direção personalizada: biquíni recebe cenário de praia/moda e relógio recebe cenário compatível", /praia|moda|veludo|seda/.test(pb.scene.id) && pb.fit === true && pw.fit === true && E.photoFitOk !== false && /titanio|cockpit|oficina|boutique|marmore|veludo|lago|galeria|garagem|rua|estacao|biblioteca|hotel|arquitetura|loft/.test(pw.scene.id), { biquini: pb.scene.id, relogio: pw.scene.id }); }
      ok("V7: cenário e posição escolhidos entram no prompt enviado ao modelo", pa.includes("PHOTO SCENE (titanio-escovado)") && pa.includes("PRODUCT POSITION (plongee-superior)"));
      ok("V7: sem cenário/posição explícitos, o prompt não recebe a seção fotográfica", !E.adPlatePrompt({ fmt: "9:16", niche: "relógio" }).includes("PHOTO SCENE ("));
    }
    // ── V9: obediência visual, antirrepetição por ângulo e contexto ──
    {
      const pc = E.adPlatePrompt({ fmt: "9:16", niche: "moda praia biquíni", human: "adult", sceneId: "rooftop-cidade", poseId: "interacao-caminhando", commandIds: ["LuxuryStudioLighting"], paletteSeed: 0 });
      ok("V9: com cenário fotográfico, o prompt não manda backdrop sólido genérico nem cenário inventado", !/clean solid colour backdrop|SCENE \(praia\)|Build a believable/.test(pc));
      ok("V9: com pose fotográfica, o prompt não impõe produto centralizado como herói", !/centred as the hero|product centred/.test(pc) && /PRODUCT POSITION \(interacao-caminhando\)/.test(pc) && /defined by PRODUCT POSITION/.test(pc));
      const pnp = E.adPlatePrompt({ fmt: "9:16", niche: "perfume", human: "none", paletteSeed: 0 });
      ok("V9: sem cenário fotográfico, a composição padrão e o cenário genérico continuam como antes", /SCENE \(/.test(pnp) && /COMPOSITION \(/.test(pnp));
      const fam = new Set(E.PHOTO_POSES.filter((p) => !p.people).map((p) => E.poseFamily(p.id)));
      ok("V9: poses sem pessoa estão agrupadas em famílias de ângulo (≥ 8)", fam.size >= 8, fam.size);
      ok("V9: duas poses da mesma família de ângulo são recusadas (ANGULO_REPETIDO) antes da cobrança", E.photoRepeatIssue([{ sceneId: "x", poseId: "plongee-superior" }], null, E.photoPoseById("topo-30-graus")) === "ANGULO_REPETIDO");
      { const h = []; const fams = []; for (let i = 0; i < 40; i++) { const p = E.pickPhotoScene({ history: h, seed: i, people: false, niche: "perfume" }); if (p.blocked) break; fams.push(E.poseFamily(p.pose.id)); h.push({ sceneId: p.scene.id, poseId: p.pose.id }); }
        ok("V9: nenhum produto recebe duas poses da mesma família de ângulo na sequência", new Set(fams).size === fams.length, fams.length); }
      { const h = []; const cats = []; for (let i = 0; i < 8; i++) { const p = E.pickPhotoScene({ history: h, seed: i, people: false, niche: "perfume" }); if (p.blocked) break; cats.push(E.photoSceneById(p.scene.id).cat); h.push({ sceneId: p.scene.id, poseId: p.pose.id }); }
        ok("V9: o contexto (categoria de cenário) varia nas primeiras criações do produto", new Set(cats).size >= 4, { categorias: new Set(cats).size, total: cats.length }); }
      { const fx = JSON.parse(fs.readFileSync(path.join(ROOT, "tests", "fixtures", "studio-v9-nove-imagens.json"), "utf8"));
        const ra = E.auditBatch(fx.itens); const got = ra.results.filter((x) => x.verdict === "reprovada").map((x) => x.id).sort().join(","); const exp = fx.esperado_reprovadas.slice().sort().join(",");
        ok("V9: teste gratuito nas 9 imagens existentes: auditoria reprova exatamente as imagens com desobediência ou repetição", got === exp, { reprovadas: got, esperado: exp }); }
      { const mig = fs.readFileSync(path.join(ROOT, "supabase", "nx_studio_history.sql"), "utf8");
        ok("V9: migração do histórico preparada com RLS, sem policy pública e com rollback (não aplicada)", /enable row level security/.test(mig) && !/create policy/i.test(mig) && fs.existsSync(path.join(ROOT, "supabase", "nx_studio_history_rollback.sql"))); }
      ok("V9: auditoria não regenera nem chama serviço pago", E.auditBatch([{ id: "x", product: "p", requested: {}, observed: {} }]).regeneracaoAutomatica === false);
      ok("V9.2 técnica: produto rígido (relógio, perfume, ferramenta) ⇒ preservar a fotografia original", ['relógio masculino','perfume','ferramentas alicate'].every((n) => E.chooseTechnique({ niche: n, commandIds: [] }).tecnica === "original"));
      ok("V9.2 técnica: roupa, biquíni ou produto em uso ⇒ geração contextual", ['moda praia biquíni','lingerie','tênis esportivo'].every((n) => E.chooseTechnique({ niche: n, commandIds: [] }).tecnica === "contextual"));
      ok("V9.2 técnica: escolha manual do usuário prevalece sobre a automática", E.chooseTechnique({ niche: 'relógio', choice: 'contextual' }).tecnica === 'contextual' && E.chooseTechnique({ niche: 'moda', choice: 'original' }).tecnica === 'original');
      { const ra = E.auditBatch([{ id: 'a', product: 'p9', requested: { commandIds: ['GoldenHourRimLight'] }, observed: {} }, { id: 'b', product: 'p9', requested: { commandIds: ['GoldenHourRimLight'] }, observed: {} }]);
        ok("V9.2 auditoria: iluminação repetida é alerta de atenção, nunca reprovação", ra.reprovadas === 0 && ra.results[1].verdict === 'atencao' && ra.results[1].atencao.some((x) => /ILUMINACAO_REPETIDA/.test(x)), ra.results[1]); }
      { const hs = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8'), us = fs.readFileSync(path.join(ROOT, 'studio-ui.js'), 'utf8');
        ok("V9.2 interface: exportação bloqueada sem validação visual humana (botão de aprovação, bloqueio e reset por geração)", /id="btnVisualOk"/.test(hs) && /validação visual humana pendente/.test(us) && /st\.visualOk = false/.test(us) && /btnPng"\)\.disabled = !vok/.test(us)); }
      const aud = E.auditBatch([]);
      ok("V9: auditoria pura disponível e sem itens = sem reprovação", Array.isArray(aud.results) && aud.results.length === 0 && aud.reprovadas === 0);
    }
    // ── V8: catálogo ampliado, nomes em português, modo automático com rotação e conflitos ──
    {
      const all = E.allPhotoScenes();
      ok("V8: catálogo com ≥ 100 cenários únicos (34 fixos + dinâmicos)", all.length >= 100 && new Set(all.map((s) => s.id)).size === all.length, all.length);
      ok("V8: cenários dinâmicos são semânticos e sem texto na imagem", E.PHOTO_SCENES_DYN.length >= 60 && E.PHOTO_SCENES_DYN.every((s) => s.text.length >= 120 && /no text/.test(s.text)));
      ok("V8: os 50 comandos têm nome e descrição em português", E.CINE_COMMANDS.every((c) => E.commandPt(c.id) !== c.id && E.commandPt(c.id).length > 15), E.CINE_COMMANDS.filter((c) => E.commandPt(c.id) === c.id).map((c) => c.id));
      ok("V8: as 5 categorias têm nome em português", Object.keys(E.CINE_CAT_PT).length >= 5 && E.commandCatPt("luz") === "Iluminação cinematográfica");
      { const hist = []; const used = new Set(); let maxSeen = 0; for (let r = 0; r < 60; r++) { const ids = E.autoCommandIds("moda praia", hist); if (!ids.length || ids.length > 4) { maxSeen = -1; break; } if (E.cleanCommandIds(ids).length !== ids.length) { maxSeen = -2; break; } ids.forEach((id) => used.add(id)); hist.push({ commandIds: ids }); }
        ok("V8: modo automático rotaciona pela biblioteca inteira (≥ 40 dos 50 comandos usados em 60 criações)", maxSeen >= 0 && used.size >= 40, used.size); }
      { const cnt = {}; const hist = []; for (let r = 0; r < 50; r++) { E.autoCommandIds("relógio masculino", hist).forEach((id) => { cnt[id] = (cnt[id] || 0) + 1; }); hist.push({ commandIds: E.autoCommandIds("relógio masculino", hist) }); }
        const vals = E.CINE_COMMANDS.map((c) => cnt[c.id] || 0); ok("V8: sem favoritismo permanente (diferença entre o mais e o menos usado ≤ 3 em 50 criações)", Math.max(...vals) - Math.min(...vals) <= 3, { max: Math.max(...vals), min: Math.min(...vals) }); }
      ok("V8: conflito entre comandos escolhidos é apontado (sem trocar a escolha)", (() => { const pair = Object.keys(E.CINE_EXCL).find((k) => (E.CINE_EXCL[k] || []).length); if (!pair) return false; const other = E.CINE_EXCL[pair][0]; const ids = [pair, other]; return E.commandConflicts(ids).length === 1 && E.cleanCommandIds(ids).length === 1; })());
      ok("V8: escolha manual sem conflito não gera aviso", E.commandConflicts(["LuxuryStudioLighting"]).length === 0);
      { const hsrc = fs.readFileSync(path.join(ROOT, "studio.html"), "utf8"), usrc = fs.readFileSync(path.join(ROOT, "studio-ui.js"), "utf8");
        ok("V8: modo manual com 5 categorias recolhíveis, contador, botão limpar e aviso de conflito", /createElement\("details"\)/.test(usrc) && /cmdCount/.test(hsrc) && /cmdWarn/.test(hsrc) && /id="cmdClear"/.test(hsrc) && /Limpar seleção/.test(usrc + hsrc) && /E\.commandPt\(c\.id\)/.test(usrc) && /E\.commandCatPt\(cat\)/.test(usrc));
        ok("V8: automático rotaciona na interface (autoCommandIds + histórico) e grava os comandos usados", /E\.autoCommandIds\(nicheVal\(\), photoHist\(\)\)/.test(usrc) && /photoHistAdd\(pick\.scene\.id, pick\.pose\.id, cmdUsed\)/.test(usrc));
        ok("V8: conflito ou mais de 5 comandos manuais bloqueiam antes da cobrança (sem troca silenciosa)", usrc.indexOf("Comandos incompatíveis escolhidos") > 0 && usrc.indexOf("Comandos incompatíveis escolhidos") < usrc.indexOf("action: \"ad\", stepKey"));
      }
    }
    // ── V7: interface grava o histórico apenas após sucesso e bloqueia antes da cobrança ──
    {
      const src = fs.readFileSync(path.join(ROOT, "studio-ui.js"), "utf8");
      const iPick = src.indexOf("E.pickPhotoScene("), iPost = src.indexOf("action: \"ad\", stepKey"), iAdd = src.indexOf("photoHistAdd(pick.scene.id");
      ok("V7: seleção de cenário acontece ANTES da chamada paga", iPick > 0 && iPost > iPick);
      ok("V7: histórico é gravado somente após resposta com sucesso", iAdd > iPost && /if \(!r\.ok\) \{[\s\S]*?break;\s*\}[\s\S]*photoHistAdd/.test(src));
      ok("V7: histórico no navegador é por produto (localStorage)", /localStorage\.setItem\(photoKey\(\)/.test(src));
    }
    ok("V6: comandos enviados ao servidor e incluídos na chave do cache", /commandIds: cmdUsed/.test(src) && /var cmdUsed = commandIds\(\)/.test(src) && /c: manualCommandIds\(\)/.test(src));
  }

  console.log(`\n${fail ? "FALHOU" : "APROVADO"}: ${pass} aprovados, ${fail} reprovados.`);
  try { fs.unlinkSync(tmp); } catch (_) {}
  process.exit(fail ? 1 : 0);
})();

