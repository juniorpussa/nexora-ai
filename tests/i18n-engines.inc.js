/* Testes GRATUITOS da internacionalização dos motores (roteiro/ganchos/CTA EN-US e ES, voz por idioma, TTS por idioma, plano de narração). Sem rede, sem créditos.
   Incluído por tests/run.js via eval (usa ok/section/fs/path/root do escopo). PT-BR é testado como regressão (mesma saída com e sem lang). */
section("Internacionalização dos motores — roteiros, ganchos, CTAs, vozes e TTS por idioma (EN-US / ES)");
{
  const A = require("../hidden-aida-engine.js"), I = require("../hidden-aida-i18n.js"), V = require("../voice-catalog-i18n.js"), N = require("../hidden-narration-engine.js"), LIB = A.library;
  const tokens = (s) => (String(s).match(/\[[^\]]+\]/g) || []).sort().join("|");

  // 1) cobertura: 50 padrões + 30 CTAs por idioma, mesmas variáveis do original (o motor preenche as mesmas chaves)
  ["en", "es"].forEach((l) => {
    const P = I.get(l);
    ok(l + ": 50 padrões N01–N50 e 30 CTAs C01–C30 cobrem a biblioteca PT", LIB.patterns.every((p) => P.patterns.some((x) => x.id === p.id)) && LIB.ctas.every((c) => typeof P.ctas[c.id] === "string" && P.ctas[c.id].length > 5) && P.patterns.length === 50 && Object.keys(P.ctas).length === 30);
    const bad = []; LIB.patterns.forEach((p) => { const t = P.patterns.find((x) => x.id === p.id); ["attention", "interest", "desire"].forEach((k) => { if (tokens(p.aida[k]) !== tokens(t.aida[k])) bad.push(p.id + "." + k); }); });
    ok(l + ": cada fase usa exatamente as mesmas variáveis [..] do padrão PT (nenhum placeholder novo/perdido)", bad.length === 0, bad.join(","));
    ok(l + ": toda CTA contém a palavra de fechamento do idioma exatamente 1× (" + P.ctaWord + ") e termina com pontuação", Object.values(P.ctas).concat([P.cta10]).every((c) => (c.match(new RegExp(P.ctaWordRx, "gi")) || []).length === 1 && /[.!?]$/.test(c)));
    ok(l + ": nenhuma CTA/gancho cita carrinho/link (referência proibida)", Object.values(P.ctas).concat(P.hooks10, P.neutralExt).every((c) => !P.forbiddenRefRx.test(c)));
  });

  // 2) geração: 4 durações × cenários × sementes; portões duros, janela, CTA final única, sem português vazando
  const SC = {
    en: [{ title: "Wireless Earbuds Pro", facts: { diferenciais: ["active noise cancelling", "a charging case"], beneficios: ["clear calls", "all-day comfort"] } }, { title: "Stainless Steel Water Bottle" }, { title: "Vitamin C Serum 30ml" }, { title: "Men's Automatic Watch" }],
    es: [{ title: "Auriculares Inalámbricos Pro", facts: { diferenciais: ["cancelación activa de ruido", "estuche de carga"], beneficios: ["llamadas claras", "comodidad todo el día"] } }, { title: "Botella de Agua de Acero" }, { title: "Sérum de Vitamina C" }, { title: "Reloj Automático para Hombre" }]
  };
  const LEAK = { en: /[ãõç]|\b(você|voce|para|sua|seu|olha|clique|sacolinha)\b/i, es: /[ãõç]|\b(você|voce|sacolinha|olha|clique|the|and|with|your)\b/i };
  ["en", "es"].forEach((l) => {
    let n = 0, fails = [], leaks = [], lens = 0;
    SC[l].forEach((sc) => [10, 15, 20, 30].forEach((sec) => ["a", "b", "c"].forEach((seed) => {
      n++; const r = A.buildAidaScript({ title: sc.title, facts: sc.facts, anchorVerified: true }, sec, { lang: l, seed });
      if (!r.ok || !r.qa.hardOk || r.lang !== l || /\[|\]/.test(r.text) || r.chars < r.charWindow[0] || r.chars > r.charWindow[1]) { fails.push(sec + "s/" + sc.title + "/" + seed + ":" + (r.status || r.qa && JSON.stringify(r.qa.hardGates.filter((g) => !g.ok)))); return; }
      const P = I.get(l); const cnt = (r.text.match(new RegExp(P.ctaWordRx, "gi")) || []).length;
      if (cnt !== 1 || !r.text.endsWith(r.ctaText)) fails.push("cta " + sec + "/" + seed);
      const free = r.text.replace(sc.title, ""); const facts = (sc.facts ? sc.facts.diferenciais.concat(sc.facts.beneficios) : []).join(" "); const clean = free.split(" ").filter((w) => facts.indexOf(w) < 0).join(" ");
      if (LEAK[l].test(clean)) leaks.push(sec + "s: " + r.text.slice(0, 80)); lens += r.chars;
    })));
    ok(l + ": " + n + " roteiros (4 durações × 4 produtos × 3 sementes) → SCRIPT_READY, 4 fases AIDA, janela de caracteres, CTA única no fim, sem placeholders", fails.length === 0, fails.slice(0, 3).join(" ; "));
    ok(l + ": nenhum trecho em português vaza para o roteiro", leaks.length === 0, leaks.slice(0, 2).join(" ; "));
  });

  // 3) PT-BR preservado: saída idêntica sem lang e com lang:"pt"
  const prodPT = { title: "Fone de Ouvido Bluetooth Pro", anchorVerified: true, facts: { diferenciais: ["cancelamento de ruído", "estojo de carga"], beneficios: ["chamadas nítidas", "conforto o dia todo"] } };
  [10, 15, 20, 30].forEach((sec) => { const a = A.buildAidaScript(prodPT, sec, { seed: "pt1" }), b = A.buildAidaScript(prodPT, sec, { seed: "pt1", lang: "pt" }); ok("PT-BR " + sec + " s: sem lang = lang pt (regressão zero) e continua terminando em 'sacolinha'", a.ok && b.ok && a.text === b.text && /sacolinha[.!?]?$/i.test(a.text) && a.lang === "pt"); });

  // 4) política / erros
  ok("EN/ES: produto de política bloqueada (cigarros / cerveza) é recusado como BLOCKED_POLICY", A.buildAidaScript({ title: "Marlboro cigarettes" }, 15, { lang: "en" }).status === "BLOCKED_POLICY" && A.buildAidaScript({ title: "Cerveza artesanal 6 pack" }, 15, { lang: "es" }).status === "BLOCKED_POLICY");
  ok("idioma não suportado levanta AIDA_LANG (nunca cai em PT silenciosamente)", (() => { try { A.buildAidaScript({ title: "Produto X" }, 15, { lang: "fr" }); return false; } catch (e) { return /AIDA_LANG/.test(e.message); } })());
  ok("o motor não deixa estado de idioma preso entre chamadas (EN → PT na sequência)", (() => { A.buildAidaScript({ title: "Water Bottle" }, 15, { lang: "en", seed: "x" }); const r = A.buildAidaScript(prodPT, 15, { seed: "x" }); return r.ok && /sacolinha/i.test(r.text); })());

  // 5) plano de narração por idioma + vozes
  ["en", "es"].forEach((l) => {
    const pl = N.planNarration({ title: SC[l][0].title, facts: SC[l][0].facts, anchorVerified: true }, 15, { lang: l, profile: "legacy", engine: "p10", seed: "v" });
    ok(l + ": planNarration força o motor AIDA localizado (ignora legacy/p10 em PT) e carrega lang no plano e no corpo do submit_tts", pl.profile === "aida" && pl.lang === l && pl.ttsRequest.lang === l && pl.script.ok && !/sacolinha/i.test(pl.script.text));
  });
  const ve = N.planNarration({ title: "Auriculares Pro", anchorVerified: true }, 15, { lang: "es", seed: "q" }).voice, vf = N.planNarration({ title: "Perfume Floral", anchorVerified: true }, 15, { lang: "es", seed: "q" }).voice;
  ok("ES: voz escolhida é nativa Kokoro (ef_/em_), coerente com o gênero do nicho", /^(ef_|em_)/.test(ve.voiceId) && /^(ef_|em_)/.test(vf.voiceId) && (ve.gender === "male" ? /^em_/ : /^ef_/).test(ve.voiceId));
  ok("PT-BR: vozes do catálogo de 60 continuam sendo escolhidas (ids f##_/m##_ do catálogo atual)", /^[fm]\d{2}_/.test(N.planNarration({ title: "Fone Bluetooth", anchorVerified: true }, 15, { profile: "aida", seed: "z" }).voice.voiceId));
  ok("catálogos EN/ES: toda voz Kokoro tem o prefixo correto do idioma (af_/am_ e ef_/em_), provedor documentado e preço de lista", V.CATALOG.en.voices.filter((v) => v.provider === "kokoro").every((v) => /^a[fm]_/.test(v.id)) && V.CATALOG.es.voices.filter((v) => v.provider === "kokoro").every((v) => /^e[fm]_/.test(v.id)) && V.PRICE_PER_1K.kokoro === 0.02 && V.PRICE_PER_1K.elevenlabs === 0.1);

  // 6) servidor: helpers puros de idioma (extraídos do generate.js real)
  const gen = fs.readFileSync(path.join(root, "functions", "api", "generate.js"), "utf8");
  const cut = (name) => { const a = gen.indexOf("function " + name); const b = gen.indexOf("\n}\n", a) + 3; return gen.slice(a, b); };
  const S = new Function(cut("nxLangCfg") + cut("nxKokoroPlan") + "; return { nxLangCfg, nxKokoroPlan };")();
  ok("servidor: nxLangCfg devolve voz/ASR por idioma (Portuguese/pt padrão; English/en; Spanish/es)", S.nxLangCfg({}).boost === "Portuguese" && S.nxLangCfg({ lang: "en" }).boost === "English" && S.nxLangCfg({ lang: "es-ES" }).asr === "es" && S.nxLangCfg({ lang: "xx" }).code === "pt");
  ok("servidor: Kokoro usa o endpoint do idioma (brazilian-portuguese / american-english / spanish)", S.nxKokoroPlan("pt", "", "male").endpoint.endsWith("brazilian-portuguese") && S.nxKokoroPlan("en", "", "male").endpoint.endsWith("american-english") && S.nxKokoroPlan("es", "", "female").endpoint.endsWith("spanish"));
  ok("servidor: voz de outro idioma nunca é usada (pf_dora em EN → af_heart; af_bella em ES → ef_dora; voz própria é mantida)", S.nxKokoroPlan("en", "pf_dora", "female").voice === "af_heart" && S.nxKokoroPlan("es", "af_bella", "female").voice === "ef_dora" && S.nxKokoroPlan("en", "am_michael", "male").voice === "am_michael" && S.nxKokoroPlan("pt", "pm_alex", "male").ownVoice === true);
  ok("servidor: narração PT mantém o pipeline original (claims + unidades por extenso); EN/ES não passam por regras de PT", /ttsLang === "pt" \? expandPtBrUnitsForSpeech\(sanitizeCopyClaims/.test(gen) && /language_boost: nxLangCfg\(body\)\.boost/.test(gen) && /language: nxLangCfg\(body\)\.asr/.test(gen) && /language_code: ttsLang/.test(gen));

  // 6b) Creative Studio: copy (headline/subheadline/caption/CTA) no idioma; PT original preservado
  const cs = fs.readFileSync(path.join(root, "functions", "api", "creative-intelligence.js"), "utf8"), cu = fs.readFileSync(path.join(root, "creative-intelligence-ui.mjs"), "utf8");
  ok("Creative Studio: o redator aceita lang (en/es) com prompt próprio, mantém o prompt PT-BR original como padrão e a UI envia o idioma", /sysLang=\{\s*en:"You are a senior American advertising copywriter/.test(cs) && /es:"Eres un redactor publicitario senior/.test(cs) && /sysLang\[cl\]\|\|"Você é redator publicitário sênior brasileiro/.test(cs) && /action:"creative-copy"[^;]*lang:/.test(cu));
  ok("Creative Studio: os prompts EN/ES preservam as travas (sem preço/desconto/escassez/depoimento, sem carrinho/link/WhatsApp, limites de caracteres)", ["en", "es"].every((l) => { const b = cs.slice(cs.indexOf(l + ':"'), cs.indexOf(l + ':"') + 1500); return /COPY_LIMITS\.headline/.test(b) && /COPY_LIMITS\.cta/.test(b) && /(price, discount|precio, descuento)/.test(b) && /(cart, link|carrito, enlace)/.test(b); }));

  // 7) custo previsto (informativo): 1 narração por idioma e duração, por provedor
  const tgt = { 10: 173, 15: 260, 20: 347, 30: 520 }, row = (l, sc) => [10, 15, 20, 30].map((s) => s + "s≈" + Math.round(tgt[s] * sc) + "c").join(" ");
  console.log("    (informativo) caracteres-alvo EN " + row("en", I.get("en").charScale) + " · ES " + row("es", I.get("es").charScale));
  console.log("    (informativo) 1 narração 15 s: Kokoro EN US$ " + V.ttsCost("kokoro", 229) + " · ES US$ " + V.ttsCost("kokoro", 270) + " · ElevenLabs/MiniMax EN US$ " + V.ttsCost("elevenlabs", 229) + " · ES US$ " + V.ttsCost("elevenlabs", 270));
}
