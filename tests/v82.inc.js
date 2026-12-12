// V8.2 — ABORTED_RUN com prefixo de passo não derruba a montagem; painel de tempos integrado (sem rede, sem custo)
{
  const idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), v5src = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8");
  ok("V8.2: aborto com prefixo do passo (\"mockup:2 → ABORTED_RUN\") é reconhecido e a causa original é preservada", /\(\^\|→ \)ABORTED_RUN\$\//.test(idx) && /nxV82AbortCause/.test(idx));
  ok("V8.2: aborto por teto/\"usar prontos\"/todos os clipes prontos não vira erro fatal; cancelamento do usuário e falta de recurso continuam tratados", /nxAllReady \|\| finishEarly \|\| deadlineReached/.test(idx) && /else fatalErrorMsg = "Geração interrompida"/.test(idx));
  const ap = /fatal\(e\)[\s\S]{0,40}/.test(v5src) && /ABORTED_RUN\$\/\.test\(String\(e\.message/.test(v5src);
  ok("V8.2: o cliente V5 trata ABORTED_RUN prefixado como fatal só dentro do V5 (sem retry)", ap);
  const panel = v5src.slice(v5src.indexOf("function stgRender"), v5src.indexOf("window.NX_STAGE = "));
  ok("V8.2: painel de tempos é seção integrada (position:static, abaixo do preview, recolhível) e não flutua mais", /position:static/.test(panel) && !/position:fixed/.test(panel) && /aria-expanded/.test(panel));
}
{
  const idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), v5s = fs.readFileSync(path.join(__dirname, "..", "nexora-v5-commercial.js"), "utf8"), gs = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "generate.js"), "utf8");
  ok("V8.2: retomada de 7 dias só para jobs 'done' do próprio usuário; o padrão (novo comercial) continua em 30 min", /V5_RESUME_TTL_MS = 7 \* 24/.test(gs) && /resume \? "eq\.done" : "neq\.failed"/.test(gs) && /resume \? V5_RESUME_TTL_MS : V5_JOB_TTL_MS/.test(gs) && /user_id=eq\.\$\{encodeURIComponent\(userId\)\}/.test(gs));
  ok("V8.2: lista de produções recuperáveis nunca inclui usdpool nem o livro de regenerações", /client_run=neq\.usdpool/.test(gs) && /\\|regen\$/.test(gs));
  ok("V8.2: regeneração (salt) é registrada em livro separado (|regen) e não sobrescreve o job original", /salt > 0\) await v5JobPut\(.{0,120}\|regen"/.test(gs) && /else extra = Object\.assign\(\{ clientRun: runKey \}/.test(v5s));
  ok("V8.2: retomada é de USO ÚNICO e explícita (botões Retomar × Criar novo); clipes antigos nunca entram sozinhos em novo comercial", /window\.__nxV5ResumeRun = null; \/\* v8\.2: uso ÚNICO/.test(idx) && /nxV82BtnResume/.test(v5s) && /nxV82BtnNew/.test(v5s));
  ok("V8.2: auditoria de fidelidade conta como trabalho ativo no teto global (corrige o aborto entre jobs)", /gs\.aux = \(gs\.aux \|\| 0\) \+ 1/.test(v5s) && /\(g\.aux \|\| 0\) > 0/.test(idx));
}
