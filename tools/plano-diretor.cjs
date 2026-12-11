#!/usr/bin/env node
/* NEXORA.AI — imprime o plano do Diretor Universal para produtos (sem rede, sem créditos).
 * Uso: node tools/plano-diretor.cjs "Calça Jeans Masculina" ["outro produto" ...] [--format=16] [--json]
 * Sem argumentos: imprime um resumo dos 20 produtos de homologação. */
const D = require("../nexora-director.js");
const args = process.argv.slice(2), json = args.includes("--json"), fm = (args.find((a) => /^--format=/.test(a)) || "").split("=")[1];
const names = args.filter((a) => !a.startsWith("--"));
const list = names.length ? names : ["Creatina Monohidratada 300g Pote", "Calça Jeans Masculina Slim Azul", "Relógio Masculino Automático Aço Inoxidável", "Perfume Masculino Eau de Parfum 100ml", "Biquíni Cortininha Verão Praia", "Smartphone Galaxy 128GB 5G", "Tênis Running Masculino Amortecimento", "Bolsa Feminina Tote Couro", "Forno Elétrico 48L Inox", "Cooktop 5 Bocas Vidro Temperado", "Brinquedo Educativo Quebra-cabeça Infantil", "Furadeira de Impacto 650W", "Sérum Facial Vitamina C Skincare", "Café Especial em Grãos 500g", "Brinco Argola Folheado a Ouro", "Óculos de Sol Polarizado Unissex", "Fone de Ouvido Bluetooth sem fio", "Caixa de Som Bluetooth Portátil", "Detergente Desinfetante Limpeza Pesada", "Suporte Veicular Magnético Acessório Automotivo"];
const plans = list.map((t) => D.planCampaign({ title: t }, { seed: 1, format: fm ? Number(fm) : undefined }));
if (json) { console.log(JSON.stringify(plans, null, 2)); process.exit(0); }
console.log("Diretor Universal v" + D.VERSION + " — " + D.NICHES.length + " nichos · " + D.FORMATS.length + " formatos\n");
plans.forEach((p) => {
  console.log("■ " + p.produto + "\n  nicho: " + (p.classificacao.nicho || "—") + " [" + p.classificacao.dominio + ", confiança " + p.classificacao.confianca + ", " + p.classificacao.status + "]  formato: " + p.formato.id + " " + p.formato.nome + (p.formato.automatico ? " (automático)" : ""));
  console.log("  elenco: " + p.personagens + " · figurino: " + p.figurino);
  console.log("  música: " + p.musica.style + " " + p.musica.bpm.join("–") + " BPM · voz: " + p.interpretacaoVocal + " · giro: " + p.politicaDeGiro);
  console.log("  cenas: " + p.cenas.map((c) => c.n + "." + c.tipo).join(" ") + "\n  gancho: " + p.cenas[0].cena + "\n  hero: " + p.heroShot);
  console.log("  narração: " + p.narracao.join(" / ") + "\n  compatibilidade semântica: " + (p.auditoria.ok ? "OK" : "FALHA " + JSON.stringify(p.auditoria.violacoes)) + (p.avisos.length ? "\n  avisos: " + p.avisos.join(" | ") : "") + "\n");
});
