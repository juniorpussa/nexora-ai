#!/usr/bin/env node
/* NEXORA.AI v7.9 — HOMOLOGAÇÃO ISOLADA DO MOCKUP PREMIUM (1 produto, imagens apenas; NENHUM vídeo, NENHUM comercial).
 * Compara  A = técnica atual (você fornece o PNG/JPG já gerado pelo app; custo 0)  ×  B = Nano Banana Pro Edit  ×  C = FLUX.2 Edit,
 * ambos recebendo a FOTO ORIGINAL (não um recorte) com a direção Sony A7 IV 85mm f/1.4 e identidade protegida (re-iluminar/integrar, nunca redesenhar).
 * Gasta na SUA conta fal.ai (variável FAL_KEY definida por você; o script nunca procura nem grava credenciais). Não consome créditos do app.
 *
 *   node tools/homologar-mockup.cjs plano                                        custos e requisições (0 gasto)
 *   node tools/homologar-mockup.cjs executar --foto original.jpg [--atual atual.png] --autorizo-usd 0.40   gera B e C (1 imagem cada)
 *   node tools/homologar-mockup.cjs comparar                                      reconstrói o painel lado a lado (0 gasto)
 * Saída em ./homologacao-mockup/ (painel.html com A/B/C). Variável NX_FAL_BASE (apenas testes) troca https://queue.fal.run. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const argv = process.argv.slice(2), cmd = argv[0] || "plano";
const arg = (n, d) => { const i = argv.indexOf("--" + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const DIR = process.env.NX_HOM_DIR || path.join(process.cwd(), "homologacao-mockup"), BASE = (process.env.NX_FAL_BASE || "https://queue.fal.run").replace(/\/$/, "");
// Preços (fal.ai, consultados em 2026-12-11): Nano Banana Pro Edit US$ 0,15 por edição (1K; 4K = 2x). FLUX.2 [pro] Edit é cobrado por megapixel: valor exato NÃO confirmado
// (referências: US$ 0,03/MP geração; ~US$ 0,045/MP edição) → orçamento conservador de US$ 0,06 por imagem de ~1 MP.
const OPT = {
  B: { nome: "Nano Banana Pro Edit — relight generativo com identidade protegida", endpoint: "fal-ai/nano-banana-pro/edit", usd: 0.15, payload: (p, img) => ({ prompt: p, image_urls: [img], num_images: 1, output_format: "png", resolution: "1K", aspect_ratio: "9:16" }) },
  C: { nome: "FLUX.2 Edit — edição guiada pela foto original", endpoint: "fal-ai/flux-2/edit", usd: 0.06, payload: (p, img) => ({ prompt: p, image_urls: [img], num_images: 1, output_format: "png" }) },
};
const PROMPT = "Transform the original photograph of the product into an extremely luxurious premium mockup image, professional studio lighting, SONY A7 IV photographic aesthetic, 85mm f/1.4 lens. Keep rigorously every real detail of the product: exact brand, logo, label text, typography, shape, colors, proportions, materials, textures, components and finishes — do NOT redraw, rewrite, add or remove anything on the product. Improve only the photography and the light: large softbox key light with a rim light, sophisticated soft reflections, natural soft shadows and a real contact shadow where the product touches a believable premium surface, cinematic shallow depth of field, extraordinary sharpness, coherent perspective, physically integrated with the environment (the product must look photographed there, never cut out and pasted). Vertical 9:16 composition, product centered between 20% and 80% of the height, no text, no watermark, no extra objects on the product.";
const fmt = (n) => "US$ " + n.toFixed(2).replace(".", ",");
const die = (m) => { console.error("✘ " + m); process.exit(2); };
const total = OPT.B.usd + OPT.C.usd, teto = Number((total * 2).toFixed(2));
async function fal(ep, payload) {
  const key = process.env.FAL_KEY; if (!key) die("defina FAL_KEY na sua sessão (o script não a procura nem a grava).");
  const h = { Authorization: "Key " + key, "Content-Type": "application/json" }, t0 = Date.now();
  const sub = await (await fetch(BASE + "/" + ep, { method: "POST", headers: h, body: JSON.stringify(payload) })).json();
  if (!sub.status_url && !sub.request_id) die("a fal recusou: " + JSON.stringify(sub).slice(0, 300));
  const su = sub.status_url || (BASE + "/" + ep + "/requests/" + sub.request_id + "/status"), ru = sub.response_url || (BASE + "/" + ep + "/requests/" + sub.request_id);
  for (let i = 0; i < 120; i++) {
    const st = await (await fetch(su, { headers: h })).json();
    if (st.status === "COMPLETED") return { ms: Date.now() - t0, result: await (await fetch(ru, { headers: h })).json() };
    if (st.status === "FAILED" || st.error) die("falha na fal: " + JSON.stringify(st).slice(0, 300));
    await new Promise((r) => setTimeout(r, 3000));
  }
  die("tempo esgotado (a requisição pode ainda cobrar; confira o painel da fal)");
}
const dataUri = (f) => { if (!f || !fs.existsSync(f)) die("arquivo não encontrado: " + f); const e = path.extname(f).toLowerCase(); return "data:" + (e === ".png" ? "image/png" : "image/jpeg") + ";base64," + fs.readFileSync(f).toString("base64"); };
function painel() {
  fs.mkdirSync(DIR, { recursive: true });
  const f = ["original", "A_atual", "B_nanobananapro", "C_flux2edit"].map((n) => ["png", "jpg"].map((x) => n + "." + x).find((x) => fs.existsSync(path.join(DIR, x)))), nm = ["Original", "A — técnica atual", "B — Nano Banana Pro", "C — FLUX.2 Edit"];
  const cells = f.map((x, i) => "<figure><figcaption>" + nm[i] + "</figcaption>" + (x ? '<img src="' + x + '">' : "<em>não disponível</em>") + "</figure>").join("");
  fs.writeFileSync(path.join(DIR, "painel.html"), '<!doctype html><meta charset="utf-8"><title>Homologação do mockup premium</title><style>body{background:#111;color:#eee;font:14px sans-serif;margin:16px}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}img{width:100%;border-radius:8px}</style><h2>Homologação do mockup premium — revisão HUMANA obrigatória (marca, rótulo, tipografia, formato, cores, proporções, sombra de contato)</h2><div class="g">' + cells + "</div>");
  return path.join(DIR, "painel.html");
}
(async () => {
  if (cmd === "plano") {
    console.log("PLANO — homologação isolada do mockup premium (nenhuma chamada paga foi feita)\n");
    console.log("A  técnica atual (arquivo que você fornece)                                   " + fmt(0));
    console.log("B  " + OPT.B.nome + "\n   " + OPT.B.endpoint + " • 1 imagem 1K 9:16 • documentado US$ 0,15/edição                  " + fmt(OPT.B.usd));
    console.log("C  " + OPT.C.nome + "\n   " + OPT.C.endpoint + " • 1 imagem ~1 MP • preço por megapixel NÃO confirmado → orçamento conservador   " + fmt(OPT.C.usd));
    console.log("\nCUSTO ESPERADO (B + C, uma rodada): " + fmt(total) + "   •  AUTORIZAÇÃO CONSOLIDADA SUGERIDA (teto, cobre 1 nova tentativa de cada): " + fmt(teto));
    console.log("Não inclui impostos/conversão cambial da fal. Nada vira vídeo antes da sua aprovação visual do painel. Gasto na conta fal.ai; não consome créditos do app.");
    console.log("\nPrompt (direção Sony A7 IV, 85mm f/1.4, identidade protegida):\n" + PROMPT); return;
  }
  if (cmd === "executar") {
    const aut = Number(arg("autorizo-usd", "0").replace(",", "."));
    if (!argv.includes("--executar") && !argv.includes("--autorizo-usd")) die("autorização ausente: use --autorizo-usd " + total.toFixed(2) + " (mínimo) — veja 'plano'.");
    if (!(aut >= total)) die("autorização insuficiente: custo esperado " + fmt(total) + " (informado " + fmt(aut) + ").");
    const foto = arg("foto"); fs.mkdirSync(DIR, { recursive: true });
    const orig = path.extname(foto || "").toLowerCase() === ".png" ? "original.png" : "original.jpg"; fs.copyFileSync(foto, path.join(DIR, orig));
    if (arg("atual")) fs.copyFileSync(arg("atual"), path.join(DIR, "A_atual" + path.extname(arg("atual")).toLowerCase()));
    const img = dataUri(foto), rel = { geradoEm: new Date().toISOString(), autorizadoUsd: aut, rodada: {} };
    for (const k of ["B", "C"]) {
      const o = OPT[k], r = await fal(o.endpoint, o.payload(PROMPT, img)), url = r.result && r.result.images && r.result.images[0] && r.result.images[0].url;
      if (!url) die("resposta sem imagem em " + k + ": " + JSON.stringify(r.result).slice(0, 200));
      const out = path.join(DIR, (k === "B" ? "B_nanobananapro" : "C_flux2edit") + ".png"); fs.writeFileSync(out, Buffer.from(await (await fetch(url)).arrayBuffer()));
      rel.rodada[k] = { endpoint: o.endpoint, ms: r.ms, custoEstimadoUsd: o.usd, arquivo: out };
    }
    fs.writeFileSync(path.join(DIR, "relatorio.json"), JSON.stringify(rel, null, 2));
    console.log("✔ B e C gerados. Abra: " + painel() + "\nCusto estimado desta rodada: " + fmt(total) + " (confira o valor real no painel da fal). Aprove ou reprove VISUALMENTE antes de qualquer vídeo."); return;
  }
  if (cmd === "comparar") { console.log("painel:", painel()); return; }
  die("comandos: plano | executar | comparar");
})();
