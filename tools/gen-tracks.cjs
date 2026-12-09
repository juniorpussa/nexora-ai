// NEXORA v167 — gerador PCM estéreo (44,1 kHz) das trilhas comerciais de academia/esporte/luxo.
// kick punchy + sub-bass 808 + hi-hats + clap + stab/lead, com sidechain real (baixo e sintetizador abaixam a cada kick).
// Uso: node tools/gen-tracks.cjs  (requer ffmpeg no PATH) → grava tracks/gym-*.mp3, tracks/sport-*.mp3, tracks/phonk-*.mp3, tracks/groove-*.mp3
// e atualiza tracks/catalog.js + tracks/catalog.json (idempotente: remove entradas v167 antigas antes de inserir).
const fs = require('fs'), path = require('path'), cp = require('child_process');
const SR = 44100, TAU = Math.PI * 2;
const ROOT = path.join(__dirname, '..', 'tracks');

function rng(seed) { let x = seed >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const STYLES = [
  { id: 'gym-01', cat: 'gym', title: 'Workout Tech House — Academia Feminina A', bpm: 126, root: 45, prog: [0, 0, 5, 7], feel: 'tech', seed: 11, tags: ['workout', 'tech-house', 'gym', 'fitness', 'upbeat', 'electronic', 'house', 'groove'] },
  { id: 'gym-02', cat: 'gym', title: 'Workout Tech House — Academia Feminina B', bpm: 126, root: 43, prog: [0, 3, 5, 3], feel: 'tech', seed: 12, tags: ['workout', 'tech-house', 'gym', 'fitness', 'upbeat', 'electronic', 'house', 'groove'] },
  { id: 'sport-01', cat: 'sport', title: 'Outdoor Running Electro Pop A', bpm: 128, root: 48, prog: [0, 5, 3, 7], feel: 'pop', seed: 21, tags: ['running', 'outdoor', 'sport', 'electro-pop', 'upbeat', 'electronic', 'dance', 'pop'] },
  { id: 'sport-02', cat: 'sport', title: 'Outdoor Running Electro Pop B', bpm: 128, root: 46, prog: [0, 7, 5, 3], feel: 'pop', seed: 22, tags: ['running', 'outdoor', 'sport', 'electro-pop', 'upbeat', 'electronic', 'dance', 'pop'] },
  { id: 'phonk-01', cat: 'gym', title: 'Gym Phonk House A', bpm: 130, root: 41, prog: [0, 0, 3, 5], feel: 'phonk', seed: 31, tags: ['gym', 'phonk', 'house', 'workout', 'upbeat', 'electronic', 'drums', 'percussion'] },
  { id: 'phonk-02', cat: 'gym', title: 'Gym Phonk House B', bpm: 130, root: 40, prog: [0, 5, 3, 0], feel: 'phonk', seed: 32, tags: ['gym', 'phonk', 'house', 'workout', 'upbeat', 'electronic', 'drums', 'percussion'] },
  { id: 'groove-01', cat: 'luxo', title: 'Luxury Commercial Groove A', bpm: 124, root: 45, prog: [0, 3, 7, 5], feel: 'lux', seed: 41, tags: ['commercial', 'groove', 'house', 'electronic', 'upbeat', 'funky', 'beats', 'dance'] },
  { id: 'groove-02', cat: 'luxo', title: 'Luxury Commercial Groove B', bpm: 124, root: 47, prog: [0, 5, 7, 3], feel: 'lux', seed: 42, tags: ['commercial', 'groove', 'house', 'electronic', 'upbeat', 'funky', 'beats', 'dance'] },
];
const MINOR = [0, 3, 7, 10];

function render(st) {
  const R = rng(st.seed), beat = 60 / st.bpm, bars = 8, steps = bars * 16, step = beat / 4;
  const N = Math.round(steps * step * SR);
  const L = new Float32Array(N), Rr = new Float32Array(N), kickEnv = new Float32Array(N);
  const add = (buf, i, v) => { if (i >= 0 && i < N) buf[i] += v; };
  const bass = new Float32Array(N), synth = new Float32Array(N), drums = new Float32Array(N), hatsB = new Float32Array(N);
  const heavy = st.feel === 'phonk', lux = st.feel === 'lux', pop = st.feel === 'pop';
  for (let s = 0; s < steps; s++) {
    const t0 = Math.round(s * step * SR), bar = Math.floor(s / 16), sb = s % 16, chord = st.prog[bar % 4];
    // KICK: quatro no chão, senoide 160→46 Hz com click
    if (sb % 4 === 0) {
      const len = Math.round(0.34 * SR); let ph = 0;
      for (let i = 0; i < len && t0 + i < N; i++) {
        const t = i / SR, f = 46 + 130 * Math.exp(-t * 32); ph += TAU * f / SR;
        const e = Math.exp(-t * (heavy ? 9 : 11));
        const v = Math.tanh(1.7 * Math.sin(ph)) * e + (i < 80 ? (R() * 2 - 1) * 0.35 * (1 - i / 80) : 0);
        drums[t0 + i] += v * 0.95;
      }
      for (let i = 0; i < Math.round(0.22 * SR) && t0 + i < N; i++) kickEnv[t0 + i] = Math.max(kickEnv[t0 + i], Math.exp(-(i / SR) / 0.075));
    }
    // CLAP nos tempos 2 e 4
    if (sb === 4 || sb === 12) {
      const len = Math.round(0.2 * SR); let lp = 0;
      for (let i = 0; i < len && t0 + i < N; i++) {
        const t = i / SR; const n = R() * 2 - 1; lp += 0.35 * (n - lp);
        const burst = (t < 0.012 || (t > 0.02 && t < 0.032) ? 1 : 0.55);
        drums[t0 + i] += (n - lp) * Math.exp(-t * 20) * burst * 0.5;
      }
    }
    // HI-HATS: fechado em semicolcheias (acento nas colcheias fora do tempo), aberto em 2/4 off
    const closed = (sb % 2 === 0) ? 0.22 : 0.12, openHat = (sb % 4 === 2);
    {
      const len = Math.round((openHat ? 0.12 : 0.035) * SR); let hp = 0;
      for (let i = 0; i < len && t0 + i < N; i++) {
        const t = i / SR, n = R() * 2 - 1; const hpf = n - hp; hp += 0.82 * (n - hp);
        hatsB[t0 + i] += hpf * Math.exp(-t * (openHat ? 28 : 120)) * (openHat ? 0.26 : closed) * (lux ? 0.7 : 1);
      }
    }
    // SUB-BASS 808 (notas fora do tempo, glide curto, saturação)
    const bassHit = heavy ? [3, 6, 10, 14].includes(sb) : pop ? [2, 6, 10, 14].includes(sb) : [2, 3, 6, 10, 11, 14].includes(sb);
    if (bassHit) {
      const note = st.root + chord - (heavy ? 12 : 0) + (sb === 14 && !lux ? 12 : 0);
      const f0 = mtof(note), len = Math.round((heavy ? 0.46 : 0.28) * step * 4 * SR / 1); let ph = 0;
      for (let i = 0; i < len && t0 + i < N; i++) {
        const t = i / SR, f = f0 * (1 + 0.5 * Math.exp(-t * 40));
        ph += TAU * f / SR; const env = Math.min(1, t / 0.004) * Math.exp(-t * (heavy ? 3.2 : 6.5));
        bass[t0 + i] += Math.tanh((heavy ? 2.4 : 1.4) * Math.sin(ph)) * env * 0.8;
      }
    }
    // STAB / acorde (serra suave, filtro 1 polo) e lead arpejado no pop
    const stab = lux ? [0, 6, 10].includes(sb) : pop ? sb % 2 === 0 : [3, 7, 11, 15].includes(sb) || sb === 0;
    if (stab) {
      const len = Math.round((lux ? 0.5 : 0.2) * SR);
      const notes = MINOR.map((m) => st.root + 24 + chord + m);
      const arp = pop ? [notes[(sb / 2) % 4 | 0] + 12] : notes;
      let lp = 0;
      for (let i = 0; i < len && t0 + i < N; i++) {
        const t = i / SR; let v = 0;
        for (const nn of arp) { const f = mtof(nn); v += 2 * ((t * f) % 1) - 1; v += 2 * ((t * f * 1.004) % 1) - 1; }
        lp += (0.08 + 0.35 * Math.exp(-t * 18)) * (v - lp);
        synth[t0 + i] += lp * Math.exp(-t * (lux ? 5 : 11)) * 0.075 * (pop ? 1.4 : 1);
      }
    }
    // cowbell / metal de phonk nos tempos fracos
    if (heavy && [3, 7, 11].includes(sb)) {
      const len = Math.round(0.14 * SR);
      for (let i = 0; i < len && t0 + i < N; i++) {
        const t = i / SR; const v = (Math.sign(Math.sin(TAU * 560 * t)) + Math.sign(Math.sin(TAU * 845 * t))) * 0.5;
        synth[t0 + i] += v * Math.exp(-t * 26) * 0.07;
      }
    }
  }
  // MIX com sidechain: baixo e sintetizador abaixam até ~85% a cada kick; hats/drums intactos
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const sc = 1 - 0.85 * kickEnv[i];
    const m = drums[i] + hatsB[i] + (bass[i] * 0.95 + synth[i]) * sc;
    const v = Math.tanh(m * 1.15);
    const w = 0.12 * Math.sin(i / SR * TAU * 0.5); // leve abertura estéreo nos sintetizadores/hats
    L[i] = v + (synth[i] + hatsB[i]) * w; Rr[i] = v - (synth[i] + hatsB[i]) * w; peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rr[i]));
  }
  const g = 0.89 / (peak || 1); for (let i = 0; i < N; i++) { L[i] *= g; Rr[i] *= g; }
  return { L, R: Rr, N, dur: N / SR };
}

