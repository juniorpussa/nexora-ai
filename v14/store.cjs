"use strict";
const {PGlite}=require("@electric-sql/pglite"),fs=require("node:fs"),path=require("node:path");
const {money}=require("./budget.cjs");
const {need}=require("../gates-134.cjs");
const sql=name=>fs.readFileSync(path.join(__dirname,"../supabase",name+".sql"),"utf8");
const first=async(db,q,p=[])=>(await db.query(q,p)).rows[0];
async function open(folder){
 const db=new PGlite(folder);
 await db.waitReady;
 if(folder&&!fs.existsSync(folder+".before140.tar.gz"))fs.writeFileSync(folder+".before140.tar.gz",Buffer.from(await (await db.dumpDataDir("gzip")).arrayBuffer()),{flag:"wx",mode:0o600});
 for(const role of ["anon","authenticated","service_role"])
  if(!await first(db,"select 1 from pg_roles where rolname=$1",[role]))await db.exec("create role "+role+(role==="service_role"?" bypassrls":""));
 await db.transaction(async t=>{await t.exec(sql("nx_commercial_134"));await t.exec(sql("nx_commercial_140"))});
 const load=(owner,id)=>first(db,"select * from nx14_project where owner_id=$1 and id=$2",[owner,id]);
 const spent=async t=>Number((await first(t,"select coalesce(sum(coalesce(actual,reserved)),0) as usd from nx14_operation")).usd);
 return {db,load,spent:()=>spent(db),
  list:async owner=>(await db.query("select id,revision,state->>'title' as title,state->>'stage' as stage from nx14_project where owner_id=$1 order by updated_at desc",[owner])).rows,
  async save(owner,id,revision,state){
   return db.transaction(async t=>{
    const row=revision?await first(t,"update nx14_project set revision=revision+1,state=$4,updated_at=now() where owner_id=$1 and id=$2 and revision=$3 returning *",[owner,id,revision,state]):
      await first(t,"insert into nx14_project(owner_id,id,state) values($1,$2,$3) returning *",[owner,id,state]);
    need(row,"REVISÃO_DESATUALIZADA");
    await t.query("insert into nx14_history(owner_id,project_id,revision,snapshot) values($1,$2,$3,$4)",[owner,id,row.revision,state]);return row;
   })
  },
  async ledger(owner,id){
   const rows=(await db.query(`select case when kind like 'fal-ai/%' then 'fal' else 'OpenRouter' end as provider,
    kind,status,count(*)::int calls,coalesce(sum(actual),0)::float8 actual,
    coalesce(sum(reserved) filter(where actual is null),0)::float8 reserved
    from nx14_operation where owner_id=$1 and project_id=$2 group by 1,2,3 order by 1,2,3`,[owner,id])).rows;
   return rows;
  },
  // Restrito ao operador no banco local. Um item de fatura só pode ser atribuído uma vez.
  async settle(owner,id,fingerprint,amount,receipt){
   need(Number.isFinite(amount)&&amount>=0&&typeof receipt==="string"&&receipt.trim().length>=4,"FATURA");
   const row=await first(db,`update nx14_operation set actual=$4,receipt=$5
    where owner_id=$1 and project_id=$2 and fingerprint=$3 and actual is null and status<>'pending'
    returning actual`,[owner,id,fingerprint,money(amount),receipt.trim()]);
   need(row,"CONCILIAÇÃO_BLOQUEADA");return Number(row.actual);
  },
  async once({owner,id,fingerprint,kind,reserve,limit,allow,attempt},call){
   const ids=[owner,id,fingerprint];
   const existing=await db.transaction(async t=>{
    await t.exec("lock table nx14_operation in share row exclusive mode");
    const old=await first(t,"select * from nx14_operation where owner_id=$1 and project_id=$2 and fingerprint=$3",ids);
    if(old){need(old.status==="done","OPERAÇÃO_PENDENTE_CONFERIR_FATURA");return old}
    if(kind===require("./budget.cjs").judge){
     const used=(await t.query("select status from nx14_operation where owner_id=$1 and project_id=$2 and kind=$3",[owner,id,kind])).rows;
     need(used.length<2&&attempt===used.length+1&&used.every(r=>r.status==="done"),"RODADA_ENCERRADA");
    }
    need(allow&&Number.isFinite(reserve)&&reserve>0&&Number.isFinite(limit)&&limit>0,"ORÇAMENTO_BLOQUEADO");
    reserve=money(reserve);
    const blocked=await first(t,"select 1 from nx14_operation where actual>reserved limit 1");
    need(!blocked&&Math.round(await spent(t)*1e6)+Math.round(reserve*1e6)<=Math.floor(Math.min(limit,10)*1e6),"ORÇAMENTO_BLOQUEADO");
    await t.query("insert into nx14_operation(owner_id,project_id,fingerprint,kind,status,reserved) values($1,$2,$3,$4,'pending',$5)",[...ids,kind,reserve]);
   });
   if(existing)return existing.result;
   try{
    const {result,actual,reference}=await call();
    const amount=Number.isFinite(actual)&&actual>=0?money(actual):null;
    const valid=result!=null&&(actual==null||amount!==null)&&!(amount>reserve);
    await db.query("update nx14_operation set status=$4,actual=$5,result=$6,provider_ref=$7 where owner_id=$1 and project_id=$2 and fingerprint=$3",
      [...ids,valid?"done":"uncertain",amount,valid?result:null,typeof reference==="string"?reference.slice(0,200):null]);
    need(valid,"CONFERIR_RESPOSTA_E_FATURA");
    return result;
   }catch(e){
    await db.query("update nx14_operation set status='uncertain' where owner_id=$1 and project_id=$2 and fingerprint=$3 and status='pending'",ids);
    throw e;
   }
  }
 };
}
module.exports={open,sql};
