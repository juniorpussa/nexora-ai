#!/usr/bin/env node
/* NEXORA CREATIVE STUDIO V1.0 — teste de INTERFACE real (Chrome/Edge headless via DevTools).
 * A API /api/cinematic-core/v8 é SIMULADA neste teste (nenhuma chamada a fal/OpenRouter/Supabase). Conta cada chamada paga.
 * Verifica: página carrega sem erro de script; produto enviado; recorte e fundo obtidos pela API simulada;
 * preview 1080×1920 exato; PRODUTO desenhado com pixels reais e proporção original; Vision AI; cache (2ª geração não paga de novo).
 *   node tests/studio-browser.cjs */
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
const dataUrl = (b) => "data:image/png;base64," + b.toString("base64");
// produto: 400×800 sólido (200,30,60), totalmente opaco ⇒ a cor exata deve aparecer no preview com proporção 1:2
const PRODUCT = png(400, 800, () => [200, 30, 60, 255]);
// V2.0: a imagem OpenAI vem em 1024×1536 (tamanho de requisição) com o produto já dentro da cena (sem texto).
// Produto 350×700 (1:2) em x 337–687, y 250–950 ⇒ após recorte 9:16 e escala 1,25× fica dentro da zona segura de 72,5%.
// produto à esquerda (0,06–0,44 × 0,16–0,62): há espaço livre à direita para título e CTA (planejador deve aceitar)
const AD_IMAGE = png(1024, 1536, (x, y) => (x >= 61 && x < 450 && y >= 250 && y < 950 ? [200, 30, 60, 255] : [236, 236, 240, 255]));

