import assert from 'node:assert/strict'
import {shop} from '../ops/shop.mjs'
const parser={extractFromHtml:()=>({title:'Teste',images:['https://p.tiktokcdn.com/item.jpg']}),unwrapTikTokLogin:()=>null,extractTikTokProductId:()=> '123456789012',sniffImageMime:()=>'image/jpeg',bytesToDataUrl:()=> 'foto'}
const env={SUPABASE_URL:'https://auth.test',SUPABASE_ANON_KEY:'anon'}
const run=url=>shop({env,request:new Request('https://preview.test/api/shop',{method:'POST',headers:{Authorization:'Bearer fixture'},body:JSON.stringify({url})})},parser)
let redirect=false
globalThis.fetch=async(u,opt)=>{
 const host=new URL(u).hostname
 assert.equal(opt.redirect,'manual');if(host==='auth.test')return Response.json({id:'a'})
 assert(!opt.headers.Authorization)
 assert.equal(opt.redirect,'manual')
 if(host==='p.tiktokcdn.com')return new Response('jpg',{headers:{'Content-Type':'image/jpeg'}})
 assert.equal(host,'vt.tiktok.com')
 return redirect?Response.redirect('https://other.test/a'):new Response('listing')
}
const url='https://vt.tiktok.com/Ztest/'
assert.equal((await run('https://other.test/Z')).status,400)
assert.deepEqual((await (await run(url)).json()).images,['foto'])
redirect=true
assert.equal((await run(url)).status,422)
console.log('OK restricted product reader')
