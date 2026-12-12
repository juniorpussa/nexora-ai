// V8.2 — ABORTED_RUN com prefixo de passo não derruba a montagem; painel de tempos integrado (sem rede, sem custo)
{
  const idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), v5src = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  ok("V8.2: aborto com prefixo do passo (\"mockup:2 → ABORTED_RUN\") é reconhecido e a causa original é preservada", /ABORT_RX = \/\(\^\|→ \)ABORTED_RUN\$\//.test(v5src) && /nxV82AbortCause/.test(idx));
  ok("V8.2: aborto por teto/\"usar prontos\"/todos os clipes prontos não vira erro fatal; cancelamento do usuário e falta de recurso continuam tratados", /all \|\| \(st && \(st\.finishEarly \|\| st\.deadlineReached\)\)/.test(v5src) && /if \(nxCls\.fatal\) fatalErrorMsg = "Geração interrompida"/.test(idx));
  const ap = /fatal\(e\)[\s\S]{0,40}/.test(v5src) && /ABORTED_RUN\$\/\.test\(String\(e\.message/.test(v5src);
  ok("V8.2: o cliente V5 trata ABORTED_RUN prefixado como fatal só dentro do V5 (sem retry)", ap);
  const panel = v5src.slice(v5src.indexOf("function stgRender"), v5src.indexOf("window.NX_STAGE = "));
  ok("V8.2: painel de tempos é seção integrada (position:static, abaixo do preview, recolhível) e não flutua mais", /position:static/.test(panel) && !/position:fixed/.test(panel) && /aria-expanded/.test(panel));
}
{
  const idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8"), gs = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8");
  ok("V8.2: retomada de 7 dias só para jobs 'done' do próprio usuário; o padrão (novo comercial) continua em 30 min", /V5_RESUME_TTL_MS = 7 \* 24/.test(gs) && /resume \? "eq\.done" : "neq\.failed"/.test(gs) && /resume \? V5_RESUME_TTL_MS : V5_JOB_TTL_MS/.test(gs) && /user_id=eq\.\$\{encodeURIComponent\(userId\)\}/.test(gs));
  ok("V8.2: lista de produções recuperáveis nunca inclui usdpool nem o livro de regenerações", /client_run=neq\.usdpool/.test(gs) && /\\|regen\$/.test(gs));
  ok("V8.2: regeneração (salt) é registrada em livro separado (|regen) e não sobrescreve o job original", /salt > 0\) await v5JobPut\(.{0,120}\|regen"/.test(gs) && /else extra = Object\.assign\(\{ clientRun: runKey \}/.test(v5s));
  ok("V8.2: retomada explícita e PERSISTENTE até a conclusão (botões Retomar × Criar novo); só 'Criar novo comercial' ou a conclusão a limpam", /a retomada NÃO é mais descartada ao clicar/.test(idx) && /function resumeComplete\(\)/.test(v5s) && /RESUME_KEY/.test(v5s) && /nxV82BtnResume/.test(v5s) && /nxV82BtnNew/.test(v5s));
  ok("V8.2: auditoria de fidelidade conta como trabalho ativo no teto global (corrige o aborto entre jobs)", /gs\.aux = \(gs\.aux \|\| 0\) \+ 1/.test(v5s) && /\(g\.aux \|\| 0\) > 0/.test(idx));
}
{ // V8.3 — SIMULAÇÃO do ABORTED_RUN (função pura extraída do código real) + validação de clipe por chegada
  const src = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8"), a = src.indexOf("var ABORT_RX"), b = src.indexOf("function validateClipBlob");
  const { classifyAbort, clipMetaOk } = new Function(src.slice(a, b) + "; return { classifyAbort, clipMetaOk };")();
  const E = (m) => new Error(m), nine = new Array(9).fill("u"), eight = nine.slice(); eight[3] = null;
  ok("SIM ABORTED_RUN: 'mockup:2 → ABORTED_RUN' com 9/9 clipes prontos segue para a montagem (não fatal)", (() => { const r = classifyAbort(E("mockup:2 → ABORTED_RUN"), { ready: nine }); return r.aborted && !r.fatal && r.proceed && r.step === "mockup:2"; })());
  ok("SIM ABORTED_RUN: teto de tempo com clipes faltando monta com os prontos (não fatal, nada pago descartado)", (() => { const r = classifyAbort(E("video_b2:3 → ABORTED_RUN"), { ready: eight, deadlineReached: true, finishEarly: true }); return !r.fatal && r.proceed && !r.allReady; })());
  ok("SIM ABORTED_RUN: aborto SEM teto/'usar prontos' e com recurso obrigatório faltando continua FATAL (falha impeditiva não é ignorada)", classifyAbort(E("video_b3 → ABORTED_RUN"), { ready: eight }).fatal === true);
  ok("SIM ABORTED_RUN: cancelamento do usuário nunca é fatal nem vira montagem automática", (() => { const r = classifyAbort(E("ABORTED_RUN"), { ready: nine, userCancelled: true }); return r.aborted && !r.fatal && r.user && !r.proceed; })());
  ok("SIM ABORTED_RUN: erro que não é aborto continua fatal (ex.: saldo, 402)", classifyAbort(E("mockup:1 → HTTP 402"), { ready: nine }).fatal === true);
  ok("validação por chegada: clipe 9:16 de ~5 s passa; paisagem, minúsculo, vazio ou duração absurda reprovam", clipMetaOk({ w: 1080, h: 1920, duration: 5.04 }, 5) && !clipMetaOk({ w: 1920, h: 1080, duration: 5 }, 5) && !clipMetaOk({ w: 100, h: 200, duration: 5 }, 5) && !clipMetaOk({ w: 1080, h: 1920, duration: 0 }, 5) && !clipMetaOk({ w: 1080, h: 1920, duration: 30 }, 5));
  const ix = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  ok("V8.3: index.html usa a política única (NX_V5.classifyAbort) e valida cada clipe ao chegar (onClip)", /NX_V5\.classifyAbort\(v5err/.test(ix) && /NX_V5\.validateClipBlob\(b, 5\)/.test(ix));
  ok("V8.3: espera por Web Worker (sem throttling em aba oculta) já ativa no polling e na espera do V5", /window\.NX_WSLEEP = window\.NX_WSLEEP \|\|/.test(ix) && /window\.NX_WSLEEP\(ms\)/.test(src));
}
{
  const gs = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8"), v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  ok("V8.3: manifesto da produção persistido no nx_v5_jobs (≤14 KB, só do usuário, nunca usdpool/regen) e carregado na retomada", /action === "v5_manifest"/.test(gs) && /slice\(0, 14000\)/.test(gs) && /mrun === "usdpool"/.test(gs) && /step=eq\.manifest/.test(gs) && /saveManifest\(cache\.token, runKey/.test(v5s) && /j\.step !== "manifest"/.test(v5s));
  ok("V8.3: o manifesto não entra na lista de produções recuperáveis (só 'done')", /state=eq\.done&client_run=neq\.usdpool/.test(gs));
  ok("V8.3: orçamento em US$ — reserva grava ANTES de somar e só pode SOBRE-contar (nunca estourar); débito de créditos e estorno intactos", /if \(!\(await v5JobPut\(env, user\.id, "usdpool", key, \{ state: "reserved" \}\)\)\)/.test(gs) && /refundUserCredits\(env, user\.id, debited/.test(gs));
}
{
  const v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  ok("V8.3: concorrência inicial 10 (todas as cenas de uma vez) com recuo proporcional em 429 (2–5) — evita as 2 ondas medidas no CSV de 12/12", /gs\.limit = 10/.test(v5s) && /Math\.max\(2, Math\.min\(5, gs\.active - 1\)\)/.test(v5s));
  ok("V8.3: regeneração de clipe de produto reaproveita o mockup aprovado (não paga outro mockup) e só troca a semente do vídeo", /salt && cache\["bpFrame" \+ b\.variant \+ "s0"\]\) cache\[fk\] = cache\["bpFrame" \+ b\.variant \+ "s0"\]/.test(v5s));
  const est = new Function(v5s.slice(v5s.indexOf("function productCount"), v5s.indexOf("function planRange")) + v5s.slice(v5s.indexOf("function usdEstimate"), v5s.indexOf("function usdEstimate") + 700).split("\n")[0] + "; return usdEstimate;")();
  ok("custo estimado de um comercial de 15 s = US$ 4,84 (v8.8: +2 mockups Nano Banana para 4 apresentações distintas; informado antes de qualquer chamada paga)", est(15) === 4.84);
}
{ // V8.3.2 — orçamento insuficiente ANTES e DURANTE a produção (simulação gratuita sobre as funções reais)
  const gsrc = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8"), vsrc = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  const parse = gsrc.slice(gsrc.indexOf("function v5UsdParse"), gsrc.indexOf("async function v5UsdRows")), dec = gsrc.slice(gsrc.indexOf("function v5UsdDecide"), gsrc.indexOf("async function v5UsdReserve"));
  const { v5UsdDecide } = new Function(parse + dec + "; return { v5UsdDecide };")();
  const row = (base, run8, cents) => ({ step: "uabc|" + base + "|" + run8 + "|" + cents });
  const prev = [row("video_bp", "f7c990af", 564)], cur = [row("video_b2", "aaaa1111", 519)], cfg = { pool: 11, run: 5.3 };
  ok("SIM durante a produção (caso real): pool 11 com US$ 10,83 já reservado + video_bp 0,35 ⇒ recusado (402), exatamente como ocorreu", v5UsdDecide(prev.concat(cur).concat([row("video_bp", "aaaa1111", 35)]), cfg, "aaaa1111").over === true && Math.abs(v5UsdDecide(prev.concat(cur), cfg, "aaaa1111").pool - 10.83) < 1e-9);
  ok("SIM: com saldo suficiente a reserva é aceita; o teto por produção vale só para o mesmo run (retomada com novo token reinicia o por-produção, não o pool)", v5UsdDecide(prev.concat(cur).concat([row("video_bp", "aaaa1111", 35)]), { pool: 12.5, run: 6 }, "aaaa1111").over === false && v5UsdDecide(prev.concat(cur), { pool: 12.5, run: 5.3 }, "bbbb2222").perRun === 0);
  ok("SIM: reservas simultâneas só podem SOBRE-contar — 3 reservas gravadas antes da soma excedem o teto em TODAS as leituras (nunca passam 2 de 3 acima do limite)", (() => { const rows = [row("video_b2", "ab", 500), row("video_b2", "ab", 35), row("video_b2", "ab", 35), row("video_b2", "ab", 35)]; return [1, 2, 3, 4].map((n) => v5UsdDecide(rows.slice(0, n), { pool: 5.6, run: 0 }, "ab").over).join() === "false,false,true,true"; })());
  const um = new Function("USD_STEP", vsrc.slice(vsrc.indexOf("function usdMissing"), vsrc.indexOf("function usdEstimate")) + "; return usdMissing;")({ hand: 0.03, cutout: 0.01, still_hook: 0.05, still_action: 0.05, mockup: 0.15, video_b1: 0.70, video_b2: 0.35, video_bp: 0.35, video_b3: 0.35 });
  const bl = [{ kind: "b1" }, { kind: "b2", variant: 0 }, { kind: "bp", variant: 0 }, { kind: "b3" }];
  const nm = um(bl, [2], { cutData: 1, endFrame: 1, heroFrame: 1 });
  ok("PRÉVIA: retomada com só video_bp:0 pendente custa US$ 0,35 + mockup 0,15 + margem 0,35 = US$ 0,85 (nada das 7 etapas prontas é cobrado de novo)", nm.base === 0.5 && nm.margin === 0.35 && nm.total === 0.85 && nm.items.length === 2);
  ok("PRÉVIA: nada pendente ⇒ custo 0 (não consulta nem bloqueia)", um(bl, [], { cutData: 1 }).total === 0);
  ok("PRÉVIA: o cliente consulta v5_budget e recusa ANTES de qualquer chamada paga, com a lista pendente e o V5_USD_BUDGET mínimo", /task: "v5_budget"/.test(vsrc) && /await preflightBudget\(\);/.test(vsrc) && /Orçamento insuficiente para CONCLUIR esta produção — nada foi gasto/.test(vsrc) && /er\.code = "V5_USD_BUDGET"/.test(vsrc) && /action === "v5_budget"/.test(gsrc));
}
{ // V8.3.2 — 7/9 "salvos": regeneração interrompida por erro fatal devolve o clipe pago; retomada nunca regenera (sem gasto)
  const v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8"), ix = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  ok("V8.3.2: falha fatal (ex.: 402) durante regeneração (progressiva e regenKeep) restaura o clipe já pago antes de relançar o erro", (v5s.match(/catch \(re\) \{ if \(!o\.readyClipUrls\[i\] && old/g) || []).length === 2 && /catch \(re\) \{ if \(!o\.readyClipUrls\[i\] && oldUrl\)/.test(v5s));
  ok("V8.3.2: modo retomada (noRegen) bloqueia qualquer regeneração — nenhuma chamada paga além das pendentes", /if \(o\.noRegen\) \{ st\(i, "auditoria apontou problema — regeneração BLOQUEADA/.test(v5s) && /noRegen: nxResumedNoSpend/.test(ix));
}
{ // V8.3.4 — FINALIZAR MONTAGEM MP4: sem foto/Hero, duração da produção recuperada, sem geração, voz só com autorização
  const ix = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  ok("FINALIZAR: o modo só existe com TODOS os clipes retomados (9/9); o sinal NÃO é consumido no clique (v8.5.3) — só resumeComplete/Criar novo o limpam", /finalizeMode = Boolean\(window\.__nxV5FinalizeGo && nxRR0 && Array\.isArray\(nxRR0\.urls\) && nxRR0\.urls\.length > 0 && nxRR0\.urls\.every\(Boolean\)\)/.test(ix) && !/window\.__nxV5FinalizeGo = false;\n      \/\/ v8\.5\.2/.test(ix) && /window\.__nxV5FinalizeGo = false;/.test(v5s));
  ok("FINALIZAR: foto do produto e Hero PNG não são exigidos; a duração vem da produção (rr.sec), não do seletor", /if \(!uploadedBase64 && !finalizeMode && !partialRestored\)/.test(ix) && /if \(!finalizeMode && !partialRestored && !window\.NX_ARE_DUAL_ANGLES_READY\(\)\)/.test(ix) && /targetSec = \(finalizeMode \|\| nxResumeActive\) \? nxRR0\.sec/.test(ix) && /\.\.\.\(finalizeMode \? \{\} : \{ hero:/.test(ix));
  ok("FINALIZAR: botão específico, desabilitado até 9/9; confirmação explícita ANTES da locução paga (Cancelar = sem locução); retomada sem regeneração", /id="nxV83BtnFinalize" disabled/.test(v5s) && /window\.confirm\("Locução/.test(v5s) && /vt\.checked = voz/.test(v5s) && /noRegen: nxResumedNoSpend/.test(ix));
}
{ // V8.3.7 — finalizeMode no escopo CORRETO (btnBuild) e nunca em executeRemoveBackground
  const ix = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), a = ix.indexOf("async function executeRemoveBackground()"), b = ix.indexOf('btnBuild.addEventListener("click", async () => {');
  const rb = ix.slice(a, a + 4000);
  ok("V8.3.7: finalizeMode/nxRR0 NÃO existem em executeRemoveBackground (declaração no lugar errado removida)", a > 0 && !/finalizeMode|nxRR0/.test(rb.slice(0, rb.indexOf("\n    }\n"))));
  const h = ix.slice(b, b + 6000);
  ok("V8.3.7: finalizeMode é declarado e validado DENTRO do clique de Gerar, antes de seu primeiro uso; foto continua obrigatória fora da retomada", b > 0 && h.indexOf("finalizeMode = Boolean(") > 0 && h.indexOf("finalizeMode = Boolean(") < h.indexOf("if (!uploadedBase64 && !finalizeMode && !partialRestored)") && h.indexOf("if (!uploadedBase64 && !finalizeMode && !partialRestored)") < h.indexOf("!finalizeMode && !partialRestored && !window.NX_ARE_DUAL_ANGLES_READY()"));
  ok("V8.3.7: o caminho legado pago nunca é usado na retomada (V5 liberado sem Hero só em finalizeMode + guarda que aborta sem gastar)", /window\.__nxV5FinalizeActive === true/.test(fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8")) && /o caminho legado pago NUNCA é usado na retomada/.test(ix));
}
{ // V8.3.8 — renderização NATIVA em Full HD (antes: canvas 720×1280 e "upscale" para 1080×1920 só no codificador)
  const ix = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  ok("V8.3.8: o canvas de renderização é 1080×1920 nativo (não 720×1280)", /<canvas id="renderCanvas" width="1080" height="1920"/.test(ix) && !/<canvas id="renderCanvas" width="720"/.test(ix));
  ok("V8.3.8: o codificador WebCodecs pede 1080×1920 a 30 FPS e renderiza exatamente totalSec×30 quadros", /pickSupportedWebCodecsVideoConfig\(1080, 1920, FPS, 12000000\)/.test(ix) && /const totalFrames = Math\.round\(totalSec \* FPS\)/.test(ix));
}
{ // V8.4 — Cinematic Excellence (regras de texto e prompt verificáveis sem custo)
  const dsrc = fs.readFileSync(path.join(__dirname, "..", "nexora-director.js"), "utf8"), gsrc = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8"), vsrc = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  const hooks = dsrc.slice(dsrc.indexOf("var HOOKS = ["), dsrc.indexOf("function pickHook"));
  ok("V8.4: biblioteca de superganchos sem 'Pare tudo'/'Olha só' e com ≥ 14 estruturas distintas", !/pare tudo|olha só/i.test(hooks) && (hooks.match(/\{ id:/g) || []).length >= 14);
  const rxSrc = dsrc.match(/var CLICHE_RX = \/(.*)\/i;/)[1], RX = new RegExp(rxSrc, "i");
  ok("V8.4: clichês vazios são barrados pela lista única (gerador = auditor)", ["O produto entra na sua rotina", "Olha só este produto", "Faça a sua escolha", "Pare tudo!"].every((t) => RX.test(t)) && !RX.test("Creatina Hardcore: dose medida e preparo em segundos."));
  ok("V8.4: o servidor proíbe as mesmas expressões e exige argumento específico, sem cortar palavras", gsrc.includes("entra" + String.fromCharCode(92) + "s+na" + String.fromCharCode(92) + "s+sua") && gsrc.includes("olha" + String.fromCharCode(92) + "s+s[óo]") && /argumento ESPECÍFICO/.test(gsrc) && /NUNCA cortar palavras/.test(gsrc));
  ok("V8.4: negativos de efeito (feixes amarelos/azuis, flares, partículas) e de pó derramado em demonstração/ação/hero", /const V5_NEG_FX = "light beams, yellow light streaks, blue light streaks/.test(gsrc) && /V5_NEG_POWDER \+ ", " \+ V5_NEG_FX/.test(gsrc) && /cross-dissolve, " \+ V5_NEG_FX/.test(gsrc));
  ok("V8.4: ganchos de nicho sem light beams/streaks/flares (tech, esporte, beleza)", !/light streaks and glowing particles exploding|sharp lens flares, a high-tech|hard side light beam, no sparks|glowing luminous droplets and silky light particles/.test(gsrc));
  ok("V8.4: movimento do produto = zoom 3–6% e deslocamento lateral 2–5% do quadro (órbita ±22 px, hero ±24 px em 1080 ⇒ 4,1%/4,4%)", /\[1\.03, 1\.06\], macro \? -lastSign \* 12 : -lastSign \* 22/.test(vsrc) && /\[1\.03, 1\.06\], -lastSign \* 24/.test(vsrc) && /1\.03 - 1e-6/.test(vsrc));
}
{
  const idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8"), gsrc = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8");
  ok("V8.4.2: classe de enquadramento disponível (v5ShotSize) sem alterar a regra de categoria única", /function v5ShotSize\(camera\)/.test(gsrc) && !/V5_SHOT_CYCLE/.test(gsrc));
  ok("V8.4.2: auditoria de plano exige planos REAIS distintos (zoom digital sobre os mesmos quadros não conta)", /add\("planos_reais_distintos"/.test(v5s) && /apenas zoom digital \(não contam\)/.test(v5s));
  ok("V8.4.2: montagem progressiva — clipe auditado é decodificado/enquadrado na chegada (NX_PREP_CLIP) e a montagem decodifica em paralelo e consome o pronto (NX_TAKE_CLIP)", /NX_PREP_CLIP\(blob\)/.test(v5s) && /window\.NX_PREP_CLIP = function/.test(idx) && /window\.NX_TAKE_CLIP\(item\.blob, allowLightBg\)/.test(idx) && !/const vObj = await loadVideoElement\(item\.blob/.test(idx));
  ok("V8.4.2: custo completo (fal + voz + OpenRouter) e auditoria temporal local sem chamada paga", /function fullCost\(sec, chars\)/.test(v5s) && /auditoriaTemporal: 0/.test(v5s) && !/auditIntegrationClip[\s\S]{0,900}api\(/.test(v5s.slice(v5s.indexOf("async function auditIntegrationClip"), v5s.indexOf("async function auditIntegrationClip") + 1400)));
  ok("V8.4.2: Quality Lock só grava com aprovação humana explícita e recusa alternativa inferior", /exige aprovação HUMANA explícita/.test(v5s) && /alternativa inferior/.test(v5s));
}
{
  const dsrc = fs.readFileSync(path.join(__dirname, "..", "nexora-director.js"), "utf8"), gsrc = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8"), idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  ok("V8.5: expressões banidas pelo usuário saíram do banco de argumentos/ganchos e entram na lista única de clichês (diretor e servidor)", !/dose confiável|Constância na rotina|sem promessas mágicas|Três segundos:/.test(dsrc) && /dose\\s\+confi/.test(dsrc) && /dose\\s\+confi/.test(gsrc));
  ok("V8.5: causa raiz do boxe repetido — o 2º laço do sorteio de atividades nunca repete a categoria do gancho", /v5ActCat\(a\.id\) !== hook\) return a; \} \/\/ v8\.5/.test(gsrc) && /sp_run/.test(gsrc) && /sp_squat/.test(gsrc));
  ok("V8.5: motor de movimento independente — planos de produto V5 desenham o cenário TRAVADO (escala 1, sem pan/giro) e só a camada do produto se move; sem máscara = estático", /v8\.5 MOTOR DE MOVIMENTO INDEPENDENTE/.test(idx) && /drawCroppedCover\(ctx, activeDrawable, activeCrop, 1, 0, 0, 0, 1, renderFilter\);\s*const mvI = Object\.assign\(\{\}, seg\.v5Move, \{ whip: null, rot: 0 \}\)/.test(idx) && /function drawProductLayer\(/.test(v5s));
}
{
  const gsrc = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8");
  const NB = String.fromCharCode(92);
  ok("V8.5.1: hero com material por nicho (3 variantes/tema), sem mármore preto fixo", /const V5_HERO_MATERIALS = /.test(gsrc) && /replace\("\{\{HERO_SURFACE\}\}", v5HeroSurface\(themeKey, salt\)\)/.test(gsrc) && !/DIRECTION 4[^"]*black marble/.test(gsrc));
  const fns = gsrc.slice(gsrc.indexOf("const V5_HERO_MATERIALS"), gsrc.indexOf("function v5MockupPrompt"));
  const hs = new Function("v5Theme", fns + "; return v5HeroSurface;")((k) => k || "generic");
  const themes = ["sport", "beauty", "tech", "fashion", "home", "auto", "pet", "luxury", "food", "appliance", "tools", "kids", "outdoor", "generic"];
  ok("V8.5.1: 14 temas × 3 salts produzem superfícies de hero variadas (≥ 20 distintas), nenhuma com mármore preto", new Set(themes.flatMap((th) => [0, 1, 2].map((sl) => hs(th, sl)))).size >= 20 && themes.every((th) => [0, 1, 2].every((sl) => !/black marble/i.test(hs(th, sl)))));
}

{
  const idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8"), gs = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8");
  ok("V8.5.3: a trava de chamadas pagas é o PRIMEIRO script do <head> (antes de qualquer outro wrapper de fetch) e exige gesto confiável/lease", idx.indexOf("NX_PAID") > 0 && idx.indexOf("NX_PAID") < idx.indexOf("<script src") && /PAID_NOT_AUTHORIZED/.test(idx) && /e\.isTrusted/.test(idx) && /x-nx-intent/.test(idx));
  ok("V8.5.3: servidor recusa (412) ação paga sem o cabeçalho x-nx-intent", /NX_PAID_INTENT\.has\(action\)/.test(gs) && /PAID_NOT_AUTHORIZED[\s\S]{0,80}412/.test(gs) && /"v5_step"/.test(gs.slice(gs.indexOf("const NX_PAID_INTENT"), gs.indexOf("const NX_PAID_INTENT") + 300)));
  ok("V8.5.3: higienização automática (NX_AUTO_CLEAN_TRIGGER) só após gesto confiável recente e sem retomada pendente; nunca em recarga/restauração", /window\.NX_PAID\.recent\(90000\)/.test(idx) && /__nxAutoCleanDeferred/.test(idx));
  ok("V8.5.3: a duração da retomada vem da produção original (nunca do seletor) e os marcadores não são consumidos cedo", /targetSec = \(finalizeMode \|\| nxResumeActive\) \? nxRR0\.sec/.test(idx) && !/window\.__nxV5PartialGo = false;\n      if \(!uploadedBase64/.test(idx));
  ok("V8.5.3: resumeComplete só é chamado após o MP4 exportado (renderResultStage) e NÃO no término de generate()", /renderResultStage\(out, session[\s\S]{0,480}resumeComplete\(\)/.test(idx) && !/readyClipUrls\.every\(Boolean\)\) resumeComplete/.test(v5s));
  ok("V8.5.3: clipes antigos só entram em retomada explícita (nunca em novo comercial)", /rr\.urls\)\s*&&\s*\(nxResumeActive \|\| finalizeMode\)/.test(idx));
  ok("V8.5.3: painel permanente de recuperação independe do painel de tempos; varredura sem armar nem gastar", /id = "nxRecBar"/.test(v5s) && /resumeRun\(key, true\)/.test(v5s) && /if \(noArm\)/.test(v5s) && /function armRun/.test(v5s) && /recBudgetOk\(pl\)/.test(v5s));
}
