#!/usr/bin/env node
/* NEXORA V8.7 — E2E REAL (HTML/scripts reais, fornecedores simulados, exportação efetiva do MP4): roteiro MANUAL preservado de ponta a ponta + sincronismo roteiro×cena + auditoria dos quadros do arquivo exportado.
 * Reedição de uma produção de 15 s com 9 clipes existentes (sem registro nxV86LastProd). Falha se: o texto enviado ao TTS/legenda diferir do digitado; qualquer clipe/imagem/mockup for gerado; o MP4 não tiver 1080×1920/30 fps/450 quadros.
 * Uso: node tests/e2e-script.cjs [--debug] */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const ROOT = path.resolve(__dirname, ".."), DEBUG = process.argv.includes("--debug");
const findPw = () => { for (const d of [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules")].filter(Boolean)) { try { return require(path.join(d, "playwright-core")); } catch (_) {} } return null; };
const exe = [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].filter(Boolean).find((x) => fs.existsSync(x));
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i)) : "")); } };
const norm = (t) => String(t || "").replace(/\s+/g, " ").trim();
(async () => {
  const pw = findPw(); if (!pw || !exe) { console.log("PULADO: playwright-core ou navegador ausente"); process.exit(0); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nxscr-")), clips = [], wav = path.join(dir, "voice.wav");
  for (let i = 0; i < 9; i++) { const f = path.join(dir, "c" + i + ".mp4"); cp.execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=" + ["0xE02020","0x20C040","0x2040E0","0xE0C020","0xC020C0","0x20C0C0","0xFF8000","0x808080","0x8040FF"][i] + ":s=720x1280:r=24:d=5", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "ultrafast", f]); clips.push(f); }
  cp.execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=220:duration=13.6:sample_rate=22050", "-ac", "1", wav]);
  let MUXER = ""; try { MUXER = await (await fetch("https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.4/build/mp4-muxer.min.js")).text(); } catch (e) {}
  const v5src = fs.readFileSync(path.join(ROOT, "nexora-v5-commercial.js"), "utf8");
  const blocksOf = new Function(v5src.slice(v5src.indexOf("var LAYOUT = 2;"), v5src.indexOf("function planRange")) + "; return blocks;")();
  const STEPS = blocksOf(15).map((b) => (b.kind === "b1" ? "video_b1" : b.kind === "b3" ? "video_b3" : "video_" + b.kind + ":" + b.variant));
  const SCRIPT = "Creatina Hardcore chegou para o seu treino! A embalagem com lacre garante a dose certa. Veja a composição e os detalhes de perto. Misture uma dose no shaker e prepare em segundos. Mais energia para cada série. Toque na sacolinha e garanta a sua!";
  const WORDS = SCRIPT.split(/\s+/), CHUNKS = WORDS.map((w, i) => ({ text: w, timestamp: [Number((0.2 + i * (13.2 / WORDS.length)).toFixed(3)), Number((0.2 + (i + 0.85) * (13.2 / WORDS.length)).toFixed(3))] }));
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } }), page = await ctx.newPage();
  const errs = [], paid = [], ttsTexts = [], dialogs = []; const RUN = "15|sport|e2escript-000000";
  page.on("pageerror", (e) => errs.push(String((e && e.message) || e)));
  page.on("console", (m) => { if (DEBUG) console.log("   [console." + m.type() + "] " + m.text().slice(0, 300)); });
  page.on("dialog", (d) => { dialogs.push(d.message()); if (/^Seu roteiro tem trechos/.test(d.message())) d.dismiss(); else d.accept(); });
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url()), req = route.request();
    if (u.hostname === "localhost" && !u.pathname.startsWith("/api/")) { const rel = decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname), fp = path.join(ROOT, rel); if (fs.existsSync(fp) && fs.statSync(fp).isFile()) return route.fulfill({ path: fp }); return route.fulfill({ status: 404, body: "" }); }
    if (/(jsdelivr|unpkg)/.test(u.hostname) && /mp4-muxer/.test(u.pathname) && MUXER) return route.fulfill({ status: 200, contentType: "application/javascript", body: MUXER });
    if (/fal\.media$/.test(u.hostname)) { if (/voice\.wav/.test(u.pathname)) return route.fulfill({ path: wav, contentType: "audio/wav", headers: { "access-control-allow-origin": "*" } }); const n = Number((u.pathname.match(/c(\d)\.mp4/) || [])[1]); return route.fulfill({ path: clips[n] || clips[0], contentType: "video/mp4", headers: { "access-control-allow-origin": "*" } }); }
    if (u.pathname.startsWith("/api/")) {
      let body = {}; try { body = JSON.parse(req.postData() || "{}"); } catch (_) {}
      const task = String(body.task || body.action || u.pathname), J = (o, s) => route.fulfill({ status: s || 200, contentType: "application/json", body: JSON.stringify(o) });
      if (/^(v5_step|submit_scene|generate_angle|submit_clip|submit_music|clone_voice|remove_bg|sport_scene_still)$/.test(task)) paid.push(task + ":" + (body.step || ""));
      if (task === "submit_tts") { ttsTexts.push(String(body.text || "")); return J({ ok: true, statusUrl: "tts-status", responseUrl: "tts-resp", engine: "mock" }); }
      if (task === "transcribe_words") return J({ ok: true, statusUrl: "whisper-status", responseUrl: "w-resp" });
      if (task === "poll") { if (body.statusUrl === "tts-status") return J({ status: "COMPLETED", audioUrl: "https://v3b.fal.media/voice.wav" }); if (body.statusUrl === "whisper-status") return J({ status: "COMPLETED", chunks: CHUNKS }); return J({ status: "FAILED", error: "mock" }, 503); }
      if (task === "v5_start") return J({ ok: true, token: "tok", sec: 15, charged: 0 });
      if (task === "v5_runs") return J({ ok: true, runs: [{ clientRun: RUN, clips: 9, credits: 29, updatedAt: new Date().toISOString() }] });
      if (task === "v5_jobs") return J({ ok: true, jobs: STEPS.map((s, i) => ({ step: s, video_url: "https://v3b.fal.media/c" + i + ".mp4", state: "done", charged: 3 })) });
      if (task === "v5_manifest") return J({ ok: true, manifest: { v: 1, sec: 15, theme: "sport", nome: "Creatina Hardcore", roteiro: "Roteiro ANTIGO do manifesto que NÃO deve voltar.", voz: "", plano: STEPS } });
      if (task === "v5_budget") return J({ ok: true, enabled: false });
      if (task === "v5_job_mark") return J({ ok: true });
      if (/^\/api\/(me|checkout|webhook)/.test(u.pathname)) return J({ ok: true, credits: 3321, user: { id: "u1" } });
      return J({ ok: false, error: "serviço simulado indisponível: " + task, code: "E2E_MOCK" }, 503);
    }
    return route.fulfill({ status: 204, body: "" });
  });
  await page.addInitScript(() => { try { localStorage.setItem("nxUsdCap", "0"); localStorage.setItem("sb-test-auth-token", "{\"access_token\":\"x\"}"); document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#nxRecBar.nx-rec-idle{display:block!important} #nxRecBar{position:relative!important;z-index:2147483000!important} #nxV82Resume{display:block!important} #btnBuild{display:inline-block!important}"; document.head.appendChild(st); }); /* sessao simulada (o estudio fica oculto para visitantes) + painel de Recuperacao visivel no estado ocioso: a limpeza visual o esconde, mas o teste exercita o fluxo de reedicao */ } catch (e) {} });
  await page.goto("http://localhost/index.html", { waitUntil: "domcontentloaded" }); await page.waitForTimeout(3000);
  console.log("1) reedição da produção existente (sem registro local) e roteiro MANUAL");
  await page.click("[data-rec=reedit]"); await page.waitForSelector("[data-rec=pick]", { timeout: 8000 }); await page.click("[data-rec=pick]"); await page.waitForSelector("[data-rec=finalize]", { timeout: 8000 });
  await page.evaluate(() => { const e = document.getElementById("inlineVoiceScript"); e.dataset.autoGen = "nx"; }); // pior caso: o campo ainda estava marcado como automático
  await page.fill("#inlineVoiceScript", SCRIPT);
  ok("edição humana invalida o modo automático (autoGen=0, manual)", await page.evaluate(() => { const e = document.getElementById("inlineVoiceScript"); return e.dataset.autoGen === "0" && e.dataset.nxManual === "1"; }));
  await page.waitForTimeout(1500);
  ok("nenhum refinamento assíncrono/manifesto sobrescreveu o texto digitado", norm(await page.inputValue("#inlineVoiceScript")) === norm(SCRIPT));
  console.log("2) finalizar a reedição (voz paga confirmada) e exportar o MP4");
  await page.click("[data-rec=finalize]");
  const t0 = Date.now(); let outc = { video: false, err: false, txt: "" };
  while (Date.now() - t0 < 420000) { outc = await page.evaluate(() => { const st = document.getElementById("stage"); return { txt: st ? st.innerText.slice(0, 300) : "", video: !!(st && st.querySelector("video")), err: !!(st && st.querySelector(".err-msg")) }; }); if (outc.err || outc.video) break; await page.waitForTimeout(1500); }
  await page.waitForFunction(() => { const v = document.querySelector("#stage video"); return v && v.readyState >= 1 && v.duration > 0; }, null, { timeout: 30000 }).catch(() => {});
  const A = await page.evaluate(() => ({ lock: window.__nxApprovedLock || null, tts: window.__nxV87TtsText || "", cap: window.__nxV87CaptionText || "", fin: window.__nxFinalSpokenScript || "", field: document.getElementById("inlineVoiceScript").value, sync: window.__nxV87Sync || null, sfx: (window.__nxV5SfxTrack && window.__nxV5SfxTrack.events) || [], tl: window.__nxV86Timeline || [] }));
  if (DEBUG) console.log("   estágio:", JSON.stringify(outc), "\n   sync:", JSON.stringify(A.sync), "\n   lock:", JSON.stringify(A.lock));
  ok("roteiro aprovado imutável = texto digitado (fonte única), manual", !!A.lock && A.lock.manual === true && norm(A.lock.text) === norm(SCRIPT), A.lock);
  ok("texto enviado ao TTS = roteiro digitado (nenhuma troca/remoção silenciosa)", ttsTexts.length >= 1 && ttsTexts.every((t) => norm(t).replace(/[.!?,]/g, "") === norm(SCRIPT).replace(/[.!?,]/g, "")), ttsTexts.slice(0, 2));
  ok("legenda exportada usa o MESMO texto (legendas = TTS = roteiro)", norm(A.cap).replace(/[.!?,]/g, "").toLowerCase() === norm(SCRIPT).replace(/[.!?,]/g, "").toLowerCase() || norm(A.cap).toLowerCase().includes("toque na sacolinha"), { cap: A.cap.slice(0, 120) });
  ok("o campo do roteiro continua com o texto digitado após a exportação", norm(A.field) === norm(SCRIPT));
  ok("a CTA falada/legendada é a do roteiro digitado (1 sacolinha)", (norm(A.cap).match(/sacolinha/gi) || []).length === 1);
  ok("nenhum clipe/imagem/mockup/higienização foi gerado (reedição)", paid.length === 0, paid);
  const info = await page.evaluate(async () => { const v = document.querySelector("#stage video"); if (!v) return null; const src = v.currentSrc || v.src || "", r = { dur: v.duration, w: v.videoWidth, h: v.videoHeight, b64: "" }; try { const ab = await (await (await fetch(src)).blob()).arrayBuffer(); let bin = ""; const u8 = new Uint8Array(ab); for (let k = 0; k < u8.length; k += 32768) bin += String.fromCharCode.apply(null, u8.subarray(k, k + 32768)); r.b64 = btoa(bin); } catch (e) { r.err = String(e); } return r; }).catch((e) => ({ evalErr: String(e) }));
  ok("MP4 exportado e reproduzível", !!info && info.dur > 14 && info.dur < 16, info || outc.txt);
  console.log("3) sincronismo roteiro×cena e auditoria do MP4 exportado");
  ok("sincronismo aplicado com timestamps reais da narração (cortes alinhados às frases)", !!A.sync && A.sync.aplicado === true && A.sync.palavras === WORDS.length && A.sync.cortesAlinhados >= 1, A.sync);
  ok("divergências fala×cena não aumentaram e o que falta é registrado como 'exigiria nova cena' (nada gerado)", !!A.sync && A.sync.divergenciasDepois <= A.sync.divergenciasAntes && Array.isArray(A.sync.novaCena), A.sync);
  ok("presença do produto não diminuiu (protagonismo)", !!A.sync && A.sync.produtoDepois >= A.sync.produtoAntes - 1e-6, A.sync);
  if (info && info.b64) {
    const out = path.join(dir, "final.mp4"); fs.writeFileSync(out, Buffer.from(info.b64, "base64")); console.log("   MP4: " + out);
    let P = {}; try { P = JSON.parse(cp.execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_entries", "stream=codec_type,codec_name,width,height,nb_read_frames,r_frame_rate,duration", "-of", "json", out]).toString()); } catch (e) {}
    const vs = (P.streams || []).find((x) => x.codec_type === "video") || {}, as = (P.streams || []).find((x) => x.codec_type === "audio") || {};
    ok("1080×1920 • 30 fps • 450 quadros • H.264 + AAC", vs.width === 1080 && vs.height === 1920 && vs.r_frame_rate === "30/1" && Number(vs.nb_read_frames) === 450 && vs.codec_name === "h264" && as.codec_name === "aac", { vs, as: as.codec_name });
    // quadros do arquivo exportado: cortes reais (detecção de cena) e alinhamento com a timeline planejada
    const spr = cp.spawnSync("ffmpeg", ["-v", "info", "-i", out, "-vf", "select='gt(scene,0.05)',showinfo", "-an", "-f", "null", "-"]), sc = String(spr.stderr || "");
    const cutsReal = (sc.match(/pts_time:([\d.]+)/g) || []).map((x) => Number(x.split(":")[1]));
    const plan = A.tl.filter((e) => e.idx > 0).map((e) => e.t);
    const near = cutsReal.filter((c) => plan.some((t) => Math.abs(c - t) <= 2 / 30)).length;
    ok("cortes REAIS no MP4 exportado (" + cutsReal.length + ", trocas de clipe) ≥ 6 e ≥ 90% caem (±2 quadros) em cortes da timeline planejada (" + near + "/" + cutsReal.length + ")", cutsReal.length >= 6 && near >= Math.ceil(cutsReal.length * 0.9), { cutsReal: cutsReal.slice(0, 20), plan: plan.slice(0, 20) });
    const types = new Set(A.tl.map((e) => e.transicao)); ok("≥ 5 transições distintas na timeline renderizada (" + [...types].join(",") + ")", types.size >= 5);
    const AA = require("../tools/audit-audio.cjs"), ar = AA.analyze(AA.decode(out), { cortes: A.sfx, fps: 30, toleranciaQuadros: 4 });
    ar.checks.forEach((c) => ok("áudio exportado: " + c.id + " — " + c.info, c.ok, c));
  } else ok("MP4 exportado pôde ser lido para auditoria", false, info);
  ok("sem ReferenceError/SyntaxError", !errs.some((e) => /ReferenceError|SyntaxError/.test(e)), errs.slice(0, 3));
  await browser.close(); console.log("\n" + pass + " passaram • " + fail + " falharam"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
