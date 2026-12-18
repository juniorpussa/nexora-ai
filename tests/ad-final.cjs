// Testes gratuitos da saída final (anuncio/nx-ad-final.js): sem corte, sem deformação, sem chamadas.
const assert = require("assert");
const path = require("path");
const F = require(path.join(__dirname, "..", "anuncio", "nx-ad-final.js"));

let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("  ok  " + name); } catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); } }

t("1024x1536 → 1080x1920: imagem inteira na largura, faixas iguais no topo e na base", () => {
  const r = F.fitRects(1024, 1536, 1080, 1920);
  assert.strictEqual(r.fg.x, 0); assert.strictEqual(r.fg.w, 1080);
  assert.strictEqual(r.fg.h, 1620);
  assert.strictEqual(r.fg.y, 150);
  assert.strictEqual(r.fg.y + r.fg.h + 150, 1920);
});

t("sem deformação: proporção do conteúdo = proporção da origem (±1 px)", () => {
  const r = F.fitRects(1024, 1536, 1080, 1920);
  assert.ok(Math.abs(r.fg.w / r.fg.h - 1024 / 1536) < 0.002);
});

t("conteúdo inteiro visível (nenhum recorte): offsets não negativos e dentro do quadro", () => {
  for (const [sw, sh] of [[1024, 1536], [1024, 1024], [1536, 1024], [1000, 1700]]) {
    const r = F.fitRects(sw, sh, 1080, 1920);
    assert.ok(r.fg.x >= 0 && r.fg.y >= 0, "offset negativo");
    assert.ok(r.fg.x + r.fg.w <= 1080 && r.fg.y + r.fg.h <= 1920, "fora do quadro");
    assert.ok(Math.abs(r.fg.w / r.fg.h - sw / sh) < 0.01, "deformou " + sw + "x" + sh);
  }
});

t("dimensão inválida é recusada", () => {
  assert.throws(() => F.fitRects(0, 1536, 1080, 1920), /DIMENSAO_INVALIDA/);
});

t("o módulo não faz chamadas de rede", () => {
  const src = require("fs").readFileSync(path.join(__dirname, "..", "anuncio", "nx-ad-final.js"), "utf8");
  assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(src));
});

console.log(`\nad-final: ${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
