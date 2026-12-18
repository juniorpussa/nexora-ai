// Testes gratuitos da direção tipográfica do título (anuncio/typo-library.js + functions/api/ad-studio.js).
// Sem rede real (fetch simulado), sem chamadas pagas.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log("  ok  " + name); } catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); } }

const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  if (String(url).includes("/auth/v1/user")) return new Response(JSON.stringify({ id: "11111111-2222-3333-4444-555555555555" }), { status: 200 });
  return new Response("", { status: 599 });
};

const ENV = { AD_STUDIO_ENABLED: "1", SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "a" };
const BASE = { action: "plan", fmt: "9:16", platform: "instagram", destination: "loja", productName: "Perfume",
  benefits: ["Frasco de cristal azul", "Detalhes dourados artesanais"], niche: "perfume", highlights: ["cristal", "dourados"],
  copy: { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Frasco de cristal azul, pensado para quem repara nos detalhes.", cta: "Garanta o seu agora" } };

(async () => {
  const L = await import(pathToFileURL(path.join(ROOT, "anuncio", "typo-library.js")).href);
  const H = await import(pathToFileURL(path.join(ROOT, "functions", "api", "ad-studio.js")).href);
  const plan = async (body) => {
    const res = await H.onRequestPost({ request: new Request("https://x.test/api/ad-studio", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer t" }, body: JSON.stringify(body) }), env: ENV });
    return { status: res.status, j: await res.json() };
  };
  console.log("ad-typo (direção tipográfica, gratuito):");

  await t("contagens: 50 tipografias, 30 acabamentos, 20 direções, 100 estruturas", () => {
    assert.strictEqual(L.TYPEFACES.length, 50); assert.strictEqual(L.FINISHES.length, 30);
    assert.strictEqual(L.DIRECTIONS.length, 20); assert.strictEqual(L.STRUCTURES.length, 100);
  });

  await t("ids únicos em tipografias, acabamentos, direções e estruturas", () => {
    for (const lista of [L.TYPEFACES, L.FINISHES, L.DIRECTIONS, L.STRUCTURES]) {
      const ids = lista.map((x) => x.id); assert.strictEqual(new Set(ids).size, ids.length);
    }
    const textos = L.STRUCTURES.map((s) => s.texto); assert.strictEqual(new Set(textos).size, 100, "estruturas repetidas");
  });

  await t("cada estrutura tem até 8 palavras e passa pela MESMA validação do servidor", async () => {
    for (const s of L.STRUCTURES) {
      assert.ok(s.texto.split(" ").length <= 8, s.id);
      const { status, j } = await plan({ ...BASE, copy: { ...BASE.copy, headline: s.texto } });
      assert.strictEqual(status, 200, s.id + " " + JSON.stringify(j.validation && j.validation.issues));
      assert.ok(j.validation.ok, s.id + " reprovada: " + JSON.stringify(j.validation.issues));
    }
  });

  await t("toda categoria tem ao menos uma direção", () => {
    for (const c of ["moda", "perfume", "acessorio", "eletronico", "ferramenta", "beleza", "decoracao", "alimento", "generico"]) {
      assert.ok(L.directionsFor(c).length >= 1, c);
    }
  });

  await t("alternância: nenhuma tipografia, acabamento, direção ou título repete nas últimas 5 rodadas", () => {
    let hist = [];
    for (let i = 0; i < 40; i++) {
      const sel = L.pickTypography({ category: "perfume", history: hist, seed: i * 7 + 3 });
      const recent = hist.slice(-5);
      assert.ok(!recent.some((h) => h.typeface === sel.typeface), "tipografia repetida na rodada " + i);
      assert.ok(!recent.some((h) => h.finish === sel.finish), "acabamento repetido na rodada " + i);
      assert.ok(!recent.some((h) => h.direction === sel.direction), "direção repetida na rodada " + i);
      assert.ok(!recent.some((h) => h.headline === sel.headline), "título repetido na rodada " + i);
      assert.ok(L.validateSelection(sel), "seleção inválida na rodada " + i);
      hist.push(sel);
    }
  });

  await t("sugestões consecutivas nunca repetem a tipografia anterior", () => {
    let hist = [];
    for (let i = 0; i < 30; i++) {
      const sel = L.pickTypography({ category: "moda", history: hist, seed: i });
      if (hist.length) assert.notStrictEqual(sel.typeface, hist[hist.length - 1].typeface);
      hist.push(sel);
    }
  });

  await t("id de tipografia/acabamento/direção inexistente é recusado pela biblioteca", () => {
    assert.strictEqual(L.validateSelection({ typeface: "t99", finish: "f01", direction: "d01" }), false);
    assert.strictEqual(L.validateSelection({ typeface: "t01", finish: "f99", direction: "d01" }), false);
    assert.strictEqual(L.validateSelection({ typeface: "t01", finish: "f01", direction: "d99" }), false);
  });

  await t("servidor recusa tipografia inexistente com 400 TIPOGRAFIA_INVALIDA (antes de qualquer cobrança)", async () => {
    const { status, j } = await plan({ ...BASE, typography: { typeface: "t99", finish: "f01", direction: "d01" } });
    assert.strictEqual(status, 400); assert.strictEqual(j.code, "TIPOGRAFIA_INVALIDA"); assert.strictEqual(j.charged, 0);
  });

  await t("com tipografia escolhida: prompt inclui família, acabamento e metálico 3D nas palavras de destaque", async () => {
    const { status, j } = await plan({ ...BASE, typography: { typeface: "t02", finish: "f02", direction: "d01" } });
    assert.strictEqual(status, 200);
    assert.ok(j.prompt.includes("HEADLINE TYPOGRAPHY"), "bloco tipográfico ausente");
    assert.ok(j.prompt.includes("Bodoni"), "família ausente");
    assert.ok(j.prompt.includes("dourado metálico tridimensional"), "acabamento ausente");
    assert.ok(j.prompt.includes('"cristal"') && j.prompt.includes("three-dimensional metallic"), "destaque 3D ausente");
    assert.strictEqual(j.typography.typeface, "Bodoni");
    assert.strictEqual(j.charged, 0);
  });

  await t("título é transmitido EXATAMENTE ao motor (sem reescrita), no bloco TEXT", async () => {
    const { j } = await plan({ ...BASE, typography: { typeface: "t02", finish: "f02", direction: "d01" } });
    assert.ok(j.prompt.includes('HEADLINE (largest, premium advertising typography): "PRESENÇA QUE DESPERTA DESEJO"'));
    assert.ok(j.prompt.includes('SUPPORTING TEXT (smaller, elegant, integrated): "Frasco de cristal azul, pensado para quem repara nos detalhes."'));
    assert.ok(j.prompt.includes('CALL TO ACTION (premium button with depth, light and a fine border): "Garanta o seu agora"'));
    assert.deepStrictEqual(j.validation.texts, { headline: BASE.copy.headline, complement: BASE.copy.complement, cta: BASE.copy.cta });
  });

  await t("edição: texto editado pelo cliente aparece exatamente como digitado (sem alterar complemento/CTA)", async () => {
    const edit = { headline: "ESSÊNCIA QUE CHAMA ATENÇÃO", complement: "Notas frescas para o dia a dia.", cta: "Quero o meu" };
    const { j } = await plan({ ...BASE, copy: edit, typography: { typeface: "t15", finish: "f13", direction: "d07" } });
    assert.ok(j.prompt.includes('"ESSÊNCIA QUE CHAMA ATENÇÃO"'));
    assert.ok(j.prompt.includes('"Notas frescas para o dia a dia."'));
    assert.ok(j.prompt.includes('"Quero o meu"'));
  });

  await t("sem tipografia escolhida: prompt NÃO recebe o bloco tipográfico (padrão aprovado intacto)", async () => {
    const { j } = await plan(BASE);
    assert.ok(!j.prompt.includes("HEADLINE TYPOGRAPHY"));
    assert.strictEqual(j.typography, null);
  });

  await t("biblioteca não faz chamadas de rede e não contém alegações proibidas nas estruturas", () => {
    const src = fs.readFileSync(path.join(ROOT, "anuncio", "typo-library.js"), "utf8");
    assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(src), "rede na biblioteca");
    const proibidas = /desconto|promo|oferta|garantido|carrinho|sacolinha|premium|exclusiv|artesan|original|importad|\bcura\b|milagr/i;
    for (const s of L.STRUCTURES) assert.ok(!proibidas.test(s.texto), s.id + " contém termo proibido");
  });

  globalThis.fetch = realFetch;
  console.log(`\nad-typo: ${pass} ok, ${fail} falha(s)`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { globalThis.fetch = realFetch; console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
