"use strict";
// Todos os arquivos são gerados/analisados localmente, sem rede ou APIs.
const cp = require("child_process"), fs = require("fs"), os = require("os"), path = require("path"), assert = require("node:assert/strict");
const { auditFreeze, parseFreezeOutput } = require("../tools/lib-freeze.cjs");
const root = path.resolve(__dirname, ".."), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nx-freeze-"));
let pass = 0, fail = 0;
function test(name, fn) { try { fn(); pass++; console.log("✔ " + name); } catch (e) { fail++; console.error("✘ " + name + ": " + e.message); } }
function clip(name, filter, frames = 120) {
  const file = path.join(tmp, name + ".mp4");
  const a = ["-v","error","-y","-f","lavfi","-i","testsrc2=s=270x480:r=30:d=4"];
  if (filter) a.push("-vf", filter);
  const r = cp.spawnSync("ffmpeg", [...a,"-frames:v",String(frames),"-r","30","-c:v","libx264","-pix_fmt","yuv420p","-preset","veryfast",file], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return file;
}
function checked(file, frames) { const r = auditFreeze(file); assert(r.verificado, JSON.stringify(r)); assert.equal(r.quadros, frames); return r; }
try {
  const moving = clip("moving", null);
  const tail = clip("tail","trim=end_frame=66,tpad=stop_mode=clone:stop=54,setpts=N/(30*TB)");
  const short = clip("short","trim=end_frame=114,tpad=stop_mode=clone:stop=6,setpts=N/(30*TB)");
  const middle = clip("middle","select='not(between(n,30,59))',setpts=PTS-STARTPTS,fps=30");
  const late = clip("late","select='not(between(n,72,99))',setpts=PTS-STARTPTS,fps=30");
  test("movimento contínuo: 120 quadros e nenhum congelamento", () => assert.equal(checked(moving,120).intervalos.length,0));
  test("congelamento terminal real: sem freeze_end e duração >1,5s", () => { const r=checked(tail,120); assert(r.congelamentoFinal); assert.equal(r.intervalos.length,1); assert(r.intervalos[0].ateUltimoQuadro && r.intervalos[0].duracaoS > 1.5); });
  test("pausa de ~0,2s não bloqueia abaixo de 0,4s", () => assert.equal(checked(short,120).intervalos.length,0));
  test("congelamento interno com retomada: intervalo fechado", () => { const r=checked(middle,120); assert.equal(r.intervalos.length,1); assert(!r.intervalos[0].ateUltimoQuadro && !r.congelamentoFinal); });
  test("congelamento que invade os 1,6s finais mesmo com retomada", () => { const r=checked(late,120); assert(r.congelamentoFinal && !r.intervalos[0].ateUltimoQuadro); });
  test("arquivo inválido não libera", () => { const f=path.join(tmp,"bad.mp4"); fs.writeFileSync(f,"not a video"); assert.equal(auditFreeze(f).verificado,false); });
  test("falha do FFmpeg não libera", () => assert.equal(auditFreeze(moving,()=>({status:1,stderr:"error"})).verificado,false));
  test("saída ausente/incompleta não libera mesmo com código 0", () => assert.equal(auditFreeze(moving,()=>({status:0,stdout:"frame=120\nout_time_us=3900000"})).verificado,false));
  test("metadados malformados/sem início não liberam", () => assert.throws(()=>parseFreezeOutput("lavfi.freezedetect.freeze_end=3\nframe=120\nout_time_us=3900000\nprogress=end")));
  test("dois intervalos independentes (um terminal) preservam ambos", () => { const r=parseFreezeOutput("lavfi.freezedetect.freeze_start=0.1\nlavfi.freezedetect.freeze_duration=0.9\nlavfi.freezedetect.freeze_end=1\nlavfi.freezedetect.freeze_start=2\nframe=120\nout_time_us=3966667\nprogress=end"); assert.equal(r.intervalos.length,2); assert(r.intervalos[1].ateUltimoQuadro); });
  test("auditoria geral identifica congelamento terminal e bloqueia", () => { const p=cp.spawnSync(process.execPath,[path.join(root,"tools/audit-mp4.cjs"),tail,"--json"],{encoding:"utf8"}); const j=JSON.parse(p.stdout); assert.equal(p.status,1); assert(j.criticos.includes("sem_congelamento_>0,4s")); assert(j.congelamentos.intervalos[0].ateUltimoQuadro); });
  for (let i=1;i<=5;i++) test("demo existente "+i+" sem congelamento detectado",()=>{const a=auditFreeze(path.join(root,"showcase","demo-"+i+".mp4")); assert(a.verificado,JSON.stringify(a)); assert.equal(a.intervalos.length,0,JSON.stringify(a));});
} finally { fs.rmSync(tmp,{recursive:true,force:true}); }
console.log(pass+" passaram • "+fail+" falharam");
process.exitCode = fail ? 1 : 0;
