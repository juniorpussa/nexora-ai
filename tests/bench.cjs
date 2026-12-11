#!/usr/bin/env node
/* NEXORA.AI — benchmark LOCAL (sem créditos/rede) das etapas que rodam no navegador: mixagem de áudio e codificação H.264 1080x1920@30 de 15 s.
 * Mede o que dá para medir sem gerar vídeo: NÃO inclui fila/GPU do fal.ai (que domina o tempo total). Uso: node tests/bench.cjs */
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "..");
const pw = [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules")].filter(Boolean).map((d) => { try { return require(path.join(d, "playwright-core")); } catch (_) { return null; } }).find(Boolean);
const exe = [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome"].filter(Boolean).find((x) => fs.existsSync(x));
if (!pw || !exe) { console.log("PULADO: playwright-core/Chrome ausentes"); process.exit(0); }
(async () => {
  const b = await pw.chromium.launch({ executablePath: exe, headless: true }), p = await b.newPage();
  const srv = require("http").createServer((q, s) => { s.writeHead(200, { "Content-Type": "text/html" }); s.end("<!doctype html><body></body>"); }); await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  await p.goto("http://127.0.0.1:" + srv.address().port + "/"); // contexto seguro (localhost): necessário para WebCodecs
  await p.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
  const R = await p.evaluate(async () => {
    const V = window.NX_V5, out = {};
    let t = performance.now(); const planos = V.planoCinematografico(15).planos;
    out.planoMs = Math.round(performance.now() - t);
    t = performance.now(); for (const k of ["whoosh", "impact", "signature"]) await V.renderCueStem(k, 15, planos); out.mixagem3PistasMs = Math.round(performance.now() - t);
    out.webcodecs = typeof VideoEncoder !== "undefined";
    if (out.webcodecs) {
      const cfg = { codec: "avc1.640028", width: 1080, height: 1920, bitrate: 8e6, framerate: 30 }, sup = await VideoEncoder.isConfigSupported(cfg).catch(() => ({ supported: false }));
      out.h264 = !!sup.supported;
      if (sup.supported) {
        const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920; const g = cv.getContext("2d"); let bytes = 0, n = 0;
        const enc = new VideoEncoder({ output: (c) => { bytes += c.byteLength; n++; }, error: (e) => { out.erro = String(e); } }); enc.configure(cfg);
        t = performance.now();
        for (let f = 0; f < 450; f++) { const gr = g.createLinearGradient(0, 0, 1080, 1920); gr.addColorStop(0, "hsl(" + (f * 3 % 360) + ",60%,35%)"); gr.addColorStop(1, "#111"); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920); g.fillStyle = "#fff"; g.fillRect(100 + f, 800, 300, 300); const vf = new VideoFrame(cv, { timestamp: Math.round(f * 1e6 / 30) }); enc.encode(vf, { keyFrame: f % 60 === 0 }); vf.close(); if (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 5)); }
        await enc.flush(); out.codificacao450QuadrosMs = Math.round(performance.now() - t); out.quadrosCodificados = n; out.mbSaida = Number((bytes / 1e6).toFixed(2));
      }
    }
    return out;
  });
  console.log("\nBENCHMARK LOCAL (máquina atual, Chrome headless; sem fila/GPU do fal.ai):\n" + JSON.stringify(R, null, 2));
  srv.close(); await b.close();
})().catch((e) => { console.error(e); process.exit(2); });
