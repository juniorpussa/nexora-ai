// HOMOLOGAÇÃO V7 AUTORIZADA: 9 gerações reais (3 produtos × 3 cenários/posições distintos). Sequencial, sem repetição automática.
// Teto autorizado: US$ 0,40. O servidor reserva antes do envio e recusa repetição de cenário/posição (409) antes da cobrança.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const E = require("../v7/studio-engine.js");
const BASE = "https://v14-homologacao.nexora-ai-czd.pages.dev/api/cinematic-core/v7";
const DIR = "C:/Users/JoséP/studio-homolog/geracao";
const PHOTOS = "C:/Users/JoséP/Downloads/PRODUTOS TESTE NEXORA";
const token = JSON.parse(fs.readFileSync("C:/Users/JoséP/studio-homolog/session.json", "utf8")).access_token;
const dataUrl = (file) => "data:image/" + (file.endsWith(".png") ? "png" : "jpeg") + ";base64," + fs.readFileSync(file).toString("base64");
const rnd = () => crypto.randomBytes(12).toString("hex");
const PRODUCTS = [
  { key: "relogio", file: PHOTOS + "/images (6).jpg", niche: "relógio masculino", people: false, productName: "Relógio NAVIFORCE preto", benefits: ["Aço inoxidável preto", "Cronógrafo esportivo"],
    commandIds: ["SpecularHighlights", "BrushedTitaniumFinish", "100mmMacroCinematic", "UltraSharpFocusStacking", "DarkModeHighContrast"] },
  { key: "perfume", file: DIR + "/perfume-limpo.png", niche: "perfume", people: false, productName: "Perfume de vidro azul", benefits: ["Frasco de vidro azul", "Tampa de cristal dourada"],
    commandIds: ["ChiaroscuroGlow", "LiquidGlassReflection", "SpecularHighlights", "EditorialStillLife", "HyperContrastWarmGlow"] },
  { key: "biquini", file: PHOTOS + "/istockphoto-178973016-612x612.jpg", niche: "moda praia biquíni", people: true, productName: "Biquíni rosa de duas peças", benefits: ["Duas peças rosa", "Modelo triangular"],
    commandIds: ["GoldenHourRimLight", "LifestyleAspirational", "AtmosphericDepthOfField", "CommercialCampaignVogue"] },
];
(async () => {
  const log = [];
  let stop = false;
  for (const P of PRODUCTS) {
    if (stop) break;
    const history = [];
    for (let k = 0; k < 3 && !stop; k++) {
      const pick = E.pickPhotoScene({ history, seed: k, people: P.people, niche: P.niche });
      if (pick.blocked) { log.push({ id: P.key + "-" + (k + 1), bloqueado: pick.reason }); stop = true; break; }
      const body = {
        action: "ad", stepKey: "ads" + rnd(), runId: "run" + rnd(), fmt: "9:16", style: "solido", paletteSeed: k,
        directionIds: [], commandIds: P.commandIds, niche: P.niche, audience: "", platform: "TikTok",
        human: P.people ? "adult" : "none", sceneId: pick.scene.id, poseId: pick.pose.id, history: history.map((h) => ({ sceneId: h.sceneId, poseId: h.poseId })),
        refDataUrl: dataUrl(P.file), productName: P.productName, benefits: P.benefits, ctaType: "link_bio", ctaText: "Clique no link da bio",
      };
      const t0 = Date.now();
      const r = await fetch(BASE, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + token, "x-nx-intent": "user" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      const id = P.key + "-" + (k + 1);
      const entry = { id, cenario: pick.scene.id, posicao: pick.pose.id, http: r.status, ok: !!j.ok, code: j.code || null, charged: j.charged ?? null, chargedKind: j.chargedKind || null, sec: Math.round((Date.now() - t0) / 1000) };
      if (j.imageDataUrl) { const f = "real-v7-" + id + ".png"; fs.writeFileSync(path.join(DIR, f), Buffer.from(j.imageDataUrl.split(",")[1], "base64")); entry.arquivo = f; }
      log.push(entry); console.log(JSON.stringify(entry));
      if (!j.ok) { console.log("PARADO em " + id + " (sem repetição automática)"); stop = true; break; }
      history.push({ sceneId: pick.scene.id, poseId: pick.pose.id });
    }
  }
  fs.writeFileSync(path.join(DIR, "log-v7.json"), JSON.stringify(log, null, 1));
  const total = log.reduce((s, x) => s + (Number(x.charged) || 0), 0);
  console.log("FIM: " + log.filter((x) => x.ok).length + " imagens; custo cobrado US$ " + total.toFixed(4));
})().catch((e) => { console.log("ERRO: " + e.message); process.exit(1); });
