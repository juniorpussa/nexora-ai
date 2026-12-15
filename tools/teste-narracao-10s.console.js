/* NEXORA — TESTE DE NARRAÇÃO AIDA + LEGENDAS TikTok Shop (10 s) reaproveitando o vídeo base já gerado. Colar no CONSOLE do app logado (https://<seu-site>/).
 * Não gera vídeo novo (o vídeo base é baixado de /api/hidden-video?id=…&download=1). Custo: 1 síntese de voz por tentativa (submit_tts, créditos do app; até 3 tentativas, CADA UMA com confirm()) + transcrição Whisper (0 crédito).
 * Perfil "aida" (N01–N50, meta ~173 caracteres em 10 s) e legendas 1080×1920 (Montserrat Bold 44 px, #FFFFFF/#FFD700, contorno 4 px, caixa 660×180 em Y 1200–1380, máx. 2 linhas de ≤ 4 palavras).
 * v11.3: LEITURA AUTOMÁTICA do produto na página (nome, texto capturado do link/prints, preço/desconto/cupom/frete quando constarem; prompt só como fallback do título); 10 gatilhos curtos de 20–28 palavras (~8,5–9,2 s) sem enchimento genérico — valores/cupom/frete SÓ com dado real; aceita voz de 6,5–10,5 s direto; trilha base −1 dB; legenda 36 px (mesma posição; whoosh só nos cortes).
 * v11.2: SEM aborto por timing — voz válida (6,5–10,5 s, CTA completa na transcrição, ex.: 8,69 s/8,92 s) é aceita direto com ajuste fino relaxado e vai para a montagem com legendas sincronizadas ao áudio real (sem rewrite_longer por décimos abaixo de 9 s); após 3 tentativas escolhe a mais próxima de 9,0 s. Trilha base −2 dB; whoosh só nos cortes; legenda 38 px (mesma posição).
 * v11.1: CAUSA RAIZ do "biblioteca de vozes/nichos indisponível"/SCRIPT_REJECTED no Cloudflare = require(m) com variável no motor persuasivo (o esbuild não empacota; o motor AIDA virava null no Worker). Agora require literal + fallback para o AIDA padrão se o motor persuasivo falhar. Trilha base −3 dB (ducking −3 dB), whoosh −4 dB só nos cortes, legenda 40 px (posição inalterada).
 * v11.0: MOTOR INDEPENDENTE de narração persuasiva de 10 s (hidden-persuasion-10s.js; 10 padrões: oportunidade, cético, dor, antes/depois, segredo, review, FOMO, comparativo, rotina/presente, teste) — abre no meio da ação, foca benefício, fecha em "Clica na sacolinha!" — + SINCRONIA dos blocos de legenda com o áudio real (CTA visível até o fim). Trilha −4 dB, fonte 40 px (mesma posição).
 * v10.8: roteiro de 10 s com GANCHO agressivo nos 2 primeiros segundos (ex.: "Para de rolar agora! Olha o que achei!"), ritmo curto, concordância de gênero (essa creatina) e CTA FIXA "Clica na sacolinha!" no fim; trilha mais alta (base −5 dB, ducking −3 dB), whoosh −4 dB só nos cortes, fonte 44 px (posição inalterada).
 * TTS a 1,2 (teto do ElevenLabs) e pausas entre frases aparadas para ≤ 250 ms (só silêncio). A reescrita usa a velocidade medida (fala + pausas) para fechar 9,0–9,7 s em ≤ 2 tentativas; a velocidade medida fica em localStorage (nxAidaCps10) e calibra a 1ª tentativa seguinte.
 * Mira ~9,15 s (margem antes do teto 9,7 s). Voz medida entre 9,0 e 9,95 s que estoure o teto NÃO aborta: ajuste fino (aparar pausas para 120 ms; se preciso andamento ≤ 4%, sem cortar palavras). Abaixo de 9,0 s ou acima de 9,95 s reescreve.
 * v10.6: reescrita pela velocidade REAL média de todas as tentativas (a voz oscila ±15% entre sínteses) → ~9,15 s sem saltos; se as 3 tentativas não fecharem 9,0–9,7 s, NÃO aborta: monta a de voz mais próxima de 9,15 s entre 6,0 e 11,5 s com ajuste fino relaxado (andamento 0,93–1,07/aparo de pausas; voz curta aceita com aviso) e SÓ se a CTA final estiver completa na transcrição.
 * v10.7: trilha audível (−8 dB, ducking −5 dB), whoosh só nos cortes (≥ 0,85 s entre si), legendas 48 px abaixo do produto (Y 1200–1380) em blocos de 2–4 palavras/linha sem palavra solta, CTA curta e forte (≤ 36 car.), meta −1,5% quando a voz passa de ~10,5 s.
 * v10.9: fallback relaxado LARGO — aceita tentativas de voz entre 6,0 e 11,5 s e monta a mais próxima de 9,15 s: voz curta ganha silêncio extra entre frases (≤ 0,5 s cada) e andamento ≥ 0,93; voz longa aparo de pausas até 0,08 s e andamento ≤ 1,12; palavras/ordem intactas, CTA completa obrigatória. Voz muito longa (> ~10,8 s após aparo) não cabe sem passar de 9,7 s e segue reprovada.
 * Mede a voz REAL (ASR): início ≤ 0,3 s, fim ≤ 9,7 s, janela 9–9,7 s, sem cortar palavras; se não couber, reescreve (rewriteForTiming) e pede NOVA confirmação para sintetizar de novo. */
