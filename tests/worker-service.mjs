// Contrato HTTP do worker com Storage e PostgREST simulados. Usa a fila exportada pelo teste cloud-browser.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {basename,join} from 'node:path'
const root=process.argv[2]
assert(root,'Informe a pasta produzida por tests/cloud-browser.cjs')
const origin='https://storage.test'
process.env.SUPABASE_URL=origin
process.env.SUPABASE_SERVICE_ROLE_KEY='mock'
process.env.CONCURRENCY='1'
const input='/storage/v1/object/nx-private/u/input/job/'
let claimed=false,uploaded=false
globalThis.fetch=async(url,{method,headers,body})=>{
  assert(url.startsWith(origin+'/'))
  assert.equal(headers.Authorization,'Bearer mock')
  const route=url.slice(origin.length)
  if (route==='/rest/v1/rpc/nx_claim_render'){
    assert.equal(method,'POST')
    if(claimed) return Response.json([])
    claimed=true
    return Response.json([{id:'job',user_id:'u',attempts:2}])
  }
  if (route.startsWith(input)){
    assert.equal(method,'GET')
    assert.equal(route,input+basename(route))
    return new Response(await readFile(join(root,basename(route))))
  }
  if(route==='/storage/v1/object/nx-private/u/output/job-2.mp4'){
    assert.equal(method,'POST')
    assert.equal(headers['Content-Type'],'video/mp4')
    assert.equal(body.subarray(4,8).toString(),'ftyp')
    uploaded=true
    return Response.json({})
  }
  assert.equal(route,'/rest/v1/nx_renders?id=eq.job&attempts=eq.2&state=eq.running')
  assert.equal(method,'PATCH')
  assert(uploaded)
  const result=JSON.parse(body)
  assert.equal(result.state,'done')
  assert(result.elapsed_ms>0)
  console.log('OK · reserva, download privado, FFmpeg, FFprobe, upload e conclusão condicional',result.elapsed_ms,'ms')
  setTimeout(()=>process.exit(0),10)
  return new Response(null,{status:204})
}
await import('../worker/main.mjs')
