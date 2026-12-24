section("UGC superprodução — visual modular, 10 arquétipos, Risco Zero, voz sem respiros, pós-produção FFmpeg e Quality Lock (0 custo, 0 chamadas pagas)");
{
  const UG = require(path.join(root, "nexora-ugc.js")), cpu = require("child_process"), osu = require("os"), fsu = require("fs");
  const prods = ["Creatina Hardcore Integralmédica", "Calça Jeans Slim", "Fone Bluetooth Pro", "Vela Aromática", "Liquidificador Turbo"], plats = ["tiktok", "shopee", "mercadolivre", "reels", "shorts"];
  const planos = [12, 15].flatMap((s) => prods.map((p) => UG.planoVisual({ title: p }, s)));
  ok("plano visual: 5 cenas (12 s) / 6 clipes (15 s) de 1,5–2,5 s, gancho primeiro, hero em movimento por último, travas universais", planos.every((p) => UG.validarPlanoVisual(p).ok) && planos[0].clipes.length === 5 && planos[5].clipes.length === 6, planos.map((p) => UG.validarPlanoVisual(p).erros.join(",")).join("|"));
  ok("cada clipe é um prompt independente (1 cena por prompt) e a cena 1 exige luz natural UGC e proíbe fundo branco", planos[0].clipes.every((c) => c.independente && c.prompt.length < 2200) && /luz natural/.test(planos[0].clipes[0].prompt) && /ZERO fundo branco/.test(planos[0].clipes[0].prompt));
  ok("cortes secos nos inícios dos clipes (2,5/5,0/7,5/10,0) com whoosh antecipado", JSON.stringify(planos[0].cortes.map((c) => c.tempoS)) === "[2.5,5,7.5,10]" && planos[0].cortes.every((c) => c.whooshInicioS < c.tempoS));
  const falhas = [];
  plats.forEach((pl) => [12, 15].forEach((s) => prods.forEach((p) => UG.todosArquetipos({ title: p }, { plataforma: pl, duracao: s, seed: "t" }).forEach((r) => { if (!r.ok) falhas.push(pl + s + r.arquetipo.chave + ":" + r.riscoZero.achados.join(",")); }))));
  ok("10 arquétipos × 5 plataformas × 12/15 s × 5 produtos: todos cabem na janela de cada cena e passam no Risco Zero", falhas.length === 0, falhas.slice(0, 4).join(" | "));
  ok("os 10 arquétipos existem com chaves únicas", UG.ARQUETIPOS.length === 10 && new Set(UG.ARQUETIPOS.map((a) => a.chave)).size === 10);
  const ctas = {}; plats.forEach((pl) => { ctas[pl] = UG.roteiro({ title: "Fone Bluetooth Pro" }, { plataforma: pl, duracao: 15, seed: "c" }).cta; });
  ok("CTA por plataforma: 'sacolinha' só no TikTok Shop; nenhuma fala 'carrinho', 'link abaixo' ou 'link na bio' (regra fixa do projeto)", /sacolinha/.test(ctas.tiktok) && plats.filter((p) => p !== "tiktok").every((p) => !/sacolinha/i.test(ctas[p])) && plats.every((p) => !/carrinho|link/i.test(ctas[p])), JSON.stringify(ctas));
  const rzCase = ["Só R$ 29,90 hoje", "Cura a diabetes", "Melhor que a Nike", "Oi pessoal, tudo bem?", "Bateria de 5000 mAh", "Toque no carrinho laranja"];
  ok("Risco Zero bloqueia preço, cura/milagre, marca de terceiros, saudação, especificação técnica e carrinho comercial", rzCase.every((t) => !UG.riscoZero(t).ok), rzCase.filter((t) => UG.riscoZero(t).ok).join("|"));
  ok("Risco Zero não bloqueia texto limpo nem a marca que é o próprio nome do produto", UG.riscoZero("Isso resolve na hora, pode confiar.").ok && UG.riscoZero("Adidas Runner resolve na hora", { produto: "Adidas Runner" }).ok);
  ok("gancho nunca é saudação e a cena 1 cabe em 2,5 s", prods.every((p) => { const r = UG.roteiro({ title: p }, { plataforma: "tiktok", duracao: 12, seed: p }); return !/^(oi|ol[aá]|e a[ií])/i.test(r.blocos[0].texto) && r.blocos[0].palavras <= UG.orcamentoPalavras(2.5, r.velocidade); }));
  const v = UG.direcaoVoz({ velocidade: 1.5 }), v2 = UG.direcaoVoz({ velocidade: 1.0 });
  ok("voz: velocidade limitada a 1,12–1,18× e filtro com silenceremove (início e respiros internos)", v.velocidade === 1.18 && v2.velocidade === 1.12 && /silenceremove=start_periods=1/.test(v.filtroFfmpeg) && /silenceremove=stop_periods=-1:stop_duration=0\.08/.test(v.filtroFfmpeg));
  const ass = UG.gerarAss(UG.tempoPalavras("Teste de legenda rápida agora mesmo", 0, 3), "tiktok");
  ok("legenda karaokê (ASS \\k) dentro da zona segura 18%–72,5% e longe da borda direita", /\\k\d+/.test(ass.ass) && ass.zona.y >= 0.18 * 1920 && ass.zona.y <= 0.725 * 1920 && ass.zona.centroX <= 1080 * 0.83);

  const idx = fsu.readFileSync(path.join(root, "index.html"), "utf8");
  ok("integração: index.html carrega nexora-ugc.js depois do diretor; roteiro UGC opt-in (nxUgc), só TikTok/Reels, até 12 s, fora do manifesto esportivo, com Risco Zero + clichês + faixa de caracteres", idx.indexOf("nexora-ugc.js") > idx.indexOf("nexora-director.js") && idx.includes("localStorage.getItem(\"nxUgc\") === \"1\"") && idx.includes("!nxSportSupp && nxUgcPlat && sec <= 12") && idx.includes("ug.ok && ug.texto.length >= rg.min") && idx.includes("clicheHits(ug.texto, prod)"));
  ok("integração: no navegador (sem require) NX_UGC carrega e gera roteiro aprovado", (() => { const vmu = require("vm"), w = {}, c = vmu.createContext({ window: w, console }); ["nexora-director.js", "nexora-ugc.js"].forEach((f) => vmu.runInContext(fsu.readFileSync(path.join(root, f), "utf8"), c)); return !!w.NX_UGC && w.NX_UGC.roteiro({ title: "Fone Bluetooth Pro" }, { plataforma: "reels", duracao: 12, seed: "s" }).ok; })());
  const u12 = UG.roteiro({ title: "Fone Bluetooth Pro" }, { plataforma: "tiktok", duracao: 12, seed: "q" }).texto, rgU = require(path.join(root, "nexora-director.js")).charRange(10);
  ok("integração: roteiro UGC de 12 s cabe na faixa de caracteres de 10 s do projeto (150–200)", u12.length >= rgU.min && u12.length <= rgU.max, u12.length + " chars");
  { // v9.3 — narração UGC: nunca descrever rótulo/ficha técnica nem tom de locutor; regenera antes de exibir; faixa de caracteres
    const DD = require(path.join(root, "nexora-director.js")), ruins = ["Com a inscrição no rótulo, há também informações sobre a composição.", "Conheça a nova creatina de 300 gramas de pura força!", "Conheça o produto.", "Tem 300g e 60 porções por pote."];
    ok("bloqueio no código: 'inscrição', 'informações sobre', 'gramas de', 'conheça', rótulo e medidas em g/mg/ml são detectados (diretor + UGC)", ruins.every((t) => DD.labelHits(t, "").length > 0 && !UG.riscoZero(t).ok && DD.clicheHits(t, "").length > 0), ruins.filter((t) => !(DD.labelHits(t, "").length > 0 && !UG.riscoZero(t).ok)).join("|"));
    ok("approveScript rejeita texto de rótulo/locutor e devolve o roteiro regenerado do diretor (sem os termos)", ruins.slice(0, 2).every((t) => { const r = DD.approveScript(t, { title: "Creatina Hardcore" }, 10, {}); return !r.ok && r.substituido && !DD.labelHits(r.texto, "Creatina Hardcore").length; }));
    const prodsN = ["Creatina Hardcore Integralmédica 300g", "Fone Bluetooth Pro", "Calça Jeans Slim", "Perfume Importado 100ml", "Vela Aromática", "Liquidificador Turbo 1200W", "Ração para Cães 10kg", "Shampoo 400ml"], rzN = [];
    let nN = 0, foraFaixa = 0, rotulo = 0, saud = 0, citem = 0;
    prodsN.forEach((t) => [10, 15, 20, 30].forEach((sec) => { for (let k = 0; k < 20; k++) { const r = DD.scriptFor({ title: t, description: "Peso 300 gramas, tabela nutricional, rótulo vermelho" }, sec, { seed: "n" + k }), rg = DD.charRange(sec); nN++; if (r.text.length < rg.min || r.text.length > rg.max) foraFaixa++; if (DD.labelHits(r.text, t).length || DD.clicheHits(r.text, t).length) rotulo++; if (/^s*(oi|ol[aá])/i.test(r.text)) saud++; if (DD.claimIssues(r.text).length || DD.cartIssue(r.text, t)) citem++; } }));
    ok("gerador do diretor (" + nN + " roteiros: 8 produtos × 10/15/20/30 s × 20 sementes, mesmo com ficha/rótulo na descrição): 0 termos de rótulo/clichê, 0 saudações, 0 alegações/carrinho e 100% dentro da faixa de caracteres", rotulo === 0 && saud === 0 && citem === 0 && foraFaixa === 0, { rotulo, saud, citem, foraFaixa, nN });
    const u10 = prodsN.map((t) => UG.roteiro({ title: t }, { plataforma: "tiktok", duracao: 10, seed: "u" })), r10 = DD.charRange(10);
    ok("roteiro UGC 10 s: ok no Risco Zero, sem rótulo/clichê e dentro da faixa de caracteres do projeto (150–200)", u10.every((r) => r.ok && r.texto.length >= r10.min && r.texto.length <= r10.max && !DD.labelHits(r.texto, r.produto).length && !DD.clicheHits(r.texto, r.produto).length), u10.filter((r) => !r.ok).map((r) => r.riscoZero.achados.join(",")).join("|"));
    ok("o gancho UGC abre na dor/curiosidade: primeira frase nunca começa com saudação, 'conheça' ou descrição de rótulo", prodsN.every((t) => { const h = DD.scriptFor({ title: t, description: "x" }, 10, { seed: "h" }).text.split(/[.!?]/)[0]; return !/^(oi|ol[aá]|conhe[çc]a)/i.test(h) && !DD.labelHits(h, t).length; }));
  }
  const dir = fsu.mkdtempSync(path.join(osu.tmpdir(), "nxugc-")), sh = (a) => cpu.spawnSync("ffmpeg", ["-v", "error", "-y", ...a]), T = path.join(root, "tools", "montar-ugc.cjs"), alvo = [2.5, 2.5, 2.5, 2.5, 2.0], cl = [];
  alvo.forEach((d, i) => { const f = path.join(dir, "c" + i + ".mp4"); sh(["-f", "lavfi", "-i", "testsrc2=s=540x960:r=24:d=3", "-vf", "hue=h=" + i * 60, "-c:v", "libx264", "-pix_fmt", "yuv420p", f]); cl.push(f); });
  const voz = path.join(dir, "voz.wav"); sh(["-f", "lavfi", "-i", "aevalsrc=0.5*sin(2*PI*500*t)*gt(sin(2*PI*0.9*t)\\,-0.2):d=8:s=48000", voz]);
  const rotJ = path.join(dir, "rot.json"), rr = cpu.spawnSync(process.execPath, [T, "roteiro", "Fone Bluetooth Pro", "--plataforma", "tiktok", "--duracao", "12", "--seed", "z"], { encoding: "utf8" });
  fsu.writeFileSync(rotJ, rr.stdout); let rot = null; try { rot = JSON.parse(rr.stdout); } catch (e) {}
  ok("CLI roteiro: JSON válido, aprovado no Risco Zero, 5 cenas cronometradas", rr.status === 0 && rot && rot.ok && rot.blocos.length === 5);
  const out = path.join(dir, "final.mp4"), mus = path.join(root, "tracks", "fitness-01.mp3"), mr = cpu.spawnSync(process.execPath, [T, "montar", "--clips", ...cl, "--voz", voz, "--musica", mus, "--roteiro", rotJ, "--saida", out], { encoding: "utf8" });
  let g = null; try { g = JSON.parse(mr.stdout); } catch (e) {}
  ok("montagem real: clipes → MP4 1080×1920 de 12,0 s com voz, trilha com ducking, whoosh e karaokê; gate técnico libera", g && g.liberado === true && ["resolucao_1080x1920_9:16", "sincronia_audio_video", "camadas_trilha_voz_whoosh", "whoosh_nos_cortes", "sem_quadro_congelado_no_encerramento", "legenda_na_zona_segura"].every((id) => g.achados.find((a) => a.id === id && a.ok)), mr.stderr + (g ? g.criticos.join(",") + JSON.stringify(g.achados.filter((a) => !a.ok)) : mr.stdout.slice(0, 200)));
  ok("Quality Lock NÃO marca concluído sem a matriz ≥ 9,5 com todos os critérios (status pendente, saída 3)", g && g.concluido === false && g.status === "liberado_tecnico_matriz_pendente" && mr.status === 3 && g.matriz.naoAvaliados.includes("fidelidade"));
  const aval = path.join(dir, "ev.json"); fsu.writeFileSync(aval, JSON.stringify({ criterios: { fidelidade: 1, direcao: 1, fotografia: 1, movimento: 1, realismo: 1, originalidade: 1, hero: 1, cortes: 1, som: 1, narracao: 1, gancho_cta: 1, tecnica: 1 }, revisaoHumana: { aprovada: true, revisor: "teste-sintetico" } }));
  const gc = cpu.spawnSync(process.execPath, [T, "gate", out, "--avaliacao", aval, "--json"], { encoding: "utf8" }); let gj = null; try { gj = JSON.parse(gc.stdout); } catch (e) {}
  ok("com evidências completas ≥ 9,5 o gate marca 'concluido' (saída 0) — evidência sintética só no teste", gj && gj.concluido === true && gc.status === 0 && gj.matriz.nota10 >= 9.5);
  const chkG = (f) => { const x = cpu.spawnSync(process.execPath, [T, "gate", f, "--json"], { encoding: "utf8" }); let j = null; try { j = JSON.parse(x.stdout); } catch (e) {} return { code: x.status, j: j || { criticos: ["json_invalido"] } }; };
  const man = (f) => fsu.copyFileSync(out + ".nx.json", f + ".nx.json");
  const hz = path.join(dir, "h.mp4"); sh(["-i", out, "-vf", "scale=1280:720", "-c:a", "copy", hz]); man(hz); ok("gate BLOQUEIA vídeo fora de 1080×1920", chkG(hz).j.criticos.includes("resolucao_1080x1920_9:16"));
  // Use contagem explícita de frames + timestamps recalculados: tpad stop_duration após trim
  // pode encurtar/dropar os frames clonados no FFmpeg 7. Não aceitar fixture fora de 12 s.
  const frz = path.join(dir, "frz.mp4"), fr = sh(["-i", out, "-vf", "trim=end_frame=306,tpad=stop_mode=clone:stop=54,setpts=N/(30*TB)", "-r", "30", "-c:a", "copy", "-t", "12", frz]); man(frz);
  const frGate = chkG(frz), frFreeze = frGate.j.congelamentos, frSync = frGate.j.achados && frGate.j.achados.find(a => a.id === "sincronia_audio_video");
  ok("fixture de congelamento: 360 quadros/12 s e áudio sincronizado", fr.status === 0 && frFreeze && frFreeze.quadros === 360 && frSync && frSync.ok, JSON.stringify(frGate.j.criticos));
  ok("gate BLOQUEIA quadro congelado no encerramento", frGate.j.criticos.includes("sem_quadro_congelado_no_encerramento") && frGate.j.criticos.includes("sem_quadros_congelados") && frFreeze.intervalos.some(i => i.ateUltimoQuadro && i.duracaoS > 1.5), JSON.stringify(frGate.j.criticos));
  const mute = path.join(dir, "m.mp4"); sh(["-i", out, "-an", "-c:v", "copy", mute]); man(mute); ok("gate BLOQUEIA vídeo sem áudio", chkG(mute).j.criticos.includes("faixa_de_audio"));
  const nw = path.join(dir, "nw.mp4"); sh(["-i", out, "-f", "lavfi", "-i", "sine=f=300:d=12", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", nw]); man(nw); ok("gate BLOQUEIA áudio sem whoosh nos cortes", chkG(nw).j.criticos.includes("whoosh_nos_cortes"), JSON.stringify(chkG(nw).j.criticos));
  const sm = path.join(dir, "sm.mp4"); fsu.copyFileSync(out, sm); ok("gate BLOQUEIA MP4 sem manifesto da montagem", chkG(sm).j.criticos.includes("manifesto_da_montagem"));
  const mf = JSON.parse(fsu.readFileSync(out + ".nx.json", "utf8"));
  ok("voz sem respiros: fala de 8 s com pausas ficou mais curta (aceleração + silenceremove) e cabe no vídeo de 12,0 s", mf.vozS < 7.2 && mf.duracaoS === 12 && mf.camadas.silenceremove, "vozS=" + mf.vozS);
  fsu.rmSync(dir, { recursive: true, force: true });
}
