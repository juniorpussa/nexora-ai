import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generatedMediaProxy as proxy} from '../functions/_lib/generated-media-proxy.js';

const url='https://v3.fal.media/files/generated.mp4';
const mp4=Uint8Array.from([0,0,0,24,...Buffer.from('ftypisom'),0,0,0,0,...Buffer.from('isommp42'),...new Uint8Array(40)]);
const png=Uint8Array.from([137,80,78,71,13,10,26,10,...new Uint8Array(40)]);
const wav=Uint8Array.from(Buffer.from('RIFFxxxxWAVE'+ 'x'.repeat(40)));
const response=(bytes=mp4,type='video/mp4',other={})=>new Response(bytes,{headers:{'content-type':type,...other}});
const run=(fetcher,options={})=>proxy(url,{fetcher,...options});
async function error(r,status,code){assert.equal(r.status,status); assert.equal((await r.json()).code,code);}
test('valid MP4 passes intact: chunked prefix, private headers, no credentials',async()=>{
 let position=0;
 const r=await run(async(address,opts)=>{
  assert.equal(address,url); assert.equal(opts.redirect,'manual');
  assert.equal(opts.method,'GET'); assert.deepEqual(Object.keys(opts.headers),['Accept']);
  assert.ok(opts.signal);
  return new Response(new ReadableStream({pull(c){if(position===mp4.length)c.close();else{c.enqueue(mp4.slice(position,position+5));position=Math.min(mp4.length,position+5);}}}),{headers:{'content-type':'video/mp4; charset=UTF-8','set-cookie':'private=secret','cache-control':'public','location':'https://example.invalid/private'}});
 });
 assert.equal(r.status,200); assert.equal(r.headers.get('content-type'),'video/mp4');
 assert.equal(r.headers.get('cache-control'),'private, no-store'); assert.equal(r.headers.get('x-content-type-options'),'nosniff'); assert.match(r.headers.get('content-security-policy'),/sandbox/);
 assert.equal(r.headers.get('set-cookie'),null); assert.equal(r.headers.get('location'),null);
 assert.deepEqual(new Uint8Array(await r.arrayBuffer()),mp4);
});
test('valid image and voice assets with explicit or generic MIME',async()=>{
 for (const [bytes,type,expected] of [[png,'image/png','image/png'],[png,'application/octet-stream','image/png'],[wav,'audio/x-wav','audio/wav'],[mp4,'binary/octet-stream','video/mp4']]){
  const r=await run(async()=>response(bytes,type)); assert.equal(r.status,200); assert.equal(r.headers.get('content-type'),expected); assert.deepEqual(new Uint8Array(await r.arrayBuffer()),bytes);
 }
});
test('legacy relative proxy wrapper preserved without requesting wrapper',async()=>{
 const r=await proxy('/api/generate?proxyUrl='+encodeURIComponent(url),{fetcher:async u=>{assert.equal(u,url);return response();}}); assert.equal(r.status,200); await r.arrayBuffer();
});
test('relative and allowlisted absolute redirects revalidated',async()=>{
 const seen=[];const r=await run(async u=>{seen.push(u);if(seen.length===1)return new Response(null,{status:302,headers:{location:'/files/next.mp4'}});if(seen.length===2)return new Response(null,{status:307,headers:{location:'https://storage.googleapis.com/test/generated.mp4'}});return response();});
 assert.equal(r.status,200); await r.arrayBuffer();assert.deepEqual(seen,[url,'https://v3.fal.media/files/next.mp4','https://storage.googleapis.com/test/generated.mp4']);
});
test('redirect to unrelated host blocked without egress',async()=>{
 let calls=0;await error(await run(async()=>{calls++;return new Response(null,{status:302,headers:{location:'https://example.invalid/asset'}})}),403,'MIDIA_REDIRECIONAMENTO_BLOQUEADO');assert.equal(calls,1);
});
test('redirect hop count bounded',async()=>{
 let calls=0;await error(await run(async()=>{calls++;return new Response(null,{status:302,headers:{location:url}})}),403,'MIDIA_REDIRECIONAMENTO_BLOQUEADO');assert.equal(calls,4);
});
test('invalid URL destinations blocked without fetching',async()=>{
 for(const bad of ['http://fal.media/x','https://fal.media.evil.invalid/x','https://user:password@fal.media/x','https://fal.media:8443/x','https://fal.media/x#fragment','https://example.invalid/x','https://example.invalid/?url='+encodeURIComponent(url)]){
  await error(await proxy(bad,{fetcher:()=>assert.fail('unexpected fetch')}),403,'MIDIA_HOST_NAO_PERMITIDO');
 } await error(await proxy('',{fetcher:()=>assert.fail('unexpected fetch')}),400,'MIDIA_URL_AUSENTE');
});
test('active content, mismatched signatures and unknown bytes not passed through',async()=>{
 for(const [bytes,type] of [[png,'image/svg+xml'],[mp4,'text/html'],[mp4,'application/pdf'],[png,'video/mp4'],[Buffer.from('<script>alert(1)</script>'),'application/octet-stream'],[new Uint8Array(0),'video/mp4']]){
  await error(await run(async()=>response(bytes,type)),502,'MIDIA_TIPO_INVALIDO');
 }
});
test('size limits before and during prefix reading',async()=>{
 await error(await run(async()=>response(mp4,'video/mp4',{'content-length':'99999'}),{maxBytes:100}),413,'MIDIA_GRANDE');
 await error(await run(async()=>response(mp4),{maxBytes:16}),413,'MIDIA_GRANDE');
});
test('late overflow interrupts consumption',async()=>{
 const r=await run(async()=>new Response(new ReadableStream({start(c){c.enqueue(mp4);c.enqueue(new Uint8Array(90));c.close();}}),{headers:{'content-type':'video/mp4'}}),{maxBytes:100});
 assert.equal(r.status,200);await assert.rejects(r.arrayBuffer(),/interrompido/);
});
test('upstream errors never leak response or URL',async()=>{
 const r=await run(async()=>new Response('private-provider-secret',{status:401})); assert.equal(r.status,502);
 const body=await r.text();assert.match(body,/MIDIA_ORIGEM_INDISPONIVEL/);assert.doesNotMatch(body,/private-provider-secret|fal\.media/);
});
test('timeout aborts upstream request',async()=>{
 const r=await run(async(_,opts)=>new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(new Error('secret')),{once:true})),{timeoutMs:10});await error(r,502,'MIDIA_ORIGEM_INDISPONIVEL');
});
test('GET and POST generation routes use one centralized helper',()=>{
 const source=readFileSync(new URL('../functions/api/generate.js',import.meta.url),'utf8');
 assert.match(source,/import.*generatedMediaProxy.*generated-media-proxy/);
 assert.match(source,/function proxyMediaResponse\(proxyUrl\)\s*\{\s*return generatedMediaProxy\(proxyUrl\);/);
 assert.ok((source.match(/proxyMediaResponse\(/g)||[]).length>=3);
});
