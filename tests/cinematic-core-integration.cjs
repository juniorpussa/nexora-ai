#!/usr/bin/env node
/* NEXORA CINEMATIC CORE V1.0 — integração simulada (SEM rede, SEM chamadas pagas).
 * Carrega as rotas reais /api/cinematic-core/v7 e /v8 e substitui fetch por um simulador:
 * Supabase (auth + livro-razão em memória) e OpenAI (captura o formulário enviado).
 * Qualquer chamada a outro host faz o teste falhar.
 *   node tests/cinematic-core-integration.cjs */
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process"), { pathToFileURL } = require("url");
const ROOT = path.resolve(__dirname, "..");
const CORE = path.join(ROOT, "nexora-cinematic-core");
const E_ROOT = require(path.join(ROOT, "studio-engine.js")); // motor da raiz (divergente): usado só como controle
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else fail++; console.log((cond ? "  ✔ " : "  ✘ ") + name + (!cond && extra ? " — " + extra : "")); };
const UUID = "11111111-2222-4333-8444-555555555555";
const PNG64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
const SB = "https://sb.integracao.invalid", ENV_OK = { CREATIVE_STUDIO_ENABLED: "1", STUDIO_USD_BUDGET: "2", STUDIO_USD_PER_RUN: "0.5", OPENAI_API_KEY: "chave-de-teste-simulada", SUPABASE_URL: SB, SUPABASE_ANON_KEY: "anon-simulada", SUPABASE_SERVICE_ROLE_KEY: "service-simulada" };

// ── simulador de rede ─────────────────────────────────────────────
let calls = [], openaiForms = [];
const ledger = [];
const realFetch = globalThis.fetch;
function installFetch() {
  calls = []; openaiForms = []; ledger.length = 0;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url); calls.push({ url: u, method: init.method || "GET" });
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
    if (u.startsWith(SB + "/auth/v1/user")) return json({ id: UUID });
    if (u.startsWith(SB + "/rest/v1/nx_studio_ledger")) {
      if (!init.method || init.method === "GET") return json(ledger.slice());
      if (init.method === "POST") { const row = { id: ledger.length + 1, ...JSON.parse(init.body) }; ledger.push(row); return json([row], 201); }
      if (init.method === "PATCH") { const id = Number(new URL(u).searchParams.get("id").replace("eq.", "")); const row = ledger.find((x) => x.id === id); if (row) Object.assign(row, JSON.parse(init.body)); return json({}, 200); }
      if (init.method === "DELETE") { const id = Number(new URL(u).searchParams.get("id").replace("eq.", "")); const i = ledger.findIndex((x) => x.id === id); if (i >= 0) ledger.splice(i, 1); return json({}, 200); }
      return json({}, 200);
    }
    if (u === "https://api.openai.com/v1/images/edits") {
      openaiForms.push(init.body); // FormData capturado
      return json({ data: [{ b64_json: PNG64 }] });
    }
    throw new Error("CHAMADA DE REDE NÃO SIMULADA: " + init.method + " " + u);
  };
}
const restoreFetch = () => { globalThis.fetch = realFetch; };
const field = (form, name) => (form && form.get ? form.get(name) : undefined);

