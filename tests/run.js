/* NEXORA.AI — testes locais de regressão (SEM créditos, SEM rede). Uso: node tests/run.js
 * Cobre: sincronia do whoosh (pico = quadro do corte), matemática quadro↔amostra, grade de batidas (BPM real da trilha aprovada),
 * diversidade de atividades (planejamento), coerência semântica da narração e ausência do fallback de foto animada.
 * NÃO cobre (exige navegador/GPU/APIs): zoom renderizado, MP4 exportado, auditoria de clipes reais, qualidade audiovisual. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
/* No Windows o working copy vem em CRLF (core.autocrlf); os testes extraem trechos de codigo por regex/indexOf assumindo LF. Normaliza so leituras de TEXTO (Buffers intactos). */
{ const _rf = fs.readFileSync; fs.readFileSync = function () { const r = _rf.apply(fs, arguments); return typeof r === "string" ? r.split("\r\n").join("\n") : r; }; }
const root = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0, skip = 0;
const ok = (name, cond, info) => { if (cond) { pass++; console.log("  ✔ " + name); } else { fail++; console.log("  ✘ " + name + (info ? " — " + info : "")); } };
const section = (t) => console.log("\n" + t);
const grab = (src, startRx, endRx) => { const a = src.search(startRx); if (a < 0) throw new Error("trecho não encontrado: " + startRx); const rest = src.slice(a); const b = rest.search(endRx); return b < 0 ? rest : rest.slice(0, b); };

const html = read("index.html"), v5 = read("nexora-v5-commercial.js"), gen = read("functions/api/generate.js");

section("1. Whoosh — pico perceptivo no quadro do corte (tolerância: 1 quadro = 33,33 ms)");
{
  // v5.10: a síntese do whoosh vive em NX_V5.audio (nexora-v5-commercial.js); index.html apenas delega
  const fnSrc = grab(v5, /  function auWhoosh\(/, /\n  function auSubDrop/).replace("function auWhoosh(", "function scheduleTvWhoosh(").replace(/\n\s*$/, "");
  const NX = grab(v5, /  var WH_DUR =/, /\n/);
  ok("index.html delega o whoosh a NX_V5.audio.whoosh", /function scheduleTvWhoosh[\s\S]{0,200}NX_V5\.audio\.whoosh/.test(html));
  const run = (kind, cutTime) => {
    const peaks = [];
    const mkParam = (tag) => ({ setValueAtTime() {}, exponentialRampToValueAtTime(v, t) { if (tag === "gain" && v > 0.01) peaks.push(t); }, linearRampToValueAtTime(v, t) { if (tag === "gain" && v > 0.01) peaks.push(t); } });
    const node = (tag) => ({ gain: mkParam(tag), frequency: mkParam("f"), pan: mkParam("p"), Q: {}, connect() {}, start() {}, stop() {} });
    const ctx = { createBufferSource: () => node("s"), createBiquadFilter: () => node("b"), createGain: () => node("gain"), createStereoPanner: () => node("pan") };
    new Function("window", NX + "\n" + fnSrc + "\nreturn scheduleTvWhoosh;")({})(ctx, {}, {}, cutTime, 1, 1, kind);
    return peaks;
  };
  for (let k = 0; k < 8; k++) {
    let worst = 0;
    [1.25, 2.5, 3.75, 6.1, 11.8].forEach((ct) => { const p = run(k, ct); const d = Math.min.apply(null, p.map((x) => Math.abs(x - ct))); worst = Math.max(worst, d); });
    ok("tipo " + k + " pico a " + (worst * 1000).toFixed(1) + " ms do corte", worst <= 1 / 30 + 1e-9, "desvio " + (worst * 1000).toFixed(1) + " ms");
  }
  ok("1 quadro = 1600 amostras a 48 kHz / 30 fps", 48000 / 30 === 1600);
  ok("corte no quadro 84 = amostra 134400", 84 * 1600 === 134400);
}

section("2. Grade de batidas — trilha aprovada track-008 (≈140 BPM)");
{
  const mp3 = path.join(root, "tracks", "track-008.mp3"), raw = path.join(require("os").tmpdir(), "nx_t8.raw");
  let can = fs.existsSync(mp3);
  if (can) { const r = cp.spawnSync("ffmpeg", ["-v", "error", "-y", "-i", mp3, "-ac", "1", "-ar", "22050", "-t", "40", "-f", "f32le", raw]); can = r.status === 0; }
  if (!can) { skip++; console.log("  ⚠ pulado (ffmpeg/trilha indisponível)"); }
  else {
    const m = v5.match(/function beatGrid[\s\S]*?\n  \}\n/)[0], bg = new Function(m + "; return beatGrid;")();
    const b = fs.readFileSync(raw), f = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    const r = bg({ getChannelData: () => f, sampleRate: 22050 }, 15);
    ok("BPM detectado " + r.bpm + " (esperado 140 ±3)", Math.abs(r.bpm - 140) <= 3);
    ok("confiança suficiente (" + r.confidence.toFixed(2) + " ≥ 1,6)", r.ok);
    ok("grade cobre os 15 s (" + r.beats.length + " batidas)", r.beats.length >= 30);
    try { fs.unlinkSync(raw); } catch (e) {}
  }
}

