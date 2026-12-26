#!/usr/bin/env node
/* v9.3.1 — gate duro da narração UGC (index.html: nxUgcGate/nxUgcRegen/nxUgcSafe) com o diretor REAL, sem chamadas pagas.  node tests/narration-gate.cjs */
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."); let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + JSON.stringify(i) : "")); } };
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").replace(/\r\n/g, "\n");
const a = html.indexOf("const NX_GATE_EXTRA = "), b = html.indexOf("window.nxUgcSafe = function"), e = html.indexOf("};", b) + 2;
if (a < 0 || b < 0) { console.log("trecho do gate não encontrado"); process.exit(1); }
const window = { NX_DIRECTOR: require(path.join(ROOT, "nexora-director.js")), NX_VOICE_PACE: require(path.join(ROOT, "nexora-voice-pace.js")) };
new Function("window", html.slice(a, e))(window);
const D = window.NX_DIRECTOR, P = "Creatina Hardcore Integralmédica 300g";
const bad = ["Com 300 g de creatina pura, é só tomar.", "Conheça a Creatina Hardcore e muito mais.", "Embalagem com detalhes gráficos em alto relevo.", "Há informações como tabela nutricional e composição.", "Com a inscrição no rótulo, são 60 porções por pote.", "Cada pote traz 300 gramas de creatina."];
ok("bloqueia 6 textos de rótulo/ficha/gramagem/visual", bad.every((t) => !window.nxUgcGate(t, P, 0).ok), bad.map((t) => window.nxUgcGate(t, P, 0).ok));
let all = true, lens = [], seeds = 0;
for (const prod of [P, "Fone Bluetooth Pro", "Calça Jeans Masculina Slim Azul", "Vela Aromática", "Tênis de Corrida"]) for (let i = 0; i < 40; i++) { window.__nxVariationSeed = "t" + i; const s = window.nxUgcSafe(bad[i % bad.length] + " " + bad[(i + 1) % bad.length], prod, 10, { title: prod, description: "300 g, tabela nutricional, embalagem com detalhes gráficos" }); const g = window.nxUgcGate(s, prod, 10); seeds++; lens.push(s.length); if (!g.ok) { all = false; console.log(prod, i, g.why, s); } }
ok("textos ruins são regenerados antes de exibir: " + seeds + " casos, todos aprovados no gate (10 s)", all);
ok("faixa 10 s: todos entre 210 e 230 caracteres", lens.every((n) => n >= 210 && n <= 230), [Math.min(...lens), Math.max(...lens)]);
ok("sem saudação na abertura", [P, "Fone Bluetooth Pro"].every((p) => { const s = window.nxUgcRegen(p, 10, { title: p }); return !/^(oi|ol[áa]|e a[íi]|fala)\b/i.test(s) && s.length > 0; }));
console.log("\n" + pass + " ok / " + fail + " falhas"); process.exit(fail ? 1 : 0);
