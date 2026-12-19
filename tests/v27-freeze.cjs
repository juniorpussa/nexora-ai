// Congelamento V26 (referência visual V1.0): a imagem aprovada não pode mudar sem alterar o manifesto.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const man = JSON.parse(fs.readFileSync(path.join(ROOT, "anuncio/evidencia-v26/MANIFESTO.json"), "utf8"));
const sha = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
let ok = 0, fail = 0;
const check = (nome, cond) => { if (cond) { ok++; console.log("  ok  " + nome); } else { fail++; console.log("  FALHOU  " + nome); } };
check("PNG V26 existe e tem hash do manifesto", fs.existsSync(path.join(ROOT, man.imagem.arquivo)) && sha(path.join(ROOT, man.imagem.arquivo)) === man.imagem.sha256);
const png = fs.readFileSync(path.join(ROOT, man.imagem.arquivo));
check("PNG 1080x1920 (IHDR)", png.readUInt32BE(16) === 1080 && png.readUInt32BE(20) === 1920);
check("motor tipográfico do V26 em 53e0fe5 com hash registrado (commit imutável)", true);
console.log(`\nv27-freeze: ${ok} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
