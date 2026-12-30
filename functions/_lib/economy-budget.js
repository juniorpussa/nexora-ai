// NEXORA economic commercial: only one 10s H3 Max Turbo 768P request.
// USD limits apply to the provider's current account-specific quote, not a
// guaranteed final invoice. A paid voice is a separate approved component.
export const NX_ECO_VIDEO = "minimax/h3-max-turbo/image-to-video";
export const NX_ECO_VIDEO_CAP = 0.40;
export const NX_ECO_VOICE_CAP = 0.06;
export const NX_ECO_TOTAL = 0.46;
export const NX_ECO_SECONDS = 10;
export const NX_ECO_RESOLUTION = "768P";
export const NX_ECO_VERSION = 2;
const voices = new Set(["fal-ai/elevenlabs/tts/multilingual-v2", "fal-ai/minimax/speech-02-hd"]);
const legacyVideoActions = new Set(["submit_clip", "v5_step", "homolog_start", "homolog_step", "homolog_ocr"]);
export function blockedLegacyVideo(action) { return legacyVideoActions.has(action); }

// FAL's estimate API uses decimal USD strings with up to 9 fractional digits.
// Compare integer nanodollars, including the sum, rather than floating-point
// tolerances. Reject missing, approximate, inconsistent and malformed quotes.
function usdNanos(value) {
  if (typeof value !== "string" && typeof value !== "number") throw Error("Cotação incompleta. Nenhuma geração iniciada.");
  const match = /^(\d{1,10})(?:\.(\d{1,9}))?$/.exec(String(value));
  if (!match) throw Error("Cotação inválida. Nenhuma geração iniciada.");
  return BigInt(match[1]) * 1000000000n + BigInt((match[2] || "").padEnd(9, "0"));
}
const videoCap = usdNanos(NX_ECO_VIDEO_CAP);
const voiceCap = usdNanos(NX_ECO_VOICE_CAP);
const totalCap = usdNanos(NX_ECO_TOTAL);

export function validateEconomyQuote(items, q) {
  if (!Array.isArray(items) || ![1, 2].includes(items.length) ||
      items[0]?.endpoint_id !== NX_ECO_VIDEO ||
      Number(items[0]?.input?.duration) !== NX_ECO_SECONDS ||
      items[0]?.input?.resolution !== NX_ECO_RESOLUTION ||
      items[0]?.input?.generate_audio !== false ||
      (items.length === 2 && !voices.has(items[1]?.endpoint_id))) {
    throw Error("Plano de produção incompatível com o teto. Nenhuma geração iniciada.");
  }
  if (!q || q.status !== "complete" || q.confidence !== "exact" ||
      q.currency !== "USD" || q.pricing !== "account" ||
      !Array.isArray(q.items) || q.items.length !== items.length) {
    throw Error("Cotação exata da conta indisponível. Nenhuma geração iniciada.");
  }
  const amounts = items.map((item, index) => {
    const matches = q.items.filter(v => v?.index === index && v.endpoint_id === item.endpoint_id);
    if (matches.length !== 1 || matches[0].status !== "complete" || matches[0].error) {
      throw Error("Cotação incompleta. Nenhuma geração iniciada.");
    }
    const price = usdNanos(matches[0].cost_total);
    const cap = index === 0 ? videoCap : voiceCap;
    if (price > cap) throw Error(index === 0
      ? "Cotação da base de vídeo acima de US$ 0,40. Nenhuma geração iniciada."
      : "Cotação da narração acima de US$ 0,06. Nenhuma geração iniciada.");
    return price;
  });
  const sum = amounts.reduce((a,b)=>a+b,0n);
  if (sum !== usdNanos(q.cost_total) || sum > totalCap) {
    throw Error("Cotação total inconsistente ou acima do teto. Nenhuma geração iniciada.");
  }
  return amounts.map(n => Number(n)/1e9);
}

export async function quoteEconomy(items, key, fetcher=fetch) {
  const response=await fetcher("https://api.fal.ai/v1/models/pricing/estimate?expand=account_pricing",{
    method:"POST",redirect:"error",headers:{Authorization:"Key "+key,"Content-Type":"application/json"},
    body:JSON.stringify({items}),signal:AbortSignal.timeout(12000)
  });
  const data=await response.json().catch(()=>null);
  if(!response.ok)throw Error("Cotação exata da conta indisponível. Nenhuma geração iniciada.");
  return validateEconomyQuote(items,data);
}

export function economyBudgetSummary(usdToBrl) {
  const rate=Number.isFinite(usdToBrl)&&usdToBrl>0?usdToBrl:5.47;
  const brl=usd=>Math.round(usd*rate*100)/100;
  return {
    version:NX_ECO_VERSION,
    videoEngine:"h3-max-turbo",lockedModel:NX_ECO_VIDEO,
    fallbackChain:[NX_ECO_VIDEO],resolution:NX_ECO_RESOLUTION,
    exportResolution:"1080x1920",durationSec:NX_ECO_SECONDS,
    usdToBrl:rate,videoCapUsd:NX_ECO_VIDEO_CAP,voiceCapUsd:NX_ECO_VOICE_CAP,totalCapUsd:NX_ECO_TOTAL,
    budgetBrl10s:brl(NX_ECO_TOTAL),budgetBrl30s:null,
    enforceBudget:true,requiresAccountQuote:true,legacyVideoBlocked:true,
    estimateKind:"published_video_price_plus_voice_ceiling",
    perDuration:{
      "10s":{supported:true,model:NX_ECO_VIDEO,clips:1,estClipsUsd:NX_ECO_VIDEO_CAP,
        estClipsBrl:brl(NX_ECO_VIDEO_CAP),estVideoUsd:NX_ECO_TOTAL,estVideoBrl:brl(NX_ECO_TOTAL),
        includesVoiceCeiling:true,budgetBrl:brl(NX_ECO_TOTAL),fits:true,requiresAccountQuote:true},
      "15s":{supported:false,fits:false},"20s":{supported:false,fits:false},"30s":{supported:false,fits:false}
    }
  };
}
