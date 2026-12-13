#!/usr/bin/env node
/* V10.0 — regressão: falsos positivos de "pele/mão" (cortes 2, 4 e 6 rejeitados por 9,5% / 20,5% / 4,2%).
 * Quadros sintéticos: embalagem vermelha, dourada, madeira com veio, luz/reflexo quente e mão humana REAL entrando no quadro.
 * A tolerância NÃO foi aumentada: a decisão usa matiz/saturação, paleta do produto, textura, comportamento temporal e 2ª análise visual (simulada). Sem chamadas pagas. */
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0; const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + JSON.stringify(i) : "")); } };
function findPw() { for (const d of [process.env.NX_PW, path.join(ROOT, "node_modules"), path.join(os.tmpdir(), "nxpw", "node_modules"), "C:\\Users\\JOSP~1\\AppData\\Local\\Temp\\nxpw\\node_modules"].filter(Boolean)) { try { return require(path.join(d, "playwright-core")); } catch (_) {} } return null; }
function findChrome() { return [process.env.NX_CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].filter(Boolean).find((x) => fs.existsSync(x)); }
(async () => {
  const pw = findPw(), exe = findChrome(); if (!pw || !exe) { console.log("PULADO: playwright-core/navegador ausente"); process.exit(0); }
  const br = await pw.chromium.launch({ executablePath: exe, headless: true }), page = await br.newPage();
  await page.setContent("<html><body></body></html>"); await page.addScriptTag({ path: path.join(ROOT, "nexora-v5-commercial.js") });
  const R = await page.evaluate(async () => {
    const V = window.NX_V5, W = 90, H = 160, N = 8; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const mk = (fn) => { const f = []; for (let k = 0; k < N; k++) { const d = new Uint8ClampedArray(W * H * 4); for (let p = 0; p < W * H; p++) { const x = p % W, y = (p / W) | 0, c = fn(x, y, k) || [40, 44, 52]; d[p * 4] = c[0]; d[p * 4 + 1] = c[1]; d[p * 4 + 2] = c[2]; d[p * 4 + 3] = 255; } f.push({ data: d, w: W, h: H }); } return f; };
    const edgeBox = (x, y) => x < 12 && y > 125 && y < 158; // canto inferior esquerdo (~3,9% do quadro... ampliado abaixo)
    const big = (x, y) => x < 30 && y > 100; // ~ região grande tocando a borda (≈ 12%)
    const cases = {
      embalagemVermelha: mk((x, y) => big(x, y) ? [200 + ((x * 7 + y * 3) % 9), 30, 32] : null),
      embalagemDourada: mk((x, y) => big(x, y) ? [212, 175 + ((x + y) % 6), 55] : null),
      madeiraComVeio: mk((x, y) => big(x, y) ? ((x + (y >> 2)) % 5 < 2 ? [120, 78, 48] : [176, 120, 78]) : null),
      reflexoQuenteEstatico: mk((x, y) => big(x, y) ? [236, 192, 152] : null),
      // mão REAL: entra pela borda direita deslizando e mudando de tamanho entre quadros (pele lisa)
      maoReal: mk((x, y, k) => { const x0 = W - 8 - k * 6; return (x > x0 && y > 60 && y < 60 + 30 + k * 4) ? [224 - (y % 5), 172 - (x % 4), 130] : null; }),
    };
    const out = {}; const prodPal = V.paletteOf((() => { const d = new Uint8ClampedArray(40 * 40 * 4); for (let i = 0; i < 1600; i++) { d[i * 4] = 176; d[i * 4 + 1] = 120; d[i * 4 + 2] = 78; d[i * 4 + 3] = 255; } return d; })(), 40, 40);
    for (const k of Object.keys(cases)) out[k] = V.handAnalyze(cases[k], null);
    out.madeiraComPaleta = V.handAnalyze(cases.madeiraComVeio, prodPal);
    out.skin = { vermelho: V.skinPx2(200, 30, 32), dourado: V.skinPx2(212, 175, 55), pele: V.skinPx2(224, 172, 130) };
    // fluxo completo com a 2ª análise visual simulada
    const calls = []; const respond = (hand) => { window.fetch = async (u, o) => { const b = JSON.parse(o.body || "{}"); calls.push(b.task); return new Response(JSON.stringify(b.task === "hand_presence_check" ? { status: "COMPLETED", hand: hand } : { ok: true, token: "t" }), { status: 200, headers: { "content-type": "application/json" } }); }; };
    const g = (c) => ({ frames: cases[c], jpg: ["data:image/jpeg;base64,AA=="] });
    respond(false); out.fluxoReflexoModeloSemMao = await V.handVerdict(null, null, { pal: null, grab: g("reflexoQuenteEstatico") });
    respond(null); out.fluxoReflexoSemAnalise = await V.handVerdict(null, null, { pal: null, grab: g("reflexoQuenteEstatico") });
    respond(true); out.fluxoMaoConfirmada = await V.handVerdict(null, null, { pal: null, grab: g("maoReal") });
    respond(null); out.fluxoMaoSemAnalise = await V.handVerdict(null, null, { pal: null, grab: g("maoReal") });
    calls.length = 0; respond(true); out.fluxoLimpoNaoChamaModelo = await V.handVerdict(null, null, { pal: null, grab: g("embalagemVermelha") }); out.chamadasLimpo = calls.slice();
    return out;
  });
  console.log("\nFalsos positivos de pele eliminados sem afrouxar o limite");
  ok("classificador estrito: vermelho e dourado NÃO são pele; pele real é", !R.skin.vermelho && !R.skin.dourado && R.skin.pele, R.skin);
  ok("embalagem vermelha → limpo", R.embalagemVermelha.verdict === "clean", R.embalagemVermelha);
  ok("embalagem dourada → limpo", R.embalagemDourada.verdict === "clean", R.embalagemDourada);
  ok("madeira com veio + paleta do produto → limpo", R.madeiraComPaleta.verdict === "clean", R.madeiraComPaleta);
  ok("madeira com veio sem paleta nunca vira 'mão' (no máximo inconclusivo, vai à 2ª análise)", R.madeiraComVeio.verdict !== "hand", R.madeiraComVeio);
  ok("reflexo/luz quente estática nas bordas → inconclusivo (estático), nunca reprovação automática", R.reflexoQuenteEstatico.verdict === "inconclusive" && R.reflexoQuenteEstatico.isStatic, R.reflexoQuenteEstatico);
  ok("mão humana real entrando no quadro → 'hand' (heurística local)", R.maoReal.verdict === "hand", R.maoReal);
  ok("2ª análise visual diz 'sem mão' → clipe aprovado (reflexo), com nota", R.fluxoReflexoModeloSemMao.verdict === "clean" && /sem mão/.test(R.fluxoReflexoModeloSemMao.note), R.fluxoReflexoModeloSemMao);
  ok("inconclusivo + análise visual indisponível → NÃO aprova automaticamente (unverified), nada é regenerado", R.fluxoReflexoSemAnalise.verdict === "unverified" && R.fluxoReflexoSemAnalise.unverified === true, R.fluxoReflexoSemAnalise);
  ok("mão confirmada pelas duas análises → reprova", R.fluxoMaoConfirmada.verdict === "hand" && R.fluxoMaoConfirmada.ok === false, R.fluxoMaoConfirmada);
  ok("indício local de mão sem confirmação visual → unverified (não destrói o clipe pago)", R.fluxoMaoSemAnalise.verdict === "unverified", R.fluxoMaoSemAnalise);
  ok("quadros limpos não disparam chamada à 2ª análise", R.fluxoLimpoNaoChamaModelo.verdict === "clean" && R.chamadasLimpo.length === 0, R.chamadasLimpo);
  await br.close(); console.log("\n" + pass + " passaram • " + fail + " falharam"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("ERRO " + (e && e.stack || e)); process.exit(1); });
