/* NEXORA — TESTE DE NARRAÇÃO + LEGENDAS (10 s) reaproveitando o vídeo base já gerado. Colar no CONSOLE do app logado (https://<seu-site>/).
 * Não gera vídeo novo (o vídeo base é baixado de /api/hidden-video?id=…&download=1). Custo: 1 síntese de voz (submit_tts, créditos do app) + 1 transcrição Whisper (0 crédito).
 * Ele PEDE confirmação antes de gastar: nada é pago ao colar o script sem aceitar o confirm(). Resultado: baixa o MP4 final (nome nexora-narrado-<id>.mp4/.webm) e imprime o relatório. */
(async () => {
  const ID = "0a5c1edf-2bd3-4793-a603-de6576110128";
  const TITULO = (prompt("Título REAL do produto deste vídeo (define nicho, voz e roteiro):", "") || "").trim(); /* sem título o script para: não adivinha o produto */
  if (TITULO.length < 3) return console.error("Título obrigatório (mín. 3 caracteres) — nada foi cobrado.");
  const SEC = 10, say = (...a) => console.log("[narração10s]", ...a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tk = Object.keys(localStorage).find((k) => k.includes("auth-token")); let bearer = ""; try { bearer = JSON.parse(localStorage.getItem(tk)).access_token || ""; } catch (_) { /* sem login */ }
  if (!bearer) return console.error("Faça login no app antes de colar o script.");
  const H = (paid) => Object.assign({ "Content-Type": "application/json", Authorization: "Bearer " + bearer }, paid ? { "x-nx-intent": "user" } : {});
  const post = async (url, body, paid) => { const r = await fetch(url, { method: "POST", headers: H(paid), body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(url + " → " + (j.error || r.status) + (j.message ? ": " + j.message : "")); return j; };
  const poll = async (q) => { for (let i = 0; i < 60; i++) { const j = await post("/api/generate", { task: "poll", statusUrl: q.statusUrl, responseUrl: q.responseUrl }, false); if (/COMPLETED/i.test(j.status || "")) return j; if (/FAILED|ERROR/i.test(j.status || "")) throw new Error("poll: " + j.status); await sleep(2500); } throw new Error("poll: tempo esgotado"); };

  /* 1) plano GRATUITO: roteiro 145–162 caracteres (≈ 8,5–9,2 s), voz por nicho, cortes do plano, CTA da sacolinha */
  const plan = await post("/api/hidden-narration", { title: TITULO, durationSec: SEC }, false);
  say("roteiro (" + plan.script.chars + " car., ≈" + plan.script.estSeconds + " s):", plan.script.text, "| voz:", plan.voice.voiceId, plan.voice.speed);
  if (!confirm("Vai gastar 1 síntese de voz (créditos do app). Roteiro:\n\n" + plan.script.text + "\n\nContinuar?")) return say("cancelado — nada foi cobrado.");

  /* 2) voz (paga, ação existente) + palavras (Whisper, 0 crédito) */
  /* a rota aceita "task" e "action" (rawAction = action||mode||task); o x-nx-intent segue só no submit_tts. Fallback de motor de voz como no app: engineIndex 0 (ElevenLabs) → 1 → 2 → 3 */
  /* trava v8.5.3 (index.html): código colado no console NÃO gera gesto confiável na página, então a trava bloquearia mesmo após o confirm(). Usa-se a API oficial NX_PAID.explicit(), que o projeto reserva
     "SOMENTE após confirmação explícita (confirm com custo)": aqui, DEPOIS do confirm() acima ser aceito, abre uma lease de 5 min só para esta síntese e a fecha em seguida (finally). Sem confirm aceito, nunca chega aqui. */
  if (!window.NX_PAID || typeof window.NX_PAID.explicit !== "function") throw new Error("trava NX_PAID não encontrada: recarregue o app (versão atual) antes de colar o script — nada foi cobrado.");
  let voiceUrl = null, lastErr = "";
  window.NX_PAID.explicit(5);
  try {
  for (let eng = 0; eng < 4 && !voiceUrl; eng++) {
    try { const q = await post("/api/generate", { task: "submit_tts", engineIndex: eng, text: plan.script.text, voiceId: plan.ttsRequest.voiceId, gender: plan.ttsRequest.gender, speed: plan.ttsRequest.speed }, true), v = await poll(q); voiceUrl = v.audioUrl || v.audio_url || null; if (!voiceUrl) lastErr = "sem áudio (motor " + eng + ")"; else say("voz pronta (motor " + eng + ")"); }
    catch (e) { lastErr = e.message || String(e); say("motor de voz " + eng + " falhou:", lastErr); if (/412|PAID_NOT_AUTHORIZED|402|credit|crédit|403/i.test(lastErr)) break; /* autorização/créditos: não insistir em outros motores */ }
  }
  } finally { window.NX_PAID.end(); }
  if (!voiceUrl) throw new Error("voz não gerada: " + lastErr);
  const qw = await post("/api/generate", { task: "transcribe_words", audioUrl: voiceUrl }, false), rw = await poll(qw), words = (rw.result && rw.result.chunks) || rw.chunks;
  if (!words || !words.length) throw new Error("Whisper sem palavras");

  /* 3) vídeo base já existente + trilha local CC0 + montagem (ritmo colado, CTA nos 2 s finais, ducking só da trilha, whoosh intacto, legendas 46 px com destaque amarelo) */
  const vr = await fetch("/api/hidden-video?id=" + ID + "&download=1", { headers: H(false) });
  if (!vr.ok) { const e = await vr.json().catch(() => ({})); throw new Error("vídeo base indisponível (HTTP " + vr.status + (e.code ? " " + e.code : "") + "): a rota só entrega jobs do usuário logado — entre com a conta que gerou o ID " + ID); }
  const vb = await vr.blob(); if (!vb.size) throw new Error("vídeo base vazio");
  const load = (src) => new Promise((res, rej) => { const e = document.createElement("script"); e.src = src + "?v=" + Date.now(); e.onload = res; e.onerror = () => rej(new Error("não carregou " + src)); document.head.appendChild(e); });
  await load("/hidden-narration-engine.js"); await load("/hidden-compose.js"); const N = window.NX_HV_NARR;
  const cat = await (await fetch("/tracks/catalog.json")).json().catch(() => null), track = cat ? N.pickTrack(cat, plan.script.group || "generic", ID, SEC) : null;
  const out = await window.NX_HV_COMPOSE.compose({ videoBlob: vb, voiceUrl, words, sec: SEC, track, cutTimes: plan.cutTimes, onStatus: (s) => say(s) });
  console.table(out.report); say("CTA nos 2 s finais:", out.report.ctaInLast2s, "| fala:", out.report.speechSec, "s | trilha:", out.report.track);
  const a = document.createElement("a"); a.href = URL.createObjectURL(out.blob); a.download = "nexora-narrado-" + ID.slice(0, 8) + (/mp4/.test(out.mime) ? ".mp4" : ".webm"); a.click();
  say("pronto — o arquivo foi baixado. Valide no MP4 (tools/audit-audio.cjs) e confira legenda/destaque no vídeo.");
})().catch((e) => console.error("[narração10s] FALHOU:", e.message || e));
