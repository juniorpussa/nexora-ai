#!/usr/bin/env node
/* NEXORA CREATIVE STUDIO V14 — teste de INTERFACE do motor HÍBRIDO (Chrome/Edge headless via DevTools).
 * A API /api/creative-studio é SIMULADA (nenhuma chamada paga). Verifica, com pixels reais do preview:
 *  • produto rígido: o modelo recebe só cenário (hybrid=true, referência neutra) e o produto é o RECORTE ORIGINAL;
 *  • pixels do produto = cor exata do recorte; fora do recorte transparente = cenário; sombra de contato sob o produto;
 *  • produto rígido sem recorte ⇒ bloqueado ANTES de qualquer cobrança;
 *  • produto vestível (moda) ⇒ caminho contextual anterior, sem híbrido;
 *  • exportação continua bloqueada até a validação visual humana.
 *  node tests/studio-hybrid-browser.cjs [caminho-do-recorte.png]  (sem argumento usa recorte sintético)
 *  Evidência (opcional): NX_EVIDENCIA_DIR=<pasta> grava o preview PNG. */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib"), os = require("os"), cp = require("child_process");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + JSON.stringify(i).slice(0, 300) : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* PNG RGBA mínimo (zlib + CRC32 nativo do Node) */
function png(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let x = 0; x < w; x++) { const c = px(x, y), o = y * (w * 4 + 1) + 1 + x * 4; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; raw[o + 3] = c[3]; } }
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(zlib.crc32(td) >>> 0); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const b64 = (b) => b.toString("base64");
const dataUrl = (b) => "data:image/png;base64," + b64(b);

// Recorte ORIGINAL de teste: elipse opaca (200,30,60) com fundo TRANSPARENTE de verdade (alfa 0). 400×800 ⇒ aspecto 0,5.
const CUT_W = 400, CUT_H = 800, CUT_RGB = [200, 30, 60];
const CUT_SYN = png(CUT_W, CUT_H, (x, y) => (((x - 200) / 180) ** 2 + ((y - 400) / 380) ** 2 <= 1 ? [...CUT_RGB, 255] : [0, 0, 0, 0]));
const PLATE_RGB = [236, 236, 240];
// Cenário simulado devolvido pela API no modo híbrido: cor lisa, SEM produto (qualquer cor do produto no preview viria do recorte)
const PLATE = png(1024, 1536, () => [...PLATE_RGB, 255]);
// Imagem completa (modo contextual/anterior): produto dentro da cena, como o modelo redesenha hoje
const AD_IMAGE = png(1024, 1536, (x, y) => (x >= 61 && x < 450 && y >= 250 && y < 950 ? [200, 30, 60, 255] : [236, 236, 240, 255]));
const OPAQUE_PRODUCT = png(400, 800, () => [200, 30, 60, 255]);

