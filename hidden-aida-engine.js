/* NEXORA — MOTOR UNIVERSAL DE NARRAÇÃO AIDA · TikTok Shop BR (10/15/20/30 s). Contrato: NEXORA_AI_Manual_Mestre_Narracao_AIDA.pdf v1.1 + NEXORA_AI_Biblioteca_AIDA_TikTok_Shop.json v1.0.0 (hidden-aida-library.js).
 * PURO e ISOLADO: sem rede, sem custo, sem chamadas pagas; não altera o motor visual, a interface, créditos nem chaves; perfis legados (hidden-narration-engine "legacy") seguem intactos — este perfil é opt-in (profile:"aida").
 * Fluxo: normalizar → elegibilidade (BLOCKED_POLICY) → evidências → filtrar N01–N50/C01–C30 → ranquear por nicho + diversidade (seed) → expandir variáveis (nunca placeholders) → adaptar à duração (meta de caracteres)
 *        → portões duros → [TTS real fora daqui] → measureTiming (ASR/FFprobe, sem cortar áudio) → rewriteForTiming (máx. 3 tentativas, depois FAILED_TIMING) → QA (portões + nota HEURÍSTICA, nunca "taxa de conversão").
 * Sem evidência de diferencial/benefício: roteiro NEUTRO (N29/N15, sem inventar dados). Dado ausente = desconhecido. As metas numéricas são padrões INTERNOS, não exigências oficiais do TikTok. */
