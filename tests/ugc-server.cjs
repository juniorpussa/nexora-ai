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
  console.log("\n" + pass + " ok / " + fail + " falhas (nenhuma chamada paga: " + calls.fal.length + " requisições à fal foram interceptadas e recusadas)"); process.exit(fail ? 1 : 0);
})();
