// NEXORA CINEMATIC CORE V1.0 — testes de integridade e regressão (offline, sem chamadas pagas).
// Uso: node nexora-cinematic-core/test-integridade.cjs
// Falha (código 1) se qualquer arquivo protegido mudar, se a referência aprovada mudar ou se o prompt gerado divergir do golden.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");

const CORE = __dirname;
const REPO = path.resolve(CORE, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(CORE, "MANIFEST.json"), "utf8"));
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail: detail || "" }); };
const sha256 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

// 1) Cada arquivo listado no manifesto existe e tem o SHA-256 registrado
for (const f of manifest.arquivos) {
  const abs = path.join(CORE, f.path);
  if (!fs.existsSync(abs)) { check("existe: " + f.path, false, "ausente"); continue; }
  const h = sha256(abs);
  check("sha256: " + f.path, h === f.sha256, h === f.sha256 ? "" : "esperado " + f.sha256.slice(0, 16) + ", obtido " + h.slice(0, 16));
}

// 2) Nenhum arquivo novo foi acrescentado ao núcleo sem registro
const registrados = new Set(manifest.arquivos.map((f) => f.path).concat(["MANIFEST.json", "README.md", "test-integridade.cjs", ".gitattributes"]));
const walk = (dir, base) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(path.join(dir, d.name), base) : [path.relative(base, path.join(dir, d.name)).split(path.sep).join("/")]);
const presentes = walk(CORE, CORE);
const extras = presentes.filter((p) => !registrados.has(p));
check("nenhum arquivo não registrado no núcleo", extras.length === 0, extras.join(", "));

// 3) Blob do Git dos motores e do servidor = commit de origem (quando o repositório está disponível)
for (const f of manifest.arquivos.filter((x) => x.blobEsperado)) {
  let blob = null;
  try { blob = cp.execFileSync("git", ["hash-object", path.join(CORE, f.path)], { cwd: REPO, encoding: "utf8" }).trim(); } catch (_) { blob = null; }
  if (blob === null) { check("blob Git (git indisponível): " + f.path, true, "não verificado"); continue; }
  check("blob Git = commit de origem: " + f.path, blob === f.blobEsperado, blob === f.blobEsperado ? f.blobEsperado.slice(0, 7) : "obtido " + blob.slice(0, 7));
}