(function () { /* escopo isolado: sem const/let globais — recarregar via <script> (?v=...) não redeclara LIB/CTA/etc. */
"use strict";
let LIB = null; try { LIB = require("./hidden-aida-library.js"); } catch (_) { LIB = (typeof self !== "undefined" && self.NX_AIDA_LIB) || null; }
let D = null; try { D = require("./nexora-director.js"); } catch (_) { D = null; }
let HP = null; try { HP = require("./hidden-prompt-engine.js"); } catch (_) { HP = null; }
let I18N = null; try { I18N = require("./hidden-aida-i18n.js"); } catch (_) { I18N = (typeof self !== "undefined" && self.NX_AIDA_I18N) || null; }
/* Idioma da produção: opts.lang ("pt" padrão = comportamento original, sem alteração). EN/ES usam o pacote hidden-aida-i18n.js. CUR = pacote ativo durante a chamada (síncrono). */
let CUR = null;
function packOf(opts) { const l = String((opts && opts.lang) || "pt").toLowerCase().slice(0, 2); if (l === "pt") return null; const p = I18N && I18N.get ? I18N.get(l) : null; if (!p) throw new Error("AIDA_LANG: idioma não suportado (" + l + "); use pt, en ou es"); return p; }
function withPack(opts, fn) { const prev = CUR; CUR = packOf(opts); try { return fn(); } finally { CUR = prev; } }
function patternsFor() { if (!CUR) return LIB.patterns; return LIB.patterns.map((p) => { const t = CUR.patterns.find((x) => x.id === p.id); return t ? Object.assign({}, p, { name: t.name, aida: Object.assign({}, p.aida, t.aida) }) : null; }).filter(Boolean); }
function ctasFor() { if (!CUR) return LIB.ctas; return LIB.ctas.map((c) => (CUR.ctas[c.id] ? Object.assign({}, c, { text: CUR.ctas[c.id] }) : null)).filter(Boolean); }

/* meta do teste (ordem do proprietário): escala 260 caracteres em 15 s → ~173 / 260 / ~347 / 520. É a meta de TEXTO; a verdade final é a medição real (TTS/ASR). */
const TARGET_CHARS = { 10: 173, 15: 260, 20: 347, 30: 520 };
const CPS = 260 / 15; /* caracteres/s de referência da escala (estimativa; a medição real prevalece) */
const MAX_ATTEMPTS = 3;
const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const hash = (s) => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const charWindow = (sec, target, narrow) => { const t = target || TARGET_CHARS[sec]; return narrow ? [Math.round(t * 0.975), Math.round(t * 1.025)] : [Math.round(t * 0.93), Math.round(t * 1.04)]; };

/* ───────── registro: validação de schema (50 IDs únicos, 30 CTAs, 4 durações, 10 vozes, 12 formatos) ───────── */
function validateLibrary(lib) {
  lib = lib || LIB; const f = [];
  if (!lib) return { ok: false, fails: ["biblioteca ausente"] };
  const ids = (lib.patterns || []).map((p) => p.id);
  if (ids.length !== 50 || new Set(ids).size !== 50) f.push("padrões: esperado 50 IDs únicos, achou " + ids.length);
  for (let i = 1; i <= 50; i++) if (ids.indexOf("N" + String(i).padStart(2, "0")) < 0) f.push("falta N" + String(i).padStart(2, "0"));
  const cids = (lib.ctas || []).map((c) => c.id); if (cids.length !== 30 || new Set(cids).size !== 30) f.push("CTAs: esperado 30 únicas");
  (lib.ctas || []).forEach((c) => { if ((c.text.match(/sacolinha/gi) || []).length !== 1) f.push(c.id + ": 'sacolinha' deve aparecer 1×"); });
  [10, 15, 20, 30].forEach((s) => { const d = lib.durations && lib.durations[s]; if (!d) f.push("duração " + s + " ausente"); else { if (d.frames !== s * d.fps) f.push(s + " s: frames ≠ fps×s"); if (!(d.voice_start_max_s === 0.3 && d.tail_min_s === 0.3)) f.push(s + " s: início/margem ≠ 0,3"); if (d.voice_target_s[1] > s - d.tail_min_s + 1e-9) f.push(s + " s: janela de voz excede a margem final"); } });
  if ((lib.voice_profiles || []).length !== 10) f.push("vozes ≠ 10"); if ((lib.visual_formats || []).length !== 12) f.push("formatos ≠ 12");
  (lib.patterns || []).forEach((p) => { ["attention", "interest", "desire", "action"].forEach((k) => { if (!p.aida || !norm(p.aida[k])) f.push(p.id + ": fase " + k + " vazia"); }); if (p.fallback !== "N29" && p.fallback !== "N15") f.push(p.id + ": fallback inesperado"); });
  return { ok: f.length === 0, fails: f };
}

/* ───────── nicho → modelos prioritários, voz e formato (Manual §04; prioridades iniciais, não regras rígidas) ───────── */
const NICHE_MAP = {
  supplement: { label: "Fitness", pri: ["N21", "N23", "N46", "N47"], voice: 4, formats: [8, 0] }, fitnessgear: { label: "Fitness", pri: ["N21", "N23", "N46", "N47"], voice: 4, formats: [8, 0] },
  tools: { label: "Ferramentas", pri: range(6, 10).concat(range(21, 25)), voice: 1, formats: [0, 8] }, tech: { label: "Eletrônicos", pri: ["N02", "N04", "N35"].concat(range(21, 25)), voice: 5, formats: [0, 1] },
  watch: { label: "Acessórios", pri: range(11, 15).concat(["N22", "N46"]), voice: 3, formats: [11, 1] }, jewelry: { label: "Acessórios", pri: range(11, 15).concat(["N22", "N46"]), voice: 3, formats: [11, 1] },
  home: { label: "Casa e cozinha", pri: range(6, 10).concat(range(31, 35)), voice: 2, formats: [0, 7] }, food: { label: "Casa e cozinha", pri: range(6, 10).concat(range(31, 35)), voice: 2, formats: [0, 1] },
  fragrance: { label: "Perfumes", pri: range(11, 15).concat(["N39", "N48"]), voice: 9, formats: [11, 1] }, apparel: { label: "Moda", pri: range(11, 15).concat(["N39", "N48", "N22"]), voice: 3, formats: [7, 11] },
  pet: { label: "Pets", pri: ["N06", "N11", "N15", "N41"], voice: 6, formats: [7, 0] }, baby: { label: "Casa e família", pri: ["N06", "N11", "N15", "N41"], voice: 6, formats: [0, 7] },
  generic: { label: "Neutro/Inovação", pri: range(1, 5).concat(["N29", "N15"]), voice: 2, formats: [0, 11] }
};
function range(a, b) { const o = []; for (let i = a; i <= b; i++) o.push("N" + String(i).padStart(2, "0")); return o; }
const nicheOf = (input) => { const n = HP && HP.detectNiche ? HP.detectNiche(norm(input.title), norm(input.description), norm(input.category)) : null; return n && n.id && NICHE_MAP[n.id] ? n.id : "generic"; };
const shortName = (input) => { const n = D && D.productShort ? D.productShort(input) : norm(input.title); return norm(n).split(/\s+/).slice(0, 5).join(" "); };

/* ───────── elegibilidade / evidências ───────── */
const POLICY_RX = /\b(arma de fogo|munição|cigarro|vape|narguil[eé]|bebida alco[oó]lica|cerveja|vinho|u[ií]sque|vodka|medicamento controlado|anabolizante|esteroide|sarms?|prescri[cç][aã]o m[eé]dica|tarja preta)\b/i;
function eligibility(input) {
  const t = norm(input && input.title); if (t.length < 3) return { ok: false, status: "MISSING_EVIDENCE", reason: "título do produto ausente" };
  if (input.skuMismatch === true) return { ok: false, status: "BLOCKED_POLICY", reason: "vínculo de SKU incorreto" };
  if (input.policyBlocked === true || (CUR ? CUR.policyRx : POLICY_RX).test(t + " " + norm(input.category))) return { ok: false, status: "BLOCKED_POLICY", reason: CUR ? "product/category not allowed by TikTok Shop policy (check the current policy)" : "produto/categoria não permitido na política do TikTok Shop BR (verificar política vigente)" };
  return { ok: true };
}
const BAD_FACT_RX = /r\$|%|\b(\d+\s?(g|kg|mg|ml|l|cm|mm|w|v|mah)|frete|garantia|brinde|cupom|desconto|promo[cç][aã]o|original|oficial|melhor|n[ºo]\s?1|premiado|aprovado|cura|emagrec|garantid)\b/i;
function cleanFact(x) { x = norm(x).replace(/[.!?;:]+$/, ""); return x.length >= 4 && x.length <= 60 && !(CUR ? CUR.badFactRx : BAD_FACT_RX).test(x) && !/\[|\]/.test(x) ? x : ""; }
/* fatos VERIFICADOS vêm de input.facts (diferenciais[], beneficios[], atividade, problema, funcao, material, tipo, demonstracao, itens, instrucao). Sem isso, extrai (conservador) do TÍTULO/descrição do anúncio como "ficha do anúncio". */
function collectFacts(input) {
  const f = Object.assign({}, input.facts || {}), out = { diferenciais: [], beneficios: [], source: "none" };
  const take = (arr, dst) => (arr || []).map(cleanFact).filter(Boolean).forEach((x) => { if (dst.indexOf(x) < 0) dst.push(x); });
  take(f.diferenciais, out.diferenciais); take(f.beneficios, out.beneficios);
  ["atividade", "problema", "funcao", "material", "tipo", "demonstracao", "instrucao", "itens", "elogio", "nota", "quantidade", "recurso"].forEach((k) => { const v = cleanFact(f[k]); if (v) out[k] = v; });
  if (out.diferenciais.length || out.beneficios.length) out.source = "verified_facts";
  return out;
}
function evidenceSet(input, facts) {
  const e = new Set(), ev = input.evidence; e.add("sku_match");
  if (facts.diferenciais.length && facts.beneficios.length) e.add("claim_support");
  if (input.anchorVerified === true || norm(input.anchorId)) e.add("product_anchor_verified");
  (Array.isArray(ev) ? ev : ev && typeof ev === "object" ? Object.keys(ev).filter((k) => ev[k]) : []).forEach((k) => e.add(String(k)));
  if (facts.beneficios.length >= 3) e.add("three_distinct_benefits");
  return e;
}

/* ───────── expansão de variáveis ───────── */
function varMap(input, facts) {
  const V = { "PRODUTO": shortName(input), "TIPO DE PRODUTO": facts.tipo || norm(input.category) || shortName(input).split(" ").slice(0, 2).join(" ").toLowerCase() };
  const d = facts.diferenciais, b = facts.beneficios;
  if (d[0]) { V["DIFERENCIAL"] = d[0]; V["CARACTERÍSTICA"] = d[1] || d[0]; V["CARACTERÍSTICA COMPROVADA"] = d[1] || d[0]; V["RECURSO"] = d[1] || d[0]; V["DIFERENCIAL EXCLUSIVO"] = d[0]; }
  if (b[0]) { V["BENEFÍCIO"] = b[0]; V["BENEFÍCIO 1"] = b[0]; V["BENEFÍCIO 2"] = b[1] || ""; V["BENEFÍCIO 3"] = b[2] || ""; }
  const map = { "ATIVIDADE": "atividade", "PROBLEMA": "problema", "FUNÇÃO": "funcao", "MATERIAL": "material", "DEMONSTRAÇÃO REAL": "demonstracao", "FUNÇÃO DEMONSTRADA": "demonstracao", "ELOGIO REAL": "elogio", "NOTA REAL": "nota", "QUANTIDADE REAL": "quantidade", "INSTRUÇÃO SIMPLES": "instrucao", "ITENS REAIS": "itens", "RESULTADO REAL": "resultado" };
  Object.keys(map).forEach((k) => { if (facts[map[k]]) V[k] = facts[map[k]]; });
  return V;
}
const PH_RX = /\[[^\]]*\]/;
/* v10.8 — concordância de gênero do produto (esse/essa, desse/dessa, outro/outra, Ele/Ela) quando o demonstrativo acompanha o nome do produto/tipo. Heurística pela 1ª palavra do nome (substantivo de categoria: "Creatina" → feminino; "Fone"/"Whey" → masculino). */
const MASC_A = new Set("dia mapa sofa sofá aroma plasma cinema sistema problema programa clima tema pijama drama poema guarana guaraná tapa".split(" "));
function isFem(name) {
  const w = String(name || "").trim().split(/\s+/)[0].toLowerCase().replace(/[^a-zà-ú]/g, ""); if (!w || MASC_A.has(w)) return false;
  return /(ção|são|dade|tude|gem|ez)$/.test(w) || /a$/.test(w);
}
function genderTpl(tpl, V) {
  if (CUR) return String(tpl); /* EN/ES: sem concordância de gênero PT (os pacotes são escritos sem determinantes de gênero) */
  const fp = isFem(V["PRODUTO"]), ft = isFem(V["TIPO DE PRODUTO"] || V["PRODUTO"]); let t = String(tpl);
  const dem = (fem) => (m, pre, d, rest) => { const o = fem ? (d.toLowerCase() === "esse" ? "essa" : "esta") : d.toLowerCase(); return pre + (d[0] === d[0].toUpperCase() ? o[0].toUpperCase() + o.slice(1) : o) + rest; };
  t = t.replace(/\b(d?n?)(esse|este)(\s+\[PRODUTO\])/gi, (m, pre, d, rest) => dem(fp)(m, pre, d, rest)).replace(/\b(d?n?)(esse|este)(\s+\[TIPO DE PRODUTO\])/gi, (m, pre, d, rest) => dem(ft)(m, pre, d, rest));
  if (ft) t = t.replace(/\boutro(\s+\[TIPO DE PRODUTO\])/gi, "outra$1").replace(/conhecer esse!/g, "conhecer essa!");
  if (fp) t = t.replace(/\bele\b/gi, (m) => (m[0] === "E" ? "Ela" : "ela")).replace(/\bdele\b/g, "dela").replace(/\b(d|n)?o(\s+\[PRODUTO\])/gi, (m, p, rest) => (p || "") + "a" + rest);
  return t;
}
/* v10.8 — 10 s: GANCHO imediato e direto nos 2 primeiros segundos (≤ ~38 caracteres, imperativo, sem alegação) + identificação curta do produto; a CTA é FIXA "Clica na sacolinha!" */
const HOOKS_10 = ["Para tudo! Você precisa ver isso!", "Pausa o vídeo! Isso aqui é diferente!", "Não passa direto! Olha isso aqui!", "Segura! Isso vai chamar sua atenção!", "Para de rolar agora! Olha o que achei!", "Ei, você! Olha o que eu achei hoje!", "Calma! Antes de rolar, olha isso!", "Espera! Isso aqui não pode passar!"];
const IDENT_10 = ["É esse [PRODUTO] aqui!", "Esse [PRODUTO] merece o seu olhar.", "Repara nesse [PRODUTO]!"];
const CTA_10 = { id: "C00", text: "Clica na sacolinha!", required_evidence: ["product_anchor_verified"] };
function expand(tpl, V) { let miss = false; const out = genderTpl(tpl, V).replace(/\[([^\]]+)\]/g, (m, k) => { const v = V[k.replace(/\s+/g, " ")]; if (!v) { miss = true; return m; } return v; }); return { text: out, ok: !miss }; }

