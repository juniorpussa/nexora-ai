#!/usr/bin/env node
/* NEXORA V9.0 — INTEGRAÇÃO REAL frontend × handler REAL do backend (functions/api/generate.js), sem chamadas pagas.
 * O plano de cada duração é montado pelo NX_V5.blocks() REAL (navegador) e enviado ao onRequestPost REAL; só os serviços externos (Supabase/fal/OpenRouter) são simulados por um fetch em memória.
 * Prova que: (1) todo passo planejado é autorizado (10/15/20/30 s, layouts 1 e 2); (2) plano incompatível é recusado em v5_start (400, 0 chamadas ao fornecedor);
 * (3) passo fora do plano é recusado (400, 0 chamadas); (4) REPRODUZ o HTTP 400 original com o servidor da V8.8 (commit 5d0d167) e demonstra que a V9.0 o elimina. */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process"), url = require("url");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0; const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i)) : "")); } };
function findPw() { for (const d of [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules"), "C:\\Users\\JOSP~1\\AppData\\Local\\Temp\\nxpw\\node_modules"].filter(Boolean)) { try { return require(path.join(d, "playwright-core")); } catch (_) {} } return null; }
function findChrome() { return [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].filter(Boolean).find((x) => fs.existsSync(x)); }
async function loadHandler(srcText, tag) { const f = path.join(ROOT, "functions", "api", "__nx_tmp_" + tag + ".mjs"); fs.writeFileSync(f, srcText); process.on("exit", () => { try { fs.unlinkSync(f); } catch (_) {} }); return import(url.pathToFileURL(f).href); }
function mkEnv() { return { SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service-test-secret", FAL_KEY: "fal-test", OPENROUTER_API_KEY: "or-test", NX_FALLBACK_SECRET: "sig-test-secret" }; }
const locks = new Map(); let balance=1000, success=false, debits=0, done=[];
const calls = { fal: 0, other: [] }; let USER_EMAIL = "t@test.dev"; const POOL_ROWS = [{ step: "uabc|video_b2|abcd1234|3200" }];
globalThis.fetch = async (u, opt) => {
  u = String(u);
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (/\/auth\/v1\/user/.test(u)) return J({ id: "user-1", email: USER_EMAIL });
  if (u.includes("rpc/deduct_credits")) debits++;
  if (/rpc\/(deduct|add)_credits|refund/.test(u)) return J([{ ok: true, new_balance: 990 }]);
  if (/nx_submissions/.test(u)) {
    const row = JSON.parse(opt.body || "{}");
    const k = JSON.stringify(["user_id","run","step","salt"].map(key=>
      opt.method === "POST" ? String(row[key]) : new URL(u).searchParams.get(key).slice(3)));
    if (opt.method === "POST") {
      if (locks.has(k)) return J({},409);
      locks.set(k, row);
    } else if (opt.method === "DELETE") locks.delete(k);
    else if (opt.method === "PATCH") Object.assign(locks.get(k),row);
    return J([locks.get(k)]);
  }
  if (/profiles/.test(u)) return J([{ credits: balance }]);
  if (/nx_v5_jobs/.test(u)) return (opt && opt.method && opt.method !== "GET") ? new Response("[]", { status: 201 }) : J(/client_run=eq.usdpool/.test(u) ? POOL_ROWS : done);
  if (/fal\.(run|ai|media)|queue\.fal/.test(u)) { calls.fal++; if(success) return J({request_id:"example"}); return J({ error: "bloqueado no teste" }, 500); }
  calls.other.push(u.slice(0, 60)); return J({}, 500);
};
async function call(h, body, envx) { const req = new Request("https://x.test/api/generate", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer tok", "x-nx-intent": "user" }, body: JSON.stringify(body) }); const r = await h.onRequestPost({ request: req, env: Object.assign(mkEnv(), envx || {}) }); let j = {}; try { j = await r.json(); } catch (_) {} return { s: r.status, j }; }
(async () => {
  const pw = findPw(), exe = findChrome(); if (!pw || !exe) { console.log("PULADO: playwright-core/navegador ausente"); process.exit(0); }
  const br = await pw.chromium.launch({ executablePath: exe, headless: true }), page = await br.newPage();
  await page.setContent("<html><body></body></html>"); await page.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
  const plans = await page.evaluate(() => { const V = window.NX_V5, out = {}; [10, 15, 20, 30].forEach((sec) => [2, 1].forEach((l) => { window.__nxV5ResumeRun = l === 1 ? { layout: 1, sec } : null; out[sec + "/" + l] = V.blocks(sec).map((b) => b.kind + ":" + b.variant); })); window.__nxV5ResumeRun = null; return out; });
  await br.close();
  const stepName = (x) => { const [k, v] = x.split(":"); return k === "b1" ? "video_b1" : k === "b3" ? "video_b3" : "video_" + k + ":" + v; };
  const H = await loadHandler(fs.readFileSync(path.join(ROOT, "functions", "api", "generate.js"), "utf8"), "v90");
  console.log("\n1. Todo passo planejado é autorizado pelo handler real (v5_start valida o plano; v5_step não devolve V5_BAD_STEP)");
  for (const key of Object.keys(plans)) {
    const [sec, l] = key.split("/"), plan = plans[key], st = await call(H, { task: "v5_start", durationSec: Number(sec), plan });
    ok(sec + " s layout " + l + ": v5_start aceita o plano (" + plan.length + " blocos) e grava o layout no token", st.s === 200 && st.j.layout === Number(l) && !!st.j.token, { s: st.s, j: st.j.error || st.j.layout });
    if (st.s !== 200) continue; const bad = [];
    for (const p of plan) { const r = await call(H, { task: "v5_step", token: st.j.token, step: stepName(p), clientRun: "t|" + key, theme: "sport" }); if (r.s === 400 && r.j.code === "V5_BAD_STEP") bad.push(p); }
    ok(sec + " s layout " + l + ": nenhum passo planejado é recusado como 'não permitido'", bad.length === 0, bad);
  }
  console.log("\n2. Plano incompatível e passo fora do plano: recusados sem tocar no fornecedor");
  const f0 = calls.fal;
  const mm = await call(H, { task: "v5_start", durationSec: 15, plan: plans["15/2"].concat(["bp:9"]) });
  ok("plano com bloco extra → 400 V5_PLAN_MISMATCH", mm.s === 400 && mm.j.code === "V5_PLAN_MISMATCH", mm);
  const t15 = await call(H, { task: "v5_start", durationSec: 15, plan: plans["15/2"] });
  const out1 = await call(H, { task: "v5_step", token: t15.j.token, step: "video_bp:4", clientRun: "t|x" });
  const out2 = await call(H, { task: "v5_step", token: t15.j.token, step: "video_b2:3", clientRun: "t|x" });
  ok("layout 2 (15 s): video_bp:4 e video_b2:3 não existem → 400 V5_BAD_STEP", out1.s === 400 && out2.s === 400 && out1.j.code === "V5_BAD_STEP", { out1: out1.s, out2: out2.s });
  ok("nenhuma chamada ao fornecedor (fal) nos casos recusados", calls.fal === f0, { fal: calls.fal - f0 });
  const sem = await call(H, { task: "v5_start", durationSec: 15 });
  ok("v5_start sem plano → layout 2 (padrão V8.8+) e créditos idênticos (total de clipes pagos inalterado)", sem.s === 200 && sem.j.layout === 2 && sem.j.creditsNeeded === (await call(H, { task: "v5_start", durationSec: 15, plan: plans["15/1"] })).j.creditsNeeded, sem.j);
  console.log("\n2b. v9.1 — administrador sem teto de orçamento; usuário comum continua protegido");
  const CAP = { V5_USD_BUDGET: "31.99", V5_USD_PER_RUN: "5.98" }, tkc = await call(H, { task: "v5_start", durationSec: 15, plan: plans["15/2"] });
  const bc = await call(H, { task: "v5_budget", token: tkc.j.token }, CAP), sc = await call(H, { task: "v5_step", token: tkc.j.token, step: "video_bp:0", clientRun: "t|c", imageUrl: "https://v3.fal.media/x.png" }, CAP);
  ok("usuário comum: pool esgotado (32,00 de 31,99 + passo 0,35) → 402 V5_USD_BUDGET sem chamar a fal", sc.s === 402 && sc.j.code === "V5_USD_BUDGET" && bc.j.enabled === true, { s: sc.s, c: sc.j.code });
  USER_EMAIL = "comercial@jcaatacadista.com";
  const ta = await call(H, { task: "v5_start", durationSec: 15, plan: plans["15/2"] }, CAP), fa0 = calls.fal;
  ok("administrador: v5_start marca admin e v5_budget informa teto desligado", ta.j.admin === true && (await call(H, { task: "v5_budget", token: ta.j.token }, CAP)).j.enabled === false);
  const sa = await call(H, { task: "v5_step", token: ta.j.token, step: "video_bp:0", clientRun: "t|a", imageUrl: "https://v3.fal.media/x.png" }, CAP);
  ok("administrador: o mesmo passo NÃO é bloqueado por orçamento (segue ao fornecedor; mock falha → estorno)", sa.j.code !== "V5_USD_BUDGET" && calls.fal > fa0, { s: sa.s, c: sa.j.code, fal: calls.fal - fa0 });
  balance=0;
  const read=await call(H,{task:"v5_start",durationSec:15,readOnly:true});
  const denied=await call(H,{task:"v5_step",step:"video_bp:0",token:read.j.token});
  ok("consulta gratuita com saldo zero não autoriza geração",read.s===200 && denied.s===403);
  ok("nova produção sem saldo continua bloqueada",(await call(H,{task:"v5_start",durationSec:15})).s===402);
  balance=1000;
  const job={task:"v5_step",token:ta.j.token,step:"video_bp:0",imageUrl:"https://v3.fal.media/x.png",clientRun:"15|sport|dup"};
  const before=calls.fal, beforeDebit=debits;
  success=true;
  const pair=await Promise.all([call(H,job,CAP),call(H,job,CAP)]);
  const again=await call(H,job,CAP);
  ok("dois envios simultâneos e replay usam um único job pago",calls.fal===before+1 && pair.some(r=>r.s===200) && again.j.replayed && again.j.charged===0, pair.map(r=>r.s));
  ok("somente um débito após disputa e replay",debits===beforeDebit+1,debits-beforeDebit);
  const still = {...job,step:"still_stage"};
  const firstImage=await call(H,still,CAP), secondImage=await call(H,still,CAP);
  ok("imagem distinta no mesmo comercial tem reserva própria e evita reenvio",firstImage.s===200 && !firstImage.j.replayed && secondImage.j.replayed && calls.fal===before+2);
  done=plans["15/2"].map(stepName).filter(step=>step!=="video_bp:1").map(step=>({step,state:"done",video_url:"https://v3.fal.media/"+step+".mp4"}));
  balance=3;
  const partial=await call(H,{task:"v5_start",durationSec:15,clientRun:job.clientRun,plan:plans["15/2"]});
  ok("saldo de três créditos cobre exatamente o último clipe",partial.s===200 && partial.j.creditsNeeded===3,partial.j.creditsNeeded);
  const wrong=await call(H,{...job,token:partial.j.token,clientRun:"15|sport|unrelated"});
  ok("token da produção não permite misturar outro comercial",wrong.s===409 && wrong.j.code==="V5_BAD_RUN");
  done=[];balance=1000;
  success=false;
  USER_EMAIL = "t@test.dev";
  console.log("\n3. REPRODUÇÃO do defeito original: servidor da V8.8 (5d0d167) × plano da V8.8");
  let old = ""; for (const cwd of [ROOT, process.env.NX_REPO, "C:/Users/JoséP/Downloads/NEXORA"].filter(Boolean)) { if (old) break; try { old = cp.execFileSync("git", ["show", "5d0d167:functions/api/generate.js"], { cwd, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }).toString("utf8"); } catch (e) { old = ""; } }
  if (!old) ok("histórico git disponível para reproduzir o HTTP 400", false, "git show falhou (clone raso?)");
  else {
    const O = await loadHandler(old, "v88"), so = await call(O, { task: "v5_start", durationSec: 15, plan: plans["15/2"] }), r2 = await call(O, { task: "v5_step", token: so.j.token, step: "video_bp:2", clientRun: "t|old" });
    ok("servidor V8.8 recusa video_bp:2 do plano V8.8 com HTTP 400 'Passo V5.0 não permitido' (defeito reproduzido)", r2.s === 400 && /não permitido/.test(r2.j.error || ""), r2);
    const n2 = await call(H, { task: "v5_step", token: t15.j.token, step: "video_bp:2", clientRun: "t|new" });
    ok("servidor V9.0 autoriza o mesmo passo (defeito eliminado)", !(n2.s === 400 && n2.j.code === "V5_BAD_STEP"), { s: n2.s, code: n2.j.code });
  }
  console.log("\n" + pass + " passaram • " + fail + " falharam"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO " + (e && e.stack || e)); process.exit(1); });
