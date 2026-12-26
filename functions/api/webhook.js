import {PLANS,CURRENCIES,planId,serviceHeaders,json} from "../_shared/stripe-plans.js";
async function validSignature(raw,header,secret){
  const parts=String(header||"").split(",").map(x=>x.trim().split("="));
  const t=parts.find(x=>x[0]==="t")?.[1];
  if(!/^\d{1,12}$/.test(t||"")||Math.abs(Math.floor(Date.now()/1000)-Number(t))>300)return false;
  const enc=new TextEncoder();
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const bytes=new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(t+"."+raw)));
  const expected=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  return parts.some(([k,v])=>{
    if(k!=="v1"||!/^[0-9a-f]{64}$/i.test(v||""))return false;
    let diff=0;v=v.toLowerCase();for(let i=0;i<64;i++)diff|=v.charCodeAt(i)^expected.charCodeAt(i);
    return diff===0;
  });
}
export function onRequestGet(){return json({ok:true,service:"nexora-stripe-webhook"});}
export async function onRequestPost({request,env}){
  try{
    if(!env.STRIPE_WEBHOOK_SECRET||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY)return json({error:"Webhook indisponível."},503);
    const raw=await request.text();
    if(raw.length>1000000)return json({error:"Evento muito grande."},413);
    if(!await validSignature(raw,request.headers.get("Stripe-Signature"),env.STRIPE_WEBHOOK_SECRET))return json({error:"Assinatura inválida."},400);
    const event=JSON.parse(raw);
    if(!["checkout.session.completed","checkout.session.async_payment_succeeded"].includes(event.type))return json({ok:true,ignored:true});
    const s=event.data?.object||{},m=s.metadata||{};
    if(s.payment_status!=="paid")return json({ok:true,credited:false});
    // Never identify a buyer by email/fuzzy match. Signed Stripe metadata must match reference.
    const user=String(m.user_id||""),id=planId(m.plan_id),plan=PLANS[id];
    if(s.mode!=="payment"||!/^cs_(test|live)_[A-Za-z0-9]+$/.test(s.id||"")||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user))||!plan||s.client_reference_id!==user+"|"+id||Number(m.credits)!==plan.credits)return json({error:"Sessão incompatível."},400);
    // Test sessions must never credit a live deployment, and vice versa.
    const stripeKey=String(env.STRIPE_SECRET_KEY||"");
    if(!/^sk_(live|test)_/.test(stripeKey)||Boolean(event.livemode)!==stripeKey.startsWith("sk_live_")||s.id.startsWith("cs_live_")!==Boolean(event.livemode))return json({error:"Ambiente Stripe incompatível."},400);
    const currency=String(s.currency||"").toLowerCase();
    const amount=s.amount_total;
    if(!Number.isSafeInteger(amount)||amount<=0||!CURRENCIES.includes(currency))return json({error:"Valor inválido."},400);
    if(m.nx_checkout_version==="2"){
      if(m.currency!==currency||String(amount)!==m.amount_cents)return json({error:"Valor divergente da sessão."},400);
    }else if(currency!=="brl"||amount!==plan.legacyBrl)return json({error:"Valor legado divergente."},400);
    // The only credit write is atomic. A failed transaction gets non-2xx so Stripe can retry.
    const r=await fetch(env.SUPABASE_URL+"/rest/v1/rpc/nx_apply_stripe_purchase",{method:"POST",headers:serviceHeaders(env),body:JSON.stringify({p_user_id:user,p_session_id:s.id,p_plan_id:id,p_amount_cents:amount,p_currency:currency}),signal:AbortSignal.timeout(10000)});
    if(!r.ok)return json({error:"Créditos não confirmados; evento deve ser reenviado."},503);
    const result=await r.json();
    if(result?.ok!==true||!(result.credited===true||result.alreadyCredited===true))return json({error:"Recibo não confirmado."},503);
    return json({ok:true,credited:result.credited===true,alreadyCredited:result.alreadyCredited===true});
  }catch(_){return json({error:"Evento não processado; tente novamente."},503);}
}
