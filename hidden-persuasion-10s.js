/* NEXORA — MOTOR INDEPENDENTE DE NARRAÇÃO PERSUASIVA DE 10 s + SINCRONIA DE LEGENDAS (v11.0)
 * Dedicado SÓ ao vídeo oculto de 10 s. Não altera o motor AIDA nem os perfis legacy: é escolhido por opts.engine === "p10".
 * 1) TEXTO: 10 padrões de persuasão (erro/oportunidade de preço, cético convertido, dor irritante, antes e depois, segredo, review sincero,
 *    FOMO responsável, comparativo, rotina/presente, teste extremo). Abre NO MEIO DA AÇÃO (1ª sílaba já é o gancho: sem "oi"/apresentação),
 *    foca a transformação/benefício prático, concorda gênero (essa creatina / esse fone), frases curtas e encadeadas (sem respiros longos)
 *    e FECHA SEMPRE com a CTA "Clica na sacolinha!". Nenhuma alegação inventada: preço/oferta só com evidência (price_fresh / promotion_active);
 *    benefício/diferencial só dos fatos verificados; "carrinho" nunca é usado (regra do projeto: só "sacolinha").
 * 2) SINCRONIA: syncFin() realinha os blocos de legenda ao áudio REAL (palavras do ASR já ajustadas): entrada ~60 ms antes da 1ª palavra, sem lacunas
 *    de piscar entre blocos, duração mínima legível, nenhum bloco cruza o fim da frase e a CTA final fica visível até o fechamento do vídeo.
 * Mesmo contrato do motor AIDA (buildAidaScript / rewriteForTiming) para entrar no fluxo existente sem mudar rota nem montagem. */
