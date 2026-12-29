// External media fetches are uncredentialed, direct HTTPS only and bounded while streaming.
// Hostname checks are defense in depth, not a substitute for network-layer egress/DNS policy.
const error = (code, message) => Object.assign(new Error(message), { code });
export function isPublicHttps(v) {
  try {
    const u = new URL(String(v || ""));
    const h = u.hostname.toLowerCase();
    return u.protocol === "https:" && !u.username && !u.password && !u.port &&
      h.includes(".") && !h.endsWith(".") && !/^(.*\.)?(localhost|local|internal|localdomain|lan|home|intranet|corp)$/.test(h) &&
      !/^[\d.]+$/.test(h) && !h.startsWith("[");
  } catch (_) { return false; }
}
export async function downloadMedia(post, maxBytes = 100 * 1024 * 1024) {
  if (!isPublicHttps(post.media_url)) throw error("MIDIA_INACESSIVEL", "Use uma URL HTTPS pública direta.");
  const src = await fetch(post.media_url, {
    redirect: "manual", signal: AbortSignal.timeout(40000),
  }).catch(() => null);
  const discard = () => { if (src?.body) void src.body.cancel().catch(() => {}); };
  if (!src?.ok) {
    discard();
    if (src && src.status >= 300 && src.status < 400) throw error("MIDIA_REDIRECIONADA", "A URL redireciona. Escolha um arquivo local ou a URL HTTPS direta da mídia.");
    throw error("MIDIA_INACESSIVEL", "Não foi possível baixar o vídeo da URL informada.");
  }
  if (Number(src.headers.get("content-length") || 0) > maxBytes) {
    discard(); throw error("MIDIA_GRANDE", "Vídeo acima do limite de 100 MB.");
  }
  const mime = (src.headers.get("content-type") || "application/octet-stream").split(";")[0].trim().toLowerCase();
  if (!["video/mp4","video/quicktime","video/webm","video/x-m4v","application/octet-stream"].includes(mime)) {
    discard(); throw error("TIPO_DE_MIDIA_INVALIDO", "A URL não aponta para um vídeo compatível.");
  }
  if (!src.body) throw error("MIDIA_INACESSIVEL", "A URL não retornou mídia.");
  let size = 0;
  const stream = src.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > maxBytes) throw error("MIDIA_GRANDE", "Vídeo acima do limite de 100 MB.");
      controller.enqueue(chunk);
    },
  }));
  let bytes;
  try { bytes = await new Response(stream).arrayBuffer(); }
  catch (e) {
    if (e?.code === "MIDIA_GRANDE") throw e;
    throw error("MIDIA_INACESSIVEL", "Download da mídia interrompido.");
  }
  if (!bytes.byteLength) throw error("MIDIA_INACESSIVEL", "A URL retornou mídia vazia.");
  return {bytes, mime: mime === "application/octet-stream" ? "video/mp4" : mime};
}