const calls = { ad: [], cutout: [], vision: [], quote: 0 };
const server = http.createServer((req, res) => {
  const u = req.url.split("?")[0];
  const types = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".ttf": "font/ttf" };
  if (u === "/__calls") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify(calls)); }
  if (u === "/api/library") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ ok: true, items: [], count: 0 })); }
  if (u === "/api/creative-studio") {
    let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
      const b = JSON.parse(body || "{}"), intent = req.headers["x-nx-intent"] === "user";
      const out = (o, s = 200) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
      if (b.action === "quote") { calls.quote++; return out({ ok: true, charged: 0, premiumEnabled: false, quote: { lines: [{ step: "Imagem 9:16", usd: 0.5 }], totalUsd: 0.5 }, budget: { capUsd: 1, spentPoolUsd: 0, perRunUsd: null, spentRunUsd: 0 } }); }
      if (!intent) return out({ ok: false, code: "PAID_NOT_AUTHORIZED", charged: 0 }, 412);
      if (b.action === "cutout") { calls.cutout.push(b.stepKey); return out({ ok: false, code: "LEGADO_DESATIVADO" }, 403); }
      if (b.action === "ad") {
        calls.ad.push({ stepKey: b.stepKey, hybrid: b.hybrid === true, cutAspect: b.cutAspect, refLen: String(b.refDataUrl || "").length, promptHasPlateOnly: null });
        return out({ ok: true, charged: 0.0231, chargedKind: "real", engine: "openai", hybrid: b.hybrid === true, promptVersion: b.hybrid ? "v3-hibrido-cenario" : "v2.1-placa-sem-texto", imageDataUrl: dataUrl(b.hybrid ? PLATE : AD_IMAGE) });
      }
      if (b.action === "vision") { calls.vision.push(b.stepKey); return out({ ok: true, charged: 0.0021, chargedKind: "real", verdict: { aprovado: true, detalhes: { motivos: [] } } }); }
      out({ ok: false, code: "ACAO_INVALIDA" }, 400);
    });
    return;
  }
  const file = path.join(ROOT, u === "/" ? "studio.html" : decodeURIComponent(u));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("nf"); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port, dbg = 9800 + Math.floor(Math.random() * 300);
  if (!CHROME) { console.log("✘ Chrome/Edge não encontrado"); process.exit(1); }
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "nx-hibrido-"));
  const proc = cp.spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", `--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
  let tabs = null;
  for (let i = 0; i < 60 && !tabs; i++) { await sleep(250); try { tabs = await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json(); } catch (_) {} }
  const page = tabs.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pend = new Map(); const errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push("console.error: " + m.params.args.map((a) => a.value || a.description).join(" "));
  };
  const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "erro JS"); return r.result?.result?.value; };
  const waitFor = async (expr, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evaluate(expr)) return true; } catch (_) {} await sleep(300); } return false; };
  const uploadProduct = (buf, name) => evaluate(`(() => { const bin = atob('${b64(buf)}'); const u = new Uint8Array(bin.length); for (let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    const f = new File([u], '${name}', {type:'image/png'}); const dt = new DataTransfer(); dt.items.add(f);
    const inp = document.getElementById('fileProduct'); inp.files = dt.files; inp.dispatchEvent(new Event('change')); return true; })()`);
  const fill = (id, v) => evaluate(`(() => { const e=document.getElementById('${id}'); e.value=${JSON.stringify(v)}; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); return true; })()`);

  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/studio.html` });
  ok("página carrega e o motor NXStudio existe", await waitFor("!!window.NXStudio && !!document.getElementById('btnGenerate')"));
  await sleep(800);
  ok("sem erro de script ao carregar", errors.length === 0, errors);
  await evaluate("window.confirm = () => true; 1");

  // ── 1) produto rígido com recorte transparente real ──
  const cutBuf = process.argv[2] ? fs.readFileSync(process.argv[2]) : CUT_SYN;
  const cutAspectReal = process.argv[2] ? null : CUT_W / CUT_H;
  await uploadProduct(cutBuf, "recorte.png");
  ok("recorte transparente (PNG com alfa real) reconhecido como recorte", await waitFor("/recorte transparente disponível/.test(document.getElementById('msgProduct').textContent)", 10000), await evaluate("document.getElementById('msgProduct').textContent"));
  await fill("productName", "Relógio masculino de teste");
  await fill("benefits", "Pulseira em aço inox\nMostrador com cronógrafo");
  await fill("niche", "relógio masculino");
  await evaluate(`(() => { const s=document.getElementById('ctaType'); s.value='link_bio'; s.dispatchEvent(new Event('change')); return true; })()`);
  ok("copy válida", await waitFor("/Copy válida/.test(document.getElementById('msgCopy').textContent)", 5000));
  await evaluate("document.getElementById('btnGenerate').click(); 1");
  ok("geração híbrida concluída (1 chamada simulada)", await waitFor("/Imagens prontas/.test(document.getElementById('msgRun').textContent)", 40000), await evaluate("document.getElementById('msgRun').textContent"));
  const ad1 = calls.ad[calls.ad.length - 1] || {};
  ok("modelo recebe SOMENTE cenário: hybrid=true e proporção do recorte enviada", calls.ad.length === 1 && ad1.hybrid === true && typeof ad1.cutAspect === "number" && ad1.cutAspect > 0.2 && ad1.cutAspect < 5, ad1);
  ok("nenhum recorte BiRefNet foi pago", calls.cutout.length === 0, calls.cutout);
  const aspect = cutAspectReal !== null ? cutAspectReal : ad1.cutAspect;

  // geometria REAL escolhida pelo motor (semente 0, com benefícios): mesma função usada pelo compositor
  const geo = await evaluate(`(() => { const E = window.NXStudio, hc = E.hybridComposition('9:16', 0, ${aspect}, true); return hc ? hc.slot.box : null; })()`);
  ok("motor encontra composição válida para o recorte de teste (texto e produto sem sobreposição)", !!geo, geo);
  if (!geo) { console.log(`\nRESULTADO: ${pass} aprovados, ${fail} reprovados`); proc.kill(); server.close(); process.exit(1); }
  const prev = await evaluate(`(() => { const c=document.getElementById('preview'); return {w:c.width,h:c.height}; })()`);
  ok("preview 1080×1920 exato", prev.w === 1080 && prev.h === 1920, prev);
  // valor ESPERADO lido do próprio arquivo do recorte (funciona com o sintético e com recortes reais)
  const cutB64 = b64(cutBuf);
  const px = await evaluate(`(async () => { const c=document.getElementById('preview'), x=c.getContext('2d'), W=c.width, H=c.height;
    const g = ${JSON.stringify(geo)};
    const im = new Image(); im.src = 'data:image/png;base64,${cutB64}'; await im.decode();
    const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cc = cv.getContext('2d'); cc.drawImage(im, 0, 0);
    const cutAt = (fx, fy) => { const u = (fx - g.x0) / (g.x1 - g.x0), v = (fy - g.y0) / (g.y1 - g.y0);
      return Array.from(cc.getImageData(Math.min(im.width-1, Math.floor(u*im.width)), Math.min(im.height-1, Math.floor(v*im.height)), 1, 1).data); };
    const at = (fx, fy) => Array.from(x.getImageData(Math.round(fx*W), Math.round(fy*H), 1, 1).data);
    const cx = (g.x0 + g.x1) / 2, cy = (g.y0 + g.y1) / 2;
    // média de uma janela 9×9 do produto (no preview) comparada à média da MESMA região no recorte original:
    // um único pixel depende da amostragem da reamostragem em texturas finas (vidro, metal)
    const avgPrev = (fx, fy) => { let s = [0,0,0], n = 0; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const d = x.getImageData(Math.round(fx*W)+i, Math.round(fy*H)+j, 1, 1).data; s[0]+=d[0]; s[1]+=d[1]; s[2]+=d[2]; n++; } return s.map(v => v / n); };
    const avgCut = (fx, fy) => { let s = [0,0,0], n = 0; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const u = (fx + i/W - g.x0) / (g.x1 - g.x0), v = (fy + j/H - g.y0) / (g.y1 - g.y0); const d = cc.getImageData(Math.min(im.width-1, Math.max(0, Math.floor(u*im.width))), Math.min(im.height-1, Math.max(0, Math.floor(v*im.height))), 1, 1).data; s[0]+=d[0]; s[1]+=d[1]; s[2]+=d[2]; n++; } return s.map(v => v / n); };
    const mPrev = avgPrev(cx, cy), mCut = avgCut(cx, cy);
    // ponto dentro da caixa onde o recorte é TRANSPARENTE (alfa < 8) — procura por varredura
    let tp = null; for (let i = 0; i < 40 && !tp; i++) for (let j = 0; j < 40 && !tp; j++) { const fx = g.x0 + (i/40)*(g.x1-g.x0)*0.5, fy = g.y0 + (j/40)*(g.y1-g.y0)*0.5; if (cutAt(fx, fy)[3] < 8) tp = [fx, fy]; }
    return { centro: mPrev, centroCut: mCut, canto: tp ? at(tp[0], tp[1]) : null, cantoCut: tp ? cutAt(tp[0], tp[1]) : null, abaixo: at(cx, g.y1 + 0.004), fora: at(0.97, 0.97) }; })()`);
  const near = (a, b, t) => a.slice(0, 3).every((v, i) => Math.abs(v - b[i]) <= t);
  ok("PRODUTO: média 9×9 no centro = média da MESMA região do recorte original (sem redesenho; tolerância ±6)", near(px.centro, px.centroCut, 6), { preview: px.centro.map((v) => Math.round(v)), recorte: px.centroCut.map((v) => Math.round(v)) });
  ok("fora do recorte (alfa 0) mostra o cenário, não o produto", px.canto && near(px.canto, PLATE_RGB, 2), px.canto);
  ok("sombra de contato sob a base do produto (mais escura que o cenário)", px.abaixo.slice(0, 3).every((v, i) => v < PLATE_RGB[i] - 10), px.abaixo);
  ok("cenário fora da zona do produto não recebe cor do produto", px.fora.slice(0, 3).join(",") === PLATE_RGB.join(","), px.fora);
  ok("produto dentro da zona segura de 72,5% da altura", geo.y1 <= 0.725 + 1e-9, geo);

  // evidência visual (opcional): preview gerado pelo pipeline híbrido
  if (process.env.NX_EVIDENCIA_DIR) {
    const data = await evaluate(`document.getElementById('preview').toDataURL('image/png')`);
    fs.mkdirSync(process.env.NX_EVIDENCIA_DIR, { recursive: true });
    fs.writeFileSync(path.join(process.env.NX_EVIDENCIA_DIR, "hibrido-preview-9x16.png"), Buffer.from(String(data).split(",")[1], "base64"));
    console.log("  • evidência gravada em " + process.env.NX_EVIDENCIA_DIR);
  }

  // ── 2) exportação continua bloqueada até a validação visual humana ──
  ok("exportação BLOQUEADA antes da validação visual humana", await evaluate("document.getElementById('btnPng').disabled && document.getElementById('btnJpg').disabled"));
  await evaluate("(document.getElementById('btnVisualOk').click(), true)");
  ok("exportação liberada somente após a validação visual humana", await evaluate("!document.getElementById('btnPng').disabled"));

  // ── 3) produto VESTÍVEL (moda) ⇒ caminho anterior, sem híbrido ──
  await fill("niche", "moda praia biquíni");
  await evaluate("document.getElementById('btnGenerate').click(); 1");
  await waitFor("/Imagens prontas|Falha/.test(document.getElementById('msgRun').textContent)", 40000);
  const adW = calls.ad[calls.ad.length - 1] || {};
  ok("vestível (moda): chamada SEM híbrido (caminho contextual anterior)", calls.ad.length === 2 && adW.hybrid === false, adW);

  // ── 4) produto RÍGIDO sem recorte transparente ⇒ bloqueio ANTES de qualquer cobrança ──
  await uploadProduct(OPAQUE_PRODUCT, "produto-sem-recorte.png");
  await waitFor("/sem recorte transparente/.test(document.getElementById('msgProduct').textContent)", 10000);
  await fill("niche", "relógio masculino");
  const antes = calls.ad.length;
  await evaluate("document.getElementById('btnGenerate').click(); 1");
  ok("rígido sem recorte: bloqueio com mensagem e NENHUMA chamada paga", await waitFor("/Produto rígido: envie um PNG/.test(document.getElementById('msgRun').textContent)", 8000) && calls.ad.length === antes, { msg: await evaluate("document.getElementById('msgRun').textContent"), chamadas: calls.ad.length - antes });

  console.log("\n" + (errors.length ? "erros de página: " + JSON.stringify(errors) : "sem erros de página"));
  console.log(`\nRESULTADO: ${pass} aprovados, ${fail} reprovados`);
  proc.kill(); server.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("✘ erro no teste:", e.message); process.exit(1); });
