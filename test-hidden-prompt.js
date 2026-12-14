/* Auditoria seca do hidden-prompt-engine (SEM geração de vídeo, SEM rede: usa o briefing determinístico).  node test-hidden-prompt.js */
"use strict";
const { buildHiddenVideoPrompt, validateHiddenPrompt } = require("./hidden-prompt-engine.js");
const CASES = [
  { title: "Creatina Monohidratada Pote Vermelho", description: "Creatina monohidratada pura para treino, pote vermelho com tampa rosqueável.", category: "Suplementos", durationSec: 10 },
  { title: "Relógio Masculino Esportivo Caixa Tonneau", description: "Relógio esportivo com caixa tonneau em aço, pulseira de silicone preta.", category: "Relógios", durationSec: 15 },
  { title: "Body Splash Floral Feminino Frasco Transparente", description: "Body splash floral com frasco transparente e válvula spray.", category: "Beleza", durationSec: 10 }
];
(async () => {
  let bad = 0;
  for (const c of CASES) {
    const r = await buildHiddenVideoPrompt(c); const v = validateHiddenPrompt(r.prompt, c.durationSec);
    if (!(r.validated && v.ok)) bad++;
    console.log("=".repeat(100) + "\n" + c.title + " — " + c.durationSec + "s • cortes " + r.meta.cuts + " • blocos " + r.meta.timeBlocks + " • briefing: " + r.meta.briefSource + "\nVALIDAÇÃO: " + (v.ok ? "OK (nota 10: 5/5 itens)" : "FALHOU — " + v.fails.join("; ")) + "\n" + "-".repeat(100) + "\n" + r.prompt + "\n");
  }
  /* durações 20 e 30 s: régua de cortes/blocos */
  for (const d of [20, 30]) { const r = await buildHiddenVideoPrompt({ title: "Produto Teste", description: "", category: "", durationSec: d }); const ok = validateHiddenPrompt(r.prompt, d).ok && r.meta.timeBlocks === { 20: 8, 30: 9 }[d]; if (!ok) bad++; console.log(d + "s: " + (ok ? "OK" : "FALHOU") + " • cortes " + r.meta.cuts + " • blocos " + r.meta.timeBlocks); }
  console.log("\n" + (bad ? bad + " FALHA(S)" : "TODOS OS CENÁRIOS VALIDADOS (nenhuma chamada de rede/geração de vídeo)")); process.exit(bad ? 1 : 0);
})();
