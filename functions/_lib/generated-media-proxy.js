// Compatibility with the existing generated-media download route (GET and POST).
// Only explicitly permitted CDN hosts, including every redirect hop. Never forward
// client headers, cookies or provider credentials, and never cache a signed URL.
const HOSTS = ["fal.media", "storage.googleapis.com", "queue.fal.run", "fal.run"];
const MAX_BYTES = 128 * 1024 * 1024;
const MAX_HOPS = 3;
const SNIFF_BYTES = 32;
const MAX_URL_CHARS = 16384;
const SAFE_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; sandbox",
  "Referrer-Policy": "no-referrer",
};
const fail = (status, code, error) => new Response(JSON.stringify({ error, code }), {
  status, headers: { ...SAFE_HEADERS, "Content-Type": "application/json; charset=utf-8" },
});
const discard = (response) => { if (response?.body) void response.body.cancel().catch(() => {}); };
const validUrl = (value, base) => {
  if (typeof value !== "string" || !value || value.length > MAX_URL_CHARS) return null;
  try {
    const u = new URL(value, base);
    if (u.href.length > MAX_URL_CHARS || u.protocol !== "https:" || u.username || u.password || u.port || u.hash) return null;
    return HOSTS.some(h => u.hostname === h || u.hostname.endsWith("." + h)) ? u : null;
  } catch { return null; }
};
const chars = (b, start, end) => String.fromCharCode(...b.subarray(start, end));
const matches = (b, prefix) => prefix.every((v, i) => b[i] === v);
function sniff(bytes, type, path) {
  const first = chars(bytes, 0, 4), box = chars(bytes, 4, 8);
  // No active SVG, HTML, script, archives or arbitrary upstream MIME types.
  const aliases = {
    "image/jpg": "image/jpeg", "audio/mp3": "audio/mpeg", "audio/x-wav": "audio/wav",
    "audio/wave": "audio/wav", "audio/vnd.wave": "audio/wav", "audio/x-m4a": "audio/mp4",
    "audio/x-flac": "audio/flac", "audio/x-aac": "audio/aac", "audio/m4a": "audio/mp4", "video/x-m4v": "video/mp4", "application/ogg": "audio/ogg",
  };
  type = aliases[type] || type;
  const generic = ["", "application/octet-stream", "binary/octet-stream"].includes(type);
  const permitted = (candidate, variants = []) => generic || [candidate, ...variants].includes(type) ? candidate : null;
  if (matches(bytes,[137,80,78,71,13,10,26,10])) return permitted("image/png");
  if (matches(bytes,[255,216,255])) return permitted("image/jpeg");
  if (first === "RIFF" && chars(bytes,8,12) === "WEBP") return permitted("image/webp");
  if (first === "RIFF" && chars(bytes,8,12) === "WAVE") return permitted("audio/wav");
  if (chars(bytes,0,6) === "GIF87a" || chars(bytes,0,6) === "GIF89a") return permitted("image/gif");
  if (first === "OggS") return permitted(type === "video/ogg" ? "video/ogg" : "audio/ogg");
  if (first === "fLaC") return permitted("audio/flac");
  if (matches(bytes,[0x1a,0x45,0xdf,0xa3])) return permitted(type === "audio/webm" ? "audio/webm" : "video/webm");
  if (chars(bytes,0,3) === "ID3" || (bytes[0] === 255 && (bytes[1] & 0xe0) === 0xe0)) {
    return permitted(type === "audio/aac" || (generic && /\.aac$/i.test(path)) ? "audio/aac" : "audio/mpeg");
  }
  if (["ftyp","moov","mdat","free","wide","styp"].includes(box)) {
    if (box === "ftyp" && (/^(avif|avis)$/.test(chars(bytes,8,12)) ||
        [16,20,24,28].some(i => /^(avif|avis)$/.test(chars(bytes,i,i+4))))) return permitted("image/avif");
    if (type === "video/quicktime" || (generic && /\.mov$/i.test(path))) return permitted("video/quicktime");
    if (type === "audio/mp4" || (generic && /\.(m4a|m4b)$/i.test(path))) return permitted("audio/mp4");
    return permitted("video/mp4");
  }
  return null;
}

