import test from "node:test";
import assert from "node:assert/strict";
import {downloadMedia,isPublicHttps} from "../functions/_lib/media-download.js";
const post={media_url:"https://cdn.example.test/file.mp4"};
async function mocked(fn,run){const original=globalThis.fetch;globalThis.fetch=fn;try{await run();}finally{globalThis.fetch=original;}}
test("disallows direct nonpublic URLs, IPs, trailing dots and auth",async()=>{
 for(const url of ["http://cdn.example.test/video.mp4","https://127.0.0.1/a","https://0x7f000001/a","https://[::1]/a","https://a.localhost/a","https://a.internal./a","https://a.local/a","https://a.home/a","https://user:pass@cdn.example.test/a","https://cdn.example.test:8443/a"]){
  assert.equal(isPublicHttps(url),false,url);
  await mocked(()=>assert.fail("fetch must not be called"),()=>assert.rejects(downloadMedia({media_url:url}),{code:"MIDIA_INACESSIVEL"}));
 }
 assert.equal(isPublicHttps(post.media_url),true);
});
test("rejects redirects rather than following them",async()=>{
 let calls=0;
 await mocked(async(url,init)=>{calls++;assert.equal(url,post.media_url);assert.equal(init.redirect,"manual");assert.equal(init.headers,undefined);return new Response(null,{status:302,headers:{location:"https://127.0.0.1/private"}});},
 ()=>assert.rejects(downloadMedia(post),{code:"MIDIA_REDIRECIONADA"}));
 assert.equal(calls,1);
});
test("checks length before reading and enforces streaming byte cap",async()=>{
 await mocked(async()=>new Response(new Uint8Array([1,2]),{headers:{"content-length":"100","content-type":"video/mp4"}}),()=>assert.rejects(downloadMedia(post,8),{code:"MIDIA_GRANDE"}));
 let pulls=0;
 await mocked(async()=>new Response(new ReadableStream({pull(c){pulls++;c.enqueue(new Uint8Array(4));if(pulls===12)c.close();}}),{headers:{"content-type":"video/mp4"}}),
 ()=>assert.rejects(downloadMedia(post,8),{code:"MIDIA_GRANDE"}));
 assert.ok(pulls<12,"stops before reading an entire oversize body");
});
test("accepts direct bounded video and rejects wrong MIME or empty media",async()=>{
 await mocked(async()=>new Response(new Uint8Array([1,2,3]),{headers:{"content-type":"video/mp4"}}),async()=>{
   const r=await downloadMedia(post,10);assert.equal(r.mime,"video/mp4");assert.deepEqual([...new Uint8Array(r.bytes)],[1,2,3]);
 });
 await mocked(async()=>new Response("<html>",{headers:{"content-type":"text/html"}}),()=>assert.rejects(downloadMedia(post),{code:"TIPO_DE_MIDIA_INVALIDO"}));
 await mocked(async()=>new Response(new Uint8Array(),{headers:{"content-type":"video/mp4"}}),()=>assert.rejects(downloadMedia(post),{code:"MIDIA_INACESSIVEL"}));
});
