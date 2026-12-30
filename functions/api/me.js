import { readBoundedBody } from "../_lib/bounded-body.js";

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
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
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

// Administration is granted only by the protected database profile, never an email match.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getProfile(env, id) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}&select=*`, {
    headers: supabaseServiceHeaders(env),
  });
  if (!res.ok) throw new Error("profile unavailable");
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error("invalid profile");
  return rows[0] || null;
}

export async function onRequestGet(context) {
  const { request, env } = context;

  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return jsonResponse({ error: "Configuração do servidor incompleta." }, 500);
    }

    const publicConfig = {
      supabaseUrl: String(env.SUPABASE_URL || "").trim().replace(/\/+$/, ""), // sanitiza quebra de linha/espaço/barra final colados na variável de ambiente
      supabaseAnonKey: String(env.SUPABASE_ANON_KEY || "").trim(),
      // Enable only after real SMTP delivery and recovery are tested.
      passwordRecoveryEnabled: env.PASSWORD_RECOVERY_ENABLED === "true",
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
    let profile = await getProfile(env, user.id);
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
      if (insertRes.ok) {
        const inserted = await insertRes.json();
        profile = Array.isArray(inserted) ? inserted[0] : null;
      }
      // An auth trigger or concurrent request may have created the profile.
      if (!profile) profile = await getProfile(env, user.id);
      if (!profile) throw new Error("profile unavailable");
    }

    const ledgerUrl = `${env.SUPABASE_URL}/rest/v1/credit_ledger?user_id=eq.${encodeURIComponent(user.id)}&select=id,delta,balance_after,task,description,created_at&order=created_at.desc&limit=30`;
    const ledgerRes = await fetch(ledgerUrl, {
      method: "GET",
      headers: supabaseServiceHeaders(env),
    });
    const ledger = ledgerRes.ok ? await ledgerRes.json() : [];

    let usersList = [];
    if (profile.is_admin) {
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
        is_admin: Boolean(profile.is_admin),
      },
      publicConfig,
      ledger: Array.isArray(ledger) ? ledger : [],
      adminUsers: Array.isArray(usersList) ? usersList : [],
    });
  } catch (err) {
    return jsonResponse({ error: "Falha ao carregar conta. Tente novamente." }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return jsonResponse({ error: "Configuração do servidor incompleta." }, 500);
    }
    const user = await getAuthenticatedUser(env, getBearerToken(request));
    if (!user) return jsonResponse({ error: "Não autorizado." }, 401);
    const actor = await getProfile(env, user.id);
    if (actor?.is_admin !== true) return jsonResponse({ error: "Acesso restrito ao administrador." }, 403);
    let body;
    try {
      body = JSON.parse(new TextDecoder().decode(await readBoundedBody(request, 8192)));
    } catch (err) {
      return jsonResponse({ error: "Solicitação inválida." }, err?.code === "BODY_TOO_LARGE" ? 413 : 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return jsonResponse({ error: "Solicitação inválida." }, 400);
    const { targetUserId, amount, requestId } = body;
    const planName = typeof body.planName === "string" ? body.planName.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "Ajuste administrativo de créditos";
    if (typeof targetUserId !== "string" || !UUID.test(targetUserId) ||
        typeof requestId !== "string" || !UUID.test(requestId) ||
        !Number.isSafeInteger(amount) || amount === 0 || Math.abs(amount) > 2147483647 ||
        (body.planName != null && typeof body.planName !== "string") ||
        (body.description != null && typeof body.description !== "string") ||
        planName.length > 120 || !description || description.length > 240) {
      return jsonResponse({ error: "Cliente, créditos ou identificação da operação inválidos. Atualize a página se necessário." }, 400);
    }
    // Atomic database operation: there is deliberately NO non-transactional fallback.
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/nx_admin_credit_adjust`, {
      method: "POST",
      headers: supabaseServiceHeaders(env),
      body: JSON.stringify({ p_actor: user.id, p_target: targetUserId, p_amount: amount,
        p_plan: planName, p_description: description, p_request: requestId }),
    });
    const data = res.ok ? await res.json().catch(() => null) : null;
    const row = Array.isArray(data) ? data[0] : data;
    if (row?.ok === true && typeof row.applied === "boolean" && Number.isInteger(row.new_balance)) {
      return jsonResponse({ ok: true, applied: row.applied, newBalance: row.new_balance });
    }
    const reasons = {
      forbidden: [403, "Acesso restrito ao administrador."],
      not_found: [404, "Cliente não encontrado."],
      insufficient: [409, "Saldo insuficiente ou limite de créditos excedido."],
      conflict: [409, "Identificação já usada em uma operação diferente."],
      invalid: [400, "Operação inválida."],
    };
    if (row?.ok === false && Object.hasOwn(reasons, row.reason)) {
      const [status, error] = reasons[row.reason];
      return jsonResponse({ error }, status);
    }
    return jsonResponse({ error: "Não foi possível confirmar o ajuste. Reenvie a mesma operação sem alterar os dados." }, 502);
  } catch {
    return jsonResponse({ error: "Não foi possível confirmar o ajuste. Reenvie a mesma operação sem alterar os dados." }, 502);
  }
}
