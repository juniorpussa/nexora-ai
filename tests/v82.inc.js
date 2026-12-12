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
