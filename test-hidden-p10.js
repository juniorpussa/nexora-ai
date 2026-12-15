/* Testes do MOTOR INDEPENDENTE de narração persuasiva de 10 s + sincronia de legendas (v11.0). Sem rede/TTS/pago. */
"use strict";
const fs = require("fs"), vm = require("vm");
const P = require("./hidden-persuasion-10s.js"), A = require("./hidden-aida-engine.js"), N = require("./hidden-narration-engine.js");
let fails = 0; const chk = (n, ok, info) => { console.log((ok ? "  ✔ " : "  ✘ ") + n + (ok ? "" : " — " + String(JSON.stringify(info)).slice(0, 700))); if (!ok) fails++; };

const PRODUCTS = [
  { title: "Fone Bluetooth TWS Sem Fio Cancelamento de Ruído", facts: { diferenciais: ["conexão sem fio", "design compacto"], beneficios: ["praticidade para ouvir suas músicas"] } },
  { title: "Creatina Monohidratada Pote 300g", facts: { diferenciais: ["pote de 300g"], beneficios: ["mais disposição no treino"] } },
  { title: "Furadeira de Impacto 500W Com Maleta" }, { title: "Perfume Masculino Eau de Parfum Intenso" }, { title: "Organizador de Cozinha Multiuso Giratório" },
  { title: "Ração Premium Gatos Adultos Castrados" }, { title: "Bolsa Térmica Feminina" }, { title: "Relógio Smartwatch Pulseira Silicone Esportivo" }
];
const FEM = /^(Creatina|Furadeira|Ração|Bolsa)/, MASC = /^(Fone|Perfume|Organizador|Relógio)/;

console.log("1) Catálogo de padrões");
chk("10 padrões P01–P10 (preço, cético, dor, antes/depois, segredo, review, FOMO, comparativo, rotina/presente, teste extremo), cada um com ≥ 2 ganchos e ≥ 3 frases", P.PATTERNS.length === 10 && P.PATTERNS.every((p, i) => p.id === "P" + String(i + 1).padStart(2, "0") && p.hooks.length >= 2 && p.mid.length >= 3));
chk("nenhum gatilho exige evidência paga; P01 tem ganchos com e sem dado de preço; nenhum gancho começa com oi/apresentação", P.PATTERNS.every((p) => p.needs.length === 0) && P.PATTERNS[0].hooksData && P.PATTERNS.every((p) => p.hooks.concat(p.hooksData || []).every((h) => !/^(oi|olá|ola|e aí|bom dia|hoje eu vou|vou te mostrar|conheça)/i.test(h))));

