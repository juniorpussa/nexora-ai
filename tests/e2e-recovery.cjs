#!/usr/bin/env node
/* NEXORA V8.5.3 — E2E em NAVEGADOR REAL (HTML e scripts reais) da RECUPERAÇÃO de uma produção de 15 s interrompida.
 * Fornecedores SIMULADOS (nenhuma rede/crédito real); cada chamada é contada no nível de rede. O teste FALHA se:
 *   - qualquer chamada paga chegar à rede antes da autorização explícita (recarga, login/restauração de UI, restauração de foto);
 *   - qualquer clipe já concluído for gerado/solicitado de novo;
 *   - a retomada for limpa antes de o MP4 ser exportado, ou a duração voltar a 10 s.
 * Cenário: 15 s • 8 clipes prontos • 1 clipe interrompido por HTTP 402 • atualização completa • restauração de UI/foto • painel de recuperação imediato •
 *   custo confirmado • geração SÓ do clipe faltante • nova interrupção na montagem • retomada da montagem sem regerar clipes • export 15 s • estado limpo só após o export.
 * Uso: node tests/e2e-recovery.cjs [--debug] */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const ROOT = path.resolve(__dirname, ".."), DEBUG = process.argv.includes("--debug");
const findPw = () => { for (const d of [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules")].filter(Boolean)) { try { return require(path.join(d, "playwright-core")); } catch (_) {} } return null; };
const exe = [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].filter(Boolean).find((x) => fs.existsSync(x));
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i)) : "")); } };
const PAIDSET = new Set(["v5_step", "submit_scene", "generate_angle", "submit_clip", "submit_music", "clone_voice", "submit_tts", "remove_bg", "sport_scene_still"]);
(async () => {
  const pw = findPw(); if (!pw || !exe) { console.log("PULADO: playwright-core ou navegador ausente"); process.exit(0); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nxrec-")), clip = path.join(dir, "c.mp4");
  cp.execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=720x1280:r=24:d=5", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "ultrafast", clip]);
  let MUXER = ""; try { MUXER = await (await fetch("https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.4/build/mp4-muxer.min.js")).text(); } catch (e) { console.log("   AVISO: mp4-muxer indisponível (" + e.message + ")"); }
  const v5src = fs.readFileSync(path.join(ROOT, "nexora-v5-commercial.js"), "utf8");
  const blocksOf = new Function(v5src.slice(v5src.indexOf("var LAYOUT = 2;"), v5src.indexOf("function planRange")) + "; return blocks;")();
  const STEPS = blocksOf(15).map((b) => (b.kind === "b1" ? "video_b1" : b.kind === "b3" ? "video_b3" : "video_" + b.kind + ":" + b.variant)), MISSING = STEPS[STEPS.indexOf("video_bp:1")];
  const JOBS = {}; STEPS.forEach((s, i) => { if (s !== MISSING) JOBS[s] = "https://v3b.fal.media/c" + i + ".mp4"; });
  const DONE0 = Object.keys(JOBS);
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } }), page = await ctx.newPage();
  const errs = [], paidReq = [], allReq = [], dialogs = []; let RUN = "15|sport|e2etest-000000", MODE = "402";
  page.on("pageerror", (e) => errs.push(String((e && e.message) || e)));
  page.on("console", (m) => { if (DEBUG) console.log("   [console." + m.type() + "] " + m.text().slice(0, 200)); });
  page.on("dialog", (d) => { dialogs.push(d.message()); if (/^(Montar o MP4|Locução)/.test(d.message())) d.dismiss(); else d.accept(); });
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url()), req = route.request();
    if (u.hostname === "localhost" && !u.pathname.startsWith("/api/")) { const rel = decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname), fp = path.join(ROOT, rel); if (fs.existsSync(fp) && fs.statSync(fp).isFile()) return route.fulfill({ path: fp }); return route.fulfill({ status: 404, body: "" }); }
    if (/(jsdelivr|unpkg)/.test(u.hostname) && /mp4-muxer/.test(u.pathname) && MUXER) return route.fulfill({ status: 200, contentType: "application/javascript", body: MUXER });
    if (/fal\.media$/.test(u.hostname)) return route.fulfill({ path: clip, contentType: "video/mp4", headers: { "access-control-allow-origin": "*" } });
    if (u.pathname.startsWith("/api/")) {
      let body = {}; try { body = JSON.parse(req.postData() || "{}"); } catch (_) {}
      const task = String(body.task || body.action || u.pathname), J = (o, s) => route.fulfill({ status: s || 200, contentType: "application/json", body: JSON.stringify(o) });
      allReq.push(task);
      if (PAIDSET.has(task)) paidReq.push({ task, step: body.step || "", intent: req.headers()["x-nx-intent"] || "", at: Date.now() });
      if (task === "v5_start") return J({ ok: true, token: "tok", sec: 15, charged: 0 });
      if (task === "v5_runs") return J({ ok: true, runs: [{ clientRun: RUN, clips: Object.keys(JOBS).length, credits: 26, updatedAt: new Date().toISOString() }] });
      if (task === "v5_jobs") return J({ ok: true, jobs: Object.keys(JOBS).map((s) => ({ step: s, video_url: JOBS[s], state: "done", charged: 3 })) });
      if (task === "v5_manifest") return J({ ok: true, manifest: { v: 1, sec: 15, theme: "sport", nome: "Creatina Hardcore", roteiro: "Creatina Hardcore. Mais força em cada treino. Toque na sacolinha e garanta a sua!", voz: "", plano: STEPS } });
      if (task === "v5_budget") return J({ ok: true, enabled: true, cap: 21.8, capRun: 5.98, spentPool: 10, spentRun: 0, remainingPool: 11.8, remainingRun: 5.98 });
      if (task === "v5_job_mark") { if (body.state === "done" && body.videoUrl) JOBS[body.step] = body.videoUrl; return J({ ok: true }); }
      if (task === "v5_step") {
        if (MODE === "402") return J({ error: "Orçamento interno simulado esgotado", code: "V5_USD_BUDGET", charged: 0 }, 402);
        if (body.step === MISSING) return J({ ok: true, videoUrl: "https://v3b.fal.media/cNEW.mp4", charged: 3 });
        return J({ error: "etapa inesperada " + body.step, code: "E2E_UNEXPECTED" }, 503);
      }
      if (/^\/api\/(me|checkout|webhook)/.test(u.pathname)) return J({ ok: true, credits: 3321, user: { id: "u1" } });
      return J({ ok: false, error: "serviço simulado indisponível: " + task, code: "E2E_MOCK" }, 503);
    }
    return route.fulfill({ status: 204, body: "" });
  });
  await page.addInitScript(() => { try { localStorage.setItem("nxUsdCap", "0"); localStorage.setItem("sb-test-auth-token", "{\"access_token\":\"x\"}"); document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#nxRecBar.nx-rec-idle{display:block!important} #nxRecBar{position:relative!important;z-index:2147483000!important} #nxV82Resume{display:block!important} #btnBuild{display:inline-block!important}"; document.head.appendChild(st); }); /* sessao simulada (o estudio fica oculto para visitantes) + painel de Recuperacao visivel no estado ocioso: a limpeza visual o esconde, mas o teste exercita o fluxo de reedicao */ } catch (e) {} });
  const load = async (ms) => { await page.goto("http://localhost/index.html", { waitUntil: "domcontentloaded" }); await page.waitForTimeout(ms || 3000); };
  const bar = () => page.evaluate(() => (document.getElementById("nxRecBar") || {}).innerText || "");
  const stage = () => page.evaluate(() => (document.getElementById("stage") || {}).innerText || "");

  console.log("1) produção de 15 s com 8 clipes concluídos (DB simulado) — abrir a página");
  await load(3500);
  ok("painel de recuperação permanente aparece sem nenhum clique (independe do preview/painel de tempos)", /RECUPERAÇÃO DE PRODUÇÃO/.test(await bar()) && /8\/9/.test(await bar()), await bar());
  ok("nenhuma chamada paga na carga", paidReq.length === 0, paidReq);
  // semear snapshot local (como o app faz ao fim de cada geração) e apontar a produção para o identificador real
  RUN = await page.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 72; c.height = 128; const x = c.getContext("2d"); x.fillStyle = "rgb(200,20,30)"; x.fillRect(16, 20, 40, 90); const hero = c.toDataURL("image/png"), V = window.NX_V5;
    const hh = V.heroHash(hero), run = "15|sport|" + hh, key = V.cacheVersion + ":" + hh + ":15:sport";
    await V.snapPut(run, { hero, cacheKey: key, cutCheck: { ok: true, issues: [] }, cache: { cutData: hero, mockSrc: hero, endFrame: hero, heroFrame: hero, hook: hero, bpFrame0s0: hero, bpFrame1s0: hero }, at: Date.now() }); return run;
  });
  await load(3500);
  const cand = await page.evaluate(() => { const r = window.NX_V5_REC.cand(); return r ? { sec: r.sec, count: r.count, total: r.total, key: r.runKey, snap: !!r.snap } : null; });
  ok("painel identifica a produção original (15 s, 8/9, snapshot local) e o clipe pendente exato", !!cand && cand.sec === 15 && cand.count === 8 && cand.total === 9 && cand.snap && /bp:1/.test(await bar()), { cand, bar: await bar() });
  ok("a varredura NÃO armou a retomada (novo comercial nunca reaproveita clipes sozinho)", (await page.evaluate(() => !window.__nxV5ResumeRun && !localStorage.getItem("nxV5ResumePersist"))) === true);

  console.log("2) clipe pendente interrompido por HTTP 402");
  const p0 = paidReq.length; MODE = "402";
  await page.click("[data-rec=resume]"); await page.waitForTimeout(9000);
  const pr1 = paidReq.slice(p0);
  ok("a confirmação mostrou o consumo adicional em CRÉDITOS (a interface não exibe mais US$) ANTES de qualquer chamada paga", dialogs.some((d) => /^Retomar SOMENTE/.test(d) && /Consumo adicional previsto: \d+ créditos/.test(d) && !/US\$/.test(d)), dialogs);
  ok("somente o clipe faltante foi solicitado (nenhum concluído)", pr1.length > 0 && pr1.every((p) => p.task === "v5_step" && p.step === MISSING), pr1);
  ok("toda chamada paga saiu com autorização explícita (x-nx-intent)", pr1.every((p) => p.intent === "user"), pr1);
  ok("após o 402 a retomada permanece armada e persistida (8/9, 15 s)", await page.evaluate(() => { const r = window.__nxV5ResumeRun; return !!r && r.count === 8 && r.sec === 15 && !!localStorage.getItem("nxV5ResumePersist"); }));

  console.log("3) atualização completa da página + restauração de UI/foto (sem gesto do usuário)");
  const pMark = paidReq.length;
  await load(1200);
  const early = await bar();
  ok("painel de recuperação disponível logo após a recarga (sem clique)", /RECUPERAÇÃO DE PRODUÇÃO/.test(early), early);
  await page.waitForTimeout(2500);
  await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 200; c.height = 300; const x = c.getContext("2d"); x.fillStyle = "#c81e1e"; x.fillRect(50, 60, 100, 180); const d = c.toDataURL("image/png"); try { window.setUploadedProduct(d, d.split(",")[1], "image/png", false, false); } catch (e) {} });
  await page.waitForTimeout(2500);
  const neg = await page.evaluate(async () => { const r = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task: "v5_step", step: "video_bp:1", token: "tok" }) }); return { status: r.status, body: await r.json().catch(() => ({})) }; });
  ok("NENHUMA chamada paga chegou à rede após recarga + restauração de UI/foto (higienização automática bloqueada)", paidReq.length === pMark, paidReq.slice(pMark));
  ok("tentativa automática de chamada paga é recusada no navegador (412 PAID_NOT_AUTHORIZED) sem tocar a rede", neg.status === 412 && neg.body.code === "PAID_NOT_AUTHORIZED" && paidReq.length === pMark, neg);
  const st3 = await page.evaluate(() => { const r = window.NX_V5_REC.cand(); return { cand: r && { sec: r.sec, count: r.count, total: r.total }, minDuration: document.getElementById("minDuration").value, deferred: !!window.__nxAutoCleanDeferred }; });
  ok("8 clipes recuperados e duração original 15 s preservada no painel (mesmo com o seletor em " + st3.minDuration + " s)", !!st3.cand && st3.cand.count === 8 && st3.cand.sec === 15 && /15 s/.test(await bar()), st3);
  ok("a higienização automática da foto restaurada foi ADIADA (não executada)", st3.deferred === true);

  console.log("4) confirmação explícita de custo → geração só de dependências + clipe faltante");
  MODE = "ok"; const p1 = paidReq.length; dialogs.length = 0;
  await page.click("[data-rec=resume]");
  await page.waitForFunction(() => { const r = window.__nxV5ResumeRun; return r && r.count === 9; }, null, { timeout: 90000 }).catch(() => {});
  const pr2 = paidReq.slice(p1);
  ok("custo confirmado pelo usuário antes de qualquer chamada", dialogs.some((d) => /^Retomar SOMENTE/.test(d) && /bp:1/.test(d)), dialogs);
  ok("a única etapa paga solicitada foi o clipe faltante (video_bp:1) — nenhum clipe pronto regenerado", pr2.length >= 1 && pr2.every((p) => p.task === "v5_step" && p.step === MISSING) && pr2.every((p) => p.intent === "user"), pr2);
  const cnt = await page.evaluate(() => { const r = window.__nxV5ResumeRun; return r ? { count: r.count, sec: r.sec } : null; });
  ok("clipe faltante gerado: 9/9 e duração de 15 s mantida", !!cnt && cnt.count === 9 && cnt.sec === 15, cnt);
  ok("a duração usada na produção foi 15 s (seletor sincronizado com a produção original)", (await page.evaluate(() => document.getElementById("minDuration").value)) === "15");

  console.log("5) nova interrupção DURANTE a montagem (atualização da página)");
  await page.waitForTimeout(2500);
  const p2 = paidReq.length; JOBS[MISSING] = JOBS[MISSING] || "https://v3b.fal.media/cNEW.mp4";
  await load(3500);
  ok("a retomada sobreviveu (persistida; NÃO limpa antes do MP4 exportado)", await page.evaluate(() => !!localStorage.getItem("nxV5ResumePersist")));
  ok("painel mostra 9/9 prontos e oferece FINALIZAR MONTAGEM MP4 (sem regerar nada)", /9\/9/.test(await bar()) && /FINALIZAR MONTAGEM MP4/.test(await bar()), await bar());
  ok("nenhuma chamada paga na recarga durante a montagem", paidReq.length === p2, paidReq.slice(p2));

  console.log("6) montagem retomada e export do MP4 de 15 s");
  const p3 = paidReq.length; dialogs.length = 0;
  await page.click("[data-rec=finalize]");
  const t0 = Date.now(); let outc = { video: false, err: false, txt: "" };
  while (Date.now() - t0 < 420000) {
    outc = await page.evaluate(() => { const st = document.getElementById("stage"); return { txt: st ? st.innerText.slice(0, 400) : "", video: !!(st && st.querySelector("video")), err: !!(st && st.querySelector(".err-msg")) }; });
    if (outc.err || outc.video) break;
    await page.waitForTimeout(1500);
  }
  if (DEBUG) console.log("   estágio:", JSON.stringify(outc));
  await page.waitForFunction(() => { const v = document.querySelector("#stage video"); return v && v.readyState >= 1 && v.duration > 0; }, null, { timeout: 30000 }).catch(() => {});
  ok("nenhuma chamada paga durante a montagem/export (sem locução, sem regeneração)", paidReq.length === p3, paidReq.slice(p3));
  const info = await page.evaluate(async () => {
    const v = document.querySelector("#stage video"); if (!v) return null;
    const src = v.currentSrc || v.src || "", r = { dur: v.duration, w: v.videoWidth, h: v.videoHeight, b64: "" };
    try { const ab = await (await (await fetch(src)).blob()).arrayBuffer(); let bin = ""; const u8 = new Uint8Array(ab); for (let k = 0; k < u8.length; k += 32768) bin += String.fromCharCode.apply(null, u8.subarray(k, k + 32768)); r.b64 = btoa(bin); } catch (e) { r.fetchErr = String(e); }
    return r;
  }).catch((e) => ({ evalErr: String(e) }));
  ok("MP4 exportado e reproduzível (9:16, ~15 s)", !!info && info.dur > 14 && info.dur < 16 && info.h > info.w, info || outc.txt);
  if (info && info.b64) {
    const out = path.join(dir, "final.mp4"); fs.writeFileSync(out, Buffer.from(info.b64, "base64"));
    let P = {}; try { P = JSON.parse(cp.execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_entries", "stream=codec_type,codec_name,width,height,nb_read_frames", "-of", "json", out]).toString()); } catch (e) {}
    const vs = (P.streams || []).find((x) => x.codec_type === "video") || {};
    ok("15 s • 1080×1920 • 450 quadros • H.264", vs.width === 1080 && vs.height === 1920 && Number(vs.nb_read_frames) === 450 && vs.codec_name === "h264", vs);
  }
  console.log("7) estado limpo SOMENTE após o export");
  const fin = await page.evaluate(() => ({ persist: localStorage.getItem("nxV5ResumePersist"), rr: !!window.__nxV5ResumeRun, st: window.NX_V5_REC.state() }));
  ok("retomada encerrada após o MP4 exportado (persistência e estado limpos; painel 'done')", !fin.persist && !fin.rr && fin.st === "done" && /MP4 montado e exportado/.test(await bar()), { fin, bar: await bar() });
  console.log("8) V8.6 — reedição do comercial existente (recursos retidos, 0 geração)");
  const pRe = paidReq.length; await page.evaluate(() => localStorage.removeItem("nxV86LastProd")); /* produção concluída na V8.5.3: sem registro local */
  await load(3000); ok("botão REEDITAR permanente no topo, mesmo sem registro local nxV86LastProd e após atualizar a página", /REEDITAR COMERCIAL EXISTENTE/.test(await bar()), await bar());
  await page.click("[data-rec=reedit]"); await page.waitForSelector("[data-rec=pick]", { timeout: 8000 });
  ok("lista a produção concluída de 15 s (9 clipes) consultando o servidor gratuitamente", /15 s/.test(await bar()) && /9 clipes/.test(await bar()) && paidReq.length === pRe, await bar());
  await page.click("[data-rec=pick]"); await page.waitForSelector("[data-rec=finalize]", { timeout: 8000 });
  ok("reedição carregada: 9/9, duração 15 s, botão FINALIZAR REEDIÇÃO MP4, sem foto/link/higienização", /9\/9/.test(await bar()) && /FINALIZAR REEDIÇÃO MP4/.test(await bar()) && (await page.evaluate(() => document.getElementById("minDuration").value)) === "15" && paidReq.length === pRe, await bar());
  await page.evaluate(() => { const e = document.getElementById("inlineVoiceScript"); e.value = "TEXTO EDITADO PELO USUARIO para a reedicao."; e.dispatchEvent(new Event("input", { bubbles: true })); });
  dialogs.length = 0; await page.click("[data-rec=finalize]"); await page.waitForTimeout(2500);
  ok("roteiro editado NÃO é sobrescrito pelo manifesto e a nova locução é informada com confirmação explícita", (await page.evaluate(() => document.getElementById("inlineVoiceScript").value)).startsWith("TEXTO EDITADO") && dialogs.some((d) => /ALTERADO/.test(d) && /paga/.test(d)), dialogs);
  ok("reedição não chamou nenhum serviço pago (clipes, imagens, mockups, voz recusada)", paidReq.length === pRe, paidReq.slice(pRe));
  ok("nenhum clipe concluído foi solicitado de novo em TODO o fluxo", paidReq.every((p) => !DONE0.includes(p.step)), paidReq.filter((p) => DONE0.includes(p.step)));
  ok("toda chamada paga de todo o fluxo veio com autorização explícita", paidReq.every((p) => p.intent === "user"), paidReq.filter((p) => p.intent !== "user"));
  ok("sem ReferenceError/SyntaxError em todo o fluxo", !errs.some((e) => /ReferenceError|SyntaxError/.test(e)), errs.slice(0, 3));
  await browser.close();
  console.log("\n" + pass + " passaram • " + fail + " falharam"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
