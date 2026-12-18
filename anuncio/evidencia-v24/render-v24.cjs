// V24 — composição GRATUITA (sem IA). Uso: node render-v24.cjs <job> ; job = "final" | "fixtures"
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe", PORT = 9243;
const ROOT = "C:/Users/JoséP/NEXORA-DESENVOLVIMENTO";
const RAW = "C:/Users/JoséP/studio-homolog/ad-run/v22-final-1080x1920.png";
const LOGO = path.join(ROOT, "studio-assets/icons/whatsapp.png");
const OUTDIR = "C:/Users/JoséP/studio-homolog/ad-run/v24";
const FONTDIR = path.join(ROOT, "anuncio/fonts");
const FORMATS = [["9x16", 1080, 1920, 0.30, 0.72], ["4x5", 1080, 1350, 0.30, 0.72], ["1x1", 1080, 1080, 0.36, 0.62], ["16x9", 1280, 720, 0.40, 0.50]];
const CTA1 = "CHAME NO WHATSAPP", CTA2 = "(11) 98727-8977";
const FINAL = { linhas: ["PRESENÇA QUE", "DESPERTA DESEJO"], subheadline: "Sofisticação em cada detalhe.", direcao: "luxo_dourado" };
const FIXTURES = [
  { nome: "fx-esportivo", direcao: "esportivo_impacto", linhas: ["TREINE SEM LIMITE", "SEU MELHOR TREINO"], subheadline: "Energia para cada série." },
  { nome: "fx-tecnologia", direcao: "moderno_tecnologia", linhas: ["POTÊNCIA QUE CABE", "NA SUA MÃO"], subheadline: "Desempenho em cada toque." },
  { nome: "fx-infantil", direcao: "delicado_manuscrito", linhas: ["MOMENTOS QUE", "FICAM PARA SEMPRE"], subheadline: "Alegria em cada brincadeira." },
  { nome: "fx-editorial", direcao: "editorial_classico", linhas: ["CLÁSSICO QUE", "NUNCA SAI DE MODA"], subheadline: "Elegância em cada página." }
];
const job = process.argv[2] || "final";