/* roteiro NEUTRO (Manual: "sem evidência, padrão neutro compatível N29/N15, sem inventar dados"): mesma estrutura AIDA, só com o nome do produto */
const NEUTRAL = [
  { id: "N29", name: "Recomendação fundamentada (neutra)", aida: { attention: "Se você procura praticidade, vale conhecer esse [PRODUTO].", interest: "Olha ele de pertinho e veja como funciona.", desire: "Veja como isso se encaixa na sua rotina.", action: "" } },
  { id: "N15", name: "Seu novo favorito (neutra)", aida: { attention: "Esse pode ser seu novo favorito!", interest: "Olha o [PRODUTO] de pertinho e confira.", desire: "Uma escolha que combina com você.", action: "" } },
  { id: "N29", name: "Recomendação fundamentada (neutra B)", aida: { attention: "Olha o que eu encontrei no TikTok Shop!", interest: "Esse [PRODUTO] merece um olhar de perto.", desire: "É o tipo de descoberta que vale conferir.", action: "" } }
];
const NEUTRAL_EXT = ["Repara no conjunto todo.", "Dá pra imaginar ele no seu dia a dia.", "É fácil de encaixar na sua rotina.", "Vale a pena conferir com calma.", "Aproveita e dá uma olhada nos detalhes.", "Veja como ele aparece em uso.", "Confira cada ângulo e decida.", "É o tipo de escolha que a gente imagina usando.", "Presta atenção em cada detalhe.", "Imagina ele fazendo parte da sua semana.", "Dá pra perceber o capricho na imagem.", "Pensa em como isso pode simplificar o seu dia.", "Quem gosta de praticidade costuma reparar nisso.", "Olha de novo e repara no que mais chama a sua atenção.", "É simples de entender quando você vê de perto.", "Fica fácil escolher quando você confere cada parte.", "Vale dar uma segunda olhada antes de decidir.", "Mais um motivo pra conferir esse aqui.", "Dá uma olhada com calma e tire suas conclusões."];
const FACT_EXT = [(x) => "Repare em " + x + ".", (x) => "Veja " + x + ".", (x) => "E tem " + x + "."], BEN_EXT = [(x) => "Isso significa " + x + ".", (x) => "O resultado é " + x + "."];

