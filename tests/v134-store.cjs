const {PGlite}=require("@electric-sql/pglite"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const pg=new PGlite();
 try{
  await pg.exec("create role anon;create role authenticated;create role service_role bypassrls;");
  const sql=fs.readFileSync(require("node:path").join(__dirname,"../supabase/nx_commercial_134.sql"),"utf8");
  await pg.exec(sql);await pg.exec(sql);
  for(const role of ["anon","authenticated"]){
   await pg.exec("set role "+role);
   await assert.rejects(pg.query("select * from public.nx_commercial_134"),/permission denied/);
   await assert.rejects(pg.query("update public.nx_commercial_134 set copy_allowance=2"),/permission denied/);
   await pg.exec("reset role");
  }
  await pg.exec("set role service_role");
  const q=await pg.query("insert into nx_commercial_134(owner_id,revision,workflow) values(gen_random_uuid(),gen_random_uuid(),'{}') returning *");
  const row=q.rows[0];assert.equal(row.voice_allowance,0);assert.equal(row.copy_allowance,0);
  await assert.rejects(pg.query("update nx_commercial_134 set voice_allowance=2"),/check constraint/);
  await pg.query("update nx_commercial_134 set voice_allowance=1");
  const reserve=()=>pg.query("update nx_commercial_134 set voice_allowance=0,revision=gen_random_uuid() where revision=$1 and owner_id=$2 and voice_allowance=1 returning *",[row.revision,row.owner_id]);
  const a=await Promise.all([reserve(),reserve()]);assert.equal(a.flatMap(x=>x.rows).length,1);
  console.log("OK migration idempotente, acesso negado, cotas e reserva concorrente");
 }finally{await pg.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
