import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readGenerationJson,generationRequestLimits,PUBLIC_GENERATION_BYTES,PRIVATE_GENERATION_BYTES} from '../functions/_lib/generation-request.js';
const url='https://nexora.example.test/api/generate';
const req=(body,headers={})=>new Request(url,{method:'POST',headers,body,...(body instanceof ReadableStream?{duplex:'half'}:{})});
function streamed(chunks,size) {
  let pulls=0;
  const data=new Uint8Array(size);
  return {body:new ReadableStream({pull(c){pulls++;c.enqueue(data);if(pulls===chunks)c.close();}}),get pulls(){return pulls;}};
}
test('ordinary public options request and media proxy URL remain intact',async()=>{
 for(const body of [{action:'get_options'},{action:'proxy_media',url:'https://example.test/video.mp4'},{action:'select_prompt',product:'Relógio'}]) {
  assert.deepEqual(await readGenerationJson(req(JSON.stringify(body)),false),{ok:true,body});
 }
});
test('anonymous cap counts UTF-8 bytes and rejects declared and streamed oversized bodies',async()=>{
 const declared=await readGenerationJson(req('{}',{'content-length':String(PUBLIC_GENERATION_BYTES+1)}),false);
 assert.equal(declared.status,413);
 const s=streamed(1000,8192);
 const result=await readGenerationJson(req(s.body),false);
 assert.equal(result.status,413);assert.ok(s.pulls<1000);
 const multi=await readGenerationJson(req(JSON.stringify({text:'á'.repeat(PUBLIC_GENERATION_BYTES/2)})),false);
 assert.equal(multi.status,413);
});
test('authenticated media preserves supported request sizes; forged truthy values do not elevate cap',async()=>{
 const body={action:'nx_economy_quote',image:'data:image/jpeg;base64,'+'A'.repeat(3500000-23)};
 assert.deepEqual(await readGenerationJson(req(JSON.stringify(body)),true),{ok:true,body});
 assert.equal((await readGenerationJson(req(JSON.stringify(body)),'true')).status,413);
 // Binary 20 MiB expands to ~26.7 MiB (legacy voice import).
 assert.ok(PRIVATE_GENERATION_BYTES>Math.ceil(20*1024*1024/3)*4+1024);
 assert.equal((await readGenerationJson(req('{}',{'content-length':String(PRIVATE_GENERATION_BYTES+1)}),true)).status,413);
 const s=streamed(100,1024*1024);
 assert.equal((await readGenerationJson(req(s.body),true)).status,413);assert.ok(s.pulls<100);
});
test('invalid UTF-8, null, arrays, scalars and malformed JSON return 400 instead of generation errors',async()=>{
 for(const body of ['','null','[]','1','"text"','{',new Uint8Array([255])]) {
  const r=await readGenerationJson(req(body),false);
  assert.equal(r.status,400);assert.equal(r.code,'JSON_INVALIDO');
 }
});
test('generation verifies the token before allowing media, rejects invalid body before provider/debit, and reuses authenticated user',()=>{
 const src=readFileSync(new URL('../functions/api/generate.js',import.meta.url),'utf8');
 const code=src.slice(src.indexOf('export async function onRequestPost'));
 assert.doesNotMatch(code,/request\.json\(/);
 const auth=code.indexOf('await getAuthenticatedUser(env, token)');
 const parse=code.indexOf('await readGenerationJson(request, !!user)');
 const reject=code.indexOf('if (!parsed.ok)');
 const provider=code.indexOf('return nxEcoAction');
 assert.ok(auth>=0&&auth<parse&&parse<reject&&reject<provider);
 assert.equal((code.match(/getAuthenticatedUser\(env, token\)/g)||[]).length,1);
 assert.match(code,/if \(!user\) \{\s*return jsonResponse\(/);
 assert.match(code,/code: parsed.code, charged: 0/);
});

test('public catalog reports actual deployed request caps and cost translation cache is refreshed',()=>{
 assert.deepEqual(generationRequestLimits(),{version:1,publicMaxBytes:PUBLIC_GENERATION_BYTES,authenticatedMaxBytes:PRIVATE_GENERATION_BYTES});
 const src=readFileSync(new URL('../functions/api/generate.js',import.meta.url),'utf8');
 assert.equal((src.match(/requestLimits: generationRequestLimits\(\)/g)||[]).length,2);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const i18n=html.match(/i18n\.js\?v=(\d+)/);
 assert.ok(i18n && Number(i18n[1])>=58, 'cost translation cache version must be >= 58');
});