export async function generatedMediaProxy(input, { fetcher = fetch, maxBytes = MAX_BYTES, timeoutMs = 60000 } = {}) {
  let value = typeof input === "string" ? input.trim() : "";
  // Preserve legacy nested proxy URLs without ever fetching the wrapping URL.
  for (let i = 0; i < 3 && value && value.length <= MAX_URL_CHARS && !/^https:\/\//i.test(value) && /[?&](proxyUrl|url)=/i.test(value); i++) {
    try { const q = new URL(value, "https://x.invalid").searchParams; value = q.get("proxyUrl") || q.get("url") || ""; }
    catch { break; }
  }
  if (!value) return fail(400,"MIDIA_URL_AUSENTE","Parâmetro proxyUrl ausente.");
  let url = validUrl(value);
  if (!url) return fail(403,"MIDIA_HOST_NAO_PERMITIDO","Host ou URL não permitido no proxy de mídia.");
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  const cleanup = () => clearTimeout(timer);
  let response, reader;
  const reject = (status,code,message) => {
    if (reader) void reader.cancel().catch(() => {}); else discard(response);
    cleanup(); abort.abort();
    return fail(status,code,message);
  };
  try {
    for (let hop=0;;hop++) {
      response = await fetcher(url.href,{
        method:"GET", redirect:"manual", signal:abort.signal, headers:{
          "Accept":"video/mp4,video/*;q=0.9,audio/*;q=0.9,image/*;q=0.8,application/octet-stream;q=0.5",
        },
      });
      if (![301,302,303,307,308].includes(response.status)) break;
      const location = response.headers.get("location");
      const next = validUrl(location,url);
      if (!next || hop >= MAX_HOPS) return reject(403,"MIDIA_REDIRECIONAMENTO_BLOQUEADO","Redirecionamento de mídia não permitido.");
      discard(response); response = null; url = next;
    }
    // Do not pass along upstream pages, errors, headers, cookies or signed URLs.
    if (response.status !== 200 || !response.body) return reject(502,"MIDIA_ORIGEM_INDISPONIVEL","A origem da mídia não respondeu com um arquivo válido.");
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > maxBytes) return reject(413,"MIDIA_GRANDE","Arquivo acima do limite de mídia.");
    const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (/^(text\/|application\/(?!octet-stream$|ogg$))/.test(type) || type === "image/svg+xml")
      return reject(502,"MIDIA_TIPO_INVALIDO","A origem não devolveu mídia compatível.");
    reader = response.body.getReader();
    const chunks = []; let total=0, prefixCount=0;
    const prefix = new Uint8Array(SNIFF_BYTES);
    let ended = false;
    while (prefixCount < SNIFF_BYTES) {
      const {done,value} = await reader.read();
      if (done) { ended=true; break; }
      if (!value?.byteLength) continue;
      total += value.byteLength;
      if (total > maxBytes) return reject(413,"MIDIA_GRANDE","Arquivo acima do limite de mídia.");
      chunks.push(value);
      const part = value.subarray(0,SNIFF_BYTES-prefixCount);
      prefix.set(part,prefixCount); prefixCount+=part.byteLength;
    }
    const mime = sniff(prefix.subarray(0,prefixCount),type,url.pathname);
    if (!mime) return reject(502,"MIDIA_TIPO_INVALIDO","A origem não devolveu mídia compatível.");
    const stream = new ReadableStream({
      async pull(controller) {
        try {
          if (abort.signal.aborted) throw new Error("Download de mídia expirado.");
          if (chunks.length) { controller.enqueue(chunks.shift()); return; }
          if (ended) { cleanup(); controller.close(); return; }
          const {done,value}=await reader.read();
          if (done) { cleanup(); controller.close(); return; }
          total += value.byteLength;
          if (total > maxBytes) throw new Error("Arquivo acima do limite de mídia.");
          controller.enqueue(value);
        } catch(e) {
          cleanup(); abort.abort(); void reader.cancel().catch(()=>{});
          controller.error(new Error("Download de mídia interrompido."));
        }
      },
      cancel() { cleanup(); abort.abort(); return reader.cancel().catch(()=>{}); },
    });
    return new Response(stream,{status:200,headers:{...SAFE_HEADERS,"Content-Type":mime}});
  } catch {
    return reject(502,"MIDIA_ORIGEM_INDISPONIVEL","Não foi possível descarregar a mídia. Tente novamente.");
  }
}
