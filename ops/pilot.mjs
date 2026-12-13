// Piloto técnico sem geração paga. Entrada vertical aprovada de 10 s com áudio.
import {execFileSync} from 'node:child_process'
import {readFile,writeFile,stat} from 'node:fs/promises'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const base='https://sslzzblmyiggkyavuxrm.supabase.co'
const preview='https://v101-preview.nexora-v101-staging.pages.dev'
const {NX_TEST_EMAIL:email,NX_TEST_PASSWORD:password,NX_ACCESS_ID,NX_ACCESS_SECRET}=process.env
const access=NX_ACCESS_ID && NX_ACCESS_SECRET ?
 {'CF-Access-Client-Id':NX_ACCESS_ID,'CF-Access-Client-Secret':NX_ACCESS_SECRET}:{}
async function request(url,headers,body,type='application/json'){
  const r=await fetch(url,{method:body?'POST':'GET',headers:{...headers,'Content-Type':type},
    body,signal:AbortSignal.timeout(60000),redirect:'error'})
  if(!r.ok) throw Error(new URL(url).pathname+' HTTP '+r.status)
  return r
}
function probe(file,output=false){
  const {streams,format}=JSON.parse(execFileSync('ffprobe',['-v','error','-protocol_whitelist','file','-f','mov','-show_streams','-show_format','-of','json',file],{timeout:10000}))
  const video=streams.find(s=>s.codec_type==='video'),audio=streams.find(s=>s.codec_type==='audio')
  assert(video && audio && video.width*16===video.height*9 && video.width*video.height<=9000000)
  assert(Math.abs(Number(format.duration)-10)<0.05)
  if(output){
    assert.equal(video.codec_name,'h264')
    assert.equal(video.width,1080)
    assert.equal(video.r_frame_rate,'30/1')
    assert.equal(audio.codec_name,'aac')
  }
}
const file=process.argv[2]
assert(file && (await stat(file)).size<=52428800,'Informe um MP4 até 50 MiB')
probe(file)
const mix=execFileSync('ffmpeg',['-nostdin','-v','error','-protocol_whitelist','file','-f','mov','-i',file,'-vn','-af','apad','-t','10','-ar','48000','-ac','2','-f','f32le','pipe:1'],{maxBuffer:5000000,timeout:20000})
assert.equal(mix.length,3840000)
if(process.argv[3]==='--local'){
  probe(file,true)
  console.log('Entrada e PCM válidos. Sem rede.')
  process.exit(0)
}
assert(email && password,'Conta de teste ausente no cofre')
const {publicConfig}=await (await request(preview+'/api/me',access)).json()
assert.equal(publicConfig.supabaseUrl,base)
const apikey=publicConfig.supabaseAnonKey
assert(apikey && apikey!=='mock')
const login=await request(base+'/auth/v1/token?grant_type=password',{apikey},JSON.stringify({email,password}))
const {access_token,user}=await login.json()
const Authorization='Bearer '+access_token
const auth={apikey,Authorization}
try{
  const me=await (await request(preview+'/api/me',{...access,Authorization})).json()
  assert.equal(me.user?.id,user.id)
  const id=crypto.randomUUID()
  const root=base+'/storage/v1/object/nx-private/'+user.id+'/'
  const input=root+'input/'+id+'/'
  const plan={seconds:10,scenes:[{clip:0,start:0,end:1,until:10,move:{z0:1,z1:1,pan:0}}]}
  await request(input+'0.mp4',auth,await readFile(file),'video/mp4')
  await request(input+'mix.raw',auth,mix,'application/octet-stream')
  await request(input+'plan.json',auth,JSON.stringify(plan))
  console.log('ID do piloto',id)
  const queue=base+'/rest/v1/nx_renders'
  await request(queue,auth,JSON.stringify({id}))
  const deadline=Date.now()+1200000
  for(;;){
    if(Date.now()>deadline) throw Error('Consulte Minhas exportações antes de reenviar.')
    await sleep(5000)
    const [row]=await (await request(queue+'?id=eq.'+id,auth)).json()
    console.log(row.state,row.attempts)
    if(row.state==='failed') throw Error('Falha no worker')
    if(row.state!=='done') continue
    const name=id+'-'+row.attempts+'.mp4'
    const result=await request(root+'output/'+name,auth)
    await writeFile(name,new Uint8Array(await result.arrayBuffer()),{flag:'wx',mode:0o600})
    probe(name,true)
    console.log('OK',name,row.elapsed_ms,'ms')
    break
  }
}finally{
  await request(base+'/auth/v1/logout?scope=local',auth,'{}')
}
