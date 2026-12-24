// Candidato de homologação: nenhum endpoint pago, checkout ou publicação liberado por padrão.
// A configuração é SOMENTE do ambiente de servidor, não de localStorage, query ou cabeçalho do cliente.
import { strictV5Budget, strictBudgetConfig, strictStepCost, ttsPilotRequest } from "./_lib/v5-budget-guard.js";
const deny=(code="NX_RELEASE_LOCKED",status=423)=>new Response(JSON.stringify({ok:false,error:"Ambiente de homologação bloqueado para esta operação.",code,charged:0}),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const exactHost=(url,host)=>Boolean(host)&&url.protocol==="https:"&&url.host===String(host).trim().toLowerCase();
const localTasks=new Set(["get_options","sanitize_script","select_prompt"]);
const pilotTasks=new Set(["v5_start","v5_step","v5_budget","v5_jobs","v5_runs","v5_manifest","v5_job_mark","poll","tts_pilot_status"]);
async function pilotOwner(request,env,transport=fetch){
  const token=request.headers.get("Authorization")||"";
  const userId=String(env.NEXORA_PILOT_USER_ID||"");
  if(!/^Bearer \S+$/i.test(token)||!userId||!env.SUPABASE_URL||!env.SUPABASE_ANON_KEY)return false;
  try{
    const r=await transport(String(env.SUPABASE_URL).replace(/\/+$/,"")+"/auth/v1/user",{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:token}});
    if(!r.ok)return false;
    return (await r.json()).id===userId;
  }catch(e){return false;}
}
export async function releaseGate(context,transport=fetch){
  const {request,env,next}=context,url=new URL(request.url);
  let path;try{path=decodeURIComponent(url.pathname).replace(/\\/g,"/").replace(/\/{2,}/g,"/");}catch(e){return deny("NX_BAD_REQUEST",400);}
  // Arquivos estáticos não chamam APIs. Recusar caminhos ambíguos sob /api.
  if(!/^\/api(?:\/|$)/i.test(path))return next();
  if(path!==url.pathname)return deny("NX_BAD_REQUEST",400);
  const mode=String(env.NEXORA_RELEASE_MODE||"locked");
  if(mode==="live"&&exactHost(url,env.NEXORA_RELEASE_HOST))return next();
  // Configuração pública SEM_TOKEN e operações locais (sem fornecedor).
  if(path==="/api/me"&&request.method==="GET"&&!request.headers.has("Authorization"))return next();
  let body=null,action="";
  if(path==="/api/generate"&&request.method==="POST"){
    try{body=await request.clone().json();action=String(body.action||body.mode||body.task||"").trim().toLowerCase();}catch(e){return deny("NX_BAD_REQUEST",400);}
    if(localTasks.has(action))return next();
  }
  // Piloto de passos isolados. Outros motores, ações de visão, narração, checkout e publicação ficam fechados.
  if(mode!=="pilot-v5"||!exactHost(url,env.NEXORA_PILOT_HOST)||!strictV5Budget(env))return deny();
  // Sandbox Stripe isolado, desligado por padrão. A rota de webhook autentica pela assinatura Stripe.
  // A chave live nunca é aceita nesse caminho, mesmo se houver flag de teste.
  const stripeSandbox=String(env.NEXORA_STRIPE_SANDBOX||"0")==="1" && /^(sk|rk)_test_/.test(String(env.STRIPE_SECRET_KEY||"").trim());
  if(stripeSandbox && request.method==="POST" && path==="/api/webhook")return next();
  if(stripeSandbox && request.method==="POST" && path==="/api/checkout"){
    if(!await pilotOwner(request,env,transport))return deny("NX_PILOT_FORBIDDEN",403);
    return next();
  }
  // Reuso de mídias existentes no piloto: somente leitura do proprietário autenticado.
  // Nenhum upload, exclusão ou publicação é liberado por esta exceção.
  if(path==="/api/media-library"){
    if(request.method!=="GET")return deny();
    if(!await pilotOwner(request,env,transport))return deny("NX_PILOT_FORBIDDEN",403);
    return next(); // O handler também autentica e filtra pelo user_id.
  }
  // The paid narration pilot is disabled unless a new, exact, server-approved grant exists.
  if(path==="/api/generate"&&action==="submit_tts"){
    if(!ttsPilotRequest(request,env,body))return deny("NX_TTS_PILOT_LOCKED");
    if(!await pilotOwner(request,env,transport))return deny("NX_PILOT_FORBIDDEN",403);
    return next(); // handler claims the exact normalized text atomically before billing
  }
  if(path!=="/api/me"&&(path!=="/api/generate"||!pilotTasks.has(action)))return deny();
  if(!await pilotOwner(request,env,transport))return deny("NX_PILOT_FORBIDDEN",403);
  if(path==="/api/me"&&request.method!=="GET")return deny();
  // Homologação gratuita: autorização financeira anterior NÃO autoriza novas gerações.
  // Reabilitar somente após autorização explícita do proprietário, em variável de servidor nova.
  if((action==="v5_start"||action==="v5_step")&&String(env.NEXORA_PAID_PILOT_APPROVED||"0")!=="1")return deny("NX_FREE_ONLY_PILOT");
  if(action==="v5_step"){
    const allowed=String(env.NEXORA_PILOT_STEPS||"").split(",").map(x=>x.trim()).filter(Boolean);
    const step=String(body.step||"");
    const cfg=strictBudgetConfig(env);
    if(!allowed.includes(step)||!strictStepCost(cfg,step.split(":")[0],body)||cfg.pool<=0||cfg.run<=0)return deny("NX_PILOT_STEP_BLOCKED");
    if(String(request.headers.get("x-nx-intent")||"").toLowerCase()!=="user")return deny("PAID_NOT_AUTHORIZED",412);
  }
  return next();
}
export const onRequest=context=>releaseGate(context);
