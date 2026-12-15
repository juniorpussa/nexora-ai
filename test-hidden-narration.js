/* Teste do módulo isolado hidden-narration-engine.js — SEM rede, SEM custo.  node test-hidden-narration.js */
"use strict";
const N = require("./hidden-narration-engine.js");
let bad = 0; const chk = (nome, cond, info) => { if (!cond) bad++; console.log("  " + (cond ? "✔" : "✘") + " " + nome + (!cond && info ? " — " + JSON.stringify(info) : "")); };
const TITLES = ["Creatina Pote", "Furadeira de Impacto", "Fone Bluetooth", "Relógio Esportivo", "Panela Antiaderente", "Body Splash Floral", "Colar Folheado", "Camiseta Básica", "Ração para Cães", "Mamadeira Anticólica", "Produto Qualquer", "Café Torrado Moído"];

console.log("1) Roteiro de conversão");
let n = 0, fail = 0, bag = [];
for (const t of TITLES) for (const d of [10, 15, 20, 30]) { const r = N.buildScript({ title: t }, d); n++; if (!r.ok) { fail++; bag.push([t, d, r.issues]); } }
chk(n + " roteiros (12 produtos × 10/15/20/30 s) dentro do tamanho, sem 'oi', sem rótulo/clichê/carrinho/alegação e com CTA da sacolinha", fail === 0, bag.slice(0, 3));
const ranges = { 10: [120, 160], 15: [190, 240], 20: [260, 330], 30: [390, 480] };
chk("metas de caracteres do proprietário: 10 s 120–160 • 15 s 190–240 • 20 s 260–330 • 30 s 390–480", JSON.stringify(N.CHARS) === JSON.stringify(ranges), N.CHARS);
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
chk("ducking só da trilha: -9 dB sob a fala, 0 dB nos respiros", mix.envelope.regions.length >= 1 && mix.envelope.depthDb === -9 && mix.envelope.points.some((p) => p.db === -9) && mix.envelope.points[0].db === 0);
chk("whoosh em barramento próprio, NUNCA duckado, cravado na grade de 30 quadros em cada corte", mix.whooshBus.ducked === false && mix.whooshBus.events.length === cuts.length && mix.whooshBus.events.every((e) => e.ducked === false && Math.abs(e.t * 30 - Math.round(e.t * 30)) < 1e-6));
chk("grafo de mixagem: sidechain só na trilha; voz e whoosh não passam por ele", /\[mus0\]\[sc\]sidechaincompress/.test(mix.ffmpegGraph) && /\[vo\]\[mus\]\[2:a\]amix=inputs=3:normalize=0/.test(mix.ffmpegGraph) && !/\[2:a\][^;]*sidechain/.test(mix.ffmpegGraph));
const sub = N.buildSubtitles(tight.words, 10), sc = N.validateSubtitles(sub, 10);
chk("legendas curtas (≤ 3 palavras), sem sobreposição, dentro do vídeo → " + sub.cues.length + " cues", sc.ok, sc.fails);
chk("faixa da legenda ABAIXO do produto (≥ 62% da altura) e dentro da zona segura de 72,5%", sub.zone.yPx - 64 >= sub.zone.bandTopPx && sub.zone.yPx + 32 <= sub.zone.safeBasePx && sub.zone.bandTopPx >= Math.round(1920 * 0.60), sub.zone);
chk("CTA final marcada nos últimos 2 s com a MESMA tipografia/posição da legenda (sem pop/zoom)", sub.cues.filter((c) => c.kind === "cta").length >= 1 && !/\\fscx|\\t\(|\\fad/.test(sub.ass) && (sub.ass.match(/\\pos\((\d+),(\d+)\)/g) || []).every((p, _, a) => p === a[0]));
chk("ASS gerado (PlayRes 1080×1920, estilo único)", /PlayResX: 1080/.test(sub.ass) && /PlayResY: 1920/.test(sub.ass) && (sub.ass.match(/^Style:/gm) || []).length === 1);
const fin = N.finalizeNarration(fakeWords(plan.script.text, 0.4), 10, { cutTimes: cuts });
chk("finalizeNarration: fala cabe nos 10 s, legendas válidas e plano de mix completo", fin.voiceFits && fin.subtitleCheck.ok && fin.mix.whooshBus.events.length === 5, [fin.speech.durationSec, fin.subtitleCheck.fails]);
chk("normalizeWords aceita o formato do fal-ai/whisper (chunks com timestamp [ini,fim])", N.normalizeWords({ chunks: [{ text: " Oi", timestamp: [0, 0.3] }, { text: "tudo", timestamp: [0.3, 0.6] }] }).length === 2);

console.log("\n" + (bad ? bad + " FALHA(S)" : "NARRAÇÃO + LEGENDAS: TUDO VALIDADO (módulo isolado; nenhuma chamada de rede/TTS)")); process.exit(bad ? 1 : 0);