console.log("\n2) Geração: gancho no meio da ação, benefício, concordância e CTA fechando");
const outs = [], usedIds = new Set();
PRODUCTS.forEach((p, pi) => { for (let i = 0; i < 12; i++) { const inp = i % 2 ? { title: p.title } : p, r = P.build(inp, 10, { seed: "t" + pi + "-" + i }); outs.push({ p, r, hasFacts: !!inp.facts }); if (r.ok) usedIds.add(r.templateId); } });
const okR = outs.filter((o) => o.r.ok);
chk("≥ 95% geram (" + okR.length + "/" + outs.length + "): 20–28 palavras (~8,5–9,2 s), dentro da janela de caracteres, engine p10", okR.length >= Math.ceil(outs.length * 0.95) && okR.every((o) => o.r.engine === "p10" && o.r.words >= 20 && o.r.words <= 28 && o.r.chars >= o.r.charWindow[0] && o.r.chars <= o.r.charWindow[1]), okR.filter((o) => o.r.words < 20 || o.r.words > 28).slice(0, 2).map((o) => o.r.text));
chk("TODOS terminam em 'Clica na sacolinha!' (1× 'sacolinha'; nunca 'carrinho'/'link'), ctaId C00", okR.every((o) => o.r.text.endsWith("Clica na sacolinha!") && (o.r.text.match(/sacolinha/gi) || []).length === 1 && !/carrinho|link/i.test(o.r.text) && o.r.ctaId === "C00" && o.r.ctaText === "Clica na sacolinha!"));
const first = (t) => t.split(/(?<=[.!?])\s+/)[0];
chk("abre NA 1ª SÍLABA com o gancho (1ª frase ≤ 40 car., sem oi/apresentação/'olha só'/'conheça')", okR.every((o) => first(o.r.text).length <= 40 && !/^(oi|olá|e aí|conheça|apresento|hoje eu vou|vou te mostrar)/i.test(o.r.text) && !/olha só/i.test(o.r.text)), okR.slice(0, 3).map((o) => first(o.r.text)));
chk("frases curtas e encadeadas (95% ≤ 60 car. sem o nome, nenhuma frase repetida) — sem respiros longos", (() => { const ss = [].concat(...okR.map((o) => o.r.text.split(o.r.productName).join("").split(/(?<=[.!?])\s+/))); return ss.filter((s) => s.length <= 60).length >= ss.length * 0.95 && okR.every((o) => { const s = o.r.text.split(/(?<=[.!?])\s+/).map((x) => x.toLowerCase()); return new Set(s).size === s.length; }); })());
chk("cada texto cita o produto 1× (nome de 2+ palavras) e frases começam com maiúscula", okR.every((o) => o.r.text.toLowerCase().split(o.r.productName.toLowerCase()).length - 1 === 1 && o.r.text.split(/(?<=[.!?])\s+/).every((s) => /^[A-ZÀ-Ú]/.test(s))), okR.filter((o) => o.r.text.toLowerCase().split(o.r.productName.toLowerCase()).length - 1 !== 1).slice(0, 2).map((o) => o.r.text));
const fem = okR.filter((o) => FEM.test(o.p.title)), masc = okR.filter((o) => MASC.test(o.p.title));
chk("concordância: femininos (" + fem.length + ") nunca recebem esse/este/o/do/ele junto do nome; masculinos (" + masc.length + ") nunca essa/a/da/ela", fem.length > 20 && masc.length > 20 && fem.every((o) => !/\b(d?n?es[st]e|o|do|no|ele) (Creatina|Furadeira|Ração|Bolsa)/i.test(o.r.text) && !/\bele\b/i.test(o.r.text)) && masc.every((o) => !/\b(d?n?es[st]a|a|da|na|ela) (Fone|Perfume|Organizador|Relógio)/i.test(o.r.text) && !/\bela\b/i.test(o.r.text)), fem.concat(masc).filter((o) => /\b(ele|ela|esse|essa|o|a) (Fone|Perfume|Organizador|Relógio|Creatina|Furadeira|Ração|Bolsa)/i.test(o.r.text)).slice(0, 2).map((o) => o.r.text));
chk("pronome (Ele/Ela) nunca aparece antes do nome do produto", okR.every((o) => { const m = /(^|[.!?] )(Ele|Ela) /.exec(o.r.text); return !m || o.r.text.toLowerCase().indexOf(o.r.productName.toLowerCase()) < m.index; }));
chk("benefício/diferencial verificados entram só quando informados (nunca inventados): com fatos aparece 'Você ganha <benefício>'/'O diferencial é …' em ≥ 1 texto; sem fatos nenhum", okR.some((o) => o.hasFacts && /Você ganha|O diferencial é/.test(o.r.text)) && okR.filter((o) => !o.hasFacts).every((o) => !/Você ganha|O diferencial é/.test(o.r.text)));
chk("sem alegações proibidas (garantido, 100%, mais vendido, menor preço, exclusivo, viral, cura) e, SEM dados reais do anúncio, sem valor/%/cupom/frete grátis/desconto (só 'oferta' genérica)", okR.every((o) => !/(garantid|100%|mais vendido|menor pre|exclusiv|viral|cura|milagr)/i.test(o.r.text) && !/(ds?%|reais|R$|cupom|frete gr|desconto|preço)/i.test(o.r.text)), okR.filter((o) => /(ds?%|reais|cupom|frete gr|desconto|preço)/i.test(o.r.text)).slice(0, 2).map((o) => o.r.text));
chk("os 10 gatilhos aparecem (variedade ≥ 8 de 10) → " + Array.from(usedIds).sort().join(","), usedIds.size >= 8);
let p01 = 0, badData = 0; for (let i = 0; i < 60; i++) { const r = P.build({ title: PRODUCTS[1].title, listing: { price: "R$ 49,90", discount: "30%", cupom: true, frete: true } }, 10, { seed: "pr" + i }); if (r.ok && r.templateId === "P01") { p01++; if (!/preço|49,90 reais|30%|cupom|frete grátis/.test(r.text)) badData++; } if (r.ok && /reais|%|cupom|frete gr/i.test(r.text) && !/49,90 reais|30%|cupom disponível|frete grátis/.test(r.text)) badData++; }
chk("P01 usa SOMENTE dados reais do anúncio (preço 49,90 / 30% / cupom / frete) → " + p01 + "/60 com dados; texto capturado também vira dado (R$ 25,00; 20% off); valores inventados: " + badData, p01 >= 1 && badData === 0 && P.listingData({ title: "x", description: "Por R$ 25,00 com 20% off e frete grátis" }).price === "25,00 reais" && P.listingData({ title: "x", description: "Por R$ 25,00 com 20% off e frete grátis" }).disc === "20%" && !P.listingData({ title: "Fone" }).any);
chk("fora de 10 s o motor se recusa (dedicado)", P.build(PRODUCTS[0], 15, {}).ok === false && P.build(PRODUCTS[0], 15, {}).status === "P10_ONLY_10S");
chk("o motor AIDA não mudou: mesma semente ⇒ mesmo roteiro AIDA (hook do 10 s) e CTA C00 do AIDA", A.buildAidaScript(PRODUCTS[0], 10, { seed: "z" }).text === A.buildAidaScript(PRODUCTS[0], 10, { seed: "z" }).text && /Clica na sacolinha!$/.test(A.buildAidaScript(PRODUCTS[0], 10, { seed: "z" }).text));