(async () => {
  const ID = "0a5c1edf-2bd3-4793-a603-de6576110128";
  /* v11.3 — LEITURA AUTOMÁTICA dos dados do produto já carregados na página do NEXORA (nome, texto/descrição/especificações capturados do link/prints do TikTok Shop, preço/desconto/cupom/frete quando constarem nesse texto). prompt() só como FALLBACK se o título não existir. A "Descrição Visual" (productDetailHint) NÃO entra: é só da embalagem e nunca vai ao texto de venda. */
  const val = (id) => { try { return String((document.getElementById(id) || {}).value || "").trim(); } catch (_) { return ""; } };
  const ctx = window.NX_PAGE_CTX || {}, specs = (window.NX_PRODUCT_SPECS && window.NX_PRODUCT_SPECS.specsSummary) || "";
  let TITULO = (val("inlineProductName") || window.NX_CAPTURE_NAME || ctx.t || "").trim();
  const DESC = [ctx.d, ctx.s, specs].map((x) => String(x || "").trim()).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(" ").slice(0, 1100), LINK = val("nxLinkInput");
  const allTxt = [TITULO, DESC].join(" "), pm = /R\$\s?(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/.exec(allTxt), dm = /(\d{1,2})\s?%\s?(?:off|de desconto|desconto)/i.exec(allTxt);
  const listing = { price: pm ? "R$ " + pm[1] : "", discount: dm ? dm[1] + "%" : "", cupom: /cupom/i.test(allTxt), frete: /frete gr[aá]tis/i.test(allTxt) };
  if (TITULO.length < 3) TITULO = (prompt("Não achei o produto na página. Título REAL do produto (fallback):", "") || "").trim();
  if (TITULO.length < 3) return console.error("Título obrigatório (mín. 3 caracteres) — nada foi cobrado.");
  // O utilitário legado só recebe os fatos explicitamente confirmados do mesmo produto.
  const reviewed=window.NX_REVIEWED_COPY;
  const facts=reviewed?.title===TITULO && reviewed.confirmed===true ? reviewed.facts : {diferenciais:[],beneficios:[]};
  console.log("[narração10s] dados lidos da página:", JSON.stringify({ titulo: TITULO, link: LINK || "(sem link)", descricaoChars: DESC.length, preco: listing.price || "—", desconto: listing.discount || "—", cupom: listing.cupom, frete: listing.frete }));
  const SEC = 10, say = (...a) => console.log("[narração10s]", ...a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tk = Object.keys(localStorage).find((k) => k.includes("auth-token")); let bearer = ""; try { bearer = JSON.parse(localStorage.getItem(tk)).access_token || ""; } catch (_) { /* sem login */ }
  if (!bearer) return console.error("Faça login no app antes de colar o script.");
  const H = (paid) => Object.assign({ "Content-Type": "application/json", Authorization: "Bearer " + bearer }, paid ? { "x-nx-intent": "user" } : {});
  const post = async (url, body, paid) => { const r = await fetch(url, { method: "POST", headers: H(paid), body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(url + " → " + (j.error || r.status) + (j.message ? ": " + j.message : "") + (j.issues ? " | " + j.issues.join("; ") : "")); return j; };
  const poll = async (q) => { for (let i = 0; i < 60; i++) { const j = await post("/api/generate", { task: "poll", statusUrl: q.statusUrl, responseUrl: q.responseUrl }, false); if (/COMPLETED/i.test(j.status || "")) return j; if (/FAILED|ERROR/i.test(j.status || "")) throw new Error("poll: " + j.status); await sleep(2500); } throw new Error("poll: tempo esgotado"); };
  const load = (src) => new Promise((res, rej) => { const e = document.createElement("script"); e.src = src + "?v=" + Date.now(); e.onload = res; e.onerror = () => rej(new Error("não carregou " + src)); document.head.appendChild(e); });
  if (!window.NX_PAID || typeof window.NX_PAID.explicit !== "function") throw new Error("trava NX_PAID não encontrada: recarregue o app (versão atual) antes de colar o script — nada foi cobrado.");
  /* módulos em escopo isolado (IIFE): recarregar com ?v=... não redeclara nada. Confere os globais ANTES de usar (erro claro em vez de "undefined"). */
  for (const f of ["/hidden-aida-library.js", "/hidden-aida-engine.js", "/hidden-narration-engine.js", "/hidden-persuasion-10s.js", "/hidden-compose.js"]) await load(f);
  const N = window.NX_HV_NARR;
  if (!N || typeof N.finalizeNarration !== "function") throw new Error("NX_HV_NARR.finalizeNarration indisponível: hidden-narration-engine.js não carregou (recarregue a página e cole de novo) — nada foi cobrado.");
  if (!window.NX_HV_P10 || typeof window.NX_HV_P10.syncFin !== "function") throw new Error("motor persuasivo (NX_HV_P10) indisponível — nada foi cobrado.");
  if (!window.NX_HV_AIDA || !window.NX_AIDA_LIB) throw new Error("motor AIDA (NX_HV_AIDA/NX_AIDA_LIB) indisponível — nada foi cobrado.");
  if (!window.NX_HV_COMPOSE || typeof window.NX_HV_COMPOSE.compose !== "function") throw new Error("NX_HV_COMPOSE.compose indisponível: hidden-compose.js não carregou — nada foi cobrado.");

  const CAL = Number(localStorage.getItem("nxAidaCps10")) || 0;
  let plan = null, prev = null, voiceUrl = null, words = null, fin = null; const hist = [], tries = []; let usedRelaxed = false; /* hist: medições reais de TODAS as tentativas (a velocidade da mesma voz oscila ±15% entre sínteses; a reescrita usa a média ponderada) */
  for (let attempt = 1; attempt <= 3; attempt++) {
    /* 1) plano GRATUITO (perfil AIDA): roteiro, voz por nicho, CTA da biblioteca, cortes do plano */
    const body = { title: TITULO, durationSec: SEC, profile: "aida", engine: "p10", facts, description: DESC, specs: DESC, listing, seed: ID };
    if (attempt === 1 && CAL >= 8) body.calibCps = CAL; /* velocidade REAL (car./s, com pausas) medida na última execução: a 1ª tentativa já nasce calibrada, nunca acima de ~173 caracteres */
    if (prev) { body.rewrite = { chars: prev.script.chars, templateId: prev.aida.templateId, attempt: attempt - 1 }; const lm = hist[hist.length - 1]; body.measured = { voiceSec: lm.voiceSec, pauseSec: lm.pauseSec, pauseCount: lm.pauseCount, fails: fin.timing.fails || [], history: hist.slice(0, -1).reverse() }; }
    plan = await post("/api/hidden-narration", body, false); prev = plan;
    say("tentativa " + attempt + " — roteiro (" + plan.script.chars + " car., meta ~173; " + plan.aida.templateId + "/" + plan.aida.ctaId + (plan.aida.neutral ? ", NEUTRO" : "") + "):", plan.script.text, "| voz:", plan.voice.voiceId, plan.aida.voiceProfile.id);
    if (!confirm("Tentativa " + attempt + "/3 — vai gastar 1 síntese de voz (créditos do app). Roteiro:\n\n" + plan.script.text + "\n\nContinuar?")) return say("cancelado — nada foi cobrado.");
    /* 2) voz (paga) — a trava v8.5.3 não vê gesto do console: abre lease de 5 min só APÓS o confirm aceito e fecha no finally */
    voiceUrl = null; let lastErr = ""; window.NX_PAID.explicit(5);
    try {
      for (let eng = 0; eng < 4 && !voiceUrl; eng++) {
        try { const q = await post("/api/generate", { task: "submit_tts", engineIndex: eng, text: plan.script.text, voiceId: plan.ttsRequest.voiceId, gender: plan.ttsRequest.gender, speed: plan.ttsRequest.speed }, true), v = await poll(q); voiceUrl = v.audioUrl || v.audio_url || null; if (!voiceUrl) lastErr = "sem áudio (motor " + eng + ")"; else say("voz pronta (motor " + eng + ")"); }
        catch (e) { lastErr = e.message || String(e); say("motor de voz " + eng + " falhou:", lastErr); if (/412|PAID_NOT_AUTHORIZED|402|credit|crédit|403/i.test(lastErr)) break; }
      }
    } finally { window.NX_PAID.end(); }
    if (!voiceUrl) throw new Error("voz não gerada: " + lastErr);
    const qw = await post("/api/generate", { task: "transcribe_words", audioUrl: voiceUrl }, false), rw = await poll(qw); words = (rw.result && rw.result.chunks) || rw.chunks;
    if (!words || !words.length) throw new Error("Whisper sem palavras");
    /* 3) medição REAL (ASR): início ≤ 0,3 s, fim ≤ 9,7 s, janela de voz 9–9,7 s — sem cortar palavras nem acelerar */
    fin = N.finalizeNarration(words, SEC, { cutTimes: plan.cutTimes, profile: "aida", cta: plan.cta });
    if (fin.fineAdjust) say("ajuste fino:", JSON.stringify(fin.fineAdjust)); console.table({ voiceBrutaSec: fin.timing.rawVoiceSec, voiceSec: fin.timing.voiceSec, startSec: fin.timing.startSec, endSec: fin.timing.endSec, tailSec: fin.timing.tailSec, wpm: fin.timing.wpm, ok: fin.timing.ok });
    try { localStorage.setItem("nxAidaCps10", String(Number((plan.script.chars / (fin.timing.rawVoiceSec || fin.timing.voiceSec)).toFixed(2)))); } catch (_) { /* sem storage */ }
    hist.push({ chars: plan.script.chars, voiceSec: fin.timing.rawVoiceSec || fin.timing.voiceSec, pauseSec: fin.timing.pauseSec || 0, pauseCount: fin.timing.pauseCount || 0 }); tries.push({ plan, voiceUrl, words, fin });
    if (fin.timing.ok) break;
    /* v11.2: voz JÁ VÁLIDA (6,5–10,5 s, CTA completa na transcrição) NÃO reescreve por décimos abaixo de 9 s: aceita direto com ajuste fino relaxado e segue para a montagem; só reescreve se a voz estiver fora de 6,5–10,5 s */
    { const rl = N.finalizeNarration(words, SEC, { cutTimes: plan.cutTimes, profile: "aida", cta: plan.cta, relaxed: true }), rv = rl.timing.rawVoiceSec || rl.timing.voiceSec; if (rl.timing.ok && rl.ctaComplete && rv >= 6.5 && rv <= 10.5) { fin = rl; usedRelaxed = true; say("voz válida " + rv.toFixed(2) + " s com CTA completa — aceita (ajuste fino relaxado), sem nova síntese:", JSON.stringify(rl.fineAdjust)); break; } }
    say("timing reprovado:", (fin.timing.fails || []).join("; "), "→ ação:", fin.timing.action);
  }
  /* sem aprovação estrita em 3 tentativas: NÃO aborta — escolhe a tentativa mais próxima de 9,0 s cuja voz esteja em 6,5–10,5 s e monta com ajuste fino RELAXADO (andamento ≤ 7% / aparo de pausas; voz curta aceita com aviso) */
  if (!fin.timing.ok) {
    const cand = tries.map((t) => ({ t, r: N.finalizeNarration(t.words, SEC, { cutTimes: t.plan.cutTimes, profile: "aida", cta: t.plan.cta, relaxed: true }) })).filter((x) => x.r.timing.ok && x.r.ctaComplete).sort((a, b) => Math.abs((a.r.timing.rawVoiceSec || a.r.timing.voiceSec) - 9.0) - Math.abs((b.r.timing.rawVoiceSec || b.r.timing.voiceSec) - 9.0));
    if (!cand.length) throw new Error("FAILED_TIMING: nenhuma das " + tries.length + " tentativas ficou em 6,5–10,5 s com a CTA final completa (voz medida: " + hist.map((h) => h.voiceSec.toFixed(2)).join(" / ") + " s) — revisão humana (nenhum vídeo montado)");
    usedRelaxed = true; const pick = cand[0]; plan = pick.t.plan; voiceUrl = pick.t.voiceUrl; words = pick.t.words; fin = pick.r;
    say("AJUSTE FINO RELAXADO aplicado na tentativa de voz " + (fin.timing.rawVoiceSec || fin.timing.voiceSec) + " s:", JSON.stringify(fin.fineAdjust), fin.timing.relaxed ? "| AVISO: voz abaixo de 9,0 s — vídeo montado com cauda em silêncio" : "");
  }

  /* 4) vídeo base já existente + trilha local CC0 + montagem (ducking só da trilha, whoosh intacto, legendas TikTok Shop com destaque #FFD700) */
  const vr = await fetch("/api/hidden-video?id=" + ID + "&download=1", { headers: H(false) });
  if (!vr.ok) { const e = await vr.json().catch(() => ({})); throw new Error("vídeo base indisponível (HTTP " + vr.status + (e.code ? " " + e.code : "") + "): a rota só entrega jobs do usuário logado — entre com a conta que gerou o ID " + ID); }
  const vb = await vr.blob(); if (!vb.size) throw new Error("vídeo base vazio");
  const cat = await (await fetch("/tracks/catalog.json")).json().catch(() => null), track = cat ? N.pickTrack(cat, plan.script.group || "generic", ID, SEC) : null;
  const out = await window.NX_HV_COMPOSE.compose({ videoBlob: vb, voiceUrl, words, sec: SEC, track, cutTimes: plan.cutTimes, profile: "aida", cta: plan.cta, relaxed: usedRelaxed, sync: true, onStatus: (s) => say(s) });
  console.table(out.report); say("CTA nos 2 s finais:", out.report.ctaInLast2s, "| fala:", out.report.speechSec, "s | trilha:", out.report.track, "| QA heurístico:", plan.aida.qa.score, plan.aida.qa.band, "| publicação:", plan.aida.publish.ready ? "âncora ok" : plan.aida.publish.reason);
  const a = document.createElement("a"); a.href = URL.createObjectURL(out.blob); a.download = "nexora-narrado-" + ID.slice(0, 8) + (/mp4/.test(out.mime) ? ".mp4" : ".webm"); a.click();
  say("pronto — o arquivo foi baixado. Valide no MP4 (tools/audit-audio.cjs) e confira legenda/destaque no vídeo e em celular real com a âncora de compra ativa.");
})().catch((e) => console.error("[narração10s] FALHOU:", e.message || e));
