/* PostgreSQL real em memória. Nenhum Supabase ou fornecedor externo. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {PGlite}=require(path.join(process.env.NX_PG||'/tmp/nexora-budget-pg','node_modules','@electric-sql','pglite'));
const root=path.join(__dirname,'..');const A='11111111-1111-1111-1111-111111111111',B='22222222-2222-2222-2222-222222222222',run='abcdef12';let n=0;
const check=(label,v)=>{assert.ok(v,label);console.log('✔',label);n++};
(async()=>{
 const db=new PGlite();
 await db.exec('create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; grant usage on schema public to anon, authenticated, service_role;');
 await db.exec(fs.readFileSync(path.join(root,'supabase/nx_v5_jobs.sql'),'utf8'));
 const sql=fs.readFileSync(path.join(root,'supabase/nx_v5_budget_guard.sql'),'utf8');await db.exec(sql);await db.exec(sql);check('migração repetível',true);
 const reserve=async(u,key,cost=35,pool=100,per=100)=> (await db.query('select public.nx_v5_budget_reserve($1,$2,$3,$4,$5,$6) as v',[u,run,key,cost,pool,per])).rows[0].v;
 const snapshot=async(u)=> (await db.query('select public.nx_v5_budget_snapshot($1,$2) as v',[u,run])).rows[0].v;
 await db.exec('set role service_role');
 const key=x=>'u'+x+'|video_b2|'+run+'|35';
 check('orçamento zero bloqueia',!(await reserve(A,key('aa'),35,0,100)).ok);
 check('primeira reserva passa',(await reserve(A,key('a1'))).ok);
 check('chave duplicada não aprova nova reserva',(await reserve(A,key('a1'))).why==='duplicate');
 check('segunda reserva passa',(await reserve(B,key('b1'))).ok);
 check('terceira reserva ultrapassaria pool e não grava',(await reserve(A,key('a2'))).why==='budget');
 check('pool soma usuários; execução isola usuário',(await snapshot(A)).pool_cents===70&&(await snapshot(A)).run_cents===35);
 check('limite por sessão bloqueia independente do pool',(await reserve(A,key('a2'),35,500,60)).why==='budget');
 check('valor divergente da chave rejeitado',(await reserve(A,key('a2'),36,500,500)).why==='invalid');
 await db.query("update public.nx_v5_jobs set state='failed' where user_id=$1 and step=$2",[B,key('b1')]);
 check('falha comprovada libera somente a reserva correspondente',(await snapshot(A)).pool_cents===35&&(await reserve(A,key('a3'))).ok);
 // Simulate >1000 entries, validate complete server-side aggregate (no REST row page).
 await db.query("insert into public.nx_v5_jobs(user_id,client_run,step,state) select $1,'usdpool','uold'||i||'|hand|00000000|1','reserved' from generate_series(1,1200) i",[B]);
 check('soma integral >1000 registros sem paginação',(await snapshot(A)).pool_cents===1270);
 check('não ignora linha antiga malformada',await db.query("insert into public.nx_v5_jobs(user_id,client_run,step,state) values($1,'usdpool','invalid','reserved')",[B]).then(async()=>!(await reserve(A,key('a4'),35,5000,5000)).ok));
 await db.exec('reset role');
 for(const role of ['anon','authenticated']){
  await db.exec('set role '+role);let denied=0;try{await snapshot(A)}catch{denied++}try{await reserve(A,key('a5'))}catch{denied++}await db.exec('reset role');
  check(role+' não pode ler nem reservar orçamento',denied===2);
 }
 const before=(await db.query('select count(*)::int n from public.nx_v5_jobs')).rows[0].n;
 await db.exec(fs.readFileSync(path.join(root,'supabase/nx_v5_budget_guard_rollback.sql'),'utf8'));
 check('rollback remove RPCs sem apagar livro-razão',(await db.query('select count(*)::int n from public.nx_v5_jobs')).rows[0].n===before&&(await db.query("select count(*)::int n from pg_proc where proname in ('nx_v5_budget_reserve','nx_v5_budget_snapshot')")).rows[0].n===0);
 await db.close();console.log(n+' passaram • 0 falharam');
})().catch(e=>{console.error(e.message);process.exit(1)});
