#!/usr/bin/env node
/* V9.0.1 — regressão: a retomada informava US$ 1,40 e a execução exigia US$ 1,74 (cache do snapshot descartado por divergência de chave).
 * Produção de 15 s, 7 clipes salvos, pendentes bp:2 e bp:3. Sem chamadas pagas (v5_budget simulado). */
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0; const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + JSON.stringify(i) : "")); } };
function findPw() { for (const d of [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules"), "C:\\Users\\JOSP~1\\AppData\\Local\\Temp\\nxpw\\node_modules"].filter(Boolean)) { try { return require(path.join(d, "playwright-core")); } catch (_) {} } return null; }
function findChrome() { return [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].filter(Boolean).find((x) => fs.existsSync(x)); }
(async () => {
  const pw = findPw(), exe = findChrome(); if (!pw || !exe) { console.log("PULADO: playwright-core/navegador ausente"); process.exit(0); }
  const br = await pw.chromium.launch({ executablePath: exe, headless: true }), page = await br.newPage();
  await page.setContent("<html><body></body></html>"); await page.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
  const r = await page.evaluate(() => {
    const V = window.NX_V5, bl = V.blocks(15), urls = bl.map((b) => (b.kind === "bp" && (b.variant === 2 || b.variant === 3)) ? null : "https://x/clip.mp4");
    const snapCache = { key: "chave-do-snapshot", cutData: "data:x", cutCheck: { ok: true }, mockSrc: "data:x", hook: "data:x", endFrame: "data:x", heroFrame: "data:x", bpFrame2s0: "data:x", bpFrame3s0: "data:x" };
    const rr = { runKey: "15|sport|h", sec: 15, urls, count: 7, total: 9, layout: 2, snap: { at: 1 }, snapCache };
    window.__nxV5ResumeRun = rr; window.__nxV5Cache = Object.assign({}, snapCache); window.__nxV5PartialGo = true; window.__nxHeroPngDataUrl = "data:x";
    const painel = V.pendingPlan(rr), missing = bl.map((b, i) => urls[i] ? -1 : i).filter((i) => i >= 0);
    // execução: a chave calculada pelo generateInner DIVERGE da chave do snapshot
    const cache = V.resumeCache("V5.5.2:outro-hash:15:sport"), exec = V.usdMissing(bl, missing, cache);
    // lógica antiga (V9.0): cache descartado => { key } vazio
    const antigo = V.usdMissing(bl, missing, { key: "x" });
    return { pend: painel.pendentes, painel: painel.usd, exec: exec.total, antigo: antigo.total, mantido: !!(cache.bpFrame2s0 && cache.cutData), n: bl.length };
  });
  console.log("\nDivergência reproduzida e corrigida");
  ok("pendentes = bp:2 e bp:3 (7 clipes preservados de 9)", JSON.stringify(r.pend) === JSON.stringify(["bp:2", "bp:3"]), r.pend);
  ok("cálculo ANTIGO (cache descartado) exigia > painel (reprodução do defeito: 1,74 × 1,40)", r.antigo > r.painel + 1e-9, r);
  ok("painel = US$ 1,40 (2 clipes bp + margem, mockups restaurados)", Math.abs(r.painel - 1.4) < 1e-9, r.painel);
  ok("execução usa o MESMO cache restaurado e exige o MESMO valor do painel", r.mantido && Math.abs(r.exec - r.painel) < 1e-9, r);
  // pré-voo gratuito antes de qualquer débito: orçamento insuficiente bloqueia sem chamada paga
  const pf = await page.evaluate(async () => {
    const calls = []; window.fetch = async (u, o) => { const b = JSON.parse((o && o.body) || "{}"); calls.push(b.task); return new Response(JSON.stringify(b.task === "v5_budget" ? { ok: true, enabled: true, remainingPool: 0.14, remainingRun: 0.14, spentPool: 31.85 } : { ok: true, token: "t" }), { status: 200, headers: { "content-type": "application/json" } }); };
    const r = await window.NX_V5.resumePreflight(); return { ok: r.ok, msg: r.message || "", calls };
  });
  ok("pré-voo da retomada bloqueia com US$ 0,14 disponível (sem débito)", pf.ok === false && /Nada foi gerado nem cobrado/.test(pf.msg), pf);
  ok("somente chamadas gratuitas (v5_start/v5_budget); nenhuma v5_step/generate_angle", pf.calls.every((t) => /^(v5_start|v5_budget|v5_runs|v5_jobs|v5_manifest)$/.test(t)), pf.calls);
  await br.close(); console.log("\n" + pass + " passaram • " + fail + " falharam"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO " + (e && e.stack || e)); process.exit(1); });
