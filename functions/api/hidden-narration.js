// NEXORA.AI — plano de NARRAÇÃO PT-BR + LEGENDAS do vídeo base (hidden-narration-engine.js). POST /api/hidden-narration
// GRATUITO e PURO: não chama fornecedor, não debita créditos, não grava nada. Exige login (Bearer). Devolve o roteiro (conversão agressiva, sem "oi", CTA da sacolinha),
// a voz (masculina/feminina por nicho, ids do catálogo de 60 vozes) e o corpo do submit_tts JÁ EXISTENTE em /api/generate — a síntese (paga) e a transcrição ficam no fluxo atual, com x-nx-intent: user.
import commercial132 from "../../persuasion-132.cjs";
import narr from "../../hidden-narration-engine.js";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization, x-nx-intent" };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS } });
export async function onRequestOptions() { return new Response(null, { status: 204, headers: CORS }); }

async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } });
  if (!r.ok) return null; const u = await r.json().catch(() => null); return u && u.id ? u : null;
}

export async function onRequestPost({ request, env }) {
  const user = await authUser(env, request).catch(() => undefined); if (user === undefined) return json({ok:false,error:"AUTH_UNAVAILABLE"},503); if (!user) return json({ ok: false, error: "UNAUTHORIZED" }, 401);
  let b; try { b = await request.json(); } catch (_) { return json({ ok: false, error: "BAD_JSON" }, 400); }
  const sec = Number(b && b.durationSec); if (!narr.CHARS[sec]) return json({ ok: false, error: "NARRATION_DURATION", message: "Use 10, 15, 20 ou 30 s." }, 400);
  const title = String((b && b.title) || "").trim().slice(0, 200); if (title.length < 3) return json({ ok: false, error: "TITLE_REQUIRED" }, 400);
  if (b.engine === "v13.2") {
    const plan= commercial132.plan(b);
    console.info("[NEXORA]", {version:plan.version,stage:"script",status:plan.status});
    return json(plan,plan.ok?200:422);
  }
  if (b.engine && !["v13","p10","aida","legacy"].includes(b.engine)) return json({ok:false,error:"UNKNOWN_ENGINE"},400);
  const input = { title, description: String((b && b.description) || "").slice(0, 1200), category: String((b && b.category) || "").slice(0, 120) };
  /* v11.3 — dados do anúncio lidos pela página (título/descrição/especificações/preço/desconto/cupom/frete): só alimentam a copy do motor persuasivo se forem dados reais; tudo saneado */
  if (b && typeof b.specs === "string") input.specs = b.specs.slice(0, 600);
  if (b && b.listing && typeof b.listing === "object") { const L = b.listing; input.listing = { price: /^R\$\s?[\d.,]{1,12}$/.test(String(L.price || "").trim()) ? String(L.price).trim() : "", discount: /^\d{1,2}\s?%$/.test(String(L.discount || "").trim()) ? String(L.discount).trim() : "", cupom: L.cupom === true, frete: L.frete === true }; }
  /* v10.4 — perfil AIDA (opt-in; padrão continua "legacy"): facts/evidence/anchorVerified vêm do cliente; reescrita por duração real via {rewrite, measured}. Nada é pago aqui. */
  const profile = b && b.profile === "aida" ? "aida" : "legacy", clip = (v, n) => String(v == null ? "" : v).slice(0, n);
  if (profile === "aida") { const f = (b && b.facts && typeof b.facts === "object") ? b.facts : {}; input.facts = { diferenciais: (Array.isArray(f.diferenciais) ? f.diferenciais : []).slice(0, 6).map((x) => clip(x, 80)), beneficios: (Array.isArray(f.beneficios) ? f.beneficios : []).slice(0, 6).map((x) => clip(x, 80)) }; ["atividade", "problema", "funcao", "material", "tipo", "demonstracao", "instrucao", "itens", "elogio", "nota", "quantidade", "recurso"].forEach((k) => { if (f[k]) input.facts[k] = clip(f[k], 80); }); input.evidence = Array.isArray(b.evidence) ? b.evidence.slice(0, 20).map((x) => clip(x, 40)) : []; input.anchorVerified = b.anchorVerified === true; input.anchorId = clip(b.anchorId, 80); input.policyBlocked = b.policyBlocked === true; input.skuMismatch = b.skuMismatch === true; input.requireEvidence = b.requireEvidence === true; }
  if (b.engine === "v13") {
    if (profile !== "aida" || sec !== 10) return json({ok:false,error:"V13_AIDA_10S"},400);
    input.brief = {};
    for (const k of ["platform","destination","opening","objective","sceneBenefit","sceneDetail","source"])
      input.brief[k] = clip(b.brief && b.brief[k],90).trim();
  }
  let plan; try { plan = narr.planNarration(input, sec, { seed: b && b.seed, profile, engine: b && b.engine === "p10" ? "p10" : b.engine === "v13" ? "v13" : "", calibCps: profile === "aida" ? Math.max(0, Math.min(30, Number(b && b.calibCps) || 0)) : 0, rewrite: profile === "aida" && b && b.rewrite && typeof b.rewrite === "object" ? { chars: Number(b.rewrite.chars) || 0, templateId: clip(b.rewrite.templateId, 8), attempt: Number(b.rewrite.attempt) || 1 } : null, measured: profile === "aida" && b && b.measured && typeof b.measured === "object" ? { voiceSec: Number(b.measured.voiceSec) || 0, factor: Number(b.measured.factor) || 1, history: Array.isArray(b.measured.history) ? b.measured.history.slice(0, 4).map((h) => ({ chars: Math.max(0, Math.min(2000, Number(h && h.chars) || 0)), voiceSec: Math.max(0, Math.min(60, Number(h && h.voiceSec) || 0)), pauseSec: Math.max(0, Math.min(10, Number(h && h.pauseSec) || 0)), pauseCount: Math.max(0, Math.min(60, Number(h && h.pauseCount) || 0)) })).filter((h) => h.chars > 0 && h.voiceSec > 0) : [], pauseSec: Math.max(0, Math.min(10, Number(b.measured.pauseSec) || 0)), pauseCount: Math.max(0, Math.min(60, Number(b.measured.pauseCount) || 0)), fails: Array.isArray(b.measured.fails) ? b.measured.fails.slice(0, 6).map((x) => clip(x, 120)) : [] } : null }); } catch (e) { return json({ ok: false, error: "NARRATION_PLAN_FAILED", message: String(e && e.message || e).slice(0, 160) }, 500); }
  if (!plan.script.ok) return json({ ok: false, error: "SCRIPT_REJECTED", status: plan.script.status || undefined, issues: plan.script.issues, chars: plan.script.text.length }, 422);
  return json({ ok: true, profile: plan.profile, cta: plan.cta, aida: plan.aida ? { alternatives: plan.aida.alternatives, status: plan.aida.status, templateId: plan.aida.templateId, templateName: plan.aida.templateName, ctaId: plan.aida.ctaId, voiceProfile: plan.aida.voiceProfile, formats: plan.aida.formats, nicheLabel: plan.aida.nicheLabel, neutral: plan.aida.neutral, evidence: plan.aida.evidence, phases: plan.aida.phases, timing: plan.aida.timing, words: plan.aida.words, wordTarget: plan.aida.wordTarget, targetChars: plan.aida.targetChars, publish: plan.aida.publish, qa: plan.aida.qa, attempt: plan.aida.attempt || 1, calibCps: plan.aida.calibCps || null, rewrite: plan.aida.rewrite || null, charWindow: plan.aida.charWindow } : null, durationSec: sec, script: { text: plan.script.text, chars: plan.script.chars, range: plan.script.range, estSeconds: plan.script.estSeconds, niche: plan.script.niche, group: plan.script.group }, voice: plan.voice, ttsRequest: plan.ttsRequest, cutTimes: plan.cutTimes, charged: 0 });
}
