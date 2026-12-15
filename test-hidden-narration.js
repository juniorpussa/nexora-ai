/* Teste do módulo isolado hidden-narration-engine.js — SEM rede, SEM custo.  node test-hidden-narration.js */
"use strict";
(async () => {
const N = require("./hidden-narration-engine.js");
let bad = 0; const chk = (nome, cond, info) => { if (!cond) bad++; console.log("  " + (cond ? "✔" : "✘") + " " + nome + (!cond && info ? " — " + JSON.stringify(info) : "")); };
const TITLES = ["Creatina Pote", "Furadeira de Impacto", "Fone Bluetooth", "Relógio Esportivo", "Panela Antiaderente", "Body Splash Floral", "Colar Folheado", "Camiseta Básica", "Ração para Cães", "Mamadeira Anticólica", "Produto Qualquer", "Café Torrado Moído"];

console.log("1) Roteiro de conversão");
let n = 0, fail = 0, bag = [];
for (const t of TITLES) for (const d of [10, 15, 20, 30]) { const r = N.buildScript({ title: t }, d); n++; if (!r.ok) { fail++; bag.push([t, d, r.issues]); } }
chk(n + " roteiros (12 produtos × 10/15/20/30 s) dentro do tamanho, sem 'oi', sem rótulo/clichê/carrinho/alegação e com CTA da sacolinha", fail === 0, bag.slice(0, 3));
const ranges = { 10: [145, 162], 15: [218, 234], 20: [292, 316], 30: [452, 480] };
chk("metas de caracteres do proprietário: 10 s 145–162 • 15 s 218–234 • 20 s 292–316 • 30 s 452–480", JSON.stringify(N.CHARS) === JSON.stringify(ranges), N.CHARS);
{ const LONG = ["Kit 3 Pares De Meias Esportivas Masculinas Cano Alto Algodão Premium", "Creatina Monohidratada 300g Pote Max Titanium", "Fone de Ouvido Bluetooth TWS Sem Fio Cancelamento de Ruído Pro Max", "Tênis", "Suplemento Whey Protein Concentrado Chocolate 900g Growth", "Organizador de Cozinha Multiuso Giratório Empilhável Branco", "Perfume Importado Masculino Eau de Parfum 100ml Intenso", "Relógio Smartwatch Série 9 Pulseira Silicone Esportivo Preto", "Ração Premium Gatos Adultos Castrados Salmão 10kg", "Furadeira de Impacto 500W Com Maleta"], bad2 = [];
  for (const t of LONG) for (const d of [10, 15, 20, 30]) { const r = N.buildScript({ title: t }, d), f = r.ok && N.finalizeNarration(N.estimateWords(r.text, r.estSeconds, 0.04), d); if (!r.ok || !f.fillOk || !f.ctaInLast2s || !f.subtitleCheck.ok) bad2.push([t.slice(0, 24), d, r.issues]); }
  chk("v10.3.1 regressão 422: títulos longos/curtos × 10/15/20/30 s sempre geram roteiro válido (janela de tamanho/tempo, CTA nos 2 s finais, legendas ok)", bad2.length === 0, bad2.slice(0, 3)); }
const s10 = N.buildScript({ title: "Creatina Pote" }, 10);
chk("abertura direta na dor/curiosidade (nunca 'oi'/apresentação)", !/^(oi|olá|e aí|fala|bom dia|hoje eu vou|vou te mostrar|conheça)/i.test(s10.text), s10.text);
chk("a CTA final é a padrão do TikTok Shop e 'carrinho'/'link' nunca são falados", s10.text.endsWith("Clique na sacolinha aqui embaixo.") && !/carrinho|link/i.test(s10.text));
chk("o nome do produto aparece no máximo 1× em ≤ 17 s e ≤ 3× em 30 s", (s10.text.match(/Creatina Pote/g) || []).length <= 1 && (N.buildScript({ title: "Creatina Pote" }, 30).text.match(/Creatina Pote/g) || []).length <= 3);
chk("fala estimada cabe na duração (≤ duração − 0,4 s)", [10, 15, 20, 30].every((d) => N.buildScript({ title: "Relógio Esportivo" }, d).estSeconds <= d - 0.4));
chk("é determinístico por semente e varia com outra semente", N.buildScript({ title: "Creatina Pote" }, 15, { seed: "a" }).text === N.buildScript({ title: "Creatina Pote" }, 15, { seed: "a" }).text && new Set(["a", "b", "c", "d", "e"].map((x) => N.buildScript({ title: "Creatina Pote" }, 15, { seed: x }).text)).size > 1);
const must = { "texto de locutor/ficha": "Conheça o produto com 500 gramas de creatina. Clique na sacolinha aqui embaixo.", "carrinho": "Olha isso aqui. Clique no carrinho laranja.", "oi": "Oi pessoal, olha isso. Clique na sacolinha aqui embaixo." };
Object.entries(must).forEach(([k, t]) => chk("o validador reprova: " + k, N.scriptIssues(t, "Creatina", 10).length > 0));
let thrown = false; try { N.buildScript({ title: "x" }, 12); } catch (_) { thrown = true; }
chk("duração fora de 10/15/20/30 é recusada (sem criar durações extras)", thrown);

console.log("\n2) Seleção de voz por nicho");
const v = (t, d) => N.pickVoice({ title: t, description: d || "" });
["Creatina Pote", "Furadeira de Impacto", "Fone Bluetooth", "Relógio Esportivo", "Elástico de Treino"].forEach((t) => chk("masculina: " + t + " → " + v(t).voiceId, v(t).gender === "male" && /^m\d\d_/.test(v(t).voiceId)));
["Panela Antiaderente", "Body Splash Floral", "Colar Folheado", "Camiseta Básica", "Organizador de Gaveta"].forEach((t) => chk("feminina: " + t + " → " + v(t).voiceId, v(t).gender === "female" && /^f\d\d_/.test(v(t).voiceId)));
chk("fallback inteligente: produto sem nicho com pista masculina → voz masculina; sem pista → feminina ágil", v("Produto Qualquer", "ideal para homem com barba").gender === "male" && v("Produto Qualquer").gender === "female", [v("Produto Qualquer", "ideal para homem com barba").reason, v("Produto Qualquer").reason]);
const ids = new Set(); Object.values(N.VOICE_BY_GROUP).forEach((g) => g.ids.forEach((i) => ids.add(i)));
const html = require("fs").readFileSync(__dirname + "/index.html", "utf8");
chk("todos os ids de voz existem no catálogo de 60 vozes do app (nenhum id inventado)", [...ids].every((i) => html.indexOf('id: "' + i + '"') >= 0), [...ids].filter((i) => html.indexOf('id: "' + i + '"') < 0));
const plan = N.planNarration({ title: "Creatina Pote" }, 10);
chk("ttsRequest usa a ação existente submit_tts (texto, voiceId, gender, speed 1,12–1,18)", plan.ttsRequest.action === "submit_tts" && plan.ttsRequest.text === plan.script.text && plan.ttsRequest.speed >= 1.12 && plan.ttsRequest.speed <= 1.18);

console.log("\n3) Ritmo, mixagem e legendas (palavras simuladas com respiros longos)");
function fakeWords(text, gapAfterSentence) { const ws = text.split(" "), out = []; let t = 0.35; ws.forEach((w) => { const d = 0.07 + w.length * 0.045; out.push({ word: w, start: Number(t.toFixed(3)), end: Number((t + d).toFixed(3)) }); t += d + 0.03; if (/[.!?]$/.test(w)) t += gapAfterSentence; }); return out; }
const raw = fakeWords(s10.text, 0.6), tight = N.tightenSpeech(raw, { maxGap: 0.22 });
const gaps = (ws) => ws.slice(1).map((w, i) => w.start - ws[i].end);
chk("respiros longos entre frases cortados (maior lacuna ≤ 0,22 s + tolerância)", Math.max(...gaps(tight.words)) <= 0.23 && Math.max(...gaps(N.normalizeWords(raw))) > 0.5, [Math.max(...gaps(tight.words)), tight.removedSec]);
chk("duração da fala encolhe exatamente o que foi removido e a ordem/palavras ficam intactas", Math.abs((raw[raw.length - 1].end - tight.words[tight.words.length - 1].end) - tight.removedSec) < 0.06 && tight.words.map((w) => w.word).join(" ") === raw.map((w) => w.word).join(" "));
chk("grafo ffmpeg de corte (atrim/concat) coerente com os segmentos", tight.segments.length > 1 && /concat=n=\d+:v=0:a=1\[vo\]/.test(tight.ffmpeg) && tight.segments.every((s) => s.to > s.from));
const cuts = [1.5, 3.5, 5, 7, 8.5];
const mix = N.mixPlan(tight.words, 10, cuts);
chk("ducking só da trilha: -3 dB sob a fala (trilha audível), 0 dB nos respiros", mix.envelope.regions.length >= 1 && mix.envelope.depthDb === -3 && mix.envelope.points.some((p) => p.db === -3) && mix.envelope.points[0].db === 0);
chk("whoosh SÓ nas trocas (cutTimes), intervalo ≥ 0,85 s, barramento próprio, NUNCA duckado, grade de 30 quadros", mix.whooshBus.ducked === false && mix.whooshBus.events.length >= 1 && mix.whooshBus.events.length <= cuts.length && mix.whooshBus.events.every((e, i, a) => i === 0 || e.t - a[i - 1].t >= 0.85 - 1e-6) && mix.whooshBus.events.every((e) => cuts.some((c) => Math.abs(c - e.t) <= 1 / 30 + 1e-6)) && mix.whooshBus.events.every((e) => e.ducked === false && Math.abs(e.t * 30 - Math.round(e.t * 30)) < 1e-6));
chk("grafo de mixagem: sidechain só na trilha; voz e whoosh não passam por ele", /\[mus0\]\[sc\]sidechaincompress/.test(mix.ffmpegGraph) && /\[vo\]\[mus\]\[2:a\]amix=inputs=3:normalize=0/.test(mix.ffmpegGraph) && !/\[2:a\][^;]*sidechain/.test(mix.ffmpegGraph));
const sub = N.buildSubtitles(tight.words, 10), sc = N.validateSubtitles(sub, 10);
chk("legendas ≤ 2 linhas, ≤ 6 palavras, 1 camada por vez, sem sobreposição, dentro do vídeo → " + sub.cues.length + " cues", sc.ok, sc.fails);
chk("v10.4 legenda TikTok Shop: caixa 660×180 em X 150–810 / Y 1200–1380 (abaixo do produto), centro (480,1290), dentro da zona segura de 72,5%, sem topo/rodapé", sub.zone.xPx === 480 && sub.zone.yPx === 1290 && JSON.stringify(sub.zone.bboxPx) === "[150,1200,810,1380]" && sub.zone.bandBasePx <= sub.zone.safeBasePx && sub.zone.bandTopPx >= sub.zone.safeTopPx && sub.zone.bboxPx[2] - sub.zone.bboxPx[0] === 660 && sub.zone.bboxPx[3] - sub.zone.bboxPx[1] === 180, sub.zone);
chk("CTA final marcada nos últimos 2 s com a MESMA tipografia/posição da legenda (sem pop/zoom)", sub.cues.filter((c) => c.kind === "cta").length >= 1 && !/\\fscx|\\t\(|\\fad/.test(sub.ass) && (sub.ass.match(/\\pos\((\d+),(\d+)\)/g) || []).every((p, _, a) => p === a[0]));
chk("v10.4 tipografia: Montserrat Bold 38 px (faixa 36–60), contorno preto 4 px, altura de linha 49 px, branco #FFFFFF, destaque #FFD700, WrapStyle 2", N.ZONE.fontPx === 38 && N.ZONE.fontMin === 36 && N.ZONE.fontMax === 60 && N.ZONE.strokePx === 4 && N.ZONE.lineH === 49 && N.ZONE.color === "#FFFFFF" && N.ZONE.highlight === "#FFD700" && /Style: Cap,Montserrat Bold,38,&H00FFFFFF,/.test(sub.ass) && /,1,4,2,5,0,0,0,1/.test(sub.ass) && /WrapStyle: 2/.test(sub.ass));
chk("v10.4 destaque #FFD700: ≤ 2 por cue, palavra comercial (SACOLINHA na CTA), resto #FFFFFF, sem zoom/pop", sub.cues.every((c) => c.parts && c.parts.filter((p) => p.hl).length <= 2 && c.lines.length <= 2) && sub.cues.filter((c) => c.parts.some((p) => p.hl)).length >= Math.floor(sub.cues.length / 2) && /\{\\c&H00D7FF&\}/.test(sub.ass) && N.HL.rgb === "#FFD700" && sub.cues.filter((c) => c.kind === "cta").some((c) => c.parts.some((p) => p.hl && p.text.replace(/[^A-ZÀ-Ú]/g, "") === "SACOLINHA")) && !/\\fscx|\\t\(|\\fad/.test(sub.ass));
chk("v10.4 medição: texto estimado nunca passa de 2 linhas na caixa de 660 px (inclui contorno e sombra) — frases longas são divididas em cues", sub.cues.every((c) => c.lines.every((l) => N.estW(l.map((p) => p.text).join(" "), 40) + 2 * 4 + 2 * 2 <= 660)) && sub.cues.every((c) => c.lines.length <= 2));
{ const sc10 = N.buildScript({ title: "Creatina Pote" }, 10), w10 = N.estimateWords(sc10.text, sc10.estSeconds, 0.04), f10 = N.finalizeNarration(w10, 10);
  chk("v10.3 fala densa: 10 s ocupa ~8,5–9,2 s, sem pausa morta, ctaInLast2s = true", f10.fillOk && f10.ctaInLast2s === true && f10.speech.words[f10.speech.words.length - 1].end <= 10, [f10.speech.durationSec, f10.fillRatio, f10.endGapSec, f10.ctaInLast2s]); }
chk("ASS gerado (PlayRes 1080×1920, estilo único)", /PlayResX: 1080/.test(sub.ass) && /PlayResY: 1920/.test(sub.ass) && (sub.ass.match(/^Style:/gm) || []).length === 1);
const fin = N.finalizeNarration(fakeWords(plan.script.text, 0.4), 10, { cutTimes: cuts });
chk("finalizeNarration: fala cabe nos 10 s, legendas válidas e plano de mix completo", fin.voiceFits && fin.subtitleCheck.ok && fin.mix.whooshBus.events.length === 5, [fin.speech.durationSec, fin.subtitleCheck.fails]);
chk("normalizeWords aceita o formato do fal-ai/whisper (chunks com timestamp [ini,fim])", N.normalizeWords({ chunks: [{ text: " Oi", timestamp: [0, 0.3] }, { text: "tudo", timestamp: [0.3, 0.6] }] }).length === 2);

console.log("\n4) Integração à geração de 10 s (cortes, trilha local, navegador, rota)");
const cuts10 = N.promptCutTimes(10);
chk("cortes do plano de 10 s: 9 trocas internas (10 cortes), crescentes, dentro do vídeo", cuts10.length === 9 && cuts10.every((t, i) => t > 0 && t < 10 && (!i || t > cuts10[i - 1])), cuts10);
chk("cortes batem com a régua do motor visual (blocos + cortes extras)", JSON.stringify(cuts10) === JSON.stringify([1.5, 2.5, 3.5, 4.25, 5, 6, 7, 8.5, 9.25]) && require("./hidden-prompt-engine.js").RULER[10].cuts === 10);
const catalog = require("./tracks/catalog.json"), pt = N.pickTrack(catalog, "fit", "x", 10);
chk("trilha instrumental LOCAL (tracks/, CC0) energética, com ≥ 10 s, escolhida por nicho — sem custo", pt && /^\/tracks\/.+\.mp3$/.test(pt.path) && pt.license === "CC0" && catalog.tracks.find((t) => t.id === pt.id).energetic && catalog.tracks.find((t) => t.id === pt.id).duration >= 10, pt);
chk("planNarration(10 s) devolve cortes + trilha + ttsRequest e nada de carrinho", (() => { const p = N.planNarration({ title: "Creatina Pote" }, 10, { catalog }); return p.cutTimes.length === 9 && p.track && p.ttsRequest.action === "submit_tts" && !/carrinho/i.test(p.script.text); })());
const src = require("fs").readFileSync(__dirname + "/hidden-narration-engine.js", "utf8");
chk("módulo roda no navegador (exporta window.NX_HV_NARR sem require/module)", /self\.NX_HV_NARR = API/.test(src));
{
  const vm = require("vm"), sb = { console }; sb.self = sb; vm.createContext(sb); vm.runInContext(src, sb);
  const T = sb.NX_HV_NARR; chk("no 'navegador' simulado: ritmo, mixagem e legendas funcionam sem o diretor/motor visual", !!T && T.finalizeNarration(fakeWords(plan.script.text, 0.4), 10).subtitleCheck.ok && T.promptCutTimes(10).length === 9);
}
const comp = require("fs").readFileSync(__dirname + "/hidden-compose.js", "utf8");
chk("montagem: whoosh vai direto ao mestre (nunca pelo ganho da trilha) e só a trilha recebe a envoltória de ducking", /whoosh\(ctx, master, noise/.test(comp) && /mg\.gain\.linearRampToValueAtTime\(base \* dbToLin\(p\.db\)/.test(comp) && !/vg\.gain\.(linear|setValueAtTime)/.test(comp) && /whooshBusDucked: fin\.mix\.whooshBus\.ducked/.test(comp));
chk("montagem: legendas do perfil TikTok Shop (centro e caixa do módulo, Montserrat, ≤ 2 linhas, destaque, fonte reduz até 48 px), mesma tipografia fala/CTA, áudio nativo mudo por padrão", /Montserrat/.test(comp) && /fitFont/.test(comp) && /zi.bboxPx/.test(comp) && /zi\.yPx \* K/.test(comp) && /v\.muted = !opts\.native/.test(comp) && !/fscx/.test(comp));
await (async () => {
  const fsx = require("fs"), path = require("path"), tmp = path.join(__dirname, "functions", "api", "__nx_tmp_hn.mjs"), rsrc = fsx.readFileSync(path.join(__dirname, "functions", "api", "hidden-narration.js"), "utf8");
  fsx.writeFileSync(tmp, rsrc); process.on("exit", () => { try { fsx.unlinkSync(tmp); } catch (_) { /* ok */ } });
  const R = await import("file:///" + tmp.replace(/\\/g, "/")), realFetch = global.fetch; let paid = 0;
  global.fetch = async (u) => { if (/auth\/v1\/user/.test(String(u))) return new Response(JSON.stringify({ id: "u1" }), { status: 200 }); paid++; return new Response("{}", { status: 500 }); };
  const env = { SUPABASE_URL: "https://s.test", SUPABASE_ANON_KEY: "k" }, call = async (body, auth) => { const r = await R.onRequestPost({ request: new Request("https://x.test/api/hidden-narration", { method: "POST", headers: Object.assign({ "content-type": "application/json" }, auth === false ? {} : { authorization: "Bearer tok" }), body: JSON.stringify(body) }), env }); return { s: r.status, j: await r.json() }; };
  const a1 = await call({ title: "Creatina Pote", durationSec: 10 }), a2 = await call({ title: "Creatina Pote", durationSec: 10 }, false), a3 = await call({ title: "Creatina Pote", durationSec: 12 }), a4 = await call({ title: "x", durationSec: 10 });
  global.fetch = realFetch;
  chk("rota /api/hidden-narration: 200 com roteiro 145–162 caracteres, voz, ttsRequest e 9 cortes; charged 0; nenhuma chamada paga/externa além do login", a1.s === 200 && a1.j.ok && a1.j.script.chars >= 145 && a1.j.script.chars <= 162 && a1.j.voice.gender === "male" && a1.j.ttsRequest.action === "submit_tts" && a1.j.cutTimes.length === 9 && a1.j.charged === 0 && paid === 0, a1);
  chk("rota: sem login 401; duração 12 s recusada (sem durações extras); título curto recusado; resposta sem chaves", a2.s === 401 && a3.s === 400 && a3.j.error === "NARRATION_DURATION" && a4.s === 400 && !/SERVICE_ROLE|FAL_KEY|OPENROUTER/.test(JSON.stringify(a1.j)));
})();

console.log("\n" + (bad ? bad + " FALHA(S)" : "NARRAÇÃO + LEGENDAS: TUDO VALIDADO (módulo isolado; nenhuma chamada de rede/TTS)")); process.exit(bad ? 1 : 0);
})();
