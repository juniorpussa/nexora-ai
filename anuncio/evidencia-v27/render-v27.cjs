// V27 — homologação multiformato por COMPOSIÇÃO (sem IA, sem chamadas pagas, sem detecção por cor).
// A foto aprovada é reduzida e posicionada para que o produto fique entre a faixa de texto e a CTA.
// As bordas da foto são esmaecidas sobre um fundo desfocado da própria foto (sem emenda retangular).
// 9:16 NÃO é re-renderizado aqui: o arquivo V26 congelado é a referência.
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe", PORT = 9245;
const ROOT = "C:/Users/JoséP/NEXORA-DESENVOLVIMENTO";
const RAW = "C:/Users/JoséP/studio-homolog/ad-run/v22-final-1080x1920.png";
const LOGO = path.join(ROOT, "studio-assets/icons/whatsapp.png");
const OUTDIR = "C:/Users/JoséP/studio-homolog/ad-run/v27";
const FONTDIR = path.join(ROOT, "anuncio/fonts");
// geometria do produto na foto de origem (1080x1920): topo da tampa ≈ 480, base ≈ 1425
const PROD = { top: 480, bottom: 1425, cx: 540 };
const PILL_TOP = 0.77; // CTA fixa do sistema (cta-overlay: y0 0.77)
const FORMATS = [
  { nome: "4x5", W: 1080, H: 1350, faixa: 0.30 },
  { nome: "1x1", W: 1080, H: 1080, faixa: 0.36 },
  { nome: "16x9", W: 1280, H: 720, faixa: 0.40 }
];
const TEXT = { linhas: ["PRESENÇA QUE", "DESPERTA DESEJO"], subheadline: "Sofisticação em cada detalhe.", direcao: "luxo_dourado" };
const CTA1 = "CHAME NO WHATSAPP", CTA2 = "(11) 98727-8977";

