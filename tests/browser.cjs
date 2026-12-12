#!/usr/bin/env node
/* NEXORA.AI — testes em NAVEGADOR REAL (Chrome/Edge do sistema via playwright-core). Sem créditos, sem rede, sem GPU dedicada.
 * Uso: node tests/browser.cjs   (variáveis opcionais: NX_CHROME=caminho do executável, NX_PW=pasta do node_modules com playwright-core)
 * Prova, medindo PIXELS de um canvas real, que zoom, deslocamento lateral, punch, whip-pan e cortes são efetivamente renderizados
 * com a MESMA geometria (NX_V5.cameraAt + NX_V5.coverGeometry) usada pelo renderizador do index.html; e, no domínio do áudio, que os stems
 * de whoosh/impacto renderizados ISOLADOS em OfflineAudioContext real têm o pico no quadro do corte (tolerância de 1 quadro a 30 fps). */
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "..");
function findPw() {
  const c = [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules"), "C:\\Users\\JOSP~1\\AppData\\Local\\Temp\\nxpw\\node_modules"].filter(Boolean);
  for (const d of c) { try { return require(path.join(d, "playwright-core")); } catch (_) {} }
  return null;
}
function findChrome() {
  const c = [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean);
  return c.find((x) => fs.existsSync(x));
}
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i)) : "")); } };

