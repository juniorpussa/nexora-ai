#!/usr/bin/env node
/* NEXORA.AI — HOMOLOGAÇÃO ECONÔMICA DE TRY-ON (FASHN v1.6 → 1 clipe Kling) em 4 etapas, SEM comercial completo.
 * Chama a fal DIRETAMENTE com a SUA chave (variável de ambiente FAL_KEY definida por você; este script nunca procura nem grava credenciais).
 * O gasto sai da conta fal.ai, NÃO dos créditos do app. Nada é executado sem --executar E --autorizo-usd >= custo exato da etapa.
 *
 *   node tools/homologar-fashn.cjs plano   --garment calca.jpg --model modelo.jpg      custo exato e requisições (0 gasto)
 *   node tools/homologar-fashn.cjs etapa1  --garment ... --model ... [--category bottoms] --executar --autorizo-usd 0.08   1 imagem de try-on (US$ 0,075)
 *   node tools/homologar-fashn.cjs etapa2  --aprovar | --reprovar [--nota "..."]       revisão visual HUMANA (+ métrica de cor consultiva)
 *   node tools/homologar-fashn.cjs etapa3  --executar --autorizo-usd 0.36 [--kling 2.6|3.0]   1 clipe de 5 s (só se a etapa 2 foi APROVADA)
 *   node tools/homologar-fashn.cjs etapa4  [--video arquivo.mp4]                       auditoria temporal local da roupa (0 gasto)
 * Estado e arquivos em ./homologacao-fashn/. Variável NX_FAL_BASE (apenas testes) substitui https://queue.fal.run por um servidor local. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const root = path.join(__dirname, "..");
const argv = process.argv.slice(2), cmd = argv[0] || "plano";
const arg = (n, d) => { const i = argv.indexOf("--" + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const flag = (n) => argv.includes("--" + n);
const DIR = process.env.NX_HOM_DIR || path.join(process.cwd(), "homologacao-fashn"), STATE = path.join(DIR, "estado.json");
const BASE = (process.env.NX_FAL_BASE || "https://queue.fal.run").replace(/\/$/, "");
// custos documentados pela fal (consultados em 2026-12-11): FASHN v1.6 US$ 0,075 por geração; Kling 2.6 Pro i2v US$ 0,07/s sem áudio; Kling 3.0 Pro US$ 0,112/s sem áudio
const FASHN = { endpoint: "fal-ai/fashn/tryon/v1.6", usd: 0.075 }, KLING = { "2.6": { endpoint: "fal-ai/kling-video/v2.6/pro/image-to-video", usdSeg: 0.07 }, "3.0": { endpoint: "fal-ai/kling-video/v3/pro/image-to-video", usdSeg: 0.112 } };
const kv = String(arg("kling", "2.6")), K = KLING[kv] || KLING["2.6"], SEG = 5, custoClip = Number((K.usdSeg * SEG).toFixed(3));
const fmt = (n) => "US$ " + n.toFixed(3).replace(".", ",");
const die = (m, c) => { console.error("✘ " + m); process.exit(c || 2); };
const load = () => { try { return JSON.parse(fs.readFileSync(STATE, "utf8")); } catch (e) { return {}; } };
const save = (st) => { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(STATE, JSON.stringify(st, null, 2)); };
const dataUri = (f) => { if (!f || !fs.existsSync(f)) die("arquivo não encontrado: " + f); const ext = path.extname(f).toLowerCase(); return "data:" + (ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg") + ";base64," + fs.readFileSync(f).toString("base64"); };
const CAT = { bottoms: [0.3, 0.45, 0.7, 0.95], tops: [0.25, 0.2, 0.75, 0.55], "one-pieces": [0.25, 0.2, 0.75, 0.9] };

async function fal(endpoint, payload) {
  const key = process.env.FAL_KEY; if (!key) die("defina a variável de ambiente FAL_KEY na sua sessão (este script não a procura nem a grava).");
  const h = { Authorization: "Key " + key, "Content-Type": "application/json" };
  const sub = await (await fetch(BASE + "/" + endpoint, { method: "POST", headers: h, body: JSON.stringify(payload) })).json();
  if (!sub.status_url && !sub.request_id) die("a fal recusou a requisição: " + JSON.stringify(sub).slice(0, 300));
  const su = sub.status_url || (BASE + "/" + endpoint + "/requests/" + sub.request_id + "/status"), ru = sub.response_url || (BASE + "/" + endpoint + "/requests/" + sub.request_id);
  for (let i = 0; i < 180; i++) {
    const st = await (await fetch(su, { headers: h })).json();
    if (st.status === "COMPLETED") return { requestId: sub.request_id, result: await (await fetch(ru, { headers: h })).json() };
    if (st.status === "FAILED" || st.error) die("a fal reportou falha: " + JSON.stringify(st).slice(0, 300));
    await new Promise((r) => setTimeout(r, 3000));
  }
  die("tempo esgotado aguardando a fal (a requisição pode ainda estar em execução e cobrar; verifique no painel da fal)");
}
const download = async (url, out) => { const b = Buffer.from(await (await fetch(url)).arrayBuffer()); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, b); return b.length; };
const ff = (args) => cp.spawnSync("ffmpeg", ["-v", "error", ...args], { maxBuffer: 1 << 28 });
const raw = (inp, extra, W, H) => ff(["-i", inp, ...(extra || []), "-vf", "scale=" + W + ":" + H, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"]).stdout;
function v5fns() { const v5 = fs.readFileSync(path.join(root, "nexora-v5-commercial.js"), "utf8"), a = v5.indexOf("  function colorHist("), b = v5.indexOf("  async function auditIntegrationClip("); return new Function(v5.slice(a, b) + "; return { labelFidelity, fidelitySeries };")(); }

(async () => {
  const st = load();
  if (cmd === "plano") {
    const total = FASHN.usd + custoClip;
    console.log("PLANO DE HOMOLOGAÇÃO ECONÔMICA — try-on de calça jeans real (nenhuma chamada paga foi feita)\n");
    console.log("ETAPA 1  FASHN v1.6 (" + FASHN.endpoint + ") — 1 imagem (num_samples=1, mode=quality)      " + fmt(FASHN.usd) + "   [documentado: US$ 0,075 por geração]");
    console.log("         entradas: model_image (foto de PESSOA, sua) + garment_image (foto da calça); category=" + arg("category", "bottoms"));
    console.log("ETAPA 2  revisão visual humana (cor, lavagem, costuras, bolsos, botões, zíper, modelagem, textura, proporções)   US$ 0");
    console.log("ETAPA 3  " + K.endpoint + " — 1 clipe de " + SEG + " s, generate_audio=false      " + fmt(custoClip) + "   [documentado: US$ " + K.usdSeg.toString().replace(".", ",") + "/s sem áudio]  (só após a etapa 2 APROVADA)");
    console.log("ETAPA 4  auditoria temporal local (cor, proporção, presença, saltos)   US$ 0");
    console.log("\nCUSTO TOTAL DOCUMENTADO: " + fmt(total) + " (etapas 1 + 3). Se a etapa 2 reprovar, o gasto fica em " + fmt(FASHN.usd) + ".");
    console.log("NÃO inclui: foto de modelo (você fornece), nova tentativa após reprovação (nova autorização), recorte/segmentação, eventual conversão cambial/impostos da fal.");
    console.log("Gasto na conta fal.ai (FAL_KEY); NÃO consome créditos do app. Nada será executado sem --executar e --autorizo-usd >= custo da etapa.");
    console.log("Limitações reais: o FASHN só declara tops/bottoms/one-pieces; try-on é SIMULAÇÃO de caimento (não prova de ajuste real); Kling 2.6 (start_image_url, 5 ou 10 s) pode alterar costuras/bolsos em movimento — por isso as etapas 2 e 4.");
    return;
  }
  if (cmd === "etapa1") {
    if (!flag("executar")) die("faltou --executar (dry-run: use 'plano').");
    const aut = Number(arg("autorizo-usd", 0)); if (!(aut >= FASHN.usd)) die("autorização insuficiente: informe --autorizo-usd " + FASHN.usd + " (ou mais).");
    if (st.etapa1 && !flag("refazer")) die("a etapa 1 já foi executada (" + st.etapa1.requestId + "). Nova geração exige --refazer e nova autorização — evita gasto duplicado.");
    const category = arg("category", "bottoms");
    const payload = { model_image: dataUri(arg("model")), garment_image: dataUri(arg("garment")), category, mode: "quality", num_samples: 1, output_format: "png", garment_photo_type: arg("tipo-foto", "auto") };
    const r = await fal(FASHN.endpoint, payload), img = r.result && r.result.images && r.result.images[0];
    if (!img || !img.url) die("a fal não devolveu imagem: " + JSON.stringify(r.result).slice(0, 300));
    const out = path.join(DIR, "etapa1_tryon.png"); await download(img.url, out);
    save(Object.assign(st, { categoria: category, garment: path.resolve(arg("garment")), etapa1: { requestId: r.requestId, url: img.url, arquivo: out, usd: FASHN.usd, em: new Date().toISOString() }, etapa2: null, etapa3: null }));
    console.log("✔ etapa 1 concluída: " + out + "\n  custo registrado: " + fmt(FASHN.usd) + "\n  PRÓXIMO: abra a imagem e confira o checklist; depois rode 'etapa2 --aprovar' ou '--reprovar'.");
    return;
  }
  if (cmd === "etapa2") {
    if (!st.etapa1) die("execute a etapa 1 antes.");
    console.log("CHECKLIST VISUAL (compare etapa1_tryon.png com a foto original da calça):\n  cor · lavagem · costuras · bolsos · botões · zíper · modelagem · textura · proporções · logotipos/etiquetas\n  Reprove se QUALQUER item divergir ou se a peça parecer genérica.");
    try { const f = v5fns(), W = 96, H = 170, ref = raw(st.garment, [], W, H), out = raw(st.etapa1.arquivo, [], W, H); if (ref && out && ref.length >= W * H * 4) { const box = CAT[st.categoria] || CAT.bottoms; const lf = f.labelFidelity({ data: ref, w: W, h: H }, { data: out, w: W, h: H }); console.log("  métrica de cor (consultiva, caixa " + box.join(",") + " ignorada): " + JSON.stringify(lf) + "  (≥ 0,35 = paleta compatível; NÃO substitui a revisão humana)"); } } catch (e) {}
    if (flag("aprovar") === flag("reprovar")) { console.log("\nRegistre a decisão com --aprovar ou --reprovar."); return; }
    st.etapa2 = { decisao: flag("aprovar") ? "aprovada" : "reprovada", nota: arg("nota", ""), em: new Date().toISOString() }; save(st);
    console.log(flag("aprovar") ? "✔ imagem APROVADA — a etapa 3 está liberada (custo " + fmt(custoClip) + ")." : "✘ imagem REPROVADA. Nenhuma chamada paga automática será feita. Alternativas (exigem NOVA autorização): Nano Banana Pro com múltiplas referências, composição protegida, outra foto de modelo/peça. Nunca substituir por roupa genérica.");
    return;
  }
  if (cmd === "etapa3") {
    if (!st.etapa2 || st.etapa2.decisao !== "aprovada") die("a etapa 2 (aprovação visual humana) é obrigatória antes do vídeo.");
    if (!flag("executar")) die("faltou --executar.");
    const aut = Number(arg("autorizo-usd", 0)); if (!(aut >= custoClip)) die("autorização insuficiente: informe --autorizo-usd " + custoClip + " (ou mais).");
    if (st.etapa3 && !flag("refazer")) die("a etapa 3 já foi executada. Nova geração exige --refazer e nova autorização.");
    const payload = { prompt: "Fashion commercial, vertical 9:16. The model walks confidently toward the camera with a natural stride and a gentle turn, the exact garment stays identical to the first frame: same color, wash, seams, pockets, buttons, zipper, fit and proportions; fabric moves naturally; smooth cinematic camera glide, shallow depth of field, clean studio-quality lighting. No new clothing, no text, no logos added.", start_image_url: st.etapa1.url, duration: String(SEG), generate_audio: false, negative_prompt: "different garment, changed color, extra pockets, missing seams, morphing clothes, deformed legs, extra limbs, text, watermark" };
    const r = await fal(K.endpoint, payload), v = r.result && (r.result.video || (r.result.videos && r.result.videos[0]));
    if (!v || !v.url) die("a fal não devolveu vídeo: " + JSON.stringify(r.result).slice(0, 300));
    const out = path.join(DIR, "etapa3_clipe.mp4"); await download(v.url, out);
    st.etapa3 = { requestId: r.requestId, arquivo: out, modelo: K.endpoint, usd: custoClip, em: new Date().toISOString() }; save(st);
    console.log("✔ etapa 3 concluída: " + out + "\n  custo registrado: " + fmt(custoClip) + " · acumulado: " + fmt(FASHN.usd + custoClip) + "\n  PRÓXIMO: 'etapa4' (auditoria temporal local) e revisão visual do clipe.");
    return;
  }
  if (cmd === "etapa4") {
    const video = arg("video", st.etapa3 && st.etapa3.arquivo), still = st.etapa1 && st.etapa1.arquivo; if (!video || !fs.existsSync(video)) die("informe --video arquivo.mp4 (ou execute a etapa 3).");
    if (!still || !fs.existsSync(still)) die("a imagem da etapa 1 é necessária como referência de identidade da roupa.");
    const f = v5fns(), W = 96, H = 170, box = (arg("regiao") ? arg("regiao").split(",").map(Number) : CAT[st.categoria || "bottoms"]) || CAT.bottoms;
    const full = raw(still, [], W, H); const ref = Buffer.alloc(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, inb = x >= box[0] * W && x < box[2] * W && y >= box[1] * H && y < box[3] * H; ref[i] = full[i]; ref[i + 1] = full[i + 1]; ref[i + 2] = full[i + 2]; ref[i + 3] = inb ? 255 : 0; }
    const dur = Number((cp.spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video], { encoding: "utf8" }).stdout || "0").trim()) || 5, frames = [];
    for (let k = 0; k < 12; k++) { const t = Math.min(dur - 0.05, 0.05 + (dur - 0.1) * k / 11), fr = raw(video, ["-ss", String(t)].slice(), W, H); if (fr && fr.length >= W * H * 4) frames.push({ data: fr, w: W, h: H }); }
    const res = f.fidelitySeries({ data: ref, w: W, h: H }, frames, {}); console.log("AUDITORIA TEMPORAL (consultiva; região da peça " + box.join(",") + "):\n" + JSON.stringify(res, null, 2) + "\n\n" + (res.status === "aprovada_consultiva" ? "Consistente nos quadros amostrados. Falta a REVISÃO HUMANA do clipe (costuras, bolsos, zíper, caimento)." : "NÃO declare fidelidade. " + res.acao));
    st.etapa4 = { status: res.status, motivo: res.motivo, em: new Date().toISOString() }; save(st); process.exit(res.status === "reprovada" ? 1 : 0);
  }
  die("comando desconhecido: " + cmd + " (use plano|etapa1|etapa2|etapa3|etapa4)");
})().catch((e) => die("erro: " + e.message, 3));
