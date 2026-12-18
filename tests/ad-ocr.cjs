// Testes gratuitos do validador OCR (tools/ocr-validate.cjs) com leituras SIMULADAS. Sem OCR real, sem rede, sem IA paga.
const assert = require("assert");
const path = require("path");
const { compareTexts } = require(path.join(__dirname, "..", "tools", "ocr-validate.cjs"));

let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("  ok  " + name); } catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); } }

const ESP = { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Frasco de cristal azul, pensado para quem repara nos detalhes.", cta: "Garanta o seu agora" };

console.log("ad-ocr (validação de texto renderizado, simulado):");

t("leitura perfeita → APROVADO_OCR", () => {
  const r = compareTexts(ESP, "PRESENÇA QUE DESPERTA DESEJO\nFrasco de cristal azul, pensado para quem repara nos detalhes.\nGaranta o seu agora");
  assert.strictEqual(r.resultado, "APROVADO_OCR"); assert.strictEqual(r.issues.length, 0);
});

t("sem acentos e em caixa diferente ainda conta como lido", () => {
  const r = compareTexts(ESP, "presenca que desperta desejo frasco de cristal azul pensado para quem repara nos detalhes garanta o seu agora");
  assert.strictEqual(r.resultado, "APROVADO_OCR");
});

t("palavra colada ao vizinho (borda do botão) não gera falso negativo", () => {
  const r = compareTexts(ESP, "PRESENÇA QUE DESPERTA DESEJO frasco de cristal azul pensado para quem repara nos detalhes eugaranta o seu agora");
  assert.strictEqual(r.detalhes.cta.status, "ok");
});

t("palavra realmente trocada no complemento → DIVERGENCIA", () => {
  const r = compareTexts(ESP, "PRESENÇA QUE DESPERTA DESEJO frasco de vidro azul pensado para quem repara nos detalhes garanta o seu agora");
  assert.strictEqual(r.resultado, "DIVERGENCIA");
  assert.strictEqual(r.detalhes.complement.status, "divergente");
});

t("palavra ausente no CTA → DIVERGENCIA com o nome da palavra", () => {
  const r = compareTexts(ESP, "PRESENÇA QUE DESPERTA DESEJO frasco de cristal azul pensado para quem repara nos detalhes o seu agora");
  assert.strictEqual(r.resultado, "DIVERGENCIA");
  assert.ok(r.issues.some((i) => i.campo === "cta" && i.palavras.includes("garanta")));
});

t("OCR que não lê o título (texto estilizado) → INCONCLUSIVO, NUNCA aprovado", () => {
  const r = compareTexts(ESP, "presen ca qt ff i 4 tn go or sns frasco de cristal azul pensado para quem repara nos detalhes garanta o seu agora");
  assert.strictEqual(r.detalhes.headline.status, "inconclusivo");
  assert.strictEqual(r.resultado, "INCONCLUSIVO");
  assert.strictEqual(r.ok, false);
});

t("divergência tem prioridade sobre inconclusivo", () => {
  const r = compareTexts(ESP, "xx yy zz frasco de vidro azul pensado para quem repara nos detalhes garanta o seu agora");
  assert.strictEqual(r.resultado, "DIVERGENCIA");
});

t("campo vazio (desativado) não reprova", () => {
  const r = compareTexts({ headline: "", complement: "", cta: "Garanta o seu agora" }, "garanta o seu agora");
  assert.strictEqual(r.resultado, "APROVADO_OCR");
});

t("validador não faz rede nem chamada paga", () => {
  const src = require("fs").readFileSync(path.join(__dirname, "..", "tools", "ocr-validate.cjs"), "utf8");
  assert.ok(!/fetch\(|https?:\/\/(api\.|openrouter|api\.openai)/i.test(src.replace(/\/\/.*$/gm, "")), "rede ou API no validador");
});

console.log(`\nad-ocr: ${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
