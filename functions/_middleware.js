// NEXORA — bloqueio central de arquivos INTERNOS (núcleo protegido, prompts ocultos, SQL, testes, referências privadas).
// Caminhos bloqueados respondem 404. Os demais seguem para o conteúdo estático normal (context.next()).
const BLOCKED_PREFIXES = ["/nexora-cinematic-core/", "/studio-samples/", "/supabase/", "/tools/", "/tests/", "/referencias-mestras/", "/v14/", "/.git/", "/functions/", "/node_modules/"];
const BLOCKED_FILES = ["/hidden-prompt-engine.js", "/hidden-aida-engine.js", "/hidden-narration-engine.js", "/test-hidden-prompt.js", "/test-hidden-narration.js", "/wrangler.toml", "/package.json", "/package-lock.json", "/.gitattributes", "/.gitignore"];

// Normalização: decodifica percentuais, colapsa barras, minúsculas. Qualquer tentativa de travessia (..) é bloqueada.
export function isBlockedPath(rawPath) {
  let p;
  try { p = decodeURIComponent(String(rawPath)); } catch (_) { return true; }
  if (p.indexOf("..") >= 0 || p.indexOf("\\") >= 0 || p.indexOf("\0") >= 0) return true;
  p = p.replace(/\/{2,}/g, "/").toLowerCase();
  if (!p.startsWith("/")) p = "/" + p;
  return BLOCKED_PREFIXES.some((x) => p === x.slice(0, -1) || p.startsWith(x)) || BLOCKED_FILES.indexOf(p) >= 0;
}

export async function onRequest(context) {
  const path = new URL(context.request.url).pathname;
  if (isBlockedPath(path)) {
    return new Response("Not Found", { status: 404, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });
  }
  return context.next();
}
