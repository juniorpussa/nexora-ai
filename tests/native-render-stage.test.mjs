import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {stageNativeRender,stageNativeRenderV2} from '../functions/_lib/native-render-stage.js';
const {sealInputs}=createRequire(import.meta.url)('../tools/native-render-input-integrity.cjs');
const owner='00000000-0000-4000-8000-000000000001',runId='00000000-0000-4000-8000-000000000002',job='00000000-0000-4000-8000-000000000003';
const env={SUPABASE_URL:'https://project.supabase.co',SUPABASE_ANON_KEY:'anon-mock',SUPABASE_SERVICE_ROLE_KEY:'service-mock'};
const video=Buffer.from('synthetic base fixture'),voice=Buffer.from('synthetic voice fixture');
const sha=b=>createHash('sha256').update(Buffer.from(b)).digest('hex');
const rows=[{step:'eco_video',charged:3,video_url:'https://v3.fal.media/base.mp4'},{step:'eco_voice',charged:1,video_url:'https://v3.fal.media/voice.mp3'}].map(r=>({...r,user_id:owner,client_run:'eco:'+runId,state:'done',regen_token:'a'.repeat(64)}));
const proof={voiceSha256:sha(voice),language:'pt',duration:2,chunks:[{text:'Teste',timestamp:[.1,.5]},{text:'técnico',timestamp:[.5,1.5]}]};
function fixture({corrupt=false,redirect=false,readDeny=false,writeDeny=false,ambiguous=false,badLength=false,ledger=rows}={}){
 const calls=[],objects=new Map();let enqueued=false;
 const fetcher=async(url,opt)=>{
  calls.push({url,method:opt.method});assert.equal(opt.redirect,'manual');
  if(url.includes('.fal.media/')){
   assert.equal(opt.method,'GET');assert.equal(opt.headers.authorization,undefined);assert.equal(opt.headers.apikey,undefined);
   if(redirect)return new Response(null,{status:302,headers:{location:'https://evil.example'}});
   const isVoice=url.endsWith('voice.mp3'),body=isVoice?voice:video;
   return new Response(body,{headers:{'content-type':isVoice?'audio/mpeg':'video/mp4','content-length':String(body.length+(badLength?1:0))}});
  }
  assert.ok(url.startsWith('https://project.supabase.co/'));
  if(url.includes('/rest/v1/nx_v5_jobs?'))return Response.json(ledger);
  assert.equal(opt.headers.authorization,'Bearer service-mock');
  if(url.endsWith('/nx_render_enqueue')){
   const obj=JSON.parse(opt.body);
   assert.equal(obj.p_owner,owner);
   assert.equal(objects.size,3);
   assert.ok([...objects.keys()].every(k=>k.startsWith(owner+'/native-input/'+obj.p_input_sha256+'/')));
   const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nx-stage-test-'));
   try{
    for(const [k,v] of objects)fs.writeFileSync(path.join(dir,k.split('/').at(-1)),v,{mode:0o600});
    assert.equal(sealInputs(dir).sha256,obj.p_input_sha256);
   }finally{fs.rmSync(dir,{recursive:true,force:true});}
   const was=enqueued;enqueued=true;return Response.json([{job_id:job,job_status:'queued',created:!was}]);
  }
  const key=url.split('nexora-private-media/')[1];assert.ok(key.startsWith(owner+'/native-input/'));
  if(opt.method==='GET'){
   if(readDeny)return new Response(null,{status:403});
   if(!objects.has(key))return new Response(null,{status:404});
   return new Response(corrupt?Buffer.from('wrong'):objects.get(key));
  }
  assert.equal(opt.method,'POST');assert.equal(opt.headers['x-upsert'],'false');assert.ok(!objects.has(key));
  if(writeDeny)return new Response(null,{status:403});
  objects.set(key,Buffer.from(opt.body));
  if(ambiguous)throw Error('network lost after write');
  return Response.json({ok:true});
 };
 const transcribe=async({voiceBytes,language,voiceSha256})=>{
  assert.equal(sha(voiceBytes),sha(voice));assert.equal(voiceSha256,sha(voice));assert.equal(language,'pt');return proof;
 };
 const args={env,ownerId:owner,runId,script:'Teste técnico',language:'pt',music:'none',transcribe,fetcher};
 return {calls,objects,run:(over={})=>stageNativeRender({...args,...over}),runV2:(over={})=>stageNativeRenderV2({...args,...over}),get enqueued(){return enqueued;}};
}
test('exact source bytes sealed, persisted, verified and enqueued; replay never overwrites',async()=>{
 const f=fixture();assert.deepEqual(await f.run(),{jobId:job,status:'queued',created:true});
 assert.deepEqual(await f.run(),{jobId:job,status:'queued',created:false});
 assert.equal(f.calls.filter(x=>x.method==='POST'&&x.url.includes('/storage/')).length,3);
});
for(const [name,override] of Object.entries({
 wrongVoice:{...proof,voiceSha256:'f'.repeat(64)},wrongLanguage:{...proof,language:'es'},
 wrongWords:{...proof,chunks:[proof.chunks[0],{text:'diferente',timestamp:[.6,1.1]}]},
 overlaps:{...proof,chunks:[proof.chunks[0],{text:'técnico',timestamp:[.4,1.1]}]},
 beyondVoice:{...proof,duration:1},wrongShape:{...proof,extra:true},
 fabricatedDuration:{...proof,duration:12}
}))test('reject ASR '+name+' before persistence',async()=>{
 const f=fixture();await assert.rejects(f.run({transcribe:async()=>override}),/NATIVE_STAGE_UNAVAILABLE/);
 assert.equal(f.objects.size,0);assert.equal(f.enqueued,false);
});
for(const name of ['corrupt','redirect','readDeny','writeDeny','ambiguous','badLength'])test('fail closed: '+name,async()=>{
 const f=fixture({[name]:true});await assert.rejects(f.run(),/NATIVE_STAGE_UNAVAILABLE/);
 assert.equal(f.enqueued,false);
 if(name==='ambiguous')assert.equal(f.calls.filter(x=>x.method==='POST'&&x.url.includes('/storage/')).length,1);
});
test('no authenticated receipt pair -> no provider media or writes',async()=>{
 const f=fixture({ledger:[{...rows[0],user_id:runId},rows[1]]});await assert.rejects(f.run(),/NATIVE_STAGE_UNAVAILABLE/);assert.equal(f.calls.length,1);
});
test('no ASR adapter, or unapproved soundtrack, fails before network',async()=>{
 const f=fixture();await assert.rejects(f.run({transcribe:undefined}),/NATIVE_STAGE_UNAVAILABLE/);
 await assert.rejects(f.run({music:'standard'}),/NATIVE_STAGE_UNAVAILABLE/);assert.equal(f.calls.length,0);
});
test('tampered approved soundtrack cannot be persisted',async()=>{
 const f=fixture();await assert.rejects(f.run({music:'standard',approvedMusic:async()=>({bytes:new Uint8Array([1,2]).buffer,sha256:'a'.repeat(64)})}),/NATIVE_STAGE_UNAVAILABLE/);assert.equal(f.objects.size,0);
});

test('v2 stages the exact paid receipt bytes without external transcriber or fabricated timing',async()=>{
 const f=fixture();assert.deepEqual(await f.runV2({transcribe:async()=>{throw Error('external ASR called');}}),{jobId:job,status:'queued',created:true});
 const bytes=[...f.objects].find(([k])=>k.endsWith('/manifest.json'))[1];
 const m=JSON.parse(bytes);assert.equal(m.version,2);assert.equal(m.language,'pt');assert.equal(m.script,'Teste técnico');
 assert.match(m.asr,/systran-whisper-small-/);assert.equal('chunks' in m,false);
});
