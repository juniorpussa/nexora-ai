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
  for (let i = 0; i < 13; i++) {
    const f = path.join(dir, "c" + i + ".mp4");
    cp.execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=720x1280:r=24:d=5", "-vf", "hue=h=" + i * 40, "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "ultrafast", f]);
    clips.push(f);
  }
  const v5src = fs.readFileSync(path.join(ROOT, "nexora-v5-commercial.js"), "utf8");
  const blocksOf = new Function(v5src.slice(v5src.indexOf("var LAYOUT = 2;"), v5src.indexOf("function planRange")) + "; return blocks;")();
  const stepsOf = (sec) => blocksOf(sec).map((b) => (b.kind === "b1" ? "video_b1" : b.kind === "b3" ? "video_b3" : "video_" + b.kind + ":" + b.variant));
  const SECS = (process.argv.find((a) => a.startsWith("--sec=")) || "--sec=10,15,20,30").slice(6).split(",").map(Number);
  // mp4-muxer (CDN gratuito, versão fixa do app) — baixado uma vez para o teste ser determinístico; sem ele o app cai no MediaRecorder (FPS/duração variáveis)
  let MUXER = "";
  try { MUXER = await (await fetch("https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.4/build/mp4-muxer.min.js")).text(); } catch (e) { console.log("   AVISO: mp4-muxer indisponível (" + e.message + ")"); }
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  for (const SEC of SECS) {
  console.log("=== retomada de " + SEC + " s (interface iniciada em 10 s) ===");
  const STEPS = stepsOf(SEC), RUN = SEC + "|sport|e2etest-000000";
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 1000 } }), page = await ctx.newPage();
  const errs = [], calls = [], paid = [];
  page.on("pageerror", (e) => errs.push(String((e && e.message) || e)));
  page.on("console", (m) => { if (DEBUG) console.log("   [console." + m.type() + "] " + m.text().slice(0, 240)); });
  const PAID = /^(v5_step|poll|video|image|tts|voice|elevenlabs|generate_|veo|kling|flux|remove_?bg|birefnet|mockup|director|vision|describe|audit_video|script)/i;
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url()), req = route.request();
    if (u.hostname === "localhost" && !u.pathname.startsWith("/api/")) {
      const rel = decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname), fp = path.join(ROOT, rel);
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) return route.fulfill({ path: fp });
      return route.fulfill({ status: 404, body: "" });
    }
    if (/(jsdelivr|unpkg)/.test(u.hostname) && /mp4-muxer/.test(u.pathname) && MUXER) return route.fulfill({ status: 200, contentType: "application/javascript", body: MUXER });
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
      if (task === "v5_start") return J({ ok: true, token: "tok", sec: SEC, charged: 0 });
      if (task === "v5_runs") return J({ ok: true, runs: [{ clientRun: RUN, clips: STEPS.length, credits: 29, updatedAt: new Date().toISOString() }] });
      if (task === "v5_jobs") return J({ ok: true, jobs: STEPS.map((s, i) => ({ step: s, video_url: "https://v3b.fal.media/c" + i + ".mp4", state: "done", charged: 3 })).concat([{ step: "manifest", video_url: null, state: "submitted" }]) });
      if (task === "v5_manifest") return J({ ok: true, manifest: { v: 1, sec: SEC, theme: "sport", nome: "Creatina Hardcore", roteiro: "Creatina Hardcore. Mais força em cada treino. Toque na sacolinha e garanta a sua!", voz: "", plano: STEPS } });
      if (task === "v5_budget") return J({ ok: true, enabled: false });
      if (task === "v5_job_mark") return J({ ok: true });
      if (/^\/api\/(me|checkout|webhook)/.test(u.pathname)) return J({ ok: true, credits: 3397, user: { id: "u1" } });
      return J({ ok: false, error: "serviço simulado indisponível: " + task, code: "E2E_MOCK" }, 503);
    }
    return route.fulfill({ status: 204, body: "" });
  });
  await page.addInitScript(() => { try { localStorage.setItem("nxUsdCap", "0"); localStorage.setItem("sb-test-auth-token", "{\"access_token\":\"x\"}"); document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#nxRecBar.nx-rec-idle{display:block!important} #nxRecBar{position:relative!important;z-index:2147483000!important} #nxV82Resume{display:block!important} #btnBuild{display:inline-block!important}"; document.head.appendChild(st); }); /* sessao simulada (o estudio fica oculto para visitantes) + painel de Recuperacao visivel no estado ocioso: a limpeza visual o esconde, mas o teste exercita o fluxo de reedicao */ } catch (e) {} });
  await page.goto("http://localhost/index.html", { waitUntil: "domcontentloaded" });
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
  ok("retomada armada com todos os clipes ("+STEPS.length+")", await page.evaluate((n) => { const r = window.__nxV5ResumeRun; return !!r && r.count === n && r.total === n; }, STEPS.length), await page.evaluate(() => document.getElementById("nxV82Msg").innerText));
  page.on("dialog", (d) => d.dismiss());
  const paidBefore = paid.length;
  await page.click("#nxV83BtnFinalize");
  const t0 = Date.now();
  let outcome = { txt: "", video: false, err: false };
  while (Date.now() - t0 < 420000) {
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
    const run = (c, a) => { try { return cp.execFileSync(c, a, { stdio: ["ignore", "pipe", "pipe"] }).toString(); } catch (e) { return "ERRO " + ((e.stderr || "") + "").toString().slice(0, 200); } };
    const pj = run("ffprobe", ["-v", "error", "-count_frames", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_frames,duration", "-show_entries", "format=duration", "-of", "json", out]);
    let P = {}; try { P = JSON.parse(pj); } catch (e) {}
    const vs = (P.streams || []).find((x) => x.codec_type === "video") || {}, as = (P.streams || []).find((x) => x.codec_type === "audio") || {}, fdur = Number((P.format || {}).duration);
    console.log("   MP4 exportado: " + out + " (" + buf.length + " bytes)");
    console.log("   ffprobe vídeo: " + [vs.codec_name, vs.width + "x" + vs.height, "r=" + vs.r_frame_rate, "avg=" + vs.avg_frame_rate, "quadros=" + vs.nb_read_frames, "dur=" + vs.duration].join(" ") + " | áudio: " + [as.codec_name, "dur=" + as.duration].join(" ") + " | formato dur=" + fdur);
    const SECx = SEC, frac = (r) => { const [n, d] = String(r || "0/1").split("/").map(Number); return d ? n / d : 0; };
    ok(SEC + " s • RESOLUÇÃO exata 1080×1920 (9:16)", vs.width === 1080 && vs.height === 1920, vs.width + "x" + vs.height);
    ok(SEC + " s • FPS constante 30 (r_frame_rate = avg_frame_rate = 30/1)", frac(vs.r_frame_rate) === 30 && frac(vs.avg_frame_rate) === 30, vs.r_frame_rate + " / " + vs.avg_frame_rate);
    ok(SEC + " s = exatamente " + SEC * 30 + " quadros", Number(vs.nb_read_frames) === SEC * 30, vs.nb_read_frames);
    ok(SEC + " s • duração do vídeo e do contêiner (±1 quadro)", Math.abs(Number(vs.duration) - SEC) <= 1 / 30 + 1e-3 && Math.abs(fdur - SEC) <= 1 / 30 + 1e-3, vs.duration + " / " + fdur);
    ok(SEC + " s • codecs H.264 + AAC; áudio com a mesma duração (±50 ms) — sincronização", vs.codec_name === "h264" && as.codec_name === "aac" && Math.abs(Number(as.duration) - SEC) <= 0.05, as.duration);
    const bd = run("ffmpeg", ["-v", "info", "-i", out, "-vf", "blackdetect=d=0.2:pix_th=0.05", "-an", "-f", "null", "-"]), fz = run("ffmpeg", ["-v", "info", "-i", out, "-vf", "freezedetect=n=-60dB:d=0.7", "-an", "-f", "null", "-"]);
    ok("nenhuma tela preta (blackdetect)", !/black_start/.test(bd), (bd.match(/black_start.*/) || [""])[0]);
    ok("nenhum quadro congelado indevido (freezedetect, 0,7 s)", !/freeze_start/.test(fz), (fz.match(/freeze_start.*/) || [""])[0]);
    ok("decodificação completa sem erros", run("ffmpeg", ["-v", "error", "-i", out, "-f", "null", "-"]).trim() === "");
    const pls = await page.evaluate(() => window.__nxPLStats || null).catch(() => null);
    ok(SEC + " s • v8.5: planos de produto passaram pelo motor independente (cenário travado; sem recorte de referência = estático, nunca balança)", !!pls && pls.aplicado + pls.estatico > 0, pls);
    // v8.4.2: validação OBJETIVA do áudio do MP4 exportado (whooshes nos cortes ≤ 1 quadro, saturação, encerramento); técnica, não artística
    const sfx = await page.evaluate(() => (window.__nxV5SfxTrack && window.__nxV5SfxTrack.events) || []).catch(() => []);
    const AA = require("../tools/audit-audio.cjs"), ar = AA.analyze(AA.decode(out), { cortes: sfx, fps: 30, toleranciaQuadros: 4 } /* na MIXAGEM a trilha musical contamina o grave: 1 quadro é verificado nas pistas ISOLADAS (browser.cjs §whoosh); aqui, teto de 4 quadros (133 ms) */); ar.loudness = AA.loudness(out);
    if (DEBUG) console.log("   áudio:", JSON.stringify({ whooshes: ar.whooshes, loud: ar.loudness, pico: ar.peakDb }));
    ok(SEC + " s • áudio: eventos de whoosh planejados nos cortes (" + sfx.length + ")", sfx.filter((e) => !/^uso:/.test(e.kind) && e.whoosh !== false).length >= (SEC <= 10 ? 3 : 4), sfx.length);
    ar.checks.forEach((c) => ok(SEC + " s • áudio: " + c.id + " — " + c.info, c.ok, c));
    ok(SEC + " s • áudio: loudness integrado e true peak plausíveis (LUFS −20…−9; TP ≤ −0,5 dBTP)", ar.loudness.lufs === null || (ar.loudness.lufs > -20 && ar.loudness.lufs < -9 && ar.loudness.truePeakDb <= -0.5), ar.loudness);
  } else ok("o MP4 exportado pôde ser lido para validação", false, info);
  await ctx.close();
  }
  await browser.close();
  console.log("\n" + pass + " passaram • " + fail + " falharam");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
