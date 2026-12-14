/* Auditoria seca do hidden-prompt-engine (SEM geração de vídeo, SEM rede: allowNetwork:false força o briefing determinístico).  node test-hidden-prompt.js */
"use strict";
const { buildHiddenVideoPrompt, validateHiddenPrompt, RULER } = require("./hidden-prompt-engine.js");
const CASES = [
  { title: "Creatina Monohidratada Pote Vermelho", description: "Creatina monohidratada pura para treino, pote vermelho com tampa rosqueável.", category: "Suplementos", durationSec: 10 },
  { title: "Relógio Masculino Esportivo Caixa Tonneau", description: "Relógio esportivo com caixa tonneau em aço, pulseira de silicone preta.", category: "Relógios", durationSec: 15 },
  { title: "Body Splash Floral Feminino Frasco Transparente", description: "Body splash floral com frasco transparente e válvula spray.", category: "Beleza", durationSec: 20 },
  { title: "Camiseta Básica Algodão Masculina", description: "", category: "Moda", durationSec: 30 }
];
/* cortes realmente descritos no prompt: 1 por bloco, ou "N quick cuts" quando o bloco tem extras */
const countCuts = (p) => p.split("\n").filter((l) => /^\[\d/.test(l)).reduce((a, l) => { const m = l.match(/(\d+) quick cuts/); return a + (m ? Number(m[1]) : 1); }, 0);
(async () => {
  let bad = 0;
  for (const c of CASES) {
    const r = await buildHiddenVideoPrompt(c, { allowNetwork: false }), v = validateHiddenPrompt(r.prompt, c.durationSec), cuts = countCuts(r.prompt), calibrado = cuts === RULER[c.durationSec].cuts;
    if (!(r.validated && v.ok && calibrado)) bad++;
    console.log("=".repeat(100) + "\n" + c.title + " — " + c.durationSec + "s • régua " + r.meta.cuts + " cortes / " + r.meta.timeBlocks + " blocos • cortes descritos no prompt: " + cuts + (calibrado ? " (calibrado)" : " (DESCALIBRADO)") + " • briefing: " + r.meta.briefSource + "\nVALIDAÇÃO: " + (v.ok ? "OK (5 travas + gramática + blocos/cortes com conteúdo distinto)" : "FALHOU — " + v.fails.join("; ")) + "\n" + "-".repeat(100) + "\n" + r.prompt + "\n");
  }
  /* varredura: todos os nichos × 10/15/20/30 s ficam válidos, sem texto quebrado e sem blocos/cortes repetidos */
  const titles = ["Creatina Pote", "Relógio Esportivo", "Body Splash Floral", "Camiseta Básica", "Fone Bluetooth", "Panela Antiaderente", "Produto Qualquer"];
  let n = 0, sweepBad = 0;
  for (const t of titles) for (const d of [8, 10, 15, 20, 30]) { const r = await buildHiddenVideoPrompt({ title: t, description: "", category: "", durationSec: d }, { allowNetwork: false }); n++; const v = validateHiddenPrompt(r.prompt, d); if (!v.ok || countCuts(r.prompt) !== RULER[d].cuts) { sweepBad++; console.log("  ✘", t, d, v.fails); } }
  console.log("Varredura: " + n + " prompts (7 nichos × 5 durações: 8 piloto, 10, 15, 20, 30), " + sweepBad + " reprovados"); bad += sweepBad;
  /* o validador PEGA texto quebrado/repetido (casos negativos) */
  const good = (await buildHiddenVideoPrompt(CASES[0], { allowNetwork: false })).prompt, lines = good.split("\n");
  const dup = lines.slice(); dup[3] = dup[3].replace(/^(\[[^\]]+\]).*$/, (m, t) => t + " " + dup[2].replace(/^\[[^\]]+\]\s*/, ""));
  const neg = [
    ["'close-up on close-up'", good.replace("with a close-up on the opened", "with a close-up on close-up of the opened")],
    ["bloco com o mesmo conteúdo de outro", dup.join("\n")],
    ["palavra duplicada", good.replace("the creator opens", "the creator opens opens")],
    ["frase terminada em preposição", good.replace("one continuous handheld shot.", "one continuous handheld shot with.")],
    ["sem a trava de fala", good.replace("no spoken words, ", "")],
    ["final fora do carimbo", good.replace(/Timeline lock.*$/, "fim")]
  ];
  neg.forEach(([nome, p]) => { const v = validateHiddenPrompt(p, 10), caught = !v.ok; if (!caught) bad++; console.log("  " + (caught ? "✔" : "✘") + " validador reprova: " + nome + (caught ? " → " + v.fails[0] : "")); });
  /* regra de SIMILARIDADE isolada: blocos 2 e 3 com rótulos de foco DIFERENTES ("Development…" × "Practical demonstration…") mas corpo igual (>50% das palavras) — só ela pode reprovar */
  const sim = lines.slice(), coreOf = (l) => l.replace(/^\[[^\]]+\]\s*/, "").replace(/^[^:]*:\s*/, "").split(/;\s*\d+ quick cuts|;\s*one continuous/)[0];
  sim[3] = sim[3].replace(/^(\[[^\]]+\]).*$/, (m, t) => t + " Practical demonstration: " + coreOf(sim[2]) + "; one continuous handheld shot.");
  const vs = validateHiddenPrompt(sim.join("\n"), 10), onlySim = !vs.ok && vs.fails.length === 1 && /conteúdo semelhante/.test(vs.fails[0]);
  if (!onlySim) bad++; console.log("  " + (onlySim ? "✔" : "✘") + " similaridade >50% entre blocos de focos diferentes reprovada SOZINHA (nenhuma outra regra dispara) → " + vs.fails.join(" | "));
  const base = validateHiddenPrompt(lines.join("\n"), 10); if (!base.ok) { bad++; console.log("  ✘ controle (prompt original) deveria passar:", base.fails); } else console.log("  ✔ controle: o prompt original sem a alteração passa limpo");
  console.log("\n" + (bad ? bad + " FALHA(S)" : "TODOS OS CENÁRIOS VALIDADOS (10/15/20/30 s; nenhuma chamada de rede/geração de vídeo)")); process.exit(bad ? 1 : 0);
})();