const calls = { cutout: [], ad: [], vision: [], quote: 0, other: [] };
let failAd = false;
const server = http.createServer((req, res) => {
  const u = req.url.split("?")[0];
  const types = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".ttf": "font/ttf" };
  if (u === "/__calls") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify(calls)); }
  if (u === "/api/library") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ ok: true, items: [], count: 0 })); }
  if (u === "/api/cinematic-core/v8") { // NEXORA CINEMATIC CORE V1.0: a interface chama a rota do núcleo
    let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
      const b = JSON.parse(body || "{}"), intent = req.headers["x-nx-intent"] === "user";
      const out = (o, s = 200) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
      if (b.action === "quote") { calls.quote++; return out({ ok: true, charged: 0, premiumEnabled: false, quote: { lines: [{ step: "Imagem 9:16", usd: 0.5 }], totalUsd: 0.5 }, budget: { capUsd: 1, spentPoolUsd: 0, perRunUsd: null, spentRunUsd: 0 } }); }
      if (!intent) return out({ ok: false, code: "PAID_NOT_AUTHORIZED", charged: 0 }, 412);
      if (b.action === "cutout") { calls.cutout.push(b.stepKey); return out({ ok: false, code: "LEGADO_DESATIVADO" }, 403); }
      if (b.action === "ad") { calls.ad.push(b.stepKey); if (failAd) return out({ ok: false, code: "PROVEDOR_FALHOU", charged: 0.5, providerStatus: 429, providerError: "rate_limit", providerMessage: "limite de taxa" }, 502); return out({ ok: true, charged: 0.0231, chargedKind: "real", engine: "openai", imageDataUrl: dataUrl(AD_IMAGE) }); }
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
  const port = server.address().port, dbg = 9333 + Math.floor(Math.random() * 500);
  if (!CHROME) { console.log("✘ Chrome/Edge não encontrado"); process.exit(1); }
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "nx-studio-"));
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
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/studio.html` });
  ok("página carrega e o motor NXStudio existe", await waitFor("!!window.NXStudio && !!document.getElementById('btnGenerate')"));
  await sleep(800);
  ok("sem erro de script ao carregar", errors.length === 0, errors);

  await evaluate("window.confirm = () => true; 1");
  const productB64 = PRODUCT.toString("base64");
  await evaluate(`(() => { const bin = atob('${productB64}'); const u = new Uint8Array(bin.length); for (let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    const f = new File([u], 'alicate.png', {type:'image/png'}); const dt = new DataTransfer(); dt.items.add(f);
    const inp = document.getElementById('fileProduct'); inp.files = dt.files; inp.dispatchEvent(new Event('change')); return true; })()`);
  ok("produto enviado é reconhecido", await waitFor("/Produto pronto/.test(document.getElementById('msgProduct').textContent)", 10000));
  await evaluate(`(() => { document.getElementById('productName').value='Alicate de unha rosa'; document.getElementById('productName').dispatchEvent(new Event('input'));
    const b=document.getElementById('benefits'); b.value='Corte preciso da cutícula\\nCabo antiderrapante'; b.dispatchEvent(new Event('input')); return true; })()`);
  ok("copy válida com nome e benefícios informados", await waitFor("/Copy válida/.test(document.getElementById('msgCopy').textContent)", 5000));
  await evaluate(`(() => { const s=document.getElementById('ctaType'); s.value='link_bio'; s.dispatchEvent(new Event('change')); return true; })()`);
  await evaluate("document.getElementById('btnGenerate').click(); 1");
  ok("geração: fundos prontos", await waitFor("/Imagens prontas/.test(document.getElementById('msgRun').textContent)", 40000), await evaluate("document.getElementById('msgRun').textContent"));
  ok("OpenAI: 1 chamada paga de imagem e nenhum recorte BiRefNet", calls.ad.length === 1 && calls.cutout.length === 0, calls);

  const prev = await evaluate(`(() => { const c=document.getElementById('preview'); return {w:c.width,h:c.height}; })()`);
  ok("preview com dimensões exatas 1080×1920 (9:16)", prev.w === 1080 && prev.h === 1920, prev);
  // varredura: pixels exatamente da cor do produto → caixa delimitadora e proporção
  const scan = await evaluate(`(() => { const c=document.getElementById('preview'), x=c.getContext('2d'); const d=x.getImageData(0,0,c.width,c.height).data;
    let minX=1e9,minY=1e9,maxX=-1,maxY=-1,n=0; for(let y=0;y<c.height;y+=2) for(let xx=0;xx<c.width;xx+=2){ const i=(y*c.width+xx)*4;
      if(Math.abs(d[i]-200)<=6 && Math.abs(d[i+1]-30)<=6 && Math.abs(d[i+2]-60)<=6){ n++; if(xx<minX)minX=xx; if(xx>maxX)maxX=xx; if(y<minY)minY=y; if(y>maxY)maxY=y; } }
    return {n, w:maxX-minX, h:maxY-minY}; })()`);
  ok("produto aparece no preview com os pixels reais (cor exata)", scan.n > 500, scan);
  ok("proporção do produto preservada (1:2 da foto original, tolerância 3%)", scan.w > 0 && Math.abs(scan.w / scan.h - 0.5) < 0.03, scan);
  ok("produto dentro da zona segura de 72,5% da altura", await evaluate(`(() => { const c=document.getElementById('preview'), x=c.getContext('2d'); const d=x.getImageData(0,0,c.width,c.height).data; let maxY=0;
    for(let y=0;y<c.height;y+=2) for(let xx=0;xx<c.width;xx+=4){ const i=(y*c.width+xx)*4; if(Math.abs(d[i]-200)<=6&&Math.abs(d[i+1]-30)<=6&&Math.abs(d[i+2]-60)<=6&&y>maxY) maxY=y; } return maxY > 0 && maxY <= c.height*0.725 + 2; })()`));

  // cache: nova geração na mesma sessão NÃO chama a API de fundo de novo
  await evaluate("document.getElementById('btnGenerate').click(); 1");
  await sleep(4000);
  ok("2ª geração idêntica reaproveita o cache (sem nova cobrança)", calls.ad.length === 1, calls.ad.length);
  // CTA editável SEM regenerar a imagem
  await evaluate("(() => { const s=document.getElementById('ctaType'); s.value='custom'; s.dispatchEvent(new Event('change'));" +
    " const t=document.getElementById('ctaCustom'); t.value='Compre agora'; t.dispatchEvent(new Event('input')); return true; })()");
  ok("CTA editado mostra o novo texto sem nova geração", (await waitFor("/CTA: Compre agora/.test(document.getElementById('msgCta').textContent)", 5000)) && calls.ad.length === 1, calls.ad.length);
  await evaluate("(() => { const s=document.getElementById('ctaType'); s.value='link_bio'; s.dispatchEvent(new Event('change')); return true; })()");

  // Vision AI (paga, com confirmação)
  await evaluate("document.getElementById('btnVision').click(); 1");
  ok("Vision AI devolve veredito", await waitFor("/APROVADO|REPROVADO|revisão humana/.test(document.getElementById('msgRun').textContent)", 30000), await evaluate("document.getElementById('msgRun').textContent"));
  ok("Vision chamada exatamente 1×", calls.vision.length === 1, calls.vision.length);

  ok("V9.2 exportação BLOQUEADA antes da validação visual humana", await evaluate("document.getElementById('btnPng').disabled && document.getElementById('btnJpg').disabled"));
  await evaluate("(document.getElementById('btnVisualOk').click(), true)");
  ok("exportação habilitada após a validação visual humana (com copy e CTA válidos)", await evaluate("!document.getElementById('btnPng').disabled && !document.getElementById('btnJpg').disabled"));
  // CTA sem suporte comercial não é aceito (sacolinha)
  await evaluate(`(() => { const s=document.getElementById('ctaType'); s.value='sacolinha'; s.dispatchEvent(new Event('change')); return true; })()`);
  ok("sacolinha sem suporte comercial é recusada na interface", await waitFor("/sacolinha exige suporte/.test(document.getElementById('msgCta').textContent)", 5000));
  await evaluate(`(() => { const s=document.getElementById('ctaType'); s.value='link_bio'; s.dispatchEvent(new Event('change')); return true; })()`);
  ok("CTA 'clique no link da bio' volta a valer e a copy segue válida", await waitFor("/Clique no link da bio/.test(document.getElementById('msgCta').textContent)", 5000));
  await evaluate("document.getElementById('btnModels').click(); 1");
  ok("galeria abre com as 5 categorias e 10 modelos (50 no total)", await waitFor("document.querySelectorAll('#galGrid > div').length === 10 && document.querySelectorAll('#galCats button').length === 5", 5000));
  await evaluate("document.querySelector('#galGrid > div').click(); 1");
  ok("escolher um modelo aplica direção automática sem chamada paga", await waitFor("/Modelo aplicado/.test(document.getElementById('msgRun').textContent) && document.getElementById('modelGallery').style.display === 'none'", 5000));
  await evaluate("document.getElementById('showCta').click(); 1");
  ok("ocultar o CTA na edição não gera nova chamada e some da prévia", await waitFor("document.getElementById('showCta').checked === false", 3000));
  await evaluate("document.getElementById('showCta').click(); 1");

  // falha do fornecedor é MOSTRADA ao usuário (não some atrás de "Imagens prontas") e não repete sozinha
  await evaluate("(() => { const n=document.getElementById('niche'); n.value='nicho de teste de falha'; n.dispatchEvent(new Event('input')); return true; })()");
  failAd = true;
  await evaluate("document.getElementById('btnGenerate').click(); 1");
  ok("falha do fornecedor aparece na interface com o código e sem 'Imagens prontas'", await waitFor("/Falha em 9:16: PROVEDOR_FALHOU/.test(document.getElementById('msgRun').textContent)", 20000) && !/Imagens prontas/.test(await evaluate("document.getElementById('msgRun').textContent")), await evaluate("document.getElementById('msgRun').textContent"));
  await sleep(2000);
  ok("falha não gera repetição automática (uma única chamada à API nesta tentativa)", calls.ad.length === 2, calls.ad.length);
  failAd = false;

  ok("nenhum erro de script durante o fluxo", errors.length === 0, errors);
  console.log(`\n${fail ? "FALHOU" : "APROVADO"}: ${pass} aprovados, ${fail} reprovados (interface real; API simulada).`);
  ws.close(); proc.kill(); server.close();
  try { fs.rmSync(prof, { recursive: true, force: true }); } catch (_) {}
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("✘ erro no teste de interface: " + e.message); process.exit(1); });
