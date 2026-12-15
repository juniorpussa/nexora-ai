// NEXORA.AI — plano de NARRAÇÃO PT-BR + LEGENDAS do vídeo base (hidden-narration-engine.js). POST /api/hidden-narration
// GRATUITO e PURO: não chama fornecedor, não debita créditos, não grava nada. Exige login (Bearer). Devolve o roteiro (conversão agressiva, sem "oi", CTA da sacolinha),
// a voz (masculina/feminina por nicho, ids do catálogo de 60 vozes) e o corpo do submit_tts JÁ EXISTENTE em /api/generate — a síntese (paga) e a transcrição ficam no fluxo atual, com x-nx-intent: user.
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
  const user = await authUser(env, request); if (!user) return json({ ok: false, error: "UNAUTHORIZED" }, 401);
  let b; try { b = await request.json(); } catch (_) { return json({ ok: false, error: "BAD_JSON" }, 400); }
  const sec = Number(b && b.durationSec); if (!narr.CHARS[sec]) return json({ ok: false, error: "NARRATION_DURATION", message: "Use 10, 15, 20 ou 30 s." }, 400);
  const title = String((b && b.title) || "").trim().slice(0, 200); if (title.length < 3) return json({ ok: false, error: "TITLE_REQUIRED" }, 400);
  const input = { title, description: String((b && b.description) || "").slice(0, 1200), category: String((b && b.category) || "").slice(0, 120) };
  let plan; try { plan = narr.planNarration(input, sec, { seed: b && b.seed }); } catch (e) { return json({ ok: false, error: "NARRATION_PLAN_FAILED", message: String(e && e.message || e).slice(0, 160) }, 500); }
  if (!plan.script.ok) return json({ ok: false, error: "SCRIPT_REJECTED", issues: plan.script.issues, chars: plan.script.text.length }, 422);
  return json({ ok: true, durationSec: sec, script: { text: plan.script.text, chars: plan.script.chars, range: plan.script.range, estSeconds: plan.script.estSeconds, niche: plan.script.niche, group: plan.script.group }, voice: plan.voice, ttsRequest: plan.ttsRequest, cutTimes: plan.cutTimes, charged: 0 });
}
