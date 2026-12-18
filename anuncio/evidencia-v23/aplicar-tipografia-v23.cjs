// V23 — composição GRATUITA (sem IA): imagem bruta V22 → limpeza da faixa superior → motor tipográfico → CTA (logotipo + número).
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe", PORT = 9241;
const ROOT = "C:/Users/JoséP/NEXORA-DESENVOLVIMENTO";
const SRC = "C:/Users/JoséP/studio-homolog/ad-run/v22-final-1080x1920.png";
const LOGO = path.join(ROOT, "studio-assets/icons/whatsapp.png");
const OUT = "C:/Users/JoséP/studio-homolog/ad-run/v23-tipografia-1080x1920.png";
const HEAD = "PRESENÇA QUE DESPERTA DESEJO";
const SUB = "Sofisticação em cada detalhe.";
const CTA1 = "CHAME NO WHATSAPP";
const CTA2 = "(11) 98727-8977";
(async () => {
  const cta = fs.readFileSync(path.join(ROOT, "anuncio/cta-overlay.js"), "utf8");
  const typo = fs.readFileSync(path.join(ROOT, "anuncio/typo-engine.js"), "utf8");
  const dataUrl = (p, mime) => "data:" + mime + ";base64," + fs.readFileSync(p).toString("base64");
  const srcUrl = dataUrl(SRC, "image/png"), logoUrl = dataUrl(LOGO, "image/png");
  const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${PORT}`, "--user-data-dir=C:/Users/JoséP/nx-tools/chrome-v23", "about:blank"], { stdio: "ignore" });
  let url = null; for (let i = 0; i < 60 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; } catch (_) { await sleep(300); } }
  const ws = new WebSocket(url); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pend = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
  const send = (method, params = {}, sid) => new Promise((res, rej) => { const id = ++seq; pend.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params, sessionId: sid })); });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const expr = `(async () => {
    ${cta}
    ${typo}
    const img = new Image(); img.src = ${JSON.stringify(srcUrl)}; await img.decode();
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, 1080, 1920);
    const lim = NXCtaOverlay.clearTopBand(c, { ate: 0.245 });
    if (!lim.ok) return { erro: 'limpeza', lim };
    const tipo = NXTypoEngine.drawHeadline(c, { headline: ${JSON.stringify(HEAD)}, subheadline: ${JSON.stringify(SUB)}, tiltDeg: -4, seed: 20260101 });
    if (!tipo.ok) return { erro: 'tipografia', tipo };
    const lg = new Image(); lg.src = ${JSON.stringify(logoUrl)}; await lg.decode();
    NXCtaOverlay.draw(c, { line1: ${JSON.stringify(CTA1)}, line2: ${JSON.stringify(CTA2)}, logo: lg });
    // medição da faixa superior: pixels claros (dourado/champanhe/creme), excluindo a pincelada azul-petróleo
    const d = ctx.getImageData(0, 0, 1080, 576).data;
    let minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
    for (let y = 0; y < 576; y++) for (let x = 0; x < 1080; x++) { const i = (y * 1080 + x) * 4, r = d[i], g = d[i+1], b = d[i+2];
      const lum = 0.299*r + 0.587*g + 0.114*b;
      if (lum > 170 && r >= b) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; } }
    return { tipo: tipo.geometria, medido: { esquerda: +(minX / 1080).toFixed(4), direita: +(1 - maxX / 1080).toFixed(4), superior: +(minY / 1920).toFixed(4), inferiorDoTexto: +(maxY / 1920).toFixed(4) }, png: c.toDataURL('image/png') };
  })()`;
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, sessionId);
  if (r.exceptionDetails) { console.log("ERRO " + JSON.stringify(r.exceptionDetails).slice(0, 600)); chrome.kill(); process.exit(1); }
  const v = r.result.value;
  if (v.erro) { console.log(JSON.stringify(v).slice(0, 600)); chrome.kill(); process.exit(0); }
  fs.writeFileSync(OUT, Buffer.from(v.png.split(",")[1], "base64"));
  const { png, ...resto } = v;
  console.log(JSON.stringify(resto));
  chrome.kill(); process.exit(0);
})().catch((e) => { console.log("ERRO " + e.message); process.exit(1); });