/* ───────── CTA: 1 única, substitui a ação do modelo (nunca anexa) ───────── */
function pickCtas(ev, seed, durSec) {
  let list = ctasFor().filter((c) => c.required_evidence.every((r) => ev.has(r) || r === "product_anchor_verified")); /* âncora verificada é portão de PUBLICAÇÃO (publish.ready), não de geração */
  /* v10.7 — CTA matadora: curta (≤ 36 car. em 10 s), no IMPERATIVO e com 1 única ação de compra ("Garanta o seu!", "Escolha o seu!", "Peça o seu agora…", "Quer o seu?"); as demais ficam como reserva */
  const STRONG = new Set(["C01", "C07", "C05", "C03", "C02"]);
  list = list.map((c) => ({ c, o: hash(seed + "|cta|" + c.id) + (durSec <= 10 && c.text.length > 36 ? 1e10 : 0) + (STRONG.has(c.id) || c.required_evidence.length > 1 ? 0 : 5e9) })).sort((a, b) => a.o - b.o).map((x) => x.c);
  return list;
}

/* ───────── portões duros de texto ───────── */
function textIssues(text, name, sec, cta, win) {
  const out = [], t = norm(text);
  if (PH_RX.test(t)) out.push("placeholder não resolvido");
  if (t.length < win[0] || t.length > win[1]) out.push("tamanho " + t.length + " fora de " + win[0] + "–" + win[1]);
  const wordRx = new RegExp(CUR ? CUR.ctaWordRx : "sacolinha", "gi");
  if (!t.endsWith(cta)) out.push("CTA não é a última frase"); if ((t.match(wordRx) || []).length !== 1) out.push("'" + (CUR ? CUR.ctaWord : "sacolinha") + "' deve aparecer 1×"); if (t.split(cta).length !== 2) out.push("CTA duplicada");
  if ((CUR ? CUR.openingRx : /^\s*(oi|olá|ola|e aí|e ai|bom dia|boa tarde|boa noite|hoje eu vou|vou te mostrar)\b/i).test(t)) out.push("abertura com 'oi'/apresentação");
  if ((CUR ? CUR.claimRx : /\b(garantid[oa]|100%|resultado garantido|vendas? garantid|mais vendido|menor pre[cç]o|exclusiv[oa]s?|viral)\b/i).test(t.replace(cta, ""))) out.push("alegação sem comprovação (menor preço/garantido/exclusivo/viral/mais vendido)");
  const tc = CUR ? t : t.replace(/(^|[^a-zà-ú])procur(a|am|ar|ando|ou|o)(?![a-zà-ú])/gi, "$1busc$2"); /* CLAIM_RX do diretor casa "cura" dentro de "procura" (falso positivo; N29 da biblioteca usa "procura"): neutralizado só aqui, sem alterar o diretor do app */
  if (CUR) { if (CUR.forbiddenRefRx.test(t)) out.push("referência proibida (cart/link)"); }
  else if (D) { const lh = D.labelHits ? D.labelHits(t, name) : [], ch = D.clicheHits ? D.clicheHits(t, name) : [], ci = D.cartIssue ? D.cartIssue(t, name) : "", cl = D.claimIssues ? D.claimIssues(tc) : []; if (lh.length) out.push("descreve rótulo/ficha: " + lh.join(", ")); if (ch.length) out.push("clichê/locutor: " + ch.join(", ")); if (ci) out.push("referência proibida: " + ci); if (cl.length) out.push("alegação: " + cl.join(", ")); }
  else if (/\b(carrinho|link (abaixo|na bio))\b/i.test(t)) out.push("referência proibida (carrinho/link)");
  const sents = t.split(/(?<=[.!?])\s+/).map((x) => x.toLowerCase()); if (new Set(sents).size !== sents.length) out.push("frase repetida");
  return out;
}