console.log("\n3) Integração com o fluxo existente (mesmo contrato)");
const pl = N.planNarration(PRODUCTS[1], 10, { seed: "x", profile: "aida", engine: "p10" }), pa = N.planNarration(PRODUCTS[1], 10, { seed: "x", profile: "aida" });
chk("planNarration(engine:'p10') usa o motor persuasivo (aida.engine p10, CTA 'Clica na sacolinha!', voz do nicho, TTS 1,2, nada pago)", pl.script.ok && pl.aida.engine === "p10" && pl.cta === "Clica na sacolinha!" && pl.ttsRequest.speed === 1.2 && /^P\d\d$/.test(pl.aida.templateId) && pl.ttsRequest.text === pl.script.text && pl.voice.voiceId, [pl.aida && pl.aida.engine]);
chk("sem engine, o perfil AIDA segue o motor AIDA (templateId N##) — nada quebrou", pa.script.ok && !pa.aida.engine && /^N\d\d$/.test(pa.aida.templateId));
const route = fs.readFileSync("functions/api/hidden-narration.js", "utf8"), comp = fs.readFileSync("hidden-compose.js", "utf8"), con = fs.readFileSync("tools/teste-narracao-10s.console.js", "utf8");
chk("rota aceita engine:'p10'; montagem carrega o motor e usa opts.sync; script de 10 s envia engine p10, carrega hidden-persuasion-10s.js e ativa a sincronia", /engine: b && b.engine === "p10"/.test(route) && /P10_SRC/.test(comp) && /opts\.sync/.test(comp) && /engine: "p10"/.test(con) && /hidden-persuasion-10s\.js/.test(con) && /sync: true/.test(con));
const r1 = P.build(PRODUCTS[1], 10, { seed: "rw" }), w1 = P.rewrite(PRODUCTS[1], 10, { chars: 175, templateId: "P02", attempt: 1 }, { voiceSec: 7.96, pauseSec: 0.5, pauseCount: 2, fails: ["voz curta"] }, { seed: "rw" }), w2 = P.rewrite(PRODUCTS[1], 10, { chars: 189, templateId: "P03", attempt: 2 }, { voiceSec: 10.9, pauseSec: 0.5, pauseCount: 2, fails: ["voz longa"], history: [{ chars: 175, voiceSec: 7.96, pauseSec: 0.5, pauseCount: 2 }] }, { seed: "rw" });
const aim = A.aimSec(A.library.durations[10]);
chk("reescrita: velocidade média ponderada de todas as tentativas (2 observações), alvo ≈ aim × cps × 0,99 (−1,5% se > 10,5 s), nunca repete o padrão anterior", r1.ok && w1.rewrite.observations === 1 && w2.rewrite.observations === 2 && w2.rewrite.overrun === true && Math.abs(w2.rewrite.toTarget - Math.round(aim * ((189 * 2 + 175) / (10.9 * 2 + 7.96)) * 0.99 * 0.985)) <= 1 && w2.templateId !== "P03" && w1.templateId !== "P02", [w1.rewrite, w2.rewrite]);

