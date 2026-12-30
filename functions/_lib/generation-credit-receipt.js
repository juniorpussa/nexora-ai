// Only the authenticated server determines user, reference, task and cost.
// A successful HTTP response is not by itself proof of a completed refund.
const validReference = value => typeof value === "string" &&
  /^gen_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
const balanceValue = v => Number.isSafeInteger(v) && v>=0 ? v : null;
function rpc(env,name,body,fetcher) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Credit RPC unavailable");
  return fetcher(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`,{
    method:"POST", signal:AbortSignal.timeout(10000),
    headers:{"Content-Type":"application/json",apikey:env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`},
    body:JSON.stringify(body),
  });
}
async function rowOf(response) {
  if (!response.ok) return null;
  const data=await response.json();
  return Array.isArray(data) ? data.length===1 ? data[0] : null : data;
}
export async function deductGenerationCredits(env,userId,amount,task,description,{fetcher=fetch,uuid=()=>crypto.randomUUID()}={}) {
  const reference="gen_"+uuid();
  if (!userId || !Number.isSafeInteger(amount) || amount<=0 || !validReference(reference))
    return {ok:false,unconfirmed:true,newBalance:null,reference:null};
  try {
    const row=await rowOf(await rpc(env,"deduct_credits",{p_user_id:userId,p_amount:amount,p_task:task,
      p_description:description,p_reference_id:reference},fetcher));
    if (row?.ok===true && balanceValue(row.new_balance??row.remaining_credits)!==null)
      return {ok:true,newBalance:balanceValue(row.new_balance??row.remaining_credits),reference};
    if (row?.ok===false) return {ok:false,newBalance:balanceValue(row.new_balance??row.remaining_credits)};
  } catch {}
  // Do not call the AI provider or retry an uncertain debit.
  return {ok:false,unconfirmed:true,newBalance:null,reference};
}
export const pendingRefund = debit => debit?.ok===true && validReference(debit.reference)
  ? {refunded:false,refundPendingReview:true,refundReference:debit.reference,
    refundMessage:"Estorno ainda não confirmado. Consulte seu histórico de créditos; não repita a geração automaticamente."}
  : {refunded:false};
export async function refundGenerationCredits(env,userId,debit,{fetcher=fetch}={}) {
  const pending=pendingRefund(debit);
  if (!pending.refundPendingReview || !userId) return pending;
  try {
    const row=await rowOf(await rpc(env,"nx_generation_refund",
      {p_user_id:userId,p_reference_id:debit.reference},fetcher));
    if (row?.ok===true && typeof row.applied==="boolean" &&
        (row.reason==="applied"&&row.applied || row.reason==="replayed"&&!row.applied) &&
        balanceValue(row.new_balance)!==null)
      return {refunded:true,refundPendingReview:false,credits:row.new_balance,refundReference:debit.reference};
  } catch {}
  // No direct profile PATCH, no simulated balance and no claim of success.
  return pending;
}
export function refundResponse(refund,body) {
  return {...body,...refund,
    ...(body.error&&refund.refundPendingReview?{error:`${body.error} ${refund.refundMessage}`}:{})};
}
export const ambiguousProviderResult = result => !result || !Number.isInteger(Number(result.status)) ||
  !Number(result.status) || [408,429].includes(Number(result.status)) || Number(result.status)>=500;

// Consume a bounded included kit operation, atomically in the database.
// Never convert a failed verification into a new paid request.
export async function consumeKitRetry(env,userId,reference,{fetcher=fetch}={}) {
  if (!userId || !validReference(reference)) return {allowed:false,unavailable:false};
  try {
    const row=await rowOf(await rpc(env,"nx_use_kit_retry",{p_user_id:userId,p_reference_id:reference},fetcher));
    if (typeof row?.allowed==="boolean") return {allowed:row.allowed,unavailable:false};
  } catch {}
  return {allowed:false,unavailable:true};
}
