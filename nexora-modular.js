/* NEXORA Modular 10s — 5 tomadas independentes de 2,0 s, universal (qualquer produto/nicho), compliance TikTok Shop "risco zero".
 * Planejamento puro (sem rede, sem custo): suporte físico inferido do produto, plano de 5 tomadas sem repetir o ângulo de abertura,
 * prompts por tomada com travas universais, linha do tempo determinística de cortes secos + SFX e verificador de conformidade. */
(function (root) {
  "use strict";
  var D = (typeof require === "function" && typeof module !== "undefined") ? (function () { try { return require("./nexora-director.js"); } catch (e) { return null; } })() : root.NX_DIRECTOR;
  var CLIP_S = 2.0, N = 5, TOTAL_S = 10, FPS = 30;

  // ---- 1) suporte físico estável e contexto de uso, inferidos do produto (sem lista fechada de itens: parte da classe física + descrição)
  var SUPORTES = {
    wear: { suporte: "vestido/usado por modelo adulta real em movimento natural, ou peça sobre superfície têxtil plana e estável", uso: "caimento e movimento reais do tecido" },
    timepiece: { suporte: "no pulso de uma pessoa real, ou assentado numa base/almofada do estojo aberto, mostrador voltado à câmera", uso: "pulso em movimento natural; mostrador legível" },
    fragrance: { suporte: "apoiado firme sobre superfície real de base larga (mármore, vidro, madeira)", uso: "borrifo/manuseio de mão humana de 5 dedos" },
    rigid: { suporte: "apoiado firme em superfície real de base larga (bancada, mesa, prateleira) ou segurado por mão humana de 5 dedos em uso funcional", uso: "uso real e compatível com a função do produto" }
  };
  function inferirContexto(input) {
    input = typeof input === "string" ? { title: input } : (input || {});
    var cls = D ? D.classify(input) : { domain: "generic" }, kind = D ? D.kindOf(cls.domain) : "rigid", sup = SUPORTES[kind] || SUPORTES.rigid, txt = D ? D.norm((input.title || "") + " " + (input.description || "")) : "";
    var fino = /\b(garrafa|tubo|frasco alto|vareta|caneta|lapis|espeto|palito|vela|haste)\b/.test(txt);
    return { dominio: cls.domain, nicho: cls.niche && cls.niche.name || null, classe: kind, suporte: sup.suporte + (fino ? " — formato esguio: SEMPRE deitado ou com base larga, nunca equilibrado em ponta" : ""), uso: sup.uso, produto: input.title || input.name || "o produto" };
  }

  // ---- 2) as 5 tomadas (ângulos/movimentos distintos; a 5ª nunca repete o ângulo da 1ª; sem retorno ao plano de abertura)
  var TOMADAS = [
    { n: 1, ini: 0.0, fim: 2.0, angulo: "frontal de impacto (altura dos olhos)", movimento: "push-in curto (zoom 1.00→1.08) + rotação sutil de 4°", papel: "abertura/gancho" },
    { n: 2, ini: 2.0, fim: 4.0, angulo: "perfil lateral esquerdo (3/4)", movimento: "deslocamento angular de 10° + zoom curto 1.00→1.07", papel: "leitura 3D" },
    { n: 3, ini: 4.0, fim: 6.0, angulo: "lado oposto/complementar (perfil direito 3/4)", movimento: "rotação controlada de 8° em sentido contrário + zoom curto 1.00→1.06", papel: "leitura complementar" },
    { n: 4, ini: 6.0, fim: 8.0, angulo: "close de detalhe/acabamento (macro 100mm, bokeh raso)", movimento: "micro-glide lateral discreto + zoom 1.00→1.08", papel: "detalhe real (fidelidade estrita)" },
    { n: 5, ini: 8.0, fim: 10.0, angulo: "superior/diagonal elevado (câmera ~40° acima), DIFERENTE do plano de abertura", movimento: "dolly diagonal lento 1.00→1.06 sem voltar ao enquadramento frontal", papel: "encerramento distinto" }
  ];
  var TRAVAS = [
    "REFERÊNCIA ESTRITA: reproduzir exatamente o produto da imagem (formato, proporções, cores, materiais, costuras, componentes); contagem exata de peças; nada inventado; objeto rígido sem morphing",
    "SUPORTE FÍSICO REAL e ESTÁVEL: o produto repousa ou é usado de forma natural; PROIBIDO flutuar/levitar, PROIBIDO equilibrar em ponta fina, PROIBIDO tombar ou girar sozinho",
    "CENÁRIO REAL com profundidade e iluminação comercial de 3 pontos; PROIBIDO fundo branco liso e fundo preto; sombra de contato suave",
    "ZERO texto: nenhuma legenda, logotipo, marca externa, preço, desconto, selo, marca d'água ou micro-texto inventado no vídeo; manter apenas o rótulo real do produto sem alterá-lo",
    "MÃO HUMANA (se houver): 5 dedos, anatomia correta, ação funcional real; PROIBIDO mão ociosa/deformada",
    "movimento contínuo, sem frame congelado, sem câmera tremida; clipe independente de 2 segundos, sem som (áudio é montado depois)"
  ];
  function plano(input, opts) {
    opts = opts || {}; var ctx = inferirContexto(input), tomadas = TOMADAS.map(function (t) {
      var p = "Tomada " + t.n + "/5 (" + t.ini + "–" + t.fim + "s) de um comercial vertical 9:16 de " + ctx.produto + ". Ângulo: " + t.angulo + ". Câmera: " + t.movimento + ". Contexto de uso: " + ctx.uso + ". Suporte: " + ctx.suporte + ". " + TRAVAS.join(". ") + ".";
      return { n: t.n, inicioS: t.ini, fimS: t.fim, duracaoS: CLIP_S, quadros: CLIP_S * FPS, angulo: t.angulo, movimento: t.movimento, papel: t.papel, prompt: p, duracaoApi: 2 };
    });
    return { versao: "7.1", modo: "modular_5x2", produto: ctx.produto, contexto: ctx, tomadas: tomadas, cortes: cortes(), travas: TRAVAS, nota: "duracaoApi=2: confirmar no Kling/fal se a duração mínima aceita é 2 s (a documentação consultada cita 3–15 s para o 3.0 e 5/10 s para o 2.6); se não aceitar, gerar 5 s e usar a janela de 2 s (decisão de custo exige autorização)" };
  }
  // ---- 3) cortes secos exatos e SFX (impacto do whoosh coincide com o corte; início antecipado pelo pico interno do efeito)
  function cortes() {
    var out = [], lead = 0.28; // pico do whoosh ≈ 0,28 s depois do início do efeito
    for (var k = 1; k < N; k++) { var t = k * CLIP_S; out.push({ corte: k, tempoS: t, quadro: Math.round(t * FPS), whooshInicioS: Number((t - lead).toFixed(3)), whooshPicoS: t, tipo: ["curto", "grave", "metalico", "ascendente"][k - 1] }); }
    return out;
  }
  // ---- 4) compliance TikTok Shop (prompts/roteiro): preço, desconto, promessas exageradas, "carrinho", "link abaixo"
  var PROIBIDO = [[/r\$|\busd\b|\b\d+[.,]?\d*\s*(reais|real)\b/i, "preço"], [/\d+\s*%|desconto|promo[cç][aã]o|oferta|liquida[cç][aã]o|gr[aá]tis|frete/i, "desconto/promoção"], [/milagre|cura\b|garantid[oa]|100%\s*eficaz|resultado\s+garantido|emagrece|antes\s+e\s+depois\s+real/i, "promessa exagerada"], [/link abaixo|link na bio|carrinho\s+(?:laranja|amarelo|abaixo)|(?:adicion\w*|colo[cq]\w*|jog\w*|pon\w*|clic\w*|toqu\w*|garant\w*|compr\w*|v[aá])\s+(?:\S+\s+){0,3}?(?:no|ao|pelo)\s+carrinho(?!\s+(?:de|do|da|infantil))/i, "termo proibido"], [/marca d['’]?[aá]gua|watermark/i, "marca d'água (só permitido em frase de proibição)"]];
  function conformidade(texto, opts) {
    var t = String(texto || ""); if (opts && opts.produto) t = t.split(String(opts.produto)).join(" "); var neg = !(opts && opts.removeFrasesDeProibicao === false) ? t.replace(/(PROIBIDO|ZERO texto|nenhuma legenda)[^.]*\./gi, "").replace(/[^.]*marca d['’]?[aá]gua[^.]*\./gi, "") : t, f = [];
    PROIBIDO.forEach(function (p) { if (p[0].test(neg)) f.push(p[1]); });
    return { ok: f.length === 0, achados: f };
  }
  function validarPlano(pl) {
    var e = [], ang = pl.tomadas.map(function (t) { return t.angulo; });
    if (pl.tomadas.length !== 5) e.push("precisa de 5 tomadas");
    if (pl.tomadas.some(function (t) { return t.duracaoS !== 2; })) e.push("toda tomada tem 2,0 s");
    if (Math.abs(pl.tomadas.reduce(function (s, t) { return s + t.duracaoS; }, 0) - TOTAL_S) > 1e-9) e.push("soma ≠ 10 s");
    if (new Set(ang).size !== 5) e.push("ângulos repetidos");
    if (/frontal/i.test(ang[4]) || ang[4] === ang[0]) e.push("a 5ª tomada repete o ângulo de abertura");
    if (pl.tomadas.some(function (t) { return !conformidade(t.prompt, { produto: pl.produto }).ok; })) e.push("prompt viola compliance");
    if (pl.tomadas.some(function (t) { return !/PROIBIDO flutuar/.test(t.prompt) || !/fundo branco/.test(t.prompt); })) e.push("faltam travas universais");
    return { ok: !e.length, erros: e };
  }
  var API = { CLIP_S: CLIP_S, TOTAL_S: TOTAL_S, FPS: FPS, TOMADAS: TOMADAS, TRAVAS: TRAVAS, inferirContexto: inferirContexto, plano: plano, cortes: cortes, conformidade: conformidade, validarPlano: validarPlano, VERSION: "7.1" };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (root) root.NX_MODULAR = API;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
