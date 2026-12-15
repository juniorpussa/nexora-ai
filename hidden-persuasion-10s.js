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
/* v11.3 — 10 gatilhos curtos de conversão. hook = 1ª frase (já no meio da ação, sem saudação); mid = frases curtas na ordem; corpo total 20–28 palavras (~8,5–9,2 s) com CTA fixa.
 * Linhas "?CHAVE|texto" só entram se o dado REAL existir (PRICE, DISC, CUPOM, FRETE vêm do anúncio); sem dado real nunca há valor, % , cupom nem frete grátis — só "oferta" genérica. */
const PATTERNS = [
  { id: "P01", name: "Erro/oportunidade de preço", needs: [], hooksData: ["Para tudo! Olha esse preço!", "Espera! Confere esse preço!", "Olha o preço dessa chance!"], hooks: ["Para tudo! Olha essa oferta!", "Espera! Confere essa oferta!", "Olha essa chance aqui!"],
    mid: ["?PRICE|{ESSE} está por {PRICE}.", "?DISC|O anúncio mostra {DISC} de desconto.", "?CUPOM|O anúncio traz cupom disponível.", "?FRETE|O anúncio tem frete grátis.", "{BEN_S}", "Vale conferir {O} {P} com calma.", "É o tipo de oportunidade que compensa olhar.", "Confere os detalhes antes de rolar."] },
  { id: "P02", name: "Cético convertido", needs: [], hooks: ["Duvidou? Então repara nisso!", "Achou que era exagero? Olha!", "Ainda não acredita? Olha isso!"], mid: ["{ESSE} entra na rotina sem complicação.", "A gente só acredita vendo de perto.", "{BEN_S}", "{ELE_C} muda o jeito de fazer o dia a dia.", "Dá pra ver o capricho nos detalhes."] },
  { id: "P03", name: "Solução de dor irritante", needs: [], hooks: ["Cansou de perder tempo com isso?", "Chega dessa dor de cabeça!", "Isso te irrita todo dia? Olha!"], mid: ["{ESSE} entra pra simplificar o seu dia.", "{BEN_S}", "Menos complicação e mais praticidade na rotina.", "É feito pra facilitar o que era chato."] },
  { id: "P04", name: "Antes e depois", needs: [], hooks: ["Antes complicado, agora fácil!", "Antes era trabalho, agora é simples!", "Era assim antes. Agora olha!"], mid: ["Com {O} {P}, a rotina muda.", "{BEN_S}", "Menos esforço e mais praticidade no seu dia.", "É só usar e comparar com o antes."] },
  { id: "P05", name: "Segredo escondido", needs: [], hooks: ["Ninguém te conta esse detalhe!", "O segredo está nesse detalhe!", "Presta atenção nesse detalhe aqui!"], mid: ["{ESSE} tem um detalhe que muda a escolha.", "{DIF_S}", "Quem repara nisso escolhe melhor.", "{ELE_C} faz diferença no dia a dia."] },
  { id: "P06", name: "Review sincero com ressalva", needs: [], hooks: ["Sendo bem sincero: olha isso!", "Review sincero, sem enrolação!", "Vou ser direto: repara nisso!"], mid: ["{ESSE} não é perfeito pra todo mundo.", "Mas pra quem quer praticidade, faz sentido.", "{BEN_S}", "Vale conferir os detalhes com calma."] },
  { id: "P07", name: "Viral que funciona", needs: [], hooks: ["Segura! Isso aqui merece sua atenção!", "Para de rolar! Isso aqui vale ver!", "Não deixa isso passar direto!"], mid: ["Vale conferir {O} {P} agora.", "{ELE_C} pode facilitar o seu dia.", "{BEN_S}", "Dá uma olhada antes de rolar."] },
  { id: "P08", name: "Comparativo direto", needs: [], hooks: ["Compara com o que você usa!", "Põe do lado do que você tem!", "Compara e me diz a diferença!"], mid: ["{ESSE} entrega mais praticidade.", "{DIF_S}", "Repara na diferença de perto.", "Depois da comparação, a escolha fica fácil."] },
  { id: "P09", name: "Presente / utilidade", needs: [], hooks: ["Pra rotina ou pra presentear!", "Serve pra você ou pra dar de presente!", "Ideia de presente que é útil!"], mid: ["{ESSE} cai bem em qualquer momento.", "{BEN_S}", "É útil no dia a dia e agrada quem ganha.", "Vale a ideia pra quem você gosta."] },
  { id: "P10", name: "Teste extremo", needs: [], hooks: ["Testando isso na hora!", "Vem testar isso comigo!", "Teste extremo, olha isso!"], mid: ["Dá pra ver {O} {P} em ação.", "{BEN_S}", "Tudo aqui é mostrado sem enrolação.", "Você vê como ele funciona na prática."] }
];
const FILLERS = []; /* v11.3: sem frases genéricas de enchimento (o corpo vem só dos gatilhos e dos dados reais) */

