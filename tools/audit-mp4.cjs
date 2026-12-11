#!/usr/bin/env node
/* NEXORA.AI — auditoria objetiva de um MP4 JÁ EXPORTADO (sem créditos, sem rede). Uso: node tools/audit-mp4.cjs arquivo.mp4 [--json]
 * Mede: contêiner (ftyp), codecs, resolução, FPS, nº de quadros, duração, loudness integrado e pico verdadeiro (EBU R128),
 * cortes de cena (detector de cenas) e, para CADA corte, o transiente sonoro mais próximo (whoosh/impacto) => defasagem em ms e em quadros,
 * congelamentos (freezedetect) e trechos pretos. Não mede qualidade artística: serve como evidência técnica complementar à revisão humana. */
const cp = require("child_process"), fs = require("fs");
const file = process.argv[2], asJson = process.argv.includes("--json");
if (!file || !fs.existsSync(file)) { console.error("uso: node tools/audit-mp4.cjs arquivo.mp4"); process.exit(2); }
const run = (cmd, args, opt) => cp.spawnSync(cmd, args, Object.assign({ encoding: "utf8", maxBuffer: 1 << 28 }, opt || {}));
const R = { arquivo: file, achados: [], criticos: [] };
const chk = (id, ok, info, critico) => { R.achados.push({ id, ok: !!ok, info }); if (!ok && critico) R.criticos.push(id); };

// ---- contêiner / streams
const head = Buffer.alloc(12); const fd = fs.openSync(file, "r"); fs.readSync(fd, head, 0, 12, 0); fs.closeSync(fd);
chk("contêiner_ftyp", head.slice(4, 8).toString() === "ftyp", "bytes 4..8 = " + JSON.stringify(head.slice(4, 8).toString()), true);
const pr = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-count_frames", "-of", "json", file]).stdout || "{}");
const v = (pr.streams || []).find((s) => s.codec_type === "video") || {}, a = (pr.streams || []).find((s) => s.codec_type === "audio");
const [n, d] = String(v.avg_frame_rate || "0/1").split("/").map(Number), fps = d ? n / d : 0, dur = Number(pr.format && pr.format.duration) || 0, frames = Number(v.nb_read_frames || v.nb_frames || 0);
R.tecnico = { codecVideo: v.codec_name, perfil: v.profile, largura: v.width, altura: v.height, fps: Number(fps.toFixed(3)), quadros: frames, duracaoS: Number(dur.toFixed(3)), codecAudio: a && a.codec_name, taxaAudio: a && Number(a.sample_rate), canais: a && a.channels };
chk("h264", v.codec_name === "h264", "codec de vídeo " + v.codec_name, true);
chk("1080x1920", v.width === 1080 && v.height === 1920, v.width + "x" + v.height, true);
chk("30fps_constante", Math.abs(fps - 30) < 0.01 && v.r_frame_rate === v.avg_frame_rate, "avg " + v.avg_frame_rate + " / r " + v.r_frame_rate, true);
chk("aac_48k", !!a && a.codec_name === "aac" && Number(a.sample_rate) === 48000, a ? a.codec_name + " " + a.sample_rate + "Hz" : "sem áudio", true);
const secTarget = Math.round(dur);
chk("duracao_inteira", Math.abs(dur - secTarget) < 0.08 && [10, 15, 20, 30].includes(secTarget), dur.toFixed(3) + "s");
chk("quadros=fps*duracao", Math.abs(frames - Math.round(secTarget * 30)) <= 1, frames + " quadros (esperado " + secTarget * 30 + ")", true);

// ---- loudness / true peak
const eb = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr || "";
const sum = eb.split("Summary:").pop() || "", I = /I:\s+(-?[\d.]+)\s+LUFS/.exec(sum), TP = /Peak:\s+(-?[\d.]+)\s+dBFS/.exec(sum);
R.loudness = { LUFS: I ? Number(I[1]) : null, truePeakDBFS: TP ? Number(TP[1]) : null };
chk("loudness_-15..-11", I && Number(I[1]) >= -15 && Number(I[1]) <= -11, "integrado " + (I ? I[1] : "?") + " LUFS");
chk("true_peak<=-1", TP && Number(TP[1]) <= -0.99, "pico " + (TP ? TP[1] : "?") + " dBFS");

// ---- cortes de cena
const sc = run("ffmpeg", ["-hide_banner", "-i", file, "-vf", "select='gt(scene,0.30)',showinfo", "-an", "-f", "null", "-"]).stderr || "";
const cuts = [...sc.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1])).filter((t) => t > 0.2 && t < dur - 0.2);
R.cortes = cuts.map((t) => Number(t.toFixed(3)));
const soft = [...((run("ffmpeg", ["-hide_banner", "-i", file, "-vf", "select='gt(scene,0.15)',showinfo", "-an", "-f", "null", "-"]).stderr || "").matchAll(/pts_time:([\d.]+)/g))].map((m) => Number(m[1])).filter((t) => t > 0.2 && t < dur - 0.2).reduce((o, t) => (o.length && t - o[o.length - 1] < 0.25 ? o : o.concat(t)), []);
R.mudancasSuaves = soft.map((t) => Number(t.toFixed(2)));
chk("cortes_duros_>=7", cuts.length >= 7, cuts.length + " cortes secos (cena>0,30) + " + (soft.length - cuts.length) + " mudanças suaves de plano (cena>0,15; total " + soft.length + "; meta 12–16 planos)");
chk("primeiro_corte_ate_2s", soft.length > 0 && soft[0] <= 2.0, "primeira mudança visual em " + (soft[0] || "nenhuma") + "s (abertura dinâmica)");

