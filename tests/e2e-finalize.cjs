#!/usr/bin/env node
/* NEXORA V8.3.7 — E2E em NAVEGADOR REAL: FINALIZAR MONTAGEM MP4 sem foto, com 9 clipes locais e TODOS os serviços simulados (sem rede, sem créditos).
 * Uso: node tests/e2e-finalize.cjs [--debug]   (NX_PW / NX_CHROME opcionais). Os 9 clipes são sintéticos (ffmpeg lavfi), não são produção real. */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const ROOT = path.resolve(__dirname, ".."), DEBUG = process.argv.includes("--debug");
const findPw = () => { for (const d of [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules")].filter(Boolean)) { try { return require(path.join(d, "playwright-core")); } catch (_) {} } return null; };
const exe = [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].filter(Boolean).find((x) => fs.existsSync(x));
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i)) : "")); } };
(async () => {
  const pw = findPw();
  if (!pw || !exe) { console.log("PULADO: playwright-core ou navegador ausente"); process.exit(0); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nxe2e-")), clips = [];
  for (let i = 0; i < 9; i++) {
    const f = path.join(dir, "c" + i + ".mp4");
    cp.execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=720x1280:r=24:d=5", "-vf", "hue=h=" + i * 40, "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "ultrafast", f]);
    clips.push(f);
  }
  const STEPS = ["video_b1", "video_b2:0", "video_b2:1", "video_bp:0", "video_b2:2", "video_b2:3", "video_bp:1", "video_b2:4", "video_b3"];
  const RUN = "15|sport|e2etest-000000";
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 1000 } }), page = await ctx.newPage();
  const errs = [], calls = [], paid = [];
  page.on("pageerror", (e) => errs.push(String((e && e.message) || e)));
  page.on("console", (m) => { if (DEBUG) console.log("   [console." + m.type() + "] " + m.text().slice(0, 240)); });
  const PAID = /^(v5_step|poll|video|image|tts|voice|elevenlabs|generate_|veo|kling|flux|remove_?bg|birefnet|mockup|director|vision|describe|audit_video|script)/i;
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url()), req = route.request();
    if (u.hostname === "nx.test" && !u.pathname.startsWith("/api/")) {
      const rel = decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname), fp = path.join(ROOT, rel);
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) return route.fulfill({ path: fp });
      return route.fulfill({ status: 404, body: "" });
    }
    if (/fal\.media$/.test(u.hostname)) {
      const n = Number((u.pathname.match(/c(\d)\.mp4/) || [])[1]);
      return route.fulfill({ path: clips[n] || clips[0], contentType: "video/mp4", headers: { "access-control-allow-origin": "*" } });
    }
    if (u.pathname.startsWith("/api/")) {
      let body = {};
      try { body = JSON.parse(req.postData() || "{}"); } catch (_) {}
      const task = body.task || body.action || u.pathname;
      calls.push(task);
      if (PAID.test(String(task))) paid.push(task);
      const J = (o, s) => route.fulfill({ status: s || 200, contentType: "application/json", body: JSON.stringify(o) });
      if (task === "v5_start") return J({ ok: true, token: "tok", sec: 15, charged: 0 });
      if (task === "v5_runs") return J({ ok: true, runs: [{ clientRun: RUN, clips: 9, credits: 29, updatedAt: new Date().toISOString() }] });
      if (task === "v5_jobs") return J({ ok: true, jobs: STEPS.map((s, i) => ({ step: s, video_url: "https://v3b.fal.media/c" + i + ".mp4", state: "done", charged: 3 })).concat([{ step: "manifest", video_url: null, state: "submitted" }]) });
      if (task === "v5_manifest") return J({ ok: true, manifest: { v: 1, sec: 15, theme: "sport", nome: "Creatina Hardcore", roteiro: "Creatina Hardcore. Mais força em cada treino. Toque na sacolinha e garanta a sua!", voz: "", plano: STEPS } });
      if (task === "v5_budget") return J({ ok: true, enabled: false });
      if (task === "v5_job_mark") return J({ ok: true });
      if (/^\/api\/(me|checkout|webhook)/.test(u.pathname)) return J({ ok: true, credits: 3397, user: { id: "u1" } });
      return J({ ok: false, error: "serviço simulado indisponível: " + task, code: "E2E_MOCK" }, 503);
    }
    return route.fulfill({ status: 204, body: "" });
  });
  await page.addInitScript(() => { try { localStorage.setItem("nxUsdCap", "0"); } catch (e) {} });
  await page.goto("http://nx.test/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  ok("página carregou sem ReferenceError/SyntaxError", !errs.some((e) => /ReferenceError|SyntaxError/.test(e)), errs.slice(0, 3));
  await page.evaluate(() => { const m = document.getElementById("minDuration"); if (m) { m.value = "10"; m.dispatchEvent(new Event("change", { bubbles: true })); } });
  ok("botões de retomada e FINALIZAR existem na página real", !!(await page.$("#nxV82BtnResume")) && !!(await page.$("#nxV83BtnFinalize")));
  await page.click("#btnBuild"); await page.waitForTimeout(600);
  ok("nova produção (sem retomada) SEM foto continua bloqueada: exige a fotografia", /Envie a foto do produto/.test(await page.evaluate(() => (document.getElementById("stage") || {}).innerText || "")));
  await page.click("#nxV82BtnResume");
  await page.waitForSelector("#nxV82Msg button[data-run]", { timeout: 8000 });
  await page.click("#nxV82Msg button[data-run]");
  await page.waitForTimeout(800);
  ok("retomada armada com 9/9 clipes", await page.evaluate(() => { const r = window.__nxV5ResumeRun; return !!r && r.count === 9 && r.total === 9; }), await page.evaluate(() => document.getElementById("nxV82Msg").innerText));
  page.on("dialog", (d) => d.dismiss());
  const paidBefore = paid.length;
  await page.click("#nxV83BtnFinalize");
  const t0 = Date.now();
  let outcome = { txt: "", video: false, err: false };
  while (Date.now() - t0 < 200000) {
    outcome = await page.evaluate(() => { const st = document.getElementById("stage"); return { txt: st ? st.innerText.slice(0, 500) : "", video: !!(st && st.querySelector("video")), err: !!(st && st.querySelector(".err-msg")) }; });
    if (outcome.err || outcome.video) break;
    await page.waitForTimeout(1500);
  }
  if (DEBUG) console.log("   estágio:", JSON.stringify(outcome));
  await page.waitForFunction(() => { const v = document.querySelector("#stage video"); return v && v.readyState >= 1 && v.duration > 0; }, null, { timeout: 30000 }).catch(() => {});
  const info = await page.evaluate(async () => {
    const v = document.querySelector("#stage video"); if (!v) return null;
    const src = v.currentSrc || v.src || "", r = { dur: v.duration, w: v.videoWidth, h: v.videoHeight, blob: /^blob:/.test(src), b64: "" };
    try { const ab = await (await (await fetch(src)).blob()).arrayBuffer(); let bin = ""; const u8 = new Uint8Array(ab); for (let k = 0; k < u8.length; k += 32768) bin += String.fromCharCode.apply(null, u8.subarray(k, k + 32768)); r.b64 = btoa(bin); } catch (e) { r.fetchErr = String(e); }
    return r;
  }).catch((e) => ({ evalErr: String(e) }));
  ok("sem ReferenceError/TypeError/SyntaxError durante a montagem", !errs.some((e) => /ReferenceError|TypeError|SyntaxError/.test(e)), errs.slice(0, 4));
  ok("a montagem NÃO foi bloqueada por foto/Hero", !/Envie a foto|Hero PNG|Aguarde o Hero/i.test(outcome.txt), outcome.txt);
  ok("nenhuma chamada paga de geração/locução/regeneração (v5_step, poll, voz, imagem, etc.)", paid.slice(paidBefore).length === 0, { paid: paid.slice(paidBefore), calls: [...new Set(calls)] });
  ok("o MP4 final foi exportado e é reproduzível (9:16, > 5 s)", !!info && info.dur > 5 && info.h > info.w, info || outcome.txt);
  if (info && info.b64) {
    const buf = Buffer.from(info.b64, "base64"), out = path.join(dir, "final.mp4");
    fs.writeFileSync(out, buf);
    let probe = "", dec = "";
    try { probe = cp.execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate:format=duration", "-of", "csv=p=0", out]).toString().trim(); } catch (e) { probe = "ERRO ffprobe"; }
    try { dec = cp.execFileSync("ffmpeg", ["-v", "error", "-i", out, "-f", "null", "-"], { stdio: ["ignore", "pipe", "pipe"] }).toString().trim(); } catch (e) { dec = "ERRO decode"; }
    console.log("   MP4 exportado: " + out + " (" + buf.length + " bytes) • ffprobe: " + probe.replace(/\s+/g, " | "));
    ok("ffprobe/ffmpeg validam o MP4 exportado (decodifica sem erros)", !/ERRO/.test(probe + dec) && dec === "", probe + " " + dec);
  } else ok("o MP4 exportado pôde ser lido para validação", false, info);
  await browser.close();
  console.log("\n" + pass + " passaram • " + fail + " falharam");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