section("3. Diversidade de atividades — planejamento (antes de gastar créditos)");
{
  const src = grab(gen, /const V5_ACTIVITIES = \{/, /\/\/ V5\.2: pessoa diferente por cena/) + grab(gen, /function v5Theme\(/, /\n}\n/) + "\n}\n";
  const mod = new Function("const V5_THEMES = { sport: 1, beauty: 1, tech: 1, fashion: 1, home: 1, auto: 1, pet: 1, generic: 1 };\n" + src + "; return { V5_ACTIVITIES, v5PickActivity, v5ValidateActivityPlan, v5ActCat };");
  let M; try { M = mod(); } catch (e) { M = null; console.log("  (extração falhou: " + e.message + ")"); }
  ok("extração do planejador", !!M);
  if (M) {
    const bad = M.v5ValidateActivityPlan("sport", ["sp_boxing", "sp_boxing", "sp_boxing"]);
    ok("3 cenas de boxe => REPROVADO", !bad.ok);
    const bad2 = M.v5ValidateActivityPlan("sport", ["sp_deadlift", "sp_kettlebell"]);
    ok("2 cenas de força (categoria igual) => REPROVADO", !bad2.ok);
    const good = M.v5ValidateActivityPlan("sport", ["sp_deadlift", "sp_ropes", "sp_cycling", "sp_stretch"]);
    ok("força + condicionamento + cardio + mobilidade => elegível", good.ok);
    [10, 15, 20].forEach((sec) => {
      const n = sec <= 12 ? 3 : sec <= 17 ? 4 : sec <= 24 ? 4 : 7, demo = Math.floor(n / 2), ids = [];
      for (let i = 0; i < n; i++) { if (i === demo) continue; ids.push(M.v5PickActivity("sport", i, 0, []).id); } // concorrência: avoid vazio em todas as cenas
      const v = M.v5ValidateActivityPlan("sport", ids);
      ok(sec + "s: atividades escolhidas em paralelo sem repetir categoria [" + ids.join(",") + "]", v.ok, JSON.stringify(v.bad));
    });
  }
}

section("4. Narração — coerência semântica produto × argumento");
{
  const m = v5.match(/var SEM_SIG = \{[\s\S]*?function sanitizeScript[\s\S]*?\n  \}\n/);
  ok("módulo semântico localizado", !!m);
  if (m) {
    const lib = new Function(m[0] + "; return { semanticIssues, sanitizeScript };")();
    const rej = (prod, line) => lib.semanticIssues("Abertura forte. " + line + " Toque na sacolinha e garanta a sua!", prod).issues.length > 0;
    ok("creatina + 'acabamento firme' => rejeita", rej("Creatina Hardcore Integralmedica 300g", "Acabamento firme que faz diferença."));
    ok("relógio + 'ganho de massa muscular' => rejeita", rej("Relógio masculino analógico pulseira de aço", "Ideal para ganho de massa muscular."));
    ok("perfume + 'impermeabilidade garantida' => rejeita", rej("Perfume Floral 100ml", "Impermeabilidade garantida o dia todo."));
    ok("eletrônico + 'potência' sem constar no anúncio => rejeita", rej("Caixa de som bluetooth portátil", "Com muita potência para sua festa."));
    ok("creatina + frase coerente => aprova", !rej("Creatina Hardcore Integralmedica 300g", "Creatina monohidratada para sua rotina de treinos."));
    ok("eletrônico + potência QUE consta no anúncio => aprova", !rej("Caixa de som bluetooth 20W potência real", "Som com potência para o seu dia."));
    const sz = lib.sanitizeScript("Treino sério começa aqui! Acabamento firme que faz diferença. Conheça a Creatina Hardcore. Toque na sacolinha e garanta a sua!", "Creatina Hardcore Integralmedica");
    ok("sanitização remove só a frase ruim e preserva a CTA", !/acabamento/i.test(sz.text) && /sacolinha/i.test(sz.text) && /Hardcore/.test(sz.text), sz.text);
  }
}

section("5. Regras travadas");
ok("fallback de foto animada removido (safeMotionClip/useSafe)", !/safeMotionClip|useSafe/.test(v5));
ok("chave de cache interna preservada (V5.5.2)", /var VERSION = "V5\.5\.2"/.test(v5));
ok("exportação valida 'ftyp' no MP4 final", /!== "ftyp"\) throw new Error\("Exportação inválida/.test(html));
ok("CTA de 2 linhas na faixa de legenda (hold)", /activeBlock\.hold\) \{ \/\/ v7\.8: CTA com o MESMO tamanho/.test(html));
ok("legenda a 65% da altura no modo V5", /\? 0\.65 : 0\.725/.test(html));
ok("trilha aprovada track-008 / 140 BPM registrada", /id: "track-008"[^}]*bpm: 140/.test(v5));

section("6. Plano cinematográfico estruturado + quality gate pré-geração (carrega o motor real em sandbox)");
{
  const vm = require("vm");
  const el = () => ({ style: {}, dataset: {}, appendChild() {}, addEventListener() {}, querySelector: () => el(), insertBefore() {}, setAttribute() {}, value: "" });
  const win = { localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, addEventListener() {} };
  const doc = { readyState: "complete", getElementById: () => null, createElement: () => el(), body: el(), addEventListener() {}, querySelector: () => null };
  win.window = win; win.document = doc;
  const ctx = vm.createContext(Object.assign(win, { document: doc, console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Object, Array, String, Number, Promise, URL, Uint8Array, Float32Array, Error, RegExp, Event: function () {}, navigator: {} }));
  let V = null; try { vm.runInContext(v5, ctx); V = ctx.NX_V5; } catch (e) { console.log("  (sandbox falhou: " + e.message + ")"); }
  ok("motor V5 carregado em sandbox", !!V);
  if (V) {
    [10, 15, 20, 30].forEach((sec) => {
      const P = V.planoCinematografico(sec), tot = sec * 30;
      let gaps = 0, sum = 0; P.planos.forEach((p, i) => { if (i && p.quadros[0] !== P.planos[i - 1].quadros[1] + 1) gaps++; sum += p.quadros[1] - p.quadros[0] + 1; });
      ok(sec + "s: " + P.planos.length + " planos cobrem exatamente " + tot + " quadros, sem lacunas", sum === tot && gaps === 0 && P.planos[0].quadros[0] === 0, "soma " + sum + " lacunas " + gaps);
      ok(sec + "s: todo plano tem whoosh com impacto no quadro do corte e movimento planejado", P.planos.every((p) => p.whoosh.impactoMs === p.whoosh.corteMs && p.whoosh.inicioMs <= p.whoosh.impactoMs && (p.camera.escalaFinal !== p.camera.escalaInicial || p.camera.deslocamentoPx1080 || p.camera.punch || p.camera.whipPan)));
      const g = V.gatePreGeracao(sec, { hero: true, nome: "Creatina Hardcore Integralmedica" });
      ok(sec + "s: gate pré-geração aprova o plano padrão", g.ok, JSON.stringify(g.bloqueios));
    });
    const P15 = V.planoCinematografico(15);
    ok("15s: Hero final começa no quadro 354 (3,2 s finais) e é 'hero_final'", P15.planos[P15.planos.length - 1].quadros[0] === 354 && P15.planos[P15.planos.length - 1].tipoCena === "hero_final");
    ok("15s: 12–16 planos e EXATAMENTE 9 cenas independentes (clipes distintos; microcortes não contam)", P15.planos.length >= 12 && P15.planos.length <= 16 && P15.cenasIndependentes === 9 && new Set(P15.planos.map((p) => p.clipe)).size === 9, P15.planos.length + " planos / " + P15.cenasIndependentes + " cenas");
    (() => {
      const bl = V.blocks(15), urls = bl.map((_, i) => "https://clip.test/" + i + ".mp4"), its = V.items(15, urls, []), ps = V.productShare(its, 15);
      ok("15s: 9 blocos (v8.8) = 1 gancho + 3 ação (1 demo + 2 personagens) + 4 apresentações de produto + 1 Hero, intercalados, cada um com URL própria", bl.length === 9 && bl.filter((b) => b.kind === "b2").length === 3 && bl.filter((b) => b.kind === "bp").length === 4 && bl.filter((b) => b.demo).length === 1 && !bl.some((b, i) => i && bl[i - 1].kind === "b2" && b.kind === "b2") && new Set(its.map((x) => x.url)).size === 9);
      ok("15s: produto reconhecível 75–85% (≈ 11,3–12,8 s; medido " + ps.seconds.toFixed(2) + " s)", ps.seconds >= 11.2 && ps.seconds <= 12.8, ps.seconds);
      ok("15s: 450 quadros a 30 fps, Hero final ≈ 3,2 s e 1º plano com produto ≤ 1,2 s", P15.quadrosTotal === 450 && Math.abs(P15.planos[P15.planos.length - 1].duracaoS - 3.2) < 0.05 && P15.planos[0].produtoReconhecivel && P15.planos[0].duracaoS <= 1.2);
      ok("custo da 9ª cena: +1 clipe b2 = +3 créditos (servidor e cliente de acordo)", /s <= 17 \? 7/.test(gen) && /sec <= 17 \? 7/.test(v5));
    })();
    ok("15s: ≥ 4 timbres de whoosh distintos", new Set(P15.planos.map((p) => p.whoosh.tipo)).size >= 4);
    ok("15s: produto reconhecível 75–85% do tempo (v8.8)", (() => { const x = P15.planos.filter((p) => p.produtoReconhecivel).reduce((a, p) => a + p.duracaoS, 0) / 15; return x >= 0.75 && x <= 0.85; })());
    [10, 15, 20, 30].forEach((sec) => {
      const pl = V.planoCinematografico(sec).planos;
      ok(sec + "s: 1º plano mostra o produto reconhecível e dura ≤ 1,2 s", pl[0].produtoReconhecivel && pl[0].duracaoS <= 1.2 + 1e-6, pl[0].duracaoS + "s");
    });
    (() => {
      const cam = V.cameraAt, mv = { z0: 1, z1: 1.2, pan: 20, punch: { amt: 0.06, dur: 0.2 }, whip: { dir: 1, dur: 0.18 }, ramp: false, settle: false };
      const a = cam(mv, 0, 0, 1080), b = cam(mv, 1, 1, 1080);
      ok("câmera: zoom realmente cresce de z0 a z1 e o punch/whip decaem a zero", a.scale > 1 && Math.abs(b.scale - 1.2) < 1e-9 && b.panX === 20, JSON.stringify([a, b]));
      ok("câmera: whip desloca lateralmente no corte e volta ao pan base", a.panX > -20 + 1 && Math.abs(cam(mv, 0.5, 0.5, 1080).panX) < 1e-9);
      ok("câmera: settle estabiliza (derivada final ≈ 0)", (() => { const s = Object.assign({}, mv, { settle: true, punch: null, whip: null }); return Math.abs(cam(s, 1, 1, 1080).scale - cam(s, 1, 0.99, 1080).scale) < 0.003; })());
    })();
    (() => {
      const mk = (kind, macro, z0, z1) => ({ act: { product: true, v5Kind: kind }, v5Move: { z0, z1, macro } });
      const cases = [["macro", mk("bp", true, 1.0, 1.12)], ["orbita", mk("bp", false, 1.04, 1.08)], ["hero", mk("b3", false, 1.04, 1.08)], ["palco", mk("b1", false, 1.04, 1.08)]];
      cases.forEach(([n, it]) => [0.035, 0.085, 0.107].forEach((bh) => { const r = V.captionPlacement(it, bh), z = V.labelZone(it), eb = Math.min(bh, r.maxBandH), top = r.center - eb / 2, bot = r.center + eb / 2; /* faixa maior que o espaço livre: o chamador reduz a fonte até maxBandH */ ok("legenda " + n + " (faixa " + bh + (eb < bh ? " → reduzida a " + eb : "") + "): fora do rótulo, entre 18% e 72,5%", !r.sobrepoe && bot <= 0.725 + 1e-6 && top >= 0.18 && (top >= z.bottom || bot <= z.top), JSON.stringify([r, z])); }));
      const r0 = V.captionPlacement({ act: { product: false }, v5Move: {} }, 0.05);
      ok("legenda em plano sem produto fica nos 65% padrão", r0.center === 0.65 && r0.lado === "padrao");
      ok("CTA grande (2 linhas) no Hero é reduzida só o necessário para não cobrir o rótulo", (() => { const r = V.captionPlacement(mk("b3", false, 1.04, 1.08), 0.107); return r.maxBandH < 0.107 && r.maxBandH > 0.07; })());
    })();
    (() => {
      const W = 96, H = 170, mkImg = (fn) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = fn(x, y), i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] === undefined ? 255 : c[3]; } return { data: d, w: W, h: H }; };
      const can = (col) => (x, y) => (x > 24 && x < 72 && y > 30 && y < 140 ? col : [0, 0, 0, 0]);          // recorte: lata colorida sobre fundo transparente
      const scene = (col) => (x, y) => (x > 24 && x < 72 && y > 30 && y < 140 ? col : [14, 14, 18]);         // clipe: mesma lata no palco escuro
      const ref = mkImg(can([200, 40, 30]));
      const same = V.labelFidelity(ref, mkImg(scene([196, 44, 34]))), other = V.labelFidelity(ref, mkImg(scene([30, 70, 200]))), empty = V.labelFidelity(ref, mkImg(() => [10, 10, 10]));
      ok("fidelidade de cor: mesmo produto no palco escuro pontua alto (" + same.score + ")", same.score >= 0.7 && same.ok);
      ok("fidelidade de cor: produto de outra cor pontua baixo e alerta (" + other.score + ")", other.score < 0.2 && !other.ok);
      ok("fidelidade de cor: quadro sem produto não inventa nota", empty.score === null);
    })();
    (() => {
      const mod = new Function("const V5_THEMES = { sport: 1, beauty: 1, tech: 1, fashion: 1, home: 1, auto: 1, pet: 1, generic: 1 };\n" + grab(gen, /function v5Theme\(/, /\n}\n/) + "\n}\n" + grab(gen, /const V5_SURFACES = \[/, /\nfunction v5Prompts/) + "; return { v5Surface, V5_SURFACES };");
      let bad = [], M = null; try { M = mod(); } catch (e) { bad.push("extração: " + e.message); }
      if (M) ["sport", "beauty", "tech", "generic"].forEach((th) => [0, 1, 2, 5].forEach((salt) => { const set = [M.v5Surface(th, "stage", 0, salt), M.v5Surface(th, "studio", 0, salt)]; for (let i = 0; i < 4; i++) set.push(M.v5Surface(th, "platform", i, salt)); if (new Set(set).size !== set.length) bad.push(th + "/" + salt); }));
      ok("ambientes: palco, estúdio e as 4 plataformas são sempre superfícies distintas (4 temas × 4 sementes)", M && bad.length === 0, bad.join(","));
      ok("nenhuma superfície é circular/pódio redondo", M && M.V5_SURFACES.every((x) => !/\b(round|circular|podium|disc|cylindrical)\b/i.test(x)));
      ok("Hero: prompt exige preservar todos os detalhes originais do produto + Sony A7 IV 85mm f/1.4", /Preserve every original detail[\s\S]*no extra text or glyph/.test(gen) && /Sony A7 IV with an 85mm f\/1\.4[\s\S]{0,400}final hero frame calm and sharp/.test(gen));
    })();
    (() => {
      const a = "data:image/png;base64," + "A".repeat(5000) + "B" + "A".repeat(100), b = "data:image/png;base64," + "A".repeat(5000) + "C" + "A".repeat(100);
      ok("cache: duas imagens de MESMO tamanho e conteúdo diferente geram chaves diferentes (invalidação ao trocar a foto)", a.length === b.length && V.heroHash(a) !== V.heroHash(b) && V.heroHash(a) === V.heroHash(a));
      const t = V.triagemCorrecao(["loudness_-15..-11", "whoosh_sincronia_<=1_quadro", "legenda_fora_do_rotulo", "sem_congelamento_>0,4s"]), t0 = V.triagemCorrecao(["true_peak<=-1", "abertura_com_produto"]);
      ok("triagem: falha só de áudio => re-mixar sem GPU e sem créditos", t0.plano.remixar_audio.length === 1 && t0.plano.rerenderizar_edicao.length === 1 && t0.creditosMax === 0 && !t0.precisaGerarVideo, JSON.stringify(t0));
      ok("triagem: congelamento => regerar SÓ o clipe (custo explícito), áudio e edição não geram vídeo", t.plano.regerar_clipe.length === 1 && t.creditosMax === 3 && t.plano.remixar_audio.length === 2, JSON.stringify(t));
      ok("custo: relatório inicia zerado e serializável", (() => { const c = V.costReport(); return c.totalCobrado === 0 && c.reaproveitados === 0; })());
      const hero = "data:image/png;base64," + "Q".repeat(300), o = { sec: 15, theme: "sport", hero, onClip() {}, onStatus() {}, signal: undefined };
      const p1 = V.generate(o), p2 = V.generate(o), p3 = V.generate(Object.assign({}, o, { hero: hero + "Z" }));
      ok("guarda de duplicidade: mesma geração em andamento reaproveita a execução (sem novo débito)", p1 === p2);
      ok("guarda: outro produto durante a geração devolve promessa (recusa verificada abaixo, de forma assíncrona)", typeof p3.then === "function");
      p3.then(() => ok("guarda: outro produto deveria ser recusado", false), (e) => ok("guarda: outro produto durante a geração é recusado (assíncrono)", /Já existe um comercial V5/.test(String(e && e.message)), String(e && e.message)));
      p1.catch(() => {});
    })();
    (() => {
      const p = V.remixPlan({ whooshLagMs: 50, whooshPresence: 2, voiceVsMusicDb: 4 });
      ok("remix: whoosh 50 ms atrasado => desloca −50 ms; inaudível => +25%; voz encoberta => trilha −15%/voz +10%; 0 créditos, sem vídeo", p.opts.whooshOffsetMs === -50 && p.opts.whoosh === 1.25 && p.opts.music === 0.85 && Math.abs(p.opts.voice - 1.1) < 1e-9 && p.creditos === 0 && !p.precisaGerarVideo, JSON.stringify(p));
      ok("remix: medições dentro da tolerância não alteram nada", V.remixPlan({ whooshLagMs: 10, whooshPresence: 6, voiceVsMusicDb: 9 }).nada === true);
      let o = null; for (let i = 0; i < 12; i++) o = V.mergeMixOpts(o, { whoosh: 1.25, music: 0.8, voice: 1.2, whooshOffsetMs: 33 });
      ok("remix: ajustes acumulados respeitam os limites seguros (nunca estoura voz/trilha aprovada)", o.whoosh <= 2.2 && o.music >= 0.55 && o.voice <= 1.35 && o.whooshOffsetMs === 80, JSON.stringify(o));
      ok("remix: mixagem aplica as opções (ganhos por pista e deslocamento) e NX_REMIX_SELETIVO reaproveita os clipes", /nxMo\.whooshOffsetMs/.test(html) && /stem\[k\]\.gain\.value \*= nxMo\[k\]/.test(html) && /NX_REMIX_SELETIVO = async[\s\S]{0,700}retryMountLastSession\(\)/.test(html) && !/NX_REMIX_SELETIVO = async[\s\S]{0,700}generateMusicWithTripleFallback/.test(html));
    })();
    const gb = V.gatePreGeracao(15, { hero: true, nome: "Creatina Hardcore", script: "Conheça a Creatina Hardcore. Acabamento firme que faz diferença. Toque na sacolinha e garanta a sua!", productText: "Creatina Hardcore 300g" });
    ok("gate BLOQUEIA roteiro com frase genérica antes de gastar créditos", !gb.ok && gb.bloqueios.some((b) => /^roteiro_/.test(b.id)), JSON.stringify(gb.bloqueios));
    const gn = V.gatePreGeracao(15, { hero: false, nome: "" });
    ok("gate BLOQUEIA sem recorte aprovado e sem nome do produto", !gn.ok && gn.bloqueios.some((b) => b.id === "recorte_aprovado") && gn.bloqueios.some((b) => b.id === "produto_identificado"));
    const mz = V.matrizQualidade({ plano: V.auditPlan(15, V.items(15, Array.from({ length: V.blocks(15).length }, (_, i) => "u" + i), [])) });
    ok("matriz NÃO inventa nota: fidelidade/fotografia ficam pendentes de revisão humana", mz.pendenteRevisaoHumana.length >= 2 && mz.linhas[0].pontos === null && mz.maximoAutomatico < 100);
  }
}