console.log("\n4) Convergência com TTS simulado (5 produtos × 5 velocidades × 2 pausas) — nunca aborta");
{ const fake = (text, cps, pause) => { const ws = text.split(" "), out = []; let t = 0.12; ws.forEach((w) => { const d = (w.length + 1) / cps; out.push({ word: w, start: Number(t.toFixed(3)), end: Number((t + d - 0.03).toFixed(3)) }); t += d + (/[.!?]$/.test(w) ? pause : 0); }); return out; };
  let strict = 0, rescued = 0, total = 0, bad = [];
  PRODUCTS.slice(0, 5).forEach((p) => [14, 15.5, 17, 18.5, 20].forEach((cps) => [0.3, 0.55].forEach((pause) => { total++; let prev = null, fin = null, pl2 = null, tryList = [];
    for (let at = 1; at <= 3; at++) { pl2 = prev ? N.planNarration(p, 10, { seed: "c", profile: "aida", engine: "p10", rewrite: { chars: prev.script.chars, templateId: prev.aida.templateId, attempt: at - 1 }, measured: Object.assign({}, fin.timing, { history: tryList.slice(0, -1).reverse() }) }) : N.planNarration(p, 10, { seed: "c", profile: "aida", engine: "p10" });
      if (!pl2.script.ok) break; fin = N.finalizeNarration(fake(pl2.script.text, cps, pause), 10, { profile: "aida", cta: pl2.cta }); tryList.push({ chars: pl2.script.chars, voiceSec: fin.timing.rawVoiceSec || fin.timing.voiceSec, pauseSec: fin.timing.pauseSec || 0, pauseCount: fin.timing.pauseCount || 0 }); prev = pl2; if (fin.timing.ok) break; }
    if (fin && fin.timing.ok) strict++; else if (pl2 && pl2.script.ok) { const rel = N.finalizeNarration(fake(pl2.script.text, cps, pause), 10, { profile: "aida", cta: pl2.cta, relaxed: true }); if (rel.timing.ok && rel.ctaComplete) rescued++; else bad.push([p.title.slice(0, 12), cps, pause, rel.timing.voiceSec]); } else bad.push([p.title.slice(0, 12), cps, pause, "sem roteiro"]); })));
  chk("estrito " + strict + " + resgatadas pelo relaxado " + rescued + " = " + (strict + rescued) + "/" + total + " (nenhuma sem vídeo)", strict + rescued === total && strict >= Math.ceil(total * 0.5), bad.slice(0, 4)); }

