import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {NX_ECO_VIDEO, NX_ECO_VIDEO_CAP, NX_ECO_VOICE_CAP, NX_ECO_TOTAL,
  validateEconomyQuote, quoteEconomy, economyBudgetSummary, blockedLegacyVideo} from '../functions/_lib/economy-budget.js';
const video={endpoint_id:NX_ECO_VIDEO,input:{duration:10,resolution:'768P',generate_audio:false}};
const voice={endpoint_id:'fal-ai/elevenlabs/tts/multilingual-v2',input:{text:'Fixture only'}};
const items=[video,voice];
const quote=(amounts=['0.400000000','0.020000000'], input=items)=>({
  currency:'USD',pricing:'account',status:'complete',confidence:'exact',
  cost_total:amounts.reduce((a,b)=>a+Number(b),0).toFixed(9),
  items:input.map((item,index)=>({endpoint_id:item.endpoint_id,index,status:'complete',error:null,cost_total:amounts[index]}))
});
test('exact quote allows approved engine and paid voice, no added video/audio request',()=>{
 assert.deepEqual(validateEconomyQuote(items,quote()),[.4,.02]);
 assert.deepEqual(validateEconomyQuote(items,quote(['0.4','0.06'])),[.4,.06]);
 assert.deepEqual(validateEconomyQuote([video],quote(['0.4'],[video])),[.4]);
 assert.deepEqual(validateEconomyQuote(items,quote(['0.00','0.00'])),[0,0]);
});
test('reject even one nanodollar above either individual limit',()=>{
 assert.throws(()=>validateEconomyQuote(items,quote(['0.400000001','0.01'])),/base de vídeo acima/);
 assert.throws(()=>validateEconomyQuote(items,quote(['0.30','0.060000001'])),/narração acima/);
});
test('fail closed on unavailable, partial, non-account, approximate or inconsistent estimates',()=>{
 for(const change of [{currency:'BRL'},{status:'partial'},{pricing:'public'},{confidence:'approximate'},{confidence:undefined},{cost_total:'0.419999999'},{cost_total:null}]){
  assert.throws(()=>validateEconomyQuote(items,{...quote(),...change}));
 }
 for(const bad of [
  q=>q.items[1].index=0,q=>q.items[0].endpoint_id='other',q=>q.items[1].status='unavailable',
  q=>q.items[0].error={type:'invalid_input'},q=>q.items[0].cost_total=null,
  q=>q.items[0].cost_total='-0.40',q=>q.items[0].cost_total='0.4000000001',
  q=>q.items.pop(),q=>q.items.push(q.items[0])
 ]) {const q=quote();bad(q);assert.throws(()=>validateEconomyQuote(items,q));}
});
test('only one ten-second 768P video without native audio, no fallback',()=>{
 for(const change of [{duration:15},{resolution:'1080P'},{generate_audio:true}]){
  const plan=[{...video,input:{...video.input,...change}},voice];
  assert.throws(()=>validateEconomyQuote(plan,quote(undefined,plan)),/Plano/);
 }
 for(const plan of [[voice],[{...video,endpoint_id:'expensive/video'},voice],[video,video],[video,voice,video]]){
  assert.throws(()=>validateEconomyQuote(plan,quote(undefined,plan)),/Plano/);
 }
 assert.ok(['submit_clip','v5_step','homolog_start','homolog_step','homolog_ocr'].every(blockedLegacyVideo));
 assert.ok(!blockedLegacyVideo('nx_economy_clip'));
});
test('free quote POST only to account estimation endpoint, no inference',async()=>{
 let calls=0;
 assert.deepEqual(await quoteEconomy(items,'fixture',async(url,opts)=>{
  calls++;assert.equal(url,'https://api.fal.ai/v1/models/pricing/estimate?expand=account_pricing');
  assert.equal(opts.redirect,'error');assert.deepEqual(JSON.parse(opts.body),{items});
  return new Response(JSON.stringify(quote()));
 }),[.4,.02]);
 assert.equal(calls,1);
 await assert.rejects(quoteEconomy(items,'fixture',async()=>new Response('{}',{status:429})));
});
test('public catalog advertises the actual engine, individual caps, no long duration or expensive fallback',()=>{
 const b=economyBudgetSummary(5.47);
 assert.equal(b.version,2);assert.equal(b.videoCapUsd,.4);assert.equal(b.voiceCapUsd,.06);
 assert.equal(b.totalCapUsd,.46);assert.equal(b.enforceBudget,true);assert.equal(b.requiresAccountQuote,true);
 assert.deepEqual(b.fallbackChain,[NX_ECO_VIDEO]);assert.equal(b.perDuration['10s'].estClipsBrl,2.19);
 assert.equal(b.perDuration['10s'].estVideoBrl,2.52);assert.ok(!b.perDuration['30s'].supported);
});
const code=readFileSync(new URL('../functions/api/generate.js',import.meta.url),'utf8');
const actionCode=code.slice(code.indexOf('async function nxEcoAction('),code.indexOf('export async function onRequestPost'));
const env={SUPABASE_URL:'https://database.invalid'};
const ctx={env,user:{id:'user-fixture'},falKey:'fixture'};
const body={runId:'12345678-1234-1234-1234-123456789012'};
function harness(amounts=['0.4','0.02']){
 const calls=[]; let row=null;
 const jsonResponse=(v,status=200)=>new Response(JSON.stringify(v),{status});
 const action=new Function('nxEcoPayloads','nxEcoQuote','NX_ECO_VIDEO_CAP','NX_ECO_VOICE_CAP','NX_ECO_TOTAL','jsonResponse','crypto','fetch','v5JobHeaders','FAL_QUEUE_BASE','extractMediaUrls','normalizeFalQueueUrl','buildQueueUrlFromRequestId','v5JobPut',
  actionCode+'\nreturn nxEcoAction;')(
   async()=>({video,voice,textClean:'Fixture only'}),async plan=>{calls.push('quote');return validateEconomyQuote(plan,quote(amounts.slice(0,plan.length),plan));},
   NX_ECO_VIDEO_CAP,NX_ECO_VOICE_CAP,NX_ECO_TOTAL,jsonResponse,webcrypto,
   async(url,opts)=>{
    if(url.includes('/nx_v5_jobs?')){calls.push('history');return jsonResponse(row?[row]:[]);}
    if(url.endsWith('/nx_economy_reserve')){calls.push('reserve');return jsonResponse({ok:true,charged:3});}
    if(url.startsWith('https://queue.fal.run/')){calls.push('provider');assert.equal(opts.redirect,'error');assert.deepEqual(JSON.parse(opts.body),video.input);return jsonResponse({status_url:'https://queue.fal.run/fixture/requests/1/status'});}
    assert.fail('unexpected request '+url);
   },()=>({}),'https://queue.fal.run',()=>({}),s=>s,()=>'',async(e,u,r,s,receipt)=>{calls.push('receipt');row=receipt;return true;}
  );
 return {action,calls};
}
test('over-cap recheck blocks paid submission BEFORE reserve or inference',async()=>{
 const h=harness(['0.400000001','0.02']);
 const res=await h.action('nx_economy_clip',body,ctx);
 assert.equal(res.status,409);assert.deepEqual(h.calls,['history','quote']);
});
test('quote action is free and simulated paid submission is exactly once, replay recovers receipt',async()=>{
 const h=harness();
 const q=await (await h.action('nx_economy_quote',body,ctx)).json();
 assert.equal(q.video,.4);assert.equal(q.voice,.02);assert.equal(q.total,.42);assert.equal(q.cap,.46);
 assert.deepEqual(h.calls,['quote']);
 const first=await (await h.action('nx_economy_clip',body,ctx)).json();
 assert.equal(first.estimatedUsd,.4);assert.equal(first.charged,3);
 const repeat=await (await h.action('nx_economy_clip',body,ctx)).json();
 assert.equal(repeat.reused,true);
 assert.deepEqual(h.calls,['quote','history','quote','reserve','provider','receipt','history']);
});
test('API catalog and UI use the same guard',()=>{
 assert.match(code,/if \(blockedLegacyVideo\(action\)\) return jsonResponse/);
 assert.match(code,/clipModels: \[NX_ECO_VIDEO\]/);
 assert.match(code,/duration:NX_ECO_SECONDS,resolution:NX_ECO_RESOLUTION,generate_audio:false/);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/q.videoCap!==0.40\|\|q.voiceCap!==0.06\|\|q.cap!==0.46/);
 assert.match(html,/<select id="videoEngine" disabled>/);
 assert.match(html,/<select id="nxSelectMotorCusto" disabled>/);
 assert.doesNotMatch(html,/Teto de solicitação US\$ 0,60/);
});

test('new production selector exposes only 10 seconds while preserving local recovery options',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const pills=html.match(/<div class="nx-dur-pills" id="nxDurationPills"[^>]*>([\s\S]*?)<\/div>/)?.[1];
 assert.ok(pills);
 assert.deepEqual([...pills.matchAll(/data-dur="(\d+)"/g)].map(m=>m[1]),['10']);
 assert.match(pills,/aria-pressed="true"/);
 assert.match(html,/<select id="minDuration" class="nx-sr-hidden" aria-hidden="true" tabindex="-1">[\s\S]*?<option value="30">/);
 const embeddedVoice=html.match(/document\.getElementById\("btnUseVoiceInVideo"\)\?\.addEventListener\("click", async \(event\) => \{([\s\S]*?)btn\.disabled=true;/)?.[1];
 assert.ok(embeddedVoice);assert.match(embeddedVoice,/if\(sec!==10\).*?return;/);
});
