import test from "node:test";
import assert from "node:assert/strict";
import {readBoundedBody} from "../functions/_lib/bounded-body.js";
import {onRequestPost as social} from "../functions/api/social.js";
const env={SUPABASE_URL:"https://db.example.test",SUPABASE_ANON_KEY:"test-anon",SUPABASE_SERVICE_ROLE_KEY:"test-service"};
const withStream=(body,headers={},upload=false)=>new Request("https://nexora.example.test/api/social"+(upload?"?action=upload-media":""),{method:"POST",headers,body,duplex:"half"});
const cap=50*1024*1024;
function streamed(chunkSize, count){
 let pulls=0,cancelled=false;
 const bytes=new Uint8Array(chunkSize);
 const body=new ReadableStream({pull(c){pulls++;c.enqueue(bytes);if(pulls===count)c.close();},cancel(){cancelled=true;}});
 return {body,get pulls(){return pulls;},get cancelled(){return cancelled;}};
}
test("bounded request accepts exact limit, preserves bytes, rejects declared oversize",async()=>{
 const normal=new Request("https://example.test",{method:"POST",body:new Uint8Array([0,17,255])});
 assert.deepEqual([...new Uint8Array(await readBoundedBody(normal,3))],[0,17,255]);
 const s=streamed(1,100);
 await assert.rejects(readBoundedBody(withStream(s.body,{"content-length":"9"}),8),{code:"BODY_TOO_LARGE"});
 assert.ok(s.pulls<100);
});
test("streaming cap stops oversize chunked request before reading entire body",async()=>{
 const s=streamed(4,100);
 await assert.rejects(readBoundedBody(withStream(s.body),8),{code:"BODY_TOO_LARGE"});
 assert.ok(s.pulls<100);
});
test("JSON cap in UTF-8 bytes, not JS character count; no network operations",async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async()=>assert.fail("invalid or oversized input must not call a provider");
 try {
  const s=streamed(8192,100);
  const res=await social({env,request:withStream(s.body)});
  assert.equal(res.status,413);assert.equal((await res.json()).code,"PAYLOAD_GRANDE");
  assert.ok(s.pulls<100);
  const utf=new Request("https://nexora.example.test/api/social",{method:"POST",body:JSON.stringify({action:"status",caption:"á".repeat(40000)})});
  const u=await social({env,request:utf});assert.equal(u.status,413);
  const invalid=await social({env,request:new Request("https://nexora.example.test/api/social",{method:"POST",body:new Uint8Array([255])})});assert.equal(invalid.status,400);
 } finally{globalThis.fetch=original;}
});
test("auth-only upload enforces real bytes; oversized request never reaches storage",async()=>{
 const original=globalThis.fetch;let calls=0,stored=0;
 globalThis.fetch=async(url,init)=>{
  calls++;
  if(new URL(url).pathname==="/auth/v1/user")return new Response(JSON.stringify({id:"aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa"}));
  stored++;assert.equal(init.body.byteLength,3);return new Response("{}",{status:200});
 };
 try {
  const h={"authorization":"Bearer test","content-type":"video/mp4"};
  const s=streamed(1024*1024,100);
  const r=await social({env,request:withStream(s.body,h,true)});
  assert.equal(r.status,413);assert.equal((await r.json()).code,"ARQUIVO_GRANDE");
  assert.equal(calls,1);assert.equal(stored,0);assert.ok(s.pulls<100);
  const valid=await social({env,request:withStream(new Uint8Array([0,1,2]),h,true)});
  assert.equal(valid.status,200);assert.equal((await valid.json()).bytes,3);assert.equal(stored,1);
  const declared=await social({env,request:withStream(new Uint8Array([1]),{...h,"content-length":String(cap+1)},true)});
  assert.equal(declared.status,413);assert.equal(stored,1);
 } finally{globalThis.fetch=original;}
});
