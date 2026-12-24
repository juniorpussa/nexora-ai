/* Isolated PostgreSQL fixture: never use production rows. Run with PGlite installed at NX_PG. */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {PGlite}=require(path.join(process.env.NX_PG||"/tmp/nexora-budget-pg","node_modules","@electric-sql","pglite"));
const A="11111111-1111-4111-8111-111111111111",B="22222222-2222-4222-8222-222222222222",I="33333333-3333-4333-8333-333333333333",J="44444444-4444-4444-8444-444444444444",K="55555555-5555-4555-8555-555555555555";
(async()=>{
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create table public.profiles(id uuid primary key,credits integer,plan_name text);
 create table public.credit_ledger(id bigint generated always as identity primary key,user_id uuid,delta integer,balance_after integer,task text,description text,reference_id text);
 grant usage on schema public to anon,authenticated,service_role;
 grant select,update on public.profiles to service_role;grant select,insert on public.credit_ledger to service_role;grant usage,select on all sequences in schema public to service_role;
 insert into public.profiles values ('${A}',10,'old'),('${B}',20,'old');`);
 const migration=fs.readFileSync(path.join(__dirname,"../supabase/migrations/admin_credit_adjust_atomic.sql"),"utf8");
 await db.exec(migration);await db.exec(migration);
 const invoke=(id=I,actor=A,target=B,amount=5,desc="reason",plan="new")=>db.query("select public.nx_admin_adjust_credits($1,$2,$3,$4,$5,$6) as r",[id,actor,target,amount,desc,plan]);
 const profile=async()=> (await db.query("select credits,plan_name from public.profiles where id=$1",[B])).rows[0];
 const count=async(table)=>(await db.query("select count(*)::int n from public."+table)).rows[0].n;
 for(const role of ["anon","authenticated"]){await db.exec("set role "+role);await assert.rejects(invoke());await assert.rejects(db.query("select * from public.nx_admin_credit_adjustments"));await db.exec("reset role");}
 await db.exec("set role service_role");
 assert.equal((await invoke()).rows[0].r.alreadyApplied,false);
 assert.deepEqual(await profile(),{credits:25,plan_name:"new"});
 assert.equal((await invoke()).rows[0].r.alreadyApplied,true);assert.equal(await count("credit_ledger"),1);
 await assert.rejects(invoke(I,B));await assert.rejects(invoke(I,A,B,6));await assert.rejects(invoke(J,A,B,-26));
 assert.deepEqual(await profile(),{credits:25,plan_name:"new"});
 await db.exec(`reset role;alter table public.credit_ledger add constraint injected_failure check(reference_id<>'admin_${J}');set role service_role;`);
 await assert.rejects(invoke(J,A,B,5,"reason","bad"));assert.deepEqual(await profile(),{credits:25,plan_name:"new"});assert.equal(await count("nx_admin_credit_adjustments"),1);
 assert.equal((await invoke(K,A,B,-5,"reason",null)).rows[0].r.newBalance,20);assert.deepEqual(await profile(),{credits:20,plan_name:"new"});assert.equal(await count("credit_ledger"),2);
 await db.close();console.log("PASS: grants, atomicidade, replay, divergências, saldo negativo e rollback do ledger.");
})().catch(e=>{console.error(e.message);process.exitCode=1;});