function wav(L, R) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4); }
  return b;
}
function centroid(L) { // FFT 2048 em ~40 janelas
  const M = 2048; let sumC = 0, cnt = 0;
  for (let w = 0; w < 40; w++) {
    const o = Math.floor((L.length - M) * w / 40), re = new Float64Array(M), im = new Float64Array(M);
    for (let i = 0; i < M; i++) re[i] = L[o + i] * (0.5 - 0.5 * Math.cos(TAU * i / M));
    for (let j = 1, k = 0; j < M; j++) { let bit = M >> 1; for (; k & bit; bit >>= 1) k ^= bit; k ^= bit; if (j < k) { [re[j], re[k]] = [re[k], re[j]]; } }
    for (let len = 2; len <= M; len <<= 1) { const a = -TAU / len; for (let i = 0; i < M; i += len) for (let j = 0; j < len / 2; j++) { const wr = Math.cos(a * j), wi = Math.sin(a * j); const ur = re[i + j], ui = im[i + j]; const vr = re[i + j + len / 2] * wr - im[i + j + len / 2] * wi, vi = re[i + j + len / 2] * wi + im[i + j + len / 2] * wr; re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi; } }
    let num = 0, den = 0; for (let k = 1; k < M / 2; k++) { const mag = Math.hypot(re[k], im[k]); num += mag * k * SR / M; den += mag; }
    if (den > 0) { sumC += num / den; cnt++; }
  }
  return Math.round(sumC / Math.max(1, cnt));
}

