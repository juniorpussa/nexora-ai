import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deductGenerationCredits as debit, refundGenerationCredits as refund, pendingRefund, refundResponse, ambiguousProviderResult} from '../functions/_lib/generation-credit-receipt.js';
const env={SUPABASE_URL:'https://mock.invalid',SUPABASE_SERVICE_ROLE_KEY:'fixture-only'};
const user='fixture-owner';
const uuid=()=> 'f4f4f4f4-1234-5678-9876-abcdef012345';
const reference='gen_'+uuid();
const charged={ok:true,newBalance:12,reference};
const json=(row,status=200)=>new Response(JSON.stringify(row),{status});
test('debit records exact server-generated unique reference',async()=>{
 const ret=await debit(env,user,3,'submit_tts','voice',{uuid,fetcher:async(u,o)=>{
  assert.equal(u,env.SUPABASE_URL+'/rest/v1/rpc/deduct_credits');
  assert.equal(o.method,'POST');assert.deepEqual(JSON.parse(o.body),{p_user_id:user,p_amount:3,p_task:'submit_tts',p_description:'voice',p_reference_id:reference});
  return json({ok:true,new_balance:12});
 }});assert.deepEqual(ret,charged);
});
test('denied balance is not an uncertain debit',async()=>{
 assert.deepEqual(await debit(env,user,3,'task','desc',{uuid,fetcher:async()=>json({ok:false,remaining_credits:2})}),{ok:false,newBalance:2});
});
test('invalid, malformed or failed debit never authorizes a provider call',async()=>{
 for(const fetcher of [async()=>json({ok:'true',new_balance:1}),async()=>json({ok:true,new_balance:null}),async()=>json({error:'private'},502),async()=>{throw new Error('internal detail')}]) {
  assert.deepEqual(await debit(env,user,3,'task','desc',{uuid,fetcher}),{ok:false,unconfirmed:true,newBalance:null,reference});
 }
 assert.equal((await debit(env,user,0,'task','desc',{uuid,fetcher:()=>assert.fail()})).unconfirmed,true);
});
test('refund derives amount from receipt, returns actual confirmed current balance',async()=>{
 const r=await refund(env,user,charged,{fetcher:async(u,o)=>{
  assert.equal(u,env.SUPABASE_URL+'/rest/v1/rpc/nx_generation_refund');
  assert.deepEqual(JSON.parse(o.body),{p_user_id:user,p_reference_id:reference});
  return json([{ok:true,applied:true,new_balance:79,reason:'applied'}]);
 }});
 assert.deepEqual(r,{refunded:true,refundPendingReview:false,credits:79,refundReference:reference});
});
test('replayed receipt is confirmed, without issuing another credit adjustment',async()=>{
 let calls=0;const r=await refund(env,user,charged,{fetcher:async()=>{calls++;return json([{ok:true,applied:false,new_balance:33,reason:'replayed'}]);}});
 assert.equal(calls,1);assert.equal(r.refunded,true);assert.equal(r.credits,33);
});
test('no direct profile write or fabricated balance on refund error',async()=>{
 for(const row of [{ok:false,reason:'debit_not_found'},{ok:true,applied:false,new_balance:90,reason:'conflict'},{ok:'true',applied:true,new_balance:90,reason:'applied'},{ok:true,applied:true,reason:'applied'}]){
  let calls=0;const r=await refund(env,user,charged,{fetcher:async (u,o)=>{calls++;assert.match(u,/rpc\/nx_generation_refund$/);return json([row]);}});
  assert.equal(calls,1);assert.equal(r.refunded,false);assert.equal(r.refundPendingReview,true);assert.equal(r.credits,undefined);
 }
 let calls=0;const result=await refund(env,user,charged,{fetcher:async()=>{calls++;return json({error:'secret'},502);}});
 assert.equal(calls,1);assert.equal(result.refunded,false);assert.equal(result.refundPendingReview,true);
 assert.match(refundResponse(result,{error:'Falha'}).error,/Estorno ainda não confirmado/);
});
test('free or rejected operations cannot be refunded',async()=>{
 for(const no of [null,{ok:true,newBalance:null},{ok:false,reference},{ok:true,reference:'client-input'}]){
  assert.deepEqual(await refund(env,user,no,{fetcher:()=>assert.fail()}),{refunded:false});
 }
});
test('uncertain provider results are distinguished from explicit rejection',()=>{
 for(const v of [null,{status:0},{status:408},{status:429},{status:502},{status:503},{}])assert.equal(ambiguousProviderResult(v),true);
 for(const v of [{status:400},{status:401},{status:422}])assert.equal(ambiguousProviderResult(v),false);
 assert.equal(pendingRefund(charged).refundPendingReview,true);
});
test('both generation paths use verified receipts; no direct refund PATCH or computed post-refund balance',()=>{
 const s=readFileSync(new URL('../functions/api/generate.js',import.meta.url),'utf8');
 assert.doesNotMatch(s,/refundUserCredits\(|deductUserCredits\(|refunded: creditCost > 0|refunded: debited > 0|debit\.newBalance \+ creditCost/);
 assert.equal((s.match(/await deductGenerationCredits\(/g)||[]).length,2);
 assert.match(s,/providerStarted \? pendingRefund\(debit\) : await refundGenerationCredits/);
 assert.match(s,/const refund = !isBal && ambiguousProviderResult\(upstream\) \? pendingRefund\(debit\)/);
});
test('migration locks profile, binds negative ledger entry to user, grants only service role',()=>{
 const s=readFileSync(new URL('../supabase/migrations/20261230182000_generation_refund_receipt.sql',import.meta.url),'utf8');
 assert.match(s,/SECURITY DEFINER\s+SET search_path = ''/);
 assert.match(s,/WHERE p.id=p_user_id FOR UPDATE/);
 assert.match(s,/l.reference_id=p_reference_id AND l.user_id=p_user_id AND l.delta<0/);
 assert.match(s,/refund_ref := 'ref_' \|\| p_reference_id/);
 assert.match(s,/REVOKE ALL ON FUNCTION public.nx_generation_refund\(uuid,text\) FROM PUBLIC,anon,authenticated/);
 assert.match(s,/GRANT EXECUTE ON FUNCTION public.nx_generation_refund\(uuid,text\) TO service_role/);
});