section("6b. Fila persistente no servidor (nx_v5_jobs) — com fetch simulado");
{
  const src = grab(gen, /const V5_JOB_TTL_MS/, /\nasync function handleV5Action/);
  const calls = [], fakeFetch = async (url, init) => { calls.push({ url, init }); return { ok: true, json: async () => [{ step: "video_bp:0", status_url: "https://queue.fal.run/x/status", state: "submitted" }] }; };
  const M = new Function("fetch", "AbortSignal", src + "; return { v5JobPut, v5JobList, v5RunId };")(fakeFetch, { timeout: () => undefined });
  const env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k" };
  (async () => {
    const put = await M.v5JobPut(env, "u1", "15|sport|123-abc", "video_bp:0", { status_url: "https://queue.fal.run/x/status", state: "submitted" });
    ok("servidor: grava job com upsert por (user, execução, passo)", put === true && /on_conflict=user_id,client_run,step/.test(calls[0].url) && JSON.parse(calls[0].init.body).step === "video_bp:0" && JSON.parse(calls[0].init.body).user_id === "u1");
    const list = await M.v5JobList(env, "u1", "15|sport|123-abc");
    ok("servidor: lista só jobs recentes e não falhos do usuário", list.length === 1 && /state=neq\.failed/.test(calls[1].url) && /updated_at=gte\./.test(calls[1].url) && /user_id=eq\.u1/.test(calls[1].url));
    ok("servidor: sem Supabase configurado ou execução inválida => silencioso (nunca lança)", (await M.v5JobPut({}, "u1", "x", "s", {})) === false && (await M.v5JobList(env, "u1", "")).length === 0);
    ok("servidor: id de execução é sanitizado", M.v5RunId("15|sp<script>ort|1;DROP") === "15|spscriptort|1DROP");
  })().catch((e) => ok("fila do servidor", false, String(e)));
  ok("SQL da fila presente e sem acesso público (RLS)", fs.existsSync(path.join(root, "supabase/nx_v5_jobs.sql")) && /enable row level security/.test(read("supabase/nx_v5_jobs.sql")));
  ok("rotas v5_jobs/v5_job_mark roteadas e débito/estorno intactos", /action === "v5_jobs" \|\| action === "v5_runs" \|\| action === "v5_budget" \|\| action === "v5_manifest" \|\| action === "v5_job_mark"/.test(gen) && /deductUserCredits\(env, user\.id, creditCost/.test(gen) && /refundUserCredits\(env, user\.id, debited/.test(gen));
}

section("7. Ferramentas");
ok("tools/audit-mp4.cjs presente e sintaticamente válido", fs.existsSync(path.join(root, "tools/audit-mp4.cjs")) && cp.spawnSync(process.execPath, ["--check", path.join(root, "tools/audit-mp4.cjs")]).status === 0);

section("8. Ferramenta de homologação do MP4 (vídeo sintético via ffmpeg)");
{
  const tmp = require("os").tmpdir(), mp4 = path.join(tmp, "nx_hom.mp4"), png = path.join(tmp, "nx_hom_ref.png"), rel = path.join(tmp, "nx_hom_rel.json"), outj = path.join(tmp, "nx_hom_out.json");
  const g = cp.spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30:duration=15", "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=15", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", mp4]);
  if (g.status !== 0) { skip++; console.log("  ⚠ pulado (ffmpeg indisponível)"); }
  else {
    cp.spawnSync("ffmpeg", ["-v", "error", "-y", "-ss", "0.7", "-i", mp4, "-frames:v", "1", png]);
    fs.writeFileSync(rel, JSON.stringify({ duracaoPlanejadaS: 15, plano: { planos: 16, cenasIndependentes: 8, heroDuracaoS: 3.2, produtoSegundos: 8.6, produtoShare: 0.57, primeiroPlano: { duracaoS: 1, produto: true } }, auditoriaPlano: [{ id: "legenda_fora_do_rotulo", ok: true, info: "ok" }, { id: "zoom_nos_cortes", ok: true, info: "ok" }], auditoriaApp: { ok: true, linhas: [{ ok: true, t: "trilha mixada na faixa final", i: "sim • track-008.mp3 (15.0s, 140 BPM)" }] }, atividades: { distintas: 4, repetidas: [] }, fidelidadeCor: [0.6], legenda: { lado: "padrao" } }));
    const r = cp.spawnSync(process.execPath, [path.join(root, "tools/homologar-mp4.cjs"), mp4, "--relatorio", rel, "--ref", png, "--out", outj], { encoding: "utf8", maxBuffer: 1 << 26 });
    let J = null; try { J = JSON.parse(fs.readFileSync(outj, "utf8")); } catch (e) {}
    ok("homologação: roda, gera 20 critérios e arquivo de resultado", J && J.itens.length === 20 && /VEREDITO/.test(r.stdout), (r.stderr || "").slice(0, 200));
    ok("homologação: produto nos 1,2 s medido por cor contra o recorte (quadro do próprio vídeo => alto)", J && J.itens[0].status === "OK", J && JSON.stringify(J.itens[0]));
    ok("homologação: 8 cenas (meta 9) e vídeo sem cortes secos NÃO são aprovados (sem falso positivo)", J && J.itens[1].status === "FALHA" && J.itens[2].status === "FALHA" && /NAO_APTO/.test(J.veredito), J && J.veredito);
    ok("homologação: itens estéticos ficam como HUMANO (nunca aprovados automaticamente) e nunca declara 10/10", J && [7, 8, 16, 18].every((n) => J.itens[n - 1].status === "HUMANO") && !/10\/10/.test(J.veredito) && /nenhum 10\/10 automático/i.test(J.aviso));
    ok("homologação: integridade técnica do MP4 sintético medida (H.264, 1080×1920, 30 fps, AAC 48 kHz)", J && J.itens[19].status === "OK" || (J && J.tecnico && J.tecnico.altura === 1920), J && JSON.stringify(J.itens[19]));
  }
  ["nx_hom.mp4", "nx_hom_ref.png", "nx_hom_rel.json", "nx_hom_out.json"].forEach((f) => { try { fs.unlinkSync(path.join(tmp, f)); } catch (e) {} });
}

