#!/usr/bin/env node
/* NEXORA.AI — pós-produção DETERMINÍSTICA UGC + Quality Lock (FFmpeg local, 0 rede, 0 custo, nenhuma chamada paga).
 *   plano "Produto" [--duracao 12|15]                      plano visual (clipes de 1,5–2,5 s, prompts independentes)
 *   roteiro "Produto" [--plataforma tiktok|shopee|mercadolivre|reels|shorts] [--arquetipo 1..10] [--duracao 12|15] [--seed x]
 *   montar --clips c1.mp4 ... --voz voz.mp3 --musica trilha.mp3 --roteiro roteiro.json --saida final.mp4 [--voz-ja-acelerada] [--palavras tempos.json]
 *   gate final.mp4 [--avaliacao evidencias.json] [--json]   Quality Lock (1080x1920, fps, sem congelamento final, sincronia, trilha+voz+whoosh, matriz ≥ 9,5)
 * Saída do gate: 0 = concluído (técnico + matriz ≥ 9,5 com todos os critérios avaliados); 3 = liberado tecnicamente, matriz pendente; 1 = bloqueado. */
const cp = require("child_process"), fs = require("fs"), path = require("path"), os = require("os");
const U = require("../nexora-ugc.js"), Q = require("../nexora-quality.js");
const run = (c, a, o) => cp.spawnSync(c, a, Object.assign({ encoding: "utf8", maxBuffer: 1 << 28 }, o || {}));
const args = process.argv.slice(2), cmd = args[0];
const opt = (k) => { const i = args.indexOf("--" + k); return i < 0 ? null : args[i + 1]; };
const flag = (k) => args.includes("--" + k);
const list = (k) => { const i = args.indexOf("--" + k); if (i < 0) return []; const o = []; for (let j = i + 1; j < args.length && !args[j].startsWith("--"); j++) o.push(args[j]); return o; };
const dur = (f) => Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).stdout) || 0;