(async () => {
  const code = fs.readFileSync(path.join(ROOT, "anuncio/cta-overlay.js"), "utf8");
  const typo = fs.readFileSync(path.join(ROOT, "anuncio/typo-engine.js"), "utf8");
  const b64 = (p) => fs.readFileSync(p).toString("base64");
  const fonts = {}; for (const f of fs.readdirSync(FONTDIR)) if (f.endsWith(".woff2")) fonts[f] = "data:font/woff2;base64," + b64(path.join(FONTDIR, f));
  const rawUrl = "data:image/png;base64," + b64(RAW), logoUrl = "data:image/png;base64," + b64(LOGO);
  fs.mkdirSync(OUTDIR, { recursive: true });
  const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${PORT}`, "--user-data-dir=C:/Users/JoséP/nx-tools/chrome-v27", "about:blank"], { stdio: "ignore" });
  let url = null; for (let i = 0; i < 60 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; } catch (_) { await sleep(300); } }
  const ws = new WebSocket(url); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pend = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
  const send = (method, params = {}, sid) => new Promise((res, rej) => { const id = ++seq; pend.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params, sessionId: sid })); });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const report = [];
  for (const F of FORMATS) {
    const expr = `(async () => {
      ${code}
      ${typo}
      const FONTS = ${JSON.stringify(fonts)};
      if (!(await NXTypoEngine.loadFonts((f) => FONTS[f]))) return { erro: 'fontes', motivo: NXTypoEngine.fontsError() };
      const raw = new Image(); raw.src = ${JSON.stringify(rawUrl)}; await raw.decode();
      const B = document.createElement('canvas'); B.width = 1080; B.height = 1920;
      const bctx = B.getContext('2d'); bctx.drawImage(raw, 0, 0, 1080, 1920);
      const lim = NXCtaOverlay.clearTopBand(B, { ate: 0.245 });
      if (!lim.ok) return { erro: 'limpeza', lim };
      const W = ${F.W}, H = ${F.H}, FAIXA = ${F.faixa};
      const P = ${JSON.stringify(PROD)};
      // produto: topo logo abaixo da faixa de texto (+3% H); base logo acima da CTA (−3% H)
      const topT = (FAIXA + 0.03) * H, botT = (${PILL_TOP} - 0.03) * H;
      const k = (botT - topT) / (P.bottom - P.top);
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      // 1) fundo: cobertura desfocada da própria foto
      const s = Math.max(W / 1080, H / 1920);
      // o fundo vem das BORDAS laterais da foto (só parede e mármore, sem o frasco): nunca o produto contamina o fundo
      const bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H;
      const bg = bgc.getContext('2d');
      bg.drawImage(B, 0, 0, 120, 1445, 0, 0, W, H);
      bg.globalAlpha = 0.5; bg.drawImage(B, 960, 0, 120, 1445, 0, 0, W, H); bg.globalAlpha = 1;
      ctx.filter = 'blur(30px)'; ctx.drawImage(bgc, 0, 0); ctx.filter = 'none';
      ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(0, 0, W, H);
      // 2) foto reduzida com o produto em [topT, botT], centralizada; bordas esmaecidas (máscara suave)
      // a foto bruta traz uma pílula de CTA gerada pela IA a partir de ~1470 px: a foto é cortada em 1445 px (base do produto em 1425)
      const SRC_H = 1445;
      const pw = 1080 * k, ph = SRC_H * k, px = W / 2 - P.cx * k, py = topT - P.top * k;
      const tmp = document.createElement('canvas'); tmp.width = Math.ceil(pw); tmp.height = Math.ceil(ph);
      const tc = tmp.getContext('2d'); tc.drawImage(B, 0, 0, 1080, SRC_H, 0, 0, tmp.width, tmp.height);
      const F = Math.round(Math.min(pw, ph) * 0.10);
      const IN_X = Math.round(pw * 0.20), IN_TOP = Math.round(ph * 0.12), IN_BOT = Math.round(ph * 0.02);
      const mk = document.createElement('canvas'); mk.width = tmp.width; mk.height = tmp.height;
      const mc = mk.getContext('2d'); mc.clearRect(0, 0, mk.width, mk.height); // fundo TRANSPARENTE: alfa cai nas bordas
      mc.filter = 'blur(' + Math.max(4, Math.round(F)) + 'px)'; mc.fillStyle = '#fff';
      mc.fillRect(IN_X, IN_TOP, mk.width - 2 * IN_X, mk.height - IN_TOP - IN_BOT); mc.filter = 'none';
      tc.globalCompositeOperation = 'destination-in'; tc.drawImage(mk, 0, 0);
      ctx.drawImage(tmp, px, py);
      // 3) título do sistema (motor tipográfico) e CTA oficial
      const tipo = NXTypoEngine.drawHeadline(c, { linhas: ${JSON.stringify(TEXT.linhas)}, headline: ${JSON.stringify(TEXT.linhas.join(" "))}, subheadline: ${JSON.stringify(TEXT.subheadline)}, direcao: ${JSON.stringify(TEXT.direcao)}, seed: 20260101, faixa: FAIXA });
      if (!tipo.ok) return { erro: 'tipografia', tipo };
      const lg = new Image(); lg.src = ${JSON.stringify(logoUrl)}; await lg.decode();
      NXCtaOverlay.draw(c, { line1: ${JSON.stringify(CTA1)}, line2: ${JSON.stringify(CTA2)}, logo: lg });
      // 4) medições: texto (faixa), produto (distância ao texto e à CTA), margens e espaço entre linhas
      const band = Math.round(H * 0.5);
      const d = ctx.getImageData(0, 0, W, band).data;
      const rows = new Array(band).fill(0);
      let minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
      for (let y = 0; y < band; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, r = d[i], g = d[i+1], b = d[i+2];
        const lum = 0.299*r + 0.587*g + 0.114*b;
        if (lum > 170 && y < FAIXA * H + 2) { rows[y]++; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; } }
      const runs = []; let inR = false, st = 0; for (let y = 0; y < band; y++) { if (rows[y] > 0 && !inR) { inR = true; st = y; } if (rows[y] === 0 && inR) { inR = false; runs.push([st, y - 1]); } }
      if (inR) runs.push([st, band - 1]);
      return { geo: tipo.geometria, k: +k.toFixed(4), produto: { topo: Math.round(topT), base: Math.round(botT), alturaPx: Math.round(botT - topT), larguraPx: Math.round(1080 * k * 0.51) },
        textoTopo: Math.round(minY), textoBaseFaixa: Math.round(maxY), faixaPx: Math.round(FAIXA * H),
        entreLinhasPx: runs.length >= 2 ? runs[1][0] - runs[0][1] - 1 : 0, faixasDeTinta: runs.slice(0, 3),
        medido: { esquerda: +(minX / W).toFixed(4), direita: +(1 - maxX / W).toFixed(4), superior: +(minY / H).toFixed(4) },
        png: c.toDataURL('image/png') };
    })()`;
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, sessionId);
    if (r.exceptionDetails) { report.push({ nome: F.nome, erroJS: JSON.stringify(r.exceptionDetails).slice(0, 400) }); continue; }
    const v = r.result.value;
    if (v.erro) { report.push({ nome: F.nome, ...v }); continue; }
    const file = path.join(OUTDIR, `v27-${F.nome}-${F.W}x${F.H}.png`);
    fs.writeFileSync(file, Buffer.from(v.png.split(",")[1], "base64"));
    const { png, ...resto } = v;
    report.push({ nome: F.nome, arquivo: file, ...resto });
  }
  fs.writeFileSync(path.join(OUTDIR, "relatorio-v27.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.map((x) => ({ nome: x.nome, erro: x.erro || x.erroJS || null, k: x.k, produto: x.produto, textoBaseFaixa: x.textoBaseFaixa, faixaPx: x.faixaPx, entreLinhasPx: x.entreLinhasPx, medido: x.medido })), null, 1));
  chrome.kill(); process.exit(0);
})().catch((e) => { console.log("ERRO " + e.message); process.exit(1); });
