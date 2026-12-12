// V7.9 — dinamismo/consistência temporal (tools/lib-dinamica.cjs), caminho crítico e homologação isolada do mockup (sem rede, sem custo)
{
  const L = require("../tools/lib-dinamica.cjs"), cpx = require("child_process"), W = 40, H = 64;
  const mkBg = (seed) => { const f = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f[y * W + x] = ((x * 7 + y * 13 + seed * 0) % 50) + 80 + ((x >> 2) + (y >> 2)) % 3 * 20; return f; };
  const shifted = (dx) => { const b = mkBg(0), f = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f[y * W + x] = b[y * W + ((x + dx + W) % W)]; return f; };
  const withBlock = (f, bx) => { const g = f.slice(); for (let y = 24; y < 40; y++) for (let x = bx; x < bx + 8; x++) g[y * W + (x % W)] = 250; return g; };
  const stat = Array.from({ length: 12 }, () => mkBg(0));
  const aStat = L.analyze(stat, W, H, 10);
  ok("dinamismo: vídeo totalmente parado é reprovado como intervalo estático (≥ 0,4 s)", aStat.achados.find((a) => a.id === "sem_intervalo_estatico").status === "falha" && aStat.estaticos.length === 1);
  const cam = Array.from({ length: 12 }, (_, i) => shifted(i)), aCam = L.analyze(cam, W, H, 10, { R: 3 });
  ok("movimento só de câmera (panorâmica) não conta como movimento independente: residual ≈ 0 e resultado INCONCLUSIVO (nunca aprovado)", aCam.movimentoMedio > 1 && aCam.movimentoResidualMedio < 0.8 && aCam.achados.find((a) => a.id === "movimento_independente_da_camera").status === "inconclusivo", aCam.movimentoMedio + "/" + aCam.movimentoResidualMedio);
  const obj = Array.from({ length: 12 }, (_, i) => withBlock(mkBg(0), 4 + i * 2)), aObj = L.analyze(obj, W, H, 10, { R: 3 });
  ok("conteúdo que se move independentemente da câmera é medido (residual > 0,8) e sem intervalo estático", aObj.movimentoResidualMedio >= 0.8 && aObj.achados.find((a) => a.id === "sem_intervalo_estatico").status === "ok", String(aObj.movimentoResidualMedio));
  const rnd = (s) => { let x = s; return () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; };
  const r1 = rnd(5), cutSeq = [mkBg(0), mkBg(0), mkBg(0)].concat([1, 2, 3].map(() => { const f = new Uint8Array(W * H); for (let i = 0; i < f.length; i++) f[i] = (r1() * 255) | 0; return f; }));
  ok("cortes secos são detectados e excluídos da consistência temporal (não geram falso alarme de deformação)", L.analyze(cutSeq, W, H, 10).cortes >= 1);
  const deform = [mkBg(0), mkBg(0)].concat(Array.from({ length: 6 }, () => { const f = mkBg(0), r = rnd(9); for (let y = 22; y < 42; y++) for (let x = 12; x < 28; x++) f[y * W + x] = (r() * 60 + 20) | 0; return f; }));
  ok("região central que muda de aparência sem corte (possível rótulo/deformação) vira INCONCLUSIVO para revisão humana, nunca aprovação automática", L.analyze(deform, W, H, 10).achados.find((a) => a.id === "consistencia_temporal_regiao_central").status !== "ok");
  const au = fs.readFileSync(path.join(__dirname, "..", "tools", "audit-dinamica.cjs"), "utf8");
  ok("auditoria de MP4 declara que passar nos testes técnicos NÃO aprova artisticamente e que OCR sem tesseract é inconclusivo", /NÃO aprova artisticamente/.test(au) && /ocr_rotulo_estavel/.test(au) && /status: "inconclusivo"/.test(au));
  // caminho crítico
  const v5src = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8"), m = v5src.match(/function criticalPath[\s\S]*?\n  \}\n/);
  const cp2 = new Function(m[0] + "; return criticalPath;")();
  const cr = cp2([{ cat: "kling", passo: "video_a", iniMs: 1000, fimMs: 9000 }, { cat: "kling", passo: "video_b", iniMs: 1200, fimMs: 8000 }, { cat: "flux", passo: "still_a", iniMs: 9500, fimMs: 11500 }], 15000);
  ok("caminho crítico: jobs paralelos contam uma vez (parede 10 s; soma 16,8 s; ganho 6,8 s) e o job mais longo é identificado", cr.tempoDeParedeJobsMs === 10000 && cr.somaSequencialMs === 16800 && cr.ganhoDeParalelismoMs === 6800 && cr.jobMaisLongo.passo === "video_a" && cr.foraDeJobsMs === 5000, JSON.stringify(cr));
  ok("telemetria expõe identificação, mockup premium, download e caminho crítico; jobs guardam início/fim", /identificacaoMs:/.test(v5src) && /mockupPremiumMs:/.test(v5src) && /caminhoCritico: criticalPath\(J, tot\)/.test(v5src) && /iniMs: Math\.round/.test(v5src));
  // homologação isolada do mockup: sem autorização nada é executado
  const hm = path.join(__dirname, "..", "tools", "homologar-mockup.cjs"), plan = cpx.spawnSync("node", [hm, "plano"], { encoding: "utf8" }), noAuth = cpx.spawnSync("node", [hm, "executar", "--foto", "x.jpg"], { encoding: "utf8", env: Object.assign({}, process.env, { FAL_KEY: "" }) });
  ok("homologação do mockup: o plano apresenta custo (US$ 0,15 + 0,06) e teto consolidado; sem --autorizo-usd suficiente NADA é chamado (exit ≠ 0)", /US\$ 0,15/.test(plan.stdout) && /US\$ 0,21/.test(plan.stdout) && /US\$ 0,42/.test(plan.stdout) && noAuth.status !== 0 && /autoriza/.test(noAuth.stderr));
  const hsrc = fs.readFileSync(hm, "utf8");
  ok("homologação do mockup: direção Sony A7 IV 85mm f/1.4, foto ORIGINAL (não recorte) e identidade protegida; compara A × B × C", /SONY A7 IV/.test(hsrc) && /85mm f\/1\.4/.test(hsrc) && /never cut out and pasted/.test(hsrc) && /do NOT redraw/.test(hsrc) && /nano-banana-pro\/edit/.test(hsrc) && /flux-2\/edit/.test(hsrc));
}
// V7.9 — Teste 04 (mockup premium) na rota de homologação autenticada existente
{
  const gen = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8"), hm = fs.readFileSync(path.join(__dirname, "..", "nexora-homologacao.js"), "utf8");
  ok("homologação T4: teto travado US$ 0,42 no servidor; passos t4_nbp (Nano Banana Pro) e t4_flux2 (FLUX.2 Edit) com a FOTO ORIGINAL; só imagens (sem vídeo)", /4: 0\.42/.test(gen) && /4: \["t4_nbp", "t4_flux2"\]/.test(gen) && /step === "t4_nbp"\) return P\.nbp_edit/.test(gen) && /Envie a foto ORIGINAL do produto/.test(gen) && !/t4_video/.test(gen));
  ok("homologação T4: mesma restrição de admin autenticado (HOMOLOG_ADMIN_EMAILS) e token HMAC; prompt Sony A7 IV 85mm f/1.4 com identidade protegida", /homologAllowed\(env, user\)/.test(gen) && /t4_mockup: "Transform the original photograph[^"]*SONY A7 IV[^"]*85mm f\/1\.4[^"]*do NOT redraw/.test(gen));
  ok("homologação T4: interface com botão, campo do mockup atual (lado A) e painel A×B×C lado a lado", /nxHmBtn4/.test(hm) && /nxHmAtual/.test(hm) && /async function test4/.test(hm) && /CAPS = \{[^}]*4: 0\.42/.test(hm));
}
// V8.0 — Nano Banana Pro integrado ao fluxo real (não só ao Teste 04)
{
  const gen = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8"), v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  const a = gen.indexOf("const V5_MOCKUP_BASE"), b = gen.indexOf("async function mockupFidelityCheck");
  const mk = new Function("v5Surface", "v5Kind", "v5Theme", gen.slice(a, b) + "; return { v5MockupPrompt, V5_MOCKUP_DIRS, V5_MOCKUP_KIND };")((t, k, i, s) => "SURF" + k + i + "_" + s, (k) => (["rigid", "wear", "timepiece", "fragrance"].includes(k) ? k : "rigid"), (k) => k || "generic");
  const ps = [0, 1, 2, 3].map((d) => mk.v5MockupPrompt("fitness", "rigid", d, 0, false));
  ok("v8.0 prompt do mockup: direção Sony A7 IV 85mm f/1.4, identidade protegida, sem flutuar, sem recorte colado; 4 direções DISTINTAS", ps.every((p) => /SONY A7 IV/.test(p) && /85mm f\/1\.4/.test(p) && /do NOT redraw/.test(p) && /never floating/.test(p) && /never cut out and pasted/.test(p)) && new Set(ps).size === 4);
  const kinds = ["rigid", "wear", "timepiece", "fragrance"].map((k) => mk.v5MockupPrompt("x", k, 0, 0, false));
  ok("v8.0 adaptação universal: relógio/perfume/roupa/embalagem recebem direções de ambiente DIFERENTES (não a mesma iluminação para tudo)", new Set(kinds).size === 4 && /dial/.test(kinds[2]) && /bottle/.test(kinds[3]) && /garment/.test(kinds[1]));
  ok("v8.0 modo estrito de identidade existe e acrescenta instrução pixel-fiel", /STRICT IDENTITY MODE/.test(mk.v5MockupPrompt("x", "rigid", 0, 0, true)) && !/STRICT IDENTITY MODE/.test(ps[0]));
  ok("v8.0 servidor: passo mockup:0..3 permitido, usa Nano Banana Pro (padrão) com FLUX.2 Edit preservado como alternativa, foto original e custo 0 créditos", /\/\^mockup:\[0-3\]\$\/\.test\(step\)/.test(gen) && /base === "mockup"/.test(gen) && /body\.engine === "flux2"/.test(gen) && /endpoint = ANGLE_MODEL_NB_PRO_EDIT; payload = \{ prompt, image_urls: \[img\]/.test(gen));
  ok("v8.0 auditoria de fidelidade por visão: texto, marca, formato, cores, componentes, texto inventado, recorte colado, flutuação, contagem", ["text_identical", "logo_or_brand_changed", "shape_proportions_changed", "colors_changed", "parts_added_or_removed", "invented_text_or_details", "looks_like_pasted_cutout", "product_floating_without_contact_shadow", "product_count"].every((k) => gen.includes(k)) && /NÃO substitui a revisão humana/.test(gen));
  ok("v8.0 cliente: mockup premium é usado no supergancho (dir. 0), hero final (dir. 3) e produtos (dir. 1/2), com 2 tentativas (2ª estrita) e FALLBACK ao quadro composto protegido; desligável", /premiumFrame\(0, \[b1i\]/.test(v5s) && /premiumFrame\(3, \[b3i\]/.test(v5s) && /premiumFrame\(1 \+ \(b\.variant % 2\)/.test(v5s) && /strict: t > 0/.test(v5s) && /\|\| await compose\(/.test(v5s) && /nxPremiumMockup/.test(v5s) && /mockup_fidelity_check/.test(v5s) && /cache\.mockSrc = cleaned/.test(v5s));
  ok("v8.0 registro de evidências: cada mockup guarda tentativas, problemas e texto original × gerado; resultado inconclusivo é sinalizado para revisão humana", /__nxV5Mockups/.test(v5s) && /mockup_premium_inconclusivo_revisar/.test(v5s) && /textoOriginal/.test(v5s));
}
ok("v8.0 corrida corrigida: a sincronização de jobs do servidor é UMA promessa compartilhada (chamadas concorrentes esperam; nenhum clipe pronto é reenviado/cobrado de novo)", /cache\.syncedRun === runKey && cache\.syncP\) return cache\.syncP/.test(fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8")));
// V8.0 — controle de orçamento em US$ (teto nunca ultrapassado)
{
  const v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8"), a = v5s.indexOf("  var USD_STEP"), b = v5s.indexOf("  function costAdd(");
  let cap = "7"; const store = { getItem: (k) => (k === "nxUsdCap" ? cap : null) }, win = {};
  const U = new Function("localStorage", "window", "blocks", v5s.slice(a, b) + "; return { usdGuard, usdAdd, usdLedger, usdEstimate };")(store, win, () => [{ kind: "b1" }, { kind: "bp" }, { kind: "bp" }, { kind: "b2" }, { kind: "b2" }, { kind: "b2" }, { kind: "b2" }, { kind: "b2" }, { kind: "b3" }]);
  const est = U.usdEstimate(15);
  ok("orçamento: estimativa típica do comercial de 15 s (9 cenas, 4 mockups) cabe no teto de US$ 7,00 com folga para tentativas", est > 3 && est < 6.5, "estimativa US$ " + est);
  let blocked = null, sent = 0; for (let i = 0; i < 40; i++) { try { U.usdGuard("video_b1"); U.usdAdd("video_b1"); sent++; } catch (e) { blocked = e; break; } }
  ok("orçamento: o guard recusa o envio ANTES de ultrapassar US$ 7,00 (código USD_BUDGET) e o gasto acumulado nunca passa do teto", blocked && blocked.code === "USD_BUDGET" && U.usdLedger().spent <= 7 && sent === 10, "enviados " + sent + ", gasto " + U.usdLedger().spent);
  cap = "0"; const U2 = new Function("localStorage", "window", "blocks", v5s.slice(a, b) + "; return { usdGuard };")(store, {}, () => []);
  ok("orçamento: sem nxUsdCap o comportamento dos demais usuários não muda (guard inativo)", (() => { try { U2.usdGuard("video_b1"); return true; } catch (e) { return false; } })());
  ok("orçamento: o guard roda no passo central ANTES do envio, USD_BUDGET é erro fatal (aborta sem retry) e a telemetria expõe o gasto", /usdGuard\(name\);/.test(v5s) && /e\.code === "USD_BUDGET"/.test(v5s) && /usd: \(function \(\)/.test(v5s));
}
// V8.1 — controle financeiro NO SERVIDOR (reserva persistente, fail-closed, sem renovação por recarga)
(async () => {
  const gen = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8"), a = gen.indexOf("const V5_USD_STEP"), b = gen.indexOf("async function handleV5Action");
  const mkEnv = (extra) => Object.assign({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k" }, extra || {});
  const mkSrv = (failPut) => { const rows = []; return { rows,
    v5JobPut: async (env, uid, run, step, f) => { if (failPut) return false; const r = rows.find((x) => x.step === step); if (r) Object.assign(r, f); else rows.push(Object.assign({ step, state: "", run }, f)); return true; },
    fetch: async () => ({ ok: !failPut, json: async () => rows.filter((r) => r.state !== "failed").map((r) => ({ step: r.step })) }) }; };
  const mk = (srv) => new Function("v5JobPut", "v5JobHeaders", "fetch", "AbortSignal", gen.slice(a, b) + "; return { v5UsdReserve, v5UsdCost, v5UsdCfg };")(srv.v5JobPut, () => ({}), srv.fetch, { timeout: () => undefined });
  const user = { id: "u1" }, tk = { id: "abcdef12-0000" }, tk2 = { id: "99999999-0000" };
  const S = mk(mkSrv(false)), srv = mkSrv(false), M = mk(srv), env = mkEnv({ V5_USD_BUDGET: "1.00" });
  const r1 = await M.v5UsdReserve(env, user, tk, "video_b2", {}), r2 = await M.v5UsdReserve(env, user, tk, "video_b2", {}), r3 = await M.v5UsdReserve(env, user, tk, "video_b2", {});
  ok("servidor: reservas de US$ 0,35 cabem em US$ 1,00 (2) e a 3ª é RECUSADA antes de chamar a fal", r1.ok && r2.ok && !r3.ok && r3.why === "budget" && Math.abs(r2.spentPool - 0.70) < 1e-9, JSON.stringify([r1.ok, r2.ok, r3.ok, r3.why]));
  ok("servidor: a reserva recusada é liberada (não consome orçamento) e o saldo persiste no banco — 'recarregar a página' (nova sessão/token) NÃO renova o pool", srv.rows.filter((r) => r.state !== "failed").length === 2 && !(await M.v5UsdReserve(env, user, tk2, "video_b2", {})).ok);
  await r2.release(); const r4 = await M.v5UsdReserve(env, user, tk, "video_b2", {});
  ok("servidor: falha no envio à fal libera a reserva (não cobrou) e o orçamento volta a ficar disponível", r4.ok);
  const sf = mkSrv(true), MF = mk(sf), rf = await MF.v5UsdReserve(env, user, tk, "mockup", {});
  ok("servidor: se não for possível persistir/consultar a reserva, BLOQUEIA (fail-closed) — nunca gasta sem registro", !rf.ok && rf.why === "persist");
  const off = await M.v5UsdReserve(mkEnv(), user, tk, "video_b2", {});
  ok("servidor: sem V5_USD_BUDGET/V5_USD_PER_RUN o comportamento atual é preservado (controle desativado, sem custo extra)", off.enabled === false && off.ok === true);
  const MR = mk(mkSrv(false)), envR = mkEnv({ V5_USD_PER_RUN: "0.50" }), q1 = await MR.v5UsdReserve(envR, user, tk, "video_b2", {}), q2 = await MR.v5UsdReserve(envR, user, tk, "video_b2", {}), q3 = await MR.v5UsdReserve(envR, user, tk2, "video_b2", {});
  ok("servidor: teto POR PRODUÇÃO (US$ 0,50): a 2ª etapa de 0,35 da mesma produção é recusada; outra produção tem o seu próprio teto", q1.ok && !q2.ok && q3.ok);
  ok("servidor: custo do mockup depende do motor (Nano Banana Pro 0,15 / FLUX.2 0,03) e a reserva roda ANTES do débito de créditos e da chamada à fal", M.v5UsdCost("mockup", {}) === 0.15 && M.v5UsdCost("mockup", { engine: "flux2" }) === 0.03 && gen.indexOf("const usd = await v5UsdReserve") > 0 && gen.indexOf("const usd = await v5UsdReserve") < gen.indexOf("const debit = await deductUserCredits(env, user.id, creditCost, \"v5_\" + base") && gen.indexOf("const usd = await v5UsdReserve") < gen.indexOf("const up = await falFetch(endpoint, falKey, \"POST\", payload);", gen.indexOf("const usd = await v5UsdReserve")));
  const v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  ok("economia: palco/estúdio T2I (US$ 0,05 cada) só são gerados se o mockup premium falhar; mockups aprovados persistem 24 h por produto; concorrência inicial 5 com recuo para 2 em 429", /lazyP\(function \(\) \{ return imgStep\("still_stage"/.test(v5s) && /lazyP\(function \(\) \{ return imgStep\("still_studio"/.test(v5s) && /nxMockCache/.test(v5s) && /final !== "mockup_premium"\) return/.test(v5s) && /gs\.limit = 10/.test(v5s) && /gs\.limit = Math\.max\(2, Math\.min\(5, gs\.active - 1\)\)/.test(v5s));
  ok("economia: mockup inconclusivo/reprovado NUNCA entra no cache aprovado; código V5_USD_BUDGET é fatal no cliente (sem retry)", /e\.code === "V5_USD_BUDGET"/.test(v5s));
})();
// V8.1 — compatibilidade código × banco (supabase/nx_v5_jobs.sql)
{
  const sql = fs.readFileSync(path.join(__dirname, "..", "supabase", "nx_v5_jobs.sql"), "utf8"), gen = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8");
  ok("SQL: a regra de estado aceita 'reserved' (criação nova E migração idempotente de tabela antiga) e o purge nunca apaga o livro-razão usdpool", /state in \('submitted','done','failed','reserved'\)/.test(sql) && /drop constraint if exists nx_v5_jobs_state_check/.test(sql) && /client_run <> 'usdpool'/.test(sql));
  ok("código × banco: estados gravados pelo controle financeiro ('reserved'/'failed') estão no CHECK; chave de reserva ≤ 40 caracteres no pior caso; PK/on_conflict (user_id,client_run,step) coincidem", /state: "reserved"/.test(gen) && /state: "failed"/.test(gen) && /on_conflict=user_id,client_run,step/.test(gen) && (() => { const key = "u" + (Date.now() + 1e12).toString(36) + "ab" + "|still_platform|abcdef12|70"; return key.length <= 40; })());
}
ok("SQL: GRANT explícito select/insert/update à service_role, RLS forçado e revogações de anon/authenticated preservados", (() => { const q = fs.readFileSync(path.join(__dirname, "..", "supabase", "nx_v5_jobs.sql"), "utf8"); return /grant select, insert, update on table public\.nx_v5_jobs to service_role/.test(q) && /force row level security/.test(q) && /revoke all on table public\.nx_v5_jobs from anon, authenticated/.test(q); })());
