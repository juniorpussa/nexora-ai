/* Testa tools/homologar-fashn.cjs contra um servidor fal SIMULADO local (0 chamadas reais, 0 gasto). Saída: "N passaram • M falharam". */
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const ROOT = path.join(__dirname, ".."), TOOL = path.join(ROOT, "tools", "homologar-fashn.cjs");
let pass = 0, fail = 0; const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i ? " — " + (typeof i === "string" ? i : JSON.stringify(i)).slice(0, 400) : "")); } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nxfashn-"));
const ffm = (a) => cp.spawnSync("ffmpeg", ["-v", "error", "-y", ...a]);
const img = (f, pants) => ffm(["-f", "lavfi", "-i", "color=c=0x888888:s=270x480", "-vf", "drawbox=x=90:y=40:w=90:h=170:color=0xd2a679:t=fill,drawbox=x=81:y=216:w=108:h=240:color=" + pants + ":t=fill", "-frames:v", "1", f]);
const garment = path.join(tmp, "calca.png"), model = path.join(tmp, "modelo.png"), still = path.join(tmp, "still.png"), good = path.join(tmp, "bom.mp4"), bad = path.join(tmp, "ruim.mp4");
img(garment, "0x1d4ed8"); img(model, "0x333333"); img(still, "0x1d4ed8");
ffm(["-loop", "1", "-i", still, "-t", "5", "-r", "30", "-vf", "scale=270:480,format=yuv420p", good]);
img(path.join(tmp, "vermelho.png"), "0xb91c1c"); ffm(["-loop", "1", "-i", path.join(tmp, "vermelho.png"), "-t", "5", "-r", "30", "-vf", "scale=270:480,format=yuv420p", bad]);
const reqs = []; let port = 0;
const srv = http.createServer((q, s) => {
  let body = ""; q.on("data", (d) => (body += d)); q.on("end", () => {
    const u = q.url;
    if (q.method === "POST" && /fashn|kling/.test(u)) { reqs.push({ url: u, auth: q.headers.authorization, body: JSON.parse(body) }); const id = "req" + reqs.length; s.writeHead(200, { "Content-Type": "application/json" }); return s.end(JSON.stringify({ request_id: id, status_url: "http://127.0.0.1:" + port + "/st/" + id, response_url: "http://127.0.0.1:" + port + "/rs/" + id })); }
    if (u.startsWith("/st/")) { s.writeHead(200, { "Content-Type": "application/json" }); return s.end(JSON.stringify({ status: "COMPLETED" })); }
    if (u.startsWith("/rs/")) { const r = reqs[Number(u.slice(7)) - 1]; s.writeHead(200, { "Content-Type": "application/json" }); return s.end(JSON.stringify(/fashn/.test(r.url) ? { images: [{ url: "http://127.0.0.1:" + port + "/f/still.png" }] } : { video: { url: "http://127.0.0.1:" + port + "/f/" + (process.env.NX_TEST_BAD ? "ruim" : "bom") + ".mp4" } })); }
    if (u.startsWith("/f/")) { const f = u === "/f/still.png" ? still : u === "/f/bom.mp4" ? good : bad; s.writeHead(200); return fs.createReadStream(f).pipe(s); }
    s.writeHead(404); s.end();
  });
});
const run = (args, env) => new Promise((res) => { const c = cp.spawn(process.execPath, [TOOL, ...args], { cwd: tmp, env: Object.assign({}, process.env, { NX_FAL_BASE: "http://127.0.0.1:" + port, NX_HOM_DIR: path.join(tmp, "h") }, env || {}) }); let o = ""; c.stdout.on("data", (d) => (o += d)); c.stderr.on("data", (d) => (o += d)); c.on("close", (code) => res({ code, out: o })); });
(async () => {
  await new Promise((r) => srv.listen(0, "127.0.0.1", r)); port = srv.address().port;
  const KEY = { FAL_KEY: "chave-de-teste-local" };
  console.log("\nHomologação econômica FASHN (servidor fal simulado)");
  let r = await run(["plano", "--garment", garment, "--model", model]);
  ok("plano: custo exato documentado (US$ 0,075 + US$ 0,350 = US$ 0,425), 4 etapas e limitações, sem nenhuma chamada", r.code === 0 && /US\$ 0,075/.test(r.out) && /US\$ 0,350/.test(r.out) && /US\$ 0,425/.test(r.out) && /ETAPA 4/.test(r.out) && /SIMULAÇÃO de caimento/.test(r.out) && reqs.length === 0, r.out.slice(0, 200));
  r = await run(["etapa1", "--garment", garment, "--model", model], KEY); ok("etapa1 sem --executar é recusada (0 chamadas)", r.code !== 0 && reqs.length === 0);
  r = await run(["etapa1", "--garment", garment, "--model", model, "--executar", "--autorizo-usd", "0.05"], KEY); ok("etapa1 com autorização menor que o custo é recusada (0 chamadas)", r.code !== 0 && /insuficiente/.test(r.out) && reqs.length === 0);
  r = await run(["etapa1", "--garment", garment, "--model", model, "--executar", "--autorizo-usd", "0.08"], { FAL_KEY: "" }); ok("sem FAL_KEY nada é chamado", r.code !== 0 && /FAL_KEY/.test(r.out) && reqs.length === 0);
  r = await run(["etapa3", "--executar", "--autorizo-usd", "0.4"], KEY); ok("etapa3 antes da aprovação visual é recusada", r.code !== 0 && /etapa 2/.test(r.out) && reqs.length === 0);
  r = await run(["etapa1", "--garment", garment, "--model", model, "--executar", "--autorizo-usd", "0.08"], KEY);
  ok("etapa1 autorizada: exatamente 1 chamada FASHN com model_image, garment_image, category, num_samples=1", r.code === 0 && reqs.length === 1 && /fashn\/tryon\/v1\.6/.test(reqs[0].url) && /^data:image\//.test(reqs[0].body.model_image) && /^data:image\//.test(reqs[0].body.garment_image) && reqs[0].body.category === "bottoms" && reqs[0].body.num_samples === 1 && reqs[0].auth === "Key chave-de-teste-local", reqs[0] && Object.keys(reqs[0].body));
  r = await run(["etapa1", "--garment", garment, "--model", model, "--executar", "--autorizo-usd", "0.08"], KEY); ok("repetir a etapa1 é recusado (evita gasto duplicado): continua 1 chamada", r.code !== 0 && /já foi executada/.test(r.out) && reqs.length === 1);
  r = await run(["etapa2"], KEY); ok("etapa2 mostra o checklist visual completo e a métrica de cor consultiva", /costuras/.test(r.out) && /bolsos/.test(r.out) && /zíper/.test(r.out) && /métrica de cor/.test(r.out), r.out.slice(0, 200));
  r = await run(["etapa2", "--reprovar", "--nota", "lavagem diferente"], KEY); const r3 = await run(["etapa3", "--executar", "--autorizo-usd", "0.4"], KEY);
  ok("imagem REPROVADA: nenhuma chamada paga automática (etapa3 recusada; propõe alternativas com nova autorização)", /Nano Banana Pro/.test(r.out) && r3.code !== 0 && reqs.length === 1);
  r = await run(["etapa2", "--aprovar"], KEY); r = await run(["etapa3", "--executar", "--autorizo-usd", "0.20"], KEY); ok("etapa3 com autorização menor que US$ 0,350 é recusada", r.code !== 0 && /insuficiente/.test(r.out) && reqs.length === 1);
  r = await run(["etapa3", "--executar", "--autorizo-usd", "0.36"], KEY);
  ok("etapa3 aprovada+autorizada: exatamente 1 chamada Kling 2.6 com start_image_url = imagem da etapa 1, 5 s, sem áudio; total 2 chamadas", r.code === 0 && reqs.length === 2 && /kling-video\/v2\.6\/pro\/image-to-video/.test(reqs[1].url) && /\/f\/still\.png$/.test(reqs[1].body.start_image_url) && reqs[1].body.duration === "5" && reqs[1].body.generate_audio === false && /0,425/.test(r.out), r.out.slice(0, 300));
  r = await run(["etapa4"], KEY); ok("etapa4 (vídeo coerente): auditoria temporal local aprova de forma CONSULTIVA, exigindo revisão humana, 0 chamadas", r.code === 0 && /aprovada_consultiva/.test(r.out) && /REVISÃO HUMANA/.test(r.out) && reqs.length === 2, r.out.slice(0, 400));
  r = await run(["etapa4", "--video", bad], KEY); ok("etapa4 (roupa de OUTRA cor no vídeo): REPROVADA e orienta a não declarar fidelidade", r.code === 1 && /reprovada/.test(r.out) && reqs.length === 2, r.out.slice(0, 400));
  srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log("\n" + pass + " passaram • " + fail + " falharam"); process.exit(fail ? 1 : 0);
})();
