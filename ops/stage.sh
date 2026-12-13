#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
NX_STAGE_REF=sslzzblmyiggkyavuxrm
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
mkdir -p "$dir/public" "$dir/functions/api"
git archive HEAD index.html 'nexora-*.js' nexora-theme.css vendor tracks | tar -x -C "$dir/public"
git show HEAD:homologacao/v101/piloto-nexora.mp4 > "$dir/public/piloto-nexora.mp4"
sed -i '/id="nxLibrary"/i\          <a class="nx-vault-btn" href="/piloto-nexora.mp4" target="_blank" rel="noopener">Assistir ao piloto de homologação · 10 s</a>' "$dir/public/index.html"
echo -e '/*\n  X-Robots-Tag: noindex, nofollow' > "$dir/public/_headers"
git show HEAD:functions/api/me.js > "$dir/functions/api/me.js"
cat > "$dir/functions/api/_middleware.js" <<JS
export function onRequest({request,env,next}) {
  if(new URL(request.url).pathname !== '/api/me' || request.method !== 'GET')
    return Response.json({error:'Operação desativada na homologação'}, {status:403})
  if(env.SUPABASE_URL !== 'https://$NX_STAGE_REF.supabase.co' || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY)
    return Response.json({error:'Login de homologação aguardando configuração do Preview.'},{status:503})
  return next()
}
JS
cd "$dir"
case ${1:-local} in
 local) wrangler pages dev public --ip 127.0.0.1 --port 8791 --binding SUPABASE_URL=https://$NX_STAGE_REF.supabase.co --binding SUPABASE_ANON_KEY=mock --binding SUPABASE_SERVICE_ROLE_KEY=mock ;;
 preview)
   node --input-type=module <<'JS'
const {CLOUDFLARE_ACCOUNT_ID:id,CLOUDFLARE_API_TOKEN:token}=process.env
if(!/^[a-f0-9]{32}$/.test(id)||!token) throw Error('Credenciais Cloudflare ausentes')
const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+id+'/pages/projects/nexora-v101-staging',
 {headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)})
const {result}=await response.json()
if(!response.ok||!result?.production_branch||result.production_branch==='v101-preview') throw Error('Preview não confirmado')
JS
   wrangler pages deploy public --project-name nexora-v101-staging --branch v101-preview ;;
 *) exit 2 ;;
esac