function montar(clips, vozF, musicaF, rot, saida, o) {
  o = o || {}; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nxugc-")), D0 = clips.map((c) => Number(dur(c)));
  const plan = U.planoVisual({ title: rot.produto }, rot.duracaoS), alvo = plan.clipes.map((c) => c.duracaoS), total = alvo.reduce((a, b) => a + b, 0), cortes = U.cortesSecos(plan.clipes);
  if (clips.length !== alvo.length) return { ok: false, erro: "esperados " + alvo.length + " clipes para " + rot.duracaoS + " s (recebidos " + clips.length + ")" };
  if (D0.some((d, i) => d + 0.02 < alvo[i])) return { ok: false, erro: "clipe mais curto que a janela: " + D0.map((d, i) => i + 1 + ":" + d.toFixed(2) + "/" + alvo[i]).join(" ") };
  // 3) voz: aceleração dinâmica (se o TTS não aplicou) + remoção de silêncios/respiros
  const vel = U.direcaoVoz(rot).velocidade, vozP = path.join(tmp, "voz.wav"), rv = run("ffmpeg", ["-v", "error", "-y", "-i", vozF, "-af", U.filtroVoz(vel, !!o.vozJaAcelerada), "-ar", "48000", "-ac", "1", vozP]);
  if (rv.status !== 0) return { ok: false, erro: "voz: " + (rv.stderr || "").slice(0, 300) };
  const vd = dur(vozP); if (vd > total + 0.05) return { ok: false, erro: "voz (" + vd.toFixed(2) + " s) excede o vídeo (" + total + " s): encurtar o roteiro" };
  // 4) legendas karaokê na zona segura (tempos reais de palavra se informados; senão estimados sobre a duração real da voz)
  const pt = o.palavras || U.tempoPalavras(rot.texto, 0.12, Math.max(0.5, vd)), ass = U.gerarAss(pt, rot.plataforma.chave || rot.plataforma);
  fs.writeFileSync(path.join(tmp, "k.ass"), ass.ass, "utf8");
  const n = clips.length, inp = [];
  clips.forEach((c, i) => inp.push("-t", String(alvo[i]), "-i", c)); inp.push("-i", vozP);
  if (musicaF) inp.push("-stream_loop", "-1", "-i", musicaF); else inp.push("-f", "lavfi", "-i", "sine=f=196:d=" + total + ":r=48000");
  inp.push("-f", "lavfi", "-i", "anoisesrc=d=0.5:c=pink:a=0.9:r=48000");
  const v = clips.map((_, i) => `[${i}:v]scale=${U.W}:${U.H}:force_original_aspect_ratio=increase,crop=${U.W}:${U.H},setsar=1,fps=${U.FPS},trim=duration=${alvo[i]},setpts=PTS-STARTPTS,format=yuv420p[v${i}]`).join(";");
  const cat = clips.map((_, i) => `[v${i}]`).join("") + `concat=n=${n}:v=1:a=0,ass=k.ass[vout]`;
  const nw = cortes.length, vi = n, mi = n + 1, wi = n + 2;
  const wh = cortes.map((c, k) => `[w${k}]highpass=f=${[1800, 1200, 2200, 1500, 1900][k % 5]},lowpass=f=9500,afade=t=in:st=0:d=0.16,afade=t=out:st=0.16:d=0.10,volume=2.2,adelay=${Math.round(c.whooshInicioS * 1000)}:all=1[ws${k}]`).join(";");
  const split = `[${wi}:a]asplit=${nw}${cortes.map((_, k) => `[w${k}]`).join("")}`;
  const voz = `[${vi}:a]apad=whole_dur=${total},aresample=48000,volume=1.35,asplit=2[vz][vk]`;
  const mus = `[${mi}:a]atrim=0:${total},asetpts=PTS-STARTPTS,aresample=48000,volume=0.45,afade=t=out:st=${(total - 0.6).toFixed(2)}:d=0.6[mu]`;
  const duck = `[mu][vk]sidechaincompress=threshold=0.04:ratio=8:attack=20:release=350[md]`; // ducking: trilha abaixa sob a voz
  const mix = `[md][vz]${cortes.map((_, k) => `[ws${k}]`).join("")}amix=inputs=${2 + nw}:normalize=0:duration=first,alimiter=limit=0.95[aout]`;
  const r = run("ffmpeg", ["-v", "error", "-y", ...inp, "-filter_complex", [v, cat, split, wh, voz, mus, duck, mix].join(";"), "-map", "[vout]", "-map", "[aout]", "-t", String(total), "-r", String(U.FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", "-b:a", "192k", "-movflags", "+faststart", saida], { cwd: tmp });
  if (r.status !== 0 || !fs.existsSync(saida)) return { ok: false, erro: (r.stderr || "").slice(0, 700) };
  const man = { versao: "ugc-1", produto: rot.produto, plataforma: rot.plataforma.chave || rot.plataforma, arquetipo: rot.arquetipo, texto: rot.texto, duracaoS: total, clipes: plan.clipes.map((c) => ({ n: c.n, papel: c.papel, inicioS: c.inicioS, duracaoS: c.duracaoS })), cortes, camadas: { voz: true, trilha: !!musicaF, whoosh: nw > 0, ducking: true, legendaKaraoke: true, silenceremove: true }, velocidadeVoz: vel, vozS: Number(vd.toFixed(3)), zonaLegenda: ass.zona, riscoZero: U.riscoZero(rot.texto, { produto: rot.produto }) };
  fs.writeFileSync(saida + ".nx.json", JSON.stringify(man, null, 2)); fs.rmSync(tmp, { recursive: true, force: true });
  return { ok: true, saida, manifesto: saida + ".nx.json" };
}

function bandRms(file, ss, t, filtro) { const r = run("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(Math.max(0, ss)), "-t", String(t), "-i", file, "-vn", "-af", filtro + ",astats=measure_perchannel=none:measure_overall=RMS_level", "-f", "null", "-"]), m = /RMS level dB:\s*(-?[\d.]+|-inf)/.exec(r.stderr || ""); return m ? (m[1] === "-inf" ? -120 : Number(m[1])) : null; }

function gate(file, avalFile) {
  const R = { arquivo: file, achados: [], criticos: [] }, chk = (id, ok, info) => { R.achados.push({ id, ok: !!ok, info }); if (!ok) R.criticos.push(id); };
  if (!fs.existsSync(file)) { chk("arquivo", false, "inexistente"); R.status = "bloqueado"; R.liberado = false; return R; }
  let man = null; try { man = JSON.parse(fs.readFileSync(file + ".nx.json", "utf8")); } catch (e) {}
  chk("manifesto_da_montagem", !!man, man ? "ok" : "ausente: o MP4 não veio de tools/montar-ugc.cjs");
  const pr = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]).stdout || "{}"), vs = (pr.streams || []).find((s) => s.codec_type === "video") || {}, au = (pr.streams || []).find((s) => s.codec_type === "audio"), d = Number(pr.format && pr.format.duration) || 0;
  chk("resolucao_1080x1920_9:16", vs.width === 1080 && vs.height === 1920, vs.width + "x" + vs.height);
  const [fn, fd] = String(vs.avg_frame_rate || "0/1").split("/").map(Number), fps = fd ? fn / fd : 0; chk("taxa_de_quadros_fluida_24-60", fps >= 24 && fps <= 60.5, fps.toFixed(2) + " fps");
  chk("duracao_coerente_com_o_plano", !man || Math.abs(d - man.duracaoS) <= 0.1, d.toFixed(3) + "s vs " + (man && man.duracaoS));
  chk("faixa_de_audio", !!au, au ? au.codec_name + " " + au.sample_rate + "Hz" : "sem áudio");
  const vdur = Number(vs.duration) || d, adur = Number(au && au.duration) || 0; chk("sincronia_audio_video", !!au && Math.abs(vdur - adur) <= 0.1, "vídeo " + vdur.toFixed(3) + "s / áudio " + adur.toFixed(3) + "s");
  const dec = run("ffmpeg", ["-v", "error", "-i", file, "-f", "null", "-"]); chk("sem_quadros_corrompidos", dec.status === 0 && !(dec.stderr || "").trim(), (dec.stderr || "").trim().slice(0, 160) || "decodificação limpa");
  const fz = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vf", "freezedetect=n=-60dB:d=0.4", "-an", "-f", "null", "-"]), starts = [...(fz.stderr || "").matchAll(/freeze_start:\s*([\d.]+)/g)].map((m) => Number(m[1]));
  const fzEnds = (fz.stderr || "").match(/freeze_end/g) || []; chk("sem_quadro_congelado_no_encerramento", adur - vdur < 0.4 && !starts.some((t) => t >= vdur - 1.6) && starts.length <= fzEnds.length, adur - vdur >= 0.4 ? "vídeo termina antes do áudio, último quadro retido" : starts.length ? "congelado em " + starts.join(",") + " s" : "movimento até o fim");
  if (man) {
    chk("camadas_trilha_voz_whoosh", man.camadas && man.camadas.trilha && man.camadas.voz && man.camadas.whoosh, JSON.stringify(man.camadas));
    chk("voz_audivel_300-3400Hz", (() => { const r = bandRms(file, 0.3, Math.max(0.5, Math.min(man.vozS, d) - 0.3), "highpass=f=300,lowpass=f=3400"); return r != null && r > -42; })(), "RMS da faixa de voz");
    const det = []; let okW = 0; man.cortes.forEach((c) => { const a = bandRms(file, c.tempoS - 0.28, 0.3, "highpass=f=1800,lowpass=f=9500"), b = bandRms(file, c.tempoS + 0.45, 0.4, "highpass=f=1800,lowpass=f=9500"), dd = a != null && b != null ? Number((a - b).toFixed(1)) : null; if (dd != null && dd >= 3) okW++; det.push({ corteS: c.tempoS, picoDb: dd }); });
    chk("whoosh_nos_cortes", man.cortes.length > 0 && okW >= Math.ceil(man.cortes.length * 0.75), okW + "/" + man.cortes.length + " " + JSON.stringify(det));
    chk("legenda_na_zona_segura", man.zonaLegenda && man.zonaLegenda.y <= man.zonaLegenda.basePx && man.zonaLegenda.y >= man.zonaLegenda.topoPx && man.zonaLegenda.centroX <= 1080 - man.zonaLegenda.margemDirPx, JSON.stringify(man.zonaLegenda));
    const rz = U.riscoZero(man.texto, { produto: man.produto }); chk("risco_zero_no_texto", rz.ok, rz.achados.join("; ") || "limpo");
    const sc = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vf", "select='gt(scene,0.2)',showinfo", "-an", "-f", "null", "-"]), ts = [...(sc.stderr || "").matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
    R.cortesDetectadosS = ts; // consultivo: cenas muito parecidas podem não disparar o detector
  }
  const tecnicoOk = R.criticos.length === 0, aval = avalFile && fs.existsSync(avalFile) ? JSON.parse(fs.readFileSync(avalFile, "utf8")) : {};
  const ev = U.evidencias({ tecnicoOk, cortesOk: man ? R.achados.find((a) => a.id === "whoosh_nos_cortes").ok : null, somOk: man ? ["camadas_trilha_voz_whoosh", "whoosh_nos_cortes", "voz_audivel_300-3400Hz"].every((id) => R.achados.find((a) => a.id === id).ok) : null, roteiro: man ? { ok: U.riscoZero(man.texto, { produto: man.produto }).ok } : null, humano: aval.criterios, criticas: aval.criticas, revisaoHumana: aval.revisaoHumana });
  const mt = Q.pontuar(ev), nota = Number((mt.total / 10).toFixed(2));
  R.matriz = { total: mt.total, nota10: nota, status: mt.status, naoAvaliados: mt.naoAvaliados, falhasCriticas: mt.falhasCriticas, meta: U.META_NOTA, aviso: "critérios sem evidência (fidelidade, direção, fotografia, movimento, realismo, hero, originalidade) exigem auditoria/revisão humana via --avaliacao" };
  const matrizOk = tecnicoOk && nota >= U.META_NOTA && mt.naoAvaliados.length === 0 && !mt.falhasCriticas.length;
  R.liberado = tecnicoOk; R.concluido = matrizOk;
  R.status = !tecnicoOk ? "bloqueado" : matrizOk ? "concluido" : "liberado_tecnico_matriz_pendente";
  return R;
}

if (cmd === "plano") { const sec = Number(opt("duracao")) || 12, t = args[1] && !args[1].startsWith("--") ? args[1] : "produto", pl = U.planoVisual({ title: t }, sec); console.log(JSON.stringify(pl, null, 2)); process.exit(U.validarPlanoVisual(pl).ok ? 0 : 1); }
else if (cmd === "roteiro") { const t = args[1] && !args[1].startsWith("--") ? args[1] : "produto", r = U.roteiro({ title: t }, { plataforma: opt("plataforma"), arquetipo: opt("arquetipo"), duracao: opt("duracao"), seed: opt("seed") || "ugc" }); r.plataforma = Object.assign({ chave: U.plataforma(opt("plataforma")) }, r.plataforma); console.log(JSON.stringify(r, null, 2)); process.exit(r.ok ? 0 : 1); }
else if (cmd === "montar") {
  const clips = list("clips"), saida = opt("saida") || "final_ugc.mp4", rotF = opt("roteiro"), vozF = opt("voz");
  if (!rotF || !vozF || clips.some((c) => !fs.existsSync(c)) || !fs.existsSync(vozF)) { console.error("informe --clips (existentes) --voz arquivo --roteiro roteiro.json [--musica trilha.mp3]"); process.exit(2); }
  const rot = JSON.parse(fs.readFileSync(rotF, "utf8")); if (!rot.ok) { console.error("roteiro reprovado no Risco Zero: " + (rot.riscoZero && rot.riscoZero.achados.join("; "))); process.exit(1); }
  const m = montar(clips, vozF, opt("musica"), rot, saida, { vozJaAcelerada: flag("voz-ja-acelerada"), palavras: opt("palavras") ? JSON.parse(fs.readFileSync(opt("palavras"), "utf8")) : null });
  if (!m.ok) { console.error("falha na montagem: " + m.erro); process.exit(1); }
  const g = gate(saida, opt("avaliacao")); console.log(JSON.stringify(g, null, 2)); process.exit(g.concluido ? 0 : g.liberado ? 3 : 1);
} else if (cmd === "gate") {
  const g = gate(args[1], opt("avaliacao")); if (flag("json")) console.log(JSON.stringify(g, null, 2)); else { g.achados.forEach((a) => console.log((a.ok ? "✔ " : "✘ ") + a.id + " — " + a.info)); console.log("\n" + g.status.toUpperCase() + " • matriz " + g.matriz.nota10 + "/10 (meta " + U.META_NOTA + "; pendentes: " + g.matriz.naoAvaliados.join(",") + ")"); }
  process.exit(g.concluido ? 0 : g.liberado ? 3 : 1);
} else { console.log("uso: node tools/montar-ugc.cjs plano|roteiro \"Produto\" [--plataforma ..] [--duracao 12|15] | montar --clips ... --voz v.mp3 --roteiro r.json [--musica m.mp3] --saida out.mp4 | gate out.mp4 [--avaliacao ev.json]"); process.exit(cmd ? 2 : 0); }
