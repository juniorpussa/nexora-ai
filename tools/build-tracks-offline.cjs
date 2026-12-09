// NEXORA v168 — build 100% OFFLINE das trilhas a partir do cache local de áudio (zero acesso à rede).
// Metadados (título/licença) vêm do log de triagem (/tmp/fetch*.log), casando BPM+RMS+punch medidos agora com os medidos na triagem.
// Só entram faixas CC0 identificadas (CC0 não exige crédito). Saída: tracks/track-001..NNN.mp3 (40 s, -14 LUFS, 128 kbps) + tracks/catalog.js/json.
// Uso: node tools/build-tracks-offline.cjs <log1> [log2 ...]
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', 'tracks'), CACHE = path.join(os.tmpdir(), 'nx-tracks-cache'), CONC = 10;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const ex = (cmd, args, o = {}) => new Promise((res, rej) => cp.execFile(cmd, args, { maxBuffer: 1 << 28, encoding: 'buffer', ...o }, (e, out) => (e ? rej(e) : res(out))));
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k], k); } catch (e) {} } })); }
async function probe(file) {
  try { const j = JSON.parse((await ex('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', file])).toString()); return Number(j.format.duration) || 0; } catch { return 0; }
}
async function analyse(file, dur) {
  const raw = await ex('ffmpeg', ['-v', 'error', '-t', '420', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-']);
  const n = Math.floor(raw.length / 2), FR = 80, nf = Math.floor(n / FR), env = new Float32Array(nf);
  for (let f = 0; f < nf; f++) { let a = 0; for (let i = 0; i < FR; i++) { const v = raw.readInt16LE((f * FR + i) * 2) / 32768; a += v * v; } env[f] = Math.sqrt(a / FR); }
  const total = nf / 100, win = 40, minStart = total >= 55 ? 10 : 0;
  let best = -1, bestS = minStart;
  const pre = new Float64Array(nf + 1); for (let i = 0; i < nf; i++) pre[i + 1] = pre[i] + env[i];
  const maxStart = Math.max(minStart, Math.floor(total - win));
  for (let s = minStart; s <= maxStart; s++) { const a = s * 100, b = Math.min(nf, (s + win) * 100); const m = (pre[b] - pre[a]) / Math.max(1, b - a); if (m > best) { best = m; bestS = s; } }
  const a0 = bestS * 100, a1 = Math.min(nf, (bestS + win) * 100), L = a1 - a0;
  // fluxo de onsets + autocorrelação (BPM) + regularidade
  const flux = new Float32Array(L); for (let i = 1; i < L; i++) flux[i] = Math.max(0, env[a0 + i] - env[a0 + i - 1]);
  let mean = 0; for (let i = 0; i < L; i++) mean += flux[i]; mean /= L; for (let i = 0; i < L; i++) flux[i] -= mean;
  let r0 = 0; for (let i = 0; i < L; i++) r0 += flux[i] * flux[i];
  let bl = 0, bv = -1; for (let lag = 33; lag <= 86; lag++) { let r = 0; for (let i = 0; i + lag < L; i++) r += flux[i] * flux[i + lag]; if (r > bv) { bv = r; bl = lag; } }
  let bpm = 6000 / bl; while (bpm < 95) bpm *= 2; while (bpm > 170) bpm /= 2;
  const regular = r0 > 0 ? bv / r0 : 0;
  let on = 0, thr = 0; for (let i = 0; i < L; i++) thr += Math.abs(flux[i]); thr = (thr / L) * 2.2; for (let i = 2; i < L - 1; i++) if (flux[i] > thr && flux[i] >= flux[i - 1] && flux[i] > flux[i + 1]) on++;
  const rmsDb = 20 * Math.log10(Math.max(1e-6, best));
  return { start: bestS, rmsDb: Number(rmsDb.toFixed(1)), bpm: Math.round(bpm), regular: Number(regular.toFixed(2)), punch: Number((on / win).toFixed(2)) };
}
function styleFor(c, a) {
  const t = (c.tags.join(' ') + ' ' + c.title).toLowerCase();
  if (/trap|hip.?hop|boom.?bap|rap/.test(t)) return { style: 'Trap 808', niches: ['fitness', 'suplementos', 'calcados', 'automotivo', 'universal'] };
  if (/phonk|drift|aggressive|race|racing|fight|workout|gym|sport/.test(t) && a.bpm >= 120) return { style: 'Phonk Workout', niches: ['fitness', 'suplementos', 'calcados', 'automotivo'] };
  if (/sport|run|action|energetic|driving/.test(t) && a.bpm >= 118) return { style: 'Sport & Gym', niches: ['fitness', 'suplementos', 'calcados', 'moda_feminina', 'universal'] };
  if (/synthwave|retro|80s|chill|groove|funk|jazz/.test(t) && a.bpm < 128) return { style: 'Luxury Groove', niches: ['relogios', 'perfumes', 'beleza', 'oculos', 'tech', 'moda_feminina'] };
  if (/house|techno|club|dance|edm|electro/.test(t)) return { style: 'Tech-House Viral', niches: ['tech', 'casa', 'cozinha', 'pet', 'brinquedos', 'ferramentas', 'universal'] };
  return a.bpm >= 124 ? { style: 'Sport & Gym', niches: ['fitness', 'calcados', 'universal'] } : { style: 'Pop TikTok Shop', niches: ['beleza', 'casa', 'cozinha', 'pet', 'brinquedos', 'universal'] };
}

(async () => {
  // 1) metadados do log (dedupe por título+bpm+rms)
  const meta = [], seen = new Set();
  for (const lf of process.argv.slice(2)) for (const line of fs.readFileSync(lf, 'utf8').split('\n')) {
    const m = line.match(/OK \d+: (.*) \[([^\]]+)\] (\d+)bpm rms (-?[\d.]+) punch ([\d.]+)\s*$/); if (!m) continue;
    const k = m[1] + '|' + m[3] + '|' + m[4]; if (seen.has(k)) continue; seen.add(k);
    meta.push({ title: m[1].trim(), license: m[2], bpm: Number(m[3]), rms: Number(m[4]), punch: Number(m[5]) });
  }
  log('faixas distintas no log de triagem:', meta.length);
  // 2) re-análise offline dos arquivos do cache
  const files = fs.readdirSync(CACHE).filter((f) => !f.endsWith('.json')).map((f) => path.join(CACHE, f));
  const rows = [];
  await pool(files, CONC, async (fn) => {
    if (fs.statSync(fn).size < 100 * 1024) return;
    const dur = await probe(fn); if (dur < 30) return;
    rows.push({ fn, dur, a: await analyse(fn, dur) });
  });
  log('arquivos de áudio válidos analisados:', rows.length, 'de', files.length);
  // 3) casa análise ↔ log
  const used = new Set(), matched = [];
  for (const r of rows) {
    const mt = meta.find((x, i) => !used.has(i) && x.bpm === r.a.bpm && Math.abs(x.rms - r.a.rmsDb) <= 0.11 && Math.abs(x.punch - r.a.punch) <= 0.011);
    if (!mt) continue; used.add(meta.indexOf(mt));
    if (mt.license !== 'CC0') continue; // sem criador preservado → só CC0 (sem exigência de crédito)
    if (r.a.rmsDb < -24 || r.a.bpm < 100 || r.a.punch < 1.3 || r.a.regular < 0.08) continue;
    matched.push({ ...r, mt });
  }
  log('casadas com metadado CC0 e aprovadas na energia:', matched.length);
  matched.sort((x, y) => (y.a.rmsDb + y.a.punch * 2 + y.a.regular * 10) - (x.a.rmsDb + x.a.punch * 2 + x.a.regular * 10));
  const chosen = matched.slice(0, 100);
  fs.readdirSync(ROOT).filter((f) => /^track-\d{3}\.mp3$/.test(f)).forEach((f) => fs.unlinkSync(path.join(ROOT, f)));
  const built = [];
  await pool(chosen.map((p, i) => [p, i + 1]), CONC, async ([p, n]) => {
    const id = String(n).padStart(3, '0'), out = path.join(ROOT, `track-${id}.mp3`);
    try { await ex('ffmpeg', ['-y', '-v', 'error', '-ss', String(p.a.start), '-t', '40', '-i', p.fn, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:d=0.15,afade=t=out:st=38.8:d=1.2', '-ar', '44100', '-ac', '2', '-codec:a', 'libmp3lame', '-b:a', '128k', out]); } catch { return; }
    const sz = fs.existsSync(out) ? fs.statSync(out).size : 0, d2 = sz ? await probe(out) : 0;
    if (sz < 100 * 1024 || d2 < 35) { try { fs.unlinkSync(out); } catch {} return; }
    const c = { title: p.mt.title, tags: [] }, st = styleFor(c, p.a);
    built.push({ id: `track-${id}`, file: `tracks/track-${id}.mp3`, path: `/tracks/track-${id}.mp3`, category: st.style, title: p.mt.title, name: `${p.mt.title} · ${st.style}`, creator: 'OpenGameArt (CC0)', credit: `${p.mt.title} — OpenGameArt.org (CC0 1.0, domínio público; não exige crédito)`, source: 'https://opengameart.org', license: 'CC0', bpm: p.a.bpm, mood: 'upbeat', tags: [], niches: st.niches, auto: true, energetic: true, duration: Number(d2.toFixed(1)), bytes: sz, rmsDb: p.a.rmsDb, punch: p.a.punch, v168: true });
  });
  built.sort((x, y) => x.id.localeCompare(y.id));
  // renumera sem buracos
  built.forEach((t, i) => { const nid = String(i + 1).padStart(3, '0'); if (t.id !== 'track-' + nid) { fs.renameSync(path.join(ROOT, t.id + '.mp3'), path.join(ROOT, 'track-' + nid + '.mp3')); t.id = 'track-' + nid; t.file = 'tracks/' + t.id + '.mp3'; t.path = '/' + t.file; } });
  if (!built.length) throw new Error('nenhuma faixa gerada; catálogo NÃO alterado');
  fs.writeFileSync(path.join(ROOT, 'catalog.json'), JSON.stringify({ generatedAt: new Date().toISOString(), total: built.length, tracks: built }));
  fs.writeFileSync(path.join(ROOT, 'catalog.js'), 'window.NEXORA_TRACK_CATALOG = ' + JSON.stringify({ total: built.length, tracks: built }) + ';\n');
  log('GRAVADAS:', built.length, '| estilos:', JSON.stringify(built.reduce((o, t) => (o[t.category] = (o[t.category] || 0) + 1, o), {})));
})();
