import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import cryptoNode from 'node:crypto';
import {createRequire} from 'node:module';
import {createNativeWorkerHandler} from '../functions/_lib/native-render-worker.js';
const require=createRequire(import.meta.url);
const {worker}=require('../tools/native-render-worker.cjs');
const {sealInputs}=require('../tools/native-render-input-integrity.cjs');
const {MODEL}=require('../tools/native-render-asr.cjs');
const job='00000000-0000-4000-8000-000000000001',owner='00000000-0000-4000-8000-000000000002',lease='00000000-0000-4000-8000-000000000003';
const hash=b=>cryptoNode.createHash('sha256').update(b).digest('hex');
const now=1800000000000,env={NATIVE_RENDER_WORKER_ENABLED:'true',NATIVE_RENDER_LEASE_SECRET:'a'.repeat(64),SUPABASE_URL:'https://project.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'service-mock',SUPABASE_ANON_KEY:'anon-mock'};
const url='https://nexoramotion.com/api/native-render-worker';
const box=(type,size)=>{const b=Buffer.alloc(size);b.writeUInt32BE(size);b.write(type,4);return b;};
// Shape-only fixtures, not playable MP4. The actual codec was tested separately.
const mp4=Buffer.concat([box('ftyp',24),box('moov',16),box('mdat',32)]);
const req=(a,method='POST',body,headers={})=>new Request(url+'?action='+a,{method,headers:{authorization:'Bearer identity',...headers},...(body!==undefined?{body}: {})});
function fixture({digest='d'.repeat(64),files={},claimable=true,auth=true,corrupt=false,redirect=false}={}){
 const calls=[],objects=new Map(),status={value:'queued'};
 const f=createNativeWorkerHandler({clock:()=>now,authenticate:async r=>auth&&['Bearer identity','Bearer mock.identity.token'].includes(r.headers.get('authorization')),
  fetcher:async(u,opts)=>{
    calls.push({u,method:opts.method});
    assert.equal(opts.redirect,'manual');assert.equal(opts.headers.authorization,'Bearer service-mock');
    if(redirect)return new Response(null,{status:302,headers:{location:'https://evil.example'}});
    if(u.endsWith('/nx_render_claim')){
      assert.deepEqual(JSON.parse(opts.body),{p_job:job});
      if(!claimable||status.value!=='queued')return Response.json([]);
      status.value='running';return Response.json([{job_id:job,owner_id:owner,input_sha256:digest,lease_token:lease,lease_until:new Date(now+600000).toISOString()}]);
    }
    if(u.endsWith('/nx_render_status')){
      assert.deepEqual(JSON.parse(opts.body),{p_owner:owner,p_job:job});
      return Response.json([{job_id:job,job_status:status.value}]);
    }
    if(u.endsWith('/nx_render_complete')){
      assert.deepEqual(JSON.parse(opts.body),{p_job:job,p_lease:lease,p_result_sha256:hash(mp4),p_result_bytes:mp4.length});
      status.value='succeeded';return Response.json(true);
    }
    if(u.endsWith('/nx_render_fail')){
      const data=JSON.parse(opts.body);assert.equal(data.p_job,job);assert.equal(data.p_lease,lease);
      status.value='failed';status.failure=data.p_error;return Response.json(true);
    }
    const prefix='https://project.supabase.co/storage/v1/object/';
    assert.ok(u.startsWith(prefix));
    const object=owner+'/native-render/'+job+'/'+lease+'.mp4';
    if(opts.method==='POST'){
      assert.equal(u,prefix+'nexora-private-media/'+object);
      assert.equal(opts.headers['x-upsert'],'false');
      assert.ok(!objects.has(object));objects.set(object,Buffer.from(opts.body));return Response.json({Key:object});
    }
    if(u===prefix+'authenticated/nexora-private-media/'+object){
      const b=objects.get(object);assert.ok(b);
      return new Response(corrupt?Buffer.concat([b,Buffer.from('x')]):b,{headers:{'content-length':String(b.length)}});
    }
    const pre=prefix+'authenticated/nexora-private-media/'+owner+'/native-input/'+digest+'/';
    assert.ok(u.startsWith(pre));const b=files[u.slice(pre.length)];
    if(!b)return new Response(null,{status:404});
    return new Response(b,{headers:{'content-length':String(b.length)}});
  }});
 const handle=(request,override=env)=>f({request,env:override});
 const claim=async()=>{const r=await handle(req('claim','POST',JSON.stringify({jobId:job})));assert.equal(r.status,200);return (await r.json()).lease;};
 return {calls,objects,status,handle,claim};
}
test('disabled route and unauthorized caller do not touch data',async()=>{
 const f=fixture({auth:false});
 assert.equal((await f.handle(req('claim'),{})).status,404);
 assert.equal((await f.handle(req('claim'))).status,401);assert.equal(f.calls.length,0);
});
test('claim only exact job; cannot supply owner or choose path',async()=>{
 const f=fixture();assert.equal((await f.handle(req('claim','POST',JSON.stringify({jobId:job,owner})))).status,400);assert.equal(f.calls.length,0);
 const token=await f.claim();assert.ok(token.includes('.'));
 const r=await f.handle(req('claim','POST',JSON.stringify({jobId:job})));assert.equal(r.status,409);
});
test('input only fixed scoped names; tampered lease blocked',async()=>{
 const file=Buffer.from('test'),f=fixture({files:{'base.mp4':file}}),token=await f.claim();
 const h={'x-nx-render-lease':token,'x-nx-render-file':'../secret'};
 assert.equal((await f.handle(req('input','GET',undefined,h))).status,400);
 const before=f.calls.length;
 assert.equal((await f.handle(req('input','GET',undefined,{...h,'x-nx-render-lease':token+'x','x-nx-render-file':'base.mp4'}))).status,403);
 assert.equal(f.calls.length,before);
 const r=await f.handle(req('input','GET',undefined,{...h,'x-nx-render-file':'base.mp4'}));
 assert.equal(r.status,200);assert.equal(await r.text(),'test');
});
test('only verified bytes are persisted, read back and completed',async()=>{
 const f=fixture(),token=await f.claim();
 const headers={'x-nx-render-lease':token,'content-type':'video/mp4','x-nx-render-sha256':hash(mp4)};
 assert.equal((await f.handle(req('result','PUT',mp4,headers))).status,200);
 assert.equal(f.status.value,'succeeded');assert.equal(f.objects.size,1);
 assert.equal((await f.handle(req('result','PUT',mp4,headers))).status,409);
 assert.equal(f.objects.size,1);
});
test('reject forged hash and invalid MP4 before writing',async()=>{
 const f=fixture(),token=await f.claim();
 for(const [data,sha] of [[mp4,'f'.repeat(64)],[Buffer.from('other'),hash(Buffer.from('other'))]]){
  const r=await f.handle(req('result','PUT',data,{'x-nx-render-lease':token,'content-type':'video/mp4','x-nx-render-sha256':sha}));assert.equal(r.status,400);
 }
 assert.equal(f.objects.size,0);assert.equal(f.status.value,'running');
});
test('readback different from uploaded bytes never completes queue',async()=>{
 const f=fixture({corrupt:true}),token=await f.claim();
 const r=await f.handle(req('result','PUT',mp4,{'x-nx-render-lease':token,'content-type':'video/mp4','x-nx-render-sha256':hash(mp4)}));
 assert.equal(r.status,409);assert.equal(f.status.value,'running');
 assert.equal(f.calls.filter(x=>x.u.endsWith('nx_render_complete')).length,0);
});
test('reject redirects from Supabase without following',async()=>{
 const f=fixture({redirect:true}),r=await f.handle(req('claim','POST',JSON.stringify({jobId:job})));
 assert.equal(r.status,503);assert.equal(f.calls.length,1);
});
test('no worker lease replay after terminal failure',async()=>{
 const f=fixture(),token=await f.claim(),h={'x-nx-render-lease':token};
 assert.equal((await f.handle(req('fail','POST',JSON.stringify({code:'render_failed'}),h))).status,200);
 assert.equal(f.status.value,'failed');
 assert.equal((await f.handle(req('input','GET',undefined,{...h,'x-nx-render-file':'base.mp4'}))).status,409);
});
function localFixture(manifest={version:1,language:'pt',music:'none',style:'viral_yellow',script:'Teste',chunks:[]}){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'native-worker-test-'));const input=path.join(root,'input');
 fs.mkdirSync(input,{mode:0o700});
 const files={'manifest.json':Buffer.from(JSON.stringify(manifest)),
 'base.mp4':Buffer.from('base mock'),'voice.audio':Buffer.from('voice mock')};
 for(const [n,b] of Object.entries(files))fs.writeFileSync(path.join(input,n),b,{mode:0o600});
 const effect=path.join(root,'effect');fs.writeFileSync(effect,'test mock effect');
 const digest=sealInputs(input).sha256;
 return {root,files,digest,effect,clean:()=>fs.rmSync(root,{force:true,recursive:true})};
}
for(const mode of ['success','changed-input','uncertain-result']){
 test('worker and edge transaction '+mode,async()=>{
  const l=localFixture();
  try{
    if(mode==='changed-input')l.files['base.mp4']=Buffer.from('changed');
    const f=fixture({digest:l.digest,files:l.files});
    let renders=0,results=0,failures=0;
    const run=()=>worker({jobId:job,whooshPath:l.effect,whooshHash:hash(fs.readFileSync(l.effect)),clock:()=>now,tmpdir:l.root,
      fetcher:async(u,opts)=>{
        if(u.startsWith('http://metadata.google.internal/')){assert.equal(opts.headers['Metadata-Flavor'],'Google');return new Response('mock.identity.token');}
        assert.ok(u.startsWith(url+'?'));const a=new URL(u).searchParams.get('action');
        if(a==='result'){results++;if(mode==='uncertain-result')throw Error('transport lost');}
        if(a==='fail')failures++;
        return f.handle(new Request(u,opts));
      },render:(dir,out)=>{renders++;assert.equal(sealInputs(dir).sha256,l.digest);fs.writeFileSync(out,mp4,{mode:0o600});return {width:1080,height:1920,frames:300,fps:30,duration:10,bytes:mp4.length};}});
    if(mode==='success'){assert.equal((await run()).ok,true);assert.equal(f.status.value,'succeeded');assert.deepEqual([renders,results,failures],[1,1,0]);}
    else if(mode==='changed-input'){await assert.rejects(run(),/NATIVE_WORKER_STOPPED/);assert.equal(f.status.failure,'input_invalid');assert.deepEqual([renders,results,failures],[0,0,1]);}
    else{await assert.rejects(run(),/NATIVE_WORKER_STOPPED/);assert.equal(f.status.value,'running');assert.deepEqual([renders,results,failures],[1,1,0]);}
    assert.ok(!fs.readdirSync(l.root).some(x=>x.startsWith('nexora-native-')));
  }finally{l.clean();}
 });
}

