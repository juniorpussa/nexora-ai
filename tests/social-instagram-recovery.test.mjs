import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestPost as social} from '../functions/api/social.js';
const uid='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',id='cccccccc-3333-4333-8333-cccccccccccc';
const env={SUPABASE_URL:'https://db.example.test',SUPABASE_ANON_KEY:'fake-anon',SUPABASE_SERVICE_ROLE_KEY:'fake-service',META_APP_ID:'fake-id',META_APP_SECRET:'fake-secret',IG_POLL_MS:0};
const J=(d,status=200)=>new Response(JSON.stringify(d),{status});
function req(){return {env,request:new Request('https://site.example.test/api/social',{method:'POST',headers:{Authorization:'Bearer user'},body:JSON.stringify({action:'run-due'})})};}
async function scenario({marker=null,platform='instagram',states=['FINISHED'],publishLost=false,checkpointFail=false,facebookResponse={id:'fb-post'},finishFail=false}={},run){
 const orig=globalThis.fetch;let row={id,user_id:uid,platform,media_type:'video',media_url:'https://media.example.test/watch.mp4',caption:'Test',status:'pending',external_post_id:marker,scheduled_for:'2026-01-01',claimed_at:null};let creates=0,publishes=0,checks=0;const checkpoints=[];
 try{globalThis.fetch=async(url,init={})=>{const u=new URL(url),method=init.method||'GET';if(u.pathname==='/auth/v1/user')return J({id:uid});if(u.pathname==='/rest/v1/scheduled_posts'){
 if(method==='GET'){assert.equal(u.searchParams.get('user_id'),'eq.'+uid);return J(row.status==='pending'?[{id}]:[]);}
 const b=JSON.parse(init.body);assert.equal(u.searchParams.get('user_id'),'eq.'+uid);if(b.claimed_at){row.claimed_at=b.claimed_at;return J([row]);}
 if(!b.status){assert.equal(u.searchParams.get('status'),'eq.pending');checkpoints.push(b.external_post_id);if(checkpointFail)return J({},503);row.external_post_id=b.external_post_id;return J([{id,external_post_id:row.external_post_id}]);}
 if(finishFail && row.external_post_id?.startsWith("nx-attempt:") && b.status==="published")return J({},503);row={...row,...b};return J([row]);
 }if(u.pathname==='/rest/v1/social_connections')return J([{platform,account_id:'account-id',access_token:'fake-token',status:'connected'}]);
 if(u.hostname==='media.example.test')return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'video/mp4'}});
 if(u.hostname==='graph-video.facebook.com'){assert.equal(method,'POST');publishes++;return J(facebookResponse);}
 if(u.hostname==='graph.facebook.com'&&u.pathname.endsWith('/media')){creates++;return J({id:'container'});}
 if(u.hostname==='graph.facebook.com'&&u.pathname.endsWith('/media_publish')){publishes++;assert.equal(row.external_post_id,'ig-publishing:container');return publishLost?J({},503):J({id:'published-id'});}
 if(u.hostname==='graph.facebook.com'&&u.pathname.endsWith('/container')){const s=states[Math.min(checks++,states.length-1)];return J({status_code:s});}
 assert.fail('unexpected request '+u.pathname);
 };await run(async()=>{const r=await social(req());assert.ok([200,503].includes(r.status));return r.json()},()=>({row,creates,publishes,checks,checkpoints}));}finally{globalThis.fetch=orig;}
}
test('Instagram pending container is persisted, then reused, with no duplicate media or publish',async()=>scenario({states:['IN_PROGRESS','IN_PROGRESS','IN_PROGRESS','IN_PROGRESS','IN_PROGRESS','FINISHED']},async(run,s)=>{assert.equal((await run()).processing,1);assert.equal(s().row.external_post_id,'ig-container:container');assert.equal(s().publishes,0);assert.equal((await run()).published,1);assert.equal(s().creates,1);assert.equal(s().publishes,1);assert.equal(s().row.external_post_id,'published-id');}));
test('lost Instagram publish response is reconciled without resubmission',async()=>scenario({states:['FINISHED','PUBLISHED'],publishLost:true},async(run,s)=>{assert.equal((await run()).processing,1);assert.equal(s().row.external_post_id,'ig-publishing:container');assert.equal((await run()).published,1);assert.equal(s().creates,1);assert.equal(s().publishes,1);}));
test('failed checkpoint never reaches Instagram publish endpoint',async()=>scenario({checkpointFail:true},async(run,s)=>{assert.equal((await run()).failed,1);assert.equal(s().publishes,0);}));
test('unconfirmed prior Instagram send is not automatically repeated',async()=>scenario({marker:'ig-publishing:container',states:['FINISHED']},async(run,s)=>{assert.equal((await run()).failed,1);assert.equal(s().creates,0);assert.equal(s().publishes,0);assert.equal(s().row.external_post_id,'ig-publishing:container');}));
test('Facebook cannot mark missing publish receipt as success',async()=>scenario({platform:'facebook',facebookResponse:{}},async(run,s)=>{assert.equal((await run()).failed,1);assert.equal(s().publishes,1);assert.equal(s().row.status,'failed');}));

test('lost database finalization on Facebook never returns published or resends automatically',async()=>scenario({platform:'facebook',finishFail:true},async(run,s)=>{let first=await run();assert.equal(first.ok,false);assert.equal(first.unconfirmed,1);assert.equal(first.published,0);assert.equal(s().publishes,1);assert.match(s().row.external_post_id,/^nx-attempt:/);let next=await run();assert.equal(next.failed,1);assert.equal(s().publishes,1);assert.equal(s().row.status,'failed');}));
test('existing send marker on YouTube is never dispatched again',async()=>scenario({platform:'youtube',marker:'nx-attempt:'+id},async(run,s)=>{assert.equal((await run()).failed,1);assert.equal(s().publishes,0);assert.match(s().row.error_message,/não haverá reenvio/);}));