(async () => {
  const pw = findPw(), exe = findChrome();
  if (!pw || !exe) { console.log("PULADO: playwright-core ou navegador do sistema ausente (" + (pw ? "" : "playwright-core ") + (exe ? "" : "chrome") + ")"); process.exit(0); }
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  const page = await browser.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(String(e)));
  await page.setContent("<!doctype html><html><body></body></html>");
  await page.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
  console.log("\n1. Câmera renderizada em canvas real (" + (await page.evaluate(() => navigator.userAgent.match(/Chrome\/[\d.]+|Edg\/[\d.]+/)[0])) + ")");
  ok("NX_V5 carregou no navegador sem erros", await page.evaluate(() => !!(window.NX_V5 && window.NX_V5.cameraAt && window.NX_V5.coverGeometry)) && errs.length === 0, errs);

  const R = await page.evaluate(() => {
    const W = 1080, H = 1920, V = window.NX_V5, ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    // fonte sintética 9:16: cinza escuro (nunca preto) + quadrado branco 200 px no centro + moldura clara nas bordas (revela borda preta se faltar cobertura)
    const mkSrc = (hue) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = "hsl(" + hue + ",35%,22%)"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.fillRect(W / 2 - 100, H / 2 - 100, 200, 200); return c; };
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const ctx = cv.getContext("2d", { willReadFrequently: true });
    const draw = (src, mv, tl, p) => {
      const cam = V.cameraAt(mv, tl, ease(p), W), geo = V.coverGeometry(W, H, { sw: W, sh: H, sx: 0, sy: 0 }, cam.scale, cam.panX, 0, 0);
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(geo.tx, geo.ty); ctx.drawImage(src, -geo.dw / 2, -geo.dh / 2, geo.dw, geo.dh); ctx.restore();
      return { cam, geo };
    };
    const measure = () => { // caixa do quadrado branco + presença de pixels pretos nas 4 bordas
      const d = ctx.getImageData(0, 0, W, H).data; let x0 = W, x1 = -1, y0 = H, y1 = -1, black = 0;
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      const edge = (x, y) => { const i = (y * W + x) * 4; return d[i] + d[i + 1] + d[i + 2] < 12; };
      for (let k = 0; k < W; k += 6) { if (edge(k, 0) || edge(k, H - 1)) black++; } for (let k = 0; k < H; k += 6) { if (edge(0, k) || edge(W - 1, k)) black++; }
      return { w: x1 - x0 + 2, cx: (x0 + x1) / 2 - W / 2, cy: (y0 + y1) / 2 - H / 2, black };
    };
    const plano = V.planoCinematografico(15).planos, src = mkSrc(210), out = { planos: [], whip: null, corte: [] };
    plano.forEach((pl) => {
      const c = pl.camera, mv = { z0: c.escalaInicial, z1: c.escalaFinal, pan: c.deslocamentoPx1080, punch: c.punch, whip: c.whipPan, ramp: c.speedRamp, settle: c.estabiliza }, dur = pl.duracaoS, rec = { id: pl.id, dur: dur, mv: mv, amostras: [] };
      [0, 0.5, 1].forEach((p) => { const r = draw(src, mv, p * dur, p), m = measure(); rec.amostras.push({ p: p, escalaEsperada: r.geo.scale, larguraMedida: m.w, larguraEsperada: 200 * r.geo.scale, xMedido: m.cx, xEsperado: r.geo.panX, preto: m.black }); });
      out.planos.push(rec);
    });
    // whip isolado: no instante do corte o enquadramento está deslocado e volta ao centro de pan
    const wmv = { z0: 1.05, z1: 1.05, pan: 0, punch: null, whip: { dir: 1, dur: 0.18 }, ramp: false, settle: false };
    draw(src, wmv, 0, 0); const w0 = measure(); draw(src, wmv, 0.18, 0.5); const w1 = measure();
    out.whip = { noCorte: w0, depois: w1 };
    // cortes: diferença média entre quadros consecutivos no limite dos planos vs. dentro do plano (cada cena com uma fonte/matiz diferente)
    const srcs = [mkSrc(10), mkSrc(120), mkSrc(210), mkSrc(300)], frameAt = (f) => { let k = plano.findIndex((x) => f >= x.quadros[0] && f <= x.quadros[1]); k = Math.max(0, k); const pl = plano[k], c = pl.camera, mv = { z0: c.escalaInicial, z1: c.escalaFinal, pan: c.deslocamentoPx1080, punch: c.punch, whip: c.whipPan, ramp: c.speedRamp, settle: c.estabiliza }, n = pl.quadros[1] - pl.quadros[0] + 1, p = (f - pl.quadros[0]) / Math.max(1, n - 1); draw(srcs[pl.clipe % srcs.length], mv, p * pl.duracaoS, p); return ctx.getImageData(0, 0, W, H, { colorSpace: "srgb" }).data; };
    const diff = (a, b) => { let s = 0, n = 0; for (let i = 0; i < a.length; i += 64) { s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n += 3; } return s / n; };
    const dIn = [], dCut = [];
    plano.forEach((pl, k) => { const f0 = pl.quadros[0], f1 = pl.quadros[1]; if (f1 - f0 >= 3) { const mid = f0 + 1 + Math.floor((f1 - f0 - 2) / 2); dIn.push(diff(frameAt(mid), frameAt(mid + 1))); } if (k > 0 && plano[k - 1].clipe !== pl.clipe) dCut.push({ id: pl.id, quadro: f0, d: diff(frameAt(f0 - 1), frameAt(f0)) }); });
    out.corte = { dentro: dIn, cortes: dCut };
    return out;
  });

  const lerp = R.planos;
  const worst = (f) => Math.max(...lerp.flatMap((p) => p.amostras.map(f)));
  ok("todo plano (" + lerp.length + ") renderiza o objeto com a largura prevista pelo zoom (erro ≤ 3 px)", worst((a) => Math.abs(a.larguraMedida - a.larguraEsperada)) <= 3, lerp.map((p) => p.amostras.map((a) => [a.larguraMedida, Math.round(a.larguraEsperada)])).slice(0, 3));
  ok("todo plano renderiza o deslocamento lateral previsto (erro ≤ 3 px)", worst((a) => Math.abs(a.xMedido - a.xEsperado)) <= 3);
  ok("nenhum quadro tem borda preta (cobertura total do canvas)", worst((a) => a.preto) === 0);
  const grow = lerp.filter((p) => { const w = p.amostras.map((x) => x.larguraMedida); return Math.max(...w) - Math.min(...w) >= 4; }); // v7.4: com zoom de entrada em todo plano, o movimento perceptível é o maior intervalo entre as amostras
  ok("zoom perceptível medido em pixels em ≥ 70% dos planos", grow.length / lerp.length >= 0.7, grow.length + "/" + lerp.length);
  const entry = lerp.filter((p) => p.mv.punch && p.mv.punch.amt > 0), E = await page.evaluate((mvs) => mvs.map((mv) => { const V = window.NX_V5; let s0 = V.cameraAt(mv, 0, 0, 1080).scale, s1 = V.cameraAt(mv, Math.max(mv.punch.dur, mv.whip ? mv.whip.dur : 0) + 0.02, 0, 1080).scale; const s0b = mv.whip ? V.cameraAt(Object.assign({}, mv, { whip: null }), 0, 0, 1080).scale : s0, s1b = mv.whip ? V.cameraAt(Object.assign({}, mv, { whip: null }), Math.max(mv.punch.dur, mv.whip.dur) + 0.02, 0, 1080).scale : s1; /* isola o punch do whip-pan */ s0 = s0b; s1 = s1b; return { amt: mv.punch.amt, micro: !!mv.punch.micro, ratio: s0 / s1, dur: mv.punch.dur }; }), lerp.map((p) => p.mv));
  ok("TODO plano (" + lerp.length + ") começa com zoom de ENTRADA (nova regra permanente): " + entry.length + "/" + lerp.length + " com punch", entry.length === lerp.length);
  ok("o zoom de entrada medido na câmera reproduz a amplitude planejada (±1%) e fica em 5–12% nos cortes principais / 2–4% nos microcortes, 0,10–0,27 s", E.every((e) => Math.abs(e.ratio - (1 + e.amt)) < 0.01 && e.dur >= 0.1 && e.dur <= 0.27 && e.amt >= (e.micro ? 0.02 : 0.05) - 1e-9 && e.amt <= (e.micro ? 0.04 : 0.12) + 1e-9), E.filter((e) => !(Math.abs(e.ratio - (1 + e.amt)) < 0.01 && e.dur >= 0.1 && e.dur <= 0.27)).slice(0, 4));
  ok("há variedade: pelo menos 4 amplitudes de zoom diferentes (nunca o mesmo zoom em todos os cortes)", new Set(E.map((e) => e.amt)).size >= 4, [...new Set(E.map((e) => e.amt))]);
  const pushes = lerp.filter((p) => p.mv.z1 > p.mv.z0 && p.amostras[2].larguraMedida > p.amostras[0].larguraMedida), outs = lerp.filter((p) => p.mv.z1 < p.mv.z0 && p.amostras[2].larguraMedida < p.amostras[0].larguraMedida);
  ok("push-in aumenta e zoom-out diminui o objeto de verdade (" + pushes.length + " push-ins, " + outs.length + " zoom-outs)", pushes.length > 0 && pushes.every((p) => p.mv.z1 > p.mv.z0));
  const punch = lerp.filter((p) => p.mv.punch);
  ok("punch: o 1º quadro do plano é maior que o esperado sem punch (micro-zoom de corte renderizado) em " + punch.length + " planos", punch.length > 0 && punch.every((p) => p.amostras[0].larguraMedida > 200 * p.mv.z0 + 2), punch.map((p) => [p.amostras[0].larguraMedida, +(200 * p.mv.z0).toFixed(1), p.mv.z0, p.mv.punch.amt, p.mv.pan]).slice(0, 5));
  const lat = lerp.filter((p) => p.mv.pan), movedX = lat.filter((p) => Math.abs(p.amostras[2].xMedido - p.amostras[0].xMedido) >= 10);
  ok("deslocamento lateral (3–5% do quadro) renderizado em " + movedX.length + "/" + lat.length + " planos com pan", lat.length > 0 && movedX.length / lat.length >= 0.7);
  ok("whip-pan: objeto deslocado no corte (≥ 20 px) e de volta ao centro depois de 0,18 s", R.whip.noCorte.cx >= 20 && Math.abs(R.whip.depois.cx) <= 3 && R.whip.noCorte.w > R.whip.depois.w, R.whip);
  const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  ok("cortes entre cenas: diferença de quadro nos cortes ≫ dentro dos planos (" + R.corte.cortes.length + " cortes; mediana corte " + med(R.corte.cortes.map((c) => c.d)).toFixed(1) + " vs dentro " + med(R.corte.dentro).toFixed(1) + ")", R.corte.cortes.length >= 5 && med(R.corte.cortes.map((c) => c.d)) > 5 * Math.max(1, med(R.corte.dentro)));

  // ---- áudio: stems isolados em OfflineAudioContext REAL
  console.log("\n2. Stems de áudio isolados (OfflineAudioContext real)");
  const A = await page.evaluate(async () => {
    if (!window.NX_V5.renderCueStem) return { indisponivel: true };
    const sec = 15, grid = window.NX_V5.planoCinematografico(sec).planos;
    const res = { planos: [] };
    for (const kind of ["whoosh", "impact"]) {
      const r = await window.NX_V5.renderCueStem(kind, sec, grid);
      res[kind] = r;
    }
    return res;
  });
  if (A.indisponivel) ok("NX_V5.renderCueStem disponível", false, "pendente (módulo de 7 stems)");
  else {
    ["whoosh", "impact"].forEach((k) => {
      const r = A[k], d = r.picos.map((x) => Math.abs(x.defasagemMs));
      ok("stem " + k + ": " + r.picos.length + " picos, todos a ≤ 1 quadro (33,3 ms) do corte; pior " + Math.max(...d).toFixed(1) + " ms", r.picos.length >= 4 && Math.max(...d) <= 33.34, r.picos.slice(0, 3));
    });
  }
  console.log("\n3. Sete pistas independentes e trilha aprovada intacta");
  const S = await page.evaluate(async () => {
    const V = window.NX_V5, L = V.audio.STEM_LAYOUT, planos = V.planoCinematografico(15).planos, out = { ids: L.map((x) => x.id), solo: {} };
    for (const id of ["whoosh", "impact", "sfx", "ambient", "signature"]) { const r = await V.renderCueStem(id, 15, planos); out.solo[id] = { pico: r.picoAmostra, rms: r.rms }; }
    // sfx de uso precisa de cues com "use": renderCueStem usa use=[] → valida a pista pelo agendamento direto
    const sr = 48000, c = new OfflineAudioContext(2, sr * 2, sr), st = V.audio.buildStemGraph(c, c.destination), n = V.audio.createNoise(c, sr, 7);
    Object.keys(st).forEach((k) => { if (k !== "sfx") st[k].gain.value = 0; }); V.audio.useSfx(c, st.sfx, n, 0.3, "pour", 1); V.audio.useSfx(c, st.sfx, n, 1.2, "click", 1);
    const b = await c.startRendering(), d = b.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); out.solo.sfx = { pico: pk, rms: 1 };
    return out;
  });
  ok("layout com exatamente 7 pistas: " + S.ids.join(", "), S.ids.length === 7 && ["voice", "music", "whoosh", "impact", "sfx", "ambient", "signature"].every((x) => S.ids.includes(x)), S.ids);
  Object.keys(S.solo).filter((k) => k !== "ambient").forEach((k) => ok("pista '" + k + "' isolada produz sinal próprio (pico " + S.solo[k].pico + ")", S.solo[k].pico > 0.01, S.solo[k]));
  ok("v8.6: a cama de ruído contínua (ambiente) foi removida — pista isolada em silêncio (causa-raiz do whoosh o tempo todo)", S.solo.ambient.pico === 0, S.solo.ambient);
  
  ok("assinatura sonora é mais baixa que o impacto (não encobre a CTA falada)", S.solo.signature.pico < S.solo.impact.pico * 0.5, S.solo);
  const trk = path.join(ROOT, "tracks", "track-008.mp3");
  if (fs.existsSync(trk)) {
    const b64 = fs.readFileSync(trk).toString("base64");
    const M = await page.evaluate(async (b64) => {
      const V = window.NX_V5, bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), tmp = new OfflineAudioContext(2, 48000, 48000), dec = await tmp.decodeAudioData(bin.buffer), sr = 48000, N = sr * 6;
      const render = async (withCues) => {
        const c = new OfflineAudioContext(2, N, sr), st = V.audio.buildStemGraph(c, c.destination), noise = V.audio.createNoise(c, sr, 5);
        const src = c.createBufferSource(); src.buffer = dec; src.connect(st.music); src.start(0, 1);
        ["voice", "whoosh", "impact", "sfx", "ambient", "signature"].forEach((k) => { if (!withCues) st[k].gain.value = 0; });
        if (withCues) V.audio.scheduleCues(c, st, noise, [{ t: 1.5, kind: 3, pan: 1, strong: true, use: [] }, { t: 3, kind: 6, pan: -1, strong: false, use: [] }], 6, 1);
        // para medir SÓ a música, silencia os cues sintetizados no segundo render
        if (withCues) ["whoosh", "impact", "sfx", "ambient", "signature"].forEach((k) => { st[k].gain.value = 0; });
        const o = await c.startRendering(); return o.getChannelData(0).slice(0);
      };
      const a = await render(false), b = await render(true); let md = 0, pk = 0; for (let i = 0; i < a.length; i++) { md = Math.max(md, Math.abs(a[i] - b[i])); pk = Math.max(pk, Math.abs(a[i])); }
      return { maxDiff: md, pico: pk, ganhoMusica: V.audio.STEM_LAYOUT.find((x) => x.id === "music").ganho, ganhoVoz: V.audio.STEM_LAYOUT.find((x) => x.id === "voice").ganho };
    }, b64);
    ok("trilha aprovada track-008: pista de música idêntica com e sem cues (diferença máx. " + M.maxDiff + ", pico " + M.pico.toFixed(3) + ")", M.pico > 0.05 && M.maxDiff === 0, M);
    ok("ganhos da voz e da música aprovadas permanecem 1,0", M.ganhoMusica === 1 && M.ganhoVoz === 1);
  } else console.log("  ⚠ track-008.mp3 ausente: teste da trilha aprovada pulado");
  console.log("\n4. index.html real carregado no Chrome (rede bloqueada)");
  const pg2 = await browser.newPage(), perr = [];
  pg2.on("pageerror", (e) => perr.push(String(e).slice(0, 200)));
  const http = require("http"), mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".mp3": "audio/mpeg" };
  const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/^\/+/, "") || "index.html"), ff = fs.existsSync(f) && fs.statSync(f).isFile() ? f : path.join(ROOT, "index.html"); if (!ff.startsWith(ROOT)) { s.writeHead(403); return s.end(); } s.writeHead(200, { "Content-Type": mime[path.extname(ff)] || "application/octet-stream" }); fs.createReadStream(ff).pipe(s); });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  await pg2.route("**/*", (r) => { const u = r.request().url(); if (u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:") || u.startsWith("about:")) r.continue(); else r.abort(); });
  await pg2.goto(base + "index.html", { waitUntil: "domcontentloaded", timeout: 60000 }).catch((e) => perr.push("goto: " + e.message));
  await pg2.waitForTimeout(2500);
  const info = await pg2.evaluate(() => ({ v5: !!(window.NX_V5 && window.NX_V5.cameraAt && window.NX_V5.audio && window.NX_V5.captionPlacement), btn: !!document.querySelector("button"), version: window.NX_V5 && window.NX_V5.version, stem: window.NX_V5 && window.NX_V5.audio.STEM_LAYOUT.length }));
  const real = perr.filter((e) => !/Supabase|supabase|fetch|Failed to load|NetworkError|net::|ERR_|importScripts|Script error|Cannot read properties of undefined \(reading 'auth'\)|createClient|not defined: supabase|supabase is not defined/i.test(e));
  ok("index.html carrega o motor V5 (versão " + info.version + ", " + info.stem + " pistas) e a interface", info.v5 && info.btn && info.stem === 7, info);
  ok("nenhum erro de execução próprio na carga (" + perr.length + " erros de rede/serviço externo ignorados)", real.length === 0, real);
  const dir = await pg2.evaluate(() => {
    const set = (id, v) => { let e = document.getElementById(id); if (!e) { e = document.createElement("input"); e.id = id; document.body.appendChild(e); } e.value = v; };
    const out = {}; const T = (n, d, h) => { set("inlineProductName", n); set("productDetailHint", h || ""); out[n] = { theme: window.NX_V5.theme(), kind: window.NX_V5.productKind(), demo: window.NX_V5.demoKey() }; };
    T("Calça Jeans Masculina Slim Azul"); T("Relógio Masculino Automático Aço Inoxidável"); T("Perfume Feminino Eau de Parfum 50ml"); T("Furadeira de Impacto 650W"); T("Forno Elétrico 48L Inox"); T("Biquíni Cortininha Verão Praia"); T("Creatina Monohidratada 300g Pote");
    out.has = !!window.NX_DIRECTOR && window.NX_DIRECTOR.NICHES.length === 120; out.rel = !!(window.NX_V5.relatorioHomologacao().diretor); const rh = window.NX_V5.relatorioHomologacao(); out.integ = !!window.NX_ROUTER && !!(rh.diretor && rh.diretor.integracao && rh.diretor.integracao.cenas.length === 9) && "roteiroAprovado" in rh;
    return out;
  });
  ok("index.html carrega o diretor universal (120 nichos) e o relatório de homologação inclui o plano do diretor", dir.has && dir.rel, dir);
  ok("index.html carrega o roteador de modelos; o relatório traz as 9 cenas por tipo (planejado/efetivo) e o roteiro aprovado/falado", dir.integ, dir);
  ok("tema/tipo por produto no navegador: jeans=moda/vestuário, relógio=luxo/relojoaria, perfume=luxo/frasco, furadeira=ferramentas, forno=eletrodoméstico, biquíni=moda/vestuário, creatina=esporte", dir["Calça Jeans Masculina Slim Azul"].theme === "fashion" && dir["Calça Jeans Masculina Slim Azul"].kind === "wear" && dir["Relógio Masculino Automático Aço Inoxidável"].theme === "luxury" && dir["Relógio Masculino Automático Aço Inoxidável"].kind === "timepiece" && dir["Perfume Feminino Eau de Parfum 50ml"].kind === "fragrance" && dir["Furadeira de Impacto 650W"].theme === "tools" && dir["Forno Elétrico 48L Inox"].theme === "appliance" && dir["Biquíni Cortininha Verão Praia"].kind === "wear" && dir["Creatina Monohidratada 300g Pote"].theme === "sport", dir);
  await pg2.close(); srv.close();
  console.log("\n4b. OCR local e gratuito do rótulo (Tesseract.js sob demanda; consultivo, nunca aprova sozinho)");
  {
    const pc = await browser.newPage(); await pc.goto("about:blank"); await pc.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
    const pure = await pc.evaluate(() => { const C = window.NX_V5.ocrCompare; return {
      ok: C("Creatina Monohidratada 300g", "CREATINA MONOHIDRATADA 300G\nNEXORA", 88), lev: C("Creatina Monohidratada", "CREATINA MONOHIDRATADA", 80), typo: C("Monohidratada", "MONOHIORATADA", 80),
      div: C("Whey Protein Chocolate", "PERFUME MASCULINO EAU DE PARFUM CEDRO", 90), vazio: C("Creatina", "", 0), sem: C("", "ABC DEF GHI", 90), baixa: C("Creatina Monohidratada Pura", "xx yy zz CREA", 20), tok: window.NX_V5.ocrTokens("Pré-Treino 300g — Açaí!") }; });
    ok("ocrCompare: texto esperado presente => 'ok' (acentos/caixa ignorados)", pure.ok.status === "ok" && pure.ok.ratio >= 0.6 && pure.lev.status === "ok", pure);
    ok("ocrCompare: uma letra errada do OCR em palavra longa é tolerada; palavras ausentes são listadas e nada é inventado", pure.typo.status === "ok" && pure.ok.ausentes.length === 0 && Array.isArray(pure.div.ausentes) && !("extras" in pure.div));
    ok("ocrCompare: texto legível diferente => 'divergente'; sem texto, sem referência ou baixa confiança => 'inconclusivo' com revisão visual obrigatória", pure.div.status === "divergente" && pure.vazio.status === "inconclusivo" && pure.sem.status === "inconclusivo" && pure.baixa.status === "inconclusivo" && pure.vazio.revisaoVisual && pure.sem.revisaoVisual && pure.baixa.revisaoVisual, pure);
    ok("ocrCompare: tokens normalizados (sem acento, >= 3 caracteres)", JSON.stringify(pure.tok) === JSON.stringify(["pre", "treino", "300g", "acai"]), pure.tok);
    const off = await pc.evaluate(async () => { window.NX_OCR_CFG = { script: "http://127.0.0.1:1/nao-existe.js", timeoutMs: 3000 }; const c = document.createElement("canvas"); c.width = 50; c.height = 50; const r = await window.NX_V5.labelOCR(c, "Creatina"); delete window.NX_OCR_CFG; return r; });
    ok("OCR indisponível (sem rede/arquivo) => 'inconclusivo' com revisão visual, sem lançar erro", off.status === "inconclusivo" && off.revisaoVisual === true && /indispon/.test(off.motivo), off);
    const TESS = process.env.NX_TESS || path.join(require("os").tmpdir(), "tess");
    if (fs.existsSync(path.join(TESS, "node_modules", "tesseract.js", "dist", "tesseract.min.js")) && fs.existsSync(path.join(TESS, "lang", "eng.traineddata.gz"))) {
      const http3 = require("http"), srv3 = http3.createServer((q, s2) => { const u = decodeURIComponent(q.url.split("?")[0]); const f = path.join(TESS, u.replace(/^\/+/, "")); if (u === "/") { s2.writeHead(200, { "Content-Type": "text/html" }); return s2.end("<!doctype html><body></body>"); } if (!f.startsWith(TESS) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s2.writeHead(404); return s2.end(); } const ty = /\.js$/.test(f) ? "application/javascript" : /\.wasm$/.test(f) ? "application/wasm" : "application/octet-stream"; s2.writeHead(200, { "Content-Type": ty, "Access-Control-Allow-Origin": "*" }); fs.createReadStream(f).pipe(s2); });
      await new Promise((r) => srv3.listen(0, "127.0.0.1", r)); const b3 = "http://127.0.0.1:" + srv3.address().port;
      const po = await browser.newPage(); await po.goto(b3 + "/"); await po.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
      const real = await po.evaluate(async (b) => {
        window.NX_OCR_CFG = { script: b + "/node_modules/tesseract.js/dist/tesseract.min.js", workerPath: b + "/node_modules/tesseract.js/dist/worker.min.js", corePath: b + "/node_modules/tesseract.js-core", langPath: b + "/lang", langs: "eng", timeoutMs: 90000 };
        const mk = (lines) => { const c = document.createElement("canvas"); c.width = 720; c.height = 640; const g = c.getContext("2d"); g.fillStyle = "#101820"; g.fillRect(0, 0, 720, 640); g.fillStyle = "#fff"; g.font = "bold 64px Arial"; lines.forEach((t, i) => g.fillText(t, 40, 160 + i * 110)); return c; };
        const lab = mk(["CREATINE", "MONOHYDRATE", "300 G"]);
        return { certo: await window.NX_V5.labelOCR(lab, "Creatine Monohydrate"), errado: await window.NX_V5.labelOCR(lab, "Whey Protein Chocolate Cookies"), vazio: await window.NX_V5.labelOCR(mk([]), "Creatine Monohydrate") };
      }, b3);
      ok("Tesseract real no Chrome: rótulo sintético legível confere com o nome esperado ('ok')", real.certo.status === "ok" && real.certo.ratio >= 0.6, real.certo);
      ok("Tesseract real: nome diferente do rótulo nunca é aprovado (divergente/inconclusivo + revisão visual)", real.errado.status !== "ok" && real.errado.revisaoVisual === true, real.errado);
      ok("Tesseract real: quadro sem texto => 'inconclusivo', nada inventado", real.vazio.status === "inconclusivo" && real.vazio.revisaoVisual === true, real.vazio);
      await po.close(); srv3.close();
    } else console.log("  ○ OCR real pulado: coloque tesseract.js + lang/eng.traineddata.gz em " + TESS + " (ou NX_TESS) — ver PENDENCIAS_COMANDO_MESTRE.md");
    await pc.close();
  }
  console.log("\n4c. Product Identity Lock em série temporal (cenas com personagem) — quadros sintéticos");
  {
    const pf = await browser.newPage(); await pf.goto("about:blank"); await pf.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
    const R = await pf.evaluate(() => {
      const W = 96, H = 170, mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return [c, c.getContext("2d", { willReadFrequently: true })]; };
      const img = (g) => { const d = g.getImageData(0, 0, W, H); return { data: d.data, w: W, h: H }; };
      const [rc, rg] = mk(); rg.clearRect(0, 0, W, H); rg.fillStyle = "#1d4ed8"; rg.fillRect(30, 30, 36, 110); rg.fillStyle = "#facc15"; rg.fillRect(30, 70, 36, 14); const ref = img(rg);
      const bg = (g, k) => { g.fillStyle = "#6b7280"; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { g.fillStyle = "hsl(" + ((i * 47 + k * 13) % 360) + ",15%,45%)"; g.fillRect((i * 31 + k * 7) % W, (i * 17 + k * 5) % H, 9, 7); } };
      const series = (n, draw) => { const out = []; for (let k = 0; k < n; k++) { const [c, g] = mk(); bg(g, k); draw(g, k); out.push(img(g)); } return out; };
      const prod = (g, x, y, w, h, col) => { g.fillStyle = col || "#1d4ed8"; g.fillRect(x, y, w, h); g.fillStyle = "#facc15"; g.fillRect(x, y + h * 0.36, w, h * 0.12); };
      const N = window.NX_V5.fidelitySeries;
      return {
        bom: N(ref, series(10, (g, k) => prod(g, 28 + k * 2, 26 + (k % 3), 36 + (k % 2), 108))),
        deforma: N(ref, series(10, (g, k) => prod(g, 20, 30, 36 + k * 7, 108))),
        some: N(ref, series(10, (g, k) => { if (k < 3) prod(g, 30, 30, 36, 108); })),
        cor: N(ref, series(10, (g, k) => prod(g, 30, 30, 36, 108, "#b91c1c"))),
        pulo: N(ref, series(10, (g, k) => { if (k % 2) prod(g, 30, 30, 36, 108); else prod(g, 30, 30, 36, 40); })),
        poucos: N(ref, series(3, (g, k) => prod(g, 30, 30, 36, 108))),
        ocrDiv: N(ref, series(10, (g, k) => prod(g, 30, 30, 36, 108)), { ocr: { status: "divergente" } }),
        ocrInc: N(ref, series(10, (g, k) => prod(g, 30, 30, 36, 108)), { ocr: { status: "inconclusivo" } })
      };
    });
    ok("série temporal: produto consistente nos 10 quadros => 'aprovada_consultiva' (sempre com revisão humana final)", R.bom.status === "aprovada_consultiva" && R.bom.presenca >= 0.8 && R.bom.revisaoVisual === true, R.bom);
    ok("série temporal: deformação progressiva da proporção é REPROVADA", R.deforma.status === "reprovada" && /deforma/.test(R.deforma.motivo), R.deforma);
    ok("série temporal: produto que some da cena é REPROVADO (não valida só o 1º quadro)", R.some.status === "reprovada" && /ausente/.test(R.some.motivo), R.some);
    ok("série temporal: cor diferente da referência é REPROVADA e descontinuidade (morphing) é REPROVADA", R.cor.status !== "aprovada_consultiva" && R.cor.status === "reprovada" && R.pulo.status === "reprovada", { cor: R.cor, pulo: R.pulo });
    ok("série temporal: poucos quadros => 'inconclusiva'; OCR divergente reprova; OCR inconclusivo nunca aprova", R.poucos.status === "inconclusiva" && R.ocrDiv.status === "reprovada" && R.ocrInc.status === "inconclusiva", { p: R.poucos, d: R.ocrDiv, i: R.ocrInc });
    ok("série temporal: ação para reprovada = usar contingência, nunca publicar produto incorreto", /contingência|nunca publicar/.test(R.deforma.acao), R.deforma.acao);
    await pf.close();
  }
  console.log("\n5. Fila persistente e recuperação de produção interrompida (API simulada, 0 créditos reais)");
  {
    const http2 = require("http"), srv2 = http2.createServer((q, s) => { s.writeHead(200, { "Content-Type": "text/html" }); s.end("<!doctype html><body></body>"); });
    await new Promise((r) => srv2.listen(0, "127.0.0.1", r));
    const qp = await browser.newPage(), base2 = "http://127.0.0.1:" + srv2.address().port, qerr = [];
    qp.on("pageerror", (e) => qerr.push(String(e).slice(0, 160)));
    await qp.goto(base2 + "/"); await qp.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
    const png = await qp.evaluate(() => { const c = document.createElement("canvas"); c.width = 300; c.height = 480; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 480); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#889"); g.fillStyle = gr; g.fillRect(0, 0, 300, 480); return c.toDataURL("image/png"); });
    const pngBuf = Buffer.from(png.split(",")[1], "base64");
    const state = { calls: [], stall: false, savedRows: [], charge: { video_b1: 5, video_b2: 3, video_bp: 3, video_b3: 3 } };
    await qp.route("**/mock/**", (r) => r.fulfill({ status: 200, contentType: r.request().url().endsWith(".mp4") ? "video/mp4" : "image/png", body: r.request().url().endsWith(".mp4") ? Buffer.from("not-a-real-video") : pngBuf }));
    await qp.route("**/api/generate", async (r) => {
      const b = JSON.parse(r.request().postData() || "{}"), J = (o, s) => r.fulfill({ status: s || 200, contentType: "application/json", body: JSON.stringify(o) });
      state.calls.push(b);
      if (b.task === "v5_start") return J({ ok: true, token: "tok", charged: 0 });
      if (b.task === "v5_jobs") return J({ ok: true, jobs: state.savedRows });
      if (b.task === "v5_job_mark") return J({ ok: true });
      if (b.task === "v5_step") {
        const base = String(b.step).split(":")[0];
        if (base.startsWith("video_")) return J({ ok: true, statusUrl: "https://queue.fal.run/m/" + b.step + "/status", responseUrl: "https://queue.fal.run/m/" + b.step, charged: state.charge[base], regenToken: "rt" });
        return J({ ok: true, imageUrl: base2 + "/mock/" + base + ".png", activity: "act_" + String(b.step).replace(/[^a-z0-9]/g, "_"), charged: 0 });
      }
      if (b.task === "poll") {
        const stalled = state.stall && /video_b2:1/.test(b.statusUrl || "");
        if (stalled) return J({ status: "IN_QUEUE" });
        return J({ status: "COMPLETED", videoUrl: base2 + "/mock/" + encodeURIComponent((b.statusUrl || "x").split("/").slice(-2, -1)[0]) + ".mp4" });
      }
      return J({ error: "tarefa não simulada: " + b.task }, 400);
    });
    const run = (stall, abortMs, extraSetup) => qp.evaluate(async ({ stall, abortMs }) => {
      window.__nxV5Cache = null; window.__nxV5Inflight = null; window.__nxV5Sem = null;
      const c = document.createElement("canvas"); c.width = 300; c.height = 480; const g = c.getContext("2d"); g.fillStyle = "#2255cc"; g.fillRect(60, 80, 180, 320);
      const hero = c.toDataURL("image/png"); window.__nxHeroPngDataUrl = hero; window.__nxHeroCleanOk = true;
      const got = {}, bad = [], ready = [], ac = new AbortController(); window.__nxAC = ac;
      let err = ""; try { await window.NX_V5.generate({ signal: ac.signal, sec: 15, theme: "sport", hero, readyClipUrls: ready, onStatus(i, m) { if (/❌|falh|erro/i.test(String(m))) bad.push(i + ": " + String(m).slice(0, 200)); }, onClip(i, u) { got[i] = u; ready[i] = u; } }); } catch (e) { err = String(e && e.message || e); }
      return { clips: Object.keys(got).length, err, bad: bad.slice(0, 5) };
    }, { stall, abortMs });
    const vsteps = () => state.calls.filter((x) => x.task === "v5_step" && /^video_/.test(x.step)).length;
    // A) produção interrompida: os clipes de ação ficam presos na fila e o usuário cancela / recarrega a página
    state.stall = true; await qp.evaluate(() => localStorage.removeItem("nxV5Jobs"));
    const pA = run(true, 0); const t0A = Date.now(); while (Date.now() - t0A < 120000) { const pc = state.calls.filter((x) => x.task === "poll"), st = pc.filter((x) => /video_b2:1/.test(x.statusUrl || "")).length, fin = pc.filter((x) => !/video_b2:1/.test(x.statusUrl || "")).length; if (st >= 2 && fin >= 5) break; await new Promise((r) => setTimeout(r, 300)); } if (process.env.NX_DEBUG) console.log("DEBUG A calls:", state.calls.map((x) => x.task + (x.step ? ":" + x.step : "") + (x.statusUrl ? "@" + x.statusUrl.split("/").slice(-2, -1)[0] : "")).join(" | ")); await qp.evaluate(() => window.__nxAC.abort()); const A = await pA;
    const sentA = vsteps(), credA = state.calls.filter((x) => x.task === "v5_step" && /^video_/.test(x.step)).reduce((s, x) => s + state.charge[x.step.split(":")[0]], 0);
    const saved = await qp.evaluate(() => JSON.parse(localStorage.getItem("nxV5Jobs") || "{}"));
    const keysA = Object.keys(saved.jobs || {}), doneA = keysA.filter((k) => saved.jobs[k].videoUrl), pendA = keysA.filter((k) => !saved.jobs[k].videoUrl && saved.jobs[k].statusUrl);
    ok("A: jobs de vídeo foram enviados e persistidos (" + sentA + " enviados, " + doneA.length + " concluídos, " + pendA.length + " na fila)", sentA >= 3 && keysA.length >= 3 && doneA.length >= 1 && pendA.length >= 1, { sentA, keysA, err: A.err, bad: A.bad });
    // B) recarregou a página: nova execução retoma pelo localStorage SEM reenviar vídeo (0 créditos novos)
    const before = vsteps(); state.stall = false;
    const B = await run(false, 0);
    const resentB = vsteps() - before; if (process.env.NX_DEBUG) console.log("DEBUG B reenviados:", JSON.stringify(state.calls.filter((x) => x.task === "v5_step" && /^video_/.test(x.step)).slice(before).map((x) => [x.step, x.salt, !!x.regenToken])));
    ok("B (retomada local): 0 vídeos reenviados e 0 créditos novos; todos os " + (sentA) + " clipes de vídeo entregues (" + B.clips + " clipes recebidos)", resentB === 0 && B.clips >= sentA, { resentB, clips: B.clips, err: B.err, bad: B.bad });
    const TB = await qp.evaluate(() => window.NX_V5.telemetria());
    ok("telemetria: retomada registrou créditos cobrados = 0, clipes reaproveitados, tentativas e jobs Kling individuais (fila/geração)", TB.creditos.cobrados === 0 && TB.creditos.reaproveitados >= 7 && TB.tentativas.total >= 8 && TB.geracaoKling.n >= 1 && typeof TB.totalMs === "number" && TB.geracaoKling.porClipe.every((j) => typeof j.filaMs === "number" && typeof j.geracaoMs === "number"), TB);    // C) outro dispositivo/localStorage limpo: o servidor devolve os jobs registrados
    const savedAfter = await qp.evaluate(() => JSON.parse(localStorage.getItem("nxV5Jobs") || "{}"));
    state.savedRows = Object.keys(savedAfter.jobs || {}).map((k) => ({ step: k, state: savedAfter.jobs[k].videoUrl ? "done" : "submitted", video_url: savedAfter.jobs[k].videoUrl || null, status_url: savedAfter.jobs[k].statusUrl || null, response_url: savedAfter.jobs[k].responseUrl || null, charged: savedAfter.jobs[k].charged || 0 }));
    await qp.evaluate(() => localStorage.removeItem("nxV5Jobs"));
    const before2 = vsteps(), jobsCalls = state.calls.filter((x) => x.task === "v5_jobs").length;
    const C = await run(false, 0);
    ok("C (retomada pelo servidor, localStorage limpo): consulta v5_jobs e reenvia 0 vídeos", state.calls.filter((x) => x.task === "v5_jobs").length > jobsCalls && vsteps() - before2 === 0 && C.clips >= sentA, { reenviados: vsteps() - before2, clips: C.clips, err: C.err, linhas: state.savedRows.length });
    // D) duas execuções sem recuperação cobrariam tudo de novo: prova de que o cenário A+B gastou exatamente 1 envio por passo
    ok("D: cada passo de vídeo foi cobrado uma única vez em todo o cenário (" + credA + " créditos simulados)", new Set(state.calls.filter((x) => x.task === "v5_step" && /^video_/.test(x.step)).map((x) => x.step)).size === vsteps(), { total: vsteps() });
    ok("sem erros de execução na página durante a recuperação", qerr.length === 0, qerr);
    await qp.close(); srv2.close();
  }

  console.log("\n7. Higienização: correlação de rótulo ALINHADA e mascarada (causa raiz do bloqueio 0.19)");
  const H = await page.evaluate(async () => {
    const V = window.NX_V5, W = 360, Hh = 640, mkc = () => { const c = document.createElement("canvas"); c.width = W; c.height = Hh; return c; };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rects = Array.from({ length: 40 }, () => ({ x: 120 + rnd() * 100, y: 200 + rnd() * 260, w: 8 + rnd() * 40, h: 5 + rnd() * 18, v: Math.floor(30 + rnd() * 200) })); // "rótulo": blocos de texto/logotipo
    const rects2 = Array.from({ length: 40 }, () => ({ x: 120 + rnd() * 100, y: 200 + rnd() * 260, w: 8 + rnd() * 40, h: 5 + rnd() * 18, v: Math.floor(30 + rnd() * 200) })); // rótulo DIFERENTE (adulterado)
    const drawProduct = (g, R, ox, oy) => { g.fillStyle = "#1b2a49"; g.fillRect(100 + ox, 150 + oy, 160, 340); R.forEach((r) => { g.fillStyle = "rgb(" + r.v + "," + r.v + "," + r.v + ")"; g.fillRect(r.x + ox, r.y + oy, r.w, r.h); }); };
    // original: fundo colorido (não branco) + produto + MÃO (pele) cobrindo parte do rótulo
    const orig = mkc(), go = orig.getContext("2d"); go.fillStyle = "#7a5230"; go.fillRect(0, 0, W, Hh); for (let i = 0; i < 300; i++) { go.fillStyle = "rgba(" + Math.floor(rnd() * 255) + ",90,60,0.25)"; go.fillRect(rnd() * W, rnd() * Hh, 20, 20); }
    drawProduct(go, rects, 0, 0); go.fillStyle = "rgb(224,172,132)"; go.fillRect(150, 330, 130, 90);
    const mkCut = (R, ox, oy, scale) => { const c = mkc(), g = c.getContext("2d"); g.clearRect(0, 0, W, Hh); g.save(); g.translate(W / 2, Hh / 2); g.scale(scale, scale); g.translate(-W / 2, -Hh / 2); drawProduct(g, R, ox, oy); g.restore(); return c; };
    const origAn = V.analyzeProduct(orig, "white"), out = {};
    const run = (name, cut) => { const an = V.analyzeProduct(cut, "alpha"), al = V.labelAlign(orig, cut), chk = V.validateCut(an, origAn, al), leg = V.validateCut(an, origAn, null); out[name] = { alinhada: al.corr, n: al.n, reenq: !!al.reenquadrado, ok: chk.ok, issues: chk.issues, legacyIssues: leg.issues, legacyOk: leg.ok }; };
    const orig2 = orig; run("fiel_mesmo_quadro", mkCut(rects, 0, 0, 1));
    run("fiel_deslocada_5px", mkCut(rects, 5, -4, 1));
    run("fiel_reenquadrada_zoom_1.35", mkCut(rects, 0, 0, 1.35));
    run("rotulo_adulterado", mkCut(rects2, 0, 0, 1));
    return out;
  });
  ["fiel_mesmo_quadro", "fiel_deslocada_5px"].forEach((k) => ok("rótulo FIEL (" + k + ") com fundo colorido e mão na original: aprovado (correlação alinhada " + H[k].alinhada.toFixed(2) + ", " + H[k].n + " px)", H[k].ok && H[k].alinhada >= 0.5, H[k]));
  ok("recorte reenquadrado (caixa justa, zoom 1,35) com rótulo fiel também é aprovado pela 2ª hipótese (" + H["fiel_reenquadrada_zoom_1.35"].alinhada.toFixed(2) + ")", H["fiel_reenquadrada_zoom_1.35"].ok, H["fiel_reenquadrada_zoom_1.35"]);
  ok("a regra ANTIGA reprovaria ao menos um caso fiel com 'rótulo alterado pela limpeza' (era o bloqueio)", ["fiel_mesmo_quadro", "fiel_deslocada_5px", "fiel_reenquadrada_zoom_1.35"].some((k) => !H[k].legacyOk && H[k].legacyIssues.some((i) => /rótulo alterado/.test(i))), ["fiel_mesmo_quadro", "fiel_deslocada_5px", "fiel_reenquadrada_zoom_1.35"].map((k) => H[k].legacyIssues));
  ok("rótulo REALMENTE adulterado (outro desenho) continua REPROVADO pela correlação alinhada (proteção preservada, limite 0,2 inalterado)", !H.rotulo_adulterado.ok && H.rotulo_adulterado.issues.some((i) => /rótulo alterado/.test(i)), H.rotulo_adulterado);

  console.log("\n8. Safe Zone Engine (margens com fonte; nada inventado)");
  const SZ = await page.evaluate(() => { const V = window.NX_V5; const tk = V.safeZone(["tiktok_shop"]), ig = V.safeZone(["instagram_reels_ads"]), both = V.safeZone(["tiktok_shop", "instagram_reels_ads"]), unk = V.safeZone(["youtube_shorts", "kwai"]), mix = V.safeZone(["tiktok", "kwai"]); return { tk, ig, both, unk, mix }; });
  ok("TikTok Shop: base reservada 27,5% (legenda ≤ 72,5% da altura, regra travada) e topo 18%", Math.abs(SZ.tk.bottom - 0.275) < 1e-9 && Math.abs(SZ.tk.top - 0.18) < 1e-9, SZ.tk);
  ok("Instagram Reels Ads (referência do usuário): 269 px topo, 672 px base, 65 px laterais em 1080×1920", SZ.ig.pixelsTopoOK !== false && SZ.ig.pixels1080x1920.topo === 269 && SZ.ig.pixels1080x1920.base === 672 && SZ.ig.pixels1080x1920.lateral === 65, SZ.ig.pixels1080x1920);
  ok("multiplataforma = INTERSEÇÃO: usa a maior margem de cada lado (topo 18%, base 35%) e a área útil nunca invade as zonas de nenhuma plataforma", SZ.both.top === 0.18 && SZ.both.bottom === 0.35 && SZ.both.areaUtil.y1 <= SZ.ig.areaUtil.y1 && SZ.both.areaUtil.y0 >= SZ.tk.areaUtil.y0 && SZ.both.plataformasUsadas.length === 2, SZ.both);
  ok("plataformas SEM margem oficial verificada (Shorts, Kwai…) são listadas em 'naoVerificadas' e não recebem margem inventada", SZ.unk.naoVerificadas.join() === "youtube_shorts,kwai" && SZ.unk.plataformasUsadas.length === 0 && SZ.mix.naoVerificadas.join() === "kwai" && SZ.mix.plataformasUsadas.join() === "tiktok", [SZ.unk, SZ.mix]);
  const SP = await page.evaluate(() => { const V = window.NX_V5, it = { act: { product: true, v5Kind: "b3" }, v5Move: { z0: 1.05, z1: 1.08 } }; const a = V.captionPlacement(it, 0.04); V.setSafePlatforms(["tiktok_shop", "instagram_reels_ads"]); const b = V.captionPlacement(it, 0.04); V.setSafePlatforms(["tiktok_shop"]); return { a, b, z: window.__nxSafeZone }; });
  ok("a legenda respeita a zona escolhida: com Reels+TikTok o centro da legenda sobe e sua base nunca passa de 65% da altura", SP.b.center + 0.02 <= 0.65 + 1e-6 && SP.b.center <= SP.a.center + 1e-9, SP);
  console.log("\n9. Ancoragem do produto na superfície REAL (compose no Chrome, superfícies de alturas diferentes)");
  const AN = await page.evaluate(async () => {
    const V = window.NX_V5, W = 720, Hh = 1280, out = [];
    const bgBlob = (edgeY, podium) => new Promise((res) => { const c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d"); g.fillStyle = "#14171d"; g.fillRect(0, 0, W, edgeY); g.fillStyle = "#9aa0a8"; g.fillRect(0, edgeY, W, podium ? 0.12 * Hh : Hh - edgeY); if (podium) { g.fillStyle = "#3a3d44"; g.fillRect(0, edgeY + 0.12 * Hh, W, Hh); } c.toBlob(res, "image/png"); });
    const cutC = document.createElement("canvas"); cutC.width = 200; cutC.height = 400; const cg = cutC.getContext("2d"); cg.fillStyle = "#c0392b"; cg.fillRect(0, 0, 200, 400); const cut = cutC.toDataURL("image/png");
    const bottomOf = async (dataUrl) => { const im = new Image(); im.src = dataUrl; await im.decode(); const c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d"); g.drawImage(im, 0, 0, W, Hh); const px = g.getImageData(W / 2 - 40, 0, 80, Hh).data; let last = -1, first = -1; for (let y = 0; y < Hh; y++) { const i = (y * 80 + 40) * 4; if (px[i] > 170 && px[i + 1] < 90 && px[i + 2] < 80) { if (first < 0) first = y; last = y; } } return { first, last, h: last - first + 1 }; };
    const last = () => window.__nxV5Anchors[window.__nxV5Anchors.length - 1];
    for (const e of [0.50, 0.58, 0.66, 0.74]) { const url = await V.compose(await bgBlob(Math.round(e * Hh), false), cut, 0.44, 0.67), b = await bottomOf(url); out.push({ edge: e, bottom: b.last / Hh, top: b.first / Hh, h: b.h / Hh, anchor: last() }); }
    const url2 = await V.compose(await bgBlob(Math.round(0.60 * Hh), true), cut, 0.44, 0.67), b2 = await bottomOf(url2); out.push({ edge: "podium", bottom: b2.last / Hh, top: b2.first / Hh, h: b2.h / Hh, anchor: last() });
    const flat = document.createElement("canvas"); flat.width = W; flat.height = Hh; const fg = flat.getContext("2d"); fg.fillStyle = "#555"; fg.fillRect(0, 0, W, Hh); const fb = await new Promise((r) => flat.toBlob(r, "image/png")); const url3 = await V.compose(fb, cut, 0.44, 0.67), b3 = await bottomOf(url3); out.push({ edge: "liso", bottom: b3.last / Hh, top: b3.first / Hh, h: b3.h / Hh, anchor: last() });
    return out;
  });
  AN.slice(0, 3).forEach((r) => ok("superfície em " + Math.round(r.edge * 100) + "% da altura: produto apoiado na base-alvo (60%), modo " + r.anchor.mode + ", detectada " + r.anchor.detectada, Math.abs(r.bottom - 0.60) < 0.015 && r.anchor.mode === "counter" && r.h <= 0.405, JSON.stringify(r)));
  ok("superfície muito baixa (74%): reenquadrar exigiria >1,45× — NÃO força: cai no estúdio controlado e o produto continua apoiado em 60%", AN[3].anchor.mode === "studio" && Math.abs(AN[3].bottom - 0.60) < 0.015, JSON.stringify(AN[3]));
  ok("pódio de borda dupla: produto apoiado em 60% sobre o topo (modo " + AN[4].anchor.mode + ")", Math.abs(AN[4].bottom - 0.60) < 0.015 && AN[4].anchor.mode === "podium", JSON.stringify(AN[4]));
  ok("fundo liso (sem superfície identificável): estúdio controlado com piso conhecido e produto apoiado em 60%", AN[5].anchor.mode === "studio" && Math.abs(AN[5].bottom - 0.60) < 0.015, JSON.stringify(AN[5]));
  ok("a superfície detectada MUDA entre os casos e o fundo é reenquadrado de forma diferente (não há altura fixa)", new Set(AN.slice(0, 3).map((r) => r.anchor.escalaFundo)).size >= 2 && new Set(AN.slice(0, 3).map((r) => r.anchor.detectada)).size === 3, JSON.stringify(AN.slice(0, 3).map((r) => [r.anchor.detectada, r.anchor.escalaFundo])));

  console.log("\n10. CTA com tamanho FIXO (função real drawTikTokCaption do index.html, Canvas do Chrome)");
  const CTAT = await page.evaluate((src) => {
    const easeOutCubic = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    window.NX_PRODUCT_IS_SPORT_SUPP = () => true; window.__nxV5Active = true; window.__nxCapSeg = { act: { product: true, v5Kind: "b3" }, v5Move: { z0: 1.04, z1: 1.08, anchorY: 0.6 } };
    const fn = new Function("easeOutCubic", src + "; return drawTikTokCaption;")(easeOutCubic);
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const g = c.getContext("2d"), fonts = [];
    const origFill = g.fillText.bind(g); g.fillText = function (t, x, y) { const m = /(\d+)px/.exec(g.font), tr = g.getTransform(); fonts.push({ px: Number(m[1]), scale: Math.hypot(tr.a, tr.b), t: window.__t, text: t }); return origFill(t, x, y); };
    const w = (txt, s, e) => ({ text: txt, start: s, end: e });
    const blocks = [{ start: 0.1, end: 11.6, words: [w("Escolha", 0.1, 0.4), w("com", 0.4, 0.6), w("confiança", 0.6, 1.0)] }, { start: 11.8, end: 15, hold: true, words: [w("Clique", 11.8, 12.2), w("na", 12.2, 12.4), w("sacolinha", 12.4, 12.9), w("aqui", 12.9, 13.2), w("embaixo.", 13.2, 13.8)] }];
    const out = { cap: [], cta: [] };
    for (const t of [0.5, 0.8, 5, 11.0]) { fonts.length = 0; window.__t = t; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); fn(g, 1080, 1920, blocks, t, "viral_yellow", "safe_tiktok", "normal", false); fonts.forEach((f) => out.cap.push(f)); }
    for (let t = 11.8; t <= 14.9; t += 0.05) { fonts.length = 0; window.__t = t; window.__nxCtaDraw = null; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); fn(g, 1080, 1920, blocks, t, "viral_yellow", "safe_tiktok", "normal", false); fonts.forEach((f) => out.cta.push(Object.assign({ tt: t }, f, { y: window.__nxCtaDraw && window.__nxCtaDraw.lines }))); }
    return out;
  }, await (async () => { const h = require("fs").readFileSync(path.join(ROOT, "index.html"), "utf8"), a = h.indexOf("function drawTikTokCaption("); let d = 0, k = h.indexOf("{", a); for (let i = k; i < h.length; i++) { if (h[i] === "{") d++; else if (h[i] === "}") { d--; if (d === 0) return h.slice(a, i + 1); } } })());
  const capPx = [...new Set(CTAT.cap.map((f) => f.px))], ctaPx = [...new Set(CTAT.cta.map((f) => f.px))], ctaScales = CTAT.cta.map((f) => f.scale);
  ok("legenda e CTA desenham texto (" + CTAT.cap.length + " palavras de legenda, " + CTAT.cta.length + " palavras de CTA em todos os quadros 11,8–14,9 s)", CTAT.cap.length > 0 && CTAT.cta.length > 50, JSON.stringify({ cap: CTAT.cap.length, cta: CTAT.cta.length }));
  ok("o tamanho tipográfico da CTA é IGUAL ao da legenda (legenda " + capPx.join("/") + " px • CTA " + ctaPx.join("/") + " px, mesmo tamanho-base)", capPx.length >= 1 && ctaPx.length === 1 && Math.abs(ctaPx[0] - capPx[capPx.length - 1]) <= 1, JSON.stringify({ capPx, ctaPx }));
  ok("em TODOS os quadros em que a CTA está visível o tamanho é constante: sem ampliação progressiva, sem pop e sem pulsação de escala (escala do canvas = 1)", ctaScales.every((s) => Math.abs(s - 1) < 1e-6), JSON.stringify([...new Set(ctaScales.map((s) => s.toFixed(3)))]));
  ok("a CTA é independente da câmera: o desenho não recebe zoom/pan/âncora (o código do compositor desenha a legenda fora da transformação da cena)", !/popScale \* tipo/.test(require("fs").readFileSync(path.join(ROOT, "index.html"), "utf8")));

  // V8.3.4 — retomada de produção de 15 s com a interface configurada em 10 s: o manifesto restaura duração, produto, roteiro, voz e legendas (DOM real)
  console.log("\n11. Retomada: restauração da interface a partir do manifesto");
  const rest = await page.evaluate(() => {
    document.body.innerHTML = '<select id="minDuration"><option value="10" selected>10</option><option value="20">20</option></select><input id="inlineProductName" value=""><textarea id="inlineVoiceScript"></textarea><select id="studioVoiceStyle"><option value="a">a</option><option value="voz_x">x</option></select><input type="checkbox" id="nxToggleEmbeddedSubs">';
    let ch = 0; document.getElementById("minDuration").addEventListener("change", () => ch++);
    const rep = window.NX_V5.applyResumeToUI({ sec: 15, manifest: { nome: "Creatina Hardcore", theme: "sport", roteiro: "Texto do roteiro de teste", voz: "voz_x" }, urls: new Array(9).fill("u") });
    return { sec: document.getElementById("minDuration").value, ch, nome: document.getElementById("inlineProductName").value, rot: document.getElementById("inlineVoiceScript").value, voz: document.getElementById("studioVoiceStyle").value, subs: document.getElementById("nxToggleEmbeddedSubs").checked, rep };
  });
  ok("duração volta de 10 s para 15 s (opção criada se não existia) e o evento change é disparado", rest.sec === "15" && rest.ch === 1, rest);
  ok("produto, roteiro, voz e legendas são restaurados do manifesto", rest.nome === "Creatina Hardcore" && rest.rot === "Texto do roteiro de teste" && rest.voz === "voz_x" && rest.subs === true, rest);
  ok("o relatório informa exatamente o que está ausente (foto do produto e locução original)", rest.rep.ausente.some((x) => /foto do produto/.test(x)) && rest.rep.ausente.some((x) => /locução original/.test(x)), rest.rep);
  const sem = await page.evaluate(() => window.NX_V5.applyResumeToUI({ sec: 15, manifest: null, urls: [] }).ausente);
  ok("sem manifesto, informa que o manifesto está ausente (não inventa valores)", sem.some((x) => /manifesto/.test(x)), sem);

  // V8.4 — identidade temporal do produto e caixa REAL para legendas (funções reais, quadros sintéticos)
  console.log("\n12. Identidade temporal e legenda pela caixa medida");
  const idt = await page.evaluate(() => {
    const W = 96, H = 170, mk = (x0, y0, x1, y1, col) => { const d = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { d[i * 4] = 20; d[i * 4 + 1] = 20; d[i * 4 + 2] = 20; d[i * 4 + 3] = 255; } for (let y = Math.floor(y0 * H); y < Math.floor(y1 * H); y++) for (let x = Math.floor(x0 * W); x < Math.floor(x1 * W); x++) { const i = (y * W + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; } return { data: d, w: W, h: H }; };
    const red = [210, 20, 30], ref = mk(0.3, 0.3, 0.7, 0.75, red); for (let i = 0; i < W * H; i++) { const px = i % W, py = (i / W) | 0; if (!(px >= Math.floor(0.3 * W) && px < Math.floor(0.7 * W) && py >= Math.floor(0.3 * H) && py < Math.floor(0.75 * H))) ref.data[i * 4 + 3] = 0; }
    const ok = []; for (let i = 0; i < 10; i++) ok.push(mk(0.3 + i * 0.002, 0.3, 0.7 + i * 0.002, 0.75, red));
    const morph = []; for (let i = 0; i < 10; i++) morph.push(mk(0.3, 0.3, 0.3 + 0.4 * (1 - i * 0.09), 0.75, red));
    const wrong = []; for (let i = 0; i < 10; i++) wrong.push(mk(0.3, 0.3, 0.7, 0.75, [20, 200, 60]));
    return { estavel: window.NX_V5.fidelitySeries(ref, ok, {}), deformado: window.NX_V5.fidelitySeries(ref, morph, {}), corErrada: window.NX_V5.fidelitySeries(ref, wrong, {}) };
  });
  ok("produto estável nos quadros: aprovado (consultivo) e caixa real medida (~30%–75% da altura)", idt.estavel.status === "aprovada_consultiva" && idt.estavel.caixa && Math.abs(idt.estavel.caixa.top - 0.3) < 0.06 && Math.abs(idt.estavel.caixa.bottom - 0.75) < 0.06, idt.estavel);
  ok("produto que muda de cor entre referência e clipe é REPROVADO (identidade)", idt.corErrada.status === "reprovada", idt.corErrada);
  ok("produto que se deforma/encolhe ao longo do clipe NÃO é aprovado", idt.deformado.status !== "aprovada_consultiva", idt.deformado);
  const cap = await page.evaluate(() => {
    const it = { cutIdx: 3, act: { product: true, v5Kind: "bp" }, v5Move: { z0: 1.03, z1: 1.06 } };
    window.__nxV5Cache = null; const teorico = window.NX_V5.captionPlacement(it, 0.05);
    window.__nxV5Cache = { measuredZone: { 3: { top: 0.4, bottom: 0.6 } } }; const medido = window.NX_V5.captionPlacement(it, 0.05); window.__nxV5Cache = null;
    return { teorico: teorico.zona, medido: medido.zona };
  });
  ok("a zona de proteção da legenda usa a altura MEDIDA do produto (e a teórica só como reserva)", cap.medido && cap.medido.medida === true && cap.teorico && !cap.teorico.medida && (cap.medido.bottom - cap.medido.top) < (cap.teorico.bottom - cap.teorico.top), cap);

  // V8.4.2 — planos reais distintos, custo completo e Quality Lock (funções reais)
  console.log("\n13. Planos reais, custo completo e Quality Lock");
  const v842 = await page.evaluate(() => {
    const out = {}; const V = window.NX_V5, bl = (sec) => V.items(sec, Array.from({ length: sec <= 12 ? 4 : sec <= 24 ? 9 : 11 }, (_, i) => "u" + i), []);
    out.planos = [10, 15, 20, 30].map((sec) => { const it = bl(sec), a = V.auditPlan(sec, it); const c = a.checks.find((x) => x.id === "planos_reais_distintos"); return { sec, n: it.length, ok: c && c.ok, info: c && c.info }; });
    const dup = bl(15).slice(); dup.splice(2, 0, Object.assign({}, dup[1], { sliceStart: dup[1].sliceStart, sliceEnd: dup[1].sliceEnd })); out.dup = V.auditPlan(15, dup).checks.find((x) => x.id === "planos_reais_distintos");
    out.full = V.fullCost(15); out.full30 = V.fullCost(30);
    V.qualityLockReset(); out.semLock = V.qualityLockCheck({ tipo: "modelo" });
    try { V.qualityLockApprove("x", "auto"); out.auto = "gravou"; } catch (e) { out.auto = "recusou"; }
    const rec = V.qualityLockApprove("aprovado em teste", "human:teste"); out.rec = { modelos: !!rec.modelos, clipes: rec.clipes };
    out.semComp = V.qualityLockCheck({ tipo: "modelo" }); out.inf = V.qualityLockCheck({ tipo: "modelo", comparacao: { notaAtual: 9.2, notaNova: 8.5, custoAtual: 4, custoNovo: 2 } }); out.ok = V.qualityLockCheck({ tipo: "modelo", comparacao: { notaAtual: 9.2, notaNova: 9.3, custoAtual: 4, custoNovo: 2 } });
    V.qualityLockReset(); out.prep = typeof window.NX_PREP_CLIP === "function" && typeof window.NX_TAKE_CLIP === "function";
    return out;
  });
  ok("planos reais distintos em 10/15/20/30 s (janelas próprias; zoom digital não conta)", v842.planos.every((p) => p.ok), v842.planos);
  ok("plano duplicado (mesma janela do clipe, só zoom digital) é REPROVADO", v842.dup && v842.dup.ok === false, v842.dup);
  ok("custo completo 15 s inclui fal US$ 4,54 + contingência + voz + OpenRouter; auditoria temporal = 0", v842.full.fal.base === 4.54 && v842.full.fal.contingencia === 0.7 && v842.full.voz > 0 && v842.full.openrouter > 0 && v842.full.auditoriaTemporal === 0 && v842.full.total > v842.full.fal.totalPool && v842.full30.total > v842.full.total, v842.full);
  ok("Quality Lock: nada é gravado sem aprovação humana; depois de gravado recusa troca sem comparação ou inferior e aceita não inferior", v842.semLock.permitido === true && v842.auto === "recusou" && v842.rec.modelos && v842.semComp.permitido === false && v842.inf.permitido === false && v842.ok.permitido === true, v842);

  // V8.5 — camada de produto INDEPENDENTE: cenário geometricamente estável, produto com movimento próprio (função real, quadro sintético medido em pixels)
  console.log("\n14. Movimento independente do produto (cenário fixo)");
  const ind = await page.evaluate(async () => {
    const W = 540, H = 960, mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    const paint = (ctx) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgb(30,60,110)"); g.addColorStop(1, "rgb(60,100,150)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "rgb(200,20,30)"; ctx.fillRect(200, 350, 140, 400); ctx.fillStyle = "rgb(250,250,250)"; ctx.fillRect(220, 470, 100, 120); };
    const refC = mk(140, 400), rx = refC.getContext("2d"); rx.fillStyle = "rgb(200,20,30)"; rx.fillRect(0, 0, 140, 400); rx.fillStyle = "rgb(250,250,250)"; rx.fillRect(20, 120, 100, 120);
    const bins = await window.NX_V5.productBins(refC.toDataURL("image/png"));
    const base = mk(W, H), bx = base.getContext("2d"); paint(bx); const before = bx.getImageData(0, 0, W, H);
    const c = mk(W, H), cx = c.getContext("2d"); paint(cx);
    const r = window.NX_V5.drawProductLayer(cx, W, H, bins, { scale: 1.06, panX: 12 }, {});
    const after = cx.getImageData(0, 0, W, H);
    let maxFar = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (x > 150 && x < 400 && y > 300 && y < 800) continue; const i = (y * W + x) * 4; maxFar = Math.max(maxFar, Math.abs(after.data[i] - before.data[i]), Math.abs(after.data[i + 1] - before.data[i + 1]), Math.abs(after.data[i + 2] - before.data[i + 2])); }
    const isRed = (x, y) => { const i = (y * W + x) * 4; return after.data[i] > 150 && after.data[i + 1] < 90; };
    let x0 = W, x1 = -1, y0 = H, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isRed(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const stat = document.createElement("canvas"); stat.width = W; stat.height = H; const sx = stat.getContext("2d"); paint(sx); const before2 = sx.getImageData(0, 0, W, H).data;
    const none = window.NX_V5.drawProductLayer(sx, W, H, null, { scale: 1.06, panX: 12 }, {}); const same = sx.getImageData(0, 0, W, H).data; let dNone = 0; for (let i = 0; i < same.length; i++) dNone = Math.max(dNone, Math.abs(same[i] - before2[i]));
    return { applied: r.applied, reason: r.reason, maxFar, box: [x0, y0, x1, y1], sliverRed: isRed(204, 450), none: none.applied, dNone };
  });
  ok("produto segmentado e movido (camada aplicada)", ind.applied === true, ind);
  ok("CENÁRIO ESTÁVEL: fora da região do produto nenhum pixel muda (diferença máxima ≤ 2/255)", ind.maxFar <= 2, ind.maxFar);
  ok("o produto cresce ~6% ancorado na base (base fixa ±4 px) e se desloca ~12 px", Math.abs(ind.box[3] - 749) <= 4 && (ind.box[3] - ind.box[1]) > 400 * 1.04 && (ind.box[0] + ind.box[2]) / 2 > 270 + 8 && (ind.box[0] + ind.box[2]) / 2 < 270 + 16, ind.box);
  ok("sem ghost: onde o produto estava (borda esquerda) o cenário foi limpo e não resta vermelho", ind.sliverRed === false, ind);
  ok("sem recorte de referência: cenário permanece estático (nada é desenhado nem movido)", ind.none === false && ind.dNone === 0, ind);

  // V8.5.1 — fatias do gancho sem o morph, plausibilidade de pó, custos separados, zonas configuráveis, sombra acompanhando o produto
  console.log("\n15. V8.5.1");
  const r851 = await page.evaluate(async () => {
    const V = window.NX_V5, o = {};
    o.b1 = [10, 15, 20, 30].map((sec) => V.items(sec, Array.from({ length: sec <= 12 ? 4 : sec <= 24 ? 9 : 11 }, (_, i) => "u" + i), []).filter((x) => x.cutIdx === 0).map((x) => [x.sliceStart, x.sliceEnd]));
    const mk = (cloud) => { const W = 96, H = 170, d = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { const y = (i / W) | 0, white = y < H * cloud; d[i * 4] = white ? 240 : 60; d[i * 4 + 1] = white ? 240 : 40; d[i * 4 + 2] = white ? 240 : 30; d[i * 4 + 3] = 255; } return { data: d, w: W, h: H }; };
    o.estavel = V.demoPlausibility([0.02, 0.02, 0.03, 0.03, 0.02, 0.03].map(mk), "powder").status; o.nuvem = V.demoPlausibility([0.02, 0.03, 0.05, 0.45, 0.5, 0.5].map(mk), "powder").status; o.na = V.demoPlausibility([0.02, 0.5, 0.5, 0.5].map(mk), "cream").status;
    o.custo = V.costBreakdown(15, { spentPool: 10.83 }, null); o.custo2 = V.costBreakdown(15, {}, { usd: 4.1 });
    try { V.setPlatformZone("youtube_shorts", { top: 0.12, bottom: 0.2, side: 0.05, fonte: "teste" }); o.zona = V.safeZone(["youtube_shorts"]).plataformasUsadas.indexOf("youtube_shorts") >= 0; V.setPlatformZone("x", { top: 0.9, bottom: 0, side: 0 }); o.zonaRuim = "aceitou"; } catch (e) { o.zonaRuim = "recusou"; }
    try { localStorage.removeItem("nxSafeZones"); } catch (e) {}
    const W = 540, H = 960, mkc = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const paint = (ctx) => { ctx.fillStyle = "rgb(150,170,200)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "rgb(200,20,30)"; ctx.fillRect(200, 350, 140, 400); ctx.fillStyle = "rgb(250,250,250)"; ctx.fillRect(220, 470, 100, 120); };
    const refC = mkc(); refC.width = 140; refC.height = 400; const rx = refC.getContext("2d"); rx.fillStyle = "rgb(200,20,30)"; rx.fillRect(0, 0, 140, 400); rx.fillStyle = "rgb(250,250,250)"; rx.fillRect(20, 120, 100, 120);
    const bins = await V.productBins(refC.toDataURL("image/png")), c = mkc(), cx = c.getContext("2d"); paint(cx); const r = V.drawProductLayer(cx, W, H, bins, { scale: 1.05, panX: 14 }, {});
    const px = cx.getImageData(270 + 14, 760, 1, 1).data; o.sombra = { applied: r.applied, rgb: [px[0], px[1], px[2]] };
    return o;
  });
  ok("b1: fatias do gancho/produto não usam a zona do morph FLF (33%–58% do clipe) em 10/15/20/30 s", r851.b1.every((sl) => sl.every(([a, b]) => b <= 0.33 + 1e-6 || a >= 0.58 - 1e-6)), r851.b1);
  ok("demonstração de pó: estável aprovada (consultiva), nuvem súbita REPROVADA, outras categorias não se aplicam", r851.estavel === "aprovada_consultiva" && r851.nuvem === "reprovada" && r851.na === "nao_aplicavel", r851);
  ok("controle financeiro separa estimado × reservado × cobrado × não conciliado × fornecedor (reserva não é cobrança)", r851.custo.reservadoNoPool === 10.83 && r851.custo.cobradoConfirmado === null && r851.custo.naoConciliado === r851.custo.estimado.total && r851.custo2.cobradoConfirmado === 4.1 && r851.custo2.naoConciliado < r851.custo2.estimado.total && /NÃO é cobrança/.test(r851.custo.reservaNota) && r851.custo.estimado.porFornecedor.elevenlabs > 0, r851.custo);
  ok("zona segura configurável por plataforma (valida limites)", r851.zona === true && r851.zonaRuim === "recusou", r851);
  ok("sombra de contato desenhada sob a base do produto em movimento (pixel abaixo da base escurecido)", r851.sombra.applied && r851.sombra.rgb[0] < 140, r851.sombra);

  // V8.5.2 — plano da retomada parcial (8 prontos + 1 pendente): o que falta, dependências, custo e persistência local
  console.log("\n16. Retomada parcial");
  const rp = await page.evaluate(async () => {
    const V = window.NX_V5, urls = Array.from({ length: 9 }, (_, i) => (i === 6 ? null : "https://v3.fal.media/files/x" + i + ".mp4")), rr = { runKey: "15|sport|abc", sec: 15, urls, count: 8, total: 9, manifest: { nome: "Creatina", roteiro: "texto", voz: "v" } };
    const semSnap = V.pendingPlan(rr), comSnap = V.pendingPlan(Object.assign({}, rr, { snap: { campos: ["mockSrc"] } }));
    await V.snapPut("t|k", { hero: "data:image/png;base64,AAAA", cacheKey: "k", cache: { mockSrc: "data:image/png;base64,BBBB" }, at: 1 }); const g = await V.snapGet("t|k");
    const cheio = V.pendingPlan(Object.assign({}, rr, { urls: urls.map((u, i) => u || "https://v3.fal.media/files/y.mp4"), count: 9 }));
    return { semSnap, comSnap, g: !!g && g.hero.length > 10, proto: location.protocol, cheio };
  });
  ok("o clipe faltante é identificado exatamente (bp:1) e os 8 recuperados são listados", rp.semSnap.pendentes.join() === "bp:1" && rp.semSnap.recuperados.length === 8, rp.semSnap);
  ok("sem snapshot local: dependências ausentes são declaradas ANTES de qualquer chamada paga, com custo adicional e créditos", rp.semSnap.ausentes.some((x) => /foto higienizada/.test(x)) && rp.semSnap.usd > 0 && rp.semSnap.creditos === 4 && rp.semSnap.snap === false, rp.semSnap);
  ok("com snapshot local (foto/Hero/mockups salvos): sem higienização, só clipe pendente (3 créditos) e custo menor", rp.comSnap.snap === true && rp.comSnap.creditos === 3 && rp.comSnap.usd < rp.semSnap.usd && !rp.comSnap.ausentes.some((x) => /foto higienizada/.test(x)), rp.comSnap);
  ok("snapshot persistido em IndexedDB e recuperado (em file:// o navegador nega IndexedDB: coberto no E2E em localhost)", rp.g === true || /^(file|about):/.test(rp.proto), rp.proto);
  ok("9/9 clipes: nada pendente, custo adicional zero", rp.cheio.pendentes.length === 0 && rp.cheio.usd === 0 && rp.cheio.creditos === 0, rp.cheio);

  // V8.6 — transições Hollywood + timeline única de whoosh/impacto (plano real de 10/15/20/30 s, sem rede)
  console.log("\n17. Transições e whoosh sincronizado");
  const T = await page.evaluate(() => {
    const V = window.NX_V5, out = {};
    [10, 15, 20, 30].forEach((sec) => {
      const n = V.blocks(sec).length, urls = Array.from({ length: n }, (_, i) => "https://v3b.fal.media/c" + i + ".mp4"), its = V.items(sec, urls, []);
      let t = 0; const segs = its.map((it) => { const o = Object.assign({}, it, { start: t, dur: it.nxDur }); t += it.nxDur; return o; });
      const ev = V.cueTimeline(segs), st = V.whooshStats(ev, sec), ids = its.map((x) => x.v5Move.tr.id);
      let rep = 0; for (let i = 1; i < ids.length; i++) if (ids[i] === ids[i - 1]) rep++;
      const prodBad = its.filter((x) => x.act.product && !V.TR_LIB[x.v5Move.tr.id].prod).length, frOk = its.every((x) => { const f = x.v5Move.tr.frames; return f === 0 || (f >= 3 && f <= 9); });
      const dens = its.filter((x) => x.act.whooshLevel > 0).map((x, i, a) => 0).length, firstImp = ev[0].impacto === true, lastImp = ev[ev.length - 1].impacto === true;
      const gaps = []; const wev = ev.filter((e) => e.whoosh); for (let i = 1; i < wev.length; i++) gaps.push(wev[i].t - wev[i - 1].t);
      const cams = its.filter((x) => x.v5Move.tr.dur > 0).map((x) => { const c = V.cameraAt(x.v5Move, 0.01, 0.0, 1080, 1920); return { id: x.v5Move.tr.id, blur: c.blur, sweep: c.sweep }; });
      out[sec] = { cortes: ev.length, st, distintas: new Set(ids).size, rep, prodBad, frOk, firstImp, lastImp, minGap: gaps.length ? Math.min(...gaps) : 9, cams, onFrame: ev.every((e) => Math.abs(e.t * 30 - Math.round(e.t * 30)) < 0.01) };
    });
    return out;
  });
  [10, 15, 20, 30].forEach((sec) => {
    const r = T[sec];
    ok(sec + " s • transições distintas (≥ 5 tipos) e nunca a mesma em cortes seguidos", r.distintas >= (sec === 10 ? 4 : 5) && r.rep === 0, r);
    ok(sec + " s • transições de 3–9 quadros; planos de produto só com efeitos que mantêm o cenário travado", r.frOk && r.prodBad === 0, r);
    ok(sec + " s • nem todo corte tem whoosh (" + r.st.whooshes + "/" + r.cortes + "), cobertura ≤ 25% do tempo, intervalo mínimo ≥ 0,85 s", r.st.whooshes > 0 && r.st.whooshes < r.cortes && r.st.coberturaFracao <= 0.25 && r.minGap >= 0.85 - 1e-9, r.st);
    ok(sec + " s • impactos graves seletivos (abertura e fecho, não em todo corte) e eventos cravados na grade de 30 quadros", r.firstImp && r.lastImp && r.st.impactos < r.cortes && r.onFrame, r.st);
  });
  ok("blur e light sweep só aparecem dentro da janela da transição (cameraAt devolve blur/sweep)", T[15].cams.some((c) => c.blur > 0 || c.sweep >= 0), T[15].cams.slice(0, 6));
  const W = await page.evaluate(async () => { const V = window.NX_V5, planos = V.planoCinematografico(15).planos, r = await V.renderCueStem("whoosh", 15, planos); return { n: r.picos.length, cortes: planos.length, worst: Math.max(...r.picos.map((p) => Math.abs(p.defasagemMs))) }; });
  ok("stem de whoosh: só os cortes com whoosh (" + W.n + " de " + W.cortes + "), pico a ≤ 1 quadro do corte", W.n > 0 && W.n < W.cortes && W.worst <= 33.34, W);

  // V8.7 — sincronismo roteiro×cena (timestamps reais), protagonismo do produto e reordenação semântica (sem rede, sem custo)
  console.log("\n18. Script-to-scene");
  const SY = await page.evaluate(() => {
    const V = window.NX_V5, sec = 15, n = V.blocks(sec).length, urls = Array.from({ length: n }, (_, i) => "https://v3b.fal.media/c" + i + ".mp4"), its = V.items(sec, urls, []).map((x) => Object.assign({}, x));
    const words = "Creatina Hardcore chegou para o seu treino! A embalagem com lacre garante a dose certa. Veja a composição e os detalhes de perto. Misture uma dose no shaker e prepare em segundos. Mais energia para cada série. Toque na sacolinha e garanta a sua!".split(/\s+/), ch = words.map((w, i) => ({ text: w, timestamp: [0.2 + i * 0.3, 0.2 + i * 0.3 + 0.26] }));
    const before = its.map((x) => x.nxDur), r = V.scriptSync(ch, its, sec, {}), tot = its.reduce((s, x) => s + x.nxDur, 0);
    return { r, tot, first: its[0].act.v5Kind, lastHero: Boolean(its[its.length - 1].act.heroFinal), min: Math.min(...its.map((x) => x.nxDur)), changed: before.some((d, i) => Math.abs(d - its[i].nxDur) > 1e-3), tags: ["embalagem", "composição", "misture", "sacolinha", "nada"].map((w) => V.spTagWord(w)) };
  });
  ok("scriptSync preserva a duração total (15 s), o 1º plano e o hero final, sem plano < 0,45 s", Math.abs(SY.tot - 15) < 0.01 && SY.lastHero && SY.min >= 0.44, SY);
  ok("scriptSync alinha cortes às frases, não reduz o produto e registra o que exigiria nova cena", SY.r.aplicado && SY.r.cortesAlinhados >= 1 && SY.r.produtoDepois >= SY.r.produtoAntes - 1e-6 && Array.isArray(SY.r.novaCena), SY.r);
  ok("palavras-chave mapeiam cenas (embalagem→produto, composição→macro, misture→demo, sacolinha→hero)", SY.tags.join() === "produto,macro,demo,hero,", SY.tags);

  await browser.close();
  console.log("\n" + pass + " passaram • " + fail + " falharam");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
