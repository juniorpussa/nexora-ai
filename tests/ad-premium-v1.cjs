// Proteção da referência oficial NEXORA-PREMIUM-TYPOGRAPHY-V1 (gratuito, sem rede, sem geração).
// Falha se a imagem, os insumos, os hashes registrados ou o prompt reconstruído pelo servidor mudarem.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
const EV = path.join(ROOT, "anuncio", "evidencia-aprovada", "premium-typography-v1");
const MAN = JSON.parse(fs.readFileSync(path.join(EV, "MANIFESTO.json"), "utf8"));
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log("  ok  " + name); } catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); } }

(async () => {
  console.log("ad-premium-v1 (referência oficial, gratuito):");

  await t("todos os arquivos registrados existem e conferem o SHA-256 do manifesto", () => {
    for (const [nome, info] of Object.entries(MAN.arquivos)) {
      const f = path.join(EV, nome);
      assert.ok(fs.existsSync(f), "ausente: " + nome);
      assert.strictEqual(sha(f), info.sha256, "hash mudou: " + nome);
    }
  });

  await t("imagem oficial é PNG 1080x1920 RGB (lido do IHDR)", () => {
    const b = fs.readFileSync(path.join(EV, "NEXORA-PREMIUM-TYPOGRAPHY-V1.png"));
    assert.strictEqual(b.slice(1, 4).toString("ascii"), "PNG");
    assert.strictEqual(b.readUInt32BE(16), 1080); assert.strictEqual(b.readUInt32BE(20), 1920);
    assert.strictEqual(b[25], 2, "não é RGB de 8 bits (tipo de cor 2)");
  });

  await t("saída bruta do modelo é 1024x1536 (lido do IHDR)", () => {
    const b = fs.readFileSync(path.join(EV, "bruta-1024x1536.png"));
    assert.strictEqual(b.readUInt32BE(16), 1024); assert.strictEqual(b.readUInt32BE(20), 1536);
  });

  await t("metodologia registrada: modelo, endpoint, textos, tipografia, custo e teto", () => {
    const m = MAN.metodologia;
    assert.strictEqual(m.modelo.split(" ")[0], "gpt-image-2.6-sunburst");
    assert.strictEqual(m.textos.headline, "PRESENÇA QUE DESPERTA DESEJO");
    assert.strictEqual(m.textos.cta, "Garanta o seu agora");
    assert.strictEqual(m.direcaoTipografica.acabamento.split(" ")[0], "dourado");
    assert.strictEqual(m.custoRealUsd, 0.050248);
    assert.ok(/0,50/.test(m.teto));
  });

  await t("prompt reconstruído pelo servidor é IDÊNTICO ao prompt aprovado (snapshot)", async () => {
    const H = await import(pathToFileURL(path.join(ROOT, "functions", "api", "ad-studio.js")).href);
    const real = globalThis.fetch;
    globalThis.fetch = async (url) => String(url).includes("/auth/v1/user") ? new Response(JSON.stringify({ id: "11111111-2222-3333-4444-555555555555" }), { status: 200 }) : new Response("", { status: 599 });
    try {
      const body = {
        action: "plan", fmt: "9:16", platform: "instagram", destination: "loja",
        productName: "Perfume", benefits: ["Frasco de cristal azul", "Detalhes dourados artesanais"], niche: "perfume",
        highlights: ["presença", "desejo"],
        copy: { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Frasco de cristal azul, pensado para quem repara nos detalhes.", cta: "Garanta o seu agora" },
        typography: { typeface: "t02", finish: "f02", direction: "d01" }
      };
      const res = await H.onRequestPost({ request: new Request("https://x.test/api/ad-studio", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer t" }, body: JSON.stringify(body) }), env: { AD_STUDIO_ENABLED: "1", SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "a" } });
      const j = await res.json();
      assert.strictEqual(res.status, 200); assert.strictEqual(j.charged, 0);
      assert.strictEqual(j.prompt, fs.readFileSync(path.join(EV, "prompt-aprovado.txt"), "utf8").replace(/\n$/, ""), "prompt mudou em relação ao aprovado");
    } finally { globalThis.fetch = real; }
  });

  await t("resultado do OCR local registrado (INCONCLUSIVO no título; não é aprovação automática)", () => {
    const r = JSON.parse(fs.readFileSync(path.join(EV, "ocr-resultado-local.json"), "utf8"));
    assert.strictEqual(r.resultado, "INCONCLUSIVO");
    assert.strictEqual(r.detalhes.headline.status, "inconclusivo");
  });

  console.log(`\nad-premium-v1: ${pass} ok, ${fail} falha(s)`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
