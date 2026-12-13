// V7.6.1 — validação CONTEXTUAL (carrinho e demais palavras comerciais): nomes legítimos passam, referência comercial continua bloqueada
section("V7.6.1 — 'carrinho': produto legítimo × referência comercial (contextual, sem excluir nenhuma categoria)");
{
  const DD = require("../nexora-director.js"), MOD = require("../nexora-modular.js"), V = v75Sandbox();
  const PRODS = ["Carrinho de Bebê Travel System 3 em 1", "Carrinho de Brinquedo Infantil Hot Wheels", "Carrinho de Ferramentas 5 Gavetas", "Carrinho de Supermercado Infantil", "Carrinho Elétrico Infantil 12V", "Carrinho de Compras Dobrável", "Carrinho de Golfe Manual", "Carrinho Porta Temperos", "Carrinhos de Controle Remoto"];
  const CTA = "CLIQUE NA SACOLINHA AQUI EMBAIXO!";
  // 1) o nome verdadeiro nunca é bloqueado: gerador, diretor, auditor V5, reparo e prompts modulares
  const bad = [];
  PRODS.forEach((nm) => [10, 15, 20, 30].forEach((sec) => ["a", "b", "c"].forEach((sd) => {
    const r = DD.scriptFor({ title: nm }, sec, { seed: sd }), ap = DD.approveScript(r.text, { title: nm }, sec), au = V.auditScript(r.text, nm, nm, sec), hard = au.rows.filter((x) => !x.ok && /sem_cliche|nome_sem_repeticao|palavras_proibidas|sem_alegacao/.test(x.id)), rp = V.repairScript(r.text, { nome: nm, productText: nm, sec, input: { title: nm }, seed: sd });
    if (!ap.ok || hard.length || !rp.ok || rp.alterado) bad.push(nm + "/" + sec + "/" + sd + ": " + ap.motivos.concat(hard.map((x) => x.info), rp.alterado ? ["reparo: " + (rp.passos || []).join(",")] : []).join(" ; "));
  })));
  ok("9 produtos com 'carrinho' no nome × 4 durações × 3 sementes: roteiro do gerador aprovado, auditado e sem alteração pelo reparo", bad.length === 0, bad.slice(0, 3).join(" | "));
  const pm = MOD.plano({ title: PRODS[0] }); ok("prompts modulares de 'Carrinho de Bebê' passam na conformidade (nome do produto não é termo proibido) e o plano valida", pm.tomadas.every((t) => MOD.conformidade(t.prompt, { produto: PRODS[0] }).ok) && MOD.validarPlano(pm).ok, JSON.stringify(MOD.validarPlano(pm)));
  // 2) uso legítimo do substantivo no roteiro (produto carrinho) passa; referência comercial bloqueia em QUALQUER produto
  const okTxt = ["O carrinho dobra com uma mão e cabe no porta-malas.", "Carrinho de bebê leve e seguro para passeios.", "Esse carrinho de brinquedo tem rodas de borracha.", "Organize as ferramentas no carrinho de ferramentas.", "Carrinhos de controle remoto para toda a família."];
  ok("uso legítimo do produto passa (" + okTxt.length + " frases)", okTxt.every((t) => !DD.cartIssue(t, PRODS[0])), okTxt.map((t) => DD.cartIssue(t, PRODS[0])).join(","));
  const badTxt = ["Adicione ao carrinho agora.", "Coloque no carrinho laranja.", "Clique no carrinho laranja aqui embaixo.", "Toque no ícone do carrinho.", "Garanta no carrinho abaixo.", "Veja o link abaixo.", "Acesse o link na bio."];
  ok("referência COMERCIAL continua bloqueada, mesmo em produto de carrinho (" + badTxt.length + " frases)", badTxt.every((t) => DD.cartIssue(t, PRODS[0]) !== "" && V.auditScript(t + " " + CTA, PRODS[0], PRODS[0], 15).rows.some((r) => r.id === "sem_palavras_proibidas" && !r.ok)), badTxt.map((t) => DD.cartIssue(t, PRODS[0])).join(","));
  ok("produto SEM carrinho no nome: 'adicione ao carrinho' segue bloqueado e o reparo remove a frase preservando a CTA", (() => { const r = V.repairScript("Pare tudo! Olha só o Fone X. Adicione ao carrinho agora. Som que você sente. " + CTA, { nome: "Fone X", productText: "Fone X", sec: 15, input: { title: "Fone X" }, seed: "z" }); return r.ok && !/carrinho/i.test(r.text) && /CLIQUE NA SACOLINHA AQUI EMBAIXO!$/.test(r.text); })());
  ok("modular: 'coloque no carrinho' e 'carrinho laranja' bloqueiam; 'carrinho de bebê' não", !MOD.conformidade("coloque no carrinho").ok && !MOD.conformidade("carrinho laranja").ok && MOD.conformidade("o carrinho de bebê é leve").ok);
  // 3) regex do servidor/cliente: mesma regra (o nome 'Carrinho Rosa' não é apagado; 'adicione ao carrinho' é)
  const srvRx = new RegExp(String.raw`\b(?:sacolinha|${DD.CART_RX.source})\b`, "gi");
  ok("servidor/cliente: o saneador de CTA remove 'adicione ao carrinho' mas preserva 'carrinho de bebê' e 'carrinho infantil'", "Veja o carrinho de bebê e o carrinho infantil. Adicione ao carrinho.".replace(srvRx, "") === "Veja o carrinho de bebê e o carrinho infantil. .".replace(" .", " .") || !/adicione ao carrinho/i.test("Veja o carrinho de bebê e o carrinho infantil. Adicione ao carrinho.".replace(srvRx, "")) && /carrinho de bebê/.test("Veja o carrinho de bebê e o carrinho infantil. Adicione ao carrinho.".replace(srvRx, "")));
  ok("não sobrou nenhum 'carrinho(?!\\s+de\\s)' indiscriminado no servidor/cliente", !/carrinho\(\?!\\s\+de\\s\)/.test(gen) && !/carrinho\(\?!\\s\+de\\s\)/.test(html));
}
section("V7.6.1 — outras palavras que podem colidir com NOMES de produto (120 nichos, nenhuma categoria excluída)");
{
  const DD = require("../nexora-director.js"), V = v75Sandbox(), MOD = require("../nexora-modular.js");
  // termos comerciais proibidos pelo pipeline (preço/desconto/estoque/marketplaces/promessas) — vistos nos filtros do servidor, do V5 e do modular
  const TERMS = /\b(estoque|promo[cç][aã]o|desconto|pre[cç]o|oferta|frete|gr[aá]tis|garantid[oa]|cura|milagre|shopee|mercado\s*livre|amazon|aliexpress|shein|temu|liquida[cç][aã]o)\b/i;
  const collide = DD.NICHES.filter((n) => TERMS.test(n.name + " " + n.kw.join(" ")));
  console.log("  (nichos cujo nome/palavras-chave contêm termo comercial sensível: " + (collide.map((n) => n.id + ":" + n.name).join("; ") || "nenhum") + ")");
  const bad = []; let n = 0;
  DD.NICHES.forEach((nc) => {
    const nm = nc.kw[0].charAt(0).toUpperCase() + nc.kw[0].slice(1) + " " + nc.name;
    [10, 15, 20, 30].forEach((sec) => ["a", "b", "c"].forEach((sd) => {
      n++; const r = DD.scriptFor({ title: nm }, sec, { seed: sd }), ap = DD.approveScript(r.text, { title: nm }, sec), au = V.auditScript(r.text, nm, nm + " " + nc.kw.join(" "), sec), hard = au.rows.filter((x) => !x.ok && /sem_cliche|nome_sem_repeticao|palavras_proibidas|sem_alegacao/.test(x.id));
      const rp = V.repairScript(r.text, { nome: nm, productText: nm + " " + nc.kw.join(" "), sec, input: { title: nm }, seed: sd });
      if (!ap.ok || hard.length || !rp.ok) bad.push(nc.id + "/" + sec + "/" + sd + ": " + ap.motivos.concat(hard.map((x) => x.info), rp.restantes).join(" ; "));
    }));
    const pl = MOD.plano({ title: nm }); if (!pl.tomadas.every((t) => MOD.conformidade(t.prompt, { produto: nm }).ok) || !MOD.validarPlano(pl).ok) bad.push(nc.id + " modular: " + JSON.stringify(MOD.validarPlano(pl).erros));
  });
  ok("varredura COMPLETA sem exclusões: " + DD.NICHES.length + " nichos × 4 durações × 3 sementes = " + n + " roteiros aprovados + 120 planos modulares conformes", DD.NICHES.length === 120 && bad.length === 0, bad.slice(0, 4).join(" | "));
}
