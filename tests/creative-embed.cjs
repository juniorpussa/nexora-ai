#!/usr/bin/env node
/* NEXORA.AI — Creative Studio embutido no index.html (navegador REAL, offline, sem créditos).
 * Carrega o index.html verdadeiro, abre a aba "🎨 Creative Studio", confere a herança do Hero PNG / foto, nome, nicho e descrição,
 * que o estúdio de vídeo continua intacto (setMode original ainda funciona) e que não há erro de JavaScript.
 * Uso: node tests/creative-embed.cjs  (opcionais: NX_CHROME, NX_PW) */
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http");
const ROOT = path.resolve(__dirname, "..");
function findPw() {
  const c = [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules")];
  for (const d of c) { if (!d) continue; try { return require(path.join(d, "playwright-core")); } catch (_) {} }
  return null;
}
const exe = [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((x) => x && fs.existsSync(x));
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + String(i).slice(0, 300) : "")); } };
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
function png(color) {
  // Small valid PNG (RGBA) generated in-browser would need canvas; here a 300x300 solid-colour PNG is built by hand.
  const zlib = require("zlib"), w = 300, h = 300, raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let x = 0; x < w; x++) { const o = y * (w * 4 + 1) + 1 + x * 4; raw[o] = color[0]; raw[o + 1] = color[1]; raw[o + 2] = color[2]; raw[o + 3] = 255; } }
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return "data:image/png;base64," + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]).toString("base64");
}
async function closeOverlay(page) {
  for (let i = 0; i < 3; i++) {
    if (!(await page.evaluate(() => !!document.querySelector("#nxExecOverlay.open")))) return;
    await page.mouse.click(4, 4); await page.waitForTimeout(250);
  }
}
(async () => {
  const pw = findPw();
  if (!pw || !exe) { console.log("PULADO: playwright-core ou navegador do sistema ausente"); process.exit(0); }
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split("?")[0]);
    if (u.startsWith("/api/")) { res.writeHead(401, { "content-type": "application/json" }); return res.end('{"ok":false,"code":"NAO_AUTENTICADO"}'); }
    const f = path.resolve(path.join(ROOT, u === "/" ? "index.html" : u));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); res.end(fs.readFileSync(f));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  const pageErrors = [], consoleErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  await ctx.route("**/*", (route) => { const u = route.request().url(); if (u.startsWith(base)) route.continue(); else route.abort(); });
  console.log("\n1. Aba na barra principal");
  await page.addInitScript(() => { try { localStorage.setItem("sb-test-auth-token", "{\"access_token\":\"x\"}"); } catch (e) {} }); /* sessao simulada: o estudio fica oculto para visitantes (Apresentacao) */
  await page.goto(base + "/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#nxCiTab", { timeout: 20000 });
  // The main app opens its own login modal for signed-out visitors; close it by clicking outside, like a user would.
  await page.waitForTimeout(1200);
  if (await page.evaluate(() => !!document.querySelector("#nxExecOverlay.open"))) { await page.mouse.click(4, 4); await page.waitForTimeout(300); }
  const bar = await page.evaluate(() => ({ labels: [...document.querySelectorAll("nav.mode-switch > button")].map((b) => b.textContent.replace(/\s+/g, " ").trim()), lastIsCi: !!document.querySelector("nav.mode-switch #nxCiTab"), ciNotModeBtn: !document.getElementById("nxCiTab").classList.contains("mode-btn") }));
  ok("barra tem as 5 abas originais + 🎨 Creative Studio", bar.labels.length >= 6 && bar.labels.some((l) => /Creative Studio/.test(l)) && /Superprodução/.test(bar.labels[0]) && /Remover Fundo/.test(bar.labels[4]) /* a barra cresceu (Publicar, Biblioteca…): as 5 originais seguem nas 5 primeiras posições */, JSON.stringify(bar.labels));
  ok("a nova aba NÃO usa a classe mode-btn (setMode do vídeo não é acionado)", bar.ciNotModeBtn && bar.lastIsCi);
  const modeBefore = await page.evaluate(() => document.querySelector(".mode-btn.active")?.dataset.mode);
  ok("modo inicial do vídeo preservado (video)", modeBefore === "video", modeBefore);

  console.log("\n2. Herança automática (Hero ainda processando → foto original)");
  const photoA = png([200, 40, 40]), heroA = png([40, 40, 200]);
  await page.evaluate((photo) => {
    window.__nxHeroCleanOk = false; window.__nxHeroPngDataUrl = "";
    const n = document.getElementById("inlineProductName"); n.value = "Biquíni Cortininha Floral";
    const d = document.getElementById("productDetailHint"); d.value = "biquíni vermelho com laço frontal, tecido liso";
    const t = document.getElementById("thumbPreview"); t.src = photo;
  }, photoA);
  await page.waitForFunction(() => { const t = document.getElementById("thumbPreview"); return t.complete && t.naturalWidth > 0; });
  await closeOverlay(page);
  await page.click("#nxCiTab");
  const open = await page.evaluate(() => ({ cls: document.body.classList.contains("nx-ci-open"), panel: !document.getElementById("nxCiPanel").hidden, layoutHidden: getComputedStyle(document.querySelector("main.shell .layout")).display === "none", active: document.getElementById("nxCiTab").classList.contains("active") }));
  ok("estúdio aparece dentro da própria página (painel full-width) e o vídeo é só ocultado por CSS", open.cls && open.panel && open.layoutHidden && open.active, JSON.stringify(open));
  const frame = await (async () => { for (let i = 0; i < 60; i++) { const f = page.frames().find((x) => x.url().includes("/creative-intelligence.html")); if (f) return f; await page.waitForTimeout(250); } return null; })();
  ok("iframe same-origin carregado sem sair da página", !!frame && frame.url().startsWith(base) && page.url().startsWith(base + "/index.html"));
  await frame.waitForFunction(() => document.getElementById("pname")?.value, null, { timeout: 20000 });
  const a = await frame.evaluate(() => ({ name: pname.value, niche: pniche.value, visual: pvisual.value, src: document.getElementById("source").src.slice(0, 22), hidden: document.getElementById("source").hidden, embed: document.documentElement.classList.contains("embed"), headerHidden: getComputedStyle(document.querySelector("header")).display === "none", headline: tHeadline.value }));
  ok("herda nome do produto", a.name === "Biquíni Cortininha Floral", a.name);
  ok("herda nicho (perfil genérico \"Universal\" é ignorado; cai na inferência pelo nome)", a.niche === "moda praia", a.niche);
  ok("herda descrição visual", a.visual.startsWith("biquíni vermelho"), a.visual);
  ok("usa a foto carregada enquanto o Hero processa", a.src === "data:image/png;base64," && !a.hidden);
  ok("modo embutido: cabeçalho próprio oculto e texto automático usa o nome", a.embed && a.headerHidden && /Biquíni/.test(a.headline), JSON.stringify(a));
  const infoPhoto = await page.textContent("#nxCiInfo");
  ok("barra informa que é a foto e que o Hero entra sozinho", /foto original/.test(infoPhoto), infoPhoto);

  console.log("\n3. Hero PNG fica pronto → troca automática");
  const srcPhoto = await frame.evaluate(() => document.getElementById("source").src);
  await page.evaluate((h) => { window.__nxHeroPngDataUrl = h; window.__nxHeroCleanOk = true; }, heroA);
  await frame.waitForFunction((prev) => document.getElementById("source").src !== prev, srcPhoto, { timeout: 15000 });
  const srcHero = await frame.evaluate(() => document.getElementById("source").src);
  ok("Hero PNG higienizado substitui a foto sem ação do usuário", srcHero === heroA, srcHero.slice(0, 40));
  if (process.env.NX_SHOT) { await page.addStyleTag({ content: "#nxExecOverlay{display:none!important}" }); await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800); await page.screenshot({ path: process.env.NX_SHOT }); }
  ok("barra informa Hero PNG higienizado", /Hero PNG higienizado/.test(await page.textContent("#nxCiInfo")));
  await page.evaluate(() => { document.getElementById("inlineProductName").value = "Biquíni Cortininha Floral Premium"; });
  await frame.waitForFunction(() => pname.value.endsWith("Premium"), null, { timeout: 10000 });
  ok("mudança do nome no NEXORA propaga enquanto o campo não foi editado pelo usuário", true);
  await closeOverlay(page);
  await frame.locator("#pname").click({ clickCount: 3 });
  await page.keyboard.type("Nome do cliente"); // real typing => trusted input events
  await page.evaluate(() => { document.getElementById("inlineProductName").value = "Outro nome vindo do NEXORA"; });
  await page.waitForTimeout(3500);
  ok("edição manual do cliente nunca é sobrescrita", (await frame.evaluate(() => pname.value)) === "Nome do cliente");

  console.log("\n4. Volta ao vídeo (setMode original intacto)");
  await closeOverlay(page);
  await page.click('.mode-btn[data-mode="image"]');
  const back = await page.evaluate(() => ({ cls: document.body.classList.contains("nx-ci-open"), panelHidden: document.getElementById("nxCiPanel").hidden, active: document.querySelector(".mode-btn.active")?.dataset.mode, layout: getComputedStyle(document.querySelector("main.shell .layout")).display !== "none", name: document.getElementById("inlineProductName").value }));
  ok("outra aba fecha o Creative Studio e o setMode original roda (modo image ativo)", !back.cls && back.panelHidden && back.active === "image" && back.layout, JSON.stringify(back));
  ok("campos do vídeo preservados", back.name === "Outro nome vindo do NEXORA");
  await closeOverlay(page);
  await page.click('.mode-btn[data-mode="video"]');
  await closeOverlay(page);
  await page.click("#nxCiBack").catch(() => {});
  await closeOverlay(page);
  await page.click("#nxCiTab");
  await page.click("#nxCiBack");
  ok("botão 'Voltar ao estúdio' também fecha", !(await page.evaluate(() => document.body.classList.contains("nx-ci-open"))));

  console.log("\n5. Console");
  const relevant = pageErrors.filter((e) => !/supabase|jsdelivr|Failed to fetch|NetworkError|Load failed/i.test(e));
  ok("nenhum erro de JavaScript não tratado (pageerror)", relevant.length === 0, relevant.join(" | "));
  const mine = consoleErrors.filter((e) => /creative-intelligence|nx-ci|fonts\//i.test(e) && !/ERR_FAILED|net::|Failed to load resource/i.test(e));
  ok("nenhum erro de console originado do Creative Studio", mine.length === 0, mine.join(" | "));
  await browser.close(); server.close();
  console.log("\n" + pass + " passaram • " + fail + " falharam");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
