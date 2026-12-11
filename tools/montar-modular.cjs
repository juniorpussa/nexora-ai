#!/usr/bin/env node
/* NEXORA.AI — montagem DETERMINÍSTICA 5×2s + Quality Lock universal (FFmpeg local, 0 rede, 0 custo).
 *   montar --clips c1.mp4 c2.mp4 c3.mp4 c4.mp4 c5.mp4 --musica trilha.mp3 --saida final.mp4   (cortes secos exatos a cada 2,0 s + whoosh nos cortes 2/4/6/8 s)
 *   gate arquivo.mp4 [--json]   (duração 10,0 s, 9:16, áudio com picos nos cortes, sem quadros corrompidos/congelados, matriz de qualidade)
 * Não depende do gerador de vídeo para transições sonoras: o whoosh é sintetizado aqui. Saída 0 = liberado (técnico); 1 = reprovado. */
const cp = require("child_process"), fs = require("fs"), path = require("path");
const M = require("../nexora-modular.js"), Q = require("../nexora-quality.js");
const run = (c, a) => cp.spawnSync(c, a, { encoding: "utf8", maxBuffer: 1 << 28 });
const args = process.argv.slice(2), cmd = args[0];
const opt = (k) => { const i = args.indexOf("--" + k); return i < 0 ? null : args[i + 1]; };
const list = (k) => { const i = args.indexOf("--" + k); if (i < 0) return []; const o = []; for (let j = i + 1; j < args.length && !args[j].startsWith("--"); j++) o.push(args[j]); return o; };

function montar(clips, musica, saida) {
  const T = M.CLIP_S, cut = M.cortes(), inp = [];
  clips.forEach((c) => inp.push("-i", c));
  if (musica) inp.push("-stream_loop", "-1", "-i", musica); else inp.push("-f", "lavfi", "-i", "sine=f=220:d=10:r=48000");
  inp.push("-f", "lavfi", "-i", "anoisesrc=d=0.6:c=pink:a=0.9:r=48000");
  const v = clips.map((_, i) => `[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,trim=start=0:duration=${T},setpts=PTS-STARTPTS,format=yuv420p[v${i}]`).join(";");
  const cat = clips.map((_, i) => `[v${i}]`).join("") + `concat=n=${clips.length}:v=1:a=0[vout]`;
  const wh = cut.map((c, k) => `[w${k}]highpass=f=${[500, 250, 700, 400][k]},lowpass=f=${[9000, 3500, 11000, 8000][k]},afade=t=in:st=0:d=0.28,afade=t=out:st=0.28:d=0.20,volume=2.4,adelay=${Math.round(c.whooshInicioS * 1000)}:all=1[ws${k}]`).join(";");
  const mus = `[${clips.length}:a]atrim=0:10,asetpts=PTS-STARTPTS,aresample=48000,volume=0.55,afade=t=out:st=9.5:d=0.5[mus]`;
  const split = `[${clips.length + 1}:a]asplit=4${cut.map((_, k) => `[w${k}]`).join("")}`;
  const mix = `[mus]${cut.map((_, k) => `[ws${k}]`).join("")}amix=inputs=5:normalize=0:duration=first,alimiter=limit=0.95[aout]`;
  const r = run("ffmpeg", ["-v", "error", "-y", ...inp, "-filter_complex", [v, cat, split, wh, mus, mix].join(";"), "-map", "[vout]", "-map", "[aout]", "-t", "10", "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", "-b:a", "192k", "-movflags", "+faststart", saida]);
  return { ok: r.status === 0 && fs.existsSync(saida), erro: (r.stderr || "").slice(0, 600), saida };
}