(function () {
"use strict";
const SEC = 10, CTA = "Clica na sacolinha!", CTA_ID = "C00";
/* v11.1: require SEMPRE com literal — o bundler do Cloudflare (esbuild) só resolve require("./x.js") literal; o require com variável virava null no Worker ("biblioteca de vozes/nichos indisponível"). Resolução tardia evita problema de ciclo com o motor de narração. */
const root = typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : {});
const getA = () => { try { return require("./hidden-aida-engine.js"); } catch (_) { return root.NX_HV_AIDA || null; } };
const getN = () => { try { return require("./hidden-narration-engine.js"); } catch (_) { return root.NX_HV_NARR || null; } };
const hash = (s) => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

/* ───── concordância de gênero (heurística pela 1ª palavra do nome; independente do AIDA) ───── */
const MASC_A = new Set("dia mapa sofa sofá aroma plasma cinema sistema problema programa clima tema pijama drama poema guarana guaraná tapa".split(" "));
function isFem(name) { const w = String(name || "").trim().split(/\s+/)[0].toLowerCase().replace(/[^a-zà-ú]/g, ""); if (!w || MASC_A.has(w)) return false; return /(ção|são|dade|tude|gem|ez)$/.test(w) || /a$/.test(w); }
function tokens(name) { const f = isFem(name); return { P: name, ESSE: (f ? "essa " : "esse ") + name, NESSE: (f ? "nessa " : "nesse ") + name, O: f ? "a" : "o", DO: f ? "da" : "do", ELE: f ? "ela" : "ele", ELE_C: f ? "Ela" : "Ele" }; }
const fill = (tpl, T, F) => { const o = String(tpl).replace(/\{([A-Z_]+)\}/g, (m, k) => (T[k] != null ? T[k] : (F && F[k] != null ? F[k] : m))); return o.charAt(0).toUpperCase() + o.slice(1); }; /* 1ª letra sempre maiúscula ("Essa creatina…") */

/* ───── 10 padrões de persuasão (hook = 1ª frase, no meio da ação; mid = frases de transformação/benefício, em ordem; needs = evidência exigida) ───── */
const PATTERNS = [
  { id: "P01", name: "Erro/oportunidade de preço", needs: ["price_fresh"], hooks: ["Para tudo! Olha esse valor!", "Espera! Confere essa condição!"], mid: ["{ESSE} está com uma condição boa hoje.", "Dá pra levar sem pesar no bolso.", "Confere os detalhes na loja."] },
  { id: "P02", name: "Cético convertido", needs: [], hooks: ["Duvidou? Então repara nisso!", "Achou que não ia funcionar? Olha!"], mid: ["{ESSE} entra na rotina sem complicação.", "{ELE_C} muda o jeito de fazer o dia a dia.", "Dá pra ver o capricho de perto."] },
  { id: "P03", name: "Solução de dor irritante", needs: [], hooks: ["Chega de perder tempo com isso!", "Cansou dessa dor de cabeça? Para!"], mid: ["{ESSE} simplifica o seu dia.", "{BEN_S}", "É prático desde o primeiro uso."] },
  { id: "P04", name: "Antes e depois", needs: [], hooks: ["Antes era trabalho. Agora é simples!", "Antes complicado, agora fácil!"], mid: ["Com {O} {P}, a rotina muda.", "{BEN_S}", "É só usar e perceber a diferença."] },
  { id: "P05", name: "Segredo escondido", needs: [], hooks: ["O segredo está nesse detalhe!", "Presta atenção nesse detalhe aqui!"], mid: ["{ESSE} faz diferença no dia a dia.", "{DIF_S}", "Quem repara nisso escolhe melhor."] },
  { id: "P06", name: "Review sincero", needs: [], hooks: ["Sendo bem sincero: repara nisso!", "Sem enrolação: olha isso aqui!"], mid: ["{ESSE} chama atenção pelos detalhes.", "{BEN_S}", "Vale conferir com calma."] },
  { id: "P07", name: "FOMO responsável", needs: [], hooks: ["Não deixa isso passar direto!", "Segura! Isso aqui vale ver!"], mid: ["Vale conferir {O} {P} agora.", "{ELE_C} pode facilitar o seu dia.", "Dá uma olhada antes de rolar."] },
  { id: "P08", name: "Comparativo", needs: [], hooks: ["Compara com o que você usa!", "Põe do lado do que você tem!"], mid: ["{ESSE} entrega mais praticidade.", "{DIF_S}", "Repara na diferença de perto."] },
  { id: "P09", name: "Rotina / presente", needs: [], hooks: ["Pra rotina ou pra presentear!", "Serve pra você ou pra dar de presente!"], mid: ["{ESSE} cai bem em qualquer momento.", "{BEN_S}", "É o tipo de escolha que agrada."] },
  { id: "P10", name: "Teste extremo", needs: [], hooks: ["Testando isso na hora!", "Vem comigo testar isso aqui!"], mid: ["Dá pra ver {O} {P} em ação.", "{BEN_S}", "{ELE_C} acompanha o seu ritmo."] }
];
const FILLERS = ["Repara nos detalhes.", "Dá pra imaginar no seu dia.", "É simples de entender.", "Fica fácil escolher assim.", "Olha de perto e decide."];

const CLAIM_RX = /\b(garantid[oa]|100%|resultado garantido|mais vendido|menor pre[cç]o|exclusiv[oa]s?|viral|cura|milagr\w+|aprovad[oa] por)\b/i;
const BAD_RX = /^\s*(oi|olá|ola|e aí|e ai|bom dia|boa tarde|boa noite|hoje eu vou|vou te mostrar|conheça|apresento)\b|\b(carrinho|link (abaixo|na bio))\b|olha só/i;
function issues(text, name, A) {
  const t = norm(text), out = [];
  if (/\{[A-Z_]+\}/.test(t)) out.push("placeholder não resolvido");
  if (!t.endsWith(CTA) || (t.match(/sacolinha/gi) || []).length !== 1) out.push("CTA final ausente/duplicada");
  if (BAD_RX.test(t)) out.push("abertura/termo proibido"); if (CLAIM_RX.test(t.replace(CTA, ""))) out.push("alegação sem comprovação");
  const sents = t.split(/(?<=[.!?])\s+/).map((x) => x.toLowerCase()); if (new Set(sents).size !== sents.length) out.push("frase repetida");
  if (name) { const k = t.toLowerCase().split(name.toLowerCase()).length - 1; if (name.split(" ").length >= 2 && k > 1) out.push("nome do produto repetido"); if (k < 1) out.push("produto não citado"); const m = /(^|[.!?] )(Ele|Ela) /.exec(t); if (m && k >= 1 && t.toLowerCase().indexOf(name.toLowerCase()) > m.index) out.push("pronome antes do nome do produto"); }
  if (A && A.textIssues) { try { out.push.apply(out, A.textIssues(t, name, SEC, CTA, [0, 1e9]).filter((x) => !/tamanho/.test(x))); } catch (_) { /* usa só as regras locais */ } }
  return out;
}

/* ───── geração ───── */
const aim = (A) => (A && A.aimSec ? A.aimSec(A.library.durations[SEC]) : 9.15);
function build(input, sec, opts) {
  opts = opts || {}; sec = Number(sec) || SEC; const A = getA(); if (sec !== SEC) return { ok: false, status: "P10_ONLY_10S", reason: "motor persuasivo dedicado a 10 s", sec };
  if (!A) return { ok: false, status: "AIDA_LIB_UNAVAILABLE", reason: "biblioteca de vozes/nichos indisponível", sec };
  const el = A.eligibility(input || {}); if (!el.ok) return { ok: false, status: el.status, reason: el.reason, sec };
  const facts = A.collectFacts(input), ev = A.evidenceSet(input, facts), niche = A.nicheOf(input), nm = A.NICHE_MAP[niche];
  const name = norm((input.productName || input.title || "")).split(" ").slice(0, 5).join(" ") || "produto", seed = String(opts.seed == null ? name : opts.seed), T = tokens(name);
  const F = { BEN_S: "", DIF_S: "" }, ben = facts.beneficios && facts.beneficios[0], dif = facts.diferenciais && facts.diferenciais[0];
  const fl = (s) => String(s).replace(/[.!?]+$/, "");
  const hasBen = Boolean(ben), hasDif = Boolean(dif), benS = hasBen ? "Você ganha " + fl(ben) + "." : "", difS = hasDif ? "O diferencial é " + fl(dif) + "." : "";
  let target = Math.round(opts.targetChars || A.TARGET_CHARS[SEC]), narrow = opts.narrow === true; const calib = Number(opts.calibCps);
  if (!opts.targetChars && calib >= 8 && calib <= 30) { target = Math.min(target, Math.round(aim(A) * calib * 0.99)); narrow = true; }
  const model = opts.model && Number(opts.model.cpsSpeech) > 0 ? opts.model : null; if (model) narrow = false;
  const win = A.charWindow(SEC, target, narrow), predict = (t) => t.length / model.cpsSpeech + Math.max(0, (t.match(/[.!?]/g) || []).length - 1) * (Number(model.pause) || 0.25);
  const avoid = new Set(opts.avoidPatterns || []);
  const pats = PATTERNS.filter((p) => p.needs.every((n) => ev.has(n))).map((p) => ({ p, o: hash(seed + "|p10|" + p.id) + (avoid.has(p.id) ? 1e10 : 0) })).sort((a, b) => a.o - b.o).map((x) => x.p);
  let best = null;
  for (const p of pats.slice(0, 8)) {
    const hooks = p.hooks.map((h, i) => ({ h, o: hash(seed + "|h|" + p.id + i) })).sort((a, b) => a.o - b.o).map((x) => x.h);
    const pool = p.mid.map((s) => fill(s, T, { BEN_S: benS, DIF_S: difS })).filter(Boolean).concat(FILLERS.map((x, i) => ({ x, o: hash(seed + "|f|" + p.id + i) })).sort((a, b) => a.o - b.o).slice(0, 3).map((z) => z.x));
    for (const hk of hooks) {
      const n = pool.length, idxs = []; /* subconjuntos ordenados de 1..5 frases (mid primeiro, depois fillers) */
      const rec = (from, acc) => {
        if (acc.length) { const text = norm([hk].concat(acc.map((i) => pool[i]), [CTA]).join(" ")); if (text.length >= win[0] && text.length <= win[1] && !issues(text, name, A).length) { const diff = model ? Math.round(Math.abs(predict(text) - aim(A)) * 100) : Math.abs(text.length - target); if (!best || diff < best.diff) best = { text, p, hk, sents: acc.map((i) => pool[i]), diff }; } }
        if (acc.length >= 5) return; for (let i = from; i < n; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); }
      };
      rec(0, []); void idxs;
    }
  }
  if (!best && !opts._wide) return build(input, sec, Object.assign({}, opts, { _wide: true, narrow: false, wideWin: true, calibCps: 0, targetChars: target }));
  if (!best) return { ok: false, status: "FAILED_TIMING", reason: "nenhuma combinação persuasiva cabe na janela " + win[0] + "–" + win[1] + " caracteres", sec, issues: [] };
  const text = best.text, words = text.split(" ").length, voiceIdx = nm.voice;
  const res = { ok: true, status: "SCRIPT_READY", engine: "p10", profile: "aida", sec, text, chars: text.length, words, targetChars: target, charWindow: win, estSeconds: Number((text.length / A.CPS).toFixed(2)),
    templateId: best.p.id, templateName: best.p.name, ctaId: CTA_ID, ctaText: CTA, hook: best.hk, voiceProfile: { id: "V" + String(voiceIdx + 1).padStart(2, "0"), direction: A.library.voice_profiles[voiceIdx] }, niche, nicheLabel: nm.label, neutral: !ev.has("claim_support"),
    evidence: { level: ev.has("claim_support") ? facts.source : "neutral", flags: Array.from(ev).sort() }, productName: name, seed, attempts: 1,
    phases: [{ phase: "attention", text: best.hk }, { phase: "interest", text: best.sents.join(" ") }, { phase: "action", text: CTA }],
    publish: ev.has("product_anchor_verified") ? { ready: true } : { ready: false, reason: "âncora do SKU não verificada — não publicar como TikTok Shop até validar" } };
  try { res.qa = A.qaScore(res, opts); } catch (_) { res.qa = { score: 0, band: "n/d", hardOk: true }; } if (!res.qa) res.qa = { score: 0, band: "n/d", hardOk: true };
  return res;
}
/* reescrita por duração real: mesma matemática do AIDA (velocidade média ponderada de TODAS as tentativas; −1,5% extra se a voz passar de ~10,5 s) */
function rewrite(input, sec, prev, measured, opts) {
  opts = opts || {}; const A = getA(), attempt = (Number(prev && prev.attempt) || 1) + 1; if (attempt > 3) return { ok: false, status: "FAILED_TIMING", reason: "3 tentativas esgotadas — revisão humana", attempt: attempt - 1, sec };
  const m = measured && measured.voiceSec ? measured : null; if (!m) return { ok: false, status: "FAILED_TIMING", reason: "sem medição real do TTS", attempt: attempt - 1, sec };
  const prevChars = prev.chars || A.TARGET_CHARS[SEC], obs = [{ chars: prevChars, voiceSec: m.voiceSec, pauseSec: Number(m.pauseSec) || 0, pauseCount: Number(m.pauseCount) || 0, w: 2 }].concat((Array.isArray(m.history) ? m.history : []).filter((h) => h && h.chars > 0 && h.voiceSec > 0).slice(0, 3).map((h) => Object.assign({ w: 1 }, h)));
  const sumC = obs.reduce((a, o) => a + o.chars * o.w, 0), sumV = obs.reduce((a, o) => a + o.voiceSec * o.w, 0), sumP = obs.reduce((a, o) => a + o.pauseSec * o.w, 0), cntP = obs.reduce((a, o) => a + o.pauseCount * o.w, 0), cps = sumC / sumV, over = m.voiceSec > SEC * 1.05;
  const tgt = Math.round(Math.max(prevChars * 0.6, Math.min(prevChars * 1.4, aim(A) * cps * 0.99 * (over ? 0.985 : 1))));
  const r = build(input, SEC, Object.assign({}, opts, { targetChars: tgt, narrow: true, model: { cpsSpeech: Number((sumC / Math.max(1, sumV - sumP)).toFixed(3)), pause: Number((cntP > 0 ? sumP / cntP : 0.25).toFixed(3)) }, seed: (opts.seed == null ? "p10" : opts.seed) + "|r" + attempt, avoidPatterns: prev.templateId ? [prev.templateId] : [] }));
  r.attempt = attempt; r.rewrite = { from: prev.chars, toTarget: tgt, cps: Number(cps.toFixed(2)), observations: obs.length, overrun: over, reason: m.fails }; r.calibCps = Number(cps.toFixed(2)); return r;
}

