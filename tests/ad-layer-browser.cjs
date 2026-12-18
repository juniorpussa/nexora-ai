// Teste de navegador (Chrome headless via CDP) da camada publicitária.
// Renderiza 3 composições homologadas (perfume, relógio, biquíni) pelo MESMO render da prévia,
// verifica que a fotografia de fundo não muda fora das áreas de texto e exporta PNG 1080x1920.
// Textos abaixo são SOMENTE de homologação, montados a partir dos dados do produto (nada é copiado automaticamente).
// Não faz chamadas pagas nem chamadas de rede externas. Servidor local apenas para o teste.
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process"), http = require("http");
const ROOT = path.join(__dirname, "..");
const OUT = "C:/Users/JoséP/studio-homolog/anuncio";
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { ".html": "text/html", ".js": "application/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json" };

const CFGS = [
  { name: "perfume-luxo-dourado", src: "/nexora-cinematic-core/evidencia-homologacao/perfume-v8-aprovada-9.5-commit-5f22d70.png",
    product: { productName: "Perfume", benefits: ["Frasco de cristal azul", "Detalhes dourados artesanais"], niche: "perfume", audience: "" },
    opts: { format: "9:16", style: "luxo-dourado", platform: "instagram", seed: 0 },
    layers: { headline: { text: "Sofisticação que se percebe de longe", highlights: ["cristal", "dourados"] },
      complement: { text: "Frasco de cristal azul · Detalhes dourados artesanais" },
      cta: { text: "Garanta o seu hoje" } } },
  { name: "relogio-cinematografico", src: "/nexora-cinematic-core/references/v7/final-v7-relogio-1-1080x1920.png",
    product: { productName: "Relógio", benefits: ["Aço inoxidável preto", "Cronógrafo esportivo"], niche: "relogio", audience: "" },
    opts: { format: "9:16", style: "cinematografico", platform: "instagram", seed: 1 },
    layers: { headline: { text: "Um detalhe que muda a sua presença", highlights: ["preto", "cronógrafo"] },
      complement: { text: "Aço inoxidável preto · Cronógrafo esportivo" },
      cta: { text: "Garanta o seu hoje" } } },
  { name: "biquini-tropical", src: "/nexora-cinematic-core/references/v8/final-v8-biquini-1-1080x1920.png",
    product: { productName: "Biquíni", benefits: ["Duas peças rosa", "Modelo triangular"], niche: "moda praia", audience: "" },
    opts: { format: "9:16", style: "tropical", platform: "instagram", seed: 2 },
    layers: { headline: { text: "Feito para quem não passa despercebido", highlights: ["triangular", "rosa"] },
      complement: { text: "Duas peças rosa · Modelo triangular" },
      cta: { text: "Garanta o seu hoje" } } }
];

const OFF = { headline: { enabled: false }, complement: { enabled: false }, cta: { enabled: false }, brand: { enabled: false }, whatsapp: { enabled: false } };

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
  const proc = cp.spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--allow-file-access-from-files", `--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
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
        const c = ${JSON.stringify(c)}; const OFF = ${JSON.stringify(OFF)};
        await NXAdHomolog.load(c.src, c.product, c.opts);
        NXAdHomolog.setLayers(c.layers);
        const png = NXAdHomolog.render();
        const rep = NXAdHomolog.report();
        const cv = document.getElementById('cv'), W = cv.width, H = cv.height, ctx = cv.getContext('2d');
        const withText = ctx.getImageData(0, 0, W, H).data.slice();
        NXAdHomolog.setLayers(OFF); NXAdHomolog.render();
        const bg = ctx.getImageData(0, 0, W, H).data;
        const boxes = Object.values(rep.boxes).map(b => ({ x: b.x - 60, y: b.y - 60, w: b.w + 120, h: b.h + 120 }));
        let diffOut = 0, diffIn = 0, samples = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const inside = boxes.some(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
          const p = (y * W + x) * 4;
          const d = Math.abs(withText[p] - bg[p]) + Math.abs(withText[p+1] - bg[p+1]) + Math.abs(withText[p+2] - bg[p+2]);
          if (inside) { if (d) diffIn++; } else if (d) diffOut++;
        }
        return { png, size: [W, H], overflow: rep.overflow, boxes: Object.keys(rep.boxes), diffForaDasAreasDeTexto: diffOut, pixelsDeTextoAlterados: diffIn };
      })()`;
      const r = await evaluate(expr);
      const file = path.join(OUT, c.name + "-1080x1920.png");
      fs.writeFileSync(file, Buffer.from(r.png.split(",")[1], "base64"));
      results.push({ name: c.name, file, size: r.size, overflow: r.overflow, boxes: r.boxes, fundoForaDasAreasDeTexto: r.diffForaDasAreasDeTexto === 0 ? "INALTERADO" : "ALTERADO:" + r.diffForaDasAreasDeTexto, pixelsDeTexto: r.pixelsDeTextoAlterados });
    }
  } finally { proc.kill(); server.close(); }
  let ok = results.every((r) => r.size[0] === 1080 && r.size[1] === 1920 && r.fundoForaDasAreasDeTexto === "INALTERADO" && r.overflow.length === 0);
  console.log(JSON.stringify({ resultados: results, erros: errors.slice(0, 5), aprovadoTecnico: ok }, null, 2));
  process.exit(ok && !errors.length ? 0 : 1);
})().catch((e) => { console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
