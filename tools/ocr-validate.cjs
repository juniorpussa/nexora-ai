// Validação LOCAL dos textos renderizados na imagem (sem chamadas pagas, sem rede de IA).
// Uso: node tools/ocr-validate.cjs <imagem.png> <textos.json>
// textos.json: { "headline": "...", "complement": "...", "cta": "..." }
// O OCR usa tesseract.js instalado em NX_OCR_DIR (padrão: C:/Users/JoséP/nx-tools/ocr). Se não existir, informa e sai.
// compareTexts é PURA e testada em tests/ad-ocr.cjs com OCR simulado.

const fs = require("fs");
const path = require("path");

const norm = (s) => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

// Cada palavra esperada precisa aparecer no OCR (com tolerância de 1 caractere para palavras com 5+ letras).
// Palavras ausentes e divergências são reportadas; nada é corrigido automaticamente.
// Classificação por campo: "ok" | "divergente" (palavra realmente trocada/ausente) | "inconclusivo" (OCR não leu a maioria
// das palavras — texto estilizado ou fundo complexo). Inconclusivo NUNCA é aprovado automaticamente.
function compareTexts(expected, ocrText) {
  const ocrWords = norm(ocrText).split(" ").filter(Boolean);
  const issues = [], detalhes = {};
  let inconclusivo = false, divergente = false;
  for (const campo of ["headline", "complement", "cta"]) {
    const alvo = norm(expected[campo]).split(" ").filter(Boolean);
    if (!alvo.length) { detalhes[campo] = { status: "ok", vazio: true }; continue; }
    const faltando = [], divergentes = [];
    let lidas = 0;
    for (const w of alvo) {
      // 1) palavra inteira; 2) palavra contida num token colado (ex.: "eugaranta"); 3) erro de 1 letra em palavras com 5+ letras
      if (ocrWords.includes(w) || (w.length >= 4 && ocrWords.some((o) => o.includes(w)))) { lidas++; continue; }
      const tol = w.length >= 5 ? 1 : 0;
      const melhor = ocrWords.reduce((best, o) => { const d = lev(w, o); return d < best.d ? { d, o } : best; }, { d: Infinity, o: "" });
      if (melhor.d <= tol) { lidas++; divergentes.push({ esperado: w, lido: melhor.o }); }
      else faltando.push(w);
    }
    const fracaoLida = lidas / alvo.length;
    let status = "ok";
    if (fracaoLida < 0.5) status = "inconclusivo";
    else if (faltando.length || divergentes.length) status = "divergente";
    if (status === "inconclusivo") inconclusivo = true;
    if (status === "divergente") divergente = true;
    if (faltando.length) issues.push({ campo, tipo: "palavra_ausente", palavras: faltando });
    if (divergentes.length) issues.push({ campo, tipo: "possivel_erro_ortografico", pares: divergentes });
    if (status === "inconclusivo") issues.push({ campo, tipo: "ocr_nao_leu_o_campo", lidas: lidas + "/" + alvo.length });
    detalhes[campo] = { status, faltando, divergentes, fracaoLida: Math.round(fracaoLida * 100) / 100 };
  }
  const resultado = divergente ? "DIVERGENCIA" : inconclusivo ? "INCONCLUSIVO" : "APROVADO_OCR";
  return { resultado, ok: resultado === "APROVADO_OCR", issues, detalhes, textoLido: norm(ocrText) };
}

async function ocrImage(imagePath, lang = "por") {
  const dir = process.env.NX_OCR_DIR || "C:/Users/JoséP/nx-tools/ocr";
  let createWorker;
  try { ({ createWorker } = require(path.join(dir, "node_modules", "tesseract.js"))); }
  catch (_) { return { ok: false, codigo: "OCR_INDISPONIVEL", detalhe: "tesseract.js não encontrado em " + dir }; }
  // dados do idioma ficam FORA do repositório (cachePath), para não sujar a árvore do projeto
  const w = await createWorker(lang, 1, { cachePath: dir, langPath: dir });
  try { const r = await w.recognize(imagePath); return { ok: true, texto: r.data.text || "" }; }
  finally { await w.terminate(); }
}

module.exports = { compareTexts, ocrImage, norm, lev };

if (require.main === module) {
  (async () => {
    const [img, json] = process.argv.slice(2);
    if (!img || !json) { console.log("uso: node tools/ocr-validate.cjs <imagem.png> <textos.json>"); process.exit(2); }
    const esperado = JSON.parse(fs.readFileSync(json, "utf8"));
    const o = await ocrImage(img);
    if (!o.ok) { console.log(JSON.stringify({ resultado: "INCONCLUSIVO", ...o }, null, 2)); process.exit(3); }
    const r = compareTexts(esperado, o.texto);
    console.log(JSON.stringify(r, null, 2));
    process.exit(r.ok ? 0 : r.resultado === "DIVERGENCIA" ? 1 : 3);
  })().catch((e) => { console.log("ERRO " + e.message); process.exit(4); });
}