/* ───── SINCRONIA das legendas com o áudio real ───── */
const SYNC = { lead: 0.06, hold: 0.12, join: 0.4, minDur: 0.5, ctaTail: 0.9, endMargin: 0.05 };
function syncCues(cues, sec, words) {
  const out = cues.map((c) => Object.assign({}, c)), W = (words || []).filter((w) => isFinite(w.start) && isFinite(w.end));
  for (let i = 0; i < out.length; i++) {
    const c = out[i], first = c.words && c.words[0] ? c.words[0].start : c.start, last = c.words && c.words.length ? c.words[c.words.length - 1].end : c.end, prevEnd = i ? (out[i - 1].words && out[i - 1].words.length ? out[i - 1].words[out[i - 1].words.length - 1].end : out[i - 1].start) : 0; /* início nunca depois da 1ª palavra: só respeita o fim da fala anterior (o respiro da anterior é aparado depois) */
    c.start = Number(Math.max(prevEnd + 0.01, first - SYNC.lead, 0).toFixed(3)); c.end = Number((last + SYNC.hold).toFixed(3));
    if (c.end <= c.start) c.end = Number((c.start + 0.2).toFixed(3));
  }
  for (let i = 0; i < out.length; i++) {
    const c = out[i], nx = out[i + 1], limit = nx ? Math.max(c.end, nx.start - 0.02) : sec - SYNC.endMargin;
    if (nx && nx.start - c.end <= SYNC.join) c.end = Number((nx.start - 0.02).toFixed(3)); /* sem lacuna de piscar entre blocos contínuos */
    if (c.end - c.start < SYNC.minDur) c.end = Number(Math.min(limit, c.start + SYNC.minDur).toFixed(3));
    if (nx && c.end > nx.start - 0.02) c.end = Number(Math.max(c.start + 0.2, nx.start - 0.02).toFixed(3));
  }
  const lastC = out[out.length - 1]; if (lastC) { const vEnd = W.length ? W[W.length - 1].end : lastC.end; lastC.end = Number(Math.min(sec - SYNC.endMargin, Math.max(lastC.end, vEnd + SYNC.ctaTail)).toFixed(3)); } /* a CTA fica na tela até o fechamento */
  return out;
}
function sentenceCuts(cues) { /* blocos que terminam SEM pontuação de fim de frase e são seguidos de bloco que começa a frase seguinte, i.e. corte no meio da frase por falta de espaço */
  let n = 0; for (let i = 0; i < cues.length - 1; i++) { const t = cues[i].words ? cues[i].words[cues[i].words.length - 1].word : cues[i].text; if (!/[.!?,;:]$/.test(t) && cues[i].kind === cues[i + 1].kind) n++; } return n;
}
function syncFin(fin, sec) {
  const N = getN(); if (!N || !fin || !fin.subtitles) return fin; sec = Number(sec) || SEC;
  const cues = syncCues(fin.subtitles.cues, sec, fin.speech && fin.speech.words);
  fin.subtitles = Object.assign({}, fin.subtitles, { cues, ass: N.toAss ? N.toAss(cues) : fin.subtitles.ass });
  fin.subtitleCheck = N.validateSubtitles(fin.subtitles, sec); fin.sync = { engine: "p10", cues: cues.length, midSentenceCuts: sentenceCuts(cues), ctaVisibleUntilSec: cues.length ? cues[cues.length - 1].end : 0 };
  return fin;
}

const API = { SEC, CTA, CTA_ID, PATTERNS, FILLERS, SYNC, isFem, tokens, issues, build, buildAidaScript: build, rewrite, rewriteForTiming: rewrite, syncCues, syncFin, sentenceCuts };
if (typeof module !== "undefined" && module.exports) module.exports = API; else if (typeof self !== "undefined") self.NX_HV_P10 = API;
})();