// 4) Motores carregam e expõem a superfície esperada (50 comandos e catálogo de cenas)
const engines = { v7: require(path.join(CORE, "v7", "studio-engine.js")), v8: require(path.join(CORE, "v8", "studio-engine.js")) };
for (const v of ["v7", "v8"]) {
  const src = fs.readFileSync(path.join(CORE, v, "studio-engine.js"), "utf8");
  const bloco = src.slice(src.indexOf("var CINE_COMMANDS = ["), src.indexOf("var CINE_IDS"));
  const n = (bloco.match(/\bid:\s*"/g) || []).length;
  check(v + ": 50 comandos cinematográficos", n === 50, "encontrados " + n);
  const E = engines[v];
  check(v + ": catálogo de cenas e posições exposto", typeof E.pickPhotoScene === "function" && typeof E.photoSceneById === "function" && typeof E.photoPoseById === "function");
  check(v + ": gerador de prompt exposto", typeof E.adPlatePrompt === "function");
}

// 5) Regressão: prompts gerados = golden aprovado (byte a byte)
const CASES = [
  { file: "v7-perfume-1.txt", ver: "v7", b: { fmt: "9:16", style: "solido", directionIds: [], commandIds: ["ChiaroscuroGlow","LiquidGlassReflection","SpecularHighlights","EditorialStillLife","HyperContrastWarmGlow"], sceneId: "titanio-escovado", poseId: "frontal-centrado", paletteSeed: 0, niche: "perfume", audience: "", platform: "TikTok", human: "none" } },
  { file: "v7-relogio-1.txt", ver: "v7", b: { fmt: "9:16", style: "solido", directionIds: [], commandIds: ["SpecularHighlights","BrushedTitaniumFinish","100mmMacroCinematic","UltraSharpFocusStacking","DarkModeHighContrast"], sceneId: "titanio-escovado", poseId: "frontal-centrado", paletteSeed: 0, niche: "relógio masculino", audience: "", platform: "TikTok", human: "none" } },
  { file: "v8-biquini-1.txt", ver: "v8", b: { fmt: "9:16", style: "solido", directionIds: [], commandIds: ["GoldenHourRimLight","AtmosphericDepthOfField","LifestyleAspirational","CommercialCampaignVogue"], sceneId: "praia-por-do-sol", poseId: "vestido-em-uso", paletteSeed: 0, niche: "moda praia biquíni", audience: "", platform: "TikTok", human: "adult" } },
  { file: "v8-biquini-3-manual.txt", ver: "v8", b: { fmt: "9:16", style: "solido", directionIds: [], commandIds: ["SubtleBacklitMist","LifestyleAspirational","TiltShiftAesthetic","SymmetricalComposition","UGCAuthenticLux"], sceneId: "veludo-noturno", poseId: "topo-30-graus", paletteSeed: 2, niche: "moda praia biquíni", audience: "", platform: "TikTok", human: "adult" } },
];
for (const c of CASES) {
  const E = engines[c.ver];
  const b = { ...c.b, commandIds: E.cleanCommandIds(c.b.commandIds) };
  const gerado = E.adPlatePrompt(b);
  const golden = fs.readFileSync(path.join(CORE, "golden", c.file), "utf8");
  check("regressão de prompt " + c.ver + ": " + c.file, gerado === golden, gerado === golden ? "" : "prompt diverge do golden");
}

// 6) Mesmo input ⇒ mesmo prompt entre V7 e V8 (o gerador de prompt é o mesmo no que foi aprovado)
{
  const b = { fmt: "9:16", style: "solido", directionIds: [], commandIds: engines.v7.cleanCommandIds(["ChiaroscuroGlow","LiquidGlassReflection","SpecularHighlights","EditorialStillLife","HyperContrastWarmGlow"]), sceneId: "titanio-escovado", poseId: "frontal-centrado", paletteSeed: 0, niche: "perfume", audience: "", platform: "TikTok", human: "none" };
  check("V7 e V8 geram o mesmo prompt para o mesmo input V7", engines.v7.adPlatePrompt(b) === engines.v8.adPlatePrompt(b));
}

// 7) Referências aprovadas: 9 finais V7/V8 presentes e inalteradas (SHA-256 no manifesto)
const refs = manifest.arquivos.filter((f) => /^references\/v[78]\//.test(f.path));
check("9 referências aprovadas registradas (V7/V8)", refs.length === 9, "registradas " + refs.length);
const rej = manifest.arquivos.filter((f) => f.path.startsWith("references/hibrido-reprovado/"));
check("2 referências híbridas reprovadas isoladas", rej.length === 2, "registradas " + rej.length);

// 8) Motor híbrido reprovado NÃO faz parte do núcleo (isolamento)
const nucleoTexto = ["v7/studio-engine.js", "v8/studio-engine.js", "v8/functions/api/creative-studio.js"].map((p) => fs.readFileSync(path.join(CORE, p), "utf8")).join("\n");
check("núcleo sem código híbrido (hybridSlot/hybridComposition ausentes)", !/hybridSlot|hybridComposition|plateOnly/.test(nucleoTexto));

// Relatório
let falhas = 0;
for (const r of results) { if (!r.ok) falhas++; console.log((r.ok ? "PASS " : "FAIL ") + r.name + (r.detail ? "  [" + r.detail + "]" : "")); }
console.log("\nNÚCLEO V1.0: " + (results.length - falhas) + " aprovados, " + falhas + " reprovados");
process.exit(falhas ? 1 : 0);
