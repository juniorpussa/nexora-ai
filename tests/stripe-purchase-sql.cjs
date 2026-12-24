/* PostgreSQL real em PGlite. Schema mínimo inferido do código; validar schema remoto antes de migrar. */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {PGlite}=require(path.join(process.env.NX_PG||"/tmp/nexora-budget-pg","node_modules","@electric-sql","pglite"));
const A="11111111-1111-4111-8111-111111111111",B="22222222-2222-4222-8222-222222222222";
(async()=>{
 const db=new PGlite();let pass=0;
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create table public.profiles(id uuid primary key,credits integer,plan_name text);
 create table public.credit_ledger(id bigint generated always as identity primary key,user_id uuid,delta integer,balance_after integer,task text,description text,reference_id text);
 grant usage on schema public to anon, authenticated, service_role;
 grant select,update on public.profiles to service_role;grant select,insert on public.credit_ledger to service_role;grant usage,select on all sequences in schema public to service_role;
 insert into public.profiles values ('${A}',10,'test'),('${B}',20,'test');`);
 const migration=fs.readFileSync(path.join(__dirname,"../supabase/migrations/stripe_purchase_atomic.sql"),"utf8");
 await db.exec(migration);await db.exec(migration);
 const invoke=(session="cs_test_one",user=A,plan="inicial_60",amt=4000)=>db.query("select public.nx_apply_stripe_purchase($1,$2,$3,$4,'brl') as r",[session,user,plan,amt]);
 const balance=async(user=A)=>(await db.query("select credits from public.profiles where id=$1",[user])).rows[0].credits;
 const t=async(label,fn)=>{await fn();pass++;console.log("✔ "+label);};
 await t("anon/authenticated sem EXECUTE",async()=>{for(const r of ["anon","authenticated"]){await db.exec("set role "+r);await assert.rejects(invoke());await db.exec("reset role");}});
 await db.exec("set role service_role");
 await t("saldo e histórico numa transação",async()=>{assert.equal((await invoke()).rows[0].r.alreadyCredited,false);assert.equal(await balance(),70);assert.equal((await db.query("select count(*)::int n from public.credit_ledger")).rows[0].n,1);});
 await t("replay e divergência de conta",async()=>{assert.equal((await invoke()).rows[0].r.alreadyCredited,true);await assert.rejects(invoke("cs_test_one",B));assert.equal(await balance(),70);assert.equal(await balance(B),20);});
 await t("valor incorreto e perfil ausente",async()=>{await assert.rejects(invoke("cs_test_bad",A,"inicial_60",1));await assert.rejects(invoke("cs_test_missing","33333333-3333-4333-8333-333333333333"));assert.equal(await balance(),70);});
 await db.exec("reset role;alter table public.credit_ledger add constraint injected_failure check(reference_id <> 'stripe_cs_test_fail');set role service_role;");
 await t("falha do ledger reverte incremento e recibo",async()=>{await assert.rejects(invoke("cs_test_fail"));assert.equal(await balance(),70);assert.equal((await db.query("select count(*)::int n from public.nx_stripe_purchases")).rows[0].n,1);});
 await t("segunda sessão distinta credita uma vez e preserva outro usuário",async()=>{await invoke("cs_test_two",B);assert.equal(await balance(B),80);assert.equal(await balance(),70);});
 await db.close();console.log(pass+" passaram • 0 falharam");
})().catch(e=>{console.error(e);process.exitCode=1;});
