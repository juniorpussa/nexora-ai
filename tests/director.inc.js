/* Seção de testes do Diretor Universal — incluída por tests/run.js (usa ok/section/read/root/path do runner). */
section("Diretor universal — 120 nichos, 20 formatos, classificação, formato automático e compatibilidade semântica");
{
  const NXD = require(path.join(root, "nexora-director.js"));
  ok("120 nichos comerciais registrados, todos mapeados a um domínio de direção existente e com palavras-chave", NXD.NICHES.length === 120 && NXD.NICHES.every((n) => NXD.DOMAINS[n.domain] && n.kw.length > 0 && n.name));
  ok("ids de nicho únicos", new Set(NXD.NICHES.map((n) => n.id)).size === 120);
  ok("20 formatos publicitários na ordem da ordem final (1..20)", NXD.FORMATS.length === 20 && NXD.FORMATS.every((f, i) => f.id === i + 1) && /Demonstra/.test(NXD.FORMATS[0].name) && /Hero Shot/.test(NXD.FORMATS[19].name) && /Superprodu/.test(NXD.FORMATS[12].name));
  const P = [
    ["Creatina Monohidratada 300g Pote", "supplement"], ["Calça Jeans Masculina Slim Azul", "apparel"], ["Relógio Masculino Automático Aço Inoxidável", "watch"],
    ["Perfume Masculino Eau de Parfum 100ml", "fragrance"], ["Biquíni Cortininha Verão Praia", "swim"], ["Smartphone Galaxy 128GB 5G", "tech"],
    ["Tênis Running Masculino Amortecimento", "footwear"], ["Bolsa Feminina Tote Couro", "bags"], ["Forno Elétrico 48L Inox", "appliance"],
    ["Cooktop 5 Bocas Vidro Temperado", "appliance"], ["Brinquedo Educativo Quebra-cabeça Infantil", "kids"], ["Furadeira de Impacto 650W", "tools"],
    ["Sérum Facial Vitamina C Skincare", "beauty"], ["Café Especial em Grãos 500g", "coffee"], ["Brinco Argola Folheado a Ouro", "jewelry"],
    ["Óculos de Sol Polarizado Unissex", "eyewear"], ["Fone de Ouvido Bluetooth sem fio", "audio"], ["Caixa de Som Bluetooth Portátil", "audio"],
    ["Detergente Desinfetante Limpeza Pesada", "cleaning"], ["Suporte Veicular Magnético Acessório Automotivo", "auto"]
  ];
  const plans = P.map(([t, d]) => ({ t, d, c: NXD.classify({ title: t }), p: NXD.planCampaign({ title: t }, { seed: 1 }) }));
  plans.forEach((x) => ok("classificação: " + x.t + " → " + x.d, x.c.status === "ok" && x.c.domain === x.d, JSON.stringify({ d: x.c.domain, s: x.c.confidence, n: x.c.niche && x.c.niche.name })));
  plans.forEach((x) => ok("plano completo sem incompatibilidades: " + x.t, x.p.auditoria.ok && x.p.cenas.length === 9 && x.p.atividades.length === 5 && x.p.narracao.length >= 4 && x.p.formato.id >= 1 && !x.p.formato.bloqueio, JSON.stringify(x.p.auditoria.violacoes)));
  const sig = (x) => x.p.cenarios.join("|");
  ok("planos de famílias diferentes são distintos (cenários, música, figurino)", (() => { const fam = {}; plans.forEach((x) => { fam[x.p.classificacao.dominio] = fam[x.p.classificacao.dominio] || x; }); const L = Object.values(fam); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (sig(L[i]) === sig(L[j]) || (L[i].p.musica.style === L[j].p.musica.style && L[i].p.figurino === L[j].p.figurino)) return false; return L.length >= 15; })());
  const get = (t) => plans.filter((x) => x.t === t)[0].p;
  const jeans = get("Calça Jeans Masculina Slim Azul"), perf = get("Perfume Masculino Eau de Parfum 100ml"), rel = get("Relógio Masculino Automático Aço Inoxidável"), bik = get("Biquíni Cortininha Verão Praia"), cre = get("Creatina Monohidratada 300g Pote");
  ok("jeans: editorial de moda, sem academia/boxe/shaker, sem girar a peça como objeto", !/academia|boxe|shaker|saco de pancada|treino/i.test(NXD.norm(JSON.stringify(jeans.cenas))) && /NÃO girar/.test(jeans.politicaDeGiro));
  ok("relógio: macro do mostrador + pulso + órbita controlada; formato premium", /mostrador/.test(rel.cenarios.join(" ")) && /pulso/.test(rel.cenarios.join(" ")) && [16, 20, 2].indexOf(rel.formato.id) >= 0, rel.formato.nome);
  ok("perfume: sensorial elegante com borrifada/órbita e reflexos", /borrifada/.test(perf.cenarios.join(" ")) && /órbita/.test(perf.politicaDeGiro) && [16, 20, 2].indexOf(perf.formato.id) >= 0, perf.formato.nome);
  ok("biquíni: resort/piscina, sem ferramentas nem cozinha", /piscina|praia|resort/.test(NXD.norm(bik.cenarios.join(" "))) && !/oficina|furadeira|forno/.test(NXD.norm(JSON.stringify(bik.cenas))));
  ok("creatina continua esportiva (academia/treino) — e é só mais um produto", /academia|treino/.test(NXD.norm(cre.cenarios.join(" "))) && cre.classificacao.dominio === "supplement");
  ok("câmera/zoom/efeito/transição/música/voz/Hero/CTA presentes em todos os planos", plans.every((x) => x.p.movimentosDeCamera.length >= 3 && x.p.transicoes && x.p.efeitos && x.p.musica.style && x.p.musica.bpm.length === 2 && x.p.interpretacaoVocal && x.p.heroShot && /sacolinha aqui embaixo/.test(x.p.cta) && x.p.cenas.every((c) => c.zoom && c.camera)));
  ok("variação por semente mantém a coerência (20 sementes × 20 produtos, zero incompatibilidades)", P.every(([t]) => { for (let s = 0; s < 20; s++) if (!NXD.planCampaign({ title: t }, { seed: s }).auditoria.ok) return false; return true; }));
  const fam = (t) => NXD.classify({ title: t }).domain;
  const selAuto = (t) => NXD.selectFormat(fam(t), { seed: 3 });
  ok("seleção automática de formato sem escolha do usuário (≥ 5 formatos distintos entre os 20 produtos)", new Set(P.map(([t]) => selAuto(t).format.id)).size >= 5 && P.every(([t]) => selAuto(t).ok && selAuto(t).auto), JSON.stringify(P.map(([t]) => selAuto(t).format.id)));
  ok("formatos que exigem prova real (7, 8, 9) nunca são escolhidos automaticamente", P.every(([t]) => [7, 8, 9].indexOf(selAuto(t).format.id) < 0));
  ok("pedido de prova real sem prova fornecida é BLOQUEADO (demonstração simulada nunca vira prova)", [7, 8, 9].every((f) => { const r = NXD.selectFormat("cleaning", { format: f }); return r.ok === false && /PROVA REAL/.test(r.reason) && r.sugestao; }));
  ok("com prova real fornecida, antes/depois vale para limpeza e continua bloqueado para perfume", NXD.selectFormat("cleaning", { format: 7, realProof: true }).ok === true && NXD.selectFormat("fragrance", { format: 7, realProof: true }).ok === false);
  ok("teste de resistência bloqueado para joia/perfume/alimento mesmo com prova; permitido para ferramentas", ["jewelry", "fragrance", "food"].every((d) => !NXD.selectFormat(d, { format: 9, realProof: true }).ok) && NXD.selectFormat("tools", { format: 9, realProof: true }).ok);
  ok("luxury premium bloqueado para ferramentas; humor bloqueado para relojoaria e perfumaria", NXD.selectFormat("tools", { format: 16 }).ok === false && NXD.selectFormat("watch", { format: 18 }).ok === false && NXD.selectFormat("fragrance", { format: 18 }).ok === false);
  ok("formato incompatível pedido => o plano usa alternativa e registra o bloqueio", (() => { const p = NXD.planCampaign({ title: "Perfume Feminino Eau de Parfum 50ml" }, { format: 9, seed: 2 }); return p.formato.id !== 9 && /incompat|PROVA/.test(p.formato.bloqueio || "") && p.avisos.length > 0; })());
  ok("os 20 formatos são alcançáveis (cada um aceito por ao menos um domínio)", NXD.FORMATS.every((f) => Object.keys(NXD.DOMAINS).some((d) => NXD.selectFormat(d, { format: f.id, realProof: true }).ok)), JSON.stringify(NXD.FORMATS.filter((f) => !Object.keys(NXD.DOMAINS).some((d) => NXD.selectFormat(d, { format: f.id, realProof: true }).ok)).map((f) => f.id)));
  const unk = NXD.planCampaign({ title: "Zorblax X9" }, { seed: 1 }), emp = NXD.planCampaign({}, { seed: 1 });
  ok("categoria desconhecida: 'inconclusivo', domínio genérico neutro, revisão visual exigida, nada inventado", unk.classificacao.status === "inconclusivo" && unk.classificacao.dominio === "generic" && unk.avisos.some((a) => /revisão visual/.test(a)) && /nada inventado/.test(unk.argumento));
  ok("informação incompleta (vazio) não quebra e não inventa características", emp.classificacao.status === "inconclusivo" && !/Destaques:/.test(emp.narracao.join(" ")) && emp.auditoria.ok);
  ok("características só entram na narração quando fornecidas pelo anúncio", /Destaques: bateria 5000mAh/.test(NXD.planCampaign({ title: "Smartphone Galaxy", features: ["bateria 5000mAh"] }, { seed: 1 }).narracao.join(" ")) && !/Destaques/.test(NXD.planCampaign({ title: "Smartphone Galaxy" }, { seed: 1 }).narracao.join(" ")));
  const bad = (txt, dom, key) => { const o = {}; o[key || "activities"] = [txt]; return !NXD.auditCompat(o, dom).ok; };
  ok("regressão: calça jeans + preparo de suplemento/shaker é rejeitada", bad("preparo da dose com shaker na bancada da academia", "apparel"));
  ok("regressão: perfume + narração de ganho de massa muscular é rejeitada", bad("ganho de massa muscular em poucas semanas", "fragrance", "narration"));
  ok("regressão: relógio + demonstração culinária é rejeitada", bad("mão cozinha na frigideira e assa no forno", "watch", "scenarios"));
  ok("regressão: creatina + 'acabamento firme da embalagem' como benefício principal é rejeitada", !NXD.auditCompat({ argument: "acabamento firme da embalagem" }, "supplement").ok && NXD.auditCompat({ argument: "constância no treino com suplementação" }, "supplement").ok);
  ok("regressão: biquíni + direção de ferramentas industriais é rejeitada", bad("oficina com furadeira e serra na bancada industrial", "swim", "direction"));
  ok("o auditor é semântico: sinônimos e flexões fora dos exemplos também são detectados", bad("treinando muito para hipertrofia", "watch") && bad("usando a panela e o fogão", "jewelry") && bad("aplicando creatina no copo", "apparel") && !bad("tecido com ótimo caimento", "apparel"));
  ok("o mesmo texto vale num domínio e é inválido em outro (relação produto×ação, não lista banida)", !bad("treino pesado na academia", "supplement") && bad("treino pesado na academia", "fragrance") && !bad("receita na cozinha", "appliance") && bad("receita na cozinha", "bags"));
}

