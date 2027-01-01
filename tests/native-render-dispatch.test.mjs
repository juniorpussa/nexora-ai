import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatchNewNativeRender} from '../functions/_lib/native-render-dispatch.js';
const ownerId='cccccccc-cccc-4ccc-8ccc-cccccccccccc',jobId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const now=()=>Date.parse('2027-01-01T15:00:00Z');
const staged={jobId,status:'queued',created:true};
const accessType='urn:ietf:params:oauth:token-type:access_token';
const operation='projects/887485203077/locations/us-central1/operations/abc-123';
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const privateKey=Buffer.from(await crypto.subtle.exportKey('pkcs8',pair.privateKey)).toString('base64');
const env={NATIVE_RENDER_DISPATCH_ENABLED:'true',NATIVE_RENDER_DISPATCH_PRIVATE_KEY:privateKey,SUPABASE_URL:'https://yrpadvybfhqwgdtcsxas.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'fake-service-token'};
const response=x=>Response.json(x);
function fixture(change={}){
 const calls=[];let reserved=false;
 const fetcher=async(url,opts)=>{
  const body=JSON.parse(opts.body); const path=new URL(url).pathname;
  const kind=path.endsWith('/token')?'sts':path.endsWith(':generateAccessToken')?'iam':path.endsWith('nx_render_reserve_dispatch')?'reserve':path.endsWith(':run')?'run':path.endsWith('nx_render_record_dispatch')?'record':'unknown';
  calls.push({kind,url,opts,body});
  if(Object.hasOwn(change,kind))return change[kind]({body,calls});
  switch(kind){
   case 'sts':return response({access_token:'federated-token',token_type:'Bearer',issued_token_type:accessType,expires_in:300});
   case 'iam':return response({accessToken:'short-lived-token',expireTime:new Date(now()+300000).toISOString()});
   case 'reserve':if(reserved)return response(false);reserved=true;return response(true);
   case 'run':return response({name:operation});
   case 'record':return response(true);
   default:throw Error('unexpected');
  }
 };
 const dispatch=(overrides={})=>dispatchNewNativeRender({env,ownerId,staged,fetcher,now,...overrides});
 return {dispatch,calls,kinds:()=>calls.map(x=>x.kind)};
}
test('disabled, stale, bad owner and non-new submissions have no effects',async()=>{
 const f=fixture();assert.equal((await f.dispatch({env:{}})).status,'disabled');
 for(const s of [{...staged,created:false},{...staged,status:'running'},{...staged,jobId:'x'},{status:'owner_busy'}])assert.equal((await f.dispatch({staged:s})).status,'not_new');
 assert.equal((await f.dispatch({ownerId:'x'})).status,'rejected'); assert.deepEqual(f.calls,[]);
});
test('exact audience, signature, credentials, owner reservation and immutable job target',async()=>{
 const f=fixture();assert.deepEqual(await f.dispatch(),{status:'accepted',jobId});
 assert.deepEqual(f.kinds(),['sts','iam','reserve','run','record']);
 const [s,i,b,r,a]=f.calls;
 assert.equal(s.url,'https://sts.googleapis.com/v1/token');assert.equal(s.opts.headers.authorization,undefined);
 const [header,payload,sig]=s.body.subjectToken.split('.');
 const decoded=x=>JSON.parse(Buffer.from(x,'base64url').toString());
 assert.deepEqual(decoded(header),{alg:'RS256',typ:'JWT',kid:'nexora-dispatch-2027-01-v1'});
 const p=decoded(payload);assert.equal(p.iss,'https://nexoramotion.com/native-render-dispatch');assert.equal(p.sub,'nexora-cloudflare-production-dispatch-v1');assert.equal(p.aud,'https:'+s.body.audience);assert.equal(p.exp-p.iat,300);assert.ok(p.jti);
 assert.equal(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pair.publicKey,Buffer.from(sig,'base64url'),new TextEncoder().encode(header+'.'+payload)),true);
 assert.equal(i.opts.headers.authorization,'Bearer federated-token');assert.equal(i.body.lifetime,'300s');assert.match(i.url,/nexora-render-dispatcher@nexora-motion\.iam\.gserviceaccount\.com:generateAccessToken$/);
 assert.deepEqual(b.body,{p_owner:ownerId,p_job:jobId});assert.equal(b.opts.headers.apikey,'fake-service-token');
 assert.equal(r.url,'https://run.googleapis.com/v2/projects/nexora-motion/locations/us-central1/jobs/nexora-native-render:run');assert.equal(r.opts.headers.authorization,'Bearer short-lived-token');assert.equal(r.opts.headers.apikey,undefined);
 assert.deepEqual(r.body,{overrides:{containerOverrides:[{name:'worker',env:[{name:'NATIVE_RENDER_JOB_ID',value:jobId}]}]}});
 assert.deepEqual(a.body,{p_owner:ownerId,p_job:jobId,p_operation:operation});
 assert.ok(f.calls.every(x=>x.opts.redirect==='manual'&&x.opts.signal));
});
test('parallel replay only dispatches once under atomic reservation mock',async()=>{
 const f=fixture(),results=await Promise.all([f.dispatch(),f.dispatch()]);
 assert.deepEqual(results.map(x=>x.status).sort(),['accepted','not_reserved']);assert.equal(f.kinds().filter(x=>x==='run').length,1);
});
for(const [name,change,expected,kinds] of [
 ['STS HTTP error',{sts:()=>new Response('sensitive',{status:403})},'not_started',['sts']],
 ['STS redirect',{sts:()=>new Response(null,{status:302,headers:{location:'https://example.com'}})},'not_started',['sts']],
 ['STS invalid token',{sts:()=>response({access_token:'bad\nheader',token_type:'Bearer',issued_token_type:accessType,expires_in:300})},'not_started',['sts']],
 ['STS oversized',{sts:()=>new Response('a'.repeat(65537))},'not_started',['sts']],
 ['IAM denied',{iam:()=>new Response(null,{status:403})},'not_started',['sts','iam']],
 ['IAM expiry too far',{iam:()=>response({accessToken:'short-token',expireTime:new Date(now()+3600000).toISOString()})},'not_started',['sts','iam']],
 ['no reserve',{reserve:()=>response(false)},'not_reserved',['sts','iam','reserve']],
 ['malformed reserve',{reserve:()=>response('true')},'not_reserved',['sts','iam','reserve']],
 ['reservation connection loss',{reserve:()=>{throw Error('connection lost');}},'reservation_unknown',['sts','iam','reserve']],
 ['run connection loss',{run:()=>{throw Error('sensitive');}},'dispatch_unknown',['sts','iam','reserve','run']],
 ['run wrong operation',{run:()=>response({name:'projects/other/locations/us-central1/operations/123'})},'dispatch_unknown',['sts','iam','reserve','run']],
 ['run failed',{run:()=>response({name:operation,error:{message:'secret'}})},'dispatch_unknown',['sts','iam','reserve','run']],
 ['record failed',{record:()=>response(false)},'ack_unrecorded',['sts','iam','reserve','run','record']],
 ['record connection lost',{record:()=>{throw Error('connection lost');}},'ack_unrecorded',['sts','iam','reserve','run','record']]
])test(name,async()=>{const f=fixture(change);assert.deepEqual(await f.dispatch(),{status:expected,jobId});assert.deepEqual(f.kinds(),kinds);});
test('wrong Supabase project or malformed key never sends credentials',async()=>{
 const f=fixture();for(const e of [{...env,SUPABASE_URL:'https://other.supabase.co'},{...env,NATIVE_RENDER_DISPATCH_PRIVATE_KEY:'bad'},{...env,SUPABASE_ANON_KEY:env.SUPABASE_SERVICE_ROLE_KEY}])assert.equal((await f.dispatch({env:e})).status,'not_started');assert.deepEqual(f.calls,[]);
});
