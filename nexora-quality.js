/* NEXORA Quality — Matriz Suprema de 100 pontos, storyboard validável (Nível 1), mapa da "agência" e orçamento consolidado de homologação multinicho.
 * HONESTIDADE: nada aqui mede qualidade audiovisual sozinho. A matriz só soma EVIDÊNCIAS informadas (medições/auditorias/revisão humana);
 * critério sem evidência vale 0 e aparece em "naoAvaliados". Nunca devolve 10/10 automático: "homologado" exige aprovação humana registrada. */
(function (root) {
  "use strict";
  var MATRIZ = [
    ["fidelidade", "Fidelidade absoluta ao produto", 15], ["direcao", "Direção cinematográfica", 10], ["fotografia", "Fotografia e luxuosidade", 10],
    ["movimento", "Movimento e dinamismo", 10], ["realismo", "Realismo dos personagens e interação", 10], ["cortes", "Cortes, zooms e transições", 10],
    ["som", "Trilha, whooshes e design sonoro", 10], ["narracao", "Narração e persuasão", 8], ["hero", "Hero Shot", 7], ["gancho_cta", "Supergancho e CTA", 5],
    ["originalidade", "Originalidade", 3], ["tecnica", "Integridade técnica", 2]
  ];
  var CRITICAS = ["produto_adulterado", "logotipo_alterado", "personagem_congelado", "foto_estatica_como_cena", "mao_deformada", "movimento_impossivel", "texto_inventado", "veracidade_comercial", "deformacao_temporal", "simulacao_como_prova"];
  // evidencias: { fidelidade: 0..1, ... } (null/ausente = não avaliado); criticas: [ids]; revisaoHumana: { aprovada: bool, revisor, data }
  function pontuar(ev) {
    ev = ev || {}; var e = ev.criterios || {}, total = 0, det = [], nao = [];
    MATRIZ.forEach(function (m) {
      var v = e[m[0]]; if (typeof v !== "number" || isNaN(v)) { nao.push(m[0]); det.push({ id: m[0], nome: m[1], max: m[2], pontos: 0, avaliado: false }); return; }
      v = Math.max(0, Math.min(1, v)); var p = Number((v * m[2]).toFixed(2)); total += p; det.push({ id: m[0], nome: m[1], max: m[2], pontos: p, avaliado: true });
    });
    var crit = (ev.criticas || []).filter(function (c) { return CRITICAS.indexOf(c) >= 0; }), desc = (ev.criticas || []).filter(function (c) { return CRITICAS.indexOf(c) < 0; });
    var bruto = Number(total.toFixed(2)), nota = crit.length ? Math.min(bruto, 79) : bruto; // nota alta nunca compensa falha grave
    var hum = ev.revisaoHumana && ev.revisaoHumana.aprovada === true && !!ev.revisaoHumana.revisor;
    var status = crit.length ? "reprovado_falha_critica" : nao.length ? "incompleto" : nota >= 100 && hum ? "meta_editorial_100" : nota >= 95 && hum ? "homologavel" : nota >= 95 ? "pre_homologacao_aguarda_revisao_humana" : "abaixo_da_meta";
    return { total: nota, bruto: bruto, max: 100, detalhe: det, naoAvaliados: nao, falhasCriticas: crit, criticasDesconhecidas: desc, revisaoHumana: hum, status: status, metaPreHomologacao: 95, declararDezSobreDez: false,
      aviso: "Pontuação = soma das evidências fornecidas; não substitui revisão audiovisual humana." };
  }

  // ---- Storyboard (Nível 1): um registro por cena, derivado do plano do roteador/diretor. Campos sem fonte real ficam "a_definir_na_geracao" (nunca inventados)
  var PEND = "a_definir_na_geracao";
  var LENTE = { gancho: "24mm", acao: "35mm", produto: "85mm f/1.4 (estética)", macro: "100mm macro", hero: "85mm f/1.4 (estética)" };
  function storyboard(plan, sec) {
    var cenas = (plan && plan.cenas) || [], n = cenas.length, fps = 30, total = (sec || 15), dur = total / Math.max(1, n);
    return cenas.map(function (c, i) {
      var papel = i === 0 ? "gancho" : i === n - 1 ? "hero" : c.slot === "bp" ? "produto" : "acao";
      var rota = c.rotaEfetiva || c.rota || {}, et = (rota.etapas || []);
      return {
        id: "C" + (i + 1), papel: papel, objetivoComercial: papel === "gancho" ? "interromper a rolagem e identificar o produto" : papel === "hero" ? "fixar marca e CTA" : papel === "produto" ? "exposição reconhecível do produto" : "contexto de uso/emoção",
        duracaoS: Number(dur.toFixed(2)), quadros: Math.round(dur * fps), produtoPresente: papel !== "acao", cenaDiretor: c.cenaDiretor || null, tipo: c.tipoEfetivo, status: c.status,
        lente: LENTE[papel] || "35mm", modelo: (rota.modelo || (rota.etapas && rota.etapas[0] && rota.etapas[0].modelo)) || PEND, transicao: i === 0 ? "—" : PEND, whoosh: i === 0 ? "—" : PEND, iluminacao: PEND,
        criteriosAprovacao: ["fidelidade do produto (cor/forma/rótulo)", "movimento contínuo (sem congelar)", "sem mão/anatomia deformada", "sem texto inventado"], etapasRota: et.length
      };
    });
  }
  function validarStoryboard(sb, opts) {
    opts = opts || {}; var erros = [], avisos = [], n = sb.length;
    if (opts.exigeNove !== false && n !== 9) erros.push("modo Hollywood exige 9 cenas independentes (há " + n + ")");
    if (n && sb[0].papel !== "gancho") erros.push("a cena 1 precisa ser o supergancho");
    if (n && sb[n - 1].papel !== "hero") erros.push("a última cena precisa ser o Hero Shot");
    var vistos = {}; sb.forEach(function (s, i) { var k = String(s.cenaDiretor || "").toLowerCase(); if (k && vistos[k] != null) erros.push("cena repetida: C" + (i + 1) + " igual a C" + (vistos[k] + 1)); else if (k) vistos[k] = i; });
    var comProd = sb.filter(function (s) { return s.produtoPresente; }).length, pct = n ? comProd / n : 0;
    if (pct < 0.4) erros.push("poucas cenas com o produto (" + Math.round(pct * 100) + "%): o produto deve ser protagonista");
    var rc = 0; sb.forEach(function (s, i) { if (i && s.papel === sb[i - 1].papel && s.papel !== "acao" && s.papel !== "produto") rc++; }); if (rc) avisos.push("papéis consecutivos repetidos");
    sb.forEach(function (s) { if (s.status === "pendente_autorizacao") avisos.push(s.id + ": depende de autorização — executará a contingência"); });
    var pend = sb.reduce(function (a, s) { return a + ["modelo", "transicao", "whoosh", "iluminacao"].filter(function (k) { return s[k] === PEND; }).length; }, 0);
    if (pend) avisos.push(pend + " campos de direção ficam a definir na geração (nada inventado)");
    return { ok: erros.length === 0, erros: erros, avisos: avisos, exposicaoPlanejadaPct: Math.round(pct * 100), metaHollywoodPct: "55–60 (planejado ≠ medido; medir no MP4)" };
  }

  // ---- Os 20 papéis da "agência": cada um mapeado ao módulo REAL ou declarado como lacuna (sem simular equipe com chamadas redundantes)
  var AGENCIA = [
    ["Diretor criativo", "NX_DIRECTOR.planCampaign", "implementado"], ["Diretor cinematográfico", "NX_DIRECTOR (câmera/zoom por cena) + motor de câmera do v5", "implementado"],
    ["Diretor de fotografia", "Premium Product Studio + lentes por cena (storyboard)", "parcial"], ["Roteirista comercial", "NX_DIRECTOR.scriptFor/approveScript", "implementado"],
    ["Diretor de arte", "direcaoDeArte/paleta por domínio", "implementado"], ["Diretor de elenco", "personagens por atividade (servidor V5_ACTIVITIES)", "parcial"],
    ["Especialista em marketing", "classificação de nicho + formato selecionado", "implementado"], ["Especialista em identidade", "Product Identity Lock + OCR + série temporal", "implementado"],
    ["Especialista em iluminação", "prompts de 3 pontos; sem medição automática", "parcial"], ["Coreógrafo de movimentos", "atividades por tema; sem validação de movimento", "parcial"],
    ["Especialista em efeitos", "partículas/efeitos do compositor", "parcial"], ["Editor cinematográfico", "compositor Canvas/WebCodecs", "implementado"],
    ["Diretor musical", "62 faixas veo-* por nicho", "parcial"], ["Designer de som", "whoosh/impactos no compositor; revisão auditiva real pendente", "parcial"],
    ["Diretor de locução", "voiceLoop + 60 vozes", "implementado"], ["Colorista", "grade do compositor; sem verificação de cor por produto", "parcial"],
    ["Especialista em conversão", "CTA padronizada + gancho", "parcial"], ["Auditor técnico", "nexora-qa-gate + auditClip", "implementado"],
    ["Auditor comercial", "auditCompat semântico", "implementado"], ["Auditor cinematográfico", "esta matriz de 100 pontos (aguarda evidências/revisão humana)", "parcial"]
  ].map(function (a) { return { papel: a[0], modulo: a[1], situacao: a[2] }; });

  // ---- Orçamento consolidado de homologação multinicho: só valores DOCUMENTADOS (USD); o que a fal não publica vai em "naoDocumentado"
  function orcamentoHomologacao(router) {
    var R = router || (typeof require === "function" ? require("./nexora-router.js") : root.NX_ROUTER), k26 = R.custoUsd("kling_26_i2v", { segundos: 5 }), k3 = R.custoUsd("kling_v3_flf", { segundos: 5 }), fashn = R.MODELS.fashn_tryon_v16.usd;
    var itens = [
      { produto: "01 Suplemento", teste: "1 comercial 15 s pelo fluxo atual do app", usd: null, creditos: 29, nota: "paga em créditos do app (29), não em USD direto" },
      { produto: "02 Calça jeans", teste: "FASHN 1 imagem + 1 clipe Kling 2.6 de 5 s", usd: Number((fashn + k26).toFixed(3)), nota: "etapa 3 só após aprovação visual da etapa 2" },
      { produto: "03 Relógio", teste: "1 still composto (Nano Banana Pro) + 1 clipe Kling 2.6 de 5 s", usd: null, nota: "Nano Banana Pro sem preço publicado nas páginas consultadas; clipe = US$ " + k26 },
      { produto: "04 Perfume", teste: "1 still luxo (FLUX.2 Edit ≈ US$ 0,022) + 1 clipe Kling 2.6 de 5 s", usd: Number((R.custoUsd("flux2_edit") + k26).toFixed(3)), nota: "reflexos/líquidos: revisão humana decide" },
      { produto: "05 Eletrônico", teste: "1 clipe Kling 2.6 de 5 s a partir do Hero PNG existente", usd: k26, nota: "geometria/consistência temporal pela série de fidelidade" }
    ];
    var doc = itens.reduce(function (s, i) { return s + (i.usd || 0); }, 0);
    return { itens: itens, totalUsdDocumentado: Number(doc.toFixed(3)), variantKling3: "trocar Kling 2.6 por 3.0 ⇒ +US$ " + Number((k3 - k26).toFixed(3)) + " por clipe", naoDocumentado: ["nano-banana-pro/edit (preço)"], creditosAppSuplemento: 29,
      regras: ["nenhuma chamada paga sem autorização explícita do valor", "uma tentativa por etapa; refazer exige nova autorização", "categoria só é declarada homologada com evidência audiovisual + revisão humana"], cambioImpostos: "não incluídos" };
  }

  var API = { MATRIZ: MATRIZ, CRITICAS: CRITICAS, pontuar: pontuar, storyboard: storyboard, validarStoryboard: validarStoryboard, AGENCIA: AGENCIA, orcamentoHomologacao: orcamentoHomologacao, VERSION: "7.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (root) root.NX_QUALITY = API;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
