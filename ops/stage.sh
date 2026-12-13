#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ ${NX_STAGE_REF:-} =~ ^[a-z0-9]{20}$ && ${NX_PROD_REF:-} =~ ^[a-z0-9]{20}$ && $NX_STAGE_REF != "$NX_PROD_REF" ]] || exit 2
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
mkdir -p "$dir/public" "$dir/functions/api"
git archive HEAD index.html 'nexora-*.js' nexora-theme.css vendor tracks | tar -x -C "$dir/public"
echo -e '/*\n  X-Robots-Tag: noindex, nofollow' > "$dir/public/_headers"
git show HEAD:functions/api/me.js > "$dir/functions/api/me.js"
cat > "$dir/functions/api/_middleware.js" <<JS
export function onRequest({request,env,next}) {
  if(new URL(request.url).pathname !== '/api/me' || request.method !== 'GET')
    return Response.json({error:'Operação desativada na homologação'}, {status:403})
  if(env.SUPABASE_URL !== 'https://$NX_STAGE_REF.supabase.co')
    return new Response('Staging sem configuração isolada',{status:503})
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
