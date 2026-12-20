// NEXORA — ponte de callback OAuth do TikTok (a Redirect URI do TikTok não pode ter query params).
// Redireciona (302) preservando code, state, error, error_description etc. para o callback principal.
export async function onRequestGet({ request }) {
  const src = new URL(request.url);
  const dest = new URL("/api/social", src.origin);
  dest.searchParams.set("action", "oauth-callback");
  dest.searchParams.set("platform", "tiktok");
  for (const [k, v] of src.searchParams) if (k !== "action" && k !== "platform") dest.searchParams.append(k, v);
  return new Response(null, { status: 302, headers: { Location: dest.toString(), "Cache-Control": "no-store" } });
}
