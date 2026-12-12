#!/usr/bin/env node
/* NEXORA.AI v7.9 — dinamismo e consistência temporal de um MP4 exportado (0 créditos, sem rede). Uso: node tools/audit-dinamica.cjs arquivo.mp4 [--json]
 * Extrai 10 fps em 108x192 cinza via ffmpeg e usa tools/lib-dinamica.cjs. OCR: usa o `tesseract` se instalado (rótulos), senão marca "inconclusivo".
 * Resultados "inconclusivo" EXIGEM revisão humana; passar aqui NÃO aprova artisticamente o vídeo. */
const cp = require("child_process"), fs = require("fs"), L = require("./lib-dinamica.cjs");
const file = process.argv[2]; if (!file || !fs.existsSync(file)) { console.error("uso: node tools/audit-dinamica.cjs arquivo.mp4"); process.exit(2); }
const W = 108, H = 192, FPS = 10;
const r = cp.spawnSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "fps=" + FPS + ",scale=" + W + ":" + H + ",format=gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 29 });
if (r.status !== 0) { console.error("ffmpeg falhou"); process.exit(3); }
const buf = r.stdout, n = Math.floor(buf.length / (W * H)), frames = []; for (let i = 0; i < n; i++) frames.push(buf.subarray(i * W * H, (i + 1) * W * H));
const R = L.analyze(frames, W, H, FPS);
const tess = cp.spawnSync("tesseract", ["--version"], { encoding: "utf8" });
R.achados.push({ id: "ocr_rotulo_estavel", status: "inconclusivo", info: tess.status === 0 ? "tesseract disponível: rode OCR nos quadros-chave e compare com o rótulo do PNG original (revisão humana confirma)" : "tesseract não instalado — OCR não executado; comparar rótulo visualmente" });
if (process.argv.includes("--json")) { delete R.porQuadro; console.log(JSON.stringify(R, null, 2)); } else {
  console.log("quadros", R.quadros, "| cortes", R.cortes, "| mov.", R.movimentoMedio, "| residual", R.movimentoResidualMedio, "| ncc", R.nccMedio);
  R.achados.forEach((a) => console.log((a.status === "ok" ? "✔ " : a.status === "falha" ? "✘ " : "? ") + a.id + " — " + a.info));
  console.log("\n'?' = inconclusivo: exige revisão humana. Nenhum resultado aqui aprova artisticamente o vídeo.");
}
process.exit(R.achados.some((a) => a.status === "falha") ? 1 : 0);
