import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createNativeDownloadHandler} from '../functions/_lib/native-render-download.js';
const owner='00000000-0000-4000-8000-000000000001',job='00000000-0000-4000-8000-000000000002',lease='00000000-0000-4000-8000-000000000003',bytes=Buffer.from('mock verified output');
const sha=createHash('sha256').update(bytes).digest('hex');
const row={job_id:job,job_status:'succeeded',result_object:owner+'/native-render/'+job+'/'+lease+'.mp4',result_sha256:sha,result_bytes:bytes.length};
const env={NATIVE_RENDER_DOWNLOAD_ENABLED:'true',SUPABASE_URL:'https://project.supabase.co',SUPABASE_ANON_KEY:'anon-mock',SUPABASE_SERVICE_ROLE_KEY:'service-mock'};
function fixture({rows=[row],content=bytes,authStatus=200,storageStatus=200}={}){
 const calls=[];
 const handler=createNativeDownloadHandler({fetcher:async(u,opts)=>{
  calls.push(u);assert.equal(opts.redirect,'manual');
  if(u.endsWith('/auth/v1/user')){assert.equal(opts.headers.authorization,'Bearer user-token');return Response.json({id:owner},{status:authStatus});}
  assert.equal(opts.headers.authorization,'Bearer service-mock');
  if(u.endsWith('/nx_render_status')){assert.deepEqual(JSON.parse(opts.body),{p_owner:owner,p_job:job});return Response.json(rows);}
  assert.equal(u,'https://project.supabase.co/storage/v1/object/authenticated/nexora-private-media/'+row.result_object);
  return new Response(content,{status:storageStatus});
 }});
 const run=(q='?job='+job,e=env,auth='Bearer user-token')=>handler({env:e,request:new Request('https://nexoramotion.com/api/native-render-download'+q,{headers:auth?{authorization:auth}:{}})});
 return {calls,run};
}
test('download disabled and unauthenticated callers touch no data',async()=>{
 const f=fixture();assert.equal((await f.run(undefined,{})).status,404);assert.equal((await f.run(undefined,env,'')).status,401);assert.equal(f.calls.length,0);
});
test('complete owned object returned as private no-store attachment',async()=>{
 const f=fixture(),r=await f.run();assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'video/mp4');assert.match(r.headers.get('content-disposition'),/^attachment;/);assert.match(r.headers.get('cache-control'),/no-store/);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
});
test('cross-owner result, pending job and forged storage path cannot download',async()=>{
 for(const [rows,status] of [[[],404],[[{...row,job_status:'running'}],409],[[{...row,result_object:job+'/native-render/'+owner+'/'+lease+'.mp4'}],503],[[{...row,result_object:row.result_object.replace(lease,'../secret')}],503]]){
  const f=fixture({rows});assert.equal((await f.run()).status,status);assert.equal(f.calls.length,2);
 }
});
test('reject owner override and expired auth',async()=>{
 const f=fixture();assert.equal((await f.run('?job='+job+'&owner='+owner)).status,400);assert.equal(f.calls.length,0);
 const a=fixture({authStatus:401});assert.equal((await a.run()).status,401);assert.equal(a.calls.length,1);
});
test('unexpected size, changed bytes and storage redirect fail closed',async()=>{
 for(const f of [fixture({content:Buffer.concat([bytes,Buffer.from('x')])}),fixture({content:Buffer.alloc(bytes.length)}),fixture({storageStatus:302})])
  assert.equal((await f.run()).status,503);
});
