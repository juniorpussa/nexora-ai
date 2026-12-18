// Testes do motor de composição publicitária (NEXORA ADVERTISING DESIGN ENGINE V1.0). Sem rede, sem IA paga.
const assert = require("assert");
const path = require("path");
const fs = require("fs");
const A = require(path.join(__dirname, "..", "anuncio", "nx-ad-engine.js"));

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log("  ok  " + name); }
  catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); }
}

const PERFUME = { productName: "Perfume", benefits: ["Frasco de cristal azul", "Detalhes dourados artesanais"], niche: "perfume", audience: "" };
const RELOGIO = { productName: "Relógio", benefits: ["Aço inoxidável preto", "Cronógrafo esportivo"], niche: "relógio", audience: "" };
const BIQUINI = { productName: "Biquíni", benefits: ["Duas peças rosa", "Modelo triangular"], niche: "moda praia", audience: "" };
const SEM_DADOS = { productName: "Item", benefits: [], niche: "", audience: "" };

t("formatos preservam resoluções do Creative Studio", () => {
  assert.deepStrictEqual([A.sizeFor("9:16").w, A.sizeFor("9:16").h], [1080, 1920]);
  assert.deepStrictEqual([A.sizeFor("4:5").w, A.sizeFor("4:5").h], [1080, 1350]);
  assert.deepStrictEqual([A.sizeFor("1:1").w, A.sizeFor("1:1").h], [1080, 1080]);
  assert.deepStrictEqual([A.sizeFor("16:9").w, A.sizeFor("16:9").h], [1280, 720]);
});

t("categoria detectada pelos dados do produto (universal, sem lista fixa por produto)", () => {
  assert.strictEqual(A.categoryOf(PERFUME), "perfume");
  assert.strictEqual(A.categoryOf(RELOGIO), "acessorio");
  assert.strictEqual(A.categoryOf(BIQUINI), "moda");
  assert.strictEqual(A.categoryOf({ productName: "Fone bluetooth", benefits: [], niche: "" }), "eletronico");
  assert.strictEqual(A.categoryOf({ productName: "Furadeira", benefits: [], niche: "" }), "ferramenta");
  assert.strictEqual(A.categoryOf(SEM_DADOS), "generico");
});

t("três sugestões independentes: estruturas e abordagens diferentes", () => {
  const g = A.generateSets(BIQUINI, { platform: "instagram" });
  assert.strictEqual(g.sets.length, 3);
  const structs = new Set(g.sets.map(s => s.structure));
  const approaches = new Set(g.sets.map(s => s.approach));
  assert.ok(structs.size >= 2, "estruturas iguais: " + [...structs]);
  assert.ok(approaches.size >= 2, "abordagens iguais");
  const heads = new Set(g.sets.map(s => s.headline.text));
  assert.strictEqual(heads.size, 3, "headlines repetidas no mesmo conjunto");
});

t("sugestões marcadas como SUGERIDO PELA IA e sem expressões proibidas (todos os bancos)", () => {
  for (const p of [PERFUME, RELOGIO, BIQUINI, SEM_DADOS]) {
    for (const plat of A.PLATFORMS) {
      const g = A.generateSets(p, { platform: plat, whatsapp: "5511988887777" });
      g.sets.forEach(s => {
        assert.strictEqual(s.sugeridoPelaIA, true);
        [s.headline.text, s.complement.text, s.cta.text].forEach(txt => assert.deepStrictEqual(A.bannedHits(txt), [], txt));
      });
    }
  }
});

t("headlines de todos os bancos têm no máximo 8 palavras", () => {
  const g = A.generateSets(BIQUINI, { platform: "instagram" });
  for (let round = 0; round < 6; round++) {
    const x = A.generateSets(BIQUINI, { platform: "instagram", history: round ? g.history : undefined });
    x.sets.forEach(s => assert.ok(s.headline.text.split(" ").length <= 8, s.headline.text));
  }
});

t("anti-repetição: rodadas seguintes alternam textos (conjunto diferente da rodada anterior)", () => {
  let hist = undefined; const rounds = [];
  for (let r = 0; r < 4; r++) {
    const g = A.generateSets(PERFUME, { platform: "instagram", history: hist });
    rounds.push(g.sets.map(s => s.headline.text).join("|"));
    hist = g.history;
  }
  const unique = new Set(rounds);
  assert.ok(unique.size >= 3, "rodadas repetidas demais");
});

t("alegação 'feito à mão' só aparece com suporte nos dados (artesanal)", () => {
  assert.deepStrictEqual(A.unsupportedClaims("FEITO À MÃO PARA VOCÊ BRILHAR.", PERFUME), []);
  assert.ok(A.unsupportedClaims("FEITO À MÃO PARA VOCÊ BRILHAR.", RELOGIO).length >= 1);
});

