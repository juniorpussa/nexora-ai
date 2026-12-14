import {studio,budget} from '../ops/studio.mjs'
import director from '../nexora-director.js'
import assert from 'node:assert/strict'
const origin='https://v101-preview.nexora-v101-staging.pages.dev'
const env={SUPABASE_URL:'https://sslzzblmyiggkyavuxrm.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_dummy',FAL_KEY:'dummy',SUPABASE_ANON_KEY:'anon'}
const db=new Map(),out=[]
let price=.14
const json=Response.json.bind(Response)
globalThis.fetch=async(input,options)=>{
 const url=new URL(input)
 if(url.hostname==='api.fal.ai'&&url.pathname==='/v1/models/pricing')
  return json({prices:[['nano-banana-pro/edit','images',.15],['kling-video/v3/pro/image-to-video','seconds',price],['elevenlabs/tts/multilingual-v2','1000 characters',.1]].map(([id,unit,unit_price])=>({endpoint_id:'fal-ai/'+id,unit,unit_price,currency:'USD'}))})
 if(url.hostname==='queue.fal.run'){
  if(options.method==='POST'){out.push(JSON.parse(options.body));return json({request_id:'mock'})}
  if(url.pathname.endsWith('status'))return json({status:'COMPLETED'})
  return json({audio:{url:'https://v3.fal.media/mock'},timestamps:[{word:'Olá'}]})
 }
 assert.equal(url.origin,env.SUPABASE_URL)
 if(url.pathname==='/auth/v1/user')return json({email:'owner@example.test',email_confirmed_at:'today',id:'test'})
 assert.equal(url.pathname,'/rest/v1/nx_submissions')
 if(options.method==='POST'){
  const row=JSON.parse(options.body)
  if(db.has(row.step))return new Response(null,{status:409})
  db.set(row.step,row)
  return new Response(null,{status:201})
 }
 const row=db.get(url.searchParams.get('step').slice(3))
 return json(row?[row]:[])
}
const api=async(op,data={},site=origin)=>studio({env,request:new Request(origin+'/api/studio',{method:'POST',headers:{Origin:site,Authorization:'Bearer mock'},body:JSON.stringify({op,...data})})},director)
const sample={photo:'data:image/png;base64,YWJj',productId:'1738868781101254444',title:'Creatina Integral Medica 300g',description:''}
assert.equal((await api('access')).status,403)
db.set('owner',{result:{email:'owner@example.test',enabled:true,heartbeat:Date.now()}})
assert.equal((await api('access',{},'https://example.org')).status,403)
assert.equal((await api('step',{slot:'voice'})).status,409)
const q=await (await api('quote',sample)).json()
assert.equal(q.cents,520)
assert.equal(q.rows.length,13)
assert.throws(()=>budget(q.text,[]))
const yt={platform:'youtube-ads',destination:'link',confirmed:true}
const other=await (await api('quote',{...sample,campaign:yt})).json()
assert.ok(other.text.endsWith('ACESSE O LINK INDICADO!'))
assert.deepEqual(other.channel.size,[1920,1080])
assert.notEqual(other.binding,q.binding)
assert.equal((await api('confirm',{...sample,...other,campaign:yt,consent:true,limit:1625,binding:q.binding})).status,409)
const terms={...sample,...q,limit:1625,consent:true}
for(const bad of [{consent:false},{limit:q.cents-1},{text:'outro roteiro'},{hash:'wrong'}])assert.equal((await api('confirm',{...terms,...bad})).status,409)
assert.equal((await api('confirm',terms)).status,409)
env.NX_PAID_APPROVED='reviewed-v124'
assert.equal((await api('confirm',terms)).status,200)
assert.equal((await api('confirm',terms)).status,409)
assert.equal(out.length,0)
assert.equal((await api('step',{slot:'clip19'})).status,409)
assert.equal((await api('step',{slot:'clean'})).status,409)
await Promise.all([api('step',{slot:'voice'}),api('step',{slot:'voice'})])
assert.equal(out.length,1)
assert.equal(out[0].voice,'Eric')
assert.equal(out[0].language_code,'pt')
assert.equal(out[0].timestamps,true)
assert.equal(out[0].style,.8)
assert.equal(out[0].stability,.20)
assert.equal(out[0].similarity_boost,.8)
assert.equal(out[0].speed,q.speed)
assert.ok(out[0].text.endsWith('CLIQUE NA SACOLINHA AQUI EMBAIXO!'))
assert.ok(out[0].speed>=1.15&&out[0].speed<=1.2)
assert.equal((await (await api('step',{slot:'voice'})).json()).ready,true)
const step=slot=>api('step',{slot})
const approve=(op,cents)=>api(op,{cents,choice:0,consent:true,hash:q.hash})
const finish=async slot=>{for(let i=0;i<2;i++)assert.equal((await step(slot)).status,200)}
assert.equal((await step('frame0')).status,409)
assert.equal((await approve('approveAudio',84)).status,409)
assert.equal((await approve('approveAudio',85)).status,200)
assert.equal((await step('frame0')).status,409)
assert.equal((await approve('approveSample',q.cents)).status,409)
await finish('frame5')
price=.2
assert.equal((await step('clip5')).status,409)
assert.equal(out.length,2)
price=.14
await finish('clip5')
assert.equal((await step('frame0')).status,409)
assert.equal((await approve('approveSample',q.cents)).status,200)
await finish('frame0')
db.set('lock-clip0',{result:{}})
assert.equal((await step('clip0')).status,409)
assert.equal(out.length,4)
console.log('OK owner, quote, paused state, locks, price, audio & sample consent')
