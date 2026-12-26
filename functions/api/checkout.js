import {enabledPlans,planId,receiptReady,json,serviceHeaders} from "../_shared/stripe-plans.js";
async function userFor(request,env){
  const token=request.headers.get("Authorization")||"";
  if(!/^Bearer [^\s]+$/i.test(token)||!env.SUPABASE_URL||!env.SUPABASE_ANON_KEY)return null;
  const r=await fetch(env.SUPABASE_URL+"/auth/v1/user",{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:token},signal:AbortSignal.timeout(8000)});
  if(!r.ok)return null;
  const user=await r.json();return user?.id && user.email_confirmed_at?user:null;
}
export async function onRequestGet({env}){
  const plans=enabledPlans(env);
  const ready=Boolean(env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET&&plans.length)&&await receiptReady(env);
  return json({available:ready,plans:ready?plans:[]});
}
export async function onRequestPost({request,env}){
  try{
    const user=await userFor(request,env);
    if(!user)return json({error:"Entre na conta com e-mail confirmado."},401);
    const plans=enabledPlans(env);
    if(!env.STRIPE_SECRET_KEY||!env.STRIPE_WEBHOOK_SECRET||!plans.length||!await receiptReady(env))
      return json({error:"Recargas em homologação. Nenhuma cobrança iniciada."},503);
    const body=await request.json().catch(()=>({}));
    const id=planId(body.packageId);
    const currency=String(body.currency||"brl").toLowerCase();
    const plan=plans.find(p=>p.id===id&&p.currency===currency);
    if(!plan)return json({error:"Plano ou moeda indisponível."},400);
    // Guarantee the target profile exists before asking for payment.
    const profile=await fetch(env.SUPABASE_URL+"/rest/v1/profiles?id=eq."+encodeURIComponent(user.id)+"&select=id&limit=1",{headers:serviceHeaders(env),signal:AbortSignal.timeout(8000)});
    if(!profile.ok||!(await profile.json()).some(p=>p.id===user.id))return json({error:"Perfil indisponível. Abra sua conta novamente antes de comprar."},409);
    const origin=new URL(request.url).origin;
    const form=new URLSearchParams({
      mode:"payment",success_url:origin+"/?payment=success&session_id={CHECKOUT_SESSION_ID}",cancel_url:origin+"/?payment=cancelled",
      client_reference_id:user.id+"|"+plan.id,customer_email:user.email,
      "metadata[user_id]":user.id,"metadata[plan_id]":plan.id,"metadata[credits]":String(plan.credits),
      "metadata[nx_checkout_version]":"2","metadata[amount_cents]":String(plan.amountCents),"metadata[currency]":plan.currency,
      "line_items[0][price_data][currency]":plan.currency,"line_items[0][price_data][product_data][name]":"NEXORA.AI - "+plan.name+" ("+plan.credits+" créditos)",
      "line_items[0][price_data][unit_amount]":String(plan.amountCents),"line_items[0][quantity]":"1"
    });
    // Let Stripe advertise only payment methods supported by account and currency.
    const key=String(body.requestId||"");
    if(!/^[a-zA-Z0-9_-]{16,80}$/.test(key))return json({error:"Identificador de checkout inválido. Reabra os planos."},400);
    const r=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY,"Content-Type":"application/x-www-form-urlencoded","Idempotency-Key":"nx-"+user.id+"-"+plan.id+"-"+plan.currency+"-"+key},body:form.toString(),signal:AbortSignal.timeout(15000)});
    const data=await r.json().catch(()=>({}));
    if(!r.ok||!data.url)return json({error:"Não foi possível criar a sessão de pagamento."},502);
    return json({ok:true,sessionId:data.id,checkoutUrl:data.url,plan});
  }catch(e){return json({error:"Checkout temporariamente indisponível. Nenhuma confirmação recebida."},503);}
}
