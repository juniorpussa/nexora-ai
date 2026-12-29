// Bound both declared and actual bytes before buffering an incoming request.
// Never trust Content-Length alone: a streamed request may omit the header.
export const bodyLimitError = () => Object.assign(new Error("Body exceeds limit"), { code: "BODY_TOO_LARGE" });

export async function readBoundedBody(request, maxBytes) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > maxBytes) {
    if (request.body) void request.body.cancel().catch(() => {});
    throw bodyLimitError();
  }
  if (!request.body) return new ArrayBuffer(0);
  let size = 0;
  const stream = request.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > maxBytes) throw bodyLimitError();
      controller.enqueue(chunk);
    },
  }));
  return new Response(stream).arrayBuffer();
}
