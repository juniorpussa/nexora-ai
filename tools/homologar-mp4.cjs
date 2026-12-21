#!/usr/bin/env node
/* NEXORA.AI — CHECKLIST DE HOMOLOGAÇÃO do próximo MP4 (sem créditos, sem rede).
 * Uso: node tools/homologar-mp4.cjs video.mp4 [--relatorio nexora-homologacao.json] [--ref produto.png] [--out resultado.json]
 *   video.mp4            MP4 exportado pelo app
 *   --relatorio          JSON baixado do app (botão "Baixar relatório de homologação"): evidências do plano, auditoria, telemetria, custo
 *   --ref                recorte/foto original do produto (PNG com fundo transparente ou foto limpa): mede se o produto aparece nos 1,2 s iniciais
 * Cada um dos 20 critérios sai como: OK (medido) · FALHA (medido, reprovado) · HUMANO (exige olhos/ouvidos) · SEM_DADOS (faltou relatório/ref).
 * Nunca declara 10/10: só informa APTO_AUTOMATICO quando NENHUM critério mensurável falhou e lista o que ainda depende de revisão humana. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const argv = process.argv.slice(2), arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const file = argv.find((a) => !a.startsWith("--") && /\.(mp4|mov)$/i.test(a)), relPath = arg("--relatorio"), refPath = arg("--ref"), outPath = arg("--out");
if (!file || !fs.existsSync(file)) { console.error("uso: node tools/homologar-mp4.cjs video.mp4 [--relatorio r.json] [--ref produto.png] [--out resultado.json]"); process.exit(2); }
const root = path.resolve(__dirname, "..");
// 1) auditoria objetiva do MP4 (reaproveita tools/audit-mp4.cjs)
const au = cp.spawnSync(process.execPath, [path.join(__dirname, "audit-mp4.cjs"), file, "--json"], { encoding: "utf8", maxBuffer: 1 << 28 });
let M; try { M = JSON.parse(au.stdout); } catch (e) { console.error("auditoria do MP4 falhou:\n" + (au.stderr || au.stdout)); process.exit(2); }
const ach = (id) => (M.achados || []).find((a) => a.id === id);
let REL = null; if (relPath && fs.existsSync(relPath)) { try { REL = JSON.parse(fs.readFileSync(relPath, "utf8")); } catch (e) { console.error("relatório ilegível: " + e.message); } }
const planChk = (id) => REL && REL.auditoriaPlano && REL.auditoriaPlano.find((c) => c.id === id);
const appRow = (rx) => REL && REL.auditoriaApp && REL.auditoriaApp.linhas.find((r) => rx.test(r.t));
// 2) produto reconhecível nos primeiros 1,2 s: histograma de cor do recorte vs. quadros 0,3/0,7/1,1 s (mesma função pura usada no app)
function fidelidadeInicial() {
  if (!refPath || !fs.existsSync(refPath)) return null;
  const v5 = fs.readFileSync(path.join(root, "nexora-v5-commercial.js"), "utf8").split("\r\n").join("\n"), a = v5.indexOf("  function colorHist("), lf = v5.indexOf("  function labelFidelity("), b = v5.indexOf("\n  }\n", lf) + 5;
  const fn = new Function(v5.slice(a, b) + "; return labelFidelity;")();
  const W = 96, H = 170, raw = (args) => cp.spawnSync("ffmpeg", ["-v", "error", ...args, "-vf", `scale=${W}:${H}`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 1 << 26 }).stdout;
  const ref = raw(["-i", refPath]); if (!ref || ref.length < W * H * 4) return null;
  const best = [0.3, 0.7, 1.1].map((t) => { const f = raw(["-ss", String(t), "-i", file]); return f && f.length >= W * H * 4 ? fn({ data: ref, w: W, h: H }, { data: f, w: W, h: H }).score : null; }).filter((x) => x !== null);
  return best.length ? { scores: best, max: Math.max(...best) } : null;
}
const FI = fidelidadeInicial();
const R = [], add = (n, titulo, st, info) => R.push({ n, titulo, status: st, info });
const OK = "OK", FA = "FALHA", HU = "HUMANO", SD = "SEM_DADOS";
const cuts = (M.cortes || []).length, soft = (M.mudancasSuaves || []).length;
// 1
if (FI) add(1, "Produto reconhecível nos primeiros 1,2 s", FI.max >= 0.35 ? OK : FA, "similaridade de cor com o recorte nos quadros 0,3/0,7/1,1 s = " + FI.scores.join(" / ") + " (≥ 0,35 = paleta presente; confirme visualmente)");
else if (REL) add(1, "Produto reconhecível nos primeiros 1,2 s", REL.plano.primeiroPlano.produto && REL.plano.primeiroPlano.duracaoS <= 1.2 + 1e-6 ? HU : FA, "plano 1 planejado " + REL.plano.primeiroPlano.duracaoS + " s com produto: " + REL.plano.primeiroPlano.produto + " — falta --ref para medir no MP4; confirmar visualmente");
else add(1, "Produto reconhecível nos primeiros 1,2 s", SD, "use --ref produto.png (e --relatorio)");
// 2
const cenas = REL ? REL.plano.cenasIndependentes : null;
add(2, "Nove cenas independentes", cuts >= 8 && cenas !== null && cenas >= 9 ? OK : FA, "cortes secos no MP4: " + cuts + " (⇒ " + (cuts + 1) + " cenas); plano declara " + (cenas === null ? "n/d" : cenas) + " cenas independentes (meta 9). Por desenho atual: 15 s = 8 clipes pagos independentes; 9 exigiria +1 clipe (+3 créditos) — DECISÃO do dono do produto");
// 3
add(3, "12 a 16 planos cinematográficos", soft >= 12 && soft <= 16 ? OK : FA, soft + " mudanças de plano detectadas no MP4 (cena>0,15); plano declara " + (REL ? REL.plano.planos : "n/d"));
// 4
const ps = REL && REL.plano.produtoSegundos;
add(4, "≈ 8–9 s de exposição reconhecível do produto", ps == null ? SD : ps >= 7.8 && ps <= 9.6 ? OK : FA, ps == null ? "falta o relatório do app" : ps + " s planejados (" + (REL.plano.produtoShare * 100).toFixed(0) + "% de " + REL.duracaoPlanejadaS + " s); a presença real em quadro exige revisão visual");
// 5
const mv = appRow(/movimento corporal/i); add(5, "Personagens em movimento real", mv ? (mv.ok ? HU : FA) : SD, mv ? "fluxo óptico: " + mv.i + " — " + (mv.ok ? "aprovado na medição; confirmar visualmente" : "REPROVADO") : "falta o relatório do app");
// 6
add(6, "Ausência de atividades repetidas", REL ? (REL.atividades.repetidas.length === 0 && REL.atividades.distintas >= 3 ? OK : FA) : SD, REL ? REL.atividades.distintas + " atividades distintas; repetidas: " + (REL.atividades.repetidas.join(", ") || "nenhuma") : "falta o relatório");
// 7-8
add(7, "Mockups extremamente luxuosos", HU, "avaliação estética: superfícies variadas, reflexos, profundidade");
add(8, "Estética Sony A7 IV, lente 85 mm f/1.4", HU, "bokeh cremoso, compressão de 85 mm, iluminação de campanha (o prompt exige; só o olho confirma)");
// 9
const fid = REL && REL.fidelidadeCor && REL.fidelidadeCor.length ? REL.fidelidadeCor : null;
add(9, "Fidelidade absoluta ao produto", fid && fid.some((x) => x < 0.35) ? FA : HU, (fid ? "fidelidade de cor por clipe: " + fid.join(" / ") + " — " : "") + "rótulo, texto, proporções e peças: comparar com a foto original (consultivo; não há OCR automático)");
// 10-12
const pc = (id, titulo, n, ids, hint) => { const cs = ids.map(planChk).filter(Boolean); add(n, titulo, !REL ? SD : cs.length && cs.every((c) => c.ok) ? OK : cs.length ? FA : SD, cs.map((c) => c.id + ": " + c.info).join(" • ") + hint); };
pc("zoom no rótulo", "Zoom cinematográfico no rótulo", 10, ["zoom_produto", "macro_rotulo", "macro"], " (planejamento; a nitidez do rótulo é visual)");
pc("lateral", "Deslocamento lateral e giro suave", 11, ["hero_deslocamento_lateral", "orbita_produto"], "");
pc("zoom rápido", "Zooms rápidos nas transições", 12, ["zoom_nos_cortes"], " (medido em pixels pelo teste de navegador)");
// 13-14
const wh = ach("whoosh_em_cada_corte"), sy = ach("whoosh_sincronia_<=1_quadro");
add(13, "Whooshes perceptíveis nas trocas", wh ? (wh.ok ? HU : FA) : SD, (wh ? wh.info : "sem análise de áudio") + " — escuta humana confirma o volume");
add(14, "Sincronização audiovisual com precisão de quadro", sy ? (sy.ok ? OK : FA) : SD, (sy ? sy.info : "sem análise") + " [medida INDICATIVA no mix final; a prova por pista isolada está em tests/browser.cjs]");
// 15-16
const tr = appRow(/trilha mixada/i); add(15, "Trilha sonora aprovada", tr ? (tr.ok && /track-008/.test(tr.i) ? OK : tr.ok ? HU : FA) : SD, tr ? tr.i : "falta o relatório");
const sc = appRow(/copy verific/i); add(16, "Narração profissional de comercial de TV", HU, (sc ? "copy: " + sc.i + " — " : "") + "interpretação, ritmo e energia exigem escuta");
// 17
const lg = planChk("legenda_fora_do_rotulo"); add(17, "Legendas fora da área do rótulo", !REL ? SD : lg && lg.ok ? OK : FA, (lg ? lg.info : "check ausente") + (REL && REL.legenda ? " • última posição: " + REL.legenda.lado : ""));
// 18-19
add(18, "Hero Shot espetacular", HU, "composição, brilho, legibilidade da marca");
const hd = REL && REL.plano.heroDuracaoS; add(19, "CTA completa ≈ 3,2 s no Hero", hd == null ? SD : hd >= 3.0 && hd <= 3.4 ? OK : FA, hd == null ? "falta o relatório" : "Hero/CTA planejado: " + hd + " s (confirmar que a frase inteira aparece até o último quadro)");
// 20
add(20, "Integridade técnica do MP4", M.criticos.length === 0 ? OK : FA, M.criticos.length ? "falhas críticas: " + M.criticos.join(", ") : "ftyp, H.264, 1080×1920, 30 fps, AAC 48 kHz, duração, loudness/true peak, sem congelamento/preto");
// extras do app
const T = REL && REL.telemetria;
const falhas = R.filter((x) => x.status === FA), humanos = R.filter((x) => x.status === HU), semDados = R.filter((x) => x.status === SD);
const veredito = falhas.length ? "NAO_APTO — há critérios mensuráveis reprovados" : semDados.length ? "INCOMPLETO — faltam dados (relatório/ref)" : "APTO_AUTOMATICO — aguarda revisão humana dos itens HUMANO";
const resultado = { arquivo: file, geradoEm: new Date().toISOString(), veredito, resumo: { ok: R.filter((x) => x.status === OK).length, falha: falhas.length, humano: humanos.length, semDados: semDados.length }, itens: R, tecnico: M.tecnico, loudness: M.loudness, telemetria: T ? { totalMs: T.totalMs, creditos: T.creditos, tentativas: T.tentativas, klingMs: T.geracaoKling && T.geracaoKling.somaMs, filaKlingMs: T.filaFal && T.filaFal.kling.somaMs } : null, aviso: "Medição técnica + evidências do app. Não é nota final nem prova de excelência artística; nenhum 10/10 automático." };
console.log("\nHOMOLOGAÇÃO — " + file);
R.forEach((x) => console.log("  " + String(x.n).padStart(2) + ". [" + x.status.padEnd(9) + "] " + x.titulo + "\n       " + x.info));
console.log("\nVEREDITO: " + veredito + "\n  OK " + resultado.resumo.ok + " • FALHA " + resultado.resumo.falha + " • HUMANO " + resultado.resumo.humano + " • SEM_DADOS " + resultado.resumo.semDados + "\n" + resultado.aviso);
if (outPath) fs.writeFileSync(outPath, JSON.stringify(resultado, null, 2));
process.exit(falhas.length ? 1 : 0);
