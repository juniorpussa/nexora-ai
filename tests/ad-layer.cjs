// Testes do motor de composição publicitária (NEXORA ADVERTISING DESIGN ENGINE V1.0). Sem rede, sem IA paga.
const assert = require("assert");
const path = require("path");
const A = require(path.join(__dirname, "..", "anuncio", "nx-ad-engine.js"));

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log("  ok  " + name); }
  catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); }
}

const PRODUTO = { productName: "Perfume Teste", benefits: ["Frasco de cristal azul", "Detalhes dourados artesanais"], niche: "perfume", audience: "" };
const SEM_DADOS = { productName: "Relógio", benefits: [], niche: "relogio", audience: "" };

t("formatos 9:16 1080x1920 e demais tamanhos", () => {
  assert.deepStrictEqual([A.sizeFor("9:16").w, A.sizeFor("9:16").h], [1080, 1920]);
  assert.deepStrictEqual([A.sizeFor("4:5").w, A.sizeFor("4:5").h], [1080, 1350]);
  assert.deepStrictEqual([A.sizeFor("1:1").w, A.sizeFor("1:1").h], [1080, 1080]);
  assert.deepStrictEqual([A.sizeFor("16:9").w, A.sizeFor("16:9").h], [1280, 720]);
});

t("sugestões são marcadas como SUGERIDO PELA IA", () => {
  const s = A.createState(PRODUTO, {});
  assert.strictEqual(s.suggestions.sugeridoPelaIA, true);
  assert.ok(s.layers.headline.text.length > 0);
});

t("nenhuma sugestão contém expressão proibida (falsa escassez, promoção, cura etc.)", () => {
  for (let seed = 0; seed < 9; seed++) {
    for (const plat of A.PLATFORMS) {
      const s = A.createState(PRODUTO, { seed, platform: plat, style: "editorial" });
      ["headline", "complement", "cta"].forEach(k => {
        assert.deepStrictEqual(A.bannedHits(s.layers[k].text), [], `${k}/${plat}/${seed}: ${s.layers[k].text}`);
      });
    }
  }
});

t("alegação 'artesanal' é aceita quando está nos dados do produto e bloqueada quando não está", () => {
  assert.deepStrictEqual(A.unsupportedClaims("Detalhes artesanais", PRODUTO), []);
  assert.ok(A.unsupportedClaims("Feito à mão com exclusividade", SEM_DADOS).length >= 1);
});

t("texto com falsa escassez é reprovado na checagem de qualidade", () => {
  let s = A.createState(PRODUTO, {});
  s = A.editLayer(s, "headline", { text: "Últimas unidades, não perca!" });
  const probs = A.qualityIssues(s, PRODUTO);
  assert.ok(probs.some(p => p.layer === "headline" && p.type === "proibido"));
});

t("WhatsApp sem número informado é reprovado (nunca usar número de referência)", () => {
  let s = A.createState(PRODUTO, {});
  s = A.editLayer(s, "whatsapp", { enabled: true, number: "" });
  assert.ok(A.qualityIssues(s, PRODUTO).some(p => p.layer === "whatsapp" && p.type === "cta_incompativel"));
});

t("WhatsApp com número do cliente passa", () => {
  let s = A.createState(PRODUTO, {});
  s = A.editLayer(s, "whatsapp", { enabled: true, number: "5511988887777" });
  assert.ok(!A.qualityIssues(s, PRODUTO).some(p => p.layer === "whatsapp"));
});

t("sacolinha só no modo TikTok Shop", () => {
  let s = A.createState(PRODUTO, { platform: "instagram" });
  s = A.editLayer(s, "cta", { kind: "tiktok_shop", text: "Clique na sacolinha aqui embaixo" });
  assert.ok(A.qualityIssues(s, PRODUTO).some(p => p.type === "cta_incompativel"));
});

t("benefício do complemento fora dos dados do produto é sinalizado", () => {
  let s = A.createState(PRODUTO, {});
  s = A.editLayer(s, "complement", { text: "Pele macia · Feito para durar" });
  assert.ok(A.qualityIssues(s, PRODUTO).some(p => p.type === "beneficio_nao_informado"));
});

t("edição manual é preservada ao regenerar sugestões", () => {
  let s = A.createState(PRODUTO, {});
  s = A.editLayer(s, "headline", { text: "Meu título escrito à mão" });
  const r = A.regenerateSuggestions(s, 5);
  assert.strictEqual(r.layers.headline.text, "Meu título escrito à mão");
  assert.strictEqual(r.layers.headline.edited, true);
  assert.notStrictEqual(r.layers.cta.text, undefined);
});

t("regenerar sem edição troca o título", () => {
  const s = A.createState(PRODUTO, { seed: 0 });
  const r = A.regenerateSuggestions(s, 1);
  assert.notStrictEqual(r.layers.headline.text, s.layers.headline.text);
});

t("restaurar originais descarta edições de texto e mantém WhatsApp/marca", () => {
  let s = A.createState(PRODUTO, {});
  s = A.editLayer(s, "headline", { text: "Editado" });
  s = A.editLayer(s, "brand", { name: "Marca X", enabled: true });
  const r = A.restoreSuggestions(s);
  assert.notStrictEqual(r.layers.headline.text, "Editado");
  assert.strictEqual(r.layers.headline.edited, false);
  assert.strictEqual(r.layers.brand.name, "Marca X");
});

t("desfazer e refazer", () => {
  const h = A.History("a");
  h.push("b"); h.push("c");
  assert.strictEqual(h.undo(), "b");
  assert.strictEqual(h.undo(), "a");
  assert.strictEqual(h.redo(), "b");
  assert.strictEqual(h.canRedo(), true);
  h.push("z");
  assert.strictEqual(h.canRedo(), false);
});

t("edição é não destrutiva: estado anterior permanece intacto", () => {
  const s = A.createState(PRODUTO, {});
  const antes = JSON.stringify(s);
  A.editLayer(s, "headline", { text: "Outro" });
  assert.strictEqual(JSON.stringify(s), antes);
});

t("camada inexistente é recusada", () => {
  const s = A.createState(PRODUTO, {});
  assert.throws(() => A.editLayer(s, "inexistente", { text: "x" }), /CAMADA_INVALIDA/);
});

t("módulo não usa rede nem fontes externas", () => {
  const src = require("fs").readFileSync(path.join(__dirname, "..", "anuncio", "nx-ad-engine.js"), "utf8");
  assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(src));
});

console.log(`\nad-layer: ${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