/* v10.5 — alvo de duração da voz: 21% acima do piso da janela (10 s → ≈ 9,15 s). Deixa ~0,55 s de folga antes do teto (9,7 s) e ~0,15 s acima do piso (9,0 s): erro de medição de ±0,5 s não reprova nem para cima nem para baixo. */
const AIM_FRAC = 0.21, aimSec = (prof) => prof.voice_target_s[0] + AIM_FRAC * (prof.voice_target_s[1] - prof.voice_target_s[0]);

/* ───────── roteirização AIDA ───────── */
function buildAidaScript(input, sec, opts) { return withPack(opts, () => buildAidaScriptCore(input, sec, opts)); }
function buildAidaScriptCore(input, sec, opts) {
  opts = opts || {}; sec = Number(sec);
  const prof = LIB && LIB.durations[sec]; if (!prof) throw new Error("AIDA_DURATION: use 10, 15, 20 ou 30");
  const el = eligibility(input || {}); if (!el.ok) return { ok: false, status: el.status, reason: el.reason, sec };
  const name = shortName(input), seed = String(opts.seed == null ? name : opts.seed), niche = nicheOf(input), nm = NICHE_MAP[niche];
  const facts = collectFacts(input), ev = evidenceSet(input, facts), V = varMap(input, facts);
  let target = Math.round(opts.targetChars || TARGET_CHARS[sec] * (CUR ? CUR.charScale : 1)), narrow = opts.narrow === true; const calib = Number(opts.calibCps); /* calibração: caracteres/s REAIS medidos antes (inclui pausas); nunca passa da meta pedida */
  if (!opts.targetChars && calib >= 8 && calib <= 30) { const mid0 = aimSec(prof); target = Math.min(target, Math.round(mid0 * calib * 0.99)); narrow = true; }
  const model = opts.model && Number(opts.model.cpsSpeech) > 0 ? opts.model : null, midS = aimSec(prof); if (model) narrow = false; /* com modelo medido a janela de caracteres é larga e o ranking é pela duração PREVISTA */
  const predict = (t) => t.length / model.cpsSpeech + Math.max(0, (t.match(/[.!?]/g) || []).length - 1) * (Number(model.pause) || 0.25);
  const win = opts.wideWin ? [Math.round(target * 0.85), Math.round(target * 1.12)] : charWindow(sec, target, narrow), neutral = !ev.has("claim_support");
  if (neutral && input.requireEvidence === true) return { ok: false, status: "MISSING_EVIDENCE", reason: "sem diferencial/benefício verificado (requireEvidence)", sec };
  /* candidatos: padrões elegíveis (evidência + variáveis resolvidas) ranqueados por nicho + diversidade; neutro = N29/N15 próprios */
  let cands = [];
  if (neutral) cands = (CUR ? CUR.neutral : NEUTRAL).map((p, i) => ({ id: p.id, name: p.name, aida: p.aida, o: hash(seed + "|n|" + i), neutral: true }));
  else patternsFor().forEach((p) => { if (!p.required_evidence.every((r) => ev.has(r))) return; const ph = {}; let ok = true; ["attention", "interest", "desire"].forEach((k) => { const x = expand(p.aida[k], V); if (!x.ok) ok = false; ph[k] = x.text; }); if (!ok) return; cands.push({ id: p.id, name: p.name, aida: ph, o: hash(seed + "|p|" + p.id) - (nm.pri.indexOf(p.id) >= 0 ? 4e9 : 0), neutral: false, category: p.category }); });
  if (opts.patternId) cands = cands.filter((c) => c.id === opts.patternId);
  if (opts.avoidPatterns && opts.avoidPatterns.length) { const f = cands.filter((c) => opts.avoidPatterns.indexOf(c.id) < 0); if (f.length) cands = f; }
  cands.sort((a, b) => a.o - b.o);
  if (!cands.length) return { ok: false, status: "MISSING_EVIDENCE", reason: "nenhum padrão elegível para as evidências informadas", sec };
  const ctas = pickCtas(ev, seed, sec), attempts = [], shortCtas = [], CTA10 = CUR ? { id: "C00", text: CUR.cta10, required_evidence: ["product_anchor_verified"] } : CTA_10, HK10 = CUR ? CUR.hooks10 : HOOKS_10, ID10 = CUR ? CUR.ident10 : IDENT_10, ctaPool = sec <= 10 ? [CTA10] : ctas.slice(0, 8); /* v10.8: em 10 s a CTA é FIXA e obrigatória: "Clica na sacolinha!" */
  const ext = []; /* frases de extensão: fatos verificados primeiro; depois bancos neutros */
  const FX = CUR ? CUR.factExt : FACT_EXT, BX = CUR ? CUR.benExt : BEN_EXT; facts.diferenciais.slice(1).forEach((x, i) => ext.push(FX[i % FX.length](x))); facts.beneficios.slice(1).forEach((x, i) => ext.push(BX[i % BX.length](x)));
  (CUR ? CUR.neutralExt : NEUTRAL_EXT).map((l, i) => ({ l: genderTpl(l, V), o: hash(seed + "|e|" + i) })).sort((a, b) => a.o - b.o).forEach((x) => ext.push(x.l));
  const E = ext.slice(0, 20); let steps = 0, gsteps = 0, best = null; const tol = model ? 12 : Math.max(3, Math.round(target * 0.02));
  outer: for (const p of cands.slice(0, 14)) {
    let A = expand(p.aida.attention, V).text; const I = expand(p.aida.interest, V).text, De = expand(p.aida.desire, V).text;
    if (sec <= 10) { const hk = HK10[hash(seed + "|hook|" + p.id) % HK10.length], idn = expand(ID10[hash(seed + "|id|" + p.id) % ID10.length], V), nm1 = String(V["PRODUTO"] || "").toLowerCase(), hasName = nm1 && (I + " " + De).toLowerCase().includes(nm1); /* só identifica o produto se o padrão ainda não o menciona (nome de 2+ palavras: 1 menção) */
      A = idn.ok && !hasName ? hk + " " + idn.text : hk; if (idn.ok && !hasName && textIssues(norm([A, I, De, CTA10.text].join(" ")), name, sec, CTA10.text, [0, 1e9]).length) A = hk; } /* gancho agressivo nos 2 primeiros segundos substitui a abertura do padrão ("Se você procura…") */
    for (const cta of ctaPool) {
      if (textIssues(norm([A, I, De, cta.text].join(" ")), name, sec, cta.text, [0, 1e9]).length) continue; /* base já reprovada (ex.: 'Conheça…' da regra v9.3): não gasta busca */
      for (const dropDesire of [false, true]) {
        const dfs = (from, add) => {
          if (steps++ > 8000 || gsteps++ > 60000) return false;
          const withExt = dropDesire ? [A, I].concat(add) : [A, I].concat(add, [De]);
          const text = norm(withExt.concat([cta.text]).join(" "));
          if (text.length >= win[0] && text.length <= win[1]) {
            const issues = textIssues(text, name, sec, cta.text, win); if (attempts.length < 30) attempts.push({ pattern: p.id, cta: cta.id, chars: text.length, issues });
            if (!issues.length) { const diff = model ? Math.round(Math.abs(predict(text) - midS) * 100) : Math.abs(text.length - target); if (!best || diff < best.diff) best = { text, p, cta, A, I, De: dropDesire ? "" : De, add: add.slice(), dropDesire, diff }; if (diff <= tol) return true; }
          }
          if (text.length >= win[1] || add.length >= 10) return false;
          for (let x = from; x < E.length; x++) { add.push(E[x]); const rr = dfs(x + 1, add); add.pop(); if (rr) return true; }
          return false;
        };
        steps = 0; dfs(0, []);
        if (best && best.diff <= tol) break outer; if (gsteps > 60000) break outer;
      }
    }
  }
  if (best) return finish(best, input, sec, prof, niche, nm, facts, ev, neutral, target, win, name, seed, attempts, opts);
  if (narrow && !opts._wide) return buildAidaScript(input, sec, Object.assign({}, opts, { narrow: false, _wide: true, targetChars: target, calibCps: 0 })); /* janela estreita sem candidato: alarga (−7%/+4%) mantendo a meta */
  if (!opts._relax) return buildAidaScript(input, sec, Object.assign({}, opts, { _relax: true, avoidPatterns: [], wideWin: true })); /* última rede: libera padrões evitados e alarga a janela (−15%/+12%); com modelo medido o ranking continua pela duração prevista */
  if (shortCtas.length >= 3 && !opts._anyCta) return buildAidaScript(input, sec, Object.assign({}, opts, { _anyCta: true, _wide: false, _relax: false }));
  return { ok: false, status: "FAILED_TIMING", reason: "nenhuma combinação cabe na janela " + win[0] + "–" + win[1] + " caracteres sem violar os portões", sec, issues: (attempts.sort((a, b) => a.issues.length - b.issues.length)[0] || {}).issues || [], attempts: attempts.length };
}
function finish(hit, input, sec, prof, niche, nm, facts, ev, neutral, target, win, name, seed, attempts, opts) {
  const text = hit.text, ph = [{ phase: "attention", text: hit.A }, { phase: "interest", text: hit.I + (hit.add.length ? " " + hit.add.join(" ") : "") }, { phase: "desire", text: hit.De }, { phase: "action", text: hit.cta.text }].filter((x) => x.text);
  const b = prof.phase_boundaries_s, idx = { attention: 0, interest: 1, desire: 2, action: 3 }, total = text.length; let acc = 0;
  const phases = ph.map((x) => { const s = acc / total * sec; acc += x.text.length + 1; return { phase: x.phase, text: x.text, window_s: [b[idx[x.phase]], b[idx[x.phase] + 1]], est_start_s: Number(s.toFixed(2)), est_end_s: Number(Math.min(sec, acc / total * sec).toFixed(2)), claim_ids: neutral ? [] : ["claim:" + (facts.source)], scene_ids: [] }; });
  const words = text.split(" ").length, est = Number((text.length / CPS).toFixed(2));
  const res = { ok: true, status: "SCRIPT_READY", lang: CUR ? CUR.code : "pt", schema_version: LIB.schema_version, profile: "aida", sec, text, chars: text.length, words, targetChars: target, charWindow: win, estSeconds: est, wordTarget: prof.word_target, wordsInTarget: words >= prof.word_target[0] && words <= prof.word_target[1],
    templateId: hit.p.id, templateName: hit.p.name, ctaId: hit.cta.id, ctaText: hit.cta.text, voiceProfile: { id: "V" + String(nm.voice + 1).padStart(2, "0"), direction: LIB.voice_profiles[nm.voice] }, formats: nm.formats.map((i) => ({ id: "F" + String(i + 1).padStart(2, "0"), name: LIB.visual_formats[i] })),
    niche, nicheLabel: nm.label, neutral, evidence: { level: neutral ? "neutral" : facts.source, flags: Array.from(ev).sort() }, phases, timing: { voiceTarget_s: prof.voice_target_s, startMax_s: prof.voice_start_max_s, tailMin_s: prof.tail_min_s, frames: prof.frames, fps: prof.fps }, productName: name, attempts: attempts.length, seed,
    publish: ev.has("product_anchor_verified") ? { ready: true } : { ready: false, reason: "âncora do SKU não verificada — não publicar como TikTok Shop até validar (Manual §05)" } };
  res.qa = qaScore(res, opts); return res;
}

