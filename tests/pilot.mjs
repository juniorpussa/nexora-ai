import assert from 'node:assert/strict'
import {readFile,mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
process.argv[2]=resolve(process.argv[2]||'homologacao/v101/validacao.mp4')
process.chdir(await mkdtemp(tmpdir()+'/nx-pilot-'))
process.env.NX_TEST_EMAIL='test@example.invalid'
process.env.NX_TEST_PASSWORD='fixture'
let id,loggedOut=false
const supabaseUrl='https://sslzzblmyiggkyavuxrm.supabase.co'
const publicConfig={supabaseUrl,supabaseAnonKey:'test'}
const user={id:'fixture'}
const uploads=[]
globalThis.fetch=async(url,{headers,method,body})=>{
  if(url==='https://v101-preview.nexora-v101-staging.pages.dev/api/me')
    return Response.json({publicConfig,user:headers.Authorization?user:null})
  assert.equal(new URL(url).origin,supabaseUrl)
  if(url.includes('/auth/v1/token?')) return Response.json({user,access_token:'fixture'})
  assert.equal(headers.Authorization,'Bearer fixture')
  if(url.includes('/input/')){
    uploads.push(url.split('/').pop())
    return Response.json({})
  }
  if(url.endsWith('/nx_renders')){
    assert.deepEqual(uploads,['0.mp4','mix.raw','plan.json'])
    assert.equal(method,'POST')
    id=JSON.parse(body).id
    return new Response(null,{status:201})
  }
  if(url.endsWith('?id=eq.'+id))return Response.json([{state:'done',attempts:1,elapsed_ms:100}])
  if(url.endsWith('/output/'+id+'-1.mp4'))return new Response(await readFile(process.argv[2]))
  assert(url.endsWith('/logout?scope=local'))
  loggedOut=true
  return new Response(null,{status:204})
}
await import('../ops/pilot.mjs')
assert(loggedOut && id)
