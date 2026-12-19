#!/usr/bin/env node
/* V9.0 — validação ÚNICA pré-deploy: node --check (todos os JS + scripts inline do HTML) e suítes. Qualquer falha ⇒ exit 1 (bloqueia o deploy). Sem chamadas pagas. */
const fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
const ROOT = path.resolve(__dirname, ".."); let bad = 0;
const run = (name, args) => { const t0 = Date.now(); console.log("▶ " + name); const r = cp.spawnSync(process.execPath, args, { cwd: ROOT, stdio: "inherit" }); const ko = r.status !== 0; if (ko) bad++; console.log((ko ? "✘ " : "✔ ") + name + " • código " + r.status + " • " + ((Date.now() - t0) / 1000).toFixed(1) + " s\n"); };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name === "node_modules" || e.name === ".git" ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
walk(ROOT).filter((f) => /\.(js|cjs|mjs)$/.test(f) && !/__nx_tmp_/.test(f)).forEach((f) => { const r = cp.spawnSync(process.execPath, ["--check", f], { encoding: "utf8" }); if (r.status !== 0) { bad++; console.log("✘ sintaxe " + path.relative(ROOT, f) + "\n" + r.stderr.split("\n").slice(0, 4).join("\n")); } });
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g; let m, i = 0;
while ((m = re.exec(html))) { i++; if (/type=["']application\/(ld\+)?json/.test(m[0])) continue; const t = path.join(os.tmpdir(), "nx_inline_" + i + ".js"); fs.writeFileSync(t, m[1]); const r = cp.spawnSync(process.execPath, ["--check", t], { encoding: "utf8" }); if (r.status !== 0) { bad++; console.log("✘ script inline #" + i + "\n" + r.stderr.split("\n").slice(0, 4).join("\n")); } }
console.log("✔ node --check concluído");
[["run.js"], ["browser.cjs"], ["integration-plan.cjs"], ["regress-v901.cjs"], ["regress-v100-hand.cjs"], ["e2e-recovery.cjs"], ["e2e-resume.cjs"], ["e2e-script.cjs"], ["e2e-finalize.cjs"], ["audio-selftest.cjs"], ["ugc.cjs"], ["narration-gate.cjs"], ["ugc-server.cjs"], ["ugc-client.cjs"]].forEach((a) => run("tests/" + a[0], ["tests/" + a[0]]));
/* módulos isolados do vídeo oculto: motor visual, narração/legendas (legacy + TikTok Shop) e motor AIDA — raiz do repositório */
["test-hidden-prompt.js", "test-hidden-narration.js", "test-hidden-aida.js", "test-hidden-p10.js"].forEach((f) => run(f, [f]));
["studio.cjs", "studio-browser.cjs", "creative-intelligence.cjs", "creative-intelligence-auth.cjs"].forEach((f) => run("tests/" + f, ["tests/" + f])); /* Creative Studio V1.0: motor, rota (fetch simulado) e interface (API simulada) — sem chamadas pagas */
console.log(bad ? "\nBLOQUEADO: " + bad + " falha(s) crítica(s). NÃO fazer deploy." : "\nPRÉ-DEPLOY OK (checks automáticos; não substitui avaliação audiovisual humana).");
process.exit(bad ? 1 : 0);

