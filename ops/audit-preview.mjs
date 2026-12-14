// Read-only. Never log response bodies, API tokens or Cloudflare account identifiers.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
const preview='https://v101-preview.nexora-v101-staging.pages.dev'
const origin='https://sslzzblmyiggkyavuxrm.supabase.co'
async function get(url,token){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000),
   headers:token?{Authorization:'Bearer '+token}:{}})
 if(r.status!==200)throw Error('HTTP '+r.status+' '+new URL(url).hostname)
 return r
}
async function verify(){
 const {CLOUDFLARE_API_TOKEN:token,CLOUDFLARE_ACCOUNT_ID:id}=process.env
 assert(token&&/^[a-f0-9]{32}$/.test(id),'Acesso Cloudflare ausente')
 const cf='https://api.cloudflare.com/client/v4'
 const result=async path=>(await (await get(cf+path,token)).json()).result
 assert((await result('/user/tokens/verify')).status==='active')
 const root='/accounts/'+id+'/pages/projects/nexora-v101-staging'
 const project=await result(root)
 const vars=project.deployment_configs.preview.env_vars
 assert(vars.SUPABASE_URL.value===origin)
 for(const name of ['SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY'])assert(vars[name].type==='secret_text')
 const list=await result(root+'/deployments')
 assert(list.some(x=>x.environment==='preview'&&x.latest_stage.status==='success'&&x.aliases?.includes(preview)))
 console.log('Preview e configuração confirmados. Histórico visível:',list.length,'deploys,',list.filter(x=>x.environment==='production').length,'em produção')
 const pub=await get(preview+'/api/me')
 assert(pub.headers.get('cache-control')?.includes('no-store'))
 const info=await pub.json()
 assert(info.user===null && info.publicConfig.supabaseUrl===origin)
 assert(Object.keys(info.publicConfig).sort().join(',')==='supabaseAnonKey,supabaseUrl')
 const key=info.publicConfig.supabaseAnonKey
 if(!key.startsWith('sb_publishable_')){
   const claims=JSON.parse(Buffer.from(key.split('.')[1],'base64url'))
   assert(claims.role==='anon'&&claims.ref===origin.split('.')[0].slice(8))
 }
 const files=execFileSync('git',['ls-files','-z','index.html','nexora-*.js','nexora-theme.css','vendor','tracks'],{encoding:'utf8',env:{PATH:process.env.PATH}}).split('\0').filter(p=>/\.(html|js|css|json|mjs)$/.test(p))
 const sensitive=/sb_secret_[\w-]+|SUPABASE_SERVICE_ROLE_KEY|CLOUDFLARE_API_TOKEN|postgres(?:ql)?:\/\/[^/\s]+:[^/\s]+@/i
 function scan(text){
   assert(!sensitive.test(text),'Indicador sensível na saída pública')
   for(const [,payload] of text.matchAll(/eyJ[\w-]+\.([\w-]+)\.[\w-]+/g))
     assert(!Buffer.from(payload,'base64url').toString().includes('service_role'))
 }
 for(const f of files)scan(await readFile(f,'utf8'))
 scan(JSON.stringify(info))
 for(const f of ['/','/nexora-saas.js','/nexora-cloud.js'])scan(await (await get(preview+f)).text())
 console.log('Configuração pública, cache e varredura OK:',files.length,'arquivos locais e 3 recursos publicados')
}
verify().catch(e=>{console.error('Auditoria interrompida:',e.name,e.message.startsWith('HTTP ')?e.message.slice(0,8):'');process.exitCode=1})
