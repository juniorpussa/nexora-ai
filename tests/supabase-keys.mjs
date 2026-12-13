import {onRequestGet} from '../functions/api/me.js'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const source=await readFile('functions/api/generate.js','utf8')
const headers=new Function(source.match(/function v5JobHeaders[^\n]+/)[0]+';return v5JobHeaders')()
for(const modern of [true,false]){
 const env={SUPABASE_URL:'https://fixture.test',SUPABASE_ANON_KEY:modern?'sb_publishable_fixture':'eyJ.anon.mock',SUPABASE_SERVICE_ROLE_KEY:modern?'sb_secret_fixture':'eyJ.private.mock'}
 let calls=0
 const check=h=>{
  assert.equal(h.apikey,env.SUPABASE_SERVICE_ROLE_KEY)
  assert.equal(h.Authorization,modern?undefined:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY)
 }
 check(headers(env))
 globalThis.fetch=async(url,{headers:h})=>{
   calls++
   if(url.endsWith('/auth/v1/user')){
     assert.equal(h.apikey,env.SUPABASE_ANON_KEY)
     assert.equal(h.Authorization,'Bearer user-access-token')
     return Response.json({id:'a',email:'a@example.invalid'})
   }
   check(h)
   return Response.json(url.includes('profiles')?[{id:'a',credits:4}]:[])
 }
 const r=await onRequestGet({env,request:new Request('https://fixture.test/api/me',{headers:{Authorization:'Bearer user-access-token'}})})
 assert.equal(r.status,200)
 assert.equal(calls,3)
 const data=await r.json()
 assert.equal(data.user.credits,4)
 assert(!JSON.stringify(data).includes(env.SUPABASE_SERVICE_ROLE_KEY))
}
console.log('OK formatos novos e legados, JWT de usuário separado da chave de API')
