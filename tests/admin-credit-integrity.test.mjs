import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const helper = readFileSync(new URL('../functions/_lib/bounded-body.js', import.meta.url),'utf8');
const source = readFileSync(new URL('../functions/api/me.js', import.meta.url),'utf8')
  .replace('"../_lib/bounded-body.js"', JSON.stringify('data:text/javascript;base64,'+Buffer.from(helper).toString('base64')));
const api = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const actor='11111111-1111-4111-8111-111111111111', target='22222222-2222-4222-8222-222222222222', requestId='33333333-3333-4333-8333-333333333333';
const env={SUPABASE_URL:'https://database.invalid',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'server',ADMIN_EMAIL:'admin@example.invalid'};
const body={targetUserId:target,amount:60,requestId,planName:'Pro',description:'Test'};
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json'}});
function mock({admin=true, rpc=[{ok:true,applied:true,new_balance:106}], rpcStatus=200, profileStatus=200}={}) {
  const calls=[];
  globalThis.fetch=async (url,init={})=>{
    calls.push({url,init});
    if(url.endsWith('/auth/v1/user')) return json({id:actor,email:env.ADMIN_EMAIL});
    if(url.includes('/profiles?id=eq.')) return json([{id:actor,is_admin:admin,credits:46}],profileStatus);
    if(url.endsWith('/rpc/nx_admin_credit_adjust')) return json(rpc,rpcStatus);
    if(url.includes('/credit_ledger?')) return json([]);
    if(url.includes('/profiles?')) return json([]);
    throw Error('Unexpected network request: '+url);
  };
  return calls;
}
function post(b=body,auth=true){return api.onRequestPost({env,request:new Request('https://app.invalid/api/me',{method:'POST',headers:auth?{Authorization:'Bearer token'}:{},body:JSON.stringify(b)})});}
test('admin adjustment uses exactly one atomic RPC and forwards all parameters',async()=>{
  const calls=mock(); const r=await post(); assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{ok:true,applied:true,newBalance:106});
  assert.equal(r.headers.get('cache-control'),'no-store');
  assert.deepEqual(JSON.parse(calls[2].init.body),{p_actor:actor,p_target:target,p_amount:60,p_plan:'Pro',p_description:'Test',p_request:requestId});
  assert.equal(calls.length,3);
});
test('a matching ADMIN_EMAIL does not bypass protected profile',async()=>{
  const c=mock({admin:false}); assert.equal((await post()).status,403); assert.equal(c.length,2);
  const g=await api.onRequestGet({env,request:new Request('https://app.invalid/api/me',{headers:{Authorization:'Bearer token'}})});
  assert.equal((await g.json()).user.is_admin,false);
  assert.ok(!c.some(x=>x.init.method==='PATCH'));
});
test('invalid, absent or unsafe operation details never call RPC',async()=>{
  for(const b of [{...body,requestId:undefined},{...body,amount:'60'},{...body,amount:1.2},{...body,amount:0},{...body,targetUserId:'x'},{...body,planName:'x'.repeat(121)},null,[],{...body,description:'x'.repeat(9000)}]){
    const c=mock();const r=await post(b);assert.ok([400,413].includes(r.status));assert.equal(c.length,2);
  }
});
test('retry returns original balance without claiming another application',async()=>{
  const c=mock({rpc:[{ok:true,applied:false,new_balance:106}]});
  assert.deepEqual(await (await post()).json(),{ok:true,applied:false,newBalance:106});assert.equal(c.length,3);
});
test('rejects overdraw and conflicting operation, no fallback',async()=>{
  for(const reason of ['insufficient','conflict']){
    const c=mock({rpc:[{ok:false,applied:false,reason}]});assert.equal((await post()).status,409);assert.equal(c.length,3);
  }
});
test('RPC permission failure or malformed success does not mutate outside transaction',async()=>{
  for(const args of [{rpcStatus:403,rpc:{message:'private details'}},{rpc:[{}]}]){
    const c=mock(args);const r=await post();assert.equal(r.status,502);assert.equal(c.length,3);assert.ok(!(await r.text()).includes('private details'));
  }
});
test('database profile failure cannot become an admin or fabricated balance',async()=>{
  const c=mock({profileStatus:500});assert.equal((await post()).status,502);assert.equal(c.length,2);
  const g=await api.onRequestGet({env,request:new Request('https://app.invalid/api/me',{headers:{Authorization:'Bearer token'}})});
  assert.equal(g.status,500);assert.ok(!c.some(x=>x.init.method==='PATCH'||x.init.method==='POST'));
});
test('anonymous adjustment rejected before network',async()=>{const c=mock();assert.equal((await post(body,false)).status,401);assert.equal(c.length,0);});