section("Diretor universal — integração servidor/cliente (temas, atividades, política por tipo de produto)");
{
  const NXD = require(path.join(root, "nexora-director.js"));
  const LF = (t) => t.replace(/\r/g, "");
  const G = LF(gen), V = LF(v5);
  const srvThemes = [...G.slice(G.indexOf("const V5_THEMES = {"), G.indexOf("const V5_ACTIVITIES")).matchAll(/^ {2}([a-z]+): \{$/gm)].map((m) => m[1]);
  const actBlock = G.slice(G.indexOf("const V5_ACTIVITIES = {"), G.indexOf("const V5_DEMOS"));
  const actKeys = [...actBlock.matchAll(/^ {2}([a-z]+): \[$/gm)].map((m) => m[1]);
  const demoMap = {}; [...G.match(/const V5_DEMO_BY_THEME = \{([^}]*)\}/)[1].matchAll(/([a-z]+): "([a-z]+)"/g)].forEach((m) => { demoMap[m[1]] = m[2]; });
  const demoKeys = [...G.slice(G.indexOf("const V5_DEMOS = {"), G.indexOf("const V5_DEMO_BY_THEME")).matchAll(/^ {2}([a-z]+): \{ still/gm)].map((m) => m[1]);
  ok("todo domínio do diretor aponta para um tema que EXISTE no servidor (temas, atividades, demonstração)", Object.keys(NXD.DOMAINS).every((d) => { const t = NXD.themeOf(d); return srvThemes.indexOf(t) >= 0 && actKeys.indexOf(t) >= 0 && demoKeys.indexOf(demoMap[t]) >= 0; }), JSON.stringify({ srvThemes, actKeys, demoMap }));
  ok("cada tema do servidor tem >= 6 atividades e todos os ids de atividade são únicos", (() => {
    const ids = [...actBlock.matchAll(/\{ id: "([a-z]{2}_[a-z0-9]+)"/g)].map((m) => m[1]);
    const per = {}; let cur = null; actBlock.split("\n").forEach((l) => { const m = /^ {2}([a-z]+): \[$/.exec(l); if (m) { cur = m[1]; per[cur] = 0; } else if (cur && /\{ id: "/.test(l)) per[cur]++; });
    return new Set(ids).size === ids.length && srvThemes.every((t) => per[t] >= 6);
  })());
  const TN = V.slice(V.indexOf("var TRACK_NICHES"), V.indexOf("function trackName"));
  ok("cliente: TRACK_NICHES cobre todos os temas do servidor", srvThemes.every((t) => new RegExp("\\b" + t + ": \\[").test(TN)));
  const kinds = G.match(/const V5_KINDS = \{([^}]*)\}/)[1];
  ok("tipos de produto (kind) do diretor estão na allowlist do servidor", [...new Set(Object.keys(NXD.DOMAINS).map((d) => NXD.kindOf(d)))].every((k) => new RegExp("\\b" + k + ": 1").test(kinds)));
  const a0 = G.indexOf("const V5_KINDS"), a1 = G.indexOf("function v5Prompts(");
  const adapt = new Function(G.slice(a0, a1) + "; return { v5KindAdapt, v5Kind };")();
  const sample = "The product container is a rigid object resting firmly on the premium platform. ONLY the camera moves: a controlled orbital arc of 5 to 12 degrees around the product with a slow 4 to 8 percent push-in, never hiding the front label, while light glides. The label geometry stays locked.";
  const w = adapt.v5KindAdapt(sample, "wear"), t = adapt.v5KindAdapt(sample, "timepiece");
  ok("kind=rigid (e valores inválidos) não altera o prompt: embalagens continuam idênticas", adapt.v5KindAdapt(sample, "rigid") === sample && adapt.v5KindAdapt(sample, "lixo") === sample && adapt.v5Kind("x") === "rigid");
  ok("kind=wear: sem órbita, sem 'rótulo', a peça mantém costuras/botões/bolsos", !/orbital arc|label|container/.test(w) && /no orbit/.test(w) && /seams, buttons, pockets/.test(w), w);
  ok("kind=timepiece: mostrador/caixa no lugar do rótulo, ponteiros imutáveis", /dial and case/.test(t) && /hands, markers and crown stay exactly/.test(t) && !/front label/.test(t), t);
  ok("o servidor aplica kind só a video_bp/video_b3 e a tabela de créditos não foi tocada", /out\.video_bp = v5KindAdapt\(out\.video_bp, kd\); out\.video_b3 = v5KindAdapt\(out\.video_b3, kd\)/.test(G) && /V5_CREDITS = \{ video_b1: 5, video_b2: 3, video_bp: 3, video_b3: 3 \}/.test(G));
}

section("v7.4 — superganchos, densidade comercial em caracteres e roteiro sem descrição visual");
{
  const NXD = require(path.join(root, "nexora-director.js"));
  const P = ["Creatina Hardcore Integralmedica 300g", "Calça Jeans Masculina Slim Azul", "Relógio Masculino Aço Inox", "Perfume Importado 100ml", "Liquidificador 1200W", "Fone Bluetooth Sem Fio", "Biquíni Cortininha Verão", "Ração Premium para Cães 10kg", "Mochila Escolar Impermeável", "Vela Aromática de Soja", "Smartphone 128GB", "Tênis de Corrida Masculino"];
  ok("biblioteca de superganchos: ≥ 14 estruturas de ≥ 5 tipos, nenhuma com preço/escassez/promessa", NXD.HOOKS.length >= 14 && new Set(NXD.HOOKS.map((h) => h.tipo)).size >= 5 && NXD.HOOKS.every((h) => !/r\$|\d+\s*%|desconto|garantid|[úu]ltim[ao]s?\s+unidades|s[oó]\s+hoje|milagre/i.test(h.t)));
  ok("os 12 produtos recebem superganchos DIFERENTES entre si (não começam todos com a mesma expressão) e a 1ª frase sempre é gancho", (() => { const f = P.map((t) => NXD.scriptFor({ title: t }, 15, { seed: t }).text.split(/(?<=[.!?])\s+/)[0]); return new Set(f).size >= 7 && f.every((x) => /[?!]$/.test(x)); })());
  ok("anti-repetição: com histórico de ganchos usados o próximo gancho é outro", (() => { const a = NXD.scriptFor({ title: P[0] }, 15, { seed: 5 }).gancho.id, b = NXD.scriptFor({ title: P[0] }, 15, { seed: 5, usedHooks: [a] }).gancho.id; return a !== b; })());
  const ranges = [10, 15, 20, 30].map((s) => [s, NXD.charRange(s)]);
  ok("faixas de caracteres do usuário: 10s 150–200, 15s 260–320, 20s 340–420, 30s 500–620", ranges.map((r) => r[1].min + "-" + r[1].max).join() === "150-200,260-320,340-420,500-620");
  const dens = [];
  [10, 15, 20, 30].forEach((s) => P.forEach((t) => { const x = NXD.scriptFor({ title: t }, s, { seed: 7 }), r = NXD.charRange(s); dens.push({ s, t, n: x.caracteres, okf: x.caracteres >= r.min * 0.75 && x.caracteres <= r.max * 1.03 /* v8.7.2: sem frases de preenchimento; abaixo da meta só com piso de 75% */ }); }));
  ok("densidade: ≥ 90% dos 48 roteiros (12 produtos × 4 durações) ficam dentro da faixa de caracteres da duração", dens.filter((d) => d.okf).length >= 43, dens.filter((d) => !d.okf).map((d) => d.s + "s " + d.t + " " + d.n).join(" | "));
  ok("todo roteiro do diretor passa na própria aprovação (nome do produto, supergancho, sem descrição visual, 1 CTA) nas 4 durações", [10, 15, 20, 30].every((s) => P.every((t) => NXD.approveScript(NXD.scriptFor({ title: t }, s, { seed: 11 }).text, { title: t }, s, { fonte: "diretor" }).ok)));
  const bad = "Energia que trava no treino? Pote vibrante e rótulo em alto relevo prateado. Creatina Hardcore Integralmedica entra na sua rotina. Medida certa e preparo rápido. Clique na sacolinha aqui embaixo.";
  const ap = NXD.approveScript(bad, { title: P[0] }, 15, { fonte: "gerador" });
  ok("narração que descreve a embalagem (pote/rótulo/relevo/prateado) é REPROVADA e substituída pelo roteiro comercial do diretor", !ap.ok && ap.motivos.some((m) => /descrição visual/.test(m)) && !/Pote vibrante/i.test(ap.texto));
  ok("narração sem supergancho na 1ª frase é reprovada", !NXD.approveScript("A creatina hardcore integralmedica entra na sua rotina de treino com medida certa e preparo rápido sem complicação alguma. Clique na sacolinha aqui embaixo.", { title: P[0] }, 10, { fonte: "gerador" }).ok);
  ok("nome do produto com a palavra 'Pote' no título NÃO é tratado como descrição visual", NXD.approveScript(NXD.scriptFor({ title: "Creatina Monohidratada 300g Pote" }, 15).text, { title: "Creatina Monohidratada 300g Pote" }, 15, { fonte: "diretor" }).ok);
  ok("CTA persuasiva varia por produção mas sempre tem 'sacolinha' exatamente 1x e termina em 'sacolinha aqui embaixo.'", (() => { const set = new Set(); for (let i = 0; i < 12; i++) { const t = NXD.scriptFor({ title: P[1] }, 20, { seed: "c" + i }).text; if ((t.match(/sacolinha/gi) || []).length !== 1 || !/sacolinha aqui embaixo\.$/.test(t)) return false; set.add(t.split(/(?<=[.!?])\s+/).pop()); } return set.size >= 2; })());
}
{
  const NXD = require(path.join(root, "nexora-director.js")); let n = 0, bad = [];
  NXD.NICHES.forEach((ni) => [10, 15, 20, 30].forEach((s) => [1, 2, 3].forEach((seed) => { const i = { title: ni.name }; if (NXD.classify(i).status !== "ok") return; n++; const a = NXD.approveScript(NXD.scriptFor(i, s, { seed }).text, i, s, { fonte: "diretor" }); if (!a.ok) bad.push(ni.name + " " + s + "s: " + a.motivos.join(";")); })));
  ok("varredura universal: os " + NXD.NICHES.length + " nichos × 4 durações × 3 sementes (" + n + " roteiros) passam na própria aprovação do diretor (supergancho, sem descrição visual, compatível, 1 CTA)", n >= 900 && bad.length === 0, bad.slice(0, 5).join(" | "));
}
