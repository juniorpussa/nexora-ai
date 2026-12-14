const ref = 'sslzzblmyiggkyavuxrm'
function validKey(key, role) {
  if (typeof key !== 'string' || !key || key.trim() !== key) return false
  if (key.startsWith(role === 'anon' ? 'sb_publishable_' : 'sb_secret_')) return true
  // Check deployment wiring only. Supabase authenticates requests.
  try {
    const parts = key.split('.')
    if (parts.length !== 3) return false
    const claims = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
    return claims.ref === ref && claims.role === role
  } catch { return false }
}

export async function onRequest({request,env,next}) {
  const path = new URL(request.url).pathname
  const shop = path === '/api/shop' && request.method === 'POST'
  const studio=path==="/api/studio" && request.method==="POST"
  if (!studio && !shop && (path !== '/api/me' || request.method !== 'GET'))
    return Response.json({error:'Operação desativada na homologação'}, {status:403})
  const {SUPABASE_URL:url, SUPABASE_ANON_KEY:anon, SUPABASE_SERVICE_ROLE_KEY:service} = env
  if (url !== 'https://' + ref + '.supabase.co' || anon === service ||
      !validKey(anon,'anon') || !validKey(service,'service_role'))
    return Response.json({error:'Configuração do Preview inválida.'}, {status:503})
  const response = await next()
  if (response.status >= 500)
    return Response.json({error:'Conta indisponível.'}, {status:502})
  if(studio && response.ok && response.headers.get('Content-Type')==='application/octet-stream')return response
  const body = await response.text()
  if (body.includes(service))
    return Response.json({error:'Resposta bloqueada.'}, {status:502})
  return new Response(body,{status:response.status,headers:{
    'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff'
  }})
}
