/* Auditoria seca do hidden-prompt-engine (SEM geração de vídeo, SEM rede: allowNetwork:false força o briefing determinístico).  node test-hidden-prompt.js */
"use strict";
const { buildHiddenVideoPrompt, validateHiddenPrompt, RULER, NICHES } = require("./hidden-prompt-engine.js");
const CASES = [
  { title: "Creatina Monohidratada Pote Vermelho", description: "Creatina monohidratada pura para treino, pote vermelho com tampa rosqueável.", category: "Suplementos", durationSec: 10 },
  { title: "Relógio Masculino Esportivo Caixa Tonneau", description: "Relógio esportivo com caixa tonneau em aço, pulseira de silicone preta.", category: "Relógios", durationSec: 15 },
  { title: "Ração Premium para Cães Adultos 10kg", description: "Alimento completo para cães adultos.", category: "Pet", durationSec: 20 },
  { title: "Camiseta Básica Algodão Masculina", description: "", category: "Moda", durationSec: 30 }
];
/* cortes realmente descritos no prompt: 1 por bloco, ou "N quick cuts" quando o bloco tem extras */
const countCuts = (p) => p.split("\n").filter((l) => /^\[\d/.test(l)).reduce((a, l) => { const m = l.match(/(\d+) quick cuts/); return a + (m ? Number(m[1]) : 1); }, 0);
(async () => {
  let bad = 0; const chk = (nome, cond, info) => { if (!cond) bad++; console.log("  " + (cond ? "✔" : "✘") + " " + nome + (!cond && info ? " — " + JSON.stringify(info) : "")); };
  for (const c of CASES) {
    const r = await buildHiddenVideoPrompt(c, { allowNetwork: false }), v = validateHiddenPrompt(r.prompt, c.durationSec), cuts = countCuts(r.prompt), calibrado = cuts === RULER[c.durationSec].cuts;
    if (!(r.validated && v.ok && calibrado)) bad++;
    console.log("=".repeat(100) + "\n" + c.title + " — " + c.durationSec + "s • régua " + r.meta.cuts + " cortes / " + r.meta.timeBlocks + " blocos • cortes descritos no prompt: " + cuts + (calibrado ? " (calibrado)" : " (DESCALIBRADO)") + " • nicho: " + r.meta.niche + " • briefing: " + r.meta.briefSource + "\nVALIDAÇÃO: " + (v.ok ? "OK (travas + áudio sem música + cortes secos + produto-estrela + gramática + blocos/cortes distintos)" : "FALHOU — " + v.fails.join("; ")) + "\n" + "-".repeat(100) + "\n" + r.prompt + "\n");
  }
  /* varredura: nichos × durações ficam válidos, sem texto quebrado e sem blocos/cortes repetidos */
  const titles = ["Creatina Pote", "Relógio Esportivo", "Body Splash Floral", "Camiseta Básica", "Fone Bluetooth", "Panela Antiaderente", "Ração para Cães", "Mamadeira Anticólica", "Furadeira de Impacto", "Café Torrado Moído", "Colar Folheado", "Elástico de Treino", "Produto Qualquer"];
  let n = 0, sweepBad = 0;
  for (const t of titles) for (const d of [8, 10, 15, 20, 30]) { const r = await buildHiddenVideoPrompt({ title: t, description: "", category: "", durationSec: d }, { allowNetwork: false }); n++; const v = validateHiddenPrompt(r.prompt, d); if (!v.ok || countCuts(r.prompt) !== RULER[d].cuts) { sweepBad++; console.log("  ✘", t, d, v.fails); } }
  console.log("Varredura: " + n + " prompts (" + titles.length + " produtos × 5 durações: 8 piloto, 10, 15, 20, 30), " + sweepBad + " reprovados"); bad += sweepBad;

  console.log("\nUniversalidade e regras v9.5");
  const nicheOf = async (t, d) => (await buildHiddenVideoPrompt({ title: t, description: d || "", durationSec: 10 }, { allowNetwork: false })).meta.niche;
  chk("nichos distintos detectados pelo título (suplemento, pet, bebê, ferramentas, comida, acessórios, fitness, relógio…)", new Set(await Promise.all(["Creatina Pote", "Ração para Cães", "Mamadeira Anticólica", "Furadeira de Impacto", "Café Torrado Moído", "Colar Folheado", "Elástico de Treino", "Relógio Esportivo"].map((t) => nicheOf(t)))).size === 8);
  chk("título prevalece sobre a descrição (relógio com 'pote' na descrição continua relógio)", (await nicheOf("Relógio Esportivo", "vem em um pote de presente")) === "wristwatch");
  chk("produto desconhecido cai em cenário de USO REAL genérico (nunca cenário aleatório)", (await nicheOf("Produto Qualquer")) === "general consumer product");
  const sup = (await buildHiddenVideoPrompt(CASES[0], { allowNetwork: false })).prompt;
  chk("suplemento: cenário de treino/academia e shaker CHEIO (nunca recipiente vazio)", /gym/.test(sup) && /filled with water/.test(sup) && /visibly full/.test(sup) && /visibly contains its liquid and is never empty/.test(sup));
  chk("produto é a estrela: diretriz de fotografia comercial, zoom suave e rotação leve", /absolute star of every main shot/.test(sup) && /commercial product photography/.test(sup) && /smooth slow zoom/.test(sup) && /gentle elegant rotation/.test(sup));
  chk("cortes secos: sem whoosh/whip-pan/borrão/espelhamento, só dentro da frase de proibição", /clean hard cuts/.test(sup) && sup.includes("no whoosh, no whip-pan, no blur or mirror transitions") && !/whoosh|whip-?pan|crossfade|dissolve|motion blur|mirror transition/i.test(sup.split("no whoosh, no whip-pan, no blur or mirror transitions").join(" ")));
  chk("áudio limpo p/ edição: só som ambiente natural; sem música, narração, voz, texto ou legenda", /Audio: only the natural ambient sounds of the scene \(/.test(sup) && /no music, no narration, no voice/.test(sup) && /no music, no prices/.test(sup) && /no subtitles, no on-screen text/.test(sup) && !/soundtrack|\bbeat\b|\bpop beat\b/i.test(sup));
  const nm = require("./hidden-prompt-engine.js").normalizeBrief({ audioAtmosphere: "energetic pop beat; real foley of a lid twisting open, water splashing, a soft click", productVisualAnchor: "x", creatorPersona: "y", realWorldSetting: "gym", heroClosingSurface: "bench", hookAction: "a", contextAction: "b", usageAction: "c", usageAction2: "d", reactionAction: "e", detailShot: "f", detailShot2: "g", resultOrBenefitVisual: "h" });
  chk("áudio vindo do Gemini com música/batida é saneado para foley puro", !/beat|music/i.test(nm.audioAtmosphere) && /lid twisting open/.test(nm.audioAtmosphere), nm.audioAtmosphere);
  chk("nichos com foley: todos os nichos têm só som ambiente (sem palavra de música)", NICHES.every((x) => !/music|beat|soundtrack/i.test(x.foley)));

  /* o validador PEGA texto quebrado/repetido/proibido (casos negativos) */
  const good = (await buildHiddenVideoPrompt(CASES[0], { allowNetwork: false })).prompt, lines = good.split("\n"), v10 = (p) => validateHiddenPrompt(p, 10);
  const dup = lines.slice(); dup[3] = dup[3].replace(/^(\[[^\]]+\]).*$/, (m, t) => t + " " + dup[2].replace(/^\[[^\]]+\]\s*/, ""));
  const neg = [
    ["'close-up on close-up'", good.replace("Product close-up, with a smooth slow zoom on", "Product close-up, with a smooth slow zoom on close-up of")],
    ["bloco com o mesmo conteúdo de outro", dup.join("\n")],
    ["palavra duplicada", good.replace("the creator opens", "the creator opens opens")],
    ["frase terminada em preposição", good.replace("one continuous handheld shot.", "one continuous handheld shot with.")],
    ["sem a trava de fala", good.replace("no spoken words, ", "")],
    ["final fora do carimbo", good.replace(/Timeline lock.*$/, "fim")],
    ["efeito whoosh no prompt", good.replace("a medium shot of the whole action", "a whoosh transition into the whole action")],
    ["whip-pan no prompt", good.replace("a tight shot of the hands", "a whip-pan to a tight shot of the hands")],
    ["efeito de espelhamento", good.replace("a tight shot of the hands", "a mirrored transition of the hands")],
    ["trilha musical no áudio", good.replace("no music, no narration, no voice", "upbeat music")],
    ["sem diretriz de cortes secos", good.replace("clean hard cuts only, ", "")],
    ["sem produto-estrela", good.replace("absolute star", "background element")]
  ];
  neg.forEach(([nome, p]) => { const v = v10(p), caught = !v.ok; if (!caught) bad++; console.log("  " + (caught ? "✔" : "✘") + " validador reprova: " + nome + (caught ? " → " + v.fails[0] : "")); });
  /* regra de SIMILARIDADE isolada: blocos 2 e 3 com rótulos de foco DIFERENTES mas corpo igual (>50% das palavras) — só ela pode reprovar */
  const coreOf = (l) => l.replace(/^\[[^\]]+\]\s*/, "").replace(/^[^:]*:\s*/, "").split(/;\s*\d+ quick cuts|;\s*one continuous/)[0];
  const sim = lines.slice(); sim[3] = sim[3].replace(/^(\[[^\]]+\]).*$/, (m, t) => t + " Practical demonstration: " + coreOf(sim[2]) + "; one continuous handheld shot.");
  const vs = v10(sim.join("\n")), onlySim = !vs.ok && vs.fails.length === 1 && /conteúdo semelhante/.test(vs.fails[0]);
  chk("similaridade >50% entre blocos de focos diferentes reprovada SOZINHA → " + vs.fails.join(" | "), onlySim);
  chk("controle: o prompt original sem a alteração passa limpo", v10(lines.join("\n")).ok, v10(lines.join("\n")).fails);
  console.log("\n" + (bad ? bad + " FALHA(S)" : "TODOS OS CENÁRIOS VALIDADOS (8/10/15/20/30 s; nenhuma chamada de rede/geração de vídeo)")); process.exit(bad ? 1 : 0);
})();
