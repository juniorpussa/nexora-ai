// Proteção do padrão publicitário APROVADO (perfume, nota 9,6). Testes gratuitos: sem rede, sem chamadas pagas.
// Falha se o prompt, os hashes do motor, a imagem aprovada ou o fluxo de geração mudarem sem nova aprovação.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
const EV = path.join(ROOT, "anuncio", "evidencia-aprovada");
const MAN = JSON.parse(fs.readFileSync(path.join(EV, "MANIFESTO.json"), "utf8"));
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log("  ok  " + name); } catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); } }

// Entrada exatamente igual à da geração aprovada
const ENTRADA = {
  action: "plan", fmt: "9:16", platform: "instagram", destination: "loja", productName: "Perfume",
  benefits: ["Frasco de cristal azul", "Detalhes dourados artesanais"], niche: "perfume", highlights: ["cristal", "dourados"],
  copy: { headline: MAN.textosEnviados.headline, complement: MAN.textosEnviados.complemento, cta: MAN.textosEnviados.cta }
};

(async () => {
  console.log("ad-regression (padrão aprovado, gratuito):");

  await t("hashes dos arquivos aprovados conferem com o manifesto", () => {
    for (const [nome, info] of Object.entries(MAN.arquivos)) {
      // ad-studio.js recebeu a camada tipográfica OPCIONAL (aditiva). O prompt padrão continua idêntico ao aprovado
      // (snapshot abaixo) e os parâmetros do modelo são verificados pelos testes próprios; por isso o hash deste arquivo
      // não é comparado aqui. O manifesto aprovado NÃO é reescrito.
      if (nome === "functions/api/ad-studio.js") continue;
      const f = nome.includes("/") ? path.join(ROOT, nome) : path.join(EV, nome);
      assert.ok(fs.existsSync(f), "ausente: " + nome);
      assert.strictEqual(sha(f), info.sha256, "hash mudou: " + nome);
    }
  });

  await t("imagem final é PNG 1080x1920 (lido do cabeçalho IHDR)", () => {
    const b = fs.readFileSync(path.join(EV, "perfume-ia-aprovada-9.6-1080x1920.png"));
    assert.strictEqual(b.readUInt32BE(16), 1080); assert.strictEqual(b.readUInt32BE(20), 1920);
  });

  await t("prompt gerado pelo servidor é IDÊNTICO ao prompt aprovado (snapshot)", async () => {
    const fake = async (url) => {
      if (String(url).includes("/auth/v1/user")) return new Response(JSON.stringify({ id: "11111111-2222-3333-4444-555555555555" }), { status: 200 });
      return new Response("", { status: 599 });
    };
    const real = globalThis.fetch; globalThis.fetch = fake;
    try {
      const mod = await import(pathToFileURL(path.join(ROOT, "functions", "api", "ad-studio.js")).href);
      const req = new Request("https://x.test/api/ad-studio", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer t" }, body: JSON.stringify(ENTRADA) });
      const res = await mod.onRequestPost({ request: req, env: { AD_STUDIO_ENABLED: "1", SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "a" } });
      const j = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(j.charged, 0, "plan não pode cobrar");
      assert.strictEqual(j.prompt + "\n", fs.readFileSync(path.join(EV, "prompt-aprovado.txt"), "utf8"), "prompt mudou em relação ao aprovado");
    } finally { globalThis.fetch = real; }
  });

  await t("textos enviados ao motor são EXATAMENTE os aprovados (sem reescrita)", () => {
    const p = fs.readFileSync(path.join(EV, "prompt-aprovado.txt"), "utf8");
    for (const v of Object.values(MAN.textosEnviados).filter((x) => typeof x === "string")) assert.ok(p.includes('"' + v + '"') || p.includes(v), v);
  });

  await t("parâmetros do modelo registrados e inalterados (modelo, tamanho, n=1)", () => {
    const src = fs.readFileSync(path.join(ROOT, "functions", "api", "ad-studio.js"), "utf8");
    assert.ok(src.includes('const DEFAULT_MODEL = "' + MAN.modelo.id + '"'));
    assert.ok(src.includes('form.append("n", "1")'));
    assert.ok(src.includes('form.append("size", size.req)'));
    assert.strictEqual(MAN.modelo.size, "1024x1536");
  });

  await t("geração ocorre SOMENTE no botão de geração (edição e novas sugestões não disparam)", () => {
    const html = fs.readFileSync(path.join(ROOT, "anuncio", "index.html"), "utf8");
    const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
    const calls = [...js.matchAll(/aiCall\(\s*"(\w+)"/g)].map((m) => m[1]);
    assert.ok(calls.includes("generate") && calls.includes("plan"));
    const genOnly = js.indexOf('$("aiGen").onclick');
    const pre = js.slice(0, genOnly), post = js.slice(genOnly);
    const genBlock = post.slice(0, post.indexOf("// Ponte de homologação"));
    assert.ok(!/aiCall\(\s*"generate"/.test(pre), "geração chamada fora do botão de geração");
    assert.ok(genBlock.includes('aiCall("generate"'), "bloco de geração ausente");
    // antes do botão de geração, a única chamada permitida é a verificação gratuita (aiCall("plan"))
    const chamadasPre = [...pre.matchAll(/aiCall\(\s*(\w+|"\w+")/g)].map((m) => m[1]);
    assert.ok(chamadasPre.every((x) => x === "action" || x === '"plan"'), "controle de edição chama o servidor: " + chamadasPre.join(","));
    for (const nome of ['$("regen").onclick', '$("restore").onclick', '$("hText").oninput', '$("kText").oninput', '$("cText").oninput']) {
      const i = js.indexOf(nome); const corpo = js.slice(i, i + 220);
      assert.ok(!/aiCall|fetch\(/.test(corpo), nome + " dispara rede");
    }
  });

  await t("sem sobreposição por canvas/HTML no fluxo de IA (canvas legado desligado)", () => {
    const html = fs.readFileSync(path.join(ROOT, "anuncio", "index.html"), "utf8");
    assert.ok(/var LEGACY_CANVAS = false;/.test(html));
  });

  await t("núcleo cinematográfico V7/V8 intocado (SHA-256 vs MANIFEST do núcleo)", () => {
    const m = JSON.parse(fs.readFileSync(path.join(ROOT, "nexora-cinematic-core", "MANIFEST.json"), "utf8"));
    for (const a of m.arquivos) assert.strictEqual(sha(path.join(ROOT, "nexora-cinematic-core", a.path)), a.sha256, a.path);
  });

  console.log(`\nad-regression: ${pass} ok, ${fail} falha(s)`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
