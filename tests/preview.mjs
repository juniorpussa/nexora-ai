import assert from 'node:assert/strict'
import {onRequest} from '../ops/preview.mjs'
const ref='sslzzblmyiggkyavuxrm'
const jwt=(role,id=ref)=>'a.'+Buffer.from(JSON.stringify({role,ref:id})).toString('base64url')+'.b'
const test=(anon,admin,body='ok',path='/api/me')=>onRequest({
 request:new Request('https://preview.example'+path),
 env:{SUPABASE_URL:'https://'+ref+'.supabase.co',SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:admin},
 next:()=>Response.json({body})
})
for(const [anon,admin] of [[jwt('anon'),jwt('service_role')],['sb_publishable_fixture','sb_secret_fixture']]){
 const r=await test(anon,admin)
 assert.equal(r.status,200)
 assert.match(r.headers.get('cache-control'),/no-store/)
 assert.equal((await test(admin,anon)).status,503)
 assert.equal((await test(admin,admin)).status,503)
 assert.equal((await test(anon,admin,admin)).status,502)
 assert.equal((await test(anon,admin,'ok','/api/generate')).status,403)
}
assert.equal((await test(jwt('anon','other'),jwt('service_role'))).status,503)
console.log('OK Preview: 13 verificações')
