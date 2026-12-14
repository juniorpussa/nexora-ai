#!/usr/bin/env node
/* NEXORA v9.2 — layout 3 (UGC) no ORQUESTRADOR V5 REAL do navegador (nexora-v5-commercial.js em Chrome), SEM chamadas pagas: todo /api/generate é interceptado e respondido por um simulador.
 * Prova: plano ugc:i enviado em v5_start; só passos mockup/video_ugc (nunca b1/b2/bp/b3); cada clipe usa um quadro opaco; itens com janelas de 1,5–2,5 s, cortes secos, whoosh em cada corte;
 * auditoria e gate pré-geração do layout 3; layouts 1/2 e a flag desligada seguem iguais.   node tests/ugc-client.cjs */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0; const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i)) : "")); } };
function findPw() { for (const d of [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules"), "C:\\Users\\JOSP~1\\AppData\\Local\\Temp\\nxpw\\node_modules"].filter(Boolean)) { try { return require(path.join(d, "playwright-core")); } catch (_) {} } return null; }
function findChrome() { return [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].filter(Boolean).find((x) => fs.existsSync(x)); }
(async () => {
  const pw = findPw(), exe = findChrome(); if (!pw || !exe) { console.log("PULADO: playwright-core/navegador ausente"); process.exit(0); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nxugcc-")), clip = path.join(tmp, "clip.mp4");
  cp.spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=540x960:r=24:d=5", "-c:v", "libx264", "-pix_fmt", "yuv420p", clip]);
  if (!fs.existsSync(clip)) { console.log("PULADO: ffmpeg ausente"); process.exit(0); }
  const br = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--autoplay-policy=no-user-gesture-required"] }), page = await br.newPage();
  const calls = { steps: [], starts: [], other: [] }; let jpg = null;
  await page.route("**/*", async (route) => {
    const u = route.request().url();
    if (/\/api\/generate$/.test(u)) {
      let b = {}; try { b = JSON.parse(route.request().postData() || "{}"); } catch (_) {}
      const J = (o) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o) });
      if (b.task === "v5_start") { calls.starts.push(b); return J({ ok: true, token: "tok", sec: b.durationSec, layout: 3, admin: true }); }
      if (b.task === "v5_budget") return J({ ok: true, enabled: false });
      if (b.task === "v5_jobs") return J({ ok: true, jobs: [] });
      if (b.task === "v5_manifest" || b.task === "v5_job_mark") return J({ ok: true });
      if (b.task === "mockup_fidelity_check") return J({ ok: true });
      if (b.task === "scene_activity_check") return J({ ok: true });
      if (b.task === "v5_step") { calls.steps.push(b.step); if (/^mockup:/.test(b.step)) return J({ ok: true, imageUrl: jpg, charged: 0 }); if (/^video_ugc:\d+$/.test(b.step)) return J({ ok: true, videoUrl: "https://v3.fal.media/files/x/" + b.step.replace(":", "_") + ".mp4", charged: 3, regenToken: "rt" }); return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "passo inesperado " + b.step, code: "V5_BAD_STEP" }) }); }
      calls.other.push(b.task); return J({ ok: true });
    }
    if (/fal\.media/.test(u)) return route.fulfill({ status: 200, contentType: "video/mp4", body: fs.readFileSync(clip), headers: { "access-control-allow-origin": "*" } });
    if (u === "https://nx.test/") return route.fulfill({ status: 200, contentType: "text/html", body: "<html><body><input id='inlineProductName' value='Fone Bluetooth Pro'></body></html>" });
    return route.fulfill({ status: 404, body: "" });
  });
  await page.goto("https://nx.test/"); await page.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
  jpg = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 720; c.height = 1280; const g = c.getContext("2d"); g.fillStyle = "#c9b79c"; g.fillRect(0, 0, 720, 1280); g.fillStyle = "#2a4d8f"; g.fillRect(250, 500, 220, 420); return c.toDataURL("image/jpeg", 0.9); });

  console.log("\n1. Plano e itens do layout 3 (sem flag = igual a antes)");
  const base = await page.evaluate(() => { const V = window.NX_V5; return { off10: V.blocks(10).map((b) => b.kind).join(","), lay: V.layoutFor(10) }; });
  ok("flag desligada: 10 s segue no plano antigo (b1 … b3) e layoutFor = 2", /^b1,/.test(base.off10) && /b3$/.test(base.off10) && base.lay === 2, base);
  await page.evaluate(() => localStorage.setItem("nxUgcLayout", "1"));
  const on = await page.evaluate(() => { const V = window.NX_V5, r = {}; [10, 15, 20].forEach((s) => { r[s] = { lay: V.layoutFor(s), blocks: V.blocks(s).map((b) => b.kind + ":" + b.variant) }; }); return r; });
  ok("flag ligada: 10 s → 5 clipes ugc:0..4; 15 s → 6 clipes ugc:0..5; 20 s continua no plano antigo", on[10].lay === 3 && on[10].blocks.join() === "ugc:0,ugc:1,ugc:2,ugc:3,ugc:4" && on[15].blocks.length === 6 && on[20].lay === 2, on);
  const it = await page.evaluate(() => { const V = window.NX_V5, out = {}; [10, 15].forEach((s) => { const urls = V.blocks(s).map((_, i) => "https://v3.fal.media/x/c" + i + ".mp4"), its = V.items(s, urls, []); out[s] = { n: its.length, durs: its.map((x) => x.nxDur), tot: its.reduce((a, x) => a + x.nxDur, 0), win: its.map((x) => [x.sliceStart, x.sliceEnd]), whoosh: its.map((x) => x.act.whooshLevel), sfx: its.map((x) => x.act.sfxKind), hero: its[its.length - 1].act.heroFinal, punch: its.map((x) => x.v5Move.punch.amt), prod: its.some((x) => x.act.product), audit: V.auditPlan(s, its), gate: V.gatePreGeracao(s, {}) }; }); return out; });
  ok("10 s: 5 janelas de 2,0 s (total 10,0 s); 15 s: 6 janelas de 2,5 s (total 15,0 s); janela inicial dur/5 de cada clipe de 5 s", it[10].n === 5 && it[10].tot === 10 && it[15].n === 6 && it[15].tot === 15 && it[10].win[0][1] === 0.4 && it[15].win[0][1] === 0.5, it);
  ok("cada clipe 1,5–2,5 s; cortes secos; whoosh em todo corte (nenhum no 1º plano); zoom de entrada 5–12%; último = hero; produto não 'travado' no compositor (movimento real preservado)", [10, 15].every((s) => it[s].durs.every((d) => d >= 1.5 && d <= 2.5) && it[s].whoosh[0] === 0 && it[s].whoosh.slice(1).every((w) => w === 1) && it[s].punch.every((p) => p >= 0.05 && p <= 0.12) && it[s].hero === true && it[s].prod === false), it[10]);
  ok("auditoria do plano UGC e gate pré-geração aprovam (cortes secos, whoosh, hero em movimento, quadros totais)", [10, 15].every((s) => it[s].audit.ok && it[s].gate.ok), { a10: it[10].audit.checks.filter((c) => !c.ok), g10: it[10].gate.bloqueios, a15: it[15].audit.checks.filter((c) => !c.ok), g15: it[15].gate.bloqueios });

  console.log("\n2. generate() REAL com fornecedores simulados (0 chamadas pagas)");
  const res = await page.evaluate(async () => {
    const V = window.NX_V5, hero = (function () { const c = document.createElement("canvas"); c.width = 720; c.height = 1280; const g = c.getContext("2d"); g.fillStyle = "#2a4d8f"; g.beginPath(); g.roundRect(250, 380, 220, 520, 30); g.fill(); return c.toDataURL("image/png"); })();
    window.__nxHeroPngDataUrl = hero; window.__nxHeroCleanOk = true; const urls = [], kfs = [], msgs = [];
    try {
      await V.generate({ sec: 10, hero, readyClipUrls: urls, onStatus: (i, m) => msgs.push(i + ":" + m), onClip: (i, u, kf) => { urls[i] = u; if (kf) kfs[i] = kf; } });
    } catch (e) { return { err: String(e && e.message || e), msgs: msgs.slice(-8) }; }
    const its = V.items(10, urls, kfs); return { urls: urls.slice(), n: urls.filter(Boolean).length, its: its.length, tot: its.reduce((a, x) => a + x.nxDur, 0), kfOpaque: kfs.every((k) => /^data:image\/jpeg/.test(k || "")), msgs: msgs.slice(-6) };
  });
  ok("generate() concluiu os 5 clipes ugc:i (sem erro)", !res.err && res.n === 5, res);
  const stPlan = calls.starts.filter((x) => Array.isArray(x.plan)); /* o painel de recuperação pode chamar v5_start (gratuito) sem plano; o do generate() sempre traz o plano */
  ok("v5_start do generate() recebeu o plano ugc:0..4", stPlan.length >= 1 && stPlan.every((x) => JSON.stringify(x.plan) === JSON.stringify(["ugc:0", "ugc:1", "ugc:2", "ugc:3", "ugc:4"])), calls.starts);
  const vids = calls.steps.filter((s) => /^video_/.test(s)), mocks = calls.steps.filter((s) => /^mockup:/.test(s));
  ok("só passos video_ugc:0..4 e mockups; nenhum video_b1/b2/bp/b3 nem still_*", vids.sort().join() === "video_ugc:0,video_ugc:1,video_ugc:2,video_ugc:3,video_ugc:4" && !calls.steps.some((s) => /^(still_|video_b|hand|cutout)/.test(s)), calls.steps);
  ok("cada clipe parte de um quadro RGB opaco JPEG (nunca recorte transparente/fundo preto)", res.kfOpaque === true, res);
  ok("montagem: 5 itens de 2,0 s = 10,0 s", res.its === 5 && Math.abs(res.tot - 10) < 1e-6, res);
  await br.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log("\n" + pass + " ok / " + fail + " falhas (nenhuma chamada paga: tudo simulado)"); process.exit(fail ? 1 : 0);
})();
