// Executa só a seção UGC (0 custo, 0 chamadas pagas): node tests/ugc.cjs
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0;
const section = (t) => console.log("\n" + t);
const ok = (name, cond, info) => { if (cond) { pass++; console.log("  ✔ " + name); } else { fail++; console.log("  ✘ " + name + (info ? " — " + info : "")); } };
eval(fs.readFileSync(path.join(__dirname, "ugc.inc.js"), "utf8"));
console.log("\n" + pass + " ok / " + fail + " falhas"); process.exit(fail ? 1 : 0);
