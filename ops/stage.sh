#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
NX_STAGE_REF=sslzzblmyiggkyavuxrm
   if [[ ${1:-local} == preview && ${NX_ROTATION_CONFIRMED:-} != "cloudflare-and-db" ]]; then
     echo 'Preview bloqueado até confirmar a rotação do token Cloudflare e da senha do banco.' >&2
     exit 3
   fi
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
mkdir -p "$dir/public" "$dir/functions/api"
# Test the exact committed engine that will be packaged, including new niches.
mkdir -p "$dir/regression"
git archive HEAD worker/platform.js tests/platforms.cjs tests/universal.cjs nexora-director.js nexora-sales.js nexora-shots.js nexora-score.js | tar -x -C "$dir/regression"
node "$dir/regression/tests/universal.cjs"
node "$dir/regression/tests/platforms.cjs"
git archive HEAD worker/platform.js index.html 'nexora-*.js' nexora-theme.css vendor tracks | tar -x -C "$dir/public"
sed -i "s/nexora-ai-czd.pages.dev/v101-preview.nexora-v101-staging.pages.dev/g" "$dir/public/index.html"
git show HEAD:homologacao/v101/piloto-nexora.mp4 > "$dir/public/piloto-nexora.mp4"
sed -i '/id="nxLibrary"/i\          <a class="nx-vault-btn" href="/piloto-nexora.mp4" target="_blank" rel="noopener">Assistir ao piloto de homologação · 10 s</a>' "$dir/public/index.html"
echo -e '/*\n  X-Robots-Tag: noindex, nofollow' > "$dir/public/_headers"
git show HEAD:functions/api/me.js > "$dir/functions/api/me.js"
sed -i 's/const isAdminEnv = isAdminEmail(env, userEmail);/const isAdminEnv = false;/' "$dir/functions/api/me.js"
mkdir -p "$dir/lib"
git show HEAD:functions/api/generate.js > "$dir/lib/generate.js"
echo 'export {extractFromHtml,unwrapTikTokLogin,extractTikTokProductId,sniffImageMime,bytesToDataUrl};' >> "$dir/lib/generate.js"
git show HEAD:functions/api/prompts-database.js > "$dir/lib/prompts-database.js"
git show HEAD:ops/pilot-quote.mjs > "$dir/lib/pilot-quote.mjs"
git show HEAD:ops/prices.mjs > "$dir/lib/prices.mjs"
git show HEAD:ops/shop.mjs > "$dir/lib/shop.mjs"
cat > "$dir/functions/api/shop.js" <<'JS'
import * as parser from '../../lib/generate.js'
import {shop} from '../../lib/shop.mjs'
export function onRequestPost(context){
  return shop(context,parser)
}
JS
git show HEAD:worker/visual.mjs > "$dir/public/visual.mjs"
mkdir -p "$dir/worker"
git show HEAD:worker/platform.js > "$dir/worker/platform.js"
git show HEAD:nexora-sales.js > "$dir/nexora-sales.js"
git show HEAD:nexora-shots.js > "$dir/nexora-shots.js"
git show HEAD:ops/studio.mjs > "$dir/lib/studio.mjs"
git show HEAD:nexora-director.js > "$dir/lib/director.cjs"
git show HEAD:ops/studio-client.js > "$dir/public/studio-client.js"
cat > "$dir/functions/api/studio.js" <<'JS'
import director from '../../lib/director.cjs'
import {studio} from '../../lib/studio.mjs'
export function onRequestPost(ctx){
  return studio({request:ctx.request,env:{...ctx.env,NX_PREVIEW_OWNER_DIGEST:'__OWNER_DIGEST__'}},director)
}
JS
if [[ ${NX_PREVIEW_OWNER_DIGEST:-} =~ ^[a-f0-9]{64}$ ]]; then
  sed -i "s/__OWNER_DIGEST__/$NX_PREVIEW_OWNER_DIGEST/" "$dir/functions/api/studio.js"
fi
git show HEAD:ops/shop-client.js > "$dir/public/shop-client.js"
sed -i '/<\/body>/i\<script src="/studio-client.js"></script><script src="/shop-client.js"></script>' "$dir/public/index.html"
git show HEAD:ops/preview.mjs > "$dir/functions/api/_middleware.js"
cd "$dir"
case ${1:-local} in
 local) wrangler pages dev public --ip 127.0.0.1 --port 8791 --binding SUPABASE_URL=https://$NX_STAGE_REF.supabase.co --binding SUPABASE_ANON_KEY=sb_publishable_mock --binding SUPABASE_SERVICE_ROLE_KEY=sb_secret_mock ;;
 preview)
   node --input-type=module <<'JS'
const {CLOUDFLARE_ACCOUNT_ID:id,CLOUDFLARE_API_TOKEN:token}=process.env
if(!/^[a-f0-9]{32}$/.test(id)||!token) throw Error('Credenciais Cloudflare ausentes')
const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+id+'/pages/projects/nexora-v101-staging',
 {headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)})
const {result}=await response.json()
if(!response.ok||!result?.production_branch||result.production_branch==='v101-preview') throw Error('Preview não confirmado')
const vars=result.deployment_configs?.preview?.env_vars
if(result.name!=='nexora-v101-staging'||vars?.SUPABASE_URL?.value!=='https://sslzzblmyiggkyavuxrm.supabase.co'||
   [vars.SUPABASE_ANON_KEY,vars.SUPABASE_SERVICE_ROLE_KEY].some(v=>v?.type!=='secret_text'))
  throw Error('Confira as variáveis exclusivas do Preview')
JS
   wrangler pages deploy public --project-name nexora-v101-staging --branch v101-preview ;;
 *) exit 2 ;;
esac
