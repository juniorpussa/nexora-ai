/* NEXORA — módulo ISOLADO de NARRAÇÃO PT-BR + LEGENDAS SINCRONIZADAS para o vídeo base (10/15/20/30 s). PURO: sem rede, sem custo, sem chamadas pagas, sem tocar no motor visual (hidden-prompt-engine.js),
 * na interface, em créditos ou nas chaves. Só PLANEJA e devolve especificações determinísticas; quem executa (TTS, transcrição, mixagem) são as peças que já existem no projeto:
 *   1) roteiro .......... buildScript()            → texto PT-BR; reutiliza as travas do diretor (NX_DIRECTOR.labelHits / clicheHits / cartIssue / claimIssues)
 *   2) voz .............. pickVoice()             → { gender, voiceId, speed } com os ids do catálogo de 60 vozes; vira o corpo de  POST /api/generate {action:"submit_tts"}  (ttsRequest)
 *   3) tempos reais ..... (já existe) POST /api/generate {action:"transcribe_words"} (fal-ai/whisper, palavra a palavra) → normalizeWords()
 *   4) ritmo ............ tightenSpeech()        → corta respiros/silêncios longos entre frases (lista de segmentos + grafo ffmpeg atrim/concat) e retempo das palavras
 *   5) mixagem .......... mixPlan()              → ducking SÓ da trilha sob a fala (sidechaincompress) com o barramento do whoosh FORA do ducking (whoosh das trocas preservado)
 *   6) legendas ......... buildSubtitles()       → cues curtos (2–3 palavras) numa faixa FIXA da zona segura, abaixo do produto/rótulo; ASS pronto; CTA final com tipografia fixa
 *   planNarration() / finalizeNarration() encadeiam tudo. Onde plugar (não alterado aqui): rota nova ou ação em functions/api/hidden-video.js (GET done → narrar) e a montagem V5 (tools/montar-ugc.cjs / index.html).
 * REGRAS DO PROJETO respeitadas: abertura sem "oi"/apresentação; tom coloquial de indicação (nunca locutor); sem descrição de rótulo/ficha técnica; sem promessa/urgência inventada;
 * "carrinho"/"link abaixo" NUNCA são falados (CLAUDE.md v7.6.1, bloqueado por NX_DIRECTOR.cartIssue) — o fechamento é a CTA padrão do TikTok Shop: "Clique na sacolinha aqui embaixo.". */