for(const mode of ['pt','en','es','wrong-script','changed-voice','wrong-model','wrong-language']){
 test('v2 private worker ASR '+mode,async()=>{
  const scripts={pt:'Teste técnico',en:'Technical test',es:'Prueba técnica'};
  const language=Object.hasOwn(scripts,mode)?mode:'pt',script=scripts[language];
  const manifest={version:2,language,music:'none',style:'viral_yellow',script,asr:MODEL};
  const l=localFixture(manifest);
  try{
   const f=fixture({digest:l.digest,files:l.files});let renders=0,transcriptions=0;
   const proof={model:MODEL,voiceSha256:hash(l.files['voice.audio']),language,duration:2,
     chunks:script.split(' ').map((text,i)=>({text,timestamp:[i*0.6,i*0.6+0.5]}))};
   const run=()=>worker({jobId:job,whooshPath:l.effect,whooshHash:hash(fs.readFileSync(l.effect)),clock:()=>now,tmpdir:l.root,
    fetcher:async(u,opts)=>u.startsWith('http://metadata.google.internal/')?new Response('mock.identity.token'):f.handle(new Request(u,opts)),
    transcribe:(dir,lang)=>{transcriptions++;assert.equal(lang,language);assert.equal(sealInputs(dir).sha256,l.digest);
      if(mode==='wrong-script')proof.chunks[1].text='errado';
      if(mode==='changed-voice')fs.appendFileSync(path.join(dir,'voice.audio'),'x');
      if(mode==='wrong-model')proof.model='different';
      if(mode==='wrong-language')proof.language='fr';
      return proof;
    },render:(dir,out)=>{
      renders++;const converted=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
      assert.equal(converted.version,1);assert.deepEqual(converted.chunks,proof.chunks);
      assert.equal(hash(fs.readFileSync(path.join(dir,'voice.audio'))),proof.voiceSha256);
      fs.writeFileSync(out,mp4,{mode:0o600});return {width:1080,height:1920,frames:300,fps:30,duration:10,bytes:mp4.length};
    }});
   if(Object.hasOwn(scripts,mode)){assert.equal((await run()).ok,true);assert.equal(f.status.value,'succeeded');assert.equal(renders,1);}
   else{await assert.rejects(run(),/NATIVE_WORKER_STOPPED/);assert.equal(f.status.failure,'input_invalid');assert.equal(renders,0);}
   assert.equal(transcriptions,1);
  }finally{l.clean();}
 });
}
