import { isConfiguredAdmin } from "../_lib/admin-auth.js";
export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    },
  });
}

function getBearerToken(request) {
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return "";
  return authHeader.slice(7).trim();
}

async function getAuthenticatedUser(env, accessToken) {
  if (!accessToken) return null;
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) return null;
  const user = await res.json();
  return user && user.id ? user : null;
}

function supabaseServiceHeaders(env, extra = {}) {
  return {
    "Content-Type": "application/json",
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    ...extra,
  };
}

// Authorization is based on the authenticated identity and SERVER configuration,
 // never on mutable profile fields or a hard-coded account.
const UUID_RX=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function onRequestGet(context) {
  const { request, env } = context;

  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return jsonResponse({ error: "Configuração do servidor incompleta." }, 500);
    }

    const publicConfig = {
      supabaseUrl: String(env.SUPABASE_URL || "").trim().replace(/\/+$/, ""), // sanitiza quebra de linha/espaço/barra final colados na variável de ambiente
      supabaseAnonKey: String(env.SUPABASE_ANON_KEY || "").trim(),
    };

    const token = getBearerToken(request);
    if (!token) {
      return jsonResponse({ user: null, publicConfig }, 200);
    }

    const user = await getAuthenticatedUser(env, token);
    if (!user) {
      return jsonResponse({ user: null, publicConfig, error: "Sessão expirada." }, 401);
    }

    const userEmail = String(user.email || "").trim().toLowerCase();
    const isAdminEnv = isConfiguredAdmin(env, user);

    const profileUrl = `${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=*`;
    const profRes = await fetch(profileUrl, {
      method: "GET",
      headers: supabaseServiceHeaders(env),
    });

    if (!profRes.ok) return jsonResponse({error:"Não foi possível carregar o perfil."},503);
    let profiles = await profRes.json();
    if (!Array.isArray(profiles)) return jsonResponse({error:"Perfil não confirmado."},503);
    let profile = Array.isArray(profiles) && profiles.length > 0 ? profiles[0] : null;

    if (!profile) {
      const insertRes = await fetch(`${env.SUPABASE_URL}/rest/v1/profiles`, {
        method: "POST",
        headers: supabaseServiceHeaders(env, { Prefer: "return=representation" }),
        body: JSON.stringify({
          id: user.id,
          email: user.email,
          full_name: user.user_metadata?.full_name || userEmail.split("@")[0],
          credits: 4,
          plan_name: "Teste Grátis",
          is_admin: false,
        }),
      });
      const inserted = insertRes.ok ? await insertRes.json().catch(()=>null) : null;
      if (!Array.isArray(inserted)||inserted.length!==1||inserted[0].id!==user.id) return jsonResponse({error:"Perfil não confirmado."},503);
      profile=inserted[0];
    }

    const ledgerUrl = `${env.SUPABASE_URL}/rest/v1/credit_ledger?user_id=eq.${encodeURIComponent(user.id)}&select=id,delta,balance_after,task,description,created_at&order=created_at.desc&limit=30`;
    const ledgerRes = await fetch(ledgerUrl, {
      method: "GET",
      headers: supabaseServiceHeaders(env),
    });
    const ledger = ledgerRes.ok ? await ledgerRes.json() : [];

    let usersList = [];
    if (isAdminEnv) {
      const allUsersUrl = `${env.SUPABASE_URL}/rest/v1/profiles?select=id,email,full_name,credits,plan_name,is_admin,created_at&order=created_at.desc&limit=100`;
      const allRes = await fetch(allUsersUrl, {
        method: "GET",
        headers: supabaseServiceHeaders(env),
      });
      if (allRes.ok) {
        usersList = await allRes.json();
      }
    }

    return jsonResponse({
      user: {
        id: user.id,
        email: user.email,
        full_name: profile.full_name || userEmail.split("@")[0],
        credits: Number(profile.credits ?? 0),
        plan_name: profile.plan_name || "Teste Grátis",
        is_admin: isAdminEnv,
      },
      publicConfig,
      ledger: Array.isArray(ledger) ? ledger : [],
      adminUsers: Array.isArray(usersList) ? usersList : [],
    });
  } catch (err) {
    return jsonResponse({ error: "Falha ao carregar conta." }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const token = getBearerToken(request);
    const user = await getAuthenticatedUser(env, token);
    if (!user) {
      return jsonResponse({ error: "Não autorizado." }, 401);
    }

    if (!isConfiguredAdmin(env,user)) return jsonResponse({error:"Acesso restrito ao administrador."},403);
    let body;
    try { body=await request.json(); } catch (_) { return jsonResponse({error:"JSON inválido."},400); }
    const {targetUserId,operationId,amount}=body||{};
    const planName=typeof body?.planName==="string"?body.planName.trim():null;
    const description=typeof body?.description==="string"?body.description.trim():null;
    if (typeof targetUserId!=="string"||!UUID_RX.test(targetUserId)||
        typeof operationId!=="string"||!UUID_RX.test(operationId)||
        !Number.isInteger(amount)||!amount||Math.abs(amount)>100000||
        !description||description.length>240||planName===null||planName.length>80)
      return jsonResponse({error:"Informe uma operação, cliente, quantidade inteira e descrição válidos."},400);
    const unavailable=()=>jsonResponse({error:"Ajuste não confirmado. Repita a mesma operação, sem criar outra.",code:"NX_ADMIN_ADJUST_UNCONFIRMED",operationId},503);
    const r=await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/nx_admin_adjust_credits`,{
      method:"POST",headers:supabaseServiceHeaders(env),body:JSON.stringify({
        p_operation:operationId,p_actor:user.id,p_target:targetUserId,p_amount:amount,p_description:description,p_plan:planName||null
      })
    }).catch(()=>null);
    if (!r?.ok) return unavailable(); // no direct REST fallback
    const result=await r.json().catch(()=>null);
    if (!result||result.ok!==true||String(result.operationId).toLowerCase()!==operationId.toLowerCase()||
        !Number.isInteger(result.newBalance)||result.newBalance<0||typeof result.alreadyApplied!=="boolean") return unavailable();
    return jsonResponse(result);
  } catch (_) {
    return jsonResponse({error:"Ajuste administrativo não confirmado."},503);
  }
}
