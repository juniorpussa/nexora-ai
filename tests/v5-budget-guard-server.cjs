/* Handler real com PostgreSQL em memória e TODAS chamadas externas interceptadas. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {PGlite}=require(path.join(process.env.NX_PG||'/tmp/nexora-budget-pg','node_modules','@electric-sql','pglite'));
const root=path.join(__dirname,'..');const A='11111111-1111-1111-1111-111111111111';let n=0,provider=0,debits=0,refunds=0,providerMode='failed';
const check=(label,v)=>{assert.ok(v,label);console.log('✔',label);n++};
(async()=>{
 const db=new PGlite();await db.exec('create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; grant usage on schema public to anon, authenticated, service_role;');
 for(const f of ['nx_v5_jobs.sql','nx_v5_budget_guard.sql'])await db.exec(fs.readFileSync(path.join(root,'supabase',f),'utf8'));
 await db.exec('set role service_role');
 let email='comercial@jcaatacadista.com';
 const J=(data,status=200)=> new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
 global.fetch=async (u,opt={})=>{
  u=String(u);const b=opt.body?JSON.parse(opt.body):{};
  if(u.includes('/auth/v1/user'))return J({id:A,email});
  if(u.includes('/profiles?'))return J([{credits:1000}]);
  if(u.endsWith('/rpc/nx_v5_budget_snapshot')) return J((await db.query('select public.nx_v5_budget_snapshot($1,$2) v',[b.p_user,b.p_run])).rows[0].v);
  if(u.endsWith('/rpc/nx_v5_budget_reserve'))return J((await db.query('select public.nx_v5_budget_reserve($1,$2,$3,$4,$5,$6) v',[b.p_user,b.p_run,b.p_key,b.p_cost,b.p_pool,b.p_run_cap])).rows[0].v);
  if(u.endsWith('/rpc/deduct_credits')){debits++;return J([{ok:true,new_balance:997}]);}
  if(u.endsWith('/rpc/add_credits')){refunds++;return J([{ok:true,new_balance:1000}]);}
  if(u.includes('/nx_v5_jobs?') && opt.method==='POST'){await db.query('insert into public.nx_v5_jobs(user_id,client_run,step,state) values($1,$2,$3,$4) on conflict(user_id,client_run,step) do update set state=excluded.state',[b.user_id,b.client_run,b.step,b.state]);return J([],201);}
  if(/^https:\/\/queue\.fal\.run\//.test(u)){provider++; return providerMode==='failed'?J({error:'simulado'},503):J({request_id:'sim-id'});}
  throw Error('URL inesperada bloqueada no teste: '+u);
 };
 const H=await import(path.join(root,'functions/api/generate.js'));
 const baseEnv={SUPABASE_URL:'https://sb.test',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'fake',FAL_KEY:'fake',NX_FALLBACK_SECRET:'sig-test',V5_BUDGET_GUARD_STRICT:'1',V5_USD_BUDGET:'0.70',V5_USD_PER_RUN:'0.70',V5_BUDGET_RATES_JSON:JSON.stringify({confirmed:true,validUntil:new Date(Date.now()+86400000).toISOString(),stepUsd:{video_b2:'0.35'}})};
 const call=async(body,ext={})=>{const r=await H.onRequestPost({request:new Request('https://x.test/api/generate',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer fake','x-nx-intent':'user'},body:JSON.stringify(body)}),env:{...baseEnv,...ext}});return {s:r.status,j:await r.json()}};
 const start=await call({task:'v5_start',durationSec:15});check('admin não ignora teto no modo estrito',start.s===200&&start.j.admin===false);
 const step={task:'v5_step',token:start.j.token,step:'video_b2:0',imageUrl:'https://v3b.fal.media/x.png',clientRun:'test-guard'};
 let r=await call({...step,clientRun:'usdpool'});check('cliente não escreve no identificador contábil reservado',r.s===400&&r.j.code==='V5_BAD_RUN'&&provider===0);
 r=await call(step,{V5_USD_BUDGET:'0'});check('zero externo bloqueia ANTES de débito e submit',r.s===402&&r.j.code==='V5_USD_BUDGET'&&provider===0&&debits===0);
 r=await call(step,{V5_BUDGET_RATES_JSON:''});check('preço não autorizado bloqueia antes do submit',r.s===402&&debits===0&&provider===0);
 r=await call(step,{V5_BUDGET_RATES_JSON:JSON.stringify({confirmed:true,validUntil:'2020-01-01T00:00:00Z',stepUsd:{video_b2:'0.35'}})});check('cotação vencida bloqueia',r.s===402&&provider===0);
 r=await call({task:'v5_budget',token:start.j.token});check('consulta de orçamento inicial não gera/débita',r.s===200&&r.j.remainingPool===.7&&provider===0&&debits===0);
 r=await call(step);check('falha ambígua do fornecedor: uma chamada, crédito estornado, erro fatal',r.s===402&&r.j.code==='V5_USD_BUDGET'&&provider===1&&debits===1&&refunds===1);
 r=await call({task:'v5_budget',token:start.j.token});check('reserva incerta NÃO é liberada',r.j.remainingPool===.35);
 providerMode='success';r=await call(step);check('segunda reserva ainda cabe; job simulado aceito',r.s===200&&r.j.ok===true&&provider===2&&debits===2);
 r=await call(step);check('terceira tentativa bloqueada pelo agregado SQL, sem chamadas/débitos',r.s===402&&provider===2&&debits===2);
 const fresh=await call({task:'v5_start',durationSec:15});r=await call({...step,token:fresh.j.token});check('troca de token não renova pool',r.s===402&&provider===2);
 await db.close();console.log(n+' passaram • 0 falharam');
})().catch(e=>{console.error(e.stack);process.exit(1)});
