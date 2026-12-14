const {PGlite}=require(require('path').join(process.env.NX_PG || '/tmp/pg','node_modules/@electric-sql/pglite'))
const assert=require('node:assert/strict')
const a='11111111-1111-1111-1111-111111111111',b='22222222-2222-2222-2222-222222222222'
async function test(){
  const db=new PGlite()
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${a}'),('${b}');
    create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
    create table storage.objects(bucket_id text,name text);
    alter table storage.objects enable row level security;
    create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
    grant usage on schema storage,auth to authenticated;
    grant insert,select on storage.objects to authenticated;`)
  await db.exec(require('fs').readFileSync('supabase/nx_v101.sql','utf8'))
  const rows=async sql=>(await db.query(sql)).rows
  await db.exec(`set role authenticated; set test.uid='${a}';
    insert into nx_renders(id) values ('${a}');
    insert into storage.objects values ('nx-private','${a}/products/p.json')`)
  assert.equal((await rows('select * from storage.objects')).length,1)
  await assert.rejects(db.exec('select * from nx_claim_render()'))
  await assert.rejects(db.exec('select * from nx_submissions'))
  await assert.rejects(db.exec(`insert into storage.objects values ('nx-private','${a}/output/fake.mp4')`))
  await db.exec(`set test.uid='${b}'`)
  assert.equal((await rows('select * from storage.objects')).length,0)
  assert.equal((await rows('select * from nx_renders')).length,0)
  await assert.rejects(db.exec(`insert into storage.objects values ('nx-private','${a}/input/p.json')`))
  await db.exec('reset role;set role service_role')
  const claim=()=>rows('select * from nx_claim_render()')
  for(let i=1;i<=3;i++){
    assert.equal((await claim())[0].attempts,i)
    assert.equal((await claim()).length,0)
    await db.exec("update nx_renders set lease_until=now()-interval '1 minute'")
  }
  assert.equal((await claim()).length,0)
  assert.equal((await rows('select state from nx_renders'))[0].state,'failed')
  await db.close()
  console.log('OK · RLS, permissões, reserva exclusiva, expiração e limite de tentativas')
}
test().catch(e=>{console.error(e);process.exitCode=1})
