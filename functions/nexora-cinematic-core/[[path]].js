// Bloqueia o acesso público a QUALQUER arquivo do núcleo protegido (código, prompts, golden, referências, manifesto).
// O núcleo só é executado pelas rotas /api/cinematic-core/v7 e /api/cinematic-core/v8.
export function onRequest() {
  return new Response("Not Found", { status: 404, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
