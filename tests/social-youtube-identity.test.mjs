import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestPost as api,onRequestGet as callback} from '../functions/api/social.js';
const A='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa', I='bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb';
const channel='UC'+'a'.repeat(22), other='UC'+'b'.repeat(22);
const env={SUPABASE_URL:'https://db.example.test',SUPABASE_ANON_KEY:'mock-anon',SUPABASE_SERVICE_ROLE_KEY:'mock-service',SOCIAL_STATE_SECRET:'mock-state',YOUTUBE_CLIENT_ID:'mock-client',YOUTUBE_CLIENT_SECRET:'mock-secret'};
const req=(body,auth=true)=>({env,request:new Request('https://site.example.test/api/social',{method:'POST',headers:auth?{Authorization:'Bearer mock-user'}:{},body:JSON.stringify(body)})});
const J=(data,status=200)=>new Response(JSON.stringify(data),{status});
const channelData=(id=channel)=>({id,snippet:{title:'Nexora.ai_Digital',customUrl:'@Nexora.ai_Digital'}});
async function fixture(opts,fn){
 let row={id:I,user_id:A,platform:'youtube',status:'connected',account_id:'youtube-account',account_name:'YouTube Conectado',access_token:'mock-access',refresh_token:'mock-refresh',expires_at:new Date(Date.now()+3600000).toISOString(),updated_at:'2026-12-26T00:00:00.000Z',...(opts.row||{})},writes=0,lookups=0,tokenPosts=0;
 let orig=globalThis.fetch;
 try {
 globalThis.fetch=async(url,init={})=>{
  const u=new URL(url); const method=init.method||'GET';
  if(u.pathname==='/auth/v1/user')return J({id:A});
  if(u.hostname==='oauth2.googleapis.com'){tokenPosts++;assert.equal(method,'POST');return J({access_token:'mock-new',refresh_token:'mock-refresh-new',expires_in:3600});}
  if(u.hostname==='youtube.googleapis.com'){
    lookups++;assert.equal(method,'GET');assert.equal(init.redirect,'manual');assert.equal(u.searchParams.get('mine'),'true');
    return J(opts.channels??{items:[channelData()]},opts.providerStatus||200);
  }
  if(u.pathname==='/rest/v1/social_connections'){
    if(method==='GET'){assert.equal(u.searchParams.get('user_id'),'eq.'+A);return J([row]);}
    writes++;
    if(method==='PATCH'){
      assert.equal(u.searchParams.get('user_id'),'eq.'+A);assert.equal(u.searchParams.get('id'),'eq.'+I);assert.equal(u.searchParams.get('platform'),'eq.youtube');assert.equal(u.searchParams.get('account_id'),'eq.youtube-account');assert.equal(u.searchParams.get('updated_at'),'eq.'+row.updated_at);
      const patch=JSON.parse(init.body);assert.deepEqual(Object.keys(patch).sort(),['account_id','account_name','updated_at']);assert.equal(patch.account_id,channel);
      if(opts.conflict)return J([]);
      row={...row,...patch};return J([{id:I,account_id:row.account_id,account_name:row.account_name}]);
    }
    if(method==='POST'){const body=JSON.parse(init.body);assert.equal(body[0].user_id,A);assert.equal(body[0].account_id,channel);row={...row,...body[0]};return J([row]);}
  }
  assert.fail('unexpected '+method+' '+u.hostname+u.pathname);
 };
 await fn(()=>({row,writes,lookups,tokenPosts}));
 }finally{globalThis.fetch=orig;}
}
test('legacy placeholder check returns provider candidate but is read-only and never leaks tokens',()=>fixture({},async s=>{
 const r=await api(req({action:'verify-connections'}));const d=await r.json();assert.equal(r.status,200);
 assert.deepEqual(d.checks[0],{platform:'youtube',status:'identity_unknown',diagnostic:'YOUTUBE_CONFIRMAR_CANAL',candidate:{id:channel,title:'Nexora.ai_Digital',handle:'@Nexora.ai_Digital'}});
 assert.equal(s().writes,0);assert.equal(s().tokenPosts,0);assert(!JSON.stringify(d).includes('mock-'));
}));
test('explicit confirmation binds real channel to own legacy row without altering tokens',()=>fixture({},async s=>{
 const r=await api(req({action:'repair-youtube-identity',channelId:channel}));const d=await r.json();
 assert.equal(r.status,200);assert.equal(d.checks[0].status,'verified');assert.equal(s().row.account_id,channel);assert.equal(s().row.access_token,'mock-access');assert.equal(s().row.refresh_token,'mock-refresh');assert.equal(s().writes,1);assert.equal(s().tokenPosts,0);
}));
test('different channel ID, concurrent change, real stored ID, expired token and unauthenticated caller never bind incorrectly',async()=>{
 await fixture({},async s=>{assert.equal((await api(req({action:'repair-youtube-identity',channelId:other}))).status,409);assert.equal(s().writes,0);assert.equal((await api(req({action:'repair-youtube-identity',channelId:channel},false))).status,401);});
 await fixture({conflict:true},async s=>{assert.equal((await api(req({action:'repair-youtube-identity',channelId:channel}))).status,409);assert.equal(s().row.account_id,'youtube-account');});
 await fixture({row:{account_id:other}},async s=>{assert.equal((await api(req({action:'repair-youtube-identity',channelId:channel}))).status,409);assert.equal(s().lookups,0);assert.equal(s().writes,0);});
 await fixture({row:{expires_at:'2000-01-01T00:00:00Z'}},async s=>{assert.equal((await api(req({action:'repair-youtube-identity',channelId:channel}))).status,409);assert.equal(s().lookups,0);assert.equal(s().writes,0);});
});
test('no candidate is offered for empty, ambiguous, paginated or rejected channel list',async()=>{
 for(const options of [{channels:{items:[]}},{channels:{kind:'youtube#channelListResponse',pageInfo:{totalResults:0}}},{channels:{items:[channelData(),channelData(other)]}},{channels:{items:[channelData()],nextPageToken:'next'}},{providerStatus:403},{providerStatus:302}]){
  await fixture(options,async s=>{let r=await api(req({action:'verify-connections'}));let d=await r.json();assert(!d.checks[0].candidate);assert.notEqual(d.checks[0].status,'verified');assert.equal((await api(req({action:'repair-youtube-identity',channelId:channel}))).status,409);assert.equal(s().writes,0);});
 }
});
async function simulateCallback(){
 const r=await api(req({action:'oauth-start',platform:'youtube'}));assert.equal(r.status,200);const d=await r.json();const state=new URL(d.url).searchParams.get('state');
 const cookie=r.headers.get('set-cookie').split(';')[0];
 return callback({env,request:new Request('https://site.example.test/api/social?action=oauth-callback&platform=youtube&'+new URLSearchParams({state,code:'mock-code'}),{headers:{cookie}})});
}
test('OAuth callback never overwrites previous connection with fabricated channel ID',async()=>{
 for(const opts of [{channels:{items:[]}},{channels:{items:[channelData(),channelData(other)]}},{providerStatus:503}]){
  await fixture(opts,async s=>{const r=await simulateCallback();assert.match(r.headers.get('location'),/social_error=YOUTUBE_IDENTIDADE_NAO_CONFIRMADA/);assert.equal(s().writes,0);assert.equal(s().row.account_id,'youtube-account');});
 }
 await fixture({},async s=>{const r=await simulateCallback();assert.match(r.headers.get('location'),/social_connected=youtube/);assert.equal(s().writes,1);assert.equal(s().row.account_id,channel);});
});
