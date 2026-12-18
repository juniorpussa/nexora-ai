// BISQUÍNI V8 — 3 gerações reais AUTORIZADAS (2 Automático IA + 1 Manual Profissional com 5 comandos).
// Teto adicional total: US$ 0,12. Sequencial. SEM repetição automática: qualquer falha para o lote.
// Pré-condição: STUDIO_USD_BUDGET do Preview ≥ 2,00 (o script confere com a ação quote, gratuita, antes de qualquer envio).
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const E = require("../v8/studio-engine.js");
const BASE = "https://v14-homologacao.nexora-ai-czd.pages.dev/api/cinematic-core/v8";
const DIR = "C:/Users/JoséP/studio-homolog/geracao";
const FILE = "C:/Users/JoséP/Downloads/PRODUTOS TESTE NEXORA/istockphoto-178973016-612x612.jpg";
const CEILING_TOTAL = 0.12, MIN_CAP = 2.0;
const token = JSON.parse(fs.readFileSync("C:/Users/JoséP/studio-homolog/session.json", "utf8")).access_token;
const dataUrl = "data:image/jpeg;base64," + fs.readFileSync(FILE).toString("base64");
const rnd = () => crypto.randomBytes(12).toString("hex");
const runId = "run" + rnd();
const H = { "content-type": "application/json", authorization: "Bearer " + token, "x-nx-intent": "user" };
const PRODUCT = { productName: "Biquíni rosa de duas peças", benefits: ["Duas peças rosa", "Modelo triangular"], niche: "moda praia biquíni", people: true };

const SHOTS = [
  { id: "biquini-1", mode: "auto", sceneId: "praia-por-do-sol", poseId: "vestido-em-uso" },
  { id: "biquini-2", mode: "auto", sceneId: "rooftop-cidade", poseId: "interacao-caminhando" },
  { id: "biquini-3", mode: "manual", sceneId: "veludo-noturno", poseId: "topo-30-graus",
    manual: ["SubtleBacklitMist", "LifestyleAspirational", "TiltShiftAesthetic", "SymmetricalComposition", "UGCAuthenticLux"] },
];

async function quote() {
  const r = await fetch(BASE, { method: "POST", headers: H, body: JSON.stringify({ action: "quote", formats: ["9:16"], engine: "openai", runId }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.budget) throw new Error("quote falhou HTTP " + r.status + " " + (j.code || ""));
  return j.budget;
}

(async () => {
  // 1) conferências locais (sem custo)
  for (const s of SHOTS) {
    if (!E.photoSceneById(s.sceneId) || !E.photoPoseById(s.poseId)) throw new Error("catálogo inválido: " + s.id);
    if (s.mode === "manual" && (E.cleanCommandIds(s.manual).length !== 5 || E.commandConflicts(s.manual).length)) throw new Error("manual com conflito: " + s.id);
  }
  const used = [];
  for (const s of SHOTS) {
    const rep = E.photoRepeatIssue(used, E.photoSceneById(s.sceneId), E.photoPoseById(s.poseId));
    if (rep) throw new Error("repetição planejada em " + s.id + ": " + rep);
    used.push({ sceneId: s.sceneId, poseId: s.poseId });
  }
  // 2) limite no servidor (gratuito) — só segue se o proprietário já ajustou STUDIO_USD_BUDGET
  const b0 = await quote();
  console.log("LIMITE ANTES:", JSON.stringify(b0));
  if (!(b0.capUsd >= MIN_CAP)) { console.log("PARADO: STUDIO_USD_BUDGET do Preview ainda é " + b0.capUsd + " (precisa ≥ " + MIN_CAP + "). Nada foi enviado."); return; }

  // retomada: passos já gerados com sucesso NÃO são reenviados (custo e histórico reaproveitados do log)
  const prevPath = path.join(DIR, "log-v8-biquini.json");
  const prev = fs.existsSync(prevPath) ? JSON.parse(fs.readFileSync(prevPath, "utf8")) : [];
  const log = []; const hist = []; let commandsHist = []; let charged = 0;
  for (const s of SHOTS) {
    const done = prev.find((x) => x.id === s.id && x.ok);
    if (done) { log.push(done); hist.push({ sceneId: s.sceneId, poseId: s.poseId }); commandsHist.push(done.comandos); charged += Number(done.charged) || 0; console.log("JÁ GERADO (não reenviado): " + s.id + " US$ " + done.charged); continue; }
    const cmd = s.mode === "manual" ? s.manual : E.autoCommandIds(PRODUCT.niche, commandsHist.map((c) => ({ commandIds: c })));
    if (s.mode === "auto" && E.cleanCommandIds(cmd).length !== cmd.length) throw new Error("auto com conflito: " + s.id);
    const body = {
      action: "ad", stepKey: "ads" + rnd(), runId, fmt: "9:16", style: "solido", paletteSeed: hist.length,
      directionIds: [], commandIds: cmd, niche: PRODUCT.niche, audience: "", platform: "TikTok",
      human: "adult", sceneId: s.sceneId, poseId: s.poseId, history: hist.slice(),
      refDataUrl: dataUrl, productName: PRODUCT.productName, benefits: PRODUCT.benefits, ctaType: "link_bio", ctaText: "Clique no link da bio",
    };
    const t0 = Date.now();
    const r = await fetch(BASE, { method: "POST", headers: H, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    const entry = { id: s.id, modo: s.mode, cenario: s.sceneId, pose: s.poseId, comandos: cmd, http: r.status, ok: !!j.ok, code: j.code || null, charged: j.charged ?? null, sec: Math.round((Date.now() - t0) / 1000) };
    if (j.imageDataUrl) { const f = "real-v8-" + s.id + ".png"; fs.writeFileSync(path.join(DIR, f), Buffer.from(j.imageDataUrl.split(",")[1], "base64")); entry.arquivo = f; }
    log.push(entry); console.log(JSON.stringify(entry));
    if (!j.ok) { console.log("PARADO em " + s.id + " — sem repetição automática."); break; }
    charged += Number(j.charged) || 0;
    hist.push({ sceneId: s.sceneId, poseId: s.poseId }); commandsHist.push(cmd);
    if (charged > CEILING_TOTAL + 1e-9) { console.log("PARADO: custo cobrado US$ " + charged.toFixed(4) + " ultrapassou o teto de US$ 0,12."); break; }
  }
  fs.writeFileSync(path.join(DIR, "log-v8-biquini.json"), JSON.stringify(log, null, 1));
  const b1 = await quote();
  console.log("FIM: " + log.filter((x) => x.ok).length + " imagens; cobrado US$ " + charged.toFixed(4) + " (teto US$ " + CEILING_TOTAL + "); limite após: " + JSON.stringify(b1));
})().catch((e) => { console.log("ERRO: " + e.message); process.exit(1); });