console.log("\n5) Sincronia real das legendas com o áudio");
{ const text = "Antes complicado, agora fácil! Com o Fone Bluetooth TWS, a rotina muda. É só usar e perceber a diferença. Clica na sacolinha!";
  const ws = []; let t = 0.1; text.split(" ").forEach((w) => { const d = 0.1 + w.length * 0.035; ws.push({ word: w, start: Number(t.toFixed(3)), end: Number((t + d).toFixed(3)) }); t += d + (/[.!?]$/.test(w) ? 0.2 : 0.03); });
  const fin = N.finalizeNarration(ws, 10, { profile: "aida", cta: "Clica na sacolinha!", relaxed: true }), raw = JSON.stringify(fin.subtitles.cues.map((c) => [c.start, c.end]));
  const fs2 = P.syncFin(fin, 10), cues = fs2.subtitles.cues, vEnd = fs2.speech.words[fs2.speech.words.length - 1].end;
  chk("blocos realinhados: entrada ≤ 60 ms antes da 1ª palavra do bloco, nenhum sobreposto, sem lacuna de piscar (≤ 0,4 s) entre blocos contínuos, ≥ 0,5 s de leitura quando há espaço", cues.every((c, i) => c.start <= c.words[0].start + 1e-6 && c.words[0].start - c.start <= 0.0601 && (i === 0 || c.start >= cues[i - 1].end - 1e-6) && (i === 0 || c.start - cues[i - 1].end <= 0.05 + 1e-6 || c.start - cues[i - 1].end > 0.4) && (c.end - c.start >= 0.5 - 1e-6 || i === cues.length - 1 || (cues[i + 1] && cues[i + 1].start - c.start < 0.52))), cues.map((c) => [c.text, c.start, c.end]));
  chk("a CTA final fica na tela até o fechamento: último bloco = CTA, visível ≥ 0,9 s após a última palavra (ou até 9,95 s) e termina dentro do vídeo", cues[cues.length - 1].kind === "cta" && cues[cues.length - 1].end >= Math.min(9.95, vEnd + 0.9) - 1e-6 && cues[cues.length - 1].end <= 9.95 + 1e-6, [cues[cues.length - 1], vEnd]);
  chk("legendas continuam válidas (zona, fonte 36 px, ≤ 2 linhas de ≤ 4 palavras), ASS regenerado com os novos tempos e sem corte no meio da frase", fs2.subtitleCheck.ok && fs2.sync.midSentenceCuts <= 1 && fs2.subtitles.ass !== undefined && /Dialogue/.test(fs2.subtitles.ass) && fs2.subtitles.zone.fontPx === 36 && JSON.stringify(cues.map((c) => [c.start, c.end])) !== raw, [fs2.subtitleCheck.fails, fs2.sync]);
  const short = N.finalizeNarration(ws.slice(0, 6).map((w, i) => ({ word: w.word, start: w.start, end: w.end })), 10, { profile: "aida", cta: "Clica na sacolinha!", relaxed: true }), ss = P.syncFin(short, 10);
  chk("syncFin tolera fala curta/CTA ausente sem lançar erro (não aborta)", ss && ss.sync && ss.subtitles.cues.length >= 1); }

console.log("\n6) Trilha, fonte e posição");
chk("trilha mais presente (base −1 dB, ducking −3 dB); whoosh −4 dB só nos cortes; fonte 36 px (36–60) na MESMA posição (480,1290; caixa Y 1200–1380)", N.DUCK.musicBaseDb === -1 && N.DUCK.depthDb === -3 && N.DUCK.whooshGainDb === -4 && N.ZONE.fontPx === 36 && N.ZONE.fontMin === 36 && N.ZONE.cy === 1290 && JSON.stringify(N.ZONE.bbox) === "[150,1200,810,1380]");

