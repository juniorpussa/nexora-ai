/* NEXORA v8.4.2 — validação OBJETIVA do áudio de um MP4 exportado (local, gratuita, sem API paga).
 * Mede: whooshes nos cortes (presença, intensidade, sincronia ≤ 1 quadro), saturação/clipping, pico e loudness, encerramento abrupto,
 * clareza da locução (banda de fala) e redução (ducking) da trilha durante a voz quando `voz:{inicio,fim}` é informado.
 * Métricas técnicas NÃO são aprovação artística: o resultado sempre exige audição humana. Uso: node tools/audit-audio.cjs arquivo.mp4 [eventos.json] */
const cp = require("child_process"), fs = require("fs");
const SR = 48000, HOP = 240; // 5 ms
function decode(file) { const b = cp.execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vn", "-ac", "2", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 29 }), st = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - (b.length % 8))), n = st.length >> 1, m = new Float32Array(n); let pk = 0, cl = 0; for (let i = 0; i < n; i++) { const l = st[2 * i], r = st[2 * i + 1]; m[i] = (l + r) / 2; const a = Math.max(Math.abs(l), Math.abs(r)); if (a > pk) pk = a; if (a >= 0.999) cl++; } m.peak = pk; m.clip = cl; return m; }
function envelope(x, hp) { const n = Math.floor(x.length / HOP), e = new Float64Array(n); let prev = 0; for (let i = 0; i < n; i++) { let s = 0; for (let k = i * HOP; k < (i + 1) * HOP; k++) { const v = hp ? x[k] - prev : x[k]; prev = x[k]; s += v * v; } e[i] = Math.sqrt(s / HOP); } return e; }
function bandEnv(x, lo, hi) { // passa-faixa simples (2 polos de 1ª ordem) — suficiente para comparar fala × resto
  const n = Math.floor(x.length / HOP), e = new Float64Array(n), a1 = Math.exp(-2 * Math.PI * hi / SR), a0 = Math.exp(-2 * Math.PI * lo / SR); let lp1 = 0, lp0 = 0;
  for (let i = 0; i < n; i++) { let s = 0; for (let k = i * HOP; k < (i + 1) * HOP; k++) { lp1 = (1 - a1) * x[k] + a1 * lp1; lp0 = (1 - a0) * x[k] + a0 * lp0; const v = lp1 - lp0; s += v * v; } e[i] = Math.sqrt(s / HOP); } return e; }
const med = (a) => { const s = Array.from(a).sort((p, q) => p - q); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const db = (v) => 20 * Math.log10(Math.max(v, 1e-9));
function analyze(x, opts) {
  opts = opts || {}; const fps = opts.fps || 30, tol = (opts.toleranciaQuadros || 1) / fps, out = { checks: [], whooshes: [] }, dur = x.length / SR;
  const add = (id, ok, info) => out.checks.push({ id, ok: !!ok, info });
  let peak = x.peak || 0, clip = x.clip || 0; if (x.peak === undefined) for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > peak) peak = a; if (a >= 0.999) clip++; }
  out.peakDb = Number(db(peak).toFixed(2)); out.clipSamples = clip;
  add("sem_saturacao", clip <= 2 && peak < 0.995, "pico " + out.peakDb + " dBFS, " + clip + " amostras no teto");
  const hp = envelope(x, true), lf = bandEnv(x, 25, 120), rms = envelope(x, false), evAll = (opts.cortes || []).filter((e) => !/^uso:/.test(e.kind || "")), ev = evAll.map((e) => e.t), syncSet = new Set(evAll.filter((e) => e.impacto !== false).map((e) => e.t));
  let okInt = 0, okSync = 0, worst = 0, nSync = 0;
  let nInt = 0; /* v8.8: o evento em t≈0 (abertura) não tem trecho anterior para comparar: fora da razão de intensidade */
  ev.forEach((t) => {
    if (t < 0.1) return; nInt++;
    const a = Math.max(0, Math.floor((t - 0.12) / (HOP / SR))), b = Math.min(hp.length - 1, Math.floor((t + 0.30) / (HOP / SR))); if (b <= a) return;
    let pk = 0, pi = a; for (let i = a; i <= b; i++) if (hp[i] > pk) { pk = hp[i]; pi = i; }
    const base = []; for (let i = Math.max(0, Math.floor((t - 1.0) / (HOP / SR))); i < Math.min(hp.length, Math.floor((t + 1.0) / (HOP / SR))); i++) { const tt = i * HOP / SR; if (ev.every((q) => Math.abs(tt - q) > 0.4)) base.push(hp[i]); }
    const ratio = pk / Math.max(med(base), 1e-7);
    const la = Math.max(0, Math.floor((t - 0.06) / (HOP / SR))), lb = Math.min(lf.length - 1, Math.floor((t + 0.14) / (HOP / SR))); let lk = 0, li = la; for (let i = la; i <= lb; i++) if (lf[i] > lk) { lk = lf[i]; li = i; }
    const lbase = []; for (let i = Math.max(0, Math.floor((t - 1.0) / (HOP / SR))); i < Math.min(lf.length, Math.floor((t + 1.0) / (HOP / SR))); i++) { const tt = i * HOP / SR; if (ev.every((q) => Math.abs(tt - q) > 0.4)) lbase.push(lf[i]); }
    const lratio = lk / Math.max(med(lbase), 1e-7), off = li * HOP / SR - t, bestDb = Math.max(db(ratio), db(lratio));
    out.whooshes.push({ t, agudoDb: Number(db(ratio).toFixed(1)), impactoDb: Number(db(lratio).toFixed(1)), offsetImpactoMs: Math.round(off * 1000) });
    if (bestDb >= 6) okInt++; if (syncSet.has(t)) { nSync++; if (Math.abs(off) <= tol + 1e-9) okSync++; worst = Math.max(worst, Math.abs(off)); }
  });
  if (ev.length) {
    add("whoosh_presente_e_intenso", okInt >= Math.ceil(nInt * 0.9), okInt + "/" + nInt + " cortes com whoosh ≥ +6 dB sobre o fundo (banda aguda ou impacto grave)");
    if (nSync) add("whoosh_sincronia_" + (opts.toleranciaQuadros || 1) + "_quadro", okSync >= Math.ceil(nSync * 0.9), okSync + "/" + nSync + " com impacto grave a ≤ " + (tol * 1000).toFixed(1) + " ms do corte (pior " + Math.round(worst * 1000) + " ms)");
  }
  { // v8.6: whooshes curtos e espaçados; nenhum som contínuo (cobertura planejada ≤ 25% do tempo, intervalo mínimo 0,5 s)
    const wh = evAll.filter((e) => e.whoosh !== false), cov = wh.reduce((a, e) => a + (e.durWhoosh || 0.3), 0), gaps = []; for (let i = 1; i < wh.length; i++) gaps.push(wh[i].t - wh[i - 1].t);
    if (wh.length) { add("whoosh_cobertura_baixa", cov / Math.max(1, dur) <= 0.25, "whooshes cobrem " + (100 * cov / Math.max(1, dur)).toFixed(1) + "% do tempo (" + wh.length + " eventos)"); add("whoosh_intervalo_minimo", !gaps.length || Math.min.apply(null, gaps) >= 0.5 - 1e-9, "menor intervalo " + (gaps.length ? Math.min.apply(null, gaps).toFixed(2) : "—") + " s"); }
  }
  const tail = rms.slice(Math.max(0, rms.length - 10)), body = rms.slice(Math.floor(rms.length * 0.4), Math.floor(rms.length * 0.9)), tailDb = db(Math.max.apply(null, Array.from(tail))) - db(med(body));
  add("encerramento_sem_corte_seco", dur > 1 && (tailDb < -3 || (opts.permitirFimAlto === true)), "últimos 50 ms " + tailDb.toFixed(1) + " dB vs corpo (esperado cair ≥ 3 dB: fim natural/ducking final)");
  if (opts.voz && opts.voz.fim > opts.voz.inicio) {
    const sp = bandEnv(x, 300, 3400), oth = bandEnv(x, 40, 250), s0 = Math.floor(opts.voz.inicio / (HOP / SR)), s1 = Math.floor(opts.voz.fim / (HOP / SR));
    const inV = Array.from(oth.slice(s0, s1)), outV = Array.from(oth.slice(0, Math.max(1, s0))).concat(Array.from(oth.slice(s1)));
    const spIn = med(sp.slice(s0, s1)), spOut = outV.length ? med(outV) : 0;
    add("locucao_audivel", spIn > 0.004, "energia da banda de fala durante a voz " + db(spIn).toFixed(1) + " dB");
    // palavras cortadas: silêncio longo no meio da fala (> 0,6 s) indica lacuna/corte
    let run = 0, maxRun = 0; for (let i = s0; i < s1; i++) { if (sp[i] < spIn * 0.12) { run++; if (run > maxRun) maxRun = run; } else run = 0; }
    add("sem_lacuna_na_fala", maxRun * HOP / SR <= 0.6, "maior pausa dentro da fala " + (maxRun * HOP / SR).toFixed(2) + " s (limite 0,6 s)");
    add("fala_termina_antes_do_fim", opts.voz.fim <= dur - 0.15, "fala termina em " + opts.voz.fim.toFixed(2) + " s de " + dur.toFixed(2) + " s (CTA completo)");
    if (outV.length) add("trilha_reduzida_na_voz", med(inV) <= med(outV) * 1.0 + 1e-6 || opts.exigirDucking === false, "graves/trilha durante a voz " + db(med(inV)).toFixed(1) + " dB × fora " + db(med(outV)).toFixed(1) + " dB (esperado ≤)");
  }
  out.duracao = Number(dur.toFixed(3)); out.aviso = "Métricas técnicas; não substituem audição humana (energia, interpretação, direção musical).";
  return out;
}
function loudness(file) { try { const r = cp.spawnSync("ffmpeg", ["-v", "info", "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" }).stderr || "", I = /I:\s+(-?[\d.]+) LUFS/g, T = /Peak:\s+(-?[\d.]+) dBFS/g; let i, t, li = null, lt = null; while ((i = I.exec(r))) li = Number(i[1]); while ((t = T.exec(r))) lt = Number(t[1]); return { lufs: li, truePeakDb: lt }; } catch (e) { return {}; } }
module.exports = { analyze, decode, loudness };
if (require.main === module) { const f = process.argv[2], ev = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], "utf8")) : []; const r = analyze(decode(f), { cortes: ev }); r.loudness = loudness(f); console.log(JSON.stringify(r, null, 1)); }
