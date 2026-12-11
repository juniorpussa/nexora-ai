#!/usr/bin/env node
/* NEXORA.AI — plano de produção por produto: nicho, formato, tipos de cena (A–G), modelos roteados, contingência, roteiro aprovado e custo. Sem rede, sem créditos.
 * Uso: node tools/plano-producao.cjs "Calça Jeans Masculina" [--autorizado] [--json]   (--autorizado simula autorização + homologação da integração, só para ver a rota) */
const R = require("../nexora-router.js");
const args = process.argv.slice(2), names = args.filter((a) => !a.startsWith("--")), auth = args.includes("--autorizado"), json = args.includes("--json");
const list = names.length ? names : ["Calça Jeans Masculina Slim Azul", "Relógio Masculino Automático Aço Inoxidável", "Perfume Masculino Eau de Parfum 100ml", "Furadeira de Impacto 650W", "Creatina Monohidratada 300g Pote"];
const plans = list.map((t) => R.planProduction({ title: t }, 15, { seed: 1, autorizaNovosServicos: auth, integracaoHomologada: auth }));
if (json) { console.log(JSON.stringify(plans, null, 2)); process.exit(0); }
plans.forEach((p) => {
  console.log("■ " + p.produto + " — " + (p.classificacao.nicho || "?") + " [" + p.classificacao.dominio + "] · formato " + p.formato.id + " " + p.formato.nome + " · padrão " + p.padraoDeCenas);
  console.log("  cenas: " + p.cenas.map((c) => c.n + c.tipoPlanejado + (c.tipoEfetivo !== c.tipoPlanejado ? "→" + c.tipoEfetivo : "") + (c.status === "pronto" ? "" : "*")).join(" ") + "   (* = contingência/pendente de autorização)");
  p.cenas.filter((c) => c.status !== "pronto" || ["C", "D", "E"].indexOf(c.tipoPlanejado) >= 0).slice(0, 1).forEach((c) => console.log("  exemplo " + c.tipoPlanejado + ": " + (c.rota.modelos.map((m) => m.modelo).join(" → ") || "—") + " | status " + c.status + (c.rota.contingencia ? " | contingência: " + c.rota.contingencia.motivo : "")));
  console.log("  roteiro (" + p.roteiro.palavras + " palavras ≈ " + p.roteiro.duracaoEstimadaS + " s, " + p.roteiro.fonte + "): " + p.roteiro.texto);
  console.log("  créditos do fluxo atual: " + p.custo.creditosFluxoAtual + " · novos serviços: " + (p.custo.novosServicosDocumentados.join(", ") || "nenhum") + "\n");
});