console.log("\n7) Escopo isolado (carregar 2× como <script> no console)");
{ const ctx = { self: null, console }; ctx.self = ctx; vm.createContext(ctx); const code = fs.readFileSync("hidden-persuasion-10s.js", "utf8"); let err = null; try { vm.runInContext(code, ctx); vm.runInContext(code, ctx); } catch (e) { err = e; }
  chk("2 cargas no mesmo escopo global sem 'Identifier already declared'; expõe NX_HV_P10.syncFin/buildAidaScript", !err && ctx.NX_HV_P10 && typeof ctx.NX_HV_P10.syncFin === "function" && typeof ctx.NX_HV_P10.buildAidaScript === "function" && /^\(function \(\) \{/.test(code.split("\n").filter((l) => /^\(function/.test(l))[0] || ""), err && err.message); }

console.log("\n8) Raiz do 422 / \"biblioteca indisponível\" no Cloudflare (v11.1)");
{ const files = ["hidden-persuasion-10s.js", "hidden-aida-engine.js", "hidden-narration-engine.js", "functions/api/hidden-narration.js"]; const bad = [];
  files.forEach((f) => { const t = fs.readFileSync(f, "utf8"); (t.match(/\brequire\s*\(\s*[^"'\s)][^)]*\)/g) || []).forEach((m) => bad.push(f + ": " + m)); });
  chk("nenhum require() com argumento variável (o esbuild do Cloudflare não resolve e o motor virava null no Worker)", bad.length === 0, bad);
  const Pm = require("./hidden-persuasion-10s.js"), orig = Pm.buildAidaScript; Pm.buildAidaScript = () => ({ ok: false, status: "AIDA_LIB_UNAVAILABLE", reason: "simulado" });
  let pf; try { pf = N.planNarration(PRODUCTS[1], 10, { seed: "fb", profile: "aida", engine: "p10" }); } finally { Pm.buildAidaScript = orig; }
  chk("se o motor persuasivo falhar, planNarration cai no AIDA padrão (HTTP 200, roteiro válido com CTA)", pf.script.ok && !pf.aida.engine && /sacolinha/i.test(pf.script.text), pf.script); }

console.log("\n9) Sem aborto por timing (v11.2): vozes de 8,69 s / 8,92 s seguem direto para a montagem");
{ const mk = (n, d, g) => { let t = 0.03; const o = []; for (let i = 0; i < n; i++) { o.push({ word: i === n - 1 ? "sacolinha!" : i === n - 2 ? "na" : i === n - 3 ? "Clica" : "palavra" + (i % 5 === 4 ? "." : ""), start: Number(t.toFixed(3)), end: Number((t + d).toFixed(3)) }); t += d + g; } return o; };
  [[15, 0.5, 0.09], [15, 0.52, 0.1]].forEach(([n, d, g]) => { const w = mk(n, d, g), O = { profile: "aida", cta: "Clica na sacolinha!" }, s0 = N.finalizeNarration(w, 10, O), s1 = N.finalizeNarration(w, 10, Object.assign({ relaxed: true }, O)), raw = s1.timing.rawVoiceSec || s1.timing.voiceSec;
    chk("voz " + raw.toFixed(2) + " s: estrito " + (s0.timing.ok ? "ok" : "reprova") + "; relaxado MONTA (ok, CTA completa, fim ≤ 9,7 s, palavras intactas, legendas válidas) — nunca FAILED_TIMING", s1.timing.ok && s1.ctaComplete === true && s1.timing.endSec <= 9.7 + 1e-6 && s1.speech.words.length === n && s1.subtitleCheck.ok, [s1.timing, s1.ctaComplete]); });
  const lo = N.finalizeNarration(mk(15, 0.3, 0.1), 10, { profile: "aida", cta: "Clica na sacolinha!", relaxed: true }), hi = N.finalizeNarration(mk(15, 0.62, 0.1), 10, { profile: "aida", cta: "Clica na sacolinha!", relaxed: true });
  chk("janela do relaxado 6,5–10,5 s (< 6,5 e > 10,5 s revisão humana)", N.FINE.relaxedLowSec[10] === 6.5 && N.FINE.relaxedUpperSec[10] === 10.5 && lo.timing.ok === false && hi.timing.ok === false, [lo.timing.voiceSec, hi.timing.voiceSec]);
  chk("script de 10 s aceita direto voz válida (sem rewrite por décimos), escolhe a mais próxima de 9,0 s e usa a janela 6,5–10,5 s", /rv >= 6\.5 && rv <= 10\.5/.test(con) && /- 9\.0\) - Math\.abs/.test(con) && /6,5–10,5 s/.test(con) && /ctaComplete/.test(con)); }

console.log(fails ?"\n" + fails + " FALHA(S)" : "\nMOTOR PERSUASIVO 10 s: TUDO VALIDADO (módulo isolado; nenhuma chamada de rede/TTS)");
process.exit(fails ? 1 : 0);
