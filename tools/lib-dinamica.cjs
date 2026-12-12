/* NEXORA.AI v7.9 — análise OBJETIVA de dinamismo e consistência temporal sobre quadros em tons de cinza (sem rede, sem créditos).
 * Mede: movimento total, movimento RESIDUAL (após remover a translação global estimada = movimento do conteúdo independente da câmera),
 * intervalos estáticos, e consistência temporal da região central (correlação normalizada entre quadros consecutivos, fora dos cortes).
 * NÃO é garantia de fidelidade: tudo que ficar fora dos limites é classificado "inconclusivo — revisão humana", nunca aprovado/reprovado sozinho. */
"use strict";
function mad(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; }
// melhor deslocamento global (dx,dy) em ±R px entre dois quadros (amostrado) e o erro residual após compensá-lo
function bestShift(a, b, w, h, R) {
  let best = { dx: 0, dy: 0, err: Infinity };
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    let s = 0, n = 0;
    for (let y = R; y < h - R; y += 2) for (let x = R; x < w - R; x += 2) { s += Math.abs(a[y * w + x] - b[(y + dy) * w + (x + dx)]); n++; }
    const e = s / n; if (e < best.err) best = { dx, dy, err: e };
  }
  return best;
}
function ncc(a, b) { // correlação normalizada (−1..1)
  let ma = 0, mb = 0; for (let i = 0; i < a.length; i++) { ma += a[i]; mb += b[i]; } ma /= a.length; mb /= a.length;
  let nu = 0, da = 0, db = 0; for (let i = 0; i < a.length; i++) { const x = a[i] - ma, y = b[i] - mb; nu += x * y; da += x * x; db += y * y; }
  return da && db ? nu / Math.sqrt(da * db) : 1;
}
function crop(f, w, h, x0, y0, x1, y1) { const o = []; for (let y = Math.floor(y0 * h); y < Math.floor(y1 * h); y++) for (let x = Math.floor(x0 * w); x < Math.floor(x1 * w); x++) o.push(f[y * w + x]); return o; }
/** frames: array de Uint8Array (w*h, cinza) a `fps` quadros/s. Retorna métricas + achados com status ok | falha | inconclusivo. */
function analyze(frames, w, h, fps, opt) {
  opt = Object.assign({ cutMad: 28, staticMad: 0.6, staticMin: 0.4, residualMin: 0.8, nccMin: 0.55, R: 3 }, opt || {});
  const per = [], cuts = [];
  for (let i = 1; i < frames.length; i++) {
    const total = mad(frames[i - 1], frames[i]), isCut = total > opt.cutMad; if (isCut) cuts.push(i);
    let res = total, dx = 0, dy = 0;
    if (!isCut) { const b = bestShift(frames[i - 1], frames[i], w, h, opt.R); res = b.err; dx = b.dx; dy = b.dy; }
    const c = isCut ? 1 : ncc(crop(frames[i - 1], w, h, 0.3, 0.35, 0.7, 0.65), crop(frames[i], w, h, 0.3, 0.35, 0.7, 0.65));
    per.push({ i, t: i / fps, total, residual: res, dx, dy, ncc: c, cut: isCut });
  }
  // intervalos estáticos: sequência contínua de quadros com movimento total quase nulo
  const statics = []; let run = null;
  per.forEach((p) => { if (!p.cut && p.total < opt.staticMad) { if (!run) run = { a: p.t - 1 / fps, b: p.t }; else run.b = p.t; } else { if (run && run.b - run.a >= opt.staticMin) statics.push(run); run = null; } });
  if (run && run.b - run.a >= opt.staticMin) statics.push(run);
  const nc = per.filter((p) => !p.cut), avg = (k) => (nc.length ? nc.reduce((s, p) => s + p[k], 0) / nc.length : 0);
  const lowNcc = nc.filter((p) => p.ncc < opt.nccMin);
  const R = { quadros: frames.length, cortes: cuts.length, movimentoMedio: +avg("total").toFixed(3), movimentoResidualMedio: +avg("residual").toFixed(3), estaticos: statics, nccMedio: +avg("ncc").toFixed(3), quadrosComBaixaConsistencia: lowNcc.length, porQuadro: per };
  R.achados = [
    { id: "sem_intervalo_estatico", status: statics.length ? "falha" : "ok", info: statics.length ? statics.map((s) => s.a.toFixed(2) + "–" + s.b.toFixed(2) + "s").join(", ") : "nenhum trecho ≥ " + opt.staticMin + " s sem movimento" },
    { id: "movimento_independente_da_camera", status: R.movimentoResidualMedio >= opt.residualMin ? "ok" : "inconclusivo", info: "movimento residual médio " + R.movimentoResidualMedio + " (≥ " + opt.residualMin + " indica conteúdo que se move além da câmera); abaixo disso: revisão humana (pode ser cena de produto parado)" },
    { id: "consistencia_temporal_regiao_central", status: lowNcc.length === 0 ? "ok" : "inconclusivo", info: lowNcc.length + " quadros com correlação central < " + opt.nccMin + " fora de cortes (possível deformação/troca de rótulo OU movimento rápido legítimo) — revisão humana" },
  ];
  return R;
}
module.exports = { analyze, bestShift, ncc, mad };
