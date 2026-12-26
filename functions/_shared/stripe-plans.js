import {LAUNCH_PRICES,minimumPackCents} from "./launch-economics.js";
export const PLANS = Object.freeze({
  inicial_60: {name:"Pacote Inicial",credits:60,legacyBrl:4000},
  criador_180: {name:"Plano Criador Pro",credits:180,legacyBrl:9700},
  escala_450: {name:"Plano Escala",credits:450,legacyBrl:19700},
});
export const CURRENCIES = ["brl","usd","eur"];
export function planId(value) {
  const id=String(value||"").trim().toLowerCase();
  return Object.hasOwn(PLANS,id)?id:null;
}
export function serviceHeaders(env) {
  const key=String(env.SUPABASE_SERVICE_ROLE_KEY||"").trim();
  if(!key) throw Error("service role indisponível");
  return {"Content-Type":"application/json",apikey:key,...(key.startsWith("eyJ")?{Authorization:"Bearer "+key}:{})};
}
export function json(payload,status=200) {
  return new Response(JSON.stringify(payload),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
}
// No sale until operator has reconciled cost, FX, payment fees, and margin.
// Amounts and minimum net-safe unit price in minor currency units are server-only.
export function enabledPlans(env) {
  if(String(env.NX_CHECKOUT_ENABLED)!=="true") return [];
  try {
    const amounts=JSON.parse(env.NX_STRIPE_PRICES_JSON||JSON.stringify(LAUNCH_PRICES));
    const minimum=JSON.parse(env.NX_STRIPE_MIN_CREDIT_CENTS_JSON||"{}");
    return CURRENCIES.flatMap(currency=>{
      const min=minimum[currency];
      if(!Number.isSafeInteger(min)||min<=0) return [];
      return Object.entries(PLANS).flatMap(([id,p])=>{
        const cents=amounts[currency]?.[id];
        if(!Number.isSafeInteger(cents)||cents<Math.max(min*p.credits,minimumPackCents(p.credits,currency))||cents>99999999)return [];
        return [{id,name:p.name,credits:p.credits,currency,amountCents:cents}];
      });
    });
  } catch (_) {return [];}
}
export async function receiptReady(env) {
  if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY) return false;
  try {
    const r=await fetch(env.SUPABASE_URL+"/rest/v1/rpc/nx_stripe_checkout_ready",{method:"POST",headers:serviceHeaders(env),body:"{}",signal:AbortSignal.timeout(5000)});
    return r.ok && (await r.json())===true;
  } catch (_) {return false;}
}
