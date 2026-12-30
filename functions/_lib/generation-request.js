// Bound JSON before parsing. A valid session is required for large inline media.
// 32 MiB allows the existing legacy voice UI's 20 MiB binary input after base64.
import { readBoundedBody } from "./bounded-body.js";

export const PUBLIC_GENERATION_BYTES = 256 * 1024;
export const PRIVATE_GENERATION_BYTES = 32 * 1024 * 1024;

export function generationRequestLimits() {
  return { version: 1, publicMaxBytes: PUBLIC_GENERATION_BYTES, authenticatedMaxBytes: PRIVATE_GENERATION_BYTES };
}

export async function readGenerationJson(request, authenticated) {
  const max = authenticated === true ? PRIVATE_GENERATION_BYTES : PUBLIC_GENERATION_BYTES;
  try {
    const bytes = await readBoundedBody(request, max);
    const body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Expected JSON object");
    return { ok: true, body };
  } catch (error) {
    if (error?.code === "BODY_TOO_LARGE") {
      return { ok: false, status: 413, code: "PAYLOAD_GRANDE", error: authenticated === true
        ? "Envio acima do limite de 32 MB. Reduza as fotos ou o áudio e tente novamente."
        : "Envio acima do limite público. Entre na sua conta para enviar mídia." };
    }
    return { ok: false, status: 400, code: "JSON_INVALIDO", error: "Solicitação JSON inválida." };
  }
}
