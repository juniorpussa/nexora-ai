"use strict";
// Auditoria local de quadros repetidos. Não prova movimento corporal real nem qualidade artística.
// Mantém os limiares anteriores: -60 dB (diferença de pixels) e 0,4 s.
const cp = require("child_process");
const MIN_S = 0.4;
const FINAL_WINDOW_S = 1.6;

function parseFreezeOutput(stdout) {
  const lines = String(stdout || "").split(/\r?\n/);
  const intervals = [];
  let active = null, lastFrameCount = 0, lastTime = null, finished = false;
  for (const line of lines) {
    if (/^frame=\s*\d+$/.test(line)) lastFrameCount = Number(line.split("=")[1]);
    if (/^out_time_us=\d+$/.test(line)) lastTime = Number(line.split("=")[1]) / 1e6;
    if (line === "progress=end") finished = true;
    if (!line.startsWith("lavfi.freezedetect.")) continue;
    const m = /^lavfi\.freezedetect\.(freeze_start|freeze_end|freeze_duration)=([\d.]+)$/.exec(line);
    if (!m || !Number.isFinite(Number(m[2]))) throw new Error("metadado de congelamento inválido");
    const value = Number(m[2]);
    if (m[1] === "freeze_start") {
      if (active !== null || (intervals.length && value < intervals.at(-1).fimS)) throw new Error("início de congelamento fora de ordem");
      active = value;
    } else if (m[1] === "freeze_end") {
      if (active === null || value < active) throw new Error("fim de congelamento sem início válido");
      intervals.push({ inicioS: active, fimS: value, duracaoS: value - active, ateUltimoQuadro: false });
      active = null;
    }
  }
  if (!finished || lastFrameCount < 2 || lastTime === null || lastTime <= 0) throw new Error("decodificação temporal incompleta");
  // FFmpeg NÃO emite freeze_end/freeze_duration quando o congelamento segue até EOF.
  if (active !== null) {
    if (lastTime < active) throw new Error("fim de vídeo anterior ao início registrado");
    intervals.push({ inicioS: active, fimS: lastTime, duracaoS: lastTime - active, ateUltimoQuadro: true });
  }
  if (intervals.some(i => i.fimS > lastTime + 0.1)) throw new Error("intervalo fora da duração decodificada");
  return { verificado: true, quadros: lastFrameCount, ultimoTempoS: lastTime, intervalos: intervals,
    congelamentoFinal: intervals.some(i => i.ateUltimoQuadro || i.fimS > lastTime - FINAL_WINDOW_S) };
}

function auditFreeze(file, run = (cmd, args) => cp.spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 4 << 20, timeout: 120000 })) {
  try {
    const r = run("ffmpeg", ["-v", "error", "-xerror", "-nostats", "-progress", "pipe:1", "-i", file, "-map", "0:v:0", "-an", "-sn", "-dn",
      "-vf", "setpts=PTS-STARTPTS,freezedetect=n=-60dB:d=" + MIN_S + ",metadata=mode=print:file=-", "-fps_mode", "passthrough", "-f", "null", "-"]);
    if (!r || r.status !== 0 || r.error || (r.stderr || "").trim()) throw new Error("falha ao decodificar/analisar a primeira faixa de vídeo");
    return parseFreezeOutput(r.stdout);
  } catch (e) { return { verificado: false, intervalos: [], congelamentoFinal: null, erro: e.message }; }
}
function describeFreeze(r) {
  if (!r.verificado) return "inconclusivo — " + r.erro;
  if (!r.intervalos.length) return "nenhum congelamento detectado ≥0,4 s";
  return r.intervalos.map(i => i.inicioS.toFixed(2) + "–" + i.fimS.toFixed(2) + " s" + (i.ateUltimoQuadro ? " (até o último quadro)" : "")).join("; ");
}
module.exports = { auditFreeze, describeFreeze, parseFreezeOutput };