(async () => {
  const code = fs.readFileSync(path.join(ROOT, "anuncio/cta-overlay.js"), "utf8");
  const typo = fs.readFileSync(path.join(ROOT, "anuncio/typo-engine.js"), "utf8");
  const b64 = (p) => fs.readFileSync(p).toString("base64");
  const fonts = {}; for (const f of fs.readdirSync(FONTDIR)) if (f.endsWith(".woff2")) fonts[f] = "data:font/woff2;base64," + b64(path.join(FONTDIR, f));
  const rawUrl = "data:image/png;base64," + b64(RAW), logoUrl = "data:image/png;base64," + b64(LOGO);
  fs.mkdirSync(OUTDIR, { recursive: true });
  const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${PORT}`, "--user-data-dir=C:/Users/JoséP/nx-tools/chrome-v24", "about:blank"], { stdio: "ignore" });
  let url = null; for (let i = 0; i < 60 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; } catch (_) { await sleep(300); } }
  const ws = new WebSocket(url); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pend = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
  const send = (method, params = {}, sid) => new Promise((res, rej) => { const id = ++seq; pend.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params, sessionId: sid })); });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });

  const renders = job === "fixtures" ? FIXTURES.map((f) => ({ nome: f.nome, W: 1080, H: 1920, opts: f })) :
    FORMATS.map(([nome, W, H, faixa, fh]) => ({ nome: "final-" + nome, W, H, faixa, fh, opts: FINAL }));
  const report = [];
  for (const rd of renders) {
    const expr = `(async () => {
      ${code}
      ${typo}
      const FONTS = ${JSON.stringify(fonts)};
      const okF = await NXTypoEngine.loadFonts((f) => FONTS[f]);
      if (!okF) return { erro: 'fontes', motivo: NXTypoEngine.fontsError() };
      const raw = new Image(); raw.src = ${JSON.stringify(rawUrl)}; await raw.decode();
      const B = document.createElement('canvas'); B.width = 1080; B.height = 1920;
      const bctx = B.getContext('2d'); bctx.drawImage(raw, 0, 0, 1080, 1920);
      const lim = NXCtaOverlay.clearTopBand(B, { ate: 0.245 });
      if (!lim.ok) return { erro: 'limpeza', lim };
      const W = ${rd.W}, H = ${rd.H};
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      if (W === 1080 && H === 1920) { ctx.drawImage(B, 0, 0); }
      else {
        // fundo: cobertura desfocada da própria foto; produto em escala de altura 72%, ancorado na base
        const s = Math.max(W / 1080, H / 1920);
        ctx.filter = 'blur(36px)'; ctx.drawImage(B, (W - 1080 * s) / 2, (H - 1920 * s) / 2, 1080 * s, 1920 * s); ctx.filter = 'none';
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, 0, W, H);
        // a foto bruta traz uma pílula de CTA gerada pela IA em ~77–85% da altura: recorta ANTES dela (0–75%)
        // e esmaece a base do recorte para não deixar emenda sobre o cenário desfocado
        const SRC_H = 1440, fh = H * ${rd.fh}, fw = fh * 1080 / SRC_H;
        const tmp = document.createElement('canvas'); tmp.width = 1080; tmp.height = SRC_H;
        const tc = tmp.getContext('2d'); tc.drawImage(B, 0, 0, 1080, SRC_H, 0, 0, 1080, SRC_H);
        const fade = tc.createLinearGradient(0, SRC_H * 0.82, 0, SRC_H);
        fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
        tc.globalCompositeOperation = 'destination-in'; tc.fillStyle = fade; tc.fillRect(0, 0, 1080, SRC_H);
        ctx.drawImage(tmp, (W - fw) / 2, H - fh, fw, fh);
      }
      const o = ${JSON.stringify(rd.opts)};
      const tipo = NXTypoEngine.drawHeadline(c, { linhas: o.linhas, headline: o.linhas.join(' '), subheadline: o.subheadline, direcao: o.direcao, seed: 20260101, faixa: ${rd.faixa || 0.30} });
      if (!tipo.ok) return { erro: 'tipografia', tipo };
      const lg = new Image(); lg.src = ${JSON.stringify(logoUrl)}; await lg.decode();
      NXCtaOverlay.draw(c, { line1: ${JSON.stringify(CTA1)}, line2: ${JSON.stringify(CTA2)}, logo: lg });
      // medição: pixels claros na faixa superior (30% da altura), excluindo fundo escuro
      const band = Math.round(H * 0.30);
      const d = ctx.getImageData(0, 0, W, band).data;
      let minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
      for (let y = 0; y < band; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, r = d[i], g = d[i+1], b = d[i+2];
        const lum = 0.299*r + 0.587*g + 0.114*b;
        if (lum > 170) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; } }
      return { geo: tipo.geometria, medido: { esquerda: +(minX / W).toFixed(4), direita: +(1 - maxX / W).toFixed(4), superior: +(minY / H).toFixed(4), inferiorDoTexto: +(maxY / H).toFixed(4), faixa: 0.30 }, fontes: true, png: c.toDataURL('image/png') };
    })()`;
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, sessionId);
    if (r.exceptionDetails) { report.push({ nome: rd.nome, erroJS: JSON.stringify(r.exceptionDetails).slice(0, 400) }); continue; }
    const v = r.result.value;
    if (v.erro) { report.push({ nome: rd.nome, ...v }); continue; }
    const file = path.join(OUTDIR, `v24-${rd.nome}-${rd.W}x${rd.H}.png`);
    fs.writeFileSync(file, Buffer.from(v.png.split(",")[1], "base64"));
    const { png, ...resto } = v;
    report.push({ nome: rd.nome, arquivo: file, ...resto });
  }
  fs.writeFileSync(path.join(OUTDIR, `relatorio-${job}.json`), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.map((x) => ({ nome: x.nome, erro: x.erro || x.erroJS || null, medido: x.medido, geo: x.geo && { direcao: x.geo.direcao, tamanhos: x.geo.tamanhos, dentroDaFaixa: x.geo.dentroDaFaixa, bloco: x.geo.bloco } })), null, 1));
  chrome.kill(); process.exit(0);
})().catch((e) => { console.log("ERRO " + e.message); process.exit(1); });
