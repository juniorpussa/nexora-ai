#!/usr/bin/env node
/* NEXORA.AI — MINHA BIBLIOTECA v2: interface em NAVEGADOR REAL (Chrome do sistema via playwright-core), com /api/library e o
 * Storage (URLs assinadas) SIMULADOS por page.route. Nenhuma chamada a /api/generate ou a fornecedor de mídia.
 *   NX_CHROME=caminho do chrome (opcional)   NX_PW=pasta com playwright-core (opcional)   node tests/v14-library-ui.cjs */
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http");
const ROOT = path.resolve(__dirname, "..");
function findPw() {
  const c = [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules")].filter(Boolean);
  for (const d of c) { try { return require(path.join(d, "playwright-core")); } catch (_) {} }
  return null;
}
const pw = findPw();
if (!pw) { console.log("SKIP: playwright-core não encontrado (defina NX_PW)."); process.exit(0); }
const CHROME = process.env.NX_CHROME || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
if (!CHROME) { console.log("SKIP: Chrome/Edge não encontrado (defina NX_CHROME)."); process.exit(0); }

let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + String(i).slice(0, 300) : "")); } };
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000002d0000005000806000000", "hex"); // cabeçalho PNG 720x1280 RGBA (suficiente para o <img>)

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const f = path.join(ROOT, p === "/" ? "index.html" : p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  const ext = path.extname(f);
  res.writeHead(200, { "content-type": ext === ".html" ? "text/html; charset=utf-8" : ext === ".js" ? "application/javascript" : "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await pw.chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--disable-gpu"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { localStorage.setItem("sb-test-auth-token", JSON.stringify({ access_token: "tok-ui" })); });
  const page = await ctx.newPage();
  const pageErrors = []; page.on("pageerror", (e) => pageErrors.push(e.message)); // diagnóstico: erros de execução do app
  const calls = { list: [], get: [], save: [], del: [], gen: 0, repair: [] };
  let items = [{ id: "11111111-1111-4111-8111-111111111111", name: "Creme Mock", link: "https://www.tiktok.com/view/product/1", platform: "tiktok", thumb: "https://sb.test/thumb.png", bytes: 1000, updatedAt: new Date().toISOString() }];
  await page.route("**/api/library", async (route) => {
    const body = JSON.parse(route.request().postData() || "{}");
    if (body.action === "list") {
      calls.list.push(body);
      const q = (body.q || "").toLowerCase();
      const all = items.filter((x) => !q || x.name.toLowerCase().includes(q));
      const off = body.cursor ? Number(Buffer.from(body.cursor, "base64url").toString()) : 0; // cursor simulado: offset em base64url
      const pg = all.slice(off, off + 2); // página de 2 (força "Carregar mais")
      const nextCursor = off + 2 < all.length ? Buffer.from(String(off + 2)).toString("base64url") : null;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, items: pg, nextCursor, usedBytes: 1000, limitBytes: 314572800 }) });
    }
    if (body.action === "get") {
      calls.get.push(body);
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, item: { id: items[0].id, name: "Creme Mock", link: items[0].link, platform: "tiktok", data: { desc: "Creme hidratante", macro: "textura" }, images: { transparent: { url: "https://sb.test/hero.png", available: true, alpha: true, w: 720, h: 1280 }, original: { url: "", available: false } }, gallery: [], bytes: 1000 } }) });
    }
    if (body.action === "delete") { calls.del.push(body); items = items.filter((x) => x.id !== body.id); return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, deleted: 1 }) }); }
    return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "x", code: "LIB_ACTION" }) });
  });
  await page.route("https://sb.test/**", (route) => route.fulfill({ status: 200, contentType: "image/png", body: PNG }));
  await page.route("**/api/generate", (route) => { calls.gen++; return route.fulfill({ status: 500, contentType: "application/json", body: "{}" }); });
  await page.route(/^https:\/\/(?!sb\.test)/, (route) => route.abort()); // nada externo (CDNs, fontes) — o teste é local

  try {
    await page.goto(origin + "/index.html", { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => typeof window.NX_LIB_SAVE_SOON === "function" && !!document.getElementById("btnMyLibrary"), null, { timeout: 60000 });
    console.log("== Minha Biblioteca v2 (interface, navegador real) ==");
    ok("botão MINHA BIBLIOTECA presente no cabeçalho", await page.isVisible("#btnMyLibrary"));
    await page.click("#btnMyLibrary");
    await page.waitForSelector("#nxLibList .nx-vault-btn", { timeout: 10000 }).catch(() => {});
    ok("modal abre e lista o produto salvo", await page.isVisible("#nxLibModal") && (await page.textContent("#nxLibList")).includes("Creme Mock"));
    ok("cota exibida (uso de armazenamento)", (await page.textContent("#nxLibQuota")).includes("Armazenamento:"), await page.textContent("#nxLibQuota"));
    await page.fill("#nxLibSearch", "zzz");
    await page.waitForFunction(() => document.getElementById("nxLibMsg").textContent.includes("Nenhum produto"), null, { timeout: 5000 }).catch(() => {});
    ok("busca sem resultado mostra mensagem", (await page.textContent("#nxLibMsg")).includes("Nenhum produto encontrado"));
    await page.fill("#nxLibSearch", "creme");
    await page.waitForFunction(() => document.getElementById("nxLibList").textContent.includes("Creme Mock"), null, { timeout: 5000 }).catch(() => {});
    ok("busca por nome retorna o produto", (await page.textContent("#nxLibList")).includes("Creme Mock"));
    calls.gen = 0;
    await page.click("#nxLibList button:has-text('Usar')");
    await page.waitForFunction(() => document.getElementById("inlineProductName")?.value === "Creme Mock", null, { timeout: 15000 }).catch(() => {});
    ok("Usar preenche o nome do produto", (await page.inputValue("#inlineProductName")) === "Creme Mock");
    ok("Usar preenche a descrição", (await page.inputValue("#productDetailHint")) === "Creme hidratante");
    ok("Usar restaura o Hero (estado de Hero pronto)", await page.evaluate(() => window.__nxHeroCleanOk === true && (window.__nxHeroPngDataUrl || "").startsWith("data:image/png")));
    ok("Usar NÃO chama /api/generate nem nenhum fornecedor (0 chamadas pagas)", calls.gen === 0, calls.gen);
    ok("Usar registra o ID ativo (salvamentos futuros atualizam o mesmo registro)", (await page.evaluate(() => window.NX_LIB_ACTIVE_ID)) === items[0].id);
    // exclusão com confirmação: cancelar não apaga; confirmar apaga
    await page.click("#btnMyLibrary");
    page.once("dialog", (d) => d.dismiss());
    await page.click("#nxLibList button:has-text('Excluir')");
    await page.waitForTimeout(300);
    ok("exclusão cancelada na confirmação não chama a API", calls.del.length === 0);
    page.once("dialog", (d) => d.accept());
    await page.click("#nxLibList button:has-text('Excluir')");
    await page.waitForFunction(() => document.getElementById("nxLibList").textContent.includes("Nenhum produto"), null, { timeout: 5000 }).catch(() => {});
    ok("exclusão confirmada remove o item e atualiza a lista", calls.del.length === 1 && items.length === 0 && (await page.textContent("#nxLibList")).includes("Nenhum produto"));
    // paginação: 5 produtos em páginas de 2 → "Carregar mais" anexa sem repetir e some no fim
    items = Array.from({ length: 5 }, (_, i) => ({ id: `22222222-2222-4222-8222-22222222222${i}`, name: `Lote ${i}`, link: "https://www.tiktok.com/view/product/" + (100 + i), platform: "tiktok", thumb: "https://sb.test/thumb.png", bytes: 1000, updatedAt: new Date().toISOString() }));
    await page.evaluate(() => { const el = document.getElementById("nxLibSearch"); el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForFunction(() => document.querySelectorAll("#nxLibList .nx-lib-card").length === 2, null, { timeout: 8000 }).catch(() => {});
    const dbg1 = JSON.stringify({ cards: await page.locator("#nxLibList .nx-lib-card").count(), more: await page.locator("#nxLibMoreBtn").count(), msg: await page.textContent("#nxLibMsg"), search: await page.inputValue("#nxLibSearch"), listCalls: calls.list.length, lastList: calls.list[calls.list.length - 1], itemsNow: items.length, pageErrors, text: (await page.textContent("#nxLibList")).slice(0, 160) });
    ok("1ª página: 2 cards e botão 'Carregar mais' visível", (await page.locator("#nxLibList .nx-lib-card").count()) === 2 && (await page.isVisible("#nxLibMoreBtn")), dbg1);
    await page.click("#nxLibMoreBtn");
    await page.waitForFunction(() => document.querySelectorAll("#nxLibList .nx-lib-card").length === 4, null, { timeout: 5000 }).catch(() => {});
    const names2 = await page.locator("#nxLibList .nx-lib-card").allTextContents();
    ok("'Carregar mais' anexa a 2ª página sem repetir produtos", names2.length === 4 && new Set(names2).size === 4, names2.length);
    await page.click("#nxLibMoreBtn");
    await page.waitForFunction(() => document.querySelectorAll("#nxLibList .nx-lib-card").length === 5, null, { timeout: 5000 }).catch(() => {});
    ok("última página: 5 cards, botão 'Carregar mais' removido", (await page.locator("#nxLibList .nx-lib-card").count()) === 5 && (await page.locator("#nxLibMoreBtn").count()) === 0);
    ok("páginas seguintes enviam o cursor da página anterior", calls.list.filter((c) => c.cursor).length === 2 && calls.list.every((c) => c.action === "list"));
  } catch (e) {
    fail++; console.log("  ✘ erro de execução: " + e.message.split("\n")[0]);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`\n${pass} passaram · ${fail} falharam`);
  process.exit(fail ? 1 : 0);
})();