/* ───────── medição REAL do TTS/ASR (sem cortar áudio): início ≤ 0,3 s, fim ≤ duração − 0,3 s, janela de voz da duração ───────── */
function normWords(raw) { const arr = Array.isArray(raw) ? raw : (raw && (raw.words || raw.chunks)) || []; return arr.map((w) => { const ts = w.timestamp || w.timestamps, a = Number(w.start != null ? w.start : ts && ts[0]), b = Number(w.end != null ? w.end : ts && ts[1]); return { word: norm(w.word != null ? w.word : w.text), start: a, end: b }; }).filter((w) => w.word && isFinite(w.start) && isFinite(w.end) && w.end > w.start).sort((x, y) => x.start - y.start); }
function measureTiming(rawWords, sec, opts) {
  opts = opts || {}; const prof = LIB.durations[Number(sec)]; if (!prof) throw new Error("AIDA_DURATION"); const w = normWords(rawWords);
  if (!w.length) return { ok: false, fails: ["sem palavras do ASR"], action: "retry_asr" };
  const off = Number(opts.offsetSec) || 0, start = w[0].start + off, end = w[w.length - 1].end + off, dur = end - start, lead = Math.max(0, start - prof.voice_start_max_s * 0.5);
  const fails = [], eps = 1e-6;
  /* silêncio inicial de TTS pode ser aparado (não é palavra); o que passar de 0,3 s depois do aparo reprova */
  const startAfterTrim = start - Math.min(lead, Math.max(0, start - 0.05)), endAfterTrim = end - (start - startAfterTrim);
  if (startAfterTrim > prof.voice_start_max_s + eps) fails.push("voz começa em " + startAfterTrim.toFixed(2) + " s (> " + prof.voice_start_max_s + " s)");
  if (endAfterTrim > sec - prof.tail_min_s + eps) fails.push("voz termina em " + endAfterTrim.toFixed(2) + " s (> " + (sec - prof.tail_min_s).toFixed(2) + " s: margem final < " + prof.tail_min_s + " s)");
  if (dur < prof.voice_target_s[0] - eps) fails.push("voz curta: " + dur.toFixed(2) + " s < " + prof.voice_target_s[0] + " s"); if (dur > prof.voice_target_s[1] + eps) fails.push("voz longa: " + dur.toFixed(2) + " s > " + prof.voice_target_s[1] + " s");
  let pauseSec = 0, pauseCount = 0; for (let i = 1; i < w.length; i++) { const g = w[i].start - w[i - 1].end; if (g > 0.12) { pauseSec += g; pauseCount++; } }
  const mid = aimSec(prof), wpm = Number((w.length * 60 / dur).toFixed(0));
  return { ok: fails.length === 0, fails, startSec: Number(start.toFixed(3)), endSec: Number(end.toFixed(3)), voiceSec: Number(dur.toFixed(3)), trimLeadSec: Number((start - startAfterTrim).toFixed(3)), tailSec: Number((sec - endAfterTrim).toFixed(3)), wpm, wpmInReference: wpm >= LIB.audio.wpm_starting_range[0] && wpm <= LIB.audio.wpm_starting_range[1], action: fails.length ? (dur > prof.voice_target_s[1] || endAfterTrim > sec - prof.tail_min_s ? "rewrite_shorter" : "rewrite_longer") : "ok", factor: Number((mid / dur).toFixed(3)), audioCut: false, pauseSec: Number(pauseSec.toFixed(3)), pauseCount };
}
/* reescrita por duração real: nova meta de caracteres = anterior × (meio da janela ÷ duração medida); máx. 3 tentativas por configuração, depois FAILED_TIMING */
function rewriteForTiming(input, sec, prev, measured, opts) { return withPack(opts, () => rewriteCore(input, sec, prev, measured, opts)); }
function rewriteCore(input, sec, prev, measured, opts) {
  opts = opts || {}; const attempt = (Number(prev && prev.attempt) || 1) + 1; if (attempt > MAX_ATTEMPTS) return { ok: false, status: "FAILED_TIMING", reason: "3 tentativas esgotadas — revisão humana", attempt: attempt - 1, sec };
  const m = measured && measured.voiceSec ? measured : null; if (!m) return { ok: false, status: "FAILED_TIMING", reason: "sem medição real do TTS", attempt: attempt - 1, sec };
  const prof = LIB.durations[sec], mid = aimSec(prof), prevChars = prev.chars || TARGET_CHARS[sec];
  /* v10.6 — velocidade REAL suavizada: a mesma voz varia ±15% entre sínteses; usa a média PONDERADA de todas as medições (Σ caracteres ÷ Σ duração) — a medição atual entra em dobro — em vez de saltar com a última. */
  const obs = [{ chars: prevChars, voiceSec: m.voiceSec, pauseSec: Number(m.pauseSec) || 0, pauseCount: Number(m.pauseCount) || 0, w: 2 }].concat((Array.isArray(m.history) ? m.history : []).filter((h) => h && h.chars > 0 && h.voiceSec > 0).slice(0, 3).map((h) => Object.assign({ w: 1 }, h)));
  const sumC = obs.reduce((a, o) => a + o.chars * o.w, 0), sumV = obs.reduce((a, o) => a + o.voiceSec * o.w, 0), sumP = obs.reduce((a, o) => a + o.pauseSec * o.w, 0), cntP = obs.reduce((a, o) => a + o.pauseCount * o.w, 0), cps = sumC / sumV; /* caracteres/s REAIS (com as pausas) */
  const cpsSpeech = sumC / Math.max(1, sumV - sumP), pause = cntP > 0 ? sumP / cntP : 0.25;
  const over = m.voiceSec > sec * 1.05, /* voz passou de ~10,5 s (10 s): reduz a meta 1,5% a mais (a janela de 9,0 s deixa pouca folga para mais) — o fechamento (CTA) nunca pode ser cortado/engolido */
    tgt = Math.round(Math.max(prevChars * 0.6, Math.min(prevChars * 1.4, mid * cps * 0.99 * (over ? 0.985 : 1)))), f = tgt / prevChars;
  const r = buildAidaScript(input, sec, Object.assign({}, opts, { targetChars: tgt, narrow: true, model: { cpsSpeech: Number(cpsSpeech.toFixed(3)), pause: Number(pause.toFixed(3)) }, seed: (opts.seed == null ? shortName(input) : opts.seed) + "|r" + attempt, avoidPatterns: prev.templateId ? [prev.templateId] : [] }));
  r.attempt = attempt; r.rewrite = { from: prev.chars, toTarget: tgt, factor: Number(f.toFixed(3)), cps: Number(cps.toFixed(2)), cpsSpeech: Number(cpsSpeech.toFixed(2)), pause: Number(pause.toFixed(3)), reason: m.fails }; r.calibCps = Number(cps.toFixed(2)); r.rewrite.observations = obs.length; r.rewrite.overrun = over; return r;
}