// ── rotas reais ───────────────────────────────────────────────────
async function load(route) { return import(pathToFileURL(path.join(ROOT, "functions", "api", "cinematic-core", route + ".js")).href); }
function req(body, headers = {}) {
  return new Request("https://nexora.invalid/api/cinematic-core/x", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer token-simulado", "x-nx-intent": "user", ...headers }, body: JSON.stringify(body) });
}
const golden = (f) => fs.readFileSync(path.join(CORE, "golden", f), "utf8");
const adBody = (o) => ({ action: "ad", stepKey: "ads-it-" + Math.random().toString(16).slice(2, 10), runId: "run-it-1", fmt: "9:16", style: "solido", paletteSeed: 0, directionIds: [], audience: "", platform: "TikTok", history: [], refDataUrl: "data:image/png;base64," + PNG64, productName: "Produto de teste", benefits: ["Benefício de teste"], ctaType: "link_bio", ctaText: "Clique no link da bio", ...o });

async function main() {
  console.log("\n[1] Rotas exclusivas reexportam os handlers do núcleo (identidade de função)");
  const r7 = await load("v7"), r8 = await load("v8");
  const c7 = await import(pathToFileURL(path.join(CORE, "v7/functions/api/creative-studio.js")).href);
  const c8 = await import(pathToFileURL(path.join(CORE, "v8/functions/api/creative-studio.js")).href);
  ok("/api/cinematic-core/v7 → núcleo V7", r7.onRequestPost === c7.onRequestPost && r7.onRequestOptions === c7.onRequestOptions);
  ok("/api/cinematic-core/v8 → núcleo V8", r8.onRequestPost === c8.onRequestPost && r8.onRequestOptions === c8.onRequestOptions);
  ok("V7 e V8 são handlers distintos (sem mistura)", c7.onRequestPost !== c8.onRequestPost);
  const routeSrc = fs.readFileSync(path.join(ROOT, "functions/api/cinematic-core/v8.js"), "utf8") + fs.readFileSync(path.join(ROOT, "functions/api/cinematic-core/v7.js"), "utf8");
  ok("rotas não contêm lógica própria nem importam o motor da raiz", !/studio-engine|adPlatePrompt|fetch\(/.test(routeSrc));

  console.log("\n[2] Núcleo carrega o motor DA MESMA VERSÃO (não o da raiz)");
  const { pathToFileURL: _p } = require("url");
  const E8core = require(path.join(CORE, "v8", "studio-engine.js"));
  const b = { fmt: "9:16", style: "solido", directionIds: [], commandIds: ["GoldenHourRimLight", "AtmosphericDepthOfField", "LifestyleAspirational", "CommercialCampaignVogue"], sceneId: "praia-por-do-sol", poseId: "vestido-em-uso", paletteSeed: 0, niche: "moda praia biquíni", audience: "", platform: "TikTok", human: "adult" };
  const pCore = E8core.adPlatePrompt(b), pRaiz = E_ROOT.adPlatePrompt(b);
  ok("controle: motor da raiz (HEAD) DIVERGE do golden aprovado", pRaiz !== golden("v8-biquini-1.txt"), "a raiz deveria divergir");
  ok("motor do núcleo V8 = golden aprovado", pCore === golden("v8-biquini-1.txt"));

  console.log("\n[3] Geração real do fluxo (simulada): prompt e parâmetros chegam ao modelo");
  installFetch();
  try {
    const res = await r8.onRequestPost({ request: req(adBody({ niche: "moda praia biquíni", commandIds: ["GoldenHourRimLight", "AtmosphericDepthOfField", "LifestyleAspirational", "CommercialCampaignVogue"], sceneId: "praia-por-do-sol", poseId: "vestido-em-uso", human: "adult" })), env: ENV_OK });
    const j = await res.json();
    ok("V8 responde 200 com imagem", res.status === 200 && j.ok === true && typeof j.imageDataUrl === "string", "status " + res.status + " " + (j.code || ""));
    const form = openaiForms[0];
    ok("prompt enviado ao modelo = golden V8 (byte a byte)", field(form, "prompt") === golden("v8-biquini-1.txt"));
    ok("modelo = gpt-image-2.6-sunburst", field(form, "model") === "gpt-image-2.6-sunburst");
    ok("tamanho = 1024x1536 (9:16 aprovado)", field(form, "size") === "1024x1536");
    ok("n = 1", field(form, "n") === "1");
    ok("imagem de referência = foto do produto (arquivo image)", !!field(form, "image"));
    ok("cobrança registrada no livro-razão (reserva + liquidação)", ledger.length === 1 && ledger[0].status !== "reserved", JSON.stringify(ledger.map((x) => x.status)));
    ok("nenhuma chamada fora de Supabase/OpenAI", calls.every((c) => /sb\.integracao\.invalid|api\.openai\.com/.test(c.url)));
  } finally { restoreFetch(); }

  installFetch();
  try {
    const res7 = await r7.onRequestPost({ request: req(adBody({ niche: "perfume", commandIds: ["ChiaroscuroGlow", "LiquidGlassReflection", "SpecularHighlights", "EditorialStillLife", "HyperContrastWarmGlow"], sceneId: "titanio-escovado", poseId: "frontal-centrado", human: "none" })), env: ENV_OK });
    const j7 = await res7.json();
    ok("V7 responde 200 e usa o prompt V7 (golden)", res7.status === 200 && field(openaiForms[0], "prompt") === golden("v7-perfume-1.txt"), "status " + res7.status + " " + (j7.code || ""));
  } finally { restoreFetch(); }

  console.log("\n[4] Travas da rota (sem chamada paga quando bloqueada)");
  installFetch();
  try {
    const sem = await r8.onRequestPost({ request: req(adBody({ sceneId: "praia-por-do-sol", poseId: "vestido-em-uso" }), { "x-nx-intent": "" }), env: ENV_OK });
    ok("sem x-nx-intent: 412 e zero chamadas à OpenAI", sem.status === 412 && openaiForms.length === 0, "status " + sem.status);
    const off = await r8.onRequestPost({ request: req(adBody({ sceneId: "praia-por-do-sol", poseId: "vestido-em-uso" })), env: { ...ENV_OK, CREATIVE_STUDIO_ENABLED: "" } });
    ok("interruptor desligado: 403 e zero chamadas", off.status === 403 && openaiForms.length === 0);
    const semOrc = await r8.onRequestPost({ request: req(adBody({ sceneId: "praia-por-do-sol", poseId: "vestido-em-uso" })), env: { ...ENV_OK, STUDIO_USD_BUDGET: "" } });
    ok("orçamento não configurado: fail-closed (402), zero chamadas", semOrc.status === 402 && openaiForms.length === 0, "status " + semOrc.status);
    const cenInv = await r8.onRequestPost({ request: req(adBody({ sceneId: "cena-inexistente", poseId: "vestido-em-uso" })), env: ENV_OK });
    ok("cenário inválido bloqueado antes da cobrança", cenInv.status === 400 && openaiForms.length === 0, "status " + cenInv.status);
  } finally { restoreFetch(); }

  console.log("\n[5] Bloqueio público de arquivos internos (middleware central)");
  const mw = await import(pathToFileURL(path.join(ROOT, "functions", "_middleware.js")).href);
  const bloqueados = ["/nexora-cinematic-core/MANIFEST.json", "/nexora-cinematic-core/v8/studio-engine.js", "/nexora-cinematic-core/v8/functions/api/creative-studio.js", "/nexora-cinematic-core/references/v8/final-v8-biquini-1-1080x1920.png", "/NEXORA-CINEMATIC-CORE/MANIFEST.json", "/nexora-cinematic-core/%2e%2e/MANIFEST.json", "/studio-samples/prompts.txt", "/supabase/nx_studio_ledger.sql", "/tools/predeploy.cjs", "/tests/studio.cjs", "/referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md", "/v14/gold.cjs", "/hidden-prompt-engine.js", "/hidden-aida-engine.js", "/hidden-narration-engine.js", "/test-hidden-prompt.js", "/.git/config", "/%2Egit/config", "/.gitattributes", "/.gitignore", "/tests/..%2fstudio.cjs", "/api/../tests/studio.cjs", "//tests//studio.cjs"];
  const liberados = ["/studio", "/studio.html", "/studio-ui.js?v=14i", "/studio-engine.js?v=14h", "/index.html", "/api/cinematic-core/v8", "/api/creative-studio", "/tracks/veo-x.mp3"];
  ok("caminhos internos bloqueados (" + bloqueados.length + " casos, com travessia e codificação)", bloqueados.every((p) => mw.isBlockedPath(p)), bloqueados.filter((p) => !mw.isBlockedPath(p)).join(" "));
  ok("páginas e rotas públicas liberadas", liberados.every((p) => !mw.isBlockedPath(p)), liberados.filter((p) => mw.isBlockedPath(p)).join(" "));
  const rb = await mw.onRequest({ request: new Request("https://nexora.invalid/nexora-cinematic-core/MANIFEST.json"), next: async () => new Response("ESTATICO", { status: 200 }) });
  ok("resposta bloqueada: 404 + no-store", rb.status === 404 && /no-store/.test(rb.headers.get("cache-control") || ""));
  const seguiu = await mw.onRequest({ request: new Request("https://nexora.invalid/studio"), next: async () => new Response("ESTATICO", { status: 200 }) });
  ok("caminho público segue para o estático (context.next)", seguiu.status === 200);

  console.log("\n[6] Integridade do núcleo (testes externos)");
  const it = cp.spawnSync(process.execPath, [path.join(CORE, "test-integridade.cjs")], { encoding: "utf8" });
  ok("test-integridade.cjs = 0 reprovados", it.status === 0, (it.stdout.split("\n").filter((l) => l.startsWith("FAIL")).join("; ")));

  console.log("\n[7] UI: geração aponta para o núcleo, híbrido desligado, imagem pura");
  const ui = fs.readFileSync(path.join(ROOT, "studio-ui.js"), "utf8");
  ok("API da interface = rota do núcleo V8", /var API = "\/api\/cinematic-core\/v8";/.test(ui));
  ok("híbrido desligado (HYBRID_ENABLED = false)", /var HYBRID_ENABLED = false;/.test(ui));
  ok("composição pura (sem texto/CTA) ativa no núcleo", /var CORE_PURE = true;/.test(ui));
  ok("chamadas ao endpoint antigo removidas da interface", !/"\/api\/creative-studio"/.test(ui));

  console.log("\nRESULTADO: " + pass + " aprovados, " + fail + " reprovados");
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { restoreFetch(); console.error("ERRO: " + e.stack); process.exit(1); });