eval(fs.readFileSync(path.join(__dirname, "director.inc.js"), "utf8")); // seção do Diretor Universal
eval(fs.readFileSync(path.join(__dirname, "router.inc.js"), "utf8")); // roteador de modelos + roteiro aprovado
eval(fs.readFileSync(path.join(__dirname, "quality.inc.js"), "utf8")); // matriz 100 pts / storyboard
eval(fs.readFileSync(path.join(__dirname, "modular.inc.js"), "utf8")); // modular 5x2s
eval(fs.readFileSync(path.join(__dirname, "ugc.inc.js"), "utf8")); // UGC superproducao
section("Congelamento MP4 — auditoria compartilhada, EOF e regressão das demos (local)");
{
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, "freeze-quality.cjs")], { encoding: "utf8", timeout: 120000 });
  const m = /(\d+) passaram • (\d+) falharam/.exec(r.stdout || "");
  ok("detector compartilhado de congelamentos (" + (m ? m[1] : "?") + " verificações)", r.status === 0 && !!m && Number(m[1]) >= 16 && Number(m[2]) === 0, (r.stdout || "") + (r.stderr || ""));
}
section("Sequências de ação e movimento independente (auditoria offline)");
{
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, "action-audit.cjs")], { encoding: "utf8", timeout: 120000 });
  const m = /(\d+) passaram • (\d+) falharam/.exec(r.stdout || "");
  ok("auditoria de ação consultiva (" + (m ? m[1] : "?") + " verificações)", r.status === 0 && !!m && Number(m[1]) >= 19 && Number(m[2]) === 0, (r.stdout || "") + (r.stderr || ""));
}
section("Smart Cache e trava de homologação (local)");
for (const [file,min] of [["smart-cache.cjs",17],["release-gate.cjs",12]]) {
  const r = cp.spawnSync(process.execPath,[path.join(__dirname,file)],{encoding:"utf8",timeout:120000});
  const m = /(\d+) passaram • (\d+) falharam/.exec(r.stdout||"");
  ok(file + " ("+(m?m[1]:"?")+" verificações)",r.status===0&&!!m&&Number(m[1])>=min&&Number(m[2])===0,(r.stdout||"")+(r.stderr||""));
}
eval(fs.readFileSync(path.join(__dirname, "v75.inc.js"), "utf8")); // V7.5 anti-regressao
eval(fs.readFileSync(path.join(__dirname, "v76cart.inc.js"), "utf8")); // V7.6.1 validacao contextual
eval(fs.readFileSync(path.join(__dirname, "v79.inc.js"), "utf8")); // V7.9
eval(fs.readFileSync(path.join(__dirname, "v82.inc.js"), "utf8")); // V8.2
eval(fs.readFileSync(path.join(__dirname, "v86.inc.js"), "utf8")); // V8.6
eval(fs.readFileSync(path.join(__dirname, "i18n-engines.inc.js"), "utf8")); // internacionalizacao dos motores (EN/ES)
section("Supabase nx_v5_jobs — SQL real em Postgres em memória (RLS, papéis, isolamento, duplicidade, rollback)");
{
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, "rls.cjs")], { encoding: "utf8", timeout: 120000 });
  const m = /(\d+) passaram • (\d+) falharam/.exec(r.stdout || ""), pulado = /RLS pulado/.test(r.stdout || "");
  if (pulado) { skip++; console.log("  ○ pulado: PGlite ausente (npm i @electric-sql/pglite em %TEMP%/pg)"); } else ok("supabase/nx_v5_jobs.sql + rollback validados num Postgres real em memória (" + (m ? m[1] : "?") + " verificações)", !!m && Number(m[2]) === 0 && Number(m[1]) >= 15, (r.stdout || r.stderr || "").slice(-500));
}
section("Homologação econômica FASHN → Kling (servidor fal simulado; 0 gasto)");
{
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, "fashn.cjs")], { encoding: "utf8", timeout: 170000 });
  const m = /(\d+) passaram • (\d+) falharam/.exec(r.stdout || "");
  ok("tools/homologar-fashn.cjs: 4 etapas, travas de autorização/gasto duplicado e auditoria temporal (" + (m ? m[1] : "?") + " verificações)", !!m && Number(m[2]) === 0 && Number(m[1]) >= 13, (r.stdout || r.stderr || "").slice(-600));
}

setTimeout(() => { // aguarda as verificações assíncronas (guarda de duplicidade) antes do resumo
  console.log("\n" + pass + " passaram • " + fail + " falharam • " + skip + " pulados");
  process.exit(fail || process.exitCode ? 1 : 0);
}, 80);
