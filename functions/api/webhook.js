// Recarga Stripe: assinatura, contexto da sessão e uma única transação no banco.
const PLANS = {
  inicial_60: { credits: 60, cents: 4000 },
  criador_180: { credits: 180, cents: 9700 },
  escala_450: { credits: 450, cents: 19700 },
};
const json = (body,status=200) => new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function verifyStripeSignature(raw,header,secret) {
  if (!header || !secret) return false;
  const fields=header.split(",").map(s=>s.trim());
  const timestamps=fields.filter(s=>s.startsWith("t=")).map(s=>s.slice(2));
  if(timestamps.length!==1 || !/^\d{1,12}$/.test(timestamps[0])) return false;
  const stamp=timestamps[0];
  if(Math.abs(Math.floor(Date.now()/1000)-Number(stamp))>300) return false;
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  for(const field of fields.filter(s=>s.startsWith("v1="))) {
    const sig=field.slice(3);
    if(!/^[0-9a-f]{64}$/i.test(sig)) continue;
    const bytes=Uint8Array.from(sig.match(/../g),h=>parseInt(h,16));
    if(await crypto.subtle.verify("HMAC",key,bytes,new TextEncoder().encode(stamp+"."+raw))) return true;
  }
  return false;
}
export async function onRequestGet() { return json({ok:true,service:"nexora-stripe-webhook"}); }
export async function onRequestPost({request,env}) {
  try {
    const key=String(env.SUPABASE_SERVICE_ROLE_KEY||"").trim();
    const stripeKey=String(env.STRIPE_SECRET_KEY||"").trim();
    const live = /^(sk|rk)_live_/.test(stripeKey);
    if(!env.SUPABASE_URL || !key || !env.STRIPE_WEBHOOK_SECRET || (!live && !/^(sk|rk)_test_/.test(stripeKey))) return json({error:"Webhook não configurado."},503);
    // A prévia nunca aceita dinheiro real; produção exige modo servidor explícito.
    if(live && (env.NEXORA_RELEASE_MODE!=="live" || new URL(request.url).host!==env.NEXORA_RELEASE_HOST)) return json({error:"Modo de cobrança inválido."},503);
    const raw=await request.text();
    if(!await verifyStripeSignature(raw,request.headers.get("Stripe-Signature"),env.STRIPE_WEBHOOK_SECRET)) return json({error:"Assinatura Stripe inválida."},400);
    let event; try{event=JSON.parse(raw);}catch(_){return json({error:"Evento inválido."},400);}
    if(event.livemode!==live) return json({error:"Ambiente Stripe incompatível."},400);
    if(!["checkout.session.completed","checkout.session.async_payment_succeeded"].includes(event.type)) return json({ok:true,ignored:true});
    const session=event.data?.object;
    if(!session || session.object!=="checkout.session" || session.livemode!==live || session.mode!=="payment") return json({error:"Sessão inválida."},400);
    if(session.payment_status!=="paid") return json({ok:true,credited:false});
    const user=String(session.metadata?.user_id||"");
    const planId=String(session.metadata?.plan_id||"");
    const plan=Object.hasOwn(PLANS,planId)?PLANS[planId]:null;
    const id=String(session.id||"");
    if(!uuid.test(user) || !plan || session.client_reference_id!==user+"|"+planId ||
      String(session.metadata?.credits)!==String(plan.credits) || session.currency!=="brl" || session.amount_total!==plan.cents ||
      !new RegExp("^cs_"+(live?"live":"test")+"_[A-Za-z0-9_]{1,200}$").test(id)) return json({error:"Sessão não corresponde à recarga contratada."},400);
    const headers={"Content-Type":"application/json",apikey:key};
    if(key.startsWith("eyJ")) headers.Authorization="Bearer "+key;
    const db=await fetch(String(env.SUPABASE_URL).replace(/\/+$/,"")+"/rest/v1/rpc/nx_apply_stripe_purchase",{
      method:"POST",headers,body:JSON.stringify({p_session:id,p_user:user,p_plan:planId,p_cents:plan.cents,p_currency:"brl"})
    });
    if(!db.ok) return json({error:"Recarga pendente de conciliação. Tente novamente pelo webhook."},503);
    const result=await db.json();
    if(!result || result.ok!==true || typeof result.alreadyCredited!=="boolean") return json({error:"Recarga ainda não confirmada."},503);
    return json({ok:true,sessionId:id,credited:!result.alreadyCredited,alreadyCredited:result.alreadyCredited});
  } catch (_) { return json({error:"Não foi possível confirmar a recarga."},503); }
}
