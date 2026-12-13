// Parent keeps the SQL queue alive while child workers are killed and restarted.
// Network is mocked. FFmpeg and FFprobe are real. No external project is used.
import {fork,execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
const dir=process.env.NX_FIXTURE
if(dir){
 let seq=0
 const waiters=new Map()
 process.on('message',({id,data})=>{waiters.get(id)(Response.json(data));waiters.delete(id)})
 globalThis.fetch=async(url,{headers,method,body})=>{
  assert.equal(headers.apikey,'sb_secret_fixture')
  assert(!headers.Authorization)
  const path=new URL(url).pathname
  if(path.includes('/input/')){
    const file=path.split('/').pop()
    if(process.env.INTERRUPT){process.send({interrupt:true});await new Promise(()=>{})}
    return new Response(await readFile(dir+'/'+file))
  }
  if(path.includes('/output/')){
    assert.equal(body.subarray(4,8).toString(),'ftyp')
    process.send({output:path.split('/').pop()})
    return Response.json({})
  }
  const id=++seq
  return new Promise(resolve=>{
    waiters.set(id,resolve)
    process.send({url,method,id,state:JSON.parse(body).state})
  })
 }
 await import('../worker/main.mjs')
}else{
 const {PGlite}=await import((process.env.NX_PG||'/tmp/pg')+'/node_modules/@electric-sql/pglite/dist/index.js')
 const db=new PGlite()
 const temp=await mkdtemp(tmpdir()+'/nx-restart-')
 const children=[]
 let peak=0,interrupted=false
 const outputs=[],errors=[]
 function launch(interrupt){
   const c=fork(fileURLToPath(import.meta.url),[],{env:{PATH:process.env.PATH,TMPDIR:temp,NX_FIXTURE:temp,
     SUPABASE_URL:'https://storage.test',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_fixture',
     CONCURRENCY:'2',INTERRUPT:interrupt?'yes':''}})
   children.push(c)
   c.on('message',async m=>{
     try{
       if(m.interrupt){interrupted=true;c.kill('SIGKILL');return}
       if(m.output){outputs.push(m.output);return}
       const q=new URL(m.url).searchParams
       let data=[]
       if(m.method==='POST'){
         data=(await db.query('select * from nx_claim_render()')).rows
         peak=Math.max(peak,(await db.query("select count(*)::int n from nx_renders where state='running'")).rows[0].n)
       }else{
         assert.equal(m.method,'PATCH')
         assert.equal(q.get('state'),'eq.running')
         assert.equal(m.state,'done')
         const r=await db.query("update nx_renders set state='done' where id=$1 and attempts=$2 and state='running' returning id",[q.get('id').slice(3),+q.get('attempts').slice(3)])
         assert.equal(r.rows.length,1)
       }
       if(c.connected)c.send({id:m.id,data})
     }catch(e){errors.push(e)}
   })
   return c
 }
 try{
  const sql=await readFile('supabase/nx_v101.sql','utf8')
  const claim=sql.match(/create function public.nx_claim_render\(\)[\s\S]*?\$\$;/)[0]
  await db.exec(`create table nx_renders(id text primary key,user_id text default 'fixture',state text default 'queued',attempts int default 0,created_at timestamptz default now(),lease_until timestamptz,finished_at timestamptz);
   ${claim} insert into nx_renders(id) values ('a');`)
  const first=launch(true)
  await once(first,'exit')
  assert(interrupted)
  assert.equal((await db.query('select * from nx_claim_render()')).rows.length,0)
  await db.exec("update nx_renders set lease_until=now()-interval '1 second';insert into nx_renders(id) values ('b')")
  execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','testsrc2=size=180x320:rate=30:duration=10','-c:v','libx264','-preset','ultrafast',temp+'/0.mp4'],{timeout:30000})
  await writeFile(temp+'/mix.raw',Buffer.alloc(3840000))
  await writeFile(temp+'/plan.json',JSON.stringify({seconds:10,scenes:[{clip:0,start:0,end:1,until:10}]}))
  launch(false)
  for(let i=0;i<480;i++){
   if(errors.length)throw errors[0]
   if((await db.query("select id from nx_renders where state='done'")).rows.length===2)break
   await sleep(250)
  }
  assert.deepEqual((await db.query("select id,attempts from nx_renders where state='done' order by id")).rows,[{id:'a',attempts:2},{id:'b',attempts:1}])
  assert.deepEqual(outputs.sort(),['a-2.mp4','b-1.mp4'])
  assert.equal(peak,2)
  console.log('OK SIGKILL, reserva não vencida protegida, 2 jobs simultâneos, 2 saídas exclusivas, chave opaca apenas em apikey')
 }finally{
   for(const c of children)if(c.exitCode===null&&!c.signalCode)c.kill()
   await db.close()
   await rm(temp,{recursive:true,force:true})
 }
}
