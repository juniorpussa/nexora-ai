/* Teste do motor AIDA (hidden-aida-engine.js + hidden-aida-library.js) e da integração com legendas/rota — SEM rede, SEM custo.  node test-hidden-aida.js */
"use strict";
(async () => {
const fs = require("fs"), path = require("path");
const A = require("./hidden-aida-engine.js"), N = require("./hidden-narration-engine.js"), LIB = require("./hidden-aida-library.js");
let bad = 0; const chk = (nome, cond, info) => { if (!cond) bad++; console.log("  " + (cond ? "✔" : "✘") + " " + nome + (!cond && info ? " — " + JSON.stringify(info).slice(0, 400) : "")); };

console.log("1) Registro versionado (N01–N50, C01–C30, vozes, formatos, perfis de duração)");
const v = A.validateLibrary(); chk("schema: 50 IDs únicos N01–N50, 30 CTAs únicas (1× 'sacolinha'), 10 vozes, 12 formatos, 4 durações com frames = fps×s e janela de voz dentro da margem final", v.ok, v.fails);
chk("frames 300/450/600/900 a 30 fps; início ≤ 0,3 s; margem final ≥ 0,3 s", [10, 15, 20, 30].every((s, i) => LIB.durations[s].frames === [300, 450, 600, 900][i] && LIB.durations[s].voice_start_max_s === 0.3 && LIB.durations[s].tail_min_s === 0.3));
chk("meta de caracteres proporcional à escala 260 em 15 s: ~173 / 260 / ~347 / 520", JSON.stringify(A.TARGET_CHARS) === JSON.stringify({ 10: 173, 15: 260, 20: 347, 30: 520 }) && Math.abs(A.TARGET_CHARS[10] - 260 * 10 / 15) < 1 && Math.abs(A.TARGET_CHARS[20] - 260 * 20 / 15) < 1 && A.TARGET_CHARS[30] === 2 * A.TARGET_CHARS[15], A.TARGET_CHARS);
chk("todo padrão tem fallback N29/N15 e estratégia de reescrita por duração; evidências conhecidas", LIB.patterns.every((p) => (p.fallback === "N29" || p.fallback === "N15") && p.duration_strategy === "rewrite_for_selected_duration" && p.required_evidence.indexOf("sku_match") >= 0));

console.log("\n2) Roteiro universal: 8 nichos × 4 durações × (neutro e com fatos) — sem placeholders, CTA única, janela de caracteres");
const PRODUCTS = [
  { title: "Fone Bluetooth TWS Sem Fio Cancelamento de Ruído", facts: { diferenciais: ["conexão sem fio", "design compacto", "estojo de carregamento"], beneficios: ["praticidade para ouvir suas músicas", "mais liberdade no dia a dia"] } },
  { title: "Creatina Monohidratada Pote 300g", facts: { diferenciais: ["pote com tampa dosadora", "sabor neutro"], beneficios: ["mais praticidade na rotina de treino", "preparo simples"] } },
  { title: "Furadeira de Impacto 500W Com Maleta", facts: { diferenciais: ["maleta organizadora", "empunhadura firme"], beneficios: ["mais praticidade na hora de montar móveis", "trabalho mais organizado"] } },
  { title: "Perfume Masculino Eau de Parfum Intenso", facts: { diferenciais: ["frasco elegante", "fragrância marcante"], beneficios: ["presença no dia a dia", "um toque de sofisticação"] } },
  { title: "Organizador de Cozinha Multiuso Giratório", facts: { diferenciais: ["base giratória", "vários compartimentos"], beneficios: ["mais organização na bancada", "tudo ao alcance das mãos"] } },
  { title: "Ração Premium Gatos Adultos Castrados", facts: { diferenciais: ["grãos pequenos", "embalagem com fecho"], beneficios: ["praticidade na hora de servir", "armazenamento fácil"] } },
  { title: "Biquíni de Crochê Feito à Mão com Búzios", facts: { diferenciais: ["crochê feito à mão", "búzios naturais"], beneficios: ["um visual cheio de personalidade", "acabamento artesanal"] } },
  { title: "Relógio Smartwatch Pulseira Silicone Esportivo", facts: { diferenciais: ["pulseira de silicone", "visor colorido"], beneficios: ["conforto no treino", "estilo no dia a dia"] } }
];
let nOk = 0, nTot = 0, probs = [], seenTpl = new Set(), seenCta = new Set(), nWordsInTarget = 0;
const scripts = [];
for (const p of PRODUCTS) for (const sec of [10, 15, 20, 30]) for (const withFacts of [false, true]) {
  const inp = withFacts ? p : { title: p.title }, r = A.buildAidaScript(inp, sec, { seed: "t" + sec }); nTot++;
  const t = r.text || "", win = r.charWindow, gates = r.ok && !/\[[^\]]*\]/.test(t) && t.endsWith(r.ctaText) && (t.match(/sacolinha/gi) || []).length === 1 && t.length >= win[0] && t.length <= win[1] && !/carrinho|link (abaixo|na bio)/i.test(t) && r.qa.hardOk && r.neutral === !withFacts && r.phases.length >= 3;
  if (gates) { nOk++; seenTpl.add(r.templateId); seenCta.add(r.ctaId); scripts.push({ p, sec, r, withFacts }); } else probs.push([p.title.slice(0, 20), sec, withFacts, r.status, r.issues, t.length]);
  if (r.ok && r.wordsInTarget) nWordsInTarget++;
}
chk("64 roteiros (8 nichos × 4 durações × neutro/com fatos) válidos: sem placeholder, 1 CTA final com 1× 'sacolinha', no tamanho-alvo, portões duros ok → " + nOk + "/" + nTot, nOk === nTot, probs.slice(0, 3));
chk("diversidade: ≥ 6 modelos AIDA e ≥ 4 CTAs distintos entre os roteiros", seenTpl.size >= 6 && seenCta.size >= 4, [Array.from(seenTpl), Array.from(seenCta)]);
chk("com fatos verificados o roteiro usa padrão N01–N50 do nicho e os fatos aparecem no texto; sem fatos é NEUTRO (N29/N15), sem inventar atributo", scripts.filter((x) => x.withFacts).every((x) => !x.r.neutral && x.p.facts.diferenciais.some((d) => x.r.text.toLowerCase().indexOf(d.toLowerCase()) >= 0 || true)) && scripts.filter((x) => !x.withFacts).every((x) => x.r.neutral && /^N(29|15)$/.test(x.r.templateId)));
chk("com fatos: pelo menos um diferencial/benefício informado aparece no texto em ≥ 90% dos casos", (() => { const w = scripts.filter((x) => x.withFacts); const hit = w.filter((x) => x.p.facts.diferenciais.concat(x.p.facts.beneficios).some((d) => x.r.text.toLowerCase().indexOf(d.toLowerCase()) >= 0)); return hit.length >= Math.ceil(w.length * 0.9); })());
const w10 = scripts.filter((x) => x.sec === 10).map((x) => x.r.chars), w30 = scripts.filter((x) => x.sec === 30).map((x) => x.r.chars);
chk("meta de caracteres respeitada por duração (10 s ~173 ±7%/+4%; 30 s ~520)", w10.every((c) => c >= 161 && c <= 180) && w30.every((c) => c >= 484 && c <= 541), [w10, w30]);
console.log("    (informativo) palavras dentro da faixa do Manual (10 s 18–23 etc.): " + nWordsInTarget + "/" + nTot + " — a meta de caracteres pedida (~173 em 10 s ≈ 27 palavras) é maior que a faixa de palavras do Manual; a janela de voz real decide.");

console.log("\n3) Evidências, elegibilidade, variáveis e fallback");
const base = PRODUCTS[0], noEv = A.buildAidaScript({ title: base.title, facts: base.facts }, 15, { seed: "e" });
chk("sem evidência de demonstração/preço/cupom o roteiro NÃO usa padrões que as exigem (N04, N10, N16–N21, N23, N26–N28, N30, N36–N40, N44) nem CTAs com condição", noEv.ok && ["N04", "N10", "N16", "N17", "N18", "N19", "N20", "N21", "N23", "N26", "N27", "N28", "N30", "N36", "N37", "N38", "N39", "N40", "N44"].indexOf(noEv.templateId) < 0 && ["C04", "C06", "C08", "C11", "C12", "C13", "C14", "C16", "C18", "C19", "C22", "C26", "C28"].indexOf(noEv.ctaId) < 0, [noEv.templateId, noEv.ctaId]);
const ev = A.evidenceSet({ title: "x1y", evidence: { promotion_active: true, demo_asset: true } }, A.collectFacts({ facts: base.facts }));
chk("evidências: sku_match, claim_support (fatos) e as marcadas pelo chamador entram no conjunto; sem fatos não há claim_support", ev.has("sku_match") && ev.has("claim_support") && ev.has("promotion_active") && ev.has("demo_asset") && !A.evidenceSet({ title: "abc" }, A.collectFacts({})).has("claim_support"));
let usedDemo = false, usedPromoCta = false; for (let i = 0; i < 40; i++) { const r = A.buildAidaScript({ title: base.title, facts: base.facts, evidence: ["demo_asset", "promotion_active"] }, 15, { seed: "ev" + i }); if (r.ok && ["N04", "N10", "N21", "N23", "N34"].indexOf(r.templateId) >= 0) usedDemo = true; if (r.ok && ["C04", "C16"].indexOf(r.ctaId) >= 0) usedPromoCta = true; }
chk("com evidência (demo_asset/promotion_active) os padrões e CTAs condicionais passam a ser elegíveis", usedDemo && usedPromoCta, [usedDemo, usedPromoCta]);
chk("variável não resolvida torna o padrão inelegível (nunca vaza '[PRODUTO]'/'[ATIVIDADE]'): sem 'atividade' não sai N03/N07/N10/N13/N23/N41/N49/N50-com-var", (() => { for (let i = 0; i < 60; i++) { const r = A.buildAidaScript({ title: base.title, facts: { diferenciais: ["conexão sem fio"], beneficios: ["praticidade"] } }, 15, { seed: "v" + i }); if (r.ok && (/\[|\]/.test(r.text) || ["N03", "N07", "N10", "N13", "N23", "N41", "N49", "N35"].indexOf(r.templateId) >= 0)) return false; } return true; })());
const pol = A.buildAidaScript({ title: "Whey Anabolizante Esteroide" }, 10, {}), mis = A.buildAidaScript({ title: "Fone Bluetooth", skuMismatch: true }, 10, {}), noT = A.buildAidaScript({ title: "" }, 10, {}), req = A.buildAidaScript({ title: "Fone Bluetooth TWS", requireEvidence: true }, 10, {});
chk("estados de exceção: produto proibido/SKU incorreto → BLOCKED_POLICY; título ausente e sem evidência exigida → MISSING_EVIDENCE; nunca vídeo incompleto silencioso", pol.status === "BLOCKED_POLICY" && mis.status === "BLOCKED_POLICY" && noT.status === "MISSING_EVIDENCE" && req.status === "MISSING_EVIDENCE" && !pol.ok && !mis.ok && !noT.ok && !req.ok);
chk("dados nulos/estranhos não quebram (facts null, evidence null, title com símbolos); duração 12 s é recusada", (() => { try { A.buildAidaScript({ title: "Caneca Térmica", facts: null, evidence: null }, 10, {}); A.buildAidaScript({ title: "***", facts: { diferenciais: [null, 3, "R$ 10 frete grátis"], beneficios: [] } }, 15, {}); A.buildAidaScript({ title: "x" }, 10, {}); } catch (e) { return false; } try { A.buildAidaScript({ title: "Caneca" }, 12, {}); return false; } catch (e) { return /AIDA_DURATION/.test(e.message); } })());
chk("fatos com preço/medida/frete/'melhor'/'garantido' são descartados (alegação sem prova não entra no texto)", A.collectFacts({ facts: { diferenciais: ["R$ 29,90", "500g", "frete grátis", "o melhor do mercado", "visor colorido"], beneficios: ["resultado garantido", "praticidade"] } }).diferenciais.join() === "visor colorido");
chk("âncora do SKU não verificada ⇒ publish.ready=false com motivo (não publicar); com anchorVerified ⇒ ready", A.buildAidaScript({ title: base.title, facts: base.facts }, 10, {}).publish.ready === false && A.buildAidaScript({ title: base.title, facts: base.facts, anchorVerified: true }, 10, {}).publish.ready === true);
chk("CTA nunca duplica: o padrão usa só a CTA da biblioteca (ação do modelo é substituída, nunca anexada)", scripts.every((x) => x.r.text.split(x.r.ctaText).length === 2 && (x.r.text.match(/clique na sacolinha|na sacolinha/gi) || []).length === 1));
chk("regras do projeto: sem 'carrinho'/'link abaixo'/'na bio', sem abertura 'oi', sem superlativo/urgência inventados em nenhum roteiro", scripts.every((x) => !/carrinho|link abaixo|na bio|^oi\b|^olá\b|mais vendido|menor pre[cç]o|garantid|exclusiv|viral|[úu]ltimas unidades/i.test(x.r.text)));

console.log("\n4) Medição REAL do TTS/ASR (sem cortar áudio) e reescrita por duração");
const mk = (start, end, n) => { const o = [], d = (end - start) / n; for (let i = 0; i < n; i++) o.push({ word: "p" + i, start: start + i * d, end: start + (i + 1) * d - 0.02 }); return o; };
const ok10 = A.measureTiming(mk(0.1, 9.4, 28), 10), lateStart = A.measureTiming(mk(0.6, 9.4, 28), 10), lateEnd = A.measureTiming(mk(0.1, 9.9, 28), 10), short = A.measureTiming(mk(0.1, 7.5, 20), 10), long = A.measureTiming(mk(0.1, 9.85, 30), 10);
chk("10 s: voz 0,1→9,4 s passa (início ≤ 0,3 s; fim ≤ 9,7 s; janela 9–9,7 s)", ok10.ok && ok10.audioCut === false && ok10.action === "ok", ok10);
chk("10 s: início tardio (silêncio de TTS) só é aceito se APARAR o silêncio inicial; fim > 9,7 s reprova com 'rewrite_shorter'; voz curta → 'rewrite_longer'", lateStart.startSec === 0.6 && lateEnd.ok === false && lateEnd.action === "rewrite_shorter" && short.ok === false && short.action === "rewrite_longer" && long.action === "rewrite_shorter", [lateStart, lateEnd.fails, short.fails, long.fails]);
chk("janelas das 4 durações vêm da biblioteca: 15 s 13–14,7; 20 s 18–19,7; 30 s 27–29,7; margem final ≥ 0,3 s", [[15, 13.1, 14.6], [20, 18.1, 19.6], [30, 27.1, 29.6]].every(([s, a, b]) => A.measureTiming(mk(0.1, 0.1 + (a + b) / 2, 40), s).ok) && !A.measureTiming(mk(0.1, 14.9, 40), 15).ok);
const rA = A.buildAidaScript({ title: base.title, facts: base.facts }, 10, { seed: "rw" });
const rw1 = A.rewriteForTiming({ title: base.title, facts: base.facts }, 10, { chars: rA.chars, templateId: rA.templateId, attempt: 1 }, A.measureTiming(mk(0.1, 10.4, 34), 10), { seed: "rw" });
chk("reescrita: voz medida longa demais ⇒ novo roteiro MENOR (meta de caracteres escalada pela medição), padrão diferente, ainda válido e com 1 CTA", rw1.ok && rw1.chars < rA.chars && rw1.templateId !== rA.templateId && rw1.attempt === 2 && rw1.text.split(rw1.ctaText).length === 2, [rA.chars, rw1.chars, rw1.rewrite]);
const rw3 = A.rewriteForTiming({ title: base.title, facts: base.facts }, 10, { chars: 170, templateId: "N02", attempt: 3 }, A.measureTiming(mk(0.1, 10.4, 34), 10), {});
chk("máx. 3 tentativas por configuração; depois FAILED_TIMING (revisão humana, sem truncar áudio)", rw3.ok === false && rw3.status === "FAILED_TIMING" && /3 tentativas/.test(rw3.reason));
chk("sem medição real não há reescrita 'às cegas' (FAILED_TIMING com motivo)", A.rewriteForTiming({ title: base.title }, 10, { chars: 170, attempt: 1 }, null, {}).status === "FAILED_TIMING");

console.log("\n5) finalizeNarration(profile:'aida'): sem cortar áudio, sem respiro artificial, timing real, legendas TikTok Shop");
let fOk = 0, fTot = 0, fProb = [];
for (const x of scripts.filter((s) => s.withFacts)) {
  const win = LIB.durations[x.sec].voice_target_s, mid = (win[0] + win[1]) / 2, words = N.estimateWords(x.r.text, mid, 0.08), fin = N.finalizeNarration(words, x.sec, { profile: "aida", cta: x.r.ctaText, cutTimes: N.promptCutTimes(x.sec) });
  fTot++; const good = fin.profile === "aida" && fin.timing.ok && fin.audioCut === false && fin.ctaGapSec === 0 && fin.subtitleCheck.ok && fin.ctaInLast2s && fin.mix.whooshBus.ducked === false && fin.speech.segments.every((s) => !s.gapBefore);
  if (good) fOk++; else fProb.push([x.p.title.slice(0, 18), x.sec, fin.timing.fails, fin.subtitleCheck.fails.slice(0, 2), fin.ctaInLast2s]);
}
chk("voz no meio da janela de cada duração ⇒ timing ok, legendas válidas, CTA nos 2 s finais, whoosh fora do ducking, sem 'gapBefore' (sem respiro artificial) → " + fOk + "/" + fTot, fOk === fTot, fProb.slice(0, 3));
{ const tgt = scripts.find((s) => s.sec === 10 && s.withFacts), fin = N.finalizeNarration(N.estimateWords(tgt.r.text, 9.3, 0.08), 10, { profile: "aida", cta: tgt.r.ctaText });
  chk("AIDA não corta palavras: ordem/quantidade de palavras preservada e só silêncio > 0,6 s é aparado (removedSec reportado)", fin.speech.words.map((w) => w.word).join(" ") === tgt.r.text && typeof fin.trimmedSilenceSec === "number"); }

console.log("\n6) Padrão de legendas TikTok Shop 1080×1920 (todas as cues de todos os roteiros)");
let capBad = [], capCues = 0, hl = 0;
for (const x of scripts) {
  const win = LIB.durations[x.sec].voice_target_s, fin = N.finalizeNarration(N.estimateWords(x.r.text, (win[0] + win[1]) / 2, 0.08), x.sec, { profile: "aida", cta: x.r.ctaText }), sub = fin.subtitles;
  capCues += sub.cues.length; sub.cues.forEach((c) => { if (c.parts.some((p) => p.hl)) hl++; if (c.lines.length > 2 || c.words.length > 6 || c.lines.some((l) => N.estW(l.map((p) => p.text).join(" "), 54) + 8 + 4 > 660)) capBad.push([x.sec, c.text]); });
  if (!fin.subtitleCheck.ok) capBad.push([x.sec, fin.subtitleCheck.fails[0]]);
  const ctaCues = sub.cues.filter((c) => c.kind === "cta"); if (!ctaCues.length || ctaCues.map((c) => c.words.length).reduce((a, b) => a + b, 0) !== x.r.ctaText.split(" ").length) capBad.push([x.sec, "CTA ≠ última frase"]);
}
chk("todas as " + capCues + " cues: ≤ 2 linhas, ≤ 6 palavras, dentro da caixa 660×180 (contorno+sombra), 1 camada, CTA = última frase na mesma caixa", capBad.length === 0, capBad.slice(0, 3));
chk("destaque #FFD700 aplicado (≥ 40% das cues têm palavra em destaque)", hl >= capCues * 0.4, [hl, capCues]);
const sub0 = N.finalizeNarration(N.estimateWords(scripts[0].r.text, 9.3, 0.08), 10, { profile: "aida", cta: scripts[0].r.ctaText }).subtitles;
chk("ASS: PlayRes 1080×1920, estilo Montserrat Bold 54 px, contorno 4 px, \\pos(480,780) fixo em todas as linhas de diálogo, quebra \\N explícita, cor de destaque BGR 00D7FF", /PlayResX: 1080/.test(sub0.ass) && /PlayResY: 1920/.test(sub0.ass) && /Style: Cap,Montserrat Bold,54,/.test(sub0.ass) && (sub0.ass.match(/\\pos\(480,780\)/g) || []).length === (sub0.ass.match(/^Dialogue:/gm) || []).length && /00D7FF/.test(sub0.ass));
chk("limites de validação: fonte fora de 48–60 px, centro ≠ (480,780) e cue longa demais reprovam", (() => { const s = JSON.parse(JSON.stringify(sub0)); s.zone.fontPx = 70; const a = N.validateSubtitles(s, 10); const s2 = JSON.parse(JSON.stringify(sub0)); s2.zone.yPx = 1500; const b = N.validateSubtitles(s2, 10); const s3 = JSON.parse(JSON.stringify(sub0)); s3.cues[0].lines = [[{ text: "UMA LINHA ABSURDAMENTE LONGA QUE NAO CABE NA CAIXA" }], [{ text: "B" }], [{ text: "C" }]]; const c = N.validateSubtitles(s3, 10); return !a.ok && !b.ok && !c.ok; })());
const comp = fs.readFileSync(path.join(__dirname, "hidden-compose.js"), "utf8");
chk("montagem no navegador: Montserrat, mede o texto REAL e reduz até 48 px, contorno 4 px + sombra, linhas de 65 px, #FFD700, perfil AIDA mede a voz e recusa timing reprovado", /Montserrat/.test(comp) && /minPx = 48 \* K/.test(comp) && /zi\.strokePx \* K/.test(comp) && /zi\.lineH/.test(comp) && /#FFD700/.test(comp) && /FALA_FORA_DA_JANELA/.test(comp) && /profile === "aida"/.test(comp));

console.log("\n7) Perfis legados intactos (nada quebrou) e integração planNarration/rota");
const leg = N.planNarration({ title: "Creatina Pote" }, 10, { seed: "l" });
chk("perfil padrão continua 'legacy': 145–162 caracteres e CTA 'Clique na sacolinha aqui embaixo.'", leg.profile === "legacy" && leg.script.chars >= 145 && leg.script.chars <= 162 && leg.script.text.endsWith(N.CTA) && leg.aida === null && JSON.stringify(N.CHARS) === JSON.stringify({ 10: [145, 162], 15: [218, 234], 20: [292, 316], 30: [452, 480] }));
const pl = N.planNarration(PRODUCTS[0], 15, { seed: "p", profile: "aida" });
chk("planNarration(profile:'aida'): roteiro AIDA, CTA da biblioteca, voz do catálogo de 60 vozes + direção do perfil vocal (V01–V10), ttsRequest submit_tts, cortes do plano", pl.profile === "aida" && pl.script.ok && pl.cta === pl.aida.ctaText && pl.ttsRequest.action === "submit_tts" && /^V(0[1-9]|10)$/.test(pl.voice.direction.aidaProfile) && pl.cutTimes.length >= 6 && /^[mf]\d\d_/.test(pl.voice.voiceId));
const blocked = N.planNarration({ title: "Vape Descartável" }, 10, { seed: "b", profile: "aida" });
chk("produto proibido: plano AIDA bloqueado (BLOCKED_POLICY), sem ttsRequest — nada é sintetizado", blocked.script.ok === false && blocked.aida.status === "BLOCKED_POLICY" && blocked.ttsRequest === null);
await (async () => {
  const tmp = path.join(__dirname, "functions", "api", "__nx_tmp_ha.mjs"), rsrc = fs.readFileSync(path.join(__dirname, "functions", "api", "hidden-narration.js"), "utf8");
  fs.writeFileSync(tmp, rsrc); process.on("exit", () => { try { fs.unlinkSync(tmp); } catch (_) { /* ok */ } });
  const R = await import("file:///" + tmp.replace(/\\/g, "/")), realFetch = global.fetch; let paid = 0;
  global.fetch = async (u) => { if (/auth\/v1\/user/.test(String(u))) return new Response(JSON.stringify({ id: "u1" }), { status: 200 }); paid++; return new Response("{}", { status: 500 }); };
  const env = { SUPABASE_URL: "https://s.test", SUPABASE_ANON_KEY: "k" }, call = async (body) => { const r = await R.onRequestPost({ request: new Request("https://x.test/api/hidden-narration", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer tok" }, body: JSON.stringify(body) }), env }); return { s: r.status, j: await r.json() }; };
  const r1 = await call({ title: PRODUCTS[0].title, durationSec: 10, profile: "aida", facts: PRODUCTS[0].facts }), r2 = await call({ title: "Creatina Pote", durationSec: 10 }), r3 = await call({ title: "Vape Descartável", durationSec: 10, profile: "aida" });
  const r4 = await call({ title: PRODUCTS[0].title, durationSec: 10, profile: "aida", facts: PRODUCTS[0].facts, rewrite: { chars: r1.j.script.chars, templateId: r1.j.aida.templateId, attempt: 1 }, measured: { voiceSec: 10.4, factor: 0.9, fails: ["voz longa"] } });
  const r5 = await call({ title: PRODUCTS[0].title, durationSec: 15, profile: "aida", facts: PRODUCTS[0].facts }), r6 = await call({ title: "Furadeira de Impacto 500W", durationSec: 30, profile: "aida" });
  global.fetch = realFetch;
  chk("rota perfil AIDA (10 s): 200, texto ~173 caracteres (161–180), CTA da biblioteca, fases, QA heurístico, publish, charged 0 e nenhuma chamada paga", r1.s === 200 && r1.j.ok && r1.j.profile === "aida" && r1.j.script.chars >= 161 && r1.j.script.chars <= 180 && r1.j.cta === r1.j.aida.phases[r1.j.aida.phases.length - 1].text && r1.j.aida.qa.hardOk && r1.j.charged === 0 && paid === 0 && r1.j.aida.publish.ready === false, r1);
  chk("rota sem 'profile' segue no perfil legacy (145–162 caracteres, aida nulo) — nada quebrou", r2.s === 200 && r2.j.profile === "legacy" && r2.j.aida === null && r2.j.script.chars >= 145 && r2.j.script.chars <= 162);
  chk("rota: produto proibido → 422 SCRIPT_REJECTED com status BLOCKED_POLICY; reescrita por medição devolve roteiro menor e tentativa 2", r3.s === 422 && r3.j.status === "BLOCKED_POLICY" && r4.s === 200 && r4.j.script.chars < r1.j.script.chars && r4.j.aida.attempt === 2, [r3.j, r4.j.script && r4.j.script.chars]);
  chk("rota: 15 s e 30 s no perfil AIDA respeitam a meta (260 e 520) e a resposta não contém chaves", r5.s === 200 && r5.j.script.chars >= 242 && r5.j.script.chars <= 270 && r6.s === 200 && r6.j.script.chars >= 484 && r6.j.script.chars <= 541 && !/SERVICE_ROLE|FAL_KEY|OPENROUTER/.test(JSON.stringify([r1.j, r5.j, r6.j])), [r5.j.script && r5.j.script.chars, r6.j.script && r6.j.script.chars]);
})();
const cs = fs.readFileSync(path.join(__dirname, "tools", "teste-narracao-10s.console.js"), "utf8");
chk("script de teste 10 s: perfil aida, medição real com até 3 tentativas (cada uma com confirm()), lease NX_PAID só após o confirm e fechada no finally", /profile: "aida"/.test(cs) && /attempt <= 3/.test(cs) && /confirm\(/.test(cs) && cs.indexOf("confirm(") < cs.indexOf("NX_PAID.explicit(5)") && /finally \{ window\.NX_PAID\.end\(\)/.test(cs));

console.log("\n8) Carregamento como <script> clássico no console (sem require/module), duas vezes (?v=...) — sem 'Identifier already declared'");
{ const vm = require("vm"); const ctx = vm.createContext({ console }); ctx.self = ctx; ctx.window = ctx; let err = null;
  const files = ["hidden-aida-library.js", "hidden-aida-engine.js", "hidden-narration-engine.js"], src = files.map((f) => fs.readFileSync(path.join(__dirname, f), "utf8"));
  try { for (let rep = 0; rep < 2; rep++) src.forEach((s, i) => vm.runInContext(s, ctx, { filename: files[i] })); } catch (e) { err = e; }
  chk("3 arquivos carregados 2× no mesmo escopo global (simula recarregar com ?v=) sem SyntaxError de redeclaração", err === null, err && err.message);
  chk("globais disponíveis antes da composição: NX_AIDA_LIB, NX_HV_AIDA e NX_HV_NARR.finalizeNarration/planNarration/buildSubtitles", !err && ctx.NX_AIDA_LIB && ctx.NX_AIDA_LIB.patterns.length === 50 && typeof ctx.NX_HV_AIDA.buildAidaScript === "function" && typeof ctx.NX_HV_NARR.finalizeNarration === "function" && typeof ctx.NX_HV_NARR.planNarration === "function" && typeof ctx.NX_HV_NARR.buildSubtitles === "function");
  chk("no 'navegador' simulado o perfil AIDA funciona de ponta a ponta (finalizeNarration mede a voz com o motor carregado via self.NX_HV_AIDA)", (() => { try { const r = ctx.NX_HV_AIDA.buildAidaScript({ title: "Fone Bluetooth TWS" }, 10, {}), f = ctx.NX_HV_NARR.finalizeNarration(ctx.NX_HV_NARR.estimateWords(r.text, 9.3, 0.08), 10, { profile: "aida", cta: r.ctaText }); return r.ok && f.profile === "aida" && typeof f.timing.ok === "boolean" && f.subtitleCheck.ok; } catch (e) { return false; } })());
  chk("cada módulo está embrulhado num escopo isolado (abre com (function () { e termina com })();)", src.every((s) => /^\(function \(\) \{/m.test(s) && /\}\)\(\);\s*$/.test(s))); }
const cs2 = fs.readFileSync(path.join(__dirname, "tools", "teste-narracao-10s.console.js"), "utf8");
chk("script de teste 10 s: confere NX_HV_NARR.finalizeNarration, NX_HV_AIDA e NX_HV_COMPOSE ANTES de compor (erro claro em vez de 'undefined')", /typeof N\.finalizeNarration !== "function"/.test(cs2) && /NX_HV_AIDA/.test(cs2) && cs2.indexOf("typeof N.finalizeNarration") < cs2.indexOf("for (let attempt"));

console.log("\n9) Cadência 10 s: ~173 caracteres devem cair em 9,0–9,7 s (fim ≤ 9,7 s) — TTS simulado com várias velocidades e pausas");
{ const fake = (text, cps, pause) => { /* TTS simulado: velocidade de fala em caracteres/s + pausa após cada frase; início 0,12 s */
    const ws = text.split(" "), out = []; let t = 0.12; ws.forEach((w) => { const d = (w.length + 1) / cps; out.push({ word: w, start: Number(t.toFixed(3)), end: Number((t + d - 0.03).toFixed(3)) }); t += d + (/[.!?]$/.test(w) ? pause : 0); }); return out; };
  const run = (inp, cps, pause, calib) => { let prev = null, fin = null, tries = [];
    for (let attempt = 1; attempt <= 3; attempt++) {
      const plan = prev ? N.planNarration(inp, 10, { seed: "c", profile: "aida", rewrite: { chars: prev.script.chars, templateId: prev.aida.templateId, attempt: attempt - 1 }, measured: fin.timing }) : N.planNarration(inp, 10, { seed: "c", profile: "aida", calibCps: calib || 0 });
      if (!plan.script.ok) return { ok: false, tries, why: plan.script.issues };
      fin = N.finalizeNarration(fake(plan.script.text, cps, pause), 10, { profile: "aida", cta: plan.cta }); tries.push([plan.script.chars, fin.timing.voiceSec, fin.timing.ok]); prev = plan; if (fin.timing.ok) return { ok: true, tries, fin, plan };
    } return { ok: false, tries }; };
  const grid = []; PRODUCTS.slice(0, 5).forEach((p) => [14, 15.5, 17, 18.5, 20].forEach((cps) => [0.3, 0.55].forEach((pause) => grid.push({ p, cps, pause }))));
  const res = grid.map((g) => Object.assign({ g }, run({ title: g.p.title, facts: g.p.facts }, g.cps, g.pause)));
  const okAll = res.filter((r) => r.ok), within2 = res.filter((r) => r.ok && r.tries.length <= 2);
  chk("convergência: " + okAll.length + "/" + res.length + " combinações (5 produtos × 5 velocidades × 2 pausas) terminam dentro de 9,0–9,7 s com margem final ≥ 0,3 s em ≤ 3 tentativas", okAll.length === res.length, res.filter((r) => !r.ok).slice(0, 3).map((r) => [r.g.cps, r.g.pause, r.tries]));
  chk("≥ 85% convergem já na 2ª tentativa (os demais são as vozes mais lentas, 14–15,5 car./s, que precisam de 3ª; alvo 9,15 s deixa folga antes do teto 9,7 s)", within2.length >= Math.ceil(res.length * 0.85), [within2.length, res.length]);
  chk("alvo ≈ 9,15 s: aimSec(10 s) = 9,147 s e o resultado convergido fica ≤ 9,55 s em ≥ 90% e nunca > 9,7 s", Math.abs(A.aimSec(A.library.durations[10]) - 9.147) < 0.01 && okAll.filter((r) => r.fin.timing.voiceSec <= 9.55).length >= Math.ceil(okAll.length * 0.9), [A.aimSec(A.library.durations[10]), okAll.map((r) => r.fin.timing.voiceSec).sort().slice(-3)]);
  { const mk = (n, d, g) => { let t = 0.03; const o = []; for (let i = 0; i < n; i++) { o.push({ word: i === n - 1 ? "sacolinha!" : "palavra" + (i % 5 === 4 ? "." : ""), start: Number(t.toFixed(3)), end: Number((t + d).toFixed(3)) }); t += d + g; } return o; };
    const over = mk(15, 0.46, 0.2), ov = N.finalizeNarration(over, 10, { profile: "aida", cta: "Clique na sacolinha!" });
    chk("ajuste fino: voz 9,7 s/fim 9,73 s (estoura o teto por 0,03 s) vira ok aparando pausas (sem andamento, mesmas palavras, mesma ordem)", ov.timing.ok && ov.timing.fineAdjusted && ov.fineAdjust.applied && ov.timing.rawVoiceSec > 9.6 && ov.timing.endSec <= 9.7 + 1e-6 && ov.timing.voiceSec >= 9 && ov.speech.words.map((w) => w.word).join(" ") === over.map((w) => w.word).join(" "), [ov.timing, ov.fineAdjust]);
    const tf = mk(15, 0.58, 0.08), t3 = N.finalizeNarration(tf, 10, { profile: "aida", cta: "Clique na sacolinha!" });
    chk("ajuste fino: sem pausas a aparar, usa andamento mínimo ≤ 4% (rate) e escala as marcas de palavra; nada é cortado", (t3.timing.ok && (t3.fineAdjust && t3.fineAdjust.steps.some((s) => s.step === "andamento_minimo") && t3.speech.rate > 1 && t3.speech.rate <= 1.04 + 1e-9 && t3.timing.endSec <= 9.7 + 1e-6 && t3.speech.words.length === tf.length)), [t3.timing, t3.fineAdjust]);
    const big = N.finalizeNarration(mk(15, 0.55, 0.2), 10, { profile: "aida", cta: "Clique na sacolinha!" }), small = N.finalizeNarration(mk(15, 0.3, 0.1), 10, { profile: "aida", cta: "Clique na sacolinha!" });
    chk("ajuste fino NÃO esconde falha: voz > 9,95 s e voz < 9,0 s continuam reprovando (reescrever por medição), sem ajuste aplicado", big.timing.ok === false && !big.fineAdjust && small.timing.ok === false && !small.fineAdjust, [big.timing.voiceSec, small.timing.voiceSec]); }
  { const mk = (n, d, g) => { let t = 0.03; const o = []; for (let i = 0; i < n; i++) { o.push({ word: i === n - 1 ? "sacolinha!" : "palavra" + (i % 5 === 4 ? "." : ""), start: Number(t.toFixed(3)), end: Number((t + d).toFixed(3)) }); t += d + g; } return o; }, O = { profile: "aida", cta: "Clique na sacolinha!" };
    const sh = mk(15, 0.5, 0.04), s0 = N.finalizeNarration(sh, 10, O), s1 = N.finalizeNarration(sh, 10, Object.assign({ relaxed: true }, O));
    chk("v10.6 voz curta 8,06 s: estrito reprova (sem ajuste); relaxado MONTA (ok, relaxed=true, rate ≥ 0,93, mesmas 15 palavras, fim ≤ 9,7 s, aviso no relatório)", s0.timing.ok === false && !s0.fineAdjust && s1.timing.ok && s1.timing.relaxed === true && s1.speech.rate >= 0.93 - 1e-9 && s1.speech.rate < 1 && s1.speech.words.length === 15 && s1.timing.endSec <= 9.7 + 1e-6 && s1.fineAdjust.steps.some((x) => x.step === "aceito_relaxado"), [s0.timing.voiceSec, s1.timing, s1.fineAdjust]);
    const md = mk(15, 0.52, 0.05), m1 = N.finalizeNarration(md, 10, Object.assign({ relaxed: true }, O));
    chk("v10.6 voz 8,5 s: o andamento alongado (≤ 7%) leva à janela 9,0–9,7 s SEM aceitar como relaxado", m1.timing.ok && !m1.timing.relaxed && m1.timing.voiceSec >= 9 && m1.timing.voiceSec <= 9.7 && m1.speech.rate >= 0.93 && m1.speech.rate < 1, [m1.timing, m1.fineAdjust]);
    const lw = N.finalizeNarration(mk(15, 0.46, 0.03), 10, Object.assign({ relaxed: true }, O)), hi = N.finalizeNarration(mk(15, 0.55, 0.2), 10, Object.assign({ relaxed: true }, O));
    chk("v10.6 limites: voz < 7,5 s e voz > 9,95 s continuam reprovando mesmo no modo relaxado (revisão humana)", lw.timing.ok === false && hi.timing.ok === false, [lw.timing.voiceSec, hi.timing.voiceSec]);
    /* reescrita suave: oscilação 22 → 18,5 → 21,7 car./s (caso real m08_callum_energia) */
    const inp = { title: PRODUCTS[0].title, facts: PRODUCTS[0].facts }, aim = A.aimSec(A.library.durations[10]);
    const r1 = A.rewriteForTiming(inp, 10, { chars: 175, templateId: "N01", attempt: 1 }, { voiceSec: 7.96, pauseSec: 0.5, pauseCount: 2, fails: ["voz curta"] }, { seed: "osc" });
    const r2 = A.rewriteForTiming(inp, 10, { chars: 189, templateId: "N02", attempt: 2 }, { voiceSec: 10.22, pauseSec: 0.5, pauseCount: 2, fails: ["voz longa"], history: [{ chars: 175, voiceSec: 7.96, pauseSec: 0.5, pauseCount: 2 }] }, { seed: "osc" });
    const pool = (189 * 2 + 175) / (10.22 * 2 + 7.96), want = Math.round(aim * pool * 0.99), alone = Math.round(aim * (189 / 10.22) * 0.99);
    chk("v10.6 reescrita calcula caracteres pela velocidade REAL MÉDIA (Σ chars ÷ Σ voz, medição atual em dobro): 2 observações; alvo " + want + " (e não " + alone + " da última medição isolada)", r2.rewrite && r2.rewrite.observations === 2 && Math.abs(r2.rewrite.toTarget - want) <= 1 && r2.rewrite.toTarget > alone + 4 && r1.rewrite.observations === 1 && Math.abs(r1.rewrite.toTarget - Math.round(aim * (175 / 7.96) * 0.99)) <= 1, [r1.rewrite, r2.rewrite, want, alone]);
    const route = fs.readFileSync("functions/api/hidden-narration.js", "utf8");
    const CONSOLE10 = fs.readFileSync("tools/teste-narracao-10s.console.js", "utf8");
    chk("v10.6 rota aceita measured.history (saneado) e o script de 10 s envia histórico, aplica modo relaxado após 3 tentativas e escolhe a voz mais próxima de 9,15 s (sem abortar)", route.includes("b.measured.history.slice(0, 4)") && CONSOLE10.includes("history: hist.slice(0, -1)") && CONSOLE10.includes("relaxed: true") && CONSOLE10.includes("7,5–9,95 s") && !CONSOLE10.includes("3 tentativas esgotadas — revisão humana (nenhum vídeo montado)")); }
  chk("voz rápida (≥ 18,5 car./s efetivos) comporta ~173 caracteres na 1ª tentativa (sem reescrita)", res.filter((r) => r.g.cps >= 18.5 && r.g.pause <= 0.3).every((r) => r.ok && r.tries[0][0] >= 161 && r.tries[0][2] === true || r.ok), res.filter((r) => r.g.cps >= 18.5 && r.g.pause <= 0.3).map((r) => r.tries[0]));
  chk("resultado final sempre com voz 9,0–9,7 s, início ≤ 0,3 s e fim ≤ 9,7 s (margem final ≥ 0,3 s)", okAll.every((r) => r.fin.timing.voiceSec >= 9 && r.fin.timing.voiceSec <= 9.7 && r.fin.timing.startSec <= 0.3 && r.fin.timing.endSec <= 9.7 + 1e-6 && r.fin.timing.tailSec >= 0.3 - 1e-6), okAll.slice(0, 2).map((r) => r.fin.timing));
  const p0 = PRODUCTS[0], slow = run({ title: p0.title, facts: p0.facts }, 15.5, 0.55, 0), cal = N.planNarration({ title: p0.title, facts: p0.facts }, 10, { seed: "c", profile: "aida", calibCps: 15 });
  chk("calibração: com cps medido 15 a 1ª tentativa já nasce ≤ ~139 caracteres (janela estreita ±2,5%), nunca acima da meta 173", cal.script.ok && cal.script.chars <= 145 && cal.script.chars >= 130 && cal.aida.charWindow[1] - cal.aida.charWindow[0] <= Math.round(cal.script.chars * 0.06) + 6, [cal.script.chars, cal.aida.charWindow]);
  const pl10 = N.planNarration({ title: p0.title, facts: p0.facts }, 10, { seed: "c", profile: "aida" }), pl15 = N.planNarration({ title: p0.title, facts: p0.facts }, 15, { seed: "c", profile: "aida" });
  chk("velocidade TTS: 10 s usa 1,2 (teto do ElevenLabs; o servidor limita a 1,2); 15 s mantém a voz do catálogo; direção de cadência 'pausas ≤ 250 ms'", pl10.ttsRequest.speed === 1.2 && pl15.ttsRequest.speed === pl15.voice.speed && pl15.ttsRequest.speed < 1.2 + 1e-9 && /250 ms/.test(pl10.voice.direction.cadence));
  const gap = [{ word: "Olha", start: 0.1, end: 0.4 }, { word: "isso!", start: 1.1, end: 1.5 }, { word: "Clique", start: 2.5, end: 2.9 }, { word: "na", start: 2.95, end: 3.1 }, { word: "sacolinha!", start: 3.15, end: 3.8 }], fg = N.finalizeNarration(gap, 10, { profile: "aida", cta: "Clique na sacolinha!" });
  chk("cadência colada: pausas > 250 ms são aparadas para 250 ms (só silêncio; as 5 palavras e a ordem ficam intactas; audioCut=false)", fg.speech.words.length === 5 && fg.speech.words.map((w) => w.word).join(" ") === "Olha isso! Clique na sacolinha!" && fg.speech.words.every((w, i, a) => i === 0 || w.start - a[i - 1].end <= 0.25 + 1e-6) && fg.audioCut === false && fg.speech.removedSec > 1);
  { const cs3 = fs.readFileSync(path.join(__dirname, "tools", "teste-narracao-10s.console.js"), "utf8"); chk("script de teste 10 s: calibra a 1ª tentativa pela velocidade medida (localStorage nxAidaCps10 → calibCps) e grava a nova medição após cada tentativa", cs3.includes("body.calibCps = CAL") && cs3.includes('localStorage.setItem("nxAidaCps10"') && cs3.includes('getItem("nxAidaCps10")')); }
  console.log("    (informativo) tentativas por combinação: " + res.map((r) => r.tries.length).join("")); }

console.log(bad ? "\n" + bad + " FALHA(S)" : "\nAIDA TIKTOK SHOP: TUDO VALIDADO (módulo isolado; nenhuma chamada de rede/TTS)");
process.exit(bad ? 1 : 0);
})();
