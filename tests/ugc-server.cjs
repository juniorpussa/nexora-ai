#!/usr/bin/env node
/* NEXORA v9.2 — layout 3 (UGC, clipes independentes) no handler REAL do servidor, SEM chamadas pagas: Supabase/fal/OpenRouter são simulados por fetch em memória
 * (todo POST à fal é interceptado e recusado no teste). Prova: plano aceito/recusado, créditos, passos permitidos, prompt/duração/negativo enviados e que os layouts 1/2 seguem iguais.
 *   node tests/ugc-server.cjs */
const fs = require("fs"), path = require("path"), url = require("url");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0; const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i)) : "")); } };
const env0 = () => ({ SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service-test-secret", FAL_KEY: "fal-test", OPENROUTER_API_KEY: "or-test", NX_FALLBACK_SECRET: "sig-test-secret" });
const calls = { fal: [], paid: 0 };
globalThis.fetch = async (u, opt) => {
  u = String(u); const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (/\/auth\/v1\/user/.test(u)) return J({ id: "user-1", email: "t@test.dev" });
  if (/rpc\/(deduct|add)_credits|refund/.test(u)) return J([{ ok: true, new_balance: 990 }]);
  if (/profiles/.test(u)) return J([{ credits: 1000 }]);
  if (/nx_v5_jobs/.test(u)) return (opt && opt.method && opt.method !== "GET") ? new Response("[]", { status: 201 }) : J([]);
  if (/fal\.(run|ai|media)|queue\.fal/.test(u)) { calls.fal.push({ u, body: opt && opt.body ? String(opt.body) : "" }); return J({ error: "bloqueado no teste" }, 500); }
  return J({}, 500);
};
(async () => {
  const f = path.join(ROOT, "functions", "api", "__nx_tmp_ugc.mjs"); fs.writeFileSync(f, fs.readFileSync(path.join(ROOT, "functions", "api", "generate.js"), "utf8")); process.on("exit", () => { try { fs.unlinkSync(f); } catch (_) {} });
  const H = await import(url.pathToFileURL(f).href);
  const call = async (body) => { const req = new Request("https://x.test/api/generate", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer tok", "x-nx-intent": "user" }, body: JSON.stringify(body) }); const r = await H.onRequestPost({ request: req, env: env0() }); let j = {}; try { j = await r.json(); } catch (_) {} return { s: r.status, j }; };
  const ugc = (n) => Array.from({ length: n }, (_, i) => "ugc:" + i);
  const a12 = await call({ task: "v5_start", durationSec: 12, plan: ugc(5) });
  ok("12 s: plano ugc:0..4 aceito → layout 3, 5 clipes, 15 créditos", a12.s === 200 && a12.j.layout === 3 && a12.j.plan.ugc === 5 && a12.j.creditsNeeded === 15 && a12.j.charged === 0, a12);
  const a15 = await call({ task: "v5_start", durationSec: 15, plan: ugc(6) });
  ok("15 s: plano ugc:0..5 aceito → layout 3, 6 clipes, 18 créditos", a15.s === 200 && a15.j.layout === 3 && a15.j.creditsNeeded === 18, a15);
  const bad = [["15 s com 5 clipes", 15, ugc(5)], ["12 s com 6 clipes", 12, ugc(6)], ["índices repetidos", 12, ["ugc:0", "ugc:0", "ugc:1", "ugc:2", "ugc:3"]], ["índice fora da faixa", 12, ["ugc:0", "ugc:1", "ugc:2", "ugc:3", "ugc:9"]], ["mistura com b2", 12, ["ugc:0", "ugc:1", "ugc:2", "ugc:3", "b2:0"]]];
  const rs = []; for (const [n, sec, plan] of bad) { const r = await call({ task: "v5_start", durationSec: sec, plan }); rs.push([n, r.s, r.j.code]); }
  ok("planos incompatíveis são recusados em v5_start (400 V5_PLAN_MISMATCH, charged 0)", rs.every((x) => x[1] === 400 && x[2] === "V5_PLAN_MISMATCH"), rs);
  const l2 = await call({ task: "v5_start", durationSec: 15 }), l1 = await call({ task: "v5_start", durationSec: 15, plan: { actions: 5, products: 2 } });
  ok("layouts 1 e 2 intactos: sem plano → layout 2; {actions:5,products:2} → layout 1; créditos como antes", l2.j.layout === 2 && l1.j.layout === 1 && l2.j.creditsNeeded === l1.j.creditsNeeded && l2.j.creditsNeeded === 5 + 3 + 3 * 7, { l2: l2.j.creditsNeeded, l1: l1.j.creditsNeeded });
  const step = async (tok, st, extra) => call(Object.assign({ task: "v5_step", token: tok, step: st, clientRun: "t|ugc", imageUrl: "https://v3b.fal.media/files/x/hero.png" }, extra || {}));
  const no = [await step(a12.j.token, "video_ugc:5"), await step(a12.j.token, "video_b2:0"), await step(a12.j.token, "video_bp:0"), await step(a12.j.token, "video_b1"), await step(a12.j.token, "video_b3"), await step(a15.j.token, "video_ugc:6")];
  ok("layout 3: passos fora do plano (video_ugc:5 em 12 s, b1/b2/bp/b3, ugc:6 em 15 s) → 400 V5_BAD_STEP", no.every((r) => r.s === 400 && r.j.code === "V5_BAD_STEP"), no.map((r) => r.s + ":" + (r.j.code || "")));
  const before = calls.fal.length, ok2 = await step(a12.j.token, "video_ugc:2");
  const kl = calls.fal.slice(before).find((c) => /kling-video\/v2\.6\/pro\/image-to-video/.test(c.u)); let pl = null; try { pl = JSON.parse(kl.body); } catch (_) {}
  ok("video_ugc:2 é autorizado (chega ao fornecedor SIMULADO e é recusado só pelo mock) e usa Kling 2.6 Pro", ok2.s === 502 && ok2.j.code === "V5_UPSTREAM" && !!kl, { s: ok2.s, c: ok2.j.code, fal: calls.fal.slice(before).map((c) => c.u) });
  ok("payload: prompt do servidor da cena 3 (close-up 100mm, rótulo travado), clipe 3 de 5, duration 5 (mín. do modelo), sem áudio, negativo com fundo branco/congelado", pl && /clip 3 of 5/.test(pl.prompt) && /100mm macro/.test(pl.prompt) && /label text and proportions strictly locked/.test(pl.prompt) && pl.duration === "5" && pl.generate_audio === false && /white background/.test(pl.negative_prompt) && /frozen frame/.test(pl.negative_prompt), pl && pl.prompt && pl.prompt.slice(0, 120));
  ok("falha do fornecedor estorna os créditos (refunded) — estorno automático preservado", ok2.j.refunded === true, ok2.j);
  const k1 = await step(a15.j.token, "video_ugc:0"); const kl0 = calls.fal.filter((c) => /kling-video\/v2\.6/.test(c.u)).pop(); let p0 = null; try { p0 = JSON.parse(kl0.body); } catch (_) {}
  ok("cena 1 (gancho): luz natural, ZERO fundo branco, aproximação rápida; a cena 6 (2º hero) pede ângulo DIFERENTE e movimento contínuo", p0 && /natural window light/.test(p0.prompt) && /ZERO plain white background/.test(p0.prompt) && (await step(a15.j.token, "video_ugc:5").then(() => { const k = calls.fal.filter((c) => /kling-video\/v2\.6/.test(c.u)).pop(); return /DIFFERENT angle/.test(JSON.parse(k.body).prompt) && /never frozen/.test(JSON.parse(k.body).prompt); })));
  /* ───── Etapa 2 (piloto 8 s): /api/hidden-video com handler REAL, Supabase (nx_hidden_jobs com estado) e fornecedor SIMULADOS — nenhuma chamada real ───── */
  console.log("\nEtapa 2 — /api/hidden-video (piloto 8 s, fornecedor simulado)");
  const hv = { rows: [], money: [], google: [], provider: "in_progress", submitFail: false, noCredits: false, flash: 0 };
  const baseFetch = globalThis.fetch, JJ = (o, s = 200, h) => new Response(s === 204 ? null : typeof o === "string" ? o : JSON.stringify(o), { status: s, headers: h || { "content-type": "application/json" } });
  const filt = (rows, q) => rows.filter((r) => [...q.entries()].every(([k, v]) => {
    if (["select", "order", "limit"].includes(k)) return true; const m = v.match(/^(eq|in|lt)\.(.*)$/); if (!m) return true;
    if (m[1] === "eq") return String(r[k]) === (m[2] === "false" ? "false" : m[2]); if (m[1] === "in") return m[2].replace(/[()]/g, "").split(",").includes(String(r[k])); return String(r[k]) < decodeURIComponent(m[2]); }));
  globalThis.fetch = async (u, opt) => {
    u = String(u); opt = opt || {};
    if (/rpc\/(deduct|add)_credits/.test(u)) { const b = JSON.parse(opt.body || "{}"), d = /deduct/.test(u); hv.money.push({ k: d ? "deduct" : "add", amount: b.p_amount }); return d && hv.noCredits ? JJ([{ ok: false }]) : JJ([{ ok: true, new_balance: 990 }]); }
    if (/\/rest\/v1\/nx_hidden_jobs/.test(u)) {
      const q = new URL(u).searchParams, m = (opt.method || "GET").toUpperCase(), want = /return=representation/.test(String((opt.headers || {}).Prefer || ""));
      if (m === "POST" && hv.insertErr) return JJ({ code: "PGRST205", message: "Could not find the table 'public.nx_hidden_jobs' in the schema cache", hint: null }, 404);
      if (m === "POST") { const b = JSON.parse(opt.body); if (hv.rows.some((r) => r.user_id === b.user_id && ["queued", "running"].includes(r.state))) return JJ({ code: "23505" }, 409); const row = Object.assign({ id: "00000000-0000-4000-8000-" + String(hv.rows.length + 1).padStart(12, "0"), charged: 0, refunded: false, provider_ref: null, error_code: null, error_msg: null, created_at: new Date().toISOString() }, b); hv.rows.push(row); return JJ(want ? [row] : [], 201); }
      const hit = filt(hv.rows, q); if (m === "PATCH") { const b = JSON.parse(opt.body); hit.forEach((r) => Object.assign(r, b)); return JJ(want ? hit : [], want ? 200 : 204); }
      return JJ(hit);
    }
    if (/generativelanguage\.googleapis\.com/.test(u)) {
      if (/generateContent/.test(u)) { hv.flash++; return JJ({ error: "sem briefing no teste" }, 500); }
      if (/\/interactions$/.test(u) && opt.method === "POST") { hv.google.push({ body: JSON.parse(opt.body), key: (opt.headers || {})["x-goog-api-key"] }); return hv.submitFail ? JJ({ error: { message: "quota" } }, 429) : JJ({ id: "int-" + hv.google.length, status: "in_progress" }); }
      if (/\/interactions\/int-/.test(u)) return hv.provider === "completed" ? JJ({ status: "completed", steps: [{ type: "model_output", content: [{ type: "video", mime_type: "video/mp4", data: Buffer.from("FAKEMP4").toString("base64") }] }] }) : hv.provider === "failed" ? JJ({ status: "failed", error: { message: "safety block" } }) : JJ({ status: "in_progress" });
    }
    return baseFetch(u, opt);
  };
  const hf = path.join(ROOT, "functions", "api", "__nx_tmp_hv.mjs"); fs.writeFileSync(hf, fs.readFileSync(path.join(ROOT, "functions", "api", "hidden-video.js"), "utf8")); process.on("exit", () => { try { fs.unlinkSync(hf); } catch (_) {} });
  const HV = await import(url.pathToFileURL(hf).href), envOn = () => Object.assign(env0(), { HIDDEN_VIDEO_ENABLED: "1", GEMINI_API_KEY: "g-secret-test-key" });
  const png = "data:image/png;base64," + Buffer.alloc(2000, 7).toString("base64");
  const hpost = async (body, o) => { o = o || {}; const h = { "content-type": "application/json", authorization: "Bearer tok" }; if (o.intent !== false) h["x-nx-intent"] = "user"; const r = await HV.onRequestPost({ request: new Request("https://x.test/api/hidden-video", { method: "POST", headers: h, body: JSON.stringify(body) }), env: o.env || envOn() }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (_) {} return { s: r.status, j, t }; };
  const hget = async (id, q) => { const r = await HV.onRequestGet({ request: new Request("https://x.test/api/hidden-video?id=" + id + (q || ""), { headers: { authorization: "Bearer tok" } }), env: envOn() }); const ct = r.headers.get("content-type") || ""; return { s: r.status, ct, j: /json/.test(ct) ? await r.json() : null, buf: /json/.test(ct) ? null : Buffer.from(await r.arrayBuffer()) }; };
  const good = { title: "Creatina Monohidratada Pote Vermelho", description: "pote vermelho com tampa", category: "Suplementos", durationSec: 8, heroPngBase64: png };
  const nPaid = () => hv.google.length + hv.money.length;

  const r1 = await hpost(good, { intent: false }), r2 = await hpost(good, { env: Object.assign(envOn(), { HIDDEN_VIDEO_ENABLED: "0" }) }), r3 = await hpost(Object.assign({}, good, { durationSec: 15 })), r4 = await hpost(Object.assign({}, good, { heroPngBase64: "abc" }));
  ok("sem x-nx-intent: 412 PAID_NOT_AUTHORIZED, charged 0; interruptor desligado: 403 HIDDEN_VIDEO_DISABLED; 15 s: 400 (liberado: 8 ou 10 s); imagem inválida: 400 — nenhuma chamada ao fornecedor nem débito", r1.s === 412 && r1.j.code === "PAID_NOT_AUTHORIZED" && r1.j.charged === 0 && r2.s === 403 && r2.j.code === "HIDDEN_VIDEO_DISABLED" && r3.s === 400 && r3.j.code === "HIDDEN_DURATION_PILOT" && r4.s === 400 && r4.j.code === "BAD_IMAGE" && nPaid() === 0 && hv.flash === 0, { r1: r1.s, r2: r2.s, r3: r3.s, r4: r4.s, paid: nPaid() });

  hv.insertErr = true; const r5 = await hpost(good); hv.insertErr = false;
  ok("falha ao gravar na fila (ex.: PGRST205 tabela fora do cache): 503 QUEUE_UNAVAILABLE com o MOTIVO do Supabase (status/code/message), charged 0, sem débito nem envio ao fornecedor, sem vazar chaves", r5.s === 503 && r5.j.code === "QUEUE_UNAVAILABLE" && r5.j.charged === 0 && r5.j.upstream && r5.j.upstream.status === 404 && r5.j.upstream.code === "PGRST205" && /schema cache/.test(r5.j.upstream.message) && hv.money.length === 0 && hv.google.length === 0 && !/g-secret-test-key|service-test-secret/.test(r5.t), r5);
  const a = await hpost(good); const jid = a.j.id;
  ok("POST válido: 202 na hora (sem esperar o vídeo), estado running, 6 créditos debitados UMA vez antes do envio", a.s === 202 && a.j.state === "running" && a.j.credits === 6 && hv.money.filter((m) => m.k === "deduct").length === 1 && hv.money[0].amount === 6 && hv.rows.length === 1 && hv.rows[0].state === "running" && hv.rows[0].provider_ref === "int-1", { s: a.s, j: a.j, money: hv.money });
  const gb = hv.google[0] && hv.google[0].body, gp = gb && gb.input && gb.input.find((x) => x.type === "text"), gi = gb && gb.input && gb.input.find((x) => x.type === "image");
  ok("envio ao fornecedor: modelo Omni, 9:16, 8 s, background, imagem do produto + prompt oculto de 5 blocos que termina no carimbo 8.0s]; chave só no cabeçalho", gb && gb.model === "gemini-omni-1.2-flash" && gb.response_format.aspect_ratio === "9:16" && gb.response_format.duration === "8s" && gb.background === true && gi && gi.mime_type === "image/png" && gi.data.length > 100 && gp && /^Vertical 9:16/.test(gp.text) && /no spoken words, no lip-sync talking, no subtitles, no on-screen text/.test(gp.text) && /8\.0s\]$/.test(gp.text.trim()) && hv.google[0].key === "g-secret-test-key" && !JSON.stringify(gb).includes("g-secret-test-key"), gp && gp.text.slice(0, 80));
  ok("o prompt oculto, o briefing e a chave NUNCA aparecem na resposta ao cliente", !/Vertical 9:16|STRICT RULES|creator|g-secret-test-key|prompt|brief/i.test(a.t));
  const dup = await hpost(good); ok("2º envio enquanto há job ativo: 409 ACTIVE_JOB, sem novo débito nem nova chamada ao fornecedor", dup.s === 409 && dup.j.code === "ACTIVE_JOB" && hv.money.filter((m) => m.k === "deduct").length === 1 && hv.google.length === 1, { s: dup.s, j: dup.j });
  const g1 = await hget(jid); ok("polling enquanto o fornecedor processa: state running, pollAfterMs 8000 (5–10 s), sem vazar prompt", g1.s === 200 && g1.j.state === "running" && g1.j.pollAfterMs === 8000 && !("prompt" in g1.j) && !/Vertical 9:16|STRICT/.test(JSON.stringify(g1.j)), g1.j);
  hv.provider = "completed"; const g2 = await hget(jid), dl = await hget(jid, "&download=1");
  ok("fornecedor concluiu: done + downloadUrl; download entrega o MP4 pelo servidor (video/mp4) sem expor a chave", g2.j.state === "done" && /download=1/.test(g2.j.downloadUrl) && dl.s === 200 && /video\/mp4/.test(dl.ct) && dl.buf.toString() === "FAKEMP4" && hv.money.filter((m) => m.k === "add").length === 0, { g2: g2.j, dl: dl.s });
  const nope = await hget(jid.replace(/.$/, "9")); const other = hv.rows.push({ id: "00000000-0000-4000-8000-0000000000aa", user_id: "user-2", state: "done", duration_sec: 8, credits: 6, charged: 6, refunded: false, created_at: new Date().toISOString() }); const foreign = await hget("00000000-0000-4000-8000-0000000000aa");
  ok("isolamento: job inexistente e job de OUTRO usuário → 404 (nunca vaza)", nope.s === 404 && foreign.s === 404);

  hv.provider = "in_progress"; hv.submitFail = true; const mBefore = hv.money.length, f1 = await hpost(good);
  ok("fornecedor recusa o envio: 502 PROVIDER_SUBMIT, créditos ESTORNADOS (1 débito + 1 estorno de 6) e o job não fica 'ativo'", f1.s === 502 && f1.j.code === "PROVIDER_SUBMIT" && f1.j.refunded === true && hv.money.slice(mBefore).map((m) => m.k + m.amount).join() === "deduct6,add6" && hv.rows[hv.rows.length - 1].state === "failed", { f1: f1.j, money: hv.money.slice(mBefore) });
  hv.submitFail = false; const b2 = hv.money.length, n = await hpost(good); const nid = n.j.id; hv.provider = "failed"; const pf1 = await hget(nid), pf2 = await hget(nid);
  ok("falha no fornecedor durante a fila (ex.: bloqueio de segurança): state failed + estorno automático UMA única vez (2º poll não estorna de novo)", n.s === 202 && pf1.j.state === "failed" && pf1.j.refunded === true && pf2.j.state === "failed" && hv.money.slice(b2).map((m) => m.k).join() === "deduct,add", { pf1: pf1.j, money: hv.money.slice(b2) });
  hv.noCredits = true; const gcalls = hv.google.length, nc = await hpost(good); hv.noCredits = false;
  ok("saldo insuficiente: 402 INSUFFICIENT_CREDITS, nada enviado ao fornecedor, job encerrado", nc.s === 402 && nc.j.code === "INSUFFICIENT_CREDITS" && hv.google.length === gcalls && hv.rows[hv.rows.length - 1].state === "failed");
  hv.rows.push({ id: "00000000-0000-4000-8000-0000000000bb", user_id: "user-1", state: "running", duration_sec: 8, credits: 6, charged: 6, refunded: false, provider_ref: "int-old", created_at: new Date(Date.now() - 30 * 60000).toISOString() });
  const b3 = hv.money.length, st = await hget("00000000-0000-4000-8000-0000000000bb");
  ok("job preso há > 20 min: encerrado por TIMEOUT com estorno (não bloqueia o usuário para sempre)", st.j.state === "failed" && st.j.code === "TIMEOUT" && st.j.refunded === true && hv.money.slice(b3).map((m) => m.k + m.amount).join() === "add6", st.j);
  hv.provider = "in_progress"; const m10 = hv.money.length, g10 = hv.google.length, t10 = await hpost(Object.assign({}, good, { durationSec: 10 })), b10 = hv.google[g10] && hv.google[g10].body, p10 = b10 && b10.input.find((x) => x.type === "text");
  ok("teste de 10 s: aceito (202), custo proporcional (8 créditos), fornecedor recebe duration 10s e o prompt oculto de 6 blocos / 10 cortes termina em 10.0s], trilha dinâmica + zoom/whoosh por troca de cena, sem HUD de câmera/texto", t10.s === 202 && t10.j.durationSec === 10 && t10.j.credits === 8 && hv.money.slice(m10).map((m) => m.k + m.amount).join() === "deduct8" && b10 && b10.response_format.duration === "10s" && p10 && /10 seconds total/.test(p10.text) && /with 10 dynamic cuts/.test(p10.text) && /10\.0s\]$/.test(p10.text.trim()) && (p10.text.match(/^\[\d/gm) || []).length === 6 && /powerful, immersive, dynamic instrumental/.test(p10.text) && /no narration, no voice, no lyrics/.test(p10.text) && /whoosh sound effect on every scene change/.test(p10.text) && /fast dynamic zoom-in of about 5-12%/.test(p10.text) && /no camera or phone interface, no HUD/.test(p10.text) && /hard cuts only/.test(p10.text) && /absolute star of every main shot/.test(p10.text) && !/whip-?pan|motion blur|crossfade/i.test(p10.text.split("no whip-pan, no blur, no mirrored transitions").join(" ")), { s: t10.s, j: t10.j });
  globalThis.fetch = baseFetch;
  console.log("\n" + pass + " ok / " + fail + " falhas (nenhuma chamada paga: " + calls.fal.length + " requisições à fal foram interceptadas e recusadas)"); process.exit(fail ? 1 : 0);
})();
