/* NEXORA.AI — testes locais de regressão (SEM créditos, SEM rede). Uso: node tests/run.js
 * Cobre: sincronia do whoosh (pico = quadro do corte), matemática quadro↔amostra, grade de batidas (BPM real da trilha aprovada),
 * diversidade de atividades (planejamento), coerência semântica da narração e ausência do fallback de foto animada.
 * NÃO cobre (exige navegador/GPU/APIs): zoom renderizado, MP4 exportado, auditoria de clipes reais, qualidade audiovisual. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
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
ok("CTA de 2 linhas na faixa de legenda (hold)", /activeBlock\.hold\) \{ \/\/ v5\.6\.4/.test(html));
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
    ok("15s: 12–18 planos e ≥ 8 cenas independentes", P15.planos.length >= 12 && P15.planos.length <= 18 && P15.cenasIndependentes >= 8, P15.planos.length + " planos / " + P15.cenasIndependentes + " cenas");
    ok("15s: ≥ 4 timbres de whoosh distintos", new Set(P15.planos.map((p) => p.whoosh.tipo)).size >= 4);
    ok("15s: produto reconhecível 55–68% do tempo", (() => { const x = P15.planos.filter((p) => p.produtoReconhecivel).reduce((a, p) => a + p.duracaoS, 0) / 15; return x >= 0.55 && x <= 0.68; })());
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
    const gb = V.gatePreGeracao(15, { hero: true, nome: "Creatina Hardcore", script: "Conheça a Creatina Hardcore. Acabamento firme que faz diferença. Toque na sacolinha e garanta a sua!", productText: "Creatina Hardcore 300g" });
    ok("gate BLOQUEIA roteiro com frase genérica antes de gastar créditos", !gb.ok && gb.bloqueios.some((b) => /^roteiro_/.test(b.id)), JSON.stringify(gb.bloqueios));
    const gn = V.gatePreGeracao(15, { hero: false, nome: "" });
    ok("gate BLOQUEIA sem recorte aprovado e sem nome do produto", !gn.ok && gn.bloqueios.some((b) => b.id === "recorte_aprovado") && gn.bloqueios.some((b) => b.id === "produto_identificado"));
    const mz = V.matrizQualidade({ plano: V.auditPlan(15, V.items(15, Array.from({ length: V.blocks(15).length }, (_, i) => "u" + i), [])) });
    ok("matriz NÃO inventa nota: fidelidade/fotografia ficam pendentes de revisão humana", mz.pendenteRevisaoHumana.length >= 2 && mz.linhas[0].pontos === null && mz.maximoAutomatico < 100);
  }
}

section("7. Ferramentas");
ok("tools/audit-mp4.cjs presente e sintaticamente válido", fs.existsSync(path.join(root, "tools/audit-mp4.cjs")) && cp.spawnSync(process.execPath, ["--check", path.join(root, "tools/audit-mp4.cjs")]).status === 0);

console.log("\n" + pass + " passaram • " + fail + " falharam • " + skip + " pulados");
process.exit(fail ? 1 : 0);