(function () { /* escopo isolado: sem const/let globais — recarregar via <script> (?v=...) não redeclara LIB/CTA/etc. */
"use strict";
let D = null; try { D = require("./nexora-director.js"); } catch (_) { D = null; }
let HP = null; try { HP = require("./hidden-prompt-engine.js"); } catch (_) { HP = null; }

const CTA = "Clique na sacolinha aqui embaixo.";
/* metas de caracteres DESTE módulo (ordem do proprietário) — o diretor do app segue com as dele; módulo isolado */
const CHARS = { 10: [145, 162], 15: [218, 234], 20: [292, 316], 30: [452, 480] }; /* v10.3: densidade p/ a fala ocupar ~85-92% do tempo (10 s = 8,5-9,2 s a 14,5 cps x 1,18) */
const CPS = 14.5; /* caracteres/s da fala PT-BR em velocidade 1,0 (referência de cronometragem) */
const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
const hash = (s) => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ───────── 1) ROTEIRO — dor/transformação, indicação direta, sem "oi", sem locutor, sem ficha técnica ───────── */
const LIB = {
  fit: { hooks: ["Treina pesado e sente que o resultado não aparece?", "Cansou de começar o treino sem energia nenhuma?", "Para de enrolar na sua rotina de treino!"], lines: ["Eu passei a usar na rotina e ficou muito mais fácil manter a constância.", "É prático de levar pra academia e usar no dia a dia.", "O treino rende mais quando a sua rotina está organizada.", "Acabou a desculpa de falta de tempo pra se cuidar.", "Qualidade que dá pra sentir no primeiro uso.", "Quem treina de verdade entende a diferença.", "É simples de usar e cabe na sua rotina."] },
  tools: { hooks: ["Cansou de ferramenta que desiste na metade do serviço?", "Para de perder tempo com ferramenta fraca!", "Aquele serviço que parecia impossível ficou fácil."], lines: ["Pega firme, trabalha direito e termina o serviço sem dor de cabeça.", "Resistência pra aguentar o uso pesado do dia a dia.", "Serve tanto pra quem faz o serviço em casa quanto pra quem vive disso.", "Acabamento caprichado e uso sem complicação.", "Quem já usou não quer voltar pra ferramenta velha.", "Dá pra confiar na hora que o serviço aperta."] },
  tech: { hooks: ["Cansou de aparelho que trava justo quando você mais precisa?", "Esse aqui resolve aquele problema chato do dia a dia.", "Para de sofrer com eletrônico que não entrega!"], lines: ["Liga, conecta e usa sem complicação nenhuma.", "Funciona direitinho no uso de todo dia.", "Prático de levar e rápido de configurar.", "Acabamento bonito e desempenho que surpreende no preço.", "Quem testa já passa a indicar pros amigos.", "Você percebe a vantagem logo no primeiro dia de uso."] },
  watch: { hooks: ["Procurando um relógio que aguenta a rotina de verdade?", "Esse relógio dá conta do recado em qualquer ocasião!", "Olha o que eu achei pra quem quer estilo e resistência."], lines: ["Visual marcante que combina com o treino e com o dia a dia.", "Pulseira confortável pra usar o dia inteiro.", "Aguenta a correria sem perder a pose.", "Chama atenção por onde você passa.", "Ótimo pra usar ou pra presentear.", "Estilo e praticidade no mesmo pulso."] },
  home: { hooks: ["Casa bagunçada e sem tempo pra arrumar?", "Esse achado deixou minha rotina em casa bem mais fácil!", "Sabe aquela tarefa chata que você sempre adia?"], lines: ["Facilita a organização e economiza um tempão no dia a dia.", "Prático de usar e fácil de guardar.", "Deixa tudo no lugar sem esforço nenhum.", "Uma daquelas utilidades que você usa todo dia.", "Quem experimenta não quer mais ficar sem.", "Ótimo também pra dar de presente."] },
  beauty: { hooks: ["Quer se sentir bem do começo ao fim do dia?", "Esse é o toque que faltava no seu autocuidado!", "Para de gastar à toa com o que não funciona pra você."], lines: ["Uso simples, que entra fácil na sua rotina de cuidado.", "Aquela sensação de se arrumar e se sentir confiante.", "Fácil de levar na bolsa pra onde você for.", "Presença marcante sem complicar a sua rotina.", "Ótimo pra usar no dia a dia ou pra presentear.", "Quem usa recebe elogio e não quer mais parar."] },
  fashion: { hooks: ["Procurando peça que combina com tudo no seu guarda-roupa?", "Esse é daqueles itens que elevam qualquer look!", "Para de ficar sem saber o que vestir."], lines: ["Combina com várias ocasiões e deixa o look completo.", "Confortável de usar o dia inteiro.", "Acabamento bonito que melhora o visual.", "Fácil de combinar com o que você já tem.", "Perfeito pra usar ou pra dar de presente.", "Quem veste costuma voltar pra pegar outra cor."] },
  pet: { hooks: ["Seu pet merece mais cuidado no dia a dia, né?", "Olha o que fez a rotina com meu bichinho ficar mais fácil!", "Cansou de ver seu pet sem aproveitar?"], lines: ["Pensado pra facilitar a rotina de quem tem pet.", "Seu bichinho se adapta rápido e você ganha tempo.", "Prático de usar e fácil de manter limpo.", "Cuidado de verdade pra quem é da família.", "Quem tem pet sabe o valor de um bom produto.", "Aprovado aqui em casa pelo toque do focinho."] },
  baby: { hooks: ["Mãe e pai sabem: rotina com bebê pede praticidade!", "Esse item facilitou demais a rotina com o bebê.", "Procurando segurança e conforto pro seu pequeno?"], lines: ["Pensado pra facilitar o dia a dia com criança pequena.", "Prático de usar e simples de higienizar.", "Mais tranquilidade pra você e mais conforto pro bebê.", "Daqueles que a gente usa todo dia sem perceber.", "Ótimo pra presentear quem está chegando com bebê.", "Quem tem pequeno em casa entende na hora."] },
  generic: { hooks: ["Procurando algo que realmente facilite o seu dia?", "Olha o que eu achei pra resolver aquele perrengue!", "Para de perder tempo com o que não funciona."], lines: ["É prático, simples de usar e entra fácil na sua rotina.", "Qualidade que a gente percebe logo de cara.", "Resolve sem complicação e sem enrolação.", "Ótimo pra usar no dia a dia e pra presentear.", "Quem experimenta costuma indicar pra outras pessoas.", "Vale muito a pena dar uma chance."] }
};
const EXTRA = ["Vale a pena.", "Testa e confere.", "Simples assim.", "Aproveita pra testar e ver na prática.", "É o tipo de coisa que você passa a usar sem nem pensar.", "Simples de começar e fácil de manter no dia a dia.", "Pensa no tempo e na dor de cabeça que dá pra poupar.", "Esse é daqueles que merecem a sua atenção.", "Olha só como é simples de colocar na sua rotina."];
Object.keys(LIB).forEach((k) => { LIB[k].lines = LIB[k].lines.concat(EXTRA); });
const NICHE_GROUP = { supplement: "fit", fitnessgear: "fit", tools: "tools", tech: "tech", watch: "watch", home: "home", food: "home", fragrance: "beauty", jewelry: "fashion", apparel: "fashion", pet: "pet", baby: "baby" };
function nicheOf(input) {
  input = input || {}; const t = norm(input.title), d = norm(input.description), c = norm(input.category);
  const n = HP && HP.detectNiche ? HP.detectNiche(t, d, c) : { id: "generic" }; return n && n.id ? n.id : "generic";
}
const shortName = (input) => { const n = D && D.productShort ? D.productShort(input) : norm(input.title); return n.split(/\s+/).slice(0, 5).join(" "); };

/* trava única de qualidade do texto falado (mesmas regras do diretor; sem divergência) */
function scriptIssues(text, name, sec) {
  const out = [], t = norm(text), r = CHARS[sec];
  if (!r) return ["duração não suportada (use 10, 15, 20 ou 30)"];
  if (t.length < r[0] || t.length > r[1]) out.push("tamanho " + t.length + " fora de " + r[0] + "–" + r[1] + " caracteres");
  if (/^\s*(oi|olá|ola|e aí|e ai|fala,? (galera|pessoal)|bom dia|boa tarde|boa noite|hoje eu vou|vou te mostrar|conheça)\b/i.test(t)) out.push("abertura com 'oi'/apresentação");
  if (D) {
    const lh = D.labelHits(t, name), ch = D.clicheHits(t, name), ci = D.cartIssue(t, name), cl = D.claimIssues(t);
    if (lh.length) out.push("descreve rótulo/ficha técnica: " + lh.join(", "));
    if (ch.length) out.push("clichê/voz de locutor: " + ch.join(", "));
    if (ci) out.push("referência proibida: " + ci);
    if (cl.length) out.push("alegação não permitida: " + cl.join(", "));
  } else if (/\b(carrinho|link (abaixo|na bio))\b/i.test(t)) out.push("referência proibida (carrinho/link)");
  if (!t.endsWith(CTA)) out.push("não fecha com a CTA padrão do TikTok Shop");
  if ((t.match(/sacolinha/gi) || []).length !== 1) out.push("'sacolinha' deve aparecer exatamente 1 vez (na CTA)");
  const secEst = t.length / (CPS * 1.18); if (secEst < sec * 0.85 || secEst > sec * 0.925) out.push("fala estimada " + secEst.toFixed(1) + " s fora de 85%–92,5% de " + sec + " s"); if (secEst > sec - 0.4) out.push("fala estimada " + secEst.toFixed(1) + " s não cabe em " + sec + " s");
  return out;
}
function buildScript(input, sec, opts) {
  opts = opts || {}; sec = Number(sec); const r = CHARS[sec]; if (!r) throw new Error("NARRATION_DURATION: use 10, 15, 20 ou 30");
  const id = nicheOf(input), grp = NICHE_GROUP[id] || "generic", lib = LIB[grp], name = shortName(input), seed = String(opts.seed == null ? name : opts.seed);
  const attempts = [], ident = "Isso resolve: " + name + ".";
  /* v10.3.1: BUSCA por combinação (gancho × 1–3 frases) que caia na janela de tamanho/tempo — o preenchimento guloso falhava com nomes longos (422). Determinístico por seed; só avalia scriptIssues nas combinações com tamanho válido. */
  const lo = Math.max(r[0], Math.ceil(sec * 0.85 * CPS * 1.18)), hi = Math.min(r[1], Math.floor(sec * 0.925 * CPS * 1.18));
  const hooks = lib.hooks.map((h) => ({ h, o: hash(seed + "|h|" + h) })).sort((a, b) => a.o - b.o).map((x) => x.h);
  const L = lib.lines.map((l, i) => ({ l, o: hash(seed + "|l|" + i) })).sort((a, b) => a.o - b.o).map((x) => x.l), n = L.length;
  const mk = (hook, ls) => [hook, ident].concat(ls, [CTA]).join(" ");
  const done = (text, k, issues) => ({ ok: true, text, chars: text.length, range: r, sec, niche: id, group: grp, productName: name, attempts: k, estSeconds: Number((text.length / (CPS * 1.18)).toFixed(1)) });
  let k = 0, steps = 0, found = null;
  const dfs = (hook, from, ls) => { /* escolhe frases em ordem do embaralhamento (subsequência), poda por tamanho; teto de passos evita busca explosiva */
    if (found || steps > 60000) return;
    const t = mk(hook, ls);
    if (t.length >= lo && t.length <= hi) { k++; const is = scriptIssues(t, name, sec); if (attempts.length < 40) attempts.push({ text: t, issues: is }); if (!is.length) { found = t; return; } }
    if (t.length >= hi || ls.length >= 9) return;
    for (let x = from; x < n; x++) { steps++; if (found || steps > 60000) return; ls.push(L[x]); dfs(hook, x + 1, ls); ls.pop(); }
  };
  for (const hook of hooks) { steps = 0; dfs(hook, 0, []); if (found) return done(found, k); }
  if (!attempts.length) attempts.push({ text: mk(hooks[0], []), issues: ["nenhuma combinação de frases cabe na janela " + lo + "–" + hi + " caracteres com o nome '" + name + "'"] });
  const best = attempts.sort((a, b) => a.issues.length - b.issues.length)[0];
  return { ok: false, text: best.text, issues: best.issues, range: r, sec, niche: id, group: grp, productName: name, attempts: attempts.length };
}

/* ───────── 2) VOZ — masculina/feminina por nicho/produto (ids do catálogo de 60 vozes; o motor de TTS e os 60 ids NÃO são alterados) ───────── */
const VOICE_BY_GROUP = {
  fit: { gender: "male", ids: ["m01_roger_viral", "m22_callum_fitness", "m08_callum_energia"] },
  tools: { gender: "male", ids: ["m02_brian_impacto", "m04_liam_dinamico", "m01_roger_viral"] },
  tech: { gender: "male", ids: ["m23_will_tech", "m03_charlie_tiktok", "m01_roger_viral"] },
  watch: { gender: "male", ids: ["m02_brian_impacto", "m03_charlie_tiktok", "m22_callum_fitness"] },
  home: { gender: "female", ids: ["f01_aria_viral", "f19_jessica_ugc", "f04_laura_tiktok"] },
  beauty: { gender: "female", ids: ["f16_matilda_beauty", "f01_aria_viral", "f07_lily_moderna"] },
  fashion: { gender: "female", ids: ["f13_lily_boutique", "f01_aria_viral", "f07_lily_moderna"] },
  pet: { gender: "female", ids: ["f19_jessica_ugc", "f01_aria_viral", "f21_matilda_amiga"] },
  baby: { gender: "female", ids: ["f21_matilda_amiga", "f19_jessica_ugc", "f01_aria_viral"] },
  generic: { gender: "female", ids: ["f01_aria_viral", "f19_jessica_ugc", "f04_laura_tiktok"] }
};
function pickVoice(input, opts) {
  opts = opts || {}; const id = nicheOf(input), grp = NICHE_GROUP[id] || "generic", t = norm((input && input.title) + " " + (input && input.description)).toLowerCase();
  let g = VOICE_BY_GROUP[grp], gender = g.gender, reason = "nicho " + id;
  if (grp === "generic" || id === "generic") { /* fallback inteligente: pistas de público no título/descrição; sem pista, feminina ágil (utilidades/presentes) */
    if (/\b(masculin[oa]s?|homem|homens|para ele|barba|churrasco|treino|academia|ferramenta|bateria|carro)\b/.test(t)) { gender = "male"; g = VOICE_BY_GROUP.tools; reason = "pista de público masculino"; }
    else if (/\b(feminin[oa]s?|mulher|mulheres|para ela|maquiagem|cabelo|bolsa|decora\w*|organiza\w*)\b/.test(t)) { gender = "female"; g = VOICE_BY_GROUP.generic; reason = "pista de público feminino"; }
    else reason = "sem pista de nicho: padrão feminino ágil";
  }
  const voiceId = g.ids[hash(String(opts.seed == null ? shortName(input || {}) : opts.seed) + "voz") % g.ids.length];
  return { gender, voiceId, speed: gender === "male" ? 1.16 : 1.15, niche: id, group: grp, reason, direction: { energy: gender === "male" ? "energética, firme, de indicação direta" : "ágil, envolvente, próxima", avoid: "tom de locutor formal, pausas longas, leitura de ficha técnica" } };
}

/* ───────── 3) tempos de palavra (fal-ai/whisper chunk_level:"word" ou estimativa proporcional) ───────── */
function normalizeWords(raw) {
  const arr = Array.isArray(raw) ? raw : (raw && (raw.words || raw.chunks)) || [];
  const out = arr.map((w) => { const ts = w.timestamp || w.timestamps; const a = Number(w.start != null ? w.start : ts && ts[0]), b = Number(w.end != null ? w.end : ts && ts[1]); return { word: norm(w.word != null ? w.word : w.text), start: a, end: b }; })
    .filter((w) => w.word && isFinite(w.start) && isFinite(w.end) && w.end > w.start).sort((x, y) => x.start - y.start);
  for (let i = 1; i < out.length; i++) if (out[i].start < out[i - 1].end) out[i].start = out[i - 1].end; /* sem sobreposição */
  return out;
}
function estimateWords(text, durationSec, startSec) {
  const ws = norm(text).split(" "), tot = ws.reduce((s, w) => s + w.length + 1, 0); let t = startSec || 0; const span = durationSec;
  return ws.map((w) => { const d = span * (w.length + 1) / tot, o = { word: w, start: Number(t.toFixed(3)), end: Number((t + d).toFixed(3)) }; t += d; return o; });
}

/* ───────── 4) RITMO sem pausas mortas — lacunas > maxGap viram maxGap; devolve palavras re-temporizadas + segmentos p/ ffmpeg ───────── */
function tightenSpeech(words, opts) {
  opts = opts || {}; const maxGap = opts.maxGap == null ? 0.14 : opts.maxGap, lead = opts.lead == null ? 0.04 : opts.lead;
  const w = normalizeWords(words); if (!w.length) return { words: [], segments: [], removedSec: 0, durationSec: 0 };
  const out = [], segs = []; let shift = w[0].start - lead; if (shift < 0) shift = 0; let removed = shift;
  let segStart = Math.max(0, w[0].start - lead);
  out.push({ word: w[0].word, start: Number((w[0].start - shift).toFixed(3)), end: Number((w[0].end - shift).toFixed(3)) });
  /* v10.9 — opts.sentenceAdd (s): silêncio EXTRA no fim de cada frase (. ! ?) para alongar uma voz curta sem tocar nas palavras; vira 'gapBefore' do segmento seguinte (a montagem insere o silêncio) */
  const add = Number(opts.sentenceAdd) > 0 ? Number(opts.sentenceAdd) : 0; let pend = 0;
  for (let i = 1; i < w.length; i++) {
    const gap = w[i].start - w[i - 1].end, sentEnd = add > 0 && /[.!?]$/.test(w[i - 1].word); let cut = 0, brk = false, half = 0;
    if (gap > maxGap) { brk = true; half = maxGap / 2; cut = gap - maxGap; } else if (sentEnd) { brk = true; half = gap / 2; } /* corta o excesso: mantém maxGap de respiro natural */
    if (brk) {
      const sg = { from: Number(segStart.toFixed(3)), to: Number((w[i - 1].end + half).toFixed(3)) }; if (pend > 0) sg.gapBefore = Number(pend.toFixed(3)); segs.push(sg); segStart = w[i].start - half;
      pend = sentEnd ? add : 0; const net = cut - pend; shift += net; removed += net;
    }
    out.push({ word: w[i].word, start: Number((w[i].start - shift).toFixed(3)), end: Number((w[i].end - shift).toFixed(3)) });
  }
  { const sg = { from: Number(segStart.toFixed(3)), to: Number((w[w.length - 1].end + 0.05).toFixed(3)) }; if (pend > 0) sg.gapBefore = Number(pend.toFixed(3)); segs.push(sg); }
  return { words: out, segments: segs, removedSec: Number(removed.toFixed(3)), durationSec: Number((out[out.length - 1].end + 0.05).toFixed(3)), ffmpeg: segs.length === 1 ? "atrim=start=" + segs[0].from + ":end=" + segs[0].to + ",asetpts=PTS-STARTPTS" : segs.map((s, i) => "[0:a]atrim=start=" + s.from + ":end=" + s.to + ",asetpts=PTS-STARTPTS[a" + i + "]").join(";") + ";" + segs.map((s, i) => "[a" + i + "]").join("") + "concat=n=" + segs.length + ":v=0:a=1[vo]" };
}

/* ───────── 5) MIXAGEM — ducking suave só da trilha sob a fala; whoosh em barramento próprio, NUNCA duckado ───────── */
/* v10.7 — trilha AUDÍVEL: base −8 dB (antes −14) e ducking de só −5 dB (antes −9) sob a fala ⇒ a trilha fica ~13 dB abaixo da voz falando (clara, sem competir) e volta a −8 dB nos respiros. Whoosh continua em barramento próprio (nunca duckado). */
const DUCK = { depthDb: -3, attackMs: 20, releaseMs: 260, lookaheadS: 0.05, whooshGainDb: -4, musicBaseDb: -1, whooshMinGapS: 0.85 }; /* v11.0: trilha um pouco mais presente (v11.3: base −1 dB; ducking −3 dB mantido) */ /* v10.8: trilha MAIS alta (base −5 dB; ducking só −3 dB ⇒ ~8 dB abaixo da voz falando) e whoosh −4 dB (pico ≈ 0,54) */
function duckEnvelope(words, sec) {
  const w = normalizeWords(words), pts = [{ t: 0, db: 0 }];
  const regions = []; w.forEach((x) => { const a = Math.max(0, x.start - DUCK.lookaheadS), b = x.end + DUCK.releaseMs / 1000; const last = regions[regions.length - 1]; if (last && a <= last.b) last.b = Math.max(last.b, b); else regions.push({ a, b }); });
  regions.forEach((r) => { pts.push({ t: Number(Math.max(0, r.a - DUCK.attackMs / 1000).toFixed(3)), db: 0 }, { t: Number(r.a.toFixed(3)), db: DUCK.depthDb }, { t: Number(Math.min(sec, r.b - DUCK.releaseMs / 1000).toFixed(3)), db: DUCK.depthDb }, { t: Number(Math.min(sec, r.b).toFixed(3)), db: 0 }); });
  pts.push({ t: sec, db: 0 }); return { points: pts, regions: regions.map((r) => ({ from: Number(r.a.toFixed(3)), to: Number(Math.min(sec, r.b).toFixed(3)) })), depthDb: DUCK.depthDb };
}
function mixPlan(words, sec, cutTimes, opts) {
  opts = opts || {}; const env = duckEnvelope(words, sec);
  /* v10.7 — whoosh SÓ nas trocas de cena (cutTimes do plano/detectados): ordenados, únicos, dentro do vídeo e com intervalo ≥ 0,85 s entre si (corte colado em outro não repete o efeito) */
  let cuts = (cutTimes && cutTimes.length ? cutTimes : promptCutTimes(sec)).map(Number).filter((t) => isFinite(t) && t > 0.2 && t < sec - 0.2).sort((a, b) => a - b).filter((t, i, a) => i === 0 || t - a[i - 1] > 0.001);
  cuts = cuts.reduce((acc, t) => (acc.length && t - acc[acc.length - 1] < DUCK.whooshMinGapS - 1e-9 ? acc : acc.concat([t])), []);
  const whooshes = cuts.map((t) => ({ t: Number(Math.round(t * 30) / 30).toFixed(3) * 1, gainDb: DUCK.whooshGainDb, ducked: false })); /* cravado na grade de 30 quadros */
  return {
    music: { baseDb: DUCK.musicBaseDb, duck: { depthDb: DUCK.depthDb, attackMs: DUCK.attackMs, releaseMs: DUCK.releaseMs } },
    whooshBus: { ducked: false, events: whooshes, note: "barramento separado: não passa pelo sidechain, o whoosh das trocas mantém o nível cheio mesmo durante a fala" },
    envelope: env,
    /* entradas: 0 = voz (já com respiros cortados), 1 = trilha instrumental, 2 = barramento de whooshes (já posicionado nos cortes) */
    ffmpegGraph: "[0:a]asplit=2[vo][sc];[1:a]volume=" + DUCK.musicBaseDb + "dB[mus0];[mus0][sc]sidechaincompress=threshold=0.035:ratio=3:attack=" + DUCK.attackMs + ":release=" + DUCK.releaseMs + ":makeup=1[mus];[vo][mus][2:a]amix=inputs=3:normalize=0:duration=longest,alimiter=limit=0.95[out]"
  };
}
/* cortes do PROMPT (v10.2): 10 s = 10 cortes → 9 trocas internas. Em 10 s não há o que estimar: os blocos e os cortes extras são fixos pela régua do motor visual (alocação [0,1,1,1,0,1]).
 * O fornecedor pode desviar alguns décimos; a montagem aceita cortes detectados no vídeo real via opts.cutTimes. */
const PROMPT_CUTS = { 10: [1.5, 2.5, 3.5, 4.25, 5, 6, 7, 8.5, 9.25] };
function promptCutTimes(sec) {
  sec = Number(sec); if (PROMPT_CUTS[sec]) return PROMPT_CUTS[sec].slice();
  if (HP && HP.timeline && HP.allocateExtra && HP.RULER && HP.RULER[sec]) { const b = HP.timeline(sec), al = HP.allocateExtra(HP.RULER[sec]), out = []; for (let i = 0; i < b.length - 1; i++) { if (i > 0) out.push(b[i]); const k = (al[i] || 0) + 1; for (let j = 1; j < k; j++) out.push(Number((b[i] + (b[i + 1] - b[i]) * j / k).toFixed(2))); } return out; }
  return defaultCutTimes(sec);
}
function defaultCutTimes(sec) { /* aproximação: fronteiras dos blocos do motor visual; a montagem real deve passar os cortes exatos (cueTimeline) */
  if (HP && HP.timeline) { const t = HP.timeline(Number(sec)); return t.slice(1, -1); }
  const n = ({ 10: 6, 15: 7, 20: 8, 30: 9 })[sec] || 6, out = []; for (let i = 1; i < n; i++) out.push(Number((sec * i / n).toFixed(2))); return out;
}

/* ───────── 6) LEGENDAS dinâmicas curtas em ZONA SEGURA, abaixo do produto/rótulo ───────── */
/* PERFIL DE LEGENDAS TIKTOK SHOP (NEXORA_AI_Padrao_Legendas_TikTok_Shop.pdf v1.0 — padrão INTERNO recomendado, não exigência oficial do TikTok; validar em celulares reais com a âncora de compra ativa).
 * 1080×1920 • Montserrat Bold 54 px (48–60) • contorno preto 4 px • #FFFFFF com destaque #FFD700 • altura de linha 65 px • centro X=480 / Y=780 • caixa 660×180 em X 150–810, Y 690–870 • máx. 2 linhas •
 * 1 camada por vez • sem topo/rodapé • CTA substitui a legenda na MESMA caixa. Só para o perfil TikTok Shop (os perfis das outras plataformas ficam no NX_V5 e não são tocados). */
/* v10.7 — (ajuste do proprietário sobre o padrão v1.0 do PDF): fonte 48 px (antes 54; faixa 44–60), caixa 660×180 ABAIXO do produto (centro Y=1290, Y 1200–1380 = 62,5%–71,9% do quadro; o produto ancora em ~60% e a zona segura termina em 72,5% = 1392 px), blocos de 2–4 palavras por linha, máx. 2 linhas, sem palavra solta. */
const ZONE = { W: 1080, H: 1920, font: "Montserrat", fontPx: 36, fontMin: 36, fontMax: 60, strokePx: 4, shadowPx: 2, lineH: 49, cx: 480, cy: 1290, bbox: [150, 1200, 810, 1380], maxLines: 2, maxCueWords: 6, maxLineWords: 4, color: "#FFFFFF", highlight: "#FFD700", topo: 0.18, base: 0.725 };
/* largura ESTIMADA (conservadora) de Montserrat Bold em caixa-alta: letras 0,70 em; espaço 0,32 em; pontuação 0,32 em. O navegador mede o real (hidden-compose) e reduz a fonte até 48 px se preciso. */
const estW = (text, px) => { let w = 0; for (const ch of String(text)) w += (ch === " " ? 0.32 : /[.,!?;:'’-]/.test(ch) ? 0.32 : 0.70) * (px || ZONE.fontPx); return w; };
const boxW = () => ZONE.bbox[2] - ZONE.bbox[0], inkW = () => boxW() - 2 * ZONE.strokePx - 2 * ZONE.shadowPx; /* contorno e sombra entram na medição do bloco */
function wrapWords(ws, px) { /* quebra gulosa em linhas que cabem na caixa; devolve array de arrays de palavras */
  const lines = []; let cur = [];
  ws.forEach((w) => { const t = cur.concat([w]).join(" "); if (cur.length && estW(t, px) > inkW()) { lines.push(cur); cur = [w]; } else cur.push(w); }); if (cur.length) lines.push(cur); return lines;
}
/* quebra em blocos curtos e EQUILIBRADOS: ≤ 4 palavras por linha, ≤ 2 linhas, nunca 1 palavra sozinha numa linha quando o cue tem ≥ 4 palavras (5 → 3+2, 6 → 3+3, 7 → 4+3, 8 → 4+4); se a largura estimada não couber, devolve null */
function balanceLines(ws, px) {
  const n = ws.length, fit = (L) => L.every((l) => estW(l.join(" "), px) <= inkW());
  if (n <= ZONE.maxLineWords) { const one = [ws.slice()]; if (fit(one)) return one; }
  if (n >= 2 && n <= 2 * ZONE.maxLineWords) { const k = Math.ceil(n / 2), two = [ws.slice(0, k), ws.slice(k)]; if (two[1].length && fit(two)) return two; if (n >= 3) { const alt = [ws.slice(0, k - 1), ws.slice(k - 1)]; if (alt[0].length >= 2 && alt[1].length <= ZONE.maxLineWords && fit(alt)) return alt; } }
  return null;
}
const fitsBox = (ws, px) => balanceLines(ws, px) !== null;
function buildSubtitles(words, sec, opts) {
  opts = opts || {}; const w = normalizeWords(words), cues = [], ctaText = norm(opts.cta || CTA); let cur = [];
  const px=opts.premium?44:36;
  const nCta = ctaText.split(" ").length, firstCta = w.length - nCta, ctaSet = new Set(nCta > 0 && nCta <= w.length ? w.slice(firstCta) : []), sameSide = (a, b) => ctaSet.has(a) === ctaSet.has(b); /* a CTA nunca se mistura com a fala no mesmo bloco */
  const groups = []; const flush = () => { if (cur.length) { groups.push(cur.slice()); cur = []; } };
  w.forEach((x, i) => { /* acrescenta enquanto couber em ≤ 2 linhas de ≤ 4 palavras e ≤ 6 palavras; fecha em fim de frase */
    if (cur.length && (!sameSide(cur[0], x) || cur.length >= (opts.premium ? 3 : opts.v13 ? 5 : ZONE.maxCueWords) || !fitsBox(cur.concat([x]).map((y) => y.word.toUpperCase()), px))) flush();
    cur.push(x); if (/[.!?]$/.test(x.word) || (/,$/.test(x.word) && cur.length >= 3) || i === w.length - 1) flush();
  });
  /* v10.7 — sem palavra solta: grupo de 1 palavra puxa a última do anterior (se o anterior tiver ≥ 4), ou se funde ao seguinte/anterior quando cabe */
  const okGroup = (g) => fitsBox(g.map((y) => y.word.toUpperCase()), px) && g.length <= (opts.premium ? 3 : opts.v13 ? 5 : ZONE.maxCueWords) && g.every((y) => sameSide(g[0], y));
  for (let i = 0; i < groups.length && groups.length > 1; i++) { const g = groups[i]; if (g.length !== 1) continue; const pv = groups[i - 1], nx = groups[i + 1];
    if (pv && pv.length >= 4 && okGroup([pv[pv.length - 1]].concat(g))) { groups[i] = [pv.pop()].concat(g); }
    else if (nx && okGroup(g.concat(nx))) { groups.splice(i, 2, g.concat(nx)); i--; }
    else if (pv && okGroup(pv.concat(g))) { pv.push(g[0]); groups.splice(i, 1); i--; } }
  groups.forEach((g) => cues.push({ text: g.map((x) => x.word).join(" ").toUpperCase(), start: g[0].start, end: g[g.length - 1].end, words: g.slice() }));
  for (let i = 0; i < cues.length; i++) { const nx = cues[i + 1]; let end = Math.max(cues[i].end, cues[i].start + 0.32); if (nx) end = Math.min(end, nx.start - 0.02); else end = Math.min(sec, end + 0.25); cues[i].end = Number(Math.max(end, cues[i].start + 0.2).toFixed(3)); cues[i].start = Number(cues[i].start.toFixed(3)); }
  let wi = 0; cues.forEach((c) => { const idx = wi; wi += c.words.length; c.kind = idx >= firstCta ? "cta" : "fala"; }); /* a CTA é marcada pelas ÚLTIMAS palavras; ela SUBSTITUI a legenda (mesma caixa, 1 camada) */
  cues.forEach((c) => { c.parts = highlightParts(c); });
  cues.forEach((c) => { const txt = c.parts.map((p) => p.text), L = balanceLines(txt, px) || wrapWords(txt, px); let k = 0; c.lines = L.map((l) => l.map(() => c.parts[k++])); }); /* linhas já com as partes (texto + destaque) */
  if(opts.premium) for(const c of cues) c.fontPx=px;
  return { cues, ass: toAss(cues), zone: {...zoneInfo(),fontPx:px,fontMinPx:px,lineH:opts.premium?56:ZONE.lineH} };
}
/* destaque de cor (#FFD700): palavras COMERCIAIS primeiro (CTA/ação/novidade), senão a palavra-chave mais longa que não seja funcional; máx. 1 por cue (2 se o cue tiver ≥ 5 palavras) */
const HL = { rgb: ZONE.highlight, assBgr: "00D7FF", stroke: "#000000" };
const COMMERCIAL = new Set("sacolinha garanta garante escolha escolhe novidade favorito favorita praticidade detalhe detalhes conheça conheca confira descubra experimente aproveite presenteie qualidade diferencial".split(" "));
const STOP = new Set("a o as os um uma uns umas de da do das dos em na no nas nos por pra para com sem que se e é ou mas isso esse essa esses essas aqui ali já só mais muito muita bem seu sua seus suas meu minha eu você voce tá ta né ne ao aos à às pelo pela como quando onde também tambem".split(" "));
function highlightParts(c) {
  const ws = c.text.split(" "), clean = (w) => w.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase(), pick = new Set(); let best = -1, bl = 0;
  ws.forEach((w, i) => { const cw = clean(w); if (COMMERCIAL.has(cw) && cw.length <= 9) pick.add(i); else if (!STOP.has(cw) && cw.length >= 4 && cw.length <= 9 && cw.length > bl) { bl = cw.length; best = i; } });
  if (!pick.size && best >= 0) pick.add(best); const max = ws.length >= 5 ? 2 : 1; const keep = Array.from(pick).slice(0, max);
  return ws.map((w, i) => ({ text: w, hl: keep.indexOf(i) >= 0 }));
}
function zoneInfo() { const z = ZONE; return { xPx: z.cx, yPx: z.cy, fontPx: z.fontPx, fontMinPx: z.fontMin, maxLineWords: z.maxLineWords, lineH: z.lineH, bboxPx: z.bbox.slice(), bandTopPx: z.bbox[1], bandBasePx: z.bbox[3], safeTopPx: Math.round(z.H * z.topo), safeBasePx: Math.round(z.H * z.base), strokePx: z.strokePx, maxLines: z.maxLines, font: z.font }; }
const ts = (t) => { const m = Math.floor(t / 60), s = t % 60; return "0:" + String(m).padStart(2, "0") + ":" + s.toFixed(2).padStart(5, "0"); };
function toAss(cues) {
  const z = {...ZONE,font:cues[0]?.fontPx?"Nexora Caption":ZONE.font,fontPx:cues[0]?.fontPx||ZONE.fontPx}, zi = zoneInfo(); /* WrapStyle 2: sem quebra automática; as quebras (\N) vêm do módulo; Montserrat tem altura de linha natural ≈ 1,22 em ≈ 65,8 px a 54 px */
  const head = "[Script Info]\nScriptType: v4.00+\nPlayResX: " + z.W + "\nPlayResY: " + z.H + "\nWrapStyle: 2\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\nStyle: Cap," + z.font + " Bold," + z.fontPx + ",&H00FFFFFF,&H0000F0FF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1," + z.strokePx + "," + z.shadowPx + ",5,0,0,0,1\n\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n";
  const clr = (hl, t) => (hl ? "{\\c&H" + HL.assBgr + "&}" + t + "{\\c&HFFFFFF&}" : t), esc = (t) => String(t).replace(/[{}\\]/g, "");
  return head + cues.map((c) => "Dialogue: 0," + ts(c.start) + "," + ts(c.end) + ",Cap,,0,0,0,," + "{\\an5\\pos(" + zi.xPx + "," + (c.yPx || zi.yPx) + ")}" + (c.lines || [(c.parts || [{ text: c.text, hl: false }])]).map((l) => l.map((p) => clr(p.hl, esc(p.text))).join(" ")).join("\\N")).join("\n") + "\n";
}
function validateSubtitles(sub, sec) {
  const fails = [], z = ZONE, zi = sub.zone, bb = z.bbox;
  if (zi.fontPx < z.fontMin || zi.fontPx > z.fontMax) fails.push("fonte " + zi.fontPx + " px fora de " + z.fontMin + "–" + z.fontMax);
  if (zi.xPx !== z.cx || zi.yPx !== z.cy) fails.push("centro ≠ (" + z.cx + ", " + z.cy + ")");
  if (zi.safeBasePx < bb[3]) fails.push("caixa passa da zona segura de 72,5%"); if (bb[1] < zi.safeTopPx) fails.push("caixa acima da zona segura superior"); /* sem topo/rodapé: a caixa inteira fica no miolo do quadro */
  sub.cues.forEach((c, i) => {
    if (c.yPx != null && (!Number.isFinite(c.yPx) || c.yPx-90<zi.safeTopPx || c.yPx+90>zi.safeBasePx)) fails.push("fora da zona segura");
    const L = c.lines || [[{ text: c.text }]], wmax = Math.max.apply(null, L.map((l) => estW(l.map((p) => p.text).join(" "), zi.fontPx))), h = L.length * zi.lineH + 2 * z.strokePx + z.shadowPx;
    if (L.length > z.maxLines) fails.push("cue " + i + " com " + L.length + " linhas (máx. " + z.maxLines + ")");
    if (wmax + 2 * z.strokePx + 2 * z.shadowPx > bb[2] - bb[0] + 1e-6) fails.push("cue " + i + " mais larga que a caixa (" + Math.round(wmax) + " px)");
    if (h > bb[3] - bb[1]) fails.push("cue " + i + " mais alta que a caixa (" + h + " px)");
    if (L.some((l) => l.length > z.maxLineWords)) fails.push("cue " + i + " com linha de mais de " + z.maxLineWords + " palavras");
    if (c.words && c.words.length >= 4 && L.length > 1 && L.some((l) => l.length < 2)) fails.push("cue " + i + " com palavra solta numa linha");
    if (c.words && c.words.length > z.maxCueWords) fails.push("cue " + i + " com mais de " + z.maxCueWords + " palavras");
    if (c.end - c.start < 0.2) fails.push("cue " + i + " rápido demais para ler");
    if (i && c.start < sub.cues[i - 1].end - 1e-6) fails.push("cue " + i + " sobrepõe o anterior (1 camada por vez)");
    if (c.end > sec + 1e-6) fails.push("cue " + i + " ultrapassa o fim do vídeo");
  });
  return { ok: fails.length === 0, fails };
}


/* ───────── trilha instrumental local (catálogo tracks/catalog.json: licença CC0, sem custo, sem geração) ───────── */
const TRACK_NICHE = { fit: "fitness", tools: "ferramentas", tech: "tech", watch: "universal", home: "casa", beauty: "beleza", fashion: "universal", pet: "pet", baby: "casa", generic: "universal" };
function pickTrack(catalog, group, seed, minSec) {
  const list = (catalog && catalog.tracks) || [], want = TRACK_NICHE[group] || "universal", need = Number(minSec) || 10;
  let pool = list.filter((t) => t.energetic && t.duration >= need && (t.niches || []).indexOf(want) >= 0); if (!pool.length) pool = list.filter((t) => t.duration >= need && (t.niches || []).indexOf("universal") >= 0);
  if (!pool.length) return null; pool.sort((a, b) => (b.punch || 0) - (a.punch || 0)); pool = pool.slice(0, Math.min(5, pool.length));
  const t = pool[hash(String(seed) + "trilha") % pool.length]; return { id: t.id, path: t.path || "/" + t.file, title: t.title, bpm: t.bpm, rmsDb: t.rmsDb, license: t.license, niche: want };
}
/* ───────── orquestração ───────── */
const AIDA_SPEED_10 = 1.2;
const getP10 = () => { try { return require("./hidden-persuasion-10s.js"); } catch (_) { return (typeof self !== "undefined" && self.NX_HV_P10) || null; } };
const getAida = () => { try { return require("./hidden-aida-engine.js"); } catch (_) { return (typeof self !== "undefined" && self.NX_HV_AIDA) || null; } };
function planNarration(input, sec, opts) {
  opts = opts || {}; const profile = opts.profile === "aida" ? "aida" : "legacy", voice = pickVoice(input, opts); let script, aida = null, cta = CTA;
  if (profile === "aida") { /* perfil AIDA (opt-in): roteiro de N01–N50/C01–C30 com evidências; os demais perfis seguem intactos */
    const A = opts.engine === "v13" ? getP10() : (sec === 10 && opts.engine === "p10" && getP10()) || getAida(); if (!A) throw new Error("AIDA_ENGINE_UNAVAILABLE"); /* v11.0: engine "p10" = motor persuasivo independente de 10 s (mesmo contrato) */
    let r; try { r = (opts.rewrite && opts.measured) ? A.rewriteForTiming(input, sec, opts.rewrite, opts.measured, opts) : A.buildAidaScript(input, sec, opts); } catch (e) { r = { ok: false, status: "ENGINE_ERROR", reason: String(e && e.message || e) }; }
    if (!r.ok && opts.engine === "p10" && r.status !== "FAILED_TIMING") { const A2 = getAida(); if (A2 && A2 !== A) { r = A2.buildAidaScript(input, sec, Object.assign({}, opts, { rewrite: null, measured: null })); } } /* v11.1: se o motor persuasivo não gerar (lib/gate), cai no AIDA padrão — nunca devolve 422 por falha de módulo */
    if (!r.ok) return { profile, cutTimes: promptCutTimes(sec), track: null, script: { ok: false, issues: [r.reason || r.status].concat(r.issues || []), status: r.status, text: "", chars: 0, sec }, voice, aida: r, ttsRequest: null };
    aida = r; cta = r.ctaText; script = { ok: true, text: r.text, chars: r.chars, range: r.charWindow, sec, niche: r.niche, group: NICHE_GROUP[r.niche] || "generic", productName: r.productName, estSeconds: r.estSeconds, attempts: r.attempts };
    voice.direction = Object.assign({}, voice.direction, { aidaProfile: r.voiceProfile.id, aidaDirection: r.voiceProfile.direction, cadence: "ritmo colado: pausas entre frases ≤ 250 ms (excesso aparado no corte, sem remover palavras)" });
    if (sec === 10) voice.speed = AIDA_SPEED_10; /* 10 s é a janela mais apertada: usa o teto de velocidade do ElevenLabs (1,2); acima disso o servidor limita — a reescrita por medição cobre o resto */
  } else script = buildScript(input, sec, opts);
  const track = opts.catalog ? pickTrack(opts.catalog, script.group, opts.seed == null ? script.productName : opts.seed, sec) : null;
  return { profile, cta, cutTimes: promptCutTimes(sec), track, script, voice, aida, ttsRequest: { action: "submit_tts", text: script.text, voiceId: voice.voiceId, gender: voice.gender, speed: voice.speed }, then: "POST /api/generate {action:'transcribe_words', audio_url} → finalizeNarration(words, sec" + (profile === "aida" ? ", {profile:'aida', cta})" : ")") };
}
/* v10.3: a CTA tem de cair nos 2 s finais. Gancho continua imediato (lead de 0,04 s); se a fala terminar cedo, o respiro vai ANTES da CTA (gapBefore no segmento), nunca no começo. */
function placeCtaAtEnd(t, sec, opts) {
  const nCta = norm((opts && opts.cta) || CTA).split(" ").length, w = t.words; if (w.length <= nCta) return t;
  const target = (opts && opts.endPadSec != null ? opts.endPadSec : 0.35), extra = Math.min(3.2, sec - target - t.durationSec); if (extra <= 0.05) return t;
  const ctaStart = w[w.length - nCta].start; let acc = 0; const segs = [];
  t.segments.forEach((sg) => { const d = sg.to - sg.from, a0 = acc, a1 = acc + d; acc = a1;
    if (ctaStart > a0 + 0.02 && ctaStart < a1 - 0.02) { const cut = sg.from + (ctaStart - a0 - 0.03); segs.push({ from: sg.from, to: Number(cut.toFixed(3)) }, { from: Number(cut.toFixed(3)), to: sg.to, gapBefore: Number(extra.toFixed(3)) }); }
    else segs.push(Math.abs(ctaStart - a0) <= 0.05 ? { from: sg.from, to: sg.to, gapBefore: Number(extra.toFixed(3)) } : { from: sg.from, to: sg.to }); });
  if (!segs.some((x) => x.gapBefore)) return t;
  const words = w.map((x, i) => i >= w.length - nCta ? { word: x.word, start: Number((x.start + extra).toFixed(3)), end: Number((x.end + extra).toFixed(3)) } : x);
  return Object.assign({}, t, { words, segments: segs, durationSec: Number((t.durationSec + extra).toFixed(3)), ctaGapSec: Number(extra.toFixed(3)) });
}
/* v10.5 — AJUSTE FINO (perfil AIDA): quando a voz medida fica entre o piso da janela e 9,95 s (10 s) mas passa do teto (fim > dur − 0,3 s) ou da janela, em vez de abortar tenta, nesta ordem:
 *   1) aparar mais silêncio (pausas > 120 ms → 120 ms; só silêncio, palavras e ordem intactas);
 *   2) se ainda passar, uma correção de andamento MÍNIMA (≤ 4%, `rate`) aplicada na montagem (playbackRate) — as marcas de palavra e as legendas já saem escaladas.
 * Voz abaixo do piso da janela ou acima do limite de ajuste continua reprovando (reescrita por medição). Nada é cortado; o relatório diz exatamente o que foi aplicado. */
const FINE = { maxRate: 1.04, minRate: 0.93, upperVoiceSec: { 10: 9.95 }, relaxedLowSec: { 10: 6.5 }, relaxedUpperSec: { 10: 10.5 }, relaxedMaxRate: 1.12, retightenGap: 0.12, maxPadPerGap: 0.5 };
/* v10.9 — fallback RELAXADO largo (voz 6,0–11,5 s no 10 s; nunca aborta por variação de TTS): voz LONGA → escada de aparo de pausas (0,20 → 0,16 → 0,12 → 0,08 s) e, se preciso, andamento ≤ 10%; voz CURTA → silêncio extra no fim das frases (≤ 0,5 s cada, só silêncio) + andamento alongado ≥ 0,93; o que ainda sobrar abaixo do piso é aceito com aviso (cauda silenciosa). Palavras e ordem nunca mudam. */
function aidaFineAdjust(rawWords, sec, opts, tight, A) {
  const base = A.measureTiming(tight.words, sec), prof = A.library.durations[sec], lo = prof.voice_target_s[0], up = FINE.upperVoiceSec[sec] || prof.voice_target_s[1] + 0.25, capEnd = sec - prof.tail_min_s, relaxed = !opts.v13 && opts.relaxed === true;
  const floor = relaxed ? (FINE.relaxedLowSec[sec] || lo) : lo, maxRate = relaxed ? FINE.relaxedMaxRate : FINE.maxRate, upper = relaxed ? Math.max(up, FINE.relaxedUpperSec[sec] || up) : up;
  if (opts.v13 && sec===10 && base.voiceSec>=6.5 && base.fails.every(x=>x.startsWith("voz curta"))) {
    return {t:tight,timing:{...base,ok:true,fails:[],action:"ok",short:base.voiceSec<8.5},fine:null};
  }
  base.rawVoiceSec = base.voiceSec; if (base.ok || !(base.voiceSec >= floor - 1e-6 && base.voiceSec <= upper + 1e-6)) return { t: tight, timing: base, fine: null };
  let t = tight, timing = base, steps = [];
  const scale = (tt, rate) => { const sc = (x) => Number((x / rate).toFixed(3)); return Object.assign({}, tt, { words: tt.words.map((w) => ({ word: w.word, start: sc(w.start), end: sc(w.end) })), durationSec: sc(tt.durationSec), rate }); };
  /* voz LONGA: escada de aparo (aperta só o necessário; no relaxado vai até 0,08 s) */
  if (base.voiceSec > lo) for (const g of relaxed ? [0.2, 0.16, FINE.retightenGap, 0.08] : [0.2, 0.16, FINE.retightenGap]) {
    const t2 = tightenSpeech(rawWords, Object.assign({}, opts, { maxGap: g })), m2 = A.measureTiming(t2.words, sec);
    if (m2.voiceSec >= base.voiceSec - 1e-6 || m2.voiceSec < lo - 1e-6) continue;
    steps = [{ step: "aparar_pausas", maxGapSec: g, ganhoSec: Number((base.voiceSec - m2.voiceSec).toFixed(3)) }]; t = t2; timing = m2; if (m2.ok) break;
  }
  if (!timing.ok && timing.voiceSec > lo - 1e-6) { /* andamento mínimo: leva o fim a (teto − 0,03 s) */
    const rate = Number((timing.endSec / (capEnd - 0.03)).toFixed(4));
    if (rate > 1 && rate <= maxRate + 1e-9) { t = scale(t, rate); timing = A.measureTiming(t.words, sec); steps.push({ step: "andamento_minimo", rate, percentual: Number(((rate - 1) * 100).toFixed(2)) }); }
  }
  /* voz CURTA (só relaxado): silêncio extra no fim das frases, depois andamento alongado */
  if (!timing.ok && relaxed && timing.voiceSec < lo) {
    const need = lo + 0.05 - timing.voiceSec, k = Math.max(0, t.words.filter((w, i) => i < t.words.length - 1 && /[.!?]$/.test(w.word)).length);
    if (k > 0 && need > 0) {
      const add = Number(Math.min(FINE.maxPadPerGap, need / k).toFixed(3)), t3 = tightenSpeech(rawWords, Object.assign({}, opts, { maxGap: opts.maxGap == null ? 0.25 : opts.maxGap, sentenceAdd: add })), m3 = A.measureTiming(t3.words, sec);
      if (m3.voiceSec > timing.voiceSec && m3.endSec <= capEnd + 1e-6) { t = t3; timing = m3; steps.push({ step: "silencio_entre_frases", extraPorFraseSec: add, frases: k, ganhoSec: Number((m3.voiceSec - base.voiceSec).toFixed(3)) }); }
    }
    if (!timing.ok && timing.voiceSec < lo) {
      const rate = Number(Math.max(FINE.minRate, timing.voiceSec / (lo + 0.05)).toFixed(4));
      if (rate < 1) { t = scale(t, rate); timing = A.measureTiming(t.words, sec); steps.push({ step: "andamento_alongado", rate, percentual: Number(((rate - 1) * 100).toFixed(2)) }); }
    }
    if (!timing.ok && timing.fails.length && timing.fails.every((x) => /voz curta/.test(x))) { timing.relaxedFails = timing.fails.slice(); timing.fails = []; timing.ok = true; timing.relaxed = true; steps.push({ step: "aceito_relaxado", voiceSec: timing.voiceSec, aviso: "voz abaixo de " + lo + " s — vídeo montado com cauda em silêncio" }); }
  }
  timing.rawVoiceSec = base.voiceSec;
  if (!timing.ok) return { t: tight, timing: base, fine: { applied: false, tried: steps } };
  timing.fineAdjusted = true; return { t, timing, fine: { applied: true, steps, from: { voiceSec: base.voiceSec, endSec: base.endSec } } };
}
const bands = { tiktok:[1290,1080,860,620], instagram:[1240,1030,820,600],
  facebook:[1260,1050,840,600], youtube:[1210,1000,790,580], whatsapp:[1290,1050,810], site:[1290,1050,810] };
function position(sub, platform, scenes, sec) {
  if (!Array.isArray(bands[platform]) || !Array.isArray(scenes)) throw Error("SCENE_MAP_REQUIRED");
  let until = 0;
  for (const s of scenes) {
    if (![s.start,s.end].every(Number.isFinite) || s.start !== until || s.end <= s.start ||
        !Array.isArray(s.boxes) || s.boxes.some(b => !Array.isArray(b) || b.length!==4 ||
          !b.every(Number.isFinite) || b[0]<0 || b[1]<0 || b[2]>1080 || b[3]>1920 || b[0]>=b[2] || b[1]>=b[3]))
      throw Error("INVALID_SCENE");
    until=s.end;
  }
  if (until < sec) throw Error("SCENE_GAP");
  const cues = sub.cues.map(c => {
    const boxes = scenes.filter(s=>s.start<c.end && s.end>c.start).flatMap(s=>s.boxes);
    const y = bands[platform].find(y=>boxes.every(([l,t,r,b])=>r<138 || l>822 || b<y-102 || t>y+102));
    if (!y) throw Error("NO_SAFE_CAPTION_POSITION");
    return {...c,yPx:y};
  });
  return {...sub,cues,ass:toAss(cues)};
}
function checkCTA(raw, expected, uncertain) {
  const token = x => norm(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .replace(/[^a-z0-9]/g,"").replace(/^(clique|click|clicke)$/,"clica").replace(/^para$/,"pra");
  const words = Array.isArray(raw) ? raw : raw?.words || raw?.chunks || [];
  const w = normalizeWords(words), target = norm(expected).split(" ").map(token).filter(Boolean);
  const last = w.slice(-target.length);
  if (uncertain || !target.length || !w.length || w.length!==words.length ||
      words.some(x=>x.confidence != null && Number(x.confidence)<0.7) ||
      w.some(x=>x.start<0 || x.end<=x.start)) return "review";
  if (last.length===target.length && last.every((x,i)=>token(x.word)===target[i]))
    return last.some((x,i)=>i && x.start-last[i-1].end>0.6) ? "review" : "complete";
  return last.some(x=>target.some(t=>t.length>=4 && token(x.word)===t)) ? "review" : "absent";
}

function finalizeNarration(rawWords, sec, opts) {
  opts = opts || {}; const aidaMode = opts.profile === "aida";
  /* AIDA: sem inserir respiro artificial antes da CTA e sem cortar palavras — só silêncio inicial/lacunas > 0,25 s (pausa dramática do Manual: 100–250 ms) são aparados; a medição real decide */
  const tight0 = tightenSpeech(rawWords, aidaMode ? Object.assign({}, opts, { maxGap: opts.maxGap == null ? 0.25 : opts.maxGap }) : opts); let t = aidaMode ? tight0 : placeCtaAtEnd(tight0, sec, opts), timing = null, fine = null;
  if (aidaMode) { const A = getAida(); if (A) { const adj = aidaFineAdjust(rawWords, sec, opts, tight0, A); t = adj.t; timing = adj.timing; fine = adj.fine; } else timing = { ok: false, fails: ["motor AIDA indisponível"] }; }
  /* v10.7 — o fechamento (CTA) tem de estar COMPLETO na transcrição: no modo relaxado não se monta um vídeo cuja fala termina antes da CTA */
  let ctaComplete = null, ctaStatus;
  if (aidaMode) {
    ctaStatus = checkCTA(rawWords, opts.cta || CTA, opts.uncertain);
    ctaComplete = ctaStatus === "complete";
    if (!ctaComplete && (opts.v13 || opts.relaxed || opts.requireCTA)) {
      timing = {...timing,ok:false,fails:timing.fails.concat("CTA "+ctaStatus),
        action:ctaStatus==="review" ? "review_asr" : "retry_voice"};
      fine = {...fine,ctaIncomplete:true};
    }
  }
  const sub = buildSubtitles(t.words, sec, opts), mix = mixPlan(t.words, sec, opts.cutTimes, opts);
  let endGapSec = Number((sec - t.durationSec).toFixed(2)), ctaCue = sub.cues.filter((c) => c.kind === "cta")[0], ctaOk = Boolean(ctaCue) && ctaCue.start >= sec - 2.6 && endGapSec <= 0.8;
  if (aidaMode) { const A0 = getAida(), actionStart = A0 && A0.library.durations[sec] ? A0.library.durations[sec].phase_boundaries_s[3] : sec - 2.6; ctaOk = Boolean(ctaCue) && ctaCue.start >= actionStart - 0.6 && ctaCue.end <= sec - 0.3 + 1e-6; } /* AIDA: a CTA ocupa a fase de AÇÃO da biblioteca e termina com margem ≥ 0,3 s */
  const out = { endGapSec, ctaInLast2s: ctaOk, fillRatio: Number(((t.durationSec - (t.ctaGapSec || 0)) / sec).toFixed(3)), fillOk: (t.durationSec - (t.ctaGapSec || 0)) >= sec * 0.85 && (t.durationSec - (t.ctaGapSec || 0)) <= sec * 0.93, ctaGapSec: t.ctaGapSec || 0, speech: t, subtitles: sub, subtitleCheck: validateSubtitles(sub, sec), mix, voiceFits: t.durationSec <= sec - 0.1 };
  if (aidaMode) { out.profile = "aida"; out.timing = timing; out.fineAdjust = fine; out.ctaStatus = ctaStatus; out.ctaComplete = ctaComplete; out.voiceFits = timing.ok; out.fillOk = timing.ok; out.trimmedSilenceSec = t.removedSec; out.audioCut = false; }
  return out;
}
const API = { position, checkCTA, CTA, CHARS, LIB, VOICE_BY_GROUP, DUCK, ZONE, buildScript, scriptIssues, pickVoice, normalizeWords, estimateWords, tightenSpeech, duckEnvelope, mixPlan, defaultCutTimes, promptCutTimes, pickTrack, buildSubtitles, highlightParts, HL, estW, wrapWords, validateSubtitles, toAss, planNarration, finalizeNarration, aidaFineAdjust, FINE };
if (typeof module !== "undefined" && module.exports) module.exports = API; else if (typeof self !== "undefined") self.NX_HV_NARR = API; /* navegador: window.NX_HV_NARR (usado só nas etapas puras de ritmo/mixagem/legenda) */
})();
