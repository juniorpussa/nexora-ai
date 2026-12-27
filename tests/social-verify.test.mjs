import test from 'node:test';import assert from 'node:assert/strict';import {onRequestPost as social} from '../functions/api/social.js';
const A='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
const env={SUPABASE_URL:'https://db.example.test',SUPABASE_ANON_KEY:'fake-anon',SUPABASE_SERVICE_ROLE_KEY:'fake-service'};
const request=(token=true)=>({env,request:new Request('https://site.example.test/api/social',{method:'POST',headers:token?{Authorization:'Bearer user'}:{},body:JSON.stringify({action:'verify-connections'})})});
const J=(d,status=200)=>new Response(JSON.stringify(d),{status});
test('checks provider identity only; isolates by user; never leaks or rotates tokens',async()=>{
 const orig=globalThis.fetch, seen=[];
 try {globalThis.fetch=async(url,init={})=>{ const u=new URL(url);seen.push(u.hostname+u.pathname);assert.equal(init.method||'GET','GET');if(u.pathname==='/auth/v1/user')return J({id:A});if(u.pathname==='/rest/v1/social_connections'){assert.equal(u.searchParams.get('user_id'),'eq.'+A);return J([
 {platform:'youtube',account_id:'yt-id',access_token:'fake-youtube',status:'connected'},
 {platform:'instagram',account_id:'ig-id',access_token:'fake-instagram',status:'connected'},
 {platform:'facebook',account_id:'fb-id',access_token:'fake-facebook',status:'connected'},
 {platform:'tiktok',account_id:'tt-id',access_token:'fake-tiktok',status:'connected',expires_at:'2000-01-01',refresh_token:'fake-refresh'}
 ])}if(u.hostname==='youtube.googleapis.com'){assert.equal(init.headers.Authorization,'Bearer fake-youtube');assert.equal(u.searchParams.get('mine'),'true');return J({items:[{id:'yt-id'}]});}if(u.hostname==='graph.facebook.com'){assert.ok(!u.searchParams.has('access_token'));return u.pathname.endsWith('ig-id')?J({error:{code:190,message:'secret'}},400):J({id:'wrong-id'});}assert.fail('unexpected '+url)};
 const r=await social(request()),d=await r.json();assert.equal(r.status,200);assert.deepEqual(d.checks,[{platform:'youtube',status:'verified'},{platform:'instagram',status:'reauth_needed'},{platform:'facebook',status:'identity_unknown'},{platform:'tiktok',status:'refresh_needed'}]);assert.ok(!JSON.stringify(d).includes('fake-'));assert.equal(seen.length,5);assert.equal((await social(request(false))).status,401);assert.equal(seen.length,5);
 }finally{globalThis.fetch=orig}
});
test('TikTok ok response, permission denial and temporary provider errors are distinct',async()=>{
 const orig=globalThis.fetch;
 try{globalThis.fetch=async(url,init)=>{let u=new URL(url);if(u.pathname==='/auth/v1/user')return J({id:A});if(u.pathname==='/rest/v1/social_connections')return J(['youtube','instagram','facebook','tiktok'].map(p=>({platform:p,account_id:p,access_token:'fake',status:'connected'})));if(u.hostname==='open.tiktokapis.com')return J({data:{user:{open_id:'tiktok'}},error:{code:'ok'}});if(u.hostname==='youtube.googleapis.com')return J({},503);if(u.pathname.endsWith('instagram'))return J({error:{code:10}},403);return J({id:'facebook'})};
 const d=await(await social(request())).json();assert.deepEqual(d.checks.map(x=>x.status),['unavailable','permission_needed','verified','verified']);assert.equal(d.checks[0].diagnostic,'HTTP 503');
 }finally{globalThis.fetch=orig}
});
