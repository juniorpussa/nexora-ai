// Teste de navegador (Chrome headless via CDP) da camada publicitária V1.0.
// Gera 9 composições (3 produtos × 3 sugestões). O copy vem do PRÓPRIO motor a partir dos dados do produto;
// nenhum texto de referência é usado. Sem chamadas de IA paga e sem rede externa (servidor local só para o teste).
// Verifica: fotografia inalterada (pixel a pixel contra o recorte original), textos fora da fotografia,
// atualização instantânea da prévia sem recarregar a imagem, exportação 1080x1920 e ausência de sobreposição indevida.
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process"), http = require("http");
const ROOT = path.join(__dirname, "..");
const OUT = "C:/Users/JoséP/studio-homolog/anuncio";
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json" };

const PRODUTOS = [
  { key: "perfume", src: "fotos/perfume.jpg", product: { productName: "Perfume", benefits: ["Frasco de cristal azul", "Detalhes dourados artesanais"], niche: "perfume", audience: "" } },
  { key: "relogio", src: "fotos/relogio.jpg", product: { productName: "Relógio", benefits: ["Aço inoxidável preto", "Cronógrafo esportivo"], niche: "relógio", audience: "" } },
  { key: "biquini", src: "fotos/biquini.jpg", product: { productName: "Biquíni", benefits: ["Duas peças rosa", "Modelo triangular"], niche: "moda praia", audience: "" } }
];
const CFGS = [];
PRODUTOS.forEach((p) => [0, 1, 2].forEach((i) => CFGS.push({ name: `${p.key}-opcao${i + 1}`, src: p.src, product: p.product, setIndex: i })));

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  if (!CHROME) throw new Error("Chrome/Edge não encontrado");
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  fs.mkdirSync(OUT, { recursive: true });
  const dbg = 9300 + Math.floor(Math.random() * 500), prof = fs.mkdtempSync(path.join(os.tmpdir(), "nx-ad-"));
  const proc = cp.spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", `--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
  let tabs = null; for (let i = 0; i < 60 && !tabs; i++) { await sleep(250); try { tabs = await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json(); } catch (_) {} }
  const page = tabs.find((t) => t.type === "page"); const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pend = new Map(); const errors = [];
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || "erro"); };
  const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "eval"); return r.result.result.value; };

  const results = [];
  try {
    await send("Page.enable"); await send("Runtime.enable");
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/anuncio/index.html` });
    for (let i = 0; i < 40; i++) { await sleep(250); if (await evaluate("!!window.NXAdHomolog").catch(() => false)) break; }
    for (const c of CFGS) {
      const expr = `(async () => {
        const c = ${JSON.stringify(c)};
        await NXAdHomolog.load(c.src, c.product, { format: "9:16", platform: "instagram", setIndex: c.setIndex });
        const img = NXAdHomolog.image();
        const textosIniciais = NXAdHomolog.state();
        const cv = document.getElementById('cv'), W = 1080, H = 1920;
        const ctx = cv.getContext('2d');
        // 1) composição completa
        const png = NXAdHomolog.render();
        const rep = NXAdHomolog.report();
        const withText = ctx.getImageData(0, 0, W, H).data.slice();
        // 2) mesma composição sem textos e sem sobreposição (fundo + overlay)
        const st = NXAdHomolog.state();
        NXAdHomolog.setLayers({ headline: { enabled: false }, complement: { enabled: false }, cta: { enabled: false }, brand: { enabled: false }, whatsapp: { enabled: false } });
        NXAdHomolog.render();
        const bg = ctx.getImageData(0, 0, W, H).data.slice();
        // 3) fotografia pura contra recorte cover independente
        const cleanPng = NXAdHomolog.renderClean();
        const ref = document.createElement('canvas'); ref.width = W; ref.height = H;
        const rc = ref.getContext('2d'); const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
        const dw = img.naturalWidth * s, dh = img.naturalHeight * s, sx = (dw - W) / 2 / s, sy = (dh - H) / 2 / s;
        rc.drawImage(img, sx, sy, W / s, H / s, 0, 0, W, H);
        const refD = rc.getImageData(0, 0, W, H).data;
        let diffFundoPuro = 0;
        NXAdHomolog.renderClean(); const pd = ctx.getImageData(0, 0, W, H).data;
        for (let p = 0; p < pd.length; p += 4) if (Math.abs(pd[p]-refD[p]) + Math.abs(pd[p+1]-refD[p+1]) + Math.abs(pd[p+2]-refD[p+2]) > 0) diffFundoPuro++;
        // 4) textos fora das áreas: diferença entre composição com e sem textos
        NXAdHomolog.setLayers({ headline: { enabled: true }, complement: { enabled: true }, cta: { enabled: true }, brand: { enabled: true }, whatsapp: { enabled: true } });
        NXAdHomolog.render();
        const boxes = Object.values(rep.boxes).filter(Boolean).map(b => ({ x: b.x - 60, y: b.y - 60, w: b.w + 120, h: b.h + 120 }));
        let diffOut = 0, diffIn = 0;
        const wt = ctx.getImageData(0, 0, W, H).data;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const p = (y * W + x) * 4;
          const d = Math.abs(wt[p]-bg[p]) + Math.abs(wt[p+1]-bg[p+1]) + Math.abs(wt[p+2]-bg[p+2]);
          const inside = boxes.some(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
          if (inside) { if (d) diffIn++; } else if (d) diffOut++;
        }
        // 5) edição instantânea: troca de texto altera a prévia sem recarregar a imagem
        const before = NXAdHomolog.render();
        NXAdHomolog.setText('headline', 'TESTE DE PRÉVIA INSTANTÂNEA');
        const after = NXAdHomolog.render();
        const sameImg = NXAdHomolog.image() === img;
        const st2 = textosIniciais;
        return {
          png, cleanPng, size: [cv.width, cv.height], overflow: rep.overflow, boxes: Object.keys(rep.boxes),
          design: st2.design, categoria: st2.category, textos: { headline: st2.layers.headline.text, complement: st2.layers.complement.text, cta: st2.layers.cta.text },
          diffFundoPuro, diffForaDosTextos: diffOut, pixelsDeTextoAlterados: diffIn,
          previaAtualizou: before !== after, imagemNaoRecarregada: sameImg
        };
      })()`;
      const r = await evaluate(expr);
      const base = path.join(OUT, c.name);
      fs.writeFileSync(base + "-1080x1920.png", Buffer.from(r.png.split(",")[1], "base64"));
      fs.writeFileSync(base + "-SEM-TEXTO.png", Buffer.from(r.cleanPng.split(",")[1], "base64"));
      results.push({
        name: c.name, size: r.size, overflow: r.overflow, boxes: r.boxes, familia: r.design && r.design.familyLabel, layout: r.design && r.design.layout,
        scoreSobreposicao: r.design && r.design.score, piorCelula: r.design && r.design.worst,
        sobreposicao: r.design && r.design.sobreposicao, textos: r.textos, fundoPuroIdentico: r.diffFundoPuro === 0,
        foraDosTextosIdentico: r.diffForaDosTextos === 0, previaAtualizou: r.previaAtualizou, imagemNaoRecarregada: r.imagemNaoRecarregada
      });
    }
  } finally { proc.kill(); server.close(); }
  const ok = results.every((r) => r.size[0] === 1080 && r.size[1] === 1920 && r.fundoPuroIdentico && r.foraDosTextosIdentico && r.previaAtualizou && r.imagemNaoRecarregada && r.overflow.length === 0 && !r.sobreposicao);
  console.log(JSON.stringify({ resultados: results, erros: errors.slice(0, 5), aprovadoTecnico: ok }, null, 2));
  process.exit(ok && !errors.length ? 0 : 1);
})().catch((e) => { console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
