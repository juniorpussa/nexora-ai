/* v8.4.2 — autoteste do analisador de áudio com sinais SINTÉTICOS (ffmpeg lavfi): prova que ele detecta saturação, whoosh ausente, fim abrupto, lacuna na fala e ducking. Sem API paga. */
const cp = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), AA = require('../tools/audit-audio.cjs');
let pass = 0, fail = 0; const ok = (n, c, i) => { if (c) { pass++; console.log('  ✔ ' + n); } else { fail++; console.log('  ✘ ' + n + (i ? ' — ' + JSON.stringify(i) : '')); } };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nxaud-')), mk = (name, expr, d) => { const f = path.join(dir, name + '.wav'); cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', expr, '-t', String(d), '-ac', '2', f]); return f; };
const gen = (name, lav, d) => AA.decode(mk(name, lav, d));
// 1) saturação
const sat = AA.analyze(gen('sat', 'sine=f=440:d=3,volume=12', 3), {}); 
ok('saturação detectada (sinal estourado)', !sat.checks.find((c) => c.id === 'sem_saturacao').ok, sat);
const clean = AA.analyze(gen('clean', 'sine=f=440:d=3,volume=0.3', 3), { permitirFimAlto: true });
ok('sinal limpo não é acusado de saturação', clean.checks.find((c) => c.id === 'sem_saturacao').ok, clean);
// 2) whoosh: ruído filtrado curto nos cortes vs silêncio
const wsh = path.join(dir, 'wsh.wav'); cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anoisesrc=d=4:c=white:a=0.02', '-f', 'lavfi', '-i', 'anoisesrc=d=0.25:c=white:a=0.8,highpass=f=3000,afade=t=in:d=0.2,adelay=1000|1000', '-f', 'lavfi', '-i', 'anoisesrc=d=0.25:c=white:a=0.8,highpass=f=3000,afade=t=in:d=0.2,adelay=2500|2500', '-filter_complex', '[0][1][2]amix=inputs=3:normalize=0,alimiter=limit=0.9', '-t', '4', '-ac', '2', wsh]);
const wr = AA.analyze(AA.decode(wsh), { cortes: [{ t: 1.2, kind: 'rapido' }, { t: 2.7, kind: 'rapido' }], toleranciaQuadros: 2, permitirFimAlto: true });
ok('whooshes presentes e intensos nos 2 cortes (≥ +6 dB)', wr.checks.find((c) => c.id === 'whoosh_presente_e_intenso').ok, wr.whooshes);
const wr2 = AA.analyze(AA.decode(wsh), { cortes: [{ t: 3.4, kind: 'rapido' }, { t: 0.4, kind: 'rapido' }], permitirFimAlto: true });
ok('cortes SEM whoosh são reprovados (whoosh ausente)', !wr2.checks.find((c) => c.id === 'whoosh_presente_e_intenso').ok, wr2.whooshes);
// 3) fim abrupto
const abrupt = AA.analyze(gen('abrupt', 'sine=f=300:d=3,volume=0.3', 3), {});
ok('fim abrupto (sem queda) é reprovado', !abrupt.checks.find((c) => c.id === 'encerramento_sem_corte_seco').ok, abrupt.checks);
const fade = AA.analyze(AA.decode(mk('fade', 'sine=f=300:d=3,volume=0.3,afade=t=out:st=2.4:d=0.6', 3)), {});
ok('fim com decaimento natural é aprovado', fade.checks.find((c) => c.id === 'encerramento_sem_corte_seco').ok, fade.checks);
// 4) fala: lacuna longa e término tardio
const sp = (gap) => { const f = path.join(dir, 'sp' + gap + '.wav'); const A = gap ? 'sine=f=800:d=1.2,volume=0.3[a];sine=f=800:d=1.2,volume=0.3[b];anullsrc=d=' + gap + '[g];[a][g][b]concat=n=3:v=0:a=1' : 'sine=f=800:d=2.4,volume=0.3'; cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=d=0.1', '-filter_complex', A, '-ar', '48000', '-ac', '2', f]); return f; };
const s0 = AA.analyze(AA.decode(sp(0)), { voz: { inicio: 0.1, fim: 2.3 }, permitirFimAlto: true });
ok('fala contínua: sem lacuna e audível', s0.checks.find((c) => c.id === 'sem_lacuna_na_fala').ok && s0.checks.find((c) => c.id === 'locucao_audivel').ok, s0.checks);
const s1 = AA.analyze(AA.decode(sp(1.0)), { voz: { inicio: 0.1, fim: 3.3 }, permitirFimAlto: true });
ok('pausa de 1 s dentro da fala (palavra cortada/lacuna) é reprovada', !s1.checks.find((c) => c.id === 'sem_lacuna_na_fala').ok, s1.checks);
const s2 = AA.analyze(AA.decode(sp(0)), { voz: { inicio: 0.1, fim: 2.38 }, permitirFimAlto: true });
ok('fala que vai até o último instante (CTA cortado) é reprovada', !s2.checks.find((c) => c.id === 'fala_termina_antes_do_fim').ok, s2.checks);
// 5) ducking: grave forte antes da voz e reduzido durante
const duck = path.join(dir, 'duck.wav'); cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=80:d=4,volume=0.5', '-f', 'lavfi', '-i', 'sine=f=900:d=4,volume=0.25', '-filter_complex', '[0]volume=0.2:enable=between(t\\,1\\,3)[m];[m][1]amix=inputs=2:normalize=0', '-ac', '2', duck]);
const d1 = AA.analyze(AA.decode(duck), { voz: { inicio: 1, fim: 3 }, permitirFimAlto: true });
ok('trilha reduzida durante a voz (ducking) é reconhecida', d1.checks.find((c) => c.id === 'trilha_reduzida_na_voz').ok, d1.checks);
const nod = path.join(dir, 'nod.wav'); cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=80:d=4,volume=0.2', '-f', 'lavfi', '-i', 'sine=f=900:d=4,volume=0.25', '-filter_complex', '[0]volume=4:enable=between(t\\,1\\,3)[m];[m][1]amix=inputs=2:normalize=0', '-ac', '2', nod]);
const d2 = AA.analyze(AA.decode(nod), { voz: { inicio: 1, fim: 3 }, permitirFimAlto: true });
ok('trilha MAIS ALTA durante a voz (sem ducking) é reprovada', !d2.checks.find((c) => c.id === 'trilha_reduzida_na_voz').ok, d2.checks);
console.log('\n' + pass + ' passaram • ' + fail + ' falharam'); process.exit(fail ? 1 : 0);
