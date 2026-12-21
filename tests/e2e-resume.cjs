#!/usr/bin/env node
/* NEXORA V8.5.2 — E2E em NAVEGADOR REAL da RETOMADA PARCIAL: 8 clipes prontos + 1 pendente (bp:1), interrupção por HTTP 402, atualização da página e retomada.
 * Todos os serviços pagos são SIMULADOS (sem rede, sem créditos). Prova: nenhum recurso pronto é gerado/cobrado de novo; o estado sobrevive ao 402 e à recarga.
 * Uso: node tests/e2e-resume.cjs [--debug] */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const ROOT = path.resolve(__dirname, ".."), DEBUG = process.argv.includes("--debug");
const findPw = () => { for (const d of [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules")].filter(Boolean)) { try { return require(path.join(d, "playwright-core")); } catch (_) {} } return null; };
const exe = [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].filter(Boolean).find((x) => fs.existsSync(x));
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i)) : "")); } };
(async () => {
  const pw = findPw(); if (!pw || !exe) { console.log("PULADO: playwright-core ou navegador ausente"); process.exit(0); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nxe2er-")), clip = path.join(dir, "c.mp4");
  cp.execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=720x1280:r=24:d=5", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "ultrafast", clip]);
  const v5src = fs.readFileSync(path.join(ROOT, "nexora-v5-commercial.js"), "utf8");
  const blocksOf = new Function(v5src.slice(v5src.indexOf("var LAYOUT = 2;"), v5src.indexOf("function planRange")) + "; return blocks;")();
  const STEPS = blocksOf(15).map((b) => (b.kind === "b1" ? "video_b1" : b.kind === "b3" ? "video_b3" : "video_" + b.kind + ":" + b.variant)), MISSING = STEPS.indexOf("video_bp:1");
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } }), page = await ctx.newPage();
  const errs = [], paid = [], steps = []; let RUN = "15|sport|e2etest-000000";
  page.on("pageerror", (e) => errs.push(String((e && e.message) || e)));
  page.on("console", (m) => { if (DEBUG) console.log("   [console." + m.type() + "] " + m.text().slice(0, 200)); });
  page.on("dialog", (d) => d.accept());
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url()), req = route.request();
    if (u.hostname === "localhost" && !u.pathname.startsWith("/api/")) { const rel = decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname), fp = path.join(ROOT, rel); if (fs.existsSync(fp) && fs.statSync(fp).isFile()) return route.fulfill({ path: fp }); return route.fulfill({ status: 404, body: "" }); }
    if (/fal\.media$/.test(u.hostname)) return route.fulfill({ path: clip, contentType: "video/mp4", headers: { "access-control-allow-origin": "*" } });
    if (u.pathname.startsWith("/api/")) {
      let body = {}; try { body = JSON.parse(req.postData() || "{}"); } catch (_) {}
      const task = body.task || body.action || u.pathname, J = (o, s) => route.fulfill({ status: s || 200, contentType: "application/json", body: JSON.stringify(o) });
      if (task === "v5_start") return J({ ok: true, token: "tok", sec: 15, charged: 0 });
      if (task === "v5_runs") return J({ ok: true, runs: [{ clientRun: RUN, clips: 8, credits: 26, updatedAt: new Date().toISOString() }] });
      if (task === "v5_jobs") return J({ ok: true, jobs: STEPS.map((s, i) => i === MISSING ? null : ({ step: s, video_url: "https://v3b.fal.media/c" + i + ".mp4", state: "done", charged: 3 })).filter(Boolean) });
      if (task === "v5_manifest") return J({ ok: true, manifest: { v: 1, sec: 15, theme: "sport", nome: "Creatina Hardcore", roteiro: "Creatina Hardcore. Toque na sacolinha e garanta a sua!", voz: "", plano: STEPS } });
      if (task === "v5_budget") return J({ ok: true, enabled: false });
      if (task === "v5_step") { paid.push(body.step || "?"); steps.push(body.step || "?"); return J({ error: "Orçamento interno simulado esgotado", code: "V5_USD_BUDGET", charged: 0 }, 402); }
      if (/^(poll|tts|voice|generate_|remove_?bg|mockup|image|video)/i.test(String(task))) { paid.push(String(task)); return J({ ok: false, error: "mock" }, 503); }
      if (/^\/api\/(me|checkout|webhook)/.test(u.pathname)) return J({ ok: true, credits: 3321, user: { id: "u1" } });
      return J({ ok: false, error: "serviço simulado indisponível: " + task, code: "E2E_MOCK" }, 503);
    }
    return route.fulfill({ status: 204, body: "" });
  });
  await page.addInitScript(() => { try { localStorage.setItem("nxUsdCap", "0"); localStorage.setItem("sb-test-auth-token", "{\"access_token\":\"x\"}"); document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#nxRecBar.nx-rec-idle{display:block!important} #nxRecBar{position:relative!important;z-index:2147483000!important} #nxV82Resume{display:block!important} #btnBuild{display:inline-block!important}"; document.head.appendChild(st); }); /* sessao simulada (o estudio fica oculto para visitantes) + painel de Recuperacao visivel no estado ocioso: a limpeza visual o esconde, mas o teste exercita o fluxo de reedicao */ } catch (e) {} });
  const load = async () => { await page.goto("http://localhost/index.html", { waitUntil: "domcontentloaded" }); await page.waitForTimeout(2500); };
  const txt = () => page.evaluate(() => (document.getElementById("nxV82Msg") || {}).innerText || "");
  const stage = () => page.evaluate(() => (document.getElementById("stage") || {}).innerText || "");
  await load();
  console.log("1) armar a retomada (8/9)");
  await page.click("#nxV82BtnResume"); await page.waitForSelector("#nxV82Msg button[data-run]", { timeout: 8000 }); await page.click("#nxV82Msg button[data-run]"); await page.waitForSelector("#nxV85BtnPartial", { timeout: 8000 });
  let t = await txt();
  ok("painel mostra 8 recuperados e o pendente exato (bp:1)", /8\/9/.test(t) && /Pendentes:\s*bp:1/.test(t), t.slice(0, 400));
  ok("painel mostra recursos recuperados, ausentes indispensáveis e custo adicional ANTES de qualquer chamada", /Recursos recuperados/.test(t) && /Ausentes indispensáveis/.test(t) && /Consumo adicional previsto: \d+ créditos/.test(t) && !/US\$/.test(t) && /Nada é cobrado até você confirmar/.test(t));
  ok("botões RETOMAR SOMENTE ETAPAS PENDENTES e FINALIZAR existem; FINALIZAR bloqueado com 8/9", !!(await page.$("#nxV85BtnPartial")) && (await page.$eval("#nxV83BtnFinalize", (b) => b.disabled)) === true);
  ok("armar não chamou nenhum serviço pago", paid.length === 0, paid);
  console.log("2) atualizar a página: a retomada persiste");
  await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForTimeout(3500);
  const st2 = await page.evaluate(() => { const r = window.__nxV5ResumeRun; return r ? { count: r.count, total: r.total, runKey: r.runKey } : null; });
  ok("após recarregar, a retomada é restaurada sozinha (8/9, mesmo identificador da produção original)", !!st2 && st2.count === 8 && st2.total === 9 && st2.runKey === RUN, st2);
  ok("o painel reaparece com o botão de retomada parcial", !!(await page.$("#nxV85BtnPartial")));
  console.log("3) retomar parcial SEM foto/snapshot: bloqueia sem gastar e mantém o estado");
  await page.click("#nxV85BtnPartial"); await page.waitForTimeout(1500);
  ok("sem a foto: pede a foto (nenhuma higienização/geração paga disparada)", /Envie a foto do produto|foto/i.test(await stage()) && paid.length === 0, { stage: (await stage()).slice(0, 200), paid });
  ok("o estado da retomada NÃO foi limpo pelo clique", (await page.evaluate(() => !!window.__nxV5ResumeRun)) === true);
  console.log("4) com snapshot local (foto higienizada/Hero + mockups salvos): retoma só o pendente e sofre HTTP 402");
  const seed = await page.evaluate(async (RUNK) => {
    const c = document.createElement("canvas"); c.width = 72; c.height = 128; const x = c.getContext("2d"); x.fillStyle = "rgb(200,20,30)"; x.fillRect(16, 20, 40, 90); const hero = c.toDataURL("image/png"), V = window.NX_V5;
    const hh = V.heroHash(hero), run = "15|sport|" + hh, key = V.cacheVersion + ":" + hh + ":15:sport";
    await V.snapPut(run, { hero, cacheKey: key, cutCheck: { ok: true, issues: [] }, cache: { cutData: hero, mockSrc: hero, endFrame: hero, heroFrame: hero, hook: hero, bpFrame0s0: hero, bpFrame1s0: hero }, at: Date.now() }); return run;
  });
  RUN = seed; await page.evaluate((r) => localStorage.setItem("nxV5ResumePersist", JSON.stringify({ runKey: r, at: Date.now() })), RUN); await page.waitForTimeout(500); await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForTimeout(3500);
  const snapOk = await page.evaluate(() => { const r = window.__nxV5ResumeRun; return r ? { count: r.count, snap: !!r.snap, hero: !!window.__nxHeroPngDataUrl } : null; });
  ok("snapshot local restaurado na retomada (foto/Hero e mockups voltam sem nova chamada)", !!snapOk && snapOk.count === 8 && snapOk.snap && snapOk.hero, snapOk);
  const t4 = await txt(); ok("com snapshot o custo adicional cai e a foto deixa de ser dependência ausente", !/foto higienizada\/Hero PNG e mockups \(não foram persistidos/.test(t4) && /Custo adicional previsto|\(0 créditos\)/.test(t4), t4.slice(0, 500)); /* a UI mostra custo em créditos (sem US$) e, com snapshot completo, "0 créditos" */
  paid.length = 0; steps.length = 0;
  await page.click("#nxV85BtnPartial"); await page.waitForTimeout(9000);
  ok("a geração parcial NÃO pediu higienização/recorte/mockups/imagens/clipes dos recursos prontos (somente o pendente)", steps.every((s) => /bp:1|bp1/.test(s)) && !steps.some((s) => /video_b1|video_b2|video_b3|video_bp:0|still_hook|still_action|cutout|hand/.test(s)), steps);
  ok("nenhuma locução/voz/outra chamada paga foi feita", paid.every((p) => /^(video_bp:1|mockup.*|v5_step)/.test(p) || /bp:1/.test(p)), paid);
  const st5 = await page.evaluate(() => { const r = window.__nxV5ResumeRun; return r ? { count: r.count, total: r.total, runKey: r.runKey, persist: localStorage.getItem("nxV5ResumePersist") } : null; });
  ok("após o HTTP 402 a retomada continua armada e persistida (nada foi limpo; mesmo identificador)", !!st5 && st5.count === 8 && st5.runKey === RUN && !!st5.persist, st5);
  console.log("5) recarregar de novo após o 402");
  await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForTimeout(3500);
  ok("novo carregamento após o 402 ainda restaura a retomada 8/9", (await page.evaluate(() => { const r = window.__nxV5ResumeRun; return !!r && r.count === 8; })) === true);
  ok("'Criar novo comercial original' limpa a retomada persistida", await (async () => { await page.click("#nxV82BtnNew"); return page.evaluate(() => !window.__nxV5ResumeRun && !localStorage.getItem("nxV5ResumePersist")); })());
  ok("sem ReferenceError/SyntaxError em todo o fluxo", !errs.some((e) => /ReferenceError|SyntaxError/.test(e)), errs.slice(0, 3));
  await browser.close();
  console.log("\n" + pass + " passaram • " + fail + " falharam"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