/* dados REAIS do anúncio (preço, desconto, cupom, frete grátis) — vêm de input.listing e/ou do texto capturado; nunca inventados */
function listingData(input) {
  const L = (input && input.listing) || {}, txt = [input && input.title, input && input.description, input && input.specs].filter(Boolean).join(" ");
  const pm = /R\$\s?(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/.exec(String(L.price || "")) || /R\$\s?(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/.exec(txt);
  const dm = /(\d{1,2})\s?%/.exec(String(L.discount || "")) || /(\d{1,2})\s?%\s?(?:off|de desconto|desconto)/i.exec(txt);
  const out = { price: pm ? pm[1] + " reais" : "", disc: dm ? dm[1] + "%" : "", cupom: L.cupom === true || /cupom/i.test(txt), frete: L.frete === true || /frete gr[aá]tis/i.test(txt) };
  out.any = Boolean(out.price || out.disc || out.cupom || out.frete); return out;
}

const CLAIM_RX = /\b(garantid[oa]|100%|resultado garantido|mais vendido|menor pre[cç]o|exclusiv[oa]s?|viral|cura|milagr\w+|aprovad[oa] por)\b/i;
const BAD_RX = /^\s*(oi|olá|ola|e aí|e ai|bom dia|boa tarde|boa noite|hoje eu vou|vou te mostrar|conheça|apresento)\b|\b(carrinho|link (abaixo|na bio))\b|olha só/i;
function issues(text, name, A, LD) {
  LD = LD || {};
  const t = norm(text), out = [];
  if (/\{[A-Z_?]+\}/.test(t)) out.push("placeholder não resolvido");
  if (!t.endsWith(CTA) || (t.match(/sacolinha/gi) || []).length !== 1) out.push("CTA final ausente/duplicada");
  if (BAD_RX.test(t)) out.push("abertura/termo proibido"); if (CLAIM_RX.test(t.replace(CTA, ""))) out.push("alegação sem comprovação");
  if (/(\d[\d.,]*\s*reais|R\$)/i.test(t) && !LD.price) out.push("valor sem dado real do anúncio");
  if (/\d\s?%/.test(t) && !LD.disc) out.push("percentual sem dado real do anúncio");
  if (/cupom/i.test(t) && !LD.cupom) out.push("cupom sem dado real do anúncio");
  if (/frete gr[aá]tis/i.test(t) && !LD.frete) out.push("frete grátis sem dado real do anúncio");
  if (/desconto/i.test(t) && !(LD.disc || LD.cupom)) out.push("desconto sem dado real do anúncio");
  const sents = t.split(/(?<=[.!?])\s+/).map((x) => x.toLowerCase()); if (new Set(sents).size !== sents.length) out.push("frase repetida");
  if (name) { const k = t.toLowerCase().split(name.toLowerCase()).length - 1; if (name.split(" ").length >= 2 && k > 1) out.push("nome do produto repetido"); if (k < 1) out.push("produto não citado"); const m = /(^|[.!?] )(Ele|Ela) /.exec(t); if (m && k >= 1 && t.toLowerCase().indexOf(name.toLowerCase()) > m.index) out.push("pronome antes do nome do produto"); }
  if (A && A.textIssues) { try { out.push.apply(out, A.textIssues(t, name, SEC, CTA, [0, 1e9]).filter((x) => !/tamanho/.test(x))); } catch (_) { /* usa só as regras locais */ } }
  return out;
}

/* ───── geração ───── */
const aim = (A) => (A && A.aimSec ? A.aimSec(A.library.durations[SEC]) : 9.15);
/* V13. Somente dados revisados. A evidência e o destino vêm do briefing aprovado. */
const destinations = {
  tiktok: { sacolinha: "Clica agora na sacolinha!", carrinho: "Abre o carrinho agora!" },
  instagram: { bio: "Acesse o link da bio!", direct: "Chame no Direct agora!" },
  facebook: { loja: "Abra a loja agora!", mensagem: "Envie uma mensagem agora!" },
  youtube: { descricao: "Abra o link da descrição!" },
  whatsapp: { chat: "Peça agora pelo WhatsApp!" },
  site: { compra: "Compre pelo site agora!" }
};
function commercial(input, opts, A, niche, nm) {
  const b = input.brief || {}, name = norm(input.productName || input.title || "");
  const cta = destinations[b.platform]?.[b.destination];
  const fail = status => ({ok:false, status, sec:SEC, reason:status});
  if (typeof cta !== "string") return fail("DESTINATION_REQUIRED");
  const clean = v => typeof v === "string" && v.length <= 90 ? norm(v).replace(/[.!?]+$/, "") : "";
  const f = input.facts || {}, verified = new Set(Array.isArray(input.evidence) ? input.evidence : []);
  const benefit = clean(f.beneficios?.[0]) || clean(b.sceneBenefit) || clean(f.funcao);
  const feature = clean(f.diferenciais?.[0]) || clean(f.recurso) || clean(b.sceneDetail);
  if (!name || !benefit || !feature || !b.source || !verified.has("claim_support")) return fail("EVIDENCE_REQUIRED");
  const unsafe = /(?:cupom|frete|desconto|R\$|\d\s*%|estoque|últimas unidades|experimentei|garantido|vale conferir|talvez seja|vale a pena|conheça um pouco|compensa olhar|sacolinha|carrinho)/i;
  if ([name,feature,benefit].some(x => unsafe.test(x) || CLAIM_RX.test(x))) return fail("REVIEW_CLAIMS");
  const L = input.listing || {}, offer = verified.has("promotion_active") && /^[1-9]\d?%$/.test(L.discount) ? L.discount+" de desconto" :
    verified.has("price_fresh") && /^R\$ ?\d+(,\d\d)?$/.test(L.price) ? L.price : "";
  const problem = clean(f.problema), demo = clean(f.demonstracao);
  const ideas = [
    ["P01",offer && name+(offer.startsWith("R$")?" por ":" com ")+offer+"!", "Oferta confirmada"],
    ["P02",problem && problem+"?", "Objeção"],
    ["P03",problem && "Chega de "+problem+"!", "Dor"],
    ["P04","O que mudou com "+name+"?", "Antes e depois","before_after"],
    ["P05","O que diferencia "+name+"?", "Descoberta"],
    ["P05","O que observar antes de escolher "+name+"?", "Descoberta B"],
    ["P06","Como avaliar "+name+"?", "Review","review"],
    ["P07",clean(f.elogio) && "Clientes destacam "+clean(f.elogio)+"!", "Prova social","reviews_verified"],
    ["P08","Como comparar "+name+"?", "Comparação","comparison"],
    ["P09","Pensou em dar "+name+" de presente?", "Presente","gift"],
    ["P10",demo && demo+"!", "Demonstração","real_test"]
  ];
  const candidates = [];
  if (BAD_RX.test(name) || /(?:frete|desconto|cupom|R\$|promoção|\d%)/i.test(problem+" "+demo)) return fail("REVIEW_CLAIMS");
  for (const [id,hook,label,proof] of ideas) {
    if (!hook || (proof && !verified.has(proof)) || (id !== "P01" && unsafe.test(hook))) continue;
    const body = (hook.includes(name) ? "" : name+": ")+feature+". "+benefit+".";
    const text = [hook,body,cta].join(" "), words = text.split(" ").length;
    if (words < 20 || words > 28 || CLAIM_RX.test(body+" "+hook)) continue;
    const check = A.textIssues(text,name,SEC,cta,[0,1e9],true);
    if (check.length) continue;
    const seconds = opts.model ? text.length/opts.model.cpsSpeech + 2*opts.model.pause : words/2.65;
    const score = (opts.seed && hash(String(opts.seed)+hook)%10/100 || 0)+(b.opening===id?5:0)+(b.objective===id?2:0)+(proof?1:0)+(id==="P01"?2:0)
      - Math.abs(seconds-8.85) - (opts.avoidPatterns?.includes(id)?4:0);
    candidates.push({id,hook,body,label,text,words,seconds,score});
  }
  candidates.sort((a,b)=>b.score-a.score);
  if (!candidates.length) return fail("SCRIPT_REVIEW_REQUIRED");
  const c = candidates[0];
  return {ok:true,engine:"v13",profile:"aida",status:"SCRIPT_READY",sec:SEC,niche,productName:name,
    templateId:c.id,templateName:c.label,text:c.text,words:c.words,chars:c.text.length,estSeconds:+c.seconds.toFixed(2),
    ctaText:cta,ctaId:b.destination,hook:c.hook,attempts:1,alternatives:candidates.slice(1),
    phases:[{phase:"attention",text:c.hook},{phase:"interest",text:c.body},{phase:"action",text:cta}],
    evidence:{source:b.source},publish:{ready:false,reason:"Revisão humana obrigatória"},
    voiceProfile:{id:"V"+String(nm.voice+1).padStart(2,"0"),direction:A.library.voice_profiles[nm.voice]}};
}

function build(input, sec, opts) {
  opts = opts || {}; sec = Number(sec) || SEC; const A = getA(); if (sec !== SEC) return { ok: false, status: "P10_ONLY_10S", reason: "motor persuasivo dedicado a 10 s", sec };
  if (!A) return { ok: false, status: "AIDA_LIB_UNAVAILABLE", reason: "biblioteca de vozes/nichos indisponível", sec };
  const el = A.eligibility(input || {}); if (!el.ok) return { ok: false, status: el.status, reason: el.reason, sec };
  const facts = A.collectFacts(input), ev = A.evidenceSet(input, facts), niche = A.nicheOf(input), nm = A.NICHE_MAP[niche];
  if (opts.engine === "v13") return commercial(input, opts, A, niche, nm);
  const name = norm((input.productName || input.title || "")).split(" ").slice(0, 5).join(" ") || "produto", seed = String(opts.seed == null ? name : opts.seed), T = tokens(name);
  const ben = facts.beneficios && facts.beneficios[0], dif = facts.diferenciais && facts.diferenciais[0], LD = listingData(input);
  const fl = (x) => String(x).replace(/[.!?]+$/, "");
  const hasBen = Boolean(ben), hasDif = Boolean(dif), benS = hasBen ? "Você ganha " + fl(ben) + "." : "", difS = hasDif ? "O diferencial é " + fl(dif) + "." : "";
  const F = { BEN_S: benS, DIF_S: difS, PRICE: LD.price, DISC: LD.disc }, HAS = { PRICE: Boolean(LD.price), DISC: Boolean(LD.disc), CUPOM: LD.cupom, FRETE: LD.frete };
  let target = Math.round(opts.targetChars || A.TARGET_CHARS[SEC]), narrow = opts.narrow === true; const calib = Number(opts.calibCps);
  if (!opts.targetChars && calib >= 8 && calib <= 30) { target = Math.min(target, Math.round(aim(A) * calib * 0.99)); narrow = true; }
  const model = opts.model && Number(opts.model.cpsSpeech) > 0 ? opts.model : null; if (model) narrow = false;
  const WIN = [100, 205], WMIN = 20, WMAX = 28, win = WIN, predict = (t) => t.length / model.cpsSpeech + Math.max(0, (t.match(/[.!?]/g) || []).length - 1) * (Number(model.pause) || 0.25);
  const avoid = new Set(opts.avoidPatterns || []);
  const pats = PATTERNS.filter((p) => p.needs.every((n) => ev.has(n))).map((p) => ({ p, o: hash(seed + "|p10|" + p.id) + (avoid.has(p.id) ? 1e10 : 0) })).sort((a, b) => a.o - b.o).map((x) => x.p);
  const cond = (l) => { const m = /^\?([A-Z]+)\|(.*)$/.exec(l); if (!m) return l; return HAS[m[1]] ? m[2] : null; };
  let best = null; const cands = []; /* v11.3: todos os candidatos válidos; escolhe o 1º padrão (ordem da semente) entre os que ficam perto do alvo — variedade real, sem fixar sempre o mesmo texto */
  for (const p of pats.slice(0, 10)) {
    const hs = p.hooksData && LD.any ? p.hooksData : p.hooks, hooks = hs.map((h, i) => ({ h, o: hash(seed + "|h|" + p.id + i) })).sort((a, b) => a.o - b.o).map((x) => x.h);
    const pool = p.mid.map(cond).filter(Boolean).map((x) => fill(x, T, F)).filter(Boolean);
    for (const hk of hooks) {
      const n = pool.length;
      const rec = (from, acc) => {
        if (acc.length) { const text = norm([hk].concat(acc.map((i) => pool[i]), [CTA]).join(" ")), wc = text.split(" ").length; if (wc >= WMIN && wc <= WMAX && text.length >= win[0] && text.length <= win[1] && !issues(text, name, A, LD).length) { const diff = model ? Math.round(Math.abs(predict(text) - aim(A)) * 100) : Math.abs(text.length - target); cands.push({ text, p, hk, sents: acc.map((i) => pool[i]), diff, pi: pats.indexOf(p) }); } }
        if (acc.length >= 5) return; for (let i = from; i < n; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); }
      };
      rec(0, []);
    }
  }
  if (cands.length) { const md = Math.min.apply(null, cands.map((c) => c.diff)), tol = model ? 40 : 22, ok = cands.filter((c) => c.diff <= md + tol).sort((a, b) => a.pi - b.pi || hash(seed + a.text) - hash(seed + b.text)); best = ok[0]; }
  if (!best && !opts._wide) return build(input, sec, Object.assign({}, opts, { _wide: true, narrow: false, wideWin: true, calibCps: 0, targetChars: target }));
  if (!best) return { ok: false, status: "FAILED_TIMING", reason: "nenhuma combinação persuasiva de " + WMIN + "–" + WMAX + " palavras", sec, issues: [] };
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

const API = { validDestination: (platform,cta) => Object.values(destinations[platform] || {}).includes(cta), SEC, CTA, CTA_ID, PATTERNS, FILLERS, listingData, SYNC, isFem, tokens, issues, build, buildAidaScript: build, rewrite, rewriteForTiming: rewrite, syncCues, syncFin, sentenceCuts };
if (typeof module !== "undefined" && module.exports) module.exports = API; else if (typeof self !== "undefined") self.NX_HV_P10 = API;
})();