function rms(file, ss, t) { const r = run("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(Math.max(0, ss)), "-t", String(t), "-i", file, "-vn", "-af", "astats=measure_perchannel=none:measure_overall=RMS_level", "-f", "null", "-"]), m = /RMS level dB:\s*(-?[\d.]+|-inf)/.exec(r.stderr || ""); return m ? (m[1] === "-inf" ? -120 : Number(m[1])) : null; }
function gate(file) {
  const R = { arquivo: file, achados: [], criticos: [] }, chk = (id, ok, info, crit) => { R.achados.push({ id, ok: !!ok, info }); if (!ok && crit !== false) R.criticos.push(id); };
  if (!fs.existsSync(file)) { chk("arquivo", false, "inexistente"); return R; }
  const pr = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]).stdout || "{}"), vs = (pr.streams || []).find((s) => s.codec_type === "video") || {}, au = (pr.streams || []).find((s) => s.codec_type === "audio"), dur = Number(pr.format && pr.format.duration) || 0;
  chk("duracao_10.0s", Math.abs(dur - 10) <= 0.04, dur.toFixed(3) + "s");
  chk("proporcao_9:16", vs.width && vs.height && Math.abs(vs.width / vs.height - 9 / 16) < 0.002, vs.width + "x" + vs.height);
  chk("faixa_de_audio", !!au, au ? au.codec_name + " " + au.sample_rate + "Hz" : "sem áudio");
  const dec = run("ffmpeg", ["-v", "error", "-i", file, "-f", "null", "-"]); chk("sem_quadros_corrompidos", !(dec.stderr || "").trim() && dec.status === 0, (dec.stderr || "").trim().slice(0, 200) || "decodificação limpa");
  const fz = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vf", "freezedetect=n=-60dB:d=0.4", "-an", "-f", "null", "-"]); const fzN = ((fz.stderr || "").match(/freeze_start/g) || []).length; chk("sem_quadros_congelados", fzN === 0, fzN + " trechos congelados ≥0,4 s");
  const cuts = M.cortes(); let okPk = 0; const det = [];
  if (au) cuts.forEach((c) => { const a = rms(file, c.tempoS - 0.4, 0.5), b = rms(file, c.tempoS + 0.7, 0.5), d = a != null && b != null ? Number((a - b).toFixed(1)) : null; if (d != null && d >= 2) okPk++; det.push({ corteS: c.tempoS, rmsCorte: a, rmsBase: b, picoDb: d }); });
  chk("picos_de_transicao_nos_cortes_2_4_6_8s", au && okPk === 4, JSON.stringify(det));
  const sc = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vf", "select='gt(scene,0.2)',showinfo", "-an", "-f", "null", "-"]), ts = [...(sc.stderr || "").matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
  const okCuts = cuts.every((c) => ts.some((t) => Math.abs(t - c.tempoS) <= 1 / 30 + 0.005)); chk("cortes_secos_visuais_nos_tempos_exatos", okCuts, "cortes detectados em " + JSON.stringify(ts), false); // consultivo: tomadas muito parecidas podem não disparar o detector
  const ev = { criterios: { tecnica: R.criticos.length ? 0 : 1, cortes: okCuts ? 1 : 0.5, som: au && okPk === 4 ? 1 : 0 }, criticas: [] }; if (!fz.status && fzN) ev.criticas.push("deformacao_temporal");
  const mt = Q.pontuar(ev); R.matriz = { total: mt.total, status: mt.status, naoAvaliados: mt.naoAvaliados, aviso: "só critérios técnicos medidos; fidelidade, realismo, direção, hero, narração etc. exigem revisão humana" };
  R.liberado = R.criticos.length === 0 && mt.status !== "reprovado_falha_critica"; R.status = R.liberado ? "liberado_tecnico_aguarda_revisao_humana" : "bloqueado";
  return R;
}

if (cmd === "montar") {
  const clips = list("clips"), saida = opt("saida") || "final_10s.mp4";
  if (clips.length !== 5 || clips.some((c) => !fs.existsSync(c))) { console.error("informe --clips com 5 arquivos existentes"); process.exit(2); }
  const m = montar(clips, opt("musica"), saida); if (!m.ok) { console.error("falha na montagem: " + m.erro); process.exit(1); }
  const g = gate(saida); console.log(JSON.stringify(g, null, 2)); process.exit(g.liberado ? 0 : 1);
} else if (cmd === "gate") {
  const g = gate(args[1]); if (args.includes("--json")) console.log(JSON.stringify(g, null, 2)); else { g.achados.forEach((a) => console.log((a.ok ? "✔ " : "✘ ") + a.id + " — " + a.info)); console.log("\n" + g.status.toUpperCase() + (g.matriz ? " • matriz técnica " + g.matriz.total + "/100 (parcial)" : "")); }
  process.exit(g.liberado ? 0 : 1);
} else if (cmd === "plano") {
  const pl = M.plano({ title: args.slice(1).join(" ") || "produto" }); console.log(JSON.stringify(pl, null, 2)); process.exit(M.validarPlano(pl).ok ? 0 : 1);
} else { console.log("uso: node tools/montar-modular.cjs montar --clips c1..c5 [--musica f.mp3] --saida out.mp4 | gate arquivo.mp4 | plano \"Nome do produto\""); process.exit(cmd ? 2 : 0); }