t("'conforto' só com suporte nos dados", () => {
  assert.ok(A.unsupportedClaims("CONFORTO E ELEGÂNCIA NO SOL.", BIQUINI).length >= 1);
  assert.deepStrictEqual(A.unsupportedClaims("CONFORTO E ELEGÂNCIA NO SOL.", { productName: "Biquíni", benefits: ["Conforto no uso"], niche: "" }), []);
});

t("texto com falsa escassez é reprovado na checagem de qualidade", () => {
  let s = A.createState(PERFUME, {});
  s = A.editLayer(s, "headline", { text: "Últimas unidades, não perca!" });
  assert.ok(A.qualityIssues(s, PERFUME).some(p => p.layer === "headline" && p.type === "proibido"));
});

t("descrição técnica (medida/peso) no complemento é sinalizada", () => {
  let s = A.createState(PERFUME, {});
  s = A.editLayer(s, "complement", { text: "Frasco de 100 ml" });
  assert.ok(A.qualityIssues(s, PERFUME).some(p => p.type === "descricao_tecnica"));
});

t("headline longa (mais de 8 palavras) é sinalizada", () => {
  let s = A.createState(PERFUME, {});
  s = A.editLayer(s, "headline", { text: "um dois três quatro cinco seis sete oito nove" });
  assert.ok(A.qualityIssues(s, PERFUME).some(p => p.type === "titulo_longo"));
});

t("WhatsApp sem número é reprovado; com número do cliente passa", () => {
  let s = A.createState(PERFUME, { destination: "whatsapp" });
  assert.ok(A.qualityIssues(s, PERFUME).some(p => p.type === "cta_incompativel"));
  s = A.editLayer(s, "whatsapp", { enabled: true, number: "5511988887777" });
  assert.ok(!A.qualityIssues(s, PERFUME).some(p => p.layer === "whatsapp"));
});

t("sacolinha só com destino TikTok Shop (em plataforma TikTok)", () => {
  let s = A.createState(PERFUME, { platform: "instagram" });
  s = A.editLayer(s, "cta", { dest: "tiktok_shop", text: "Clique na sacolinha aqui embaixo" });
  assert.ok(A.qualityIssues(s, PERFUME).some(p => p.type === "cta_incompativel"));
  const ok = A.createState(PERFUME, { platform: "tiktok_shop", destination: "tiktok_shop" });
  assert.strictEqual(ok.layers.cta.text, "Clique na sacolinha aqui embaixo");
});

t("benefício no complemento fora dos dados é sinalizado", () => {
  let s = A.createState(PERFUME, {});
  s = A.editLayer(s, "complement", { text: "Pele macia · Feito para durar" });
  assert.ok(A.qualityIssues(s, PERFUME).some(p => p.type === "beneficio_nao_informado"));
});

t("edição manual é preservada ao regenerar sugestões", () => {
  let s = A.createState(PERFUME, {});
  s = A.editLayer(s, "headline", { text: "Meu título escrito à mão" });
  const r = A.regenerateSuggestions(s, 0);
  assert.strictEqual(r.layers.headline.text, "Meu título escrito à mão");
  assert.strictEqual(r.layers.headline.edited, true);
});

t("regenerar sem edição troca os textos", () => {
  const s = A.createState(PERFUME, {});
  const r = A.regenerateSuggestions(s, 0);
  assert.notStrictEqual(r.layers.headline.text, s.layers.headline.text);
});

t("escolher uma das três opções aplica seus textos (sem editados)", () => {
  const s = A.createState(PERFUME, {});
  const c = A.chooseSet(s, 2);
  assert.strictEqual(c.setIndex, 2);
  assert.strictEqual(c.layers.headline.text, s.sets[2].headline.text);
});

t("restaurar originais descarta edições de texto e mantém WhatsApp/marca", () => {
  let s = A.createState(PERFUME, {});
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
  h.push("z");
  assert.strictEqual(h.canRedo(), false);
});

t("edição é não destrutiva: estado anterior permanece intacto", () => {
  const s = A.createState(PERFUME, {});
  const antes = JSON.stringify(s);
  A.editLayer(s, "headline", { text: "Outro" });
  assert.strictEqual(JSON.stringify(s), antes);
});

t("camada inexistente é recusada", () => {
  const s = A.createState(PERFUME, {});
  assert.throws(() => A.editLayer(s, "inexistente", { text: "x" }), /CAMADA_INVALIDA/);
});

t("módulos não usam rede nem IA paga", () => {
  for (const f of ["nx-ad-engine.js", "nx-ad-art.js", "nx-ad-render.js"]) {
    const src = fs.readFileSync(path.join(__dirname, "..", "anuncio", f), "utf8");
    assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\/|sendBeacon|openrouter|openai/i.test(src), f);
  }
});

console.log(`\nad-layer: ${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
