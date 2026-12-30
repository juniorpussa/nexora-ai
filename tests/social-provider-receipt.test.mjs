import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestPost as social} from '../functions/api/social.js';
const A='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa', B='bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb', P='cccccccc-3333-4333-8333-cccccccccccc';
const env={SUPABASE_URL:'https://db.example.test',SUPABASE_ANON_KEY:'fake-anon',SUPABASE_SERVICE_ROLE_KEY:'fake-service',META_APP_SECRET:'fake-secret'};
const J=(d,status=200)=>new Response(JSON.stringify(d),{status});
async function check({platform='youtube',id=platform==='youtube'?'Abc12345_-Z':'123456789',post={},conn={},provider,token=true,postId=P,expectHTTP=200,expected,providerCalls=1}={}){
 const old=globalThis.fetch, seen=[];
 try{
  globalThis.fetch=async(url,init={})=>{
   const u=new URL(url);assert.equal(init.method||'GET','GET','receipt check cannot mutate anything');
   if(u.pathname==='/auth/v1/user')return J({id:A});
   if(u.pathname==='/rest/v1/scheduled_posts'){
    assert.equal(u.searchParams.get('user_id'),'eq.'+A);assert.equal(u.searchParams.get('id'),'eq.'+P);
    return J([{id:P,user_id:A,platform,status:'published',external_post_id:id,...post}]);
   }
   if(u.pathname==='/rest/v1/social_connections'){
    assert.equal(u.searchParams.get('user_id'),'eq.'+A);assert.equal(u.searchParams.get('platform'),'eq.'+platform);
    return J([{user_id:A,platform,account_id:'123',access_token:'fake-token',status:'connected',...conn}]);
   }
   seen.push(u.hostname);assert.equal(init.redirect,'manual');assert.equal(init.headers.Authorization,'Bearer fake-token');
   assert.ok(!u.searchParams.has('access_token'));assert.ok(!u.toString().includes('fake-token'));
   if(platform==='youtube'){assert.equal(u.hostname,'youtube.googleapis.com');assert.equal(u.searchParams.get('id'),id);}
   else{assert.equal(u.hostname,'graph.facebook.com');assert.ok(u.pathname.endsWith('/'+id));assert.match(u.searchParams.get('appsecret_proof'),/^[a-f0-9]{64}$/);}
   return typeof provider==='function'?provider():J(provider);
  };
  const r=await social({env,request:new Request('https://site.example.test/api/social',{method:'POST',headers:token?{Authorization:'Bearer user'}:{},body:JSON.stringify({action:'provider-post-receipt',postId,externalId:'injected',platform:'injected'})})});
  const d=await r.json();assert.equal(r.status,expectHTTP,JSON.stringify(d));assert.equal(seen.length,providerCalls);
  if(expected){assert.equal(d.status,expected);assert.equal(d.postId,P);assert.equal(d.platform,platform);}
  assert.ok(!JSON.stringify(d).includes('fake-'));assert.ok(!JSON.stringify(d).includes('sensitive'));
 }finally{globalThis.fetch=old;}
}
const yt=(uploadStatus='processed',privacyStatus='public',channelId='123',id='Abc12345_-Z')=>({items:[{id,snippet:{channelId},status:{uploadStatus,privacyStatus}}]});
test('YouTube public verified only for exact stored video and current channel',async()=>check({provider:yt(),expected:'public_confirmed'}));
test('YouTube distinguishes private, unlisted, processing and rejected',async()=>{
 for(const [upload,privacy,expected] of [['processed','private','nonpublic'],['processed','unlisted','nonpublic'],['uploaded','public','processing'],['rejected','public','provider_failed'],['unknown','public','found']])await check({provider:yt(upload,privacy),expected});
});
test('YouTube missing video and different channel cannot be public-confirmed',async()=>{
 await check({provider:yt('processed','public','999'),expected:'identity_unknown'});
 await check({provider:yt('processed','public','123','WrongVideo1'),expected:'not_confirmed'});
 await check({provider:{items:[]},expected:'not_confirmed'});
});
test('Meta matches ID and owner but does not claim public visibility',async()=>{
 await check({platform:'instagram',provider:{id:'123456789',owner:{id:'123'}},expected:'found'});
 await check({platform:'facebook',provider:{id:'123456789',from:{id:'123'}},expected:'found'});
 await check({platform:'instagram',provider:{id:'123456789',owner:{id:'999'}},expected:'identity_unknown'});
 await check({platform:'facebook',provider:{id:'999',from:{id:'123'}},expected:'not_confirmed'});
});
test('provider failures and permission errors are redacted, no retry or redirect',async()=>{
 for(const [status,data,expected] of [[401,{},'reauth_needed'],[403,{},'permission_needed'],[400,{error:{code:190,message:'sensitive'}},'reauth_needed'],[400,{error:{code:10,message:'sensitive'}},'permission_needed'],[503,{message:'sensitive'},'unavailable'],[302,{},'unavailable']])await check({platform:'instagram',provider:()=>J(data,status),expected});
});
test('expired or foreign connection does not call provider',async()=>{
 await check({conn:{expires_at:'2000-01-01'},expected:'reauth_needed',providerCalls:0});
 await check({conn:{user_id:B},expected:'reauth_needed',providerCalls:0});
});
test('foreign, pending, missing receipt, invalid and unauthenticated requests are rejected',async()=>{
 for(const args of [{post:{user_id:B}},{post:{status:'pending'}},{post:{external_post_id:null}},{post:{platform:'tiktok'}},{post:{external_post_id:'https://evil.example'}}])await check({...args,expectHTTP:404,providerCalls:0});
 await check({postId:'not-uuid',expectHTTP:400,providerCalls:0});
 await check({token:false,expectHTTP:401,providerCalls:0});
});