// ---- transientes sonoros (energia em 1,5–9 kHz, janela 5 ms) e defasagem para cada corte
const pcm = run("ffmpeg", ["-v", "error", "-i", file, "-vn", "-af", "highpass=f=1500,lowpass=f=9000", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], { encoding: "buffer" }).stdout;
if (pcm && pcm.length > 3200) {
  const f = new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.length)), sr = 16000, hop = 80, env = [];
  for (let i = 0; i + hop <= f.length; i += hop) { let s = 0; for (let j = 0; j < hop; j++) s += f[i + j] * f[i + j]; env.push(Math.sqrt(s / hop)); }
  const mean = env.reduce((x, y) => x + y, 0) / env.length, lag = [];
  cuts.forEach((c) => {
    const lo = Math.max(0, Math.floor((c - 0.35) / 0.005)), hi = Math.min(env.length - 1, Math.ceil((c + 0.35) / 0.005));
    let bi = -1, bv = 0; for (let i = lo; i <= hi; i++) if (env[i] > bv) { bv = env[i]; bi = i; }
    const present = bv > mean * 2.2;
    lag.push({ corte: Number(c.toFixed(3)), quadro: Math.round(c * 30), picoSonoroS: present ? Number((bi * 0.005).toFixed(3)) : null, defasagemMs: present ? Math.round((bi * 0.005 - c) * 1000) : null, forcaVsMedia: Number((bv / mean).toFixed(1)) });
  });
  R.sincroniaWhoosh = lag;
  const withFx = lag.filter((x) => x.defasagemMs !== null);
  /* INDICATIVO: a banda 1,5–9 kHz também contém voz e chimbal da trilha; não separa o whoosh das demais faixas */
  chk("whoosh_em_cada_corte", cuts.length > 0 && withFx.length / cuts.length >= 0.85, withFx.length + "/" + cuts.length + " cortes com transiente audível (>2,2x a média de 1,5–9 kHz)", true);
  const medOf = (a) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null);
  R.medidasRemix = { whooshLagMs: medOf(withFx.map((x) => x.defasagemMs)), whooshPresence: medOf(lag.map((x) => x.forcaVsMedia)) }; // cole no console do app: NX_REMIX_SELETIVO(null, <este objeto>) => re-mixa sem créditos
  const ok1f = withFx.filter((x) => Math.abs(x.defasagemMs) <= 34);
  chk("whoosh_sincronia_<=1_quadro", withFx.length > 0 && ok1f.length / withFx.length >= 0.8, ok1f.length + "/" + withFx.length + " dentro de ±33 ms; defasagem mediana " + (withFx.length ? withFx.map((x) => x.defasagemMs).sort((x, y) => x - y)[Math.floor(withFx.length / 2)] : "?") + " ms");
} else chk("whoosh_analise", false, "áudio indisponível");

// ---- congelamento e preto
const fz = run("ffmpeg", ["-hide_banner", "-i", file, "-vf", "freezedetect=n=-60dB:d=0.4", "-an", "-f", "null", "-"]).stderr || "", freezes = [...fz.matchAll(/freeze_duration: ([\d.]+)/g)].map((m) => Number(m[1]));
chk("sem_congelamento_>0,4s", freezes.length === 0, freezes.length ? freezes.length + " trecho(s) parado(s): " + freezes.map((x) => x.toFixed(2) + "s").join(", ") : "nenhum", true);
const bk = run("ffmpeg", ["-hide_banner", "-i", file, "-vf", "blackdetect=d=0.15:pix_th=0.06", "-an", "-f", "null", "-"]).stderr || "";
chk("sem_tela_preta", !/black_start/.test(bk), /black_start/.test(bk) ? "trecho preto detectado" : "nenhum", true);

R.aprovadoTecnico = R.criticos.length === 0;
if (asJson) console.log(JSON.stringify(R, null, 2));
else {
  console.log("\nAUDITORIA TÉCNICA — " + file);
  console.log(JSON.stringify(R.tecnico));
  R.achados.forEach((x) => console.log((x.ok ? "  ✔ " : "  ✘ ") + x.id + " — " + x.info));
  if (R.sincroniaWhoosh) console.log("\ncorte(s) × transiente:\n" + R.sincroniaWhoosh.map((x) => "  q" + x.quadro + " (" + x.corte + "s) → " + (x.defasagemMs === null ? "sem transiente" : x.defasagemMs + " ms") + "  força " + x.forcaVsMedia + "x").join("\n"));
  if (R.medidasRemix) console.log("\nRe-mixagem sem créditos (indicativo): NX_REMIX_SELETIVO(null, " + JSON.stringify(R.medidasRemix) + ")");
  console.log("\nFalhas críticas: " + (R.criticos.join(", ") || "nenhuma") + "\n(medição técnica; não substitui revisão audiovisual humana)");
}
process.exit(R.criticos.length ? 1 : 0);
