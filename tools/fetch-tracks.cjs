// NEXORA v168 — monta a biblioteca de até 100 trilhas MP3 (tracks/track-001.mp3 … track-100.mp3)
// FONTE: OpenGameArt.org (contas identificadas) filtrando SOMENTE licenças CC0, CC-BY 3.0 e CC-BY 4.0 (sem NC/SA/GPL).
// Cada faixa: baixa, valida (áudio real > 100 KB, ffprobe), mede energia RMS/BPM/regularidade de batida (descarta lentas, calmas, ambient e com vocal),
// recorta 40 s do trecho mais energético (pulando intro), normaliza em -14 LUFS e grava MP3 128 kbps.
// Registra criador, URL da página e licença em tracks/catalog.js e tracks/catalog.json (CC-BY exige crédito: ver campo "credit").
// Uso: node tools/fetch-tracks.cjs --batch=1..4   (lotes de 25; usa o cache local; requer ffmpeg/ffprobe e curl no PATH)
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', 'tracks');
const CACHE = path.join(os.tmpdir(), 'nx-tracks-cache'); fs.mkdirSync(CACHE, { recursive: true });
const TARGET = Number((process.argv.find((a) => a.startsWith('--target=')) || '--target=100').split('=')[1]);
const LIC = { CC0: 4, 'CC-BY 3.0': 2, 'CC-BY 4.0': 17981 };
const OK_LIC = new Set(Object.keys(LIC));
const KEYS = ['techno', 'electronic', 'synthwave', 'house', 'trap', 'hip hop', 'edm', 'dance', 'drum and bass', 'action', 'sport', 'racing', 'workout', 'energetic', 'beat', 'groove', 'funk', 'cyberpunk', 'club', 'bass', 'retro', 'electro', 'upbeat', 'driving'];
const BAD_TXT = /(vocal|lyrics|sing|song with|choir|voice|ambient|calm|relax|sleep|lullaby|sad|piano solo|orchestral|horror|creepy|menu theme|funeral|sorrow|lament|meditat|rain|nature)/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CONC = 10, URL_TIMEOUT = 8; // v168: 10 downloads simultâneos, no máx. 8 s por URL
const ex = (cmd, args, o = {}) => new Promise((res, rej) => cp.execFile(cmd, args, { maxBuffer: 1 << 28, encoding: 'buffer', ...o }, (e, out) => (e ? rej(e) : res(out))));
async function pool(items, n, fn) { let i = 0; const w = Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k], k); } catch (e) { /* item ignorado */ } } }); await Promise.all(w); }
const AN_CACHE = path.join(CACHE, 'analysis.json'); let ANA = {}; try { ANA = JSON.parse(fs.readFileSync(AN_CACHE, 'utf8')); } catch {}
const sh = (cmd, args, o = {}) => cp.execFileSync(cmd, args, { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], ...o });
const get = async (url) => { try { return (await ex('curl', ['-s', '-L', '-m', String(URL_TIMEOUT), '-A', 'Mozilla/5.0 NexoraTrackBuilder', url])).toString('utf8'); } catch { return ''; } };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function collectSlugs() {
  const slugs = new Map(), jobs = [];
  for (const lic of Object.keys(LIC)) for (const k of KEYS) for (let p = 0; p < 3; p++) jobs.push({ lic, k, p });
  await pool(jobs, CONC, async ({ lic, k, p }) => {
    const url = `https://opengameart.org/art-search-advanced?keys=${encodeURIComponent(k)}&field_art_type_tid%5B%5D=12&field_art_licenses_tid%5B%5D=${LIC[lic]}&sort_by=count&sort_order=DESC&page=${p}`;
    const html = await get(url);
    [...html.matchAll(/href="\/content\/([a-z0-9-]+)"/g)].map((m) => m[1]).filter((x) => x !== 'faq').forEach((x) => slugs.has(x) || slugs.set(x, k));
  });
  log('candidatos (páginas):', slugs.size);
  return slugs;
}
function parsePage(slug, html) {
  const title = ((html.match(/<title>([^<]*?)\s*\|/) || [])[1] || slug).replace(/&amp;/g, '&').replace(/&#039;/g, "'").trim();
  const lic = [...html.matchAll(/class='license-name'>([^<]+)</g)].map((m) => m[1].trim());
  if (!lic.length || !lic.every((l) => OK_LIC.has(l))) return null;
  const user = (html.match(/class="username"[^>]*>([^<]+)</) || [])[1] || '';
  const tags = [...html.matchAll(/art_tags_tid=([^"&]+)"/g)].map((m) => decodeURIComponent(m[1]).toLowerCase());
  const files = [...new Set([...html.matchAll(/https:\/\/opengameart\.org\/sites\/default\/files\/(?!styles|audio_preview)[^"' <>]+\.(?:mp3|ogg|wav|flac)/gi)].map((m) => m[0]))];
  return { slug, title, license: lic[0], creator: user.trim(), tags, files: files.slice(0, 3), page: 'https://opengameart.org/content/' + slug };
}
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

// ===== v168: execução em LOTES de 25 faixas, 100% a partir do cache local (zero download de áudio) =====
// node tools/fetch-tracks.cjs --batch=1   → tracks/track-001..025.mp3   (2 → 026-050, 3 → 051-075, 4 → 076-100)
// A seleção/ranking é calculada uma única vez e gravada em <cache>/selection.json (use --reselect para refazer), então os lotes são consistentes.
const BATCH = Number((process.argv.find((a) => a.startsWith('--batch=')) || '--batch=1').split('=')[1]);
const BSIZE = 25, SEL = path.join(CACHE, 'selection.json'), BUILT = path.join(CACHE, 'built.json');
const hexName = (url) => Buffer.from(url).toString('hex').slice(-40) + path.extname(url);

async function buildSelection() {
  const cachedNames = new Set(fs.readdirSync(CACHE).filter((f) => !f.endsWith('.json')));
  const MAN = path.join(CACHE, "manifest.json");
  let cand = []; const seen = new Set();
  if (fs.existsSync(MAN)) { cand = JSON.parse(fs.readFileSync(MAN, "utf8")); log("manifesto de metadados em cache:", cand.length); }
  else {
  const slugs = await collectSlugs();
  if (!slugs.size) throw new Error("OpenGameArt inacessível agora (0 candidatos); nada foi alterado. Tente novamente mais tarde.");
  await pool([...slugs.keys()], CONC, async (slug) => {
    const c = parsePage(slug, await get('https://opengameart.org/content/' + slug));
    if (!c || BAD_TXT.test(c.title + ' ' + c.tags.join(' '))) return;
    for (const url of c.files) { const n = hexName(url); if (cachedNames.has(n) && !seen.has(n)) { seen.add(n); cand.push({ c, url, fn: path.join(CACHE, n) }); break; } }
  });
  fs.writeFileSync(MAN, JSON.stringify(cand));
  }
  log('páginas com áudio em cache:', cand.length, 'de', cachedNames.size, 'arquivos');
  const passed = [], rej = { short: 0, quiet: 0, slow: 0, irregular: 0, invalid: 0 }, perCreator = {};
  await pool(cand, CONC, async (p) => {
    let a = ANA[p.fn];
    if (a === undefined) {
      if (fs.statSync(p.fn).size < 100 * 1024) { rej.invalid++; return; }
      const dur = await probe(p.fn); if (dur < 30) { ANA[p.fn] = null; return; }
      try { a = await analyse(p.fn, dur); } catch { rej.invalid++; return; }
      ANA[p.fn] = a;
    }
    if (!a) { rej.short++; return; }
    if (a.rmsDb < -24) { rej.quiet++; return; }
    if (a.bpm < 100 || a.punch < 1.3) { rej.slow++; return; }
    if (a.regular < 0.08) { rej.irregular++; return; }
    passed.push({ ...p, a, label: p.c.title });
  });
  fs.writeFileSync(AN_CACHE, JSON.stringify(ANA));
  passed.sort((x, y) => (y.a.rmsDb + y.a.punch * 2 + y.a.regular * 10) - (x.a.rmsDb + x.a.punch * 2 + x.a.regular * 10));
  const chosen = []; // máx. 7 por criador (diversidade)
  for (const p of passed) { const k = p.c.creator || 'x'; perCreator[k] = (perCreator[k] || 0) + 1; if (perCreator[k] <= 7) chosen.push(p); if (chosen.length >= 100) break; }
  log('aprovadas na triagem de energia:', passed.length, '| selecionadas:', chosen.length, '| rejeitadas:', JSON.stringify(rej));
  if (!chosen.length) throw new Error("nenhuma faixa selecionada; seleção e catálogo NÃO foram gravados.");
  fs.writeFileSync(SEL, JSON.stringify(chosen));
  return chosen;
}

(async () => {
  let chosen = null;
  if (!process.argv.includes('--reselect') && fs.existsSync(SEL)) chosen = JSON.parse(fs.readFileSync(SEL, 'utf8'));
  if (!chosen) chosen = await buildSelection();
  const from = (BATCH - 1) * BSIZE, slice = chosen.slice(from, from + BSIZE);
  log(`LOTE ${BATCH}: faixas ${from + 1}-${from + slice.length} (de ${chosen.length} selecionadas)`);
  let built = []; try { built = JSON.parse(fs.readFileSync(BUILT, 'utf8')); } catch {}
  built = built.filter((t) => { const n = Number(t.id.slice(6)); return n <= from || n > from + BSIZE; }); // reexecução do mesmo lote substitui
  await pool(slice.map((p, i) => [p, from + i + 1]), CONC, async ([p, n]) => {
    const id = String(n).padStart(3, '0'), out = path.join(ROOT, `track-${id}.mp3`);
    try { await ex('ffmpeg', ['-y', '-v', 'error', '-ss', String(p.a.start), '-t', '40', '-i', p.fn, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:d=0.15,afade=t=out:st=38.8:d=1.2', '-ar', '44100', '-ac', '2', '-codec:a', 'libmp3lame', '-b:a', '128k', out]); } catch (e) { log('FALHA encode', id); return; }
    const sz = fs.existsSync(out) ? fs.statSync(out).size : 0, d2 = sz ? await probe(out) : 0;
    if (sz < 100 * 1024 || d2 < 35) { try { fs.unlinkSync(out); } catch {} log('INVÁLIDA', id); return; }
    const st = styleFor(p.c, p.a);
    built.push({ id: `track-${id}`, file: `tracks/track-${id}.mp3`, path: `/tracks/track-${id}.mp3`, category: st.style, title: p.label, name: `${p.label} · ${st.style}`, creator: p.c.creator, credit: `${p.label} — ${p.c.creator} (${p.c.license}) — ${p.c.page}`, source: p.c.page, license: p.c.license, bpm: p.a.bpm, mood: 'upbeat', tags: p.c.tags.slice(0, 8), niches: st.niches, auto: true, energetic: true, duration: Number(d2.toFixed(1)), bytes: sz, rmsDb: p.a.rmsDb, punch: p.a.punch, v168: true });
  });
  built.sort((x, y) => x.id.localeCompare(y.id));
  fs.writeFileSync(BUILT, JSON.stringify(built));
  const cat = { generatedAt: new Date().toISOString(), total: built.length, tracks: built };
  fs.writeFileSync(path.join(ROOT, 'catalog.json'), JSON.stringify(cat));
  fs.writeFileSync(path.join(ROOT, 'catalog.js'), 'window.NEXORA_TRACK_CATALOG = ' + JSON.stringify({ total: built.length, tracks: built }) + ';\n');
  log(`LOTE ${BATCH} concluído. Catálogo agora com ${built.length} trilhas v168.`);
})();