/* ───────── QA: portões duros (não compensáveis) + nota HEURÍSTICA (nunca prova de vendas) ───────── */
function qaScore(r, opts) { return withPack({ lang: (r && r.lang) || (opts && opts.lang) }, () => qaCore(r, opts)); }
function qaCore(r, opts) {
  const W = LIB.quality_weights, gates = [], gate = (n, ok, d) => gates.push({ gate: n, ok: Boolean(ok), detail: d || "" });
  gate("sem_placeholders", !PH_RX.test(r.text)); gate("quatro_fases_aida", r.phases.length >= 4 || (r.phases.length === 3 && r.phases[2].phase === "action"), r.phases.map((p) => p.phase).join(">"));
  gate("cta_unica_final_audivel", r.text.endsWith(r.ctaText) && r.text.split(r.ctaText).length === 2 && (r.text.match(new RegExp(CUR ? CUR.ctaWordRx : "sacolinha", "gi")) || []).length === 1); gate("duracao_e_frames", LIB.durations[r.sec].frames === r.sec * 30);
  gate("alegacoes_rastreaveis", r.neutral || r.evidence.level === "verified_facts" || r.evidence.level === "listing"); gate("ancora_sku", r.publish.ready, r.publish.ready ? "" : r.publish.reason);
  const attN = r.phases[0].text.split(" ").length, sc = {
    gancho: /[!?]$/.test(r.phases[0].text) && attN <= 12 ? 1 : 0.6, desejo: r.phases.some((p) => p.phase === "desire") ? 1 : 0.7, beneficios: r.neutral ? 0.8 : 1, cta: 1, interpretacao: r.voiceProfile ? 1 : 0.5,
    naturalidade: (r.text.match(/!/g) || []).length <= 5 && !/(.)\1{3,}/.test(r.text) ? 1 : 0.7, sincronia: opts && opts.measured ? (opts.measured.ok ? 1 : 0.4) : (r.estSeconds >= r.timing.voiceTarget_s[0] - 1 && r.estSeconds <= r.sec - 0.3 ? 0.9 : 0.6), originalidade: 1
  };
  let score = 0; Object.keys(W).forEach((k) => { score += W[k] * (sc[k] == null ? 0 : sc[k]); }); score = Math.round(score);
  const hardOk = gates.filter((g) => g.gate !== "ancora_sku").every((g) => g.ok);
  return { hardGates: gates, hardOk, score, band: score < 70 ? "reprovar" : score < 80 ? "reescrever" : score < 90 ? "corrigir" : score < LIB.quality_premium ? "aprovação interna" : "premium", note: "nota HEURÍSTICA determinística; não é prova de vendas nem substitui escuta humana e teste em celulares reais" };
}

const API = { aimSec, TARGET_CHARS, CPS, MAX_ATTEMPTS, charWindow, NICHE_MAP, validateLibrary, eligibility, collectFacts, evidenceSet, varMap, expand, buildAidaScript, measureTiming, rewriteForTiming, qaScore, textIssues, nicheOf, library: LIB };
if (typeof module !== "undefined" && module.exports) module.exports = API; else if (typeof self !== "undefined") self.NX_HV_AIDA = API;
})();
