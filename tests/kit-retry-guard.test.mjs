import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {consumeKitRetry} from '../functions/_lib/generation-credit-receipt.js';
const env={SUPABASE_URL:'https://mock.invalid',SUPABASE_SERVICE_ROLE_KEY:'fixture'};
const reference='gen_f4f4f4f4-1234-5678-9876-abcdef012345';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status});
test('client flags and malformed receipts alone cannot authorize included calls',async()=>{
 for(const ref of [undefined,'',1,'client-run','gen_invalid']) assert.deepEqual(await consumeKitRetry(env,'owner',ref,{fetcher:()=>assert.fail()}),{allowed:false,unavailable:false});
});
test('server consumes retry against authenticated owner and exact receipt',async()=>{
 const r=await consumeKitRetry(env,'owner',reference,{fetcher:async(u,o)=>{
  assert.match(u,/rpc\/nx_use_kit_retry$/);
  assert.deepEqual(JSON.parse(o.body),{p_user_id:'owner',p_reference_id:reference});
  return json([{allowed:true}]);
 }});
 assert.deepEqual(r,{allowed:true,unavailable:false});
});
test('expired/refunded/foreign or exhausted debit fails closed; RPC errors cannot trigger a charge',async()=>{
 assert.deepEqual(await consumeKitRetry(env,'owner',reference,{fetcher:async()=>json([{allowed:false}])}),{allowed:false,unavailable:false});
 for(const fetcher of [async()=>json({err:'internal'},503),async()=>json([{allowed:'true'}]),async()=>{throw Error('offline')}])
  assert.deepEqual(await consumeKitRetry(env,'owner',reference,{fetcher}),{allowed:false,unavailable:true});
});
test('atomic limits and ownership are enforced in SQL, not in the browser',()=>{
 const s=readFileSync(new URL('../supabase/migrations/20261230195500_kit_retry_guard.sql',import.meta.url),'utf8');
 assert.match(s,/l.user_id=p_user_id AND l.reference_id=p_reference_id/);
 assert.match(s,/l.delta=-1 AND l.task IN \('generate_angle','remove_bg'\)/);
 assert.match(s,/interval '15 minutes'/);
 assert.match(s,/l.reference_id='ref_'\|\|p_reference_id/);
 assert.match(s,/u.user_id=p_user_id AND u.used<8/);
 assert.match(s,/FOR UPDATE/); assert.match(s,/FROM PUBLIC,anon,authenticated/);
 assert.match(s,/TO service_role/);
});
test('API blocks free legacy flags and denies unverified retry before debit/provider',()=>{
 const s=readFileSync(new URL('../functions/api/generate.js',import.meta.url),'utf8');
 assert.doesNotMatch(s,/if \(isSceneKeyframe\) creditCost = 0|if \(sportStillKey\) creditCost = 0/);
 assert.match(s,/rawAction === "sport_scene_still" \|\| \(action === "generate_angle" && body.sceneKeyframe === true\)/);
 assert.match(s,/const allowance=await consumeKitRetry\(env,user.id,body.kitReceipt\)/);
 assert.ok(s.indexOf('const allowance=await consumeKitRetry')<s.indexOf('let debit = { ok: true, newBalance: null };',s.indexOf('const allowance=await consumeKitRetry')));
 assert.match(s,/kitAction && creditCost === 1 && debit.reference \? \{ kitReceipt: debit.reference \}/);
});
test('browser waits for server receipt before issuing included requests',()=>{
 const s=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(s,/const receipt = await kit.pending/);
 assert.match(s,/if \(!receipt\) \{ const e = new Error/);
 assert.match(s,/data.charged === 1 && typeof data.kitReceipt === "string"/);
 assert.doesNotMatch(s,/__nxKitRun.charged/);
});