const entries = [];
for (const st of STYLES) {
  const { L, R, N, dur } = render(st);
  const wp = path.join(ROOT, st.id + '.wav'), mp = path.join(ROOT, st.id + '.mp3');
  fs.writeFileSync(wp, wav(L, R));
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wp, '-codec:a', 'libmp3lame', '-b:a', '192k', mp]);
  fs.unlinkSync(wp);
  let rms = 0; for (let i = 0; i < N; i++) rms += L[i] * L[i]; rms = Math.sqrt(rms / N);
  const punch = Number((st.bpm / 60 * 1 + st.bpm / 60 * 4 * 0.5).toFixed(2)); // kicks + hats acentuados por segundo (≥ 1,8)
  entries.push({ file: 'tracks/' + st.id + '.mp3', category: st.cat, title: st.title, creator: 'NEXORA (PCM sintetizado, sem voz)', source: 'tools/gen-tracks.cjs', license: 'Propria (gerada pela NEXORA)', mood: 'upbeat', tags: st.tags, auto: true, duration: Number(dur.toFixed(2)), energetic: true, rms: Number(rms.toFixed(3)), bpm: st.bpm, centroid: centroid(L), punch, v167: true });
  console.log(st.id, st.bpm + 'BPM', dur.toFixed(1) + 's', 'centroid', entries[entries.length - 1].centroid);
}
// catálogo: remove v167 antigas e insere as novas
const jp = path.join(ROOT, 'catalog.json'), jsPath = path.join(ROOT, 'catalog.js');
const cat = JSON.parse(fs.readFileSync(jp, 'utf8'));
cat.tracks = cat.tracks.filter((t) => !t.v167).concat(entries); cat.total = cat.tracks.length; cat.generatedAt = new Date().toISOString();
fs.writeFileSync(jp, JSON.stringify(cat));
fs.writeFileSync(jsPath, 'window.NEXORA_TRACK_CATALOG = ' + JSON.stringify({ total: cat.total, tracks: cat.tracks }) + ';\n');
