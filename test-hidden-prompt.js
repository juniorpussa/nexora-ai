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
  chk("suplemento: academia com pessoas só ao fundo (esteira, pesos), sem interação com o produto, produto girando em superfície real", /gym/.test(sup) && /treadmills/.test(sup) && /never hold, open, pour or interact with the product/.test(sup) && /rotates slowly and continuously/.test(sup) && /real surface/.test(sup) && !/creator/i.test(sup));
  chk("produto é a estrela: diretriz de fotografia comercial, zoom suave e rotação leve", /absolute star of every main shot/.test(sup) && /commercial product photography/.test(sup) && /smooth slow zoom/.test(sup) && /gentle elegant rotation/.test(sup));
  const NOTR = "no whip-pan, no blur, no mirrored transitions";
  chk("mudança de cena: corte seco + zoom-in rápido (5–12%) + whoosh curto em TODA troca; sem whip-pan/borrão/espelhamento", /hard cuts only/.test(sup) && sup.includes(NOTR) && /fast dynamic zoom-in of about 5-12%/.test(sup) && /whoosh sound effect on every scene change/.test(sup) && !/whip-?pan|crossfade|dissolve|motion blur|mirrored transition/i.test(sup.split(NOTR).join(" ")));
  chk("trilha: instrumental forte, envolvente e dinâmica que acompanha cortes e zooms; sem narração/voz/letra; sem texto ou legenda sobre a tela", /powerful, immersive, dynamic instrumental/.test(sup) && /driving the rhythm of every cut and zoom/.test(sup) && /no narration, no voice, no lyrics/.test(sup) && /no subtitles, no on-screen text, no overlaid captions or titles/.test(sup));
  chk("PROIBIDO HUD de câmera: trava explícita (sem interface de câmera/celular, ícones, menus, botões, grade, foco, indicador de gravação, texto deformado) e sem 'smartphone camera' no prompt", sup.includes("no camera or phone interface, no HUD, no icons, no menus, no buttons, no grid lines, no focus brackets, no recording indicators, no distorted screen text") && !/smartphone camera|phone camera|viewfinder/i.test(sup));
  chk("10 s: ritmo rápido — 10 cortes curtos (≈1 s), nenhum bloco em plano único, diversidade de ângulo/luz/fumaça/pedestal/água, sem distorcer o rótulo; pessoas só em cortes de contexto", countCuts(sup) === 10 && !/one continuous/.test(sup) && /short cuts of about 1 second each/.test(sup) && /angled close shot of the label side, text kept crisp and undistorted/.test(sup) && /pedestal with soft drifting smoke/.test(sup) && /cutaway of people/.test(sup) && /High visual diversity/.test(sup));
  const nm = require("./hidden-prompt-engine.js").normalizeBrief({ audioAtmosphere: "energetic pop beat; real foley of a lid twisting open, water splashing, a soft click", productVisualAnchor: "x", creatorPersona: "y", realWorldSetting: "gym", heroClosingSurface: "bench", hookAction: "a", contextAction: "b", usageAction: "c", usageAction2: "d", reactionAction: "e", detailShot: "f", detailShot2: "g", resultOrBenefitVisual: "h" });
  chk("foley do Gemini com música/batida é saneado (só sons ambiente); musicStyle sem letra vira instrumental", !/beat|music/i.test(nm.audioAtmosphere) && /lid twisting open/.test(nm.audioAtmosphere) && /instrumental/i.test(nm.musicStyle), nm);
  chk("nichos: foley só com som ambiente; todo nicho tem trilha instrumental forte (fallback)", NICHES.every((x) => !/music|beat|soundtrack/i.test(x.foley)) && NICHES.every((x) => /instrumental/.test(require("./hidden-prompt-engine.js").fallbackBrief({ title: x.en }).musicStyle)));

  /* o validador PEGA texto quebrado/repetido/proibido (casos negativos) */
  const good = (await buildHiddenVideoPrompt(CASES[0], { allowNetwork: false })).prompt, lines = good.split("\n"), v10 = (p) => validateHiddenPrompt(p, 10);
  const dup = lines.slice(); dup[3] = dup[3].replace(/^(\[[^\]]+\]).*$/, (m, t) => t + " " + dup[2].replace(/^\[[^\]]+\]\s*/, ""));
  const neg = [
    ["'close-up on close-up'", good.replace("Product close-up, with a smooth slow zoom on", "Product close-up, with a smooth slow zoom on close-up of")],
    ["bloco com o mesmo conteúdo de outro", dup.join("\n")],
    ["palavra duplicada", good.replace("the product rotates", "the product rotates rotates")],
    ["frase terminada em preposição", good.replace("with a rim light.", "with a rim light with.")],
    ["sem a trava de fala", good.replace("no spoken words, ", "")],
    ["final fora do carimbo", good.replace(/Timeline lock.*$/, "fim")],
        ["whip-pan no prompt", good.replace("a dramatic angled close shot of the label side", "a whip-pan to a dramatic angled close shot of the label side")],
    ["efeito de espelhamento", good.replace("a dramatic angled close shot of the label side", "a mirrored transition of the hands")],
    ["sem trilha instrumental forte", good.replace("a powerful, immersive, dynamic instrumental", "a quiet")],
    ["sem whoosh em cada troca de cena", good.replace("a very loud, clean, razor-sharp, cutting whoosh sound effect on every scene change", "a quiet scene change")],
    ["sem a trava anti-espelho/mosaico/duplicação", good.split("no mirror effect, no kaleidoscope, no mosaic, no split-screen, no duplicated or repeated product, person or scene in any shot or transition").join("no extras")],
    ["sem a trava contra borda espelhada/duplicação/sobreposição de quadro", good.split("every cut and camera move shows one single full-frame image: no mirrored or reflected edges, no side or top duplication of the picture, no frame overlap, no ghosting, no double exposure and no edge stretching").join("no extras")],
    ["sem a trava de despejo (conteúdo só no copo)", good.split("when powder or any content is scooped, measured or prepared, it is poured only into the shaker, glass or preparation container, never poured or returned into the original tub, jar, pouch or packaging").join("no extras")],
    ["devolve o pó para o pote", good.replace("a medium shot of the product rotating slowly", "the powder pours back into the tub in a medium shot")],
    ["sem whoosh marcado na saída da abertura", good.replace("a distinctly marked, sharp whoosh right at the cut out of the opening product shot (around 1.5 seconds)", "a soft ambience")],
    ["sem a trava de composição assimétrica/natural", good.split("natural asymmetric composition of a real environment in every shot: no symmetrical, mirrored or reflected background, walls, floor or ceiling, no twin halves and no kaleidoscopic or tiled patterns, always off-center organic framing").join("no extras")],
    ["fecho sem variedade (hero estático no banco)", good.replace("the product returns in a fresh angle on", "the product stays perfectly still on").replace(/; 2 quick cuts in this block: cut 1 is a fast push-in[^\n]*/, ".")],
    ["whoosh fraco (sem a versão muito alta e cortante)", good.split("very loud, clean, razor-sharp, cutting whoosh").join("soft whoosh")],
    ["abertura com rosto/selfie em vez de produto", good.replace("no face and no selfie framing in this opening shot", "a selfie of the creator")],
    ["efeito caleidoscópio real no prompt", good.replace("a medium shot of the product rotating slowly", "a kaleidoscope view of the whole action")],
    ["sem zoom rápido na troca de cena", good.replace("fast dynamic zoom-in of about 5-12%", "slow drift")],
    ["sem a trava anti-HUD de câmera", good.replace("no camera or phone interface, no HUD, ", "")],
    ["termo de interface de câmera", good.replace("a medium shot of the product rotating slowly", "a viewfinder view of the whole action")],
    ["com letra cantada", good.replace("no narration, no voice, no lyrics", "sung lyrics")],
    ["sem diretriz de cortes secos", good.replace("hard cuts only, any glass", "any glass").replace("hard cuts only (", "cuts (")],
    ["sem produto-estrela", good.replace("absolute star", "background element")]
  ];
  neg.forEach(([nome, p]) => { const v = v10(p), caught = !v.ok; if (!caught) bad++; console.log("  " + (caught ? "✔" : "✘") + " validador reprova: " + nome + (caught ? " → " + v.fails[0] : "")); });
  /* regra de SIMILARIDADE isolada: blocos 2 e 3 com rótulos de foco DIFERENTES mas corpo igual (>50% das palavras) — só ela pode reprovar */
  const coreOf = (l) => l.replace(/^\[[^\]]+\]\s*/, "").replace(/^[^:]*:\s*/, "").split(/;\s*\d+ quick cuts|;\s*a single quick shot/)[0];
  const sim = lines.slice(); sim[3] = sim[3].replace(/^(\[[^\]]+\]).*$/, (m, t) => t + " Practical demonstration: " + coreOf(sim[2]) + "."); 
  const vs = v10(sim.join("\n")), onlySim = !vs.ok && vs.fails.length === 1 && /conteúdo semelhante/.test(vs.fails[0]);
  chk("similaridade >50% entre blocos de focos diferentes reprovada SOZINHA → " + vs.fails.join(" | "), onlySim);
  chk("controle: o prompt original sem a alteração passa limpo", v10(lines.join("\n")).ok, v10(lines.join("\n")).fails);
  console.log("\n" + (bad ? bad + " FALHA(S)" : "TODOS OS CENÁRIOS VALIDADOS (8/10/15/20/30 s; nenhuma chamada de rede/geração de vídeo)")); process.exit(bad ? 1 : 0);
})();
