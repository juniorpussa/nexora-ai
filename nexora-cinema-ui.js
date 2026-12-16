// [NEXORA_UPBEAT_TRACK_V1]
/**
 * ============================================================================
 * NEXORA.AI — DIRETOR IA ADAPTATIVO POR NICHO + CENÁRIO AUTO + PRÉVIA 4s REAL
 * ============================================================================
 * Versão 5.0 (Nota 1000 — Prévia 4s por Cenário + Produto Grande + 3 Ângulos)
 *  - Diretor IA completo para 12 nichos: trava automaticamente Modelo, Trilha
 *    Sonora E Cenário (105 Universos 3D) com botão "✓ Melhor Opção" apagado.
 *  - Prévia animada de 4 segundos (0 créditos) muda AO VIVO conforme o cenário
 *    escolhido (Eclipse, Plasma, Fumaça/Monolito, Garagem, Água, Estúdio Claro,
 *    Brinquedos, Pet, Moda, Luxo Ouro etc.).
 *  - Auto-recorte de margens transparentes para exibir o produto BEM MAIOR e
 *    com troca dinâmica de 3 ângulos/planos dentro dos 4 segundos!
 * ============================================================================
 */
// v153: dropdown compacto "Estilo Criativo TikTok Shop" (Automático por Nicho ou 1 dos 28 estilos)
window.NX_CREATIVE_STYLE_NAMES = [[1,"UGC / Demonstração Real com Mãos",1],[2,"Superprodução Cinematográfica de Estúdio",1],[3,"Torture Test / Durabilidade Visual",1],[4,"Status vs. Preço (Contraste de Valor)",1],[5,"Review Cético (Quebra de Objeção)",1],[6,"Hard Sell de Cores / Variações",1],[7,"Unboxing Heroico",1],[8,"Padrão Hollywood (Coreografia & Alta Energia)",1],[9,"POV Primeira Pessoa",2],[10,"Antes vs. Depois",2],[11,"Macro ASMR Visual",2],[12,"3 Motivos Para Ter",2],[13,"Achadinho Viral / Não Sabia Que Precisava",2],[14,"Estética Clean Girl / Minimalista Pinterest",2],[15,"Dark Mode Tech / Cyberpunk Neon",2],[16,"Split-Screen Comparativo",2],[17,"Stop-Motion Rítmico",2],[18,"Vitrine 360° Orbital Controlada",2],[19,"Alerta de Escassez / Últimas Unidades",2],[20,"Presente Perfeito / Surpresa Ideal",2],[21,"Estilo Editorial de Revista / Lookbook",2],[22,"Problema Silencioso",2],[23,"Top 1 Favorito da Semana",2],[24,"Glow-Up de Ambiente / Bancada",2],[25,"Zoom-In de Revelação",2],[26,"Energia Esportiva / Alta Performance",2],[27,"Erro Que Todo Mundo Comete",2],[28,"Mini-Comercial 10s Ultra-Direto",2]];
(function nxPopulateCreativeStyle() {
  function fill() {
    const sel = document.getElementById("nxSelectEstiloCriativo");
    if (!sel || sel.dataset.filled) return Boolean(sel);
    sel.dataset.filled = "1";
    const mk = (v, t) => { const o = document.createElement("option"); o.value = v; o.textContent = t; return o; };
    sel.appendChild(mk("auto", "✨ Automático por Nicho (estilos de maior conversão)"));
    const g1 = document.createElement("optgroup"); g1.label = "Bloco 1 — Estilos Base";
    const g2 = document.createElement("optgroup"); g2.label = "Bloco 2 — Virais TikTok Shop";
    window.NX_CREATIVE_STYLE_NAMES.forEach(([id, name, block]) => (block === 1 ? g1 : g2).appendChild(mk(String(id), id + ". " + name)));
    sel.appendChild(g1); sel.appendChild(g2);
    return true;
  }
  if (!fill()) document.addEventListener("DOMContentLoaded", fill);
})();
window.NX_CACHE_VERSION = "v184"; // cache de kit/clipes/cenas invalidado
(function () {
  if (window.__NEXORA_CINEMA_UI_V15__) return;
  window.__NEXORA_CINEMA_UI_V15__ = true;

  const STORAGE_USED_PROMPTS = "nexora_used_prompt_ids_v15";
  const STORAGE_USED_TRACKS = "nexora_used_track_files_v15";

  const FALLBACK_MODELOS = [
    { id: 1, nome: "1. Gancho de Impacto + Demonstração Extrema", foco: "Retenção imediata e prova visual de resistência", previewVideo: "previews/modelo-01-impacto.mp4", dicaExemplo: "Ritmo de impacto e prova visual — 100% fiel ao seu produto." },
    { id: 2, nome: "2. Problema vs. Solução Visual", foco: "Dor cotidiana e alívio instantâneo em cena real", previewVideo: "previews/modelo-02-problema-solucao.mp4", dicaExemplo: "Virada visual problema → solução — 100% fiel ao seu produto." },
    { id: 3, nome: "3. Unboxing Cinematográfico / Reveal de Luxo", foco: "Iluminação sofisticada e percepção de alto valor", previewVideo: "previews/modelo-03-unboxing-luxo.mp4", dicaExemplo: "Estilo Reveal de Luxo — 100% fiel ao seu produto." },
    { id: 4, nome: "4. POV (Ponto de Vista) / Primeira Pessoa", foco: "Imersão real segurando ou usando o produto", previewVideo: "previews/modelo-04-pov.mp4", dicaExemplo: "Câmera em primeira pessoa (POV) — 100% fiel ao seu produto." },
    { id: 5, nome: "5. Antes e Depois / Transformação Rápida", foco: "Prova visual imediata de resultado", previewVideo: "previews/modelo-05-antes-depois.mp4", dicaExemplo: "Transformação visual Antes e Depois — 100% fiel ao seu produto." },
    { id: 6, nome: "6. Vitrine Dinâmica Multi-Ângulos / Hollywood Cut", foco: "Cortes cadenciados de alto impacto para conversão", previewVideo: "previews/modelo-06-hollywood-cut.mp4", dicaExemplo: "Ritmo cinematográfico multi-ângulos — 100% fiel ao seu produto." },
    { id: 7, nome: "7. UGC Autêntico / Achadinho Real", foco: "Estética natural, leve e confiável de comprador real", previewVideo: "previews/modelo-07-ugc-achadinho.mp4", dicaExemplo: "Estilo natural Achadinho Real TikTok Shop — 100% fiel ao seu produto." },
    { id: 8, nome: "8. ASMR Sensorial / Textura e Detalhe Macro", foco: "Closes suaves e sensoriais em detalhes reais", previewVideo: "previews/modelo-08-asmr-macro.mp4", dicaExemplo: "Closes macro sensoriais — 100% fiel ao seu produto." },
    { id: 9, nome: "9. Comparativo Direto / O Comum vs. O Nosso", foco: "Superioridade técnica sobre genéricos", previewVideo: "previews/modelo-09-comparativo.mp4", dicaExemplo: "Comparativo de superioridade visual — 100% fiel ao seu produto." },
    { id: 10, nome: "10. Estilo de Vida / Editorial Natural", foco: "Ambiente acolhedor, caimento real e desejo", previewVideo: "previews/modelo-10-lifestyle.mp4", dicaExemplo: "Editorial natural e fluido — 100% fiel ao seu produto." }
  ];

  const FALLBACK_TRILHAS = [
    { id: "moda_editorial",        nome: "👗 Moda & Editorial Natural (Leve & Sofisticada)",        descricao: "Pop editorial leve, natural e chic para roupas e estilo",       arquivoPreviewMp3: "tracks/moda-editorial-01.mp3" },
    { id: "brinquedos_alegre",     nome: "🧸 Brinquedos & Infantil (Alegre & Empolgante)",          descricao: "Batida divertida, vibrante e cheia de energia positiva",      arquivoPreviewMp3: "tracks/brinquedos-alegre-01.mp3" },
    { id: "pet_carinhoso",         nome: "🐾 Pet Shop & Família (Acolhedora & Feliz)",              descricao: "Pop acústico carinhoso, leve e caloroso para pets",           arquivoPreviewMp3: "tracks/pet-carinhoso-01.mp3" },
    { id: "luxo_asmr",             nome: "✨ Beleza, Perfumes & Luxo Sensorial",                    descricao: "Groove sedoso, luminoso e sofisticado",                       arquivoPreviewMp3: "tracks/luxo-asmr-01.mp3" },
    { id: "hollywood_phonk",       nome: "💎 Relógios, Joias & Luxo Dark Bass",                     descricao: "Grave limpo 808 e pulso elegante de alta joalheria",          arquivoPreviewMp3: "tracks/hollywood-phonk-01.mp3" },
    { id: "scifi_cyberpunk",       nome: "🚀 Tech, Gadgets & Futuro Eletrônico",                    descricao: "Sintetizadores modernos e pulso eletrônico limpo",            arquivoPreviewMp3: "tracks/scifi-cyberpunk-01.mp3" },
    { id: "impacto_industrial",    nome: "🔥 Esporte, Fitness & Impacto Dinâmico",                  descricao: "Percussão enérgica e sub-bass firme de alta retenção",        arquivoPreviewMp3: "tracks/impacto-industrial-01.mp3" },
    { id: "virada_dinamica",       nome: "🏠 Casa, Cozinha & Varejo TV (Pop Limpo)",                descricao: "Batida comercial alegre, limpa e confiável",                  arquivoPreviewMp3: "tracks/virada-dinamica-01.mp3" },
    { id: "lounge_executivo",      nome: "🕶️ Lifestyle & Lounge Moderno",                           descricao: "Groove moderno solar e descontraído",                         arquivoPreviewMp3: "tracks/lounge-executivo-01.mp3" },
    { id: "epico_cinematografico", nome: "🎬 Épico Cinematográfico de Superprodução",               descricao: "Percussão imponente de cinema para grandes lançamentos",      arquivoPreviewMp3: "tracks/epico-cinematografico-01.mp3" }
  ];

  // =========================================================================
  // DIRETOR CRIATIVO IA POR NICHO (CADA PRODUTO TEM SEU PRÓPRIO UNIVERSO!)
  // =========================================================================
  const NICHE_PROFILES = {
    moda_feminina: {
      id: "moda_feminina",
      nome: "Moda Feminina",
      badge: "👗 Moda Feminina • Editorial Suave",
      modeloId: 10,
      trilhaId: "moda_editorial",
      cenarioId: 38,
      cenarioNome: "#38 Estúdio Off-White Clean",
      pacing: "gentle",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.52,
      sfxScale: 0.45,
      lightTheme: true,
      voiceGender: "female",
      voiceStyleId: "f13_lily_boutique",
      summaryHint: "Cenas de ~2,5s • Luz natural editorial • Trilha leve",
      lyriaPrompt: "IMMEDIATE WARM CHIC EDITORIAL GROOVE AT 0:00, ZERO DARK TONE, ZERO HEAVY TRAP. Light natural modern fashion commercial pop-house soundtrack, airy warm Rhodes chords, soft crisp snap percussion, breezy smooth bassline, feminine boutique runway elegance, bright uplifting feel-good mastering, strictly instrumental, no vocals."
    },
    brinquedos: {
      id: "brinquedos",
      nome: "Brinquedos & Infantil",
      badge: "🧸 Brinquedos • Alegre & Empolgante",
      modeloId: 7,
      trilhaId: "brinquedos_alegre",
      cenarioId: 51,
      cenarioNome: "#51 UGC Review na Janela (Colorido & Alegre)",
      pacing: "balanced",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.72,
      sfxScale: 0.62,
      lightTheme: true,
      voiceGender: "female",
      voiceStyleId: "f02_jessica_energia",
      summaryHint: "Cenas de ~2,5s • Cenário colorido • Trilha divertida",
      lyriaPrompt: "IMMEDIATE HAPPY PLAYFUL UPBEAT DROP AT 0:00, ZERO DARK OR AGGRESSIVE SOUND. Exciting joyful family and kids toy commercial soundtrack, bright marimba and sparkly cheerful synth melody, bouncy fun pop drums, playful energetic clapping rhythm, colorful magical excitement for children and parents, crisp bright TV commercial mastering, strictly instrumental, no vocals."
    },
    pet: {
      id: "pet",
      nome: "Pet Shop (Cães & Gatos)",
      badge: "🐾 Pet Shop • Carinhoso & Acolhedor",
      modeloId: 7,
      trilhaId: "pet_carinhoso",
      cenarioId: 60,
      cenarioNome: "#60 Quarto Minimalista & Luz Natural",
      pacing: "gentle",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.50,
      sfxScale: 0.42,
      lightTheme: true,
      voiceGender: "female",
      voiceStyleId: "f20_laura_review",
      summaryHint: "Cenas de ~2,5s • Ambiente acolhedor • Trilha leve",
      lyriaPrompt: "IMMEDIATE HEARTWARMING FEEL-GOOD GROOVE AT 0:00, ZERO DARK OR HARSH SOUND. Warm cheerful pet-care commercial acoustic-pop soundtrack, bright friendly acoustic guitar strums, gentle bouncy light percussion, soft warm bass, cozy loving joyful family atmosphere, crisp clean TV mastering, strictly instrumental, no vocals."
    },
    beleza: {
      id: "beleza",
      nome: "Beleza & Skincare",
      badge: "💄 Beleza • Sensorial & Luminoso",
      modeloId: 8,
      trilhaId: "luxo_asmr",
      cenarioId: 96,
      cenarioNome: "#96 Penteadeira Carrara Clean",
      pacing: "gentle",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.55,
      sfxScale: 0.48,
      lightTheme: true,
      voiceGender: "female",
      voiceStyleId: "f16_matilda_beauty",
      summaryHint: "Cenas de ~2,5s • Mármore claro & macro • Trilha sensorial",
      lyriaPrompt: "IMMEDIATE SILKY LUMINOUS BEAUTY GROOVE AT 0:00. Upscale modern skincare and cosmetics commercial soundtrack, lush airy synth pads, soft crisp modern beat, silky warm sub-bass, sparkling delicate chimes, clean spa-luxury radiance, glossy ad-agency mastering, strictly instrumental, no vocals."
    },
    perfumes: {
      id: "perfumes",
      nome: "Perfumaria & Fragrâncias",
      badge: "🌸 Perfumaria • Luxo Sensorial",
      modeloId: 3,
      trilhaId: "luxo_asmr",
      cenarioId: 21,
      cenarioNome: "#21 Mármore Nero & Ouro",
      pacing: "gentle",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.58,
      sfxScale: 0.55,
      lightTheme: false,
      voiceGender: "female",
      voiceStyleId: "f11_charlotte_luxo",
      summaryHint: "Cenas de ~2,5s • Brilho & névoa fina • Trilha luxo",
      lyriaPrompt: "IMMEDIATE SENSUAL LUXURY PERFUME GROOVE AT 0:00. High-fashion Parisian fragrance commercial soundtrack, deep velvet warm sub-bass, sleek sensual slow-burn house pulse, shimmering golden atmospheric chords, captivating elegance, pristine theatrical mastering, strictly instrumental, no vocals."
    },
    relogios: {
      id: "relogios",
      nome: "Relógios & Joalheria",
      badge: "⌚ Relógios & Luxo • Alta Precisão",
      modeloId: 6,
      trilhaId: "hollywood_phonk",
      cenarioId: 101,
      cenarioNome: "#101 Eclipse Vulcânico & Faíscas Ouro",
      pacing: "balanced",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.78,
      sfxScale: 0.85,
      lightTheme: false,
      voiceGender: "male",
      voiceStyleId: "m11_daniel_luxo",
      summaryHint: "Cenas de ~2,5s • Joalheria & eclipse ouro • Bass luxo",
      lyriaPrompt: "IMMEDIATE SLEEK LUXURY WATCH COMMERCIAL DROP AT 0:00. High-end luxury timepiece and jewelry advertisement soundtrack, deep clean punchy 808 sub-bass pulse, razor-crisp minimalist hi-hats, confident dark-chrome synth stabs, authoritative refined energy, pristine broadcast mastering, strictly instrumental, no vocals."
    },
    oculos: {
      id: "oculos",
      nome: "Óculos & Estilo Solar",
      badge: "🕶️ Óculos • Solar & Lifestyle",
      modeloId: 10,
      trilhaId: "lounge_executivo",
      cenarioId: 59,
      cenarioNome: "#59 Varanda Golden Hour",
      pacing: "balanced",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.68,
      sfxScale: 0.68,
      lightTheme: true,
      voiceGender: "male",
      voiceStyleId: "m03_charlie_tiktok",
      summaryHint: "Cenas de ~2,5s • Luz dourada solar • Lounge moderno",
      lyriaPrompt: "IMMEDIATE STYLISH SUNSET LOUNGE-HOUSE DROP AT 0:00. Cool modern eyewear and summer fashion commercial track, groovy rubbery warm bassline, crisp upbeat house rhythm, sunlit stylish synth chords, confident cosmopolitan vibe, clean radio mastering, strictly instrumental, no vocals."
    },
    calcados: {
      id: "calcados",
      nome: "Calçados & Esporte",
      badge: "👟 Calçados • Energia & Ritmo",
      modeloId: 1,
      trilhaId: "impacto_industrial",
      cenarioId: 31,
      cenarioNome: "#31 Arena Fitness & Energia",
      pacing: "balanced",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.80,
      sfxScale: 0.88,
      lightTheme: false,
      voiceGender: "male",
      voiceStyleId: "m22_callum_fitness",
      summaryHint: "Cenas de ~2,5s • Cenário urbano/arena • Impacto",
      lyriaPrompt: "IMMEDIATE ATHLETIC SPORTSWEAR COMMERCIAL DROP AT 0:00. High-energy sneaker and sports advertisement soundtrack, punchy driving electronic kick and snare, heavy athletic sub-bass bounce, crisp energetic percussion, unstoppable momentum, pristine ad-agency mastering, strictly instrumental, no vocals."
    },
    eletronicos: {
      id: "eletronicos",
      nome: "Tech & Eletrônicos",
      badge: "🚀 Tech & Gadgets • Inovação 3D",
      modeloId: 6,
      trilhaId: "scifi_cyberpunk",
      cenarioId: 102,
      cenarioNome: "#102 Reator Plasma Sci-Fi & Energia",
      pacing: "balanced",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.78,
      sfxScale: 0.85,
      lightTheme: false,
      voiceGender: "male",
      voiceStyleId: "m23_will_tech",
      summaryHint: "Cenas de ~2,5s • Reator plasma & neon • Eletrônica",
      lyriaPrompt: "IMMEDIATE MODERN TECH-LAUNCH ELECTRONIC DROP AT 0:00. Sleek futuristic gadget commercial soundtrack, driving clean analog synth bass pulse, punchy tight electronic percussion, sparkling hi-tech arpeggios, crisp modern innovation energy, ultra-clean mastering, strictly instrumental, no vocals."
    },
    suplementos: {
      id: "suplementos",
      nome: "Suplementos & Saúde",
      badge: "💪 Suplementos • Energia & Foco",
      modeloId: 1,
      trilhaId: "impacto_industrial",
      cenarioId: 31,
      cenarioNome: "#31 Arena Fitness & Energia",
      pacing: "balanced",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.76,
      sfxScale: 0.80,
      lightTheme: false,
      voiceGender: "male",
      voiceStyleId: "m22_callum_fitness",
      summaryHint: "Cenas de ~2,5s • Arena fitness • Batida motivacional",
      lyriaPrompt: "IMMEDIATE ENERGETIC FITNESS COMMERCIAL DROP AT 0:00. Powerful modern athletic nutrition advertisement beat, tight punchy drums, deep motivating bassline, crisp uplifting electronic stabs, confident vitality, broadcast mastering, strictly instrumental, no vocals."
    },
    casa: {
      id: "casa",
      nome: "Casa, Cozinha & Utilidades",
      badge: "🏠 Casa & Utilidades • Claro & Prático",
      modeloId: 2,
      trilhaId: "virada_dinamica",
      cenarioId: 58,
      cenarioNome: "#58 Cozinha Manhã & Luz Natural",
      pacing: "balanced",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.62,
      sfxScale: 0.58,
      lightTheme: true,
      voiceGender: "female",
      voiceStyleId: "f03_sarah_comercial",
      summaryHint: "Cenas de ~2,5s • Ambiente iluminado • Pop varejo",
      lyriaPrompt: "IMMEDIATE UPBEAT MODERN HOME COMMERCIAL GROOVE AT 0:00. Clean cheerful retail TV advertisement pop-funk soundtrack, bright crisp percussion, friendly groovy bassline, positive modern chords, high-trust welcoming vibe, pristine broadcast mastering, strictly instrumental, no vocals."
    },
    universal: {
      id: "universal",
      nome: "Comercial Universal Pro",
      badge: "✨ Universal Pro • Alta Conversão",
      modeloId: 6,
      trilhaId: "hollywood_phonk",
      cenarioId: 101,
      cenarioNome: "#101 Eclipse Vulcânico & Faíscas Ouro",
      pacing: "balanced",
      cutsMap: { 10: 4, 15: 6, 20: 8, 30: 12 },
      zoomPower: 0.72,
      sfxScale: 0.78,
      lightTheme: false,
      voiceGender: "male",
      voiceStyleId: "m01_roger_viral",
      summaryHint: "Cenas de ~2,5s • Vitrine cinema • Trilha viral",
      lyriaPrompt: "IMMEDIATE MODERN COMMERCIAL ELECTRONIC DROP AT 0:00. Sleek flagship e-commerce advertisement soundtrack, punchy deep sub-bass groove, tight crisp drums, confident stylish synth hook, wide clean broadcast mastering, strictly instrumental, no vocals."
    }
  };

  // v173: Automotivo & Limpeza (aspirador portátil/automotivo) — voz masculina, nunca quarto minimalista/voz feminina
  NICHE_PROFILES.automotivo = Object.assign({}, NICHE_PROFILES.eletronicos, {
    id: "automotivo", nome: "Automotivo & Limpeza", badge: "🚗 Automotivo & Limpeza • Interior Automotivo / Estofados",
    cenarioNome: "#70 POV Dentro do Carro", cenarioId: 70, voiceGender: "male", voiceStyleId: "m02_brian_impacto",
    summaryHint: "Cenas de ~2,5s • Interior automotivo / estofados • Voz masculina firme",
  });
  // v97: perfil proprio para utensilios/cuidados solidos (mesma estetica clara, sem vocabulario de cosmetico)
  NICHE_PROFILES.utensilios = Object.assign({}, NICHE_PROFILES.beleza, {
    id: "utensilios", nome: "Utensílios & Cuidados Sólidos", badge: "🛠️ Utensílios • Precisão & Estúdio",
    summaryHint: "Cenas de ~2,5s • Estúdio limpo & macro • Trilha leve",
  });
  window.NEXORA_NICHE_PROFILES = NICHE_PROFILES;

  function detectNicheFromText(nome, detalhes) {
    const s = `${nome || ""} ${detalhes || ""}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    if (/\baspirador(es)?\b|\bmini\s*aspirador\b/.test(s)) return "automotivo"; // v173: qualquer aspirador = Automotivo & Limpeza
    // v97: solido/mecanico NUNCA e Beleza & Skincare
    if (window.NX_IS_SOLID && window.NX_IS_SOLID(s)) return "utensilios";
    // higiene, unhas, barba, cabelo, pele e cuidados pessoais (liquidos/cosmeticos) → Beleza (nunca cozinha/casa)
    if (window.NX_PERSONAL_CARE_RX && window.NX_PERSONAL_CARE_RX.test(s) && !/\b(pet|cachorro|gato|cao)\b/.test(s)) return "beleza";

    if (/\b(pet|cachorro|cao|caes|gato|gatos|felino|canino|coleira|peitoral|guia\s*pet|caminha\s*(pet|para\s*cao|cachorro|gato)|arranhador|comedouro|bebedouro\s*pet|racao|petisco|areia\s*higienica|tapete\s*higienico)\b/.test(s)) {
      return "pet";
    }
    if (/\b(brinquedo|boneca|boneco|carrinho\s*infantil|controle\s*remoto|lego|pelucia|urso\s*de\s*pelucia|infantil|crianca|bebe|baby|chocalho|quebra.?cabeca|montar|slime|massinha|patinete|bicicleta\s*infantil|jogo\s*educativo|pistola\s*de\s*agua|bolha\s*de\s*sabao)\b/.test(s)) {
      return "brinquedos";
    }
    if (/\b(vestido|saia|blusa|cropped|lingerie|biquini|maio|body\s*feminino|macacao\s*feminino|calca\s*legging|legging|conjuntinho|moda\s*feminina|roupa\s*feminina|salto\s*alto|sandalia\s*feminina|scarpin|bolsa\s*feminina|clutch|kimono|cardigan|tricot|sutia|calcinha)\b/.test(s)) {
      return "moda_feminina";
    }
    if (/\b(relogio|smartwatch|cronografo|watch|tonneau|pulseira\s*de\s*aco|joia|alianca|colar|corrente|anel|brinco|pingente)\b/.test(s)) {
      return "relogios";
    }
    if (/\b(perfume|colonia|fragrancia|body\s*splash|parfum|eau\s*de|arabe|sabah|essencia)\b/.test(s)) {
      return "perfumes";
    }
    if (/\b(serum|skincare|creme|hidratante|maquiagem|batom|base\s*facial|rimel|mascara\s*facial|shampoo|condicionador|escova\s*(alisadora|rotativa|secadora)|chapinha|secador|protetor\s*solar|cosmetico|gloss|blush|esfoliante)\b/.test(s)) {
      return "beleza";
    }
    if (/\b(vr|headset|realidade\s*virtual|fone|earbud|airpod|headphone|mouse|teclado|caixa\s*de\s*som|carregador|power\s*bank|camera|drone|celular|smartphone|gamer|microfone|lapela|projetor|led|gadget|eletronico|console)\b/.test(s)) {
      return "eletronicos";
    }
    if (/\b(tenis|sapato|bota|chuteira|sneaker|corrida|calcado|chinelo|sapatenis|sapatilha)\b/.test(s)) {
      return "calcados";
    }
    if (/\b(oculos|armacao|lente\s*solar|polarizad|aviador|wayfarer)\b/.test(s)) {
      return "oculos";
    }
    if (/\b(whey|creatina|suplemento|vitamina|proteina|pre.?treino|colageno|magnesio|omega|bcaa|melatonina)\b/.test(s)) {
      return "suplementos";
    }
    if (/\b(cozinha|garrafa|copo\s*termico|stanley|cafeteira|panela|frigideira|airfryer|liquidificador|aspirador|mop|ferramenta|parafusadeira|automotivo|carro|organizador|luminaria|travesseiro|lencol|toalha)\b/.test(s)) {
      return "casa";
    }
    if (/\b(camiseta|camisa|jaqueta|moletom|calca|bermuda|short|roupa|bolsa|mochila|carteira)\b/.test(s)) {
      return "moda_feminina";
    }
    return "universal";
  }

  const state = {
    modelos: FALLBACK_MODELOS,
    trilhas: FALLBACK_TRILHAS,
    totalPrompts: 1218,
    modoModelo: "melhor_opcao",
    modeloManualId: "6",
    modeloAutoTravadoId: 6,
    modoTrilha: "melhor_opcao",
    trilhaManualId: "hollywood_phonk",
    trilhaAutoTravadaId: "hollywood_phonk",
    modoCenario: "melhor_opcao", // NOVO: Melhor Opção também para o Cenário (105 Universos)!
    cenarioAutoTravadoId: 101,
    cenarioManualObj: null,
    fonteTrilha: "instant",
    ultimaCategoria: "universal",
    userTouchedVoice: false,
    previewAudioEl: null,
    synthCtx: null,
    synthTimer: null,
    synthPlaying: false,
    previewRafId: 0,
    trimmedPreviewCache: new Map(), // src -> offscreen cropped canvas (produto grande!)
    previewAngleSlots: { front: null, side: null, top: null },
    lastThumbSrc: "",
    lastKitSig: ""
  };

  window.__NEXORA_CINEMA_STATE__ = state;
  window.NEXORA_GET_NICHE_PROFILE = function () {
    return NICHE_PROFILES[state.ultimaCategoria] || NICHE_PROFILES.universal;
  };
  window.NEXORA_DETECT_NICHE = detectNicheFromText;
  window.NEXORA_IS_MANUAL_SCENARIO = function () {
    return state.modoCenario === "manual";
  };

  function getUsedList(key) {
    try {
      const raw = localStorage.getItem(key);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function pushUsedItem(key, value) {
    if (!value) return;
    try {
      const arr = getUsedList(key);
      if (!arr.includes(value)) arr.push(value);
      localStorage.setItem(key, JSON.stringify(arr.slice(-250)));
    } catch {}
  }

  function getProductInfoFromDOM() {
    const nome =
      (document.getElementById("inlineProductName")?.value || "").trim() ||
      (document.getElementById("productDetailHint")?.value || "").trim().split(",")[0] ||
      "";
    let detalhes = (document.getElementById("productDetailHint")?.value || "").trim();
    let macro = (document.getElementById("macroTarget")?.value || "").trim();
    // v48: Descrição Visual / Macro 100mm sempre coerentes com o nicho real do produto
    if (typeof window.NX_V48_NICHE_DEFAULTS === "function") {
      const nd = window.NX_V48_NICHE_DEFAULTS(nome, detalhes);
      if (!detalhes) detalhes = nd.desc;
      if (!macro || (nd.noLabel && /r[oó]tulo/i.test(macro))) macro = nd.macro;
    }
    return { nome, detalhes, macro };
  }

  function getActiveModeloPreferido() {
    return state.modoModelo === "manual" ? Number(state.modeloManualId) : Number(state.modeloAutoTravadoId || 6);
  }

  function getActiveTrilhaPreferida() {
    return state.modoTrilha === "manual" ? state.trilhaManualId : (state.trilhaAutoTravadaId || "hollywood_phonk");
  }

  function getActiveScenarioObj() {
    if (typeof window.__NEXORA_GET_SELECTED_VIDEO_MODEL__ === "function") {
      try {
        const m = window.__NEXORA_GET_SELECTED_VIDEO_MODEL__();
        if (m) return m;
      } catch {}
    }
    const prof = window.NEXORA_GET_NICHE_PROFILE();
    return { id: prof.cenarioId || 101, name: prof.cenarioNome || "#101 Eclipse Vulcânico & Faíscas Ouro", cat: "Master10" };
  }

  function syncLegacyMusicEngine() {
    const legEng = document.getElementById("nexoraMusicEngine2000");
    if (!legEng) return;
    if (state.fonteTrilha === "instant") legEng.value = "tracks";
    else if (state.fonteTrilha === "fast") legEng.value = "fast";
    else legEng.value = "lyria2";
  }

  function notifySummaryUpdate() {
    if (typeof window.__NEXORA_REFRESH_SUMMARY__ === "function") {
      try { window.__NEXORA_REFRESH_SUMMARY__(); } catch {}
    }
  }

  // =========================================================================
  // PRÉVIA MUSICAL INSTANTÂNEA EM WEBAUDIO (0 SEGUNDOS • 0 CRÉDITOS • 10 ESTILOS)
  // =========================================================================
  function stopAnyTrackPreview() {
    if (state.previewAudioEl) {
      try { state.previewAudioEl.pause(); state.previewAudioEl.currentTime = 0; } catch {}
      state.previewAudioEl = null;
    }
    if (state.synthTimer) {
      clearTimeout(state.synthTimer);
      state.synthTimer = null;
    }
    if (state.synthCtx) {
      try { state.synthCtx.close(); } catch {}
      state.synthCtx = null;
    }
    state.synthPlaying = false;
    const btnOuvir = document.getElementById("nxBtnOuvirTrilha");
    if (btnOuvir) {
      btnOuvir.textContent = "🔊 Ouvir Trilha";
      btnOuvir.classList.remove("nx-playing-now");
    }
  }

  function playInstantStyleSynth(trackId, onEnd) {
    stopAnyTrackPreview();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { if (onEnd) onEnd(); return false; }

    const PROFILES = {
      moda_editorial:        { bpm: 112, bass: [65.4, 73.4, 82.4, 73.4], lead: [329.6, 392, 493.9, 392, 329.6, 392, 440, 392], wave: "sine",     hat: true,  kickPunch: 88,  soft: true },
      brinquedos_alegre:     { bpm: 128, bass: [130.8, 146.8, 164.8, 196], lead: [523.3, 659.3, 784, 659.3, 587.3, 659.3, 784, 1046.5], wave: "triangle", hat: true,  kickPunch: 112, soft: true },
      pet_carinhoso:         { bpm: 110, bass: [98, 110, 130.8, 98],     lead: [392, 440, 493.9, 587.3, 493.9, 440, 392, 329.6], wave: "sine",     hat: false, kickPunch: 82,  soft: true },
      impacto_industrial:    { bpm: 128, bass: [55, 55, 65.4, 49],       lead: [220, 0, 261.6, 220, 196, 0, 220, 293.7], wave: "sawtooth", hat: true,  kickPunch: 150, soft: false },
      hollywood_phonk:       { bpm: 130, bass: [49, 49, 58.3, 43.7],     lead: [392, 466.2, 392, 349.2, 392, 0, 523.3, 466.2], wave: "triangle", hat: true,  kickPunch: 135, soft: false },
      scifi_cyberpunk:       { bpm: 124, bass: [65.4, 65.4, 73.4, 61.7], lead: [261.6, 329.6, 392, 523.3, 493.9, 392, 329.6, 293.7], wave: "sawtooth", hat: true,  kickPunch: 120, soft: false },
      luxo_asmr:             { bpm: 106, bass: [55, 55, 49, 43.7],       lead: [220, 0, 329.6, 0, 293.7, 0, 246.9, 0], wave: "sine",     hat: false, kickPunch: 90,  soft: true },
      lounge_executivo:      { bpm: 114, bass: [65.4, 58.3, 55, 49],     lead: [329.6, 392, 440, 392, 329.6, 293.7, 261.6, 293.7], wave: "sine",     hat: true,  kickPunch: 98,  soft: true },
      epico_cinematografico: { bpm: 120, bass: [43.7, 43.7, 49, 55],     lead: [174.6, 220, 261.6, 349.2, 329.6, 261.6, 220, 293.7], wave: "sawtooth", hat: false, kickPunch: 158, soft: false },
      virada_dinamica:       { bpm: 122, bass: [65.4, 73.4, 82.4, 98],   lead: [329.6, 392, 440, 523.3, 440, 392, 329.6, 392], wave: "triangle", hat: true,  kickPunch: 115, soft: true }
    };
    const p = PROFILES[trackId] || PROFILES.hollywood_phonk;
    const ac = new AC();
    state.synthCtx = ac;
    state.synthPlaying = true;

    const master = ac.createGain();
    master.gain.value = p.soft ? 0.45 : 0.54;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 4;
    master.connect(comp);
    comp.connect(ac.destination);

    const nLen = Math.floor(ac.sampleRate * 0.08);
    const nBuf = ac.createBuffer(1, nLen, ac.sampleRate);
    const nd = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nLen);

    const stepSec = 60 / p.bpm / 2;
    const totalSteps = 32;
    const t0 = ac.currentTime + 0.04;

    for (let s = 0; s < totalSteps; s++) {
      const t = t0 + s * stepSec;
      if (s % 4 === 0 || (!p.soft && p.hat && s % 8 === 6)) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(p.kickPunch, t);
        osc.frequency.exponentialRampToValueAtTime(p.soft ? 46 : 36, t + 0.14);
        g.gain.setValueAtTime(p.soft ? 0.55 : 0.85, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
        osc.connect(g); g.connect(master);
        osc.start(t); osc.stop(t + 0.22);
      }
      if (s % 4 === 0) {
        const bFreq = p.bass[Math.floor(s / 8) % p.bass.length];
        const bOsc = ac.createOscillator();
        const bLp = ac.createBiquadFilter();
        bLp.type = "lowpass"; bLp.frequency.value = p.soft ? 320 : 210;
        const bg = ac.createGain();
        bOsc.type = p.soft ? "sine" : "triangle";
        bOsc.frequency.setValueAtTime(bFreq, t);
        bg.gain.setValueAtTime(0.001, t);
        bg.gain.linearRampToValueAtTime(p.soft ? 0.36 : 0.55, t + 0.03);
        bg.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 3.8);
        bOsc.connect(bLp); bLp.connect(bg); bg.connect(master);
        bOsc.start(t); bOsc.stop(t + stepSec * 3.9);
      }
      if (s % 8 === 4) {
        const sn = ac.createBufferSource();
        sn.buffer = nBuf;
        const bp = ac.createBiquadFilter();
        bp.type = "bandpass"; bp.frequency.value = p.soft ? 2400 : 1800; bp.Q.value = 0.9;
        const sg = ac.createGain();
        sg.gain.setValueAtTime(p.soft ? 0.20 : 0.32, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        sn.connect(bp); bp.connect(sg); sg.connect(master);
        sn.start(t); sn.stop(t + 0.09);
      }
      if (p.hat && s % 2 === 1) {
        const hh = ac.createBufferSource();
        hh.buffer = nBuf;
        const hp = ac.createBiquadFilter();
        hp.type = "highpass"; hp.frequency.value = 7200;
        const hg = ac.createGain();
        hg.gain.setValueAtTime(p.soft ? 0.09 : 0.14, t);
        hg.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        hh.connect(hp); hp.connect(hg); hg.connect(master);
        hh.start(t); hh.stop(t + 0.055);
      }
      const note = p.lead[s % p.lead.length];
      if (note > 0) {
        const lOsc = ac.createOscillator();
        const lp = ac.createBiquadFilter();
        lp.type = "lowpass"; lp.frequency.value = p.wave === "sawtooth" ? 1350 : 2800;
        const lg = ac.createGain();
        lOsc.type = p.wave;
        lOsc.frequency.setValueAtTime(note, t);
        lg.gain.setValueAtTime(0.001, t);
        lg.gain.linearRampToValueAtTime(p.soft ? 0.22 : 0.18, t + 0.015);
        lg.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 1.45);
        lOsc.connect(lp); lp.connect(lg); lg.connect(master);
        lOsc.start(t); lOsc.stop(t + stepSec * 1.55);
      }
    }

    const totalMs = Math.round(totalSteps * stepSec * 1000) + 250;
    state.synthTimer = setTimeout(() => {
      stopAnyTrackPreview();
      if (onEnd) onEnd();
    }, totalMs);
    return true;
  }

  // =========================================================================
  // AUTO-RECORTE DE MARGENS TRANSPARENTES (DEIXA O PRODUTO BEM GRANDE NA PRÉVIA!)
  // =========================================================================
  function createTightCroppedCanvas(img) {
    try {
      const sw = img.naturalWidth || img.width || 0;
      const sh = img.naturalHeight || img.height || 0;
      if (!sw || !sh) return img;
      const scanW = Math.min(240, sw);
      const scanH = Math.min(420, sh);
      const sc = document.createElement("canvas");
      sc.width = scanW; sc.height = scanH;
      const sx = sc.getContext("2d", { willReadFrequently: true });
      sx.drawImage(img, 0, 0, scanW, scanH);
      const data = sx.getImageData(0, 0, scanW, scanH).data;

      let minX = scanW, minY = scanH, maxX = 0, maxY = 0;
      let hasTransparency = false;
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] < 200) { hasTransparency = true; break; }
      }
      for (let y = 0; y < scanH; y += 2) {
        for (let x = 0; x < scanW; x += 2) {
          const p = (y * scanW + x) * 4;
          const a = data[p + 3];
          const isContent = hasTransparency
            ? a > 24
            : !(data[p] > 242 && data[p + 1] > 242 && data[p + 2] > 242);
          if (isContent) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX <= minX + 4 || maxY <= minY + 4) return img;
      const padX = Math.round((maxX - minX) * 0.05);
      const padY = Math.round((maxY - minY) * 0.05);
      const rx = Math.max(0, Math.floor(((minX - padX) / scanW) * sw));
      const ry = Math.max(0, Math.floor(((minY - padY) / scanH) * sh));
      const rw = Math.min(sw - rx, Math.ceil(((maxX - minX + padX * 2) / scanW) * sw));
      const rh = Math.min(sh - ry, Math.ceil(((maxY - minY + padY * 2) / scanH) * sh));
      if (rw < 16 || rh < 16) return img;

      const out = document.createElement("canvas");
      const maxOut = 480;
      const scaleOut = Math.min(1, maxOut / Math.max(rw, rh));
      out.width = Math.max(16, Math.round(rw * scaleOut));
      out.height = Math.max(16, Math.round(rh * scaleOut));
      out.getContext("2d").drawImage(img, rx, ry, rw, rh, 0, 0, out.width, out.height);
      return out;
    } catch {
      return img;
    }
  }

  function loadTrimmedAngleSrc(src, slotName) {
    if (!src) return;
    if (state.trimmedPreviewCache.has(src)) {
      state.previewAngleSlots[slotName] = state.trimmedPreviewCache.get(src);
      return;
    }
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      const tight = createTightCroppedCanvas(im);
      state.trimmedPreviewCache.set(src, tight);
      state.previewAngleSlots[slotName] = tight;
    };
    im.onerror = () => {
      const im2 = new Image();
      im2.onload = () => {
        state.trimmedPreviewCache.set(src, im2);
        state.previewAngleSlots[slotName] = im2;
      };
      im2.src = src;
    };
    im.src = src;
  }

  function syncPreviewProductAngles() {
    const thumb = document.getElementById("thumbPreview");
    const thumbSrc = thumb && thumb.getAttribute("src") ? thumb.getAttribute("src") : "";
    if (thumbSrc && thumbSrc !== state.lastThumbSrc) {
      state.lastThumbSrc = thumbSrc;
      state.previewAngleSlots.front = null;
      state.previewAngleSlots.side = null;
      state.previewAngleSlots.top = null;
      loadTrimmedAngleSrc(thumbSrc, "front");
    }

    // Se o usuário já gerou o Kit 6 Ângulos, puxa os ângulos reais automaticamente na prévia de 4s!
    const kit = Array.isArray(window.nexora3Angles) ? window.nexora3Angles : [];
    const sig = kit.map((k) => `${k.key}:${k.url}`).join("|");
    if (sig && sig !== state.lastKitSig) {
      state.lastKitSig = sig;
      const byK = new Map(kit.map((k) => [k.key || k.angle, k.dataUrl || k.url]));
      const fSrc = byK.get("frontal") || thumbSrc;
      const sSrc = byK.get("right_45") || byK.get("bottom_up") || byK.get("left_60") || "";
      const tSrc = byK.get("top_down") || byK.get("bottom_up") || byK.get("right_45") || "";
      if (fSrc) loadTrimmedAngleSrc(fSrc, "front");
      if (sSrc) loadTrimmedAngleSrc(sSrc, "side");
      if (tSrc) loadTrimmedAngleSrc(tSrc, "top");
    }
  }

  // =========================================================================
  // MOTOR VISUAL DE CENÁRIOS NA PRÉVIA 4s (MUDA AO VIVO CONFORME O CENÁRIO!)
  // =========================================================================
  function getScenarioVisualTheme(scenObj, nicheProf) {
    const id = Number(scenObj?.id) || 101;
    const txt = `${scenObj?.name || ""} ${scenObj?.desc || ""} ${scenObj?.lighting || ""} ${scenObj?.surface || ""} ${scenObj?.cat || ""}`
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    if (state.modoCenario === "melhor_opcao") {
      if (nicheProf.id === "brinquedos") {
        return { kind: "toys", bg1: "#233966", bg2: "#3b1d5a", accent: "#fbbf24", glow: "#38bdf8", lightText: false, tag: "Brinquedos Alegre" };
      }
      if (nicheProf.id === "pet") {
        return { kind: "warm_home", bg1: "#3d3324", bg2: "#1f1912", accent: "#fb923c", glow: "#fde68a", lightText: false, tag: "Casa Acolhedora" };
      }
      if (nicheProf.id === "moda_feminina") {
        return { kind: "white_studio", bg1: "#f5efe6", bg2: "#dfd4c5", accent: "#d97706", glow: "#ffffff", lightText: true, tag: "Editorial Boutique" };
      }
    }

    if (id === 101 || id === 1 || /\b(eclipse|vulcan|brasa|forja)\b/.test(txt)) {
      return { kind: "eclipse", bg1: "#1f1407", bg2: "#070609", accent: "#f59e0b", glow: "#fef08a", lightText: false, tag: "Eclipse & Faíscas" };
    }
    if (id === 102 || id === 6 || id === 9 || id === 35 || /\b(plasma|reator|cyberpunk|sci.?fi|neon|orbital)\b/.test(txt)) {
      return { kind: "plasma", bg1: "#082238", bg2: "#050914", accent: "#38bdf8", glow: "#22d3ee", lightText: false, tag: "Plasma Sci-Fi" };
    }
    if (id === 104 || /\b(ring.?light|monolito)\b/.test(txt)) {
      return { kind: "noir_ring", bg1: "#161b26", bg2: "#05070c", accent: "#e2e8f0", glow: "#93c5fd", lightText: false, tag: "Monolito & Ring" };
    }
    if (id === 103 || id === 18 || id === 16 || id === 40 || /\b(fumaca|ardosia|vapor|holofote|noir|imax)\b/.test(txt)) {
      return { kind: "smoke_spot", bg1: "#1a202c", bg2: "#06080d", accent: "#cbd5e1", glow: "#fbbf24", lightText: false, tag: "Holofote & Fumaça" };
    }
    if (id === 105 || id === 5 || id === 44 || id === 97 || id === 32 || /\b(garagem|supercarro|cockpit|pit.?lane|halo vermelho)\b/.test(txt)) {
      return { kind: "garage", bg1: "#240d12", bg2: "#08090e", accent: "#ef4444", glow: "#f59e0b", lightText: false, tag: "Garagem Dark LED" };
    }
    if (id === 14 || id === 90 || id === 92 || id === 12 || id === 11 || id === 28 || /\b(agua|praia|gelo|cristal|neve|subzero)\b/.test(txt)) {
      return { kind: "water_ice", bg1: "#0d293b", bg2: "#06111c", accent: "#38bdf8", glow: "#e0f2fe", lightText: false, tag: "Água & Cristal" };
    }
    if (id === 38 || id === 88 || id === 96 || id === 57 || id === 29 || /\b(off.?white|branco|carrara|travertino|penteadeira)\b/.test(txt)) {
      return { kind: "white_studio", bg1: "#f1f5f9", bg2: "#cbd5e1", accent: "#0ea5e9", glow: "#ffffff", lightText: true, tag: "Estúdio Claro" };
    }
    if (/\b(ugc|janela|cozinha|varanda|cafe|quarto|sol|manha|dunas|golden|montanha|rooftop|hall)\b/.test(txt)) {
      return { kind: "warm_home", bg1: "#3a2e1d", bg2: "#16120c", accent: "#fbbf24", glow: "#fde68a", lightText: false, tag: "Luz Solar Natural" };
    }
    if (id === 31 || id === 42 || id === 56 || id === 79 || /\b(arena|fitness|academia|treino)\b/.test(txt)) {
      return { kind: "arena", bg1: "#0f291c", bg2: "#060b0f", accent: "#22c55e", glow: "#86efac", lightText: false, tag: "Arena & Energia" };
    }
    return { kind: "luxury_gold", bg1: "#1f180b", bg2: "#07080d", accent: "#eab308", glow: "#fef08a", lightText: false, tag: "Luxo & Brilho" };
  }

  function renderScenarioBackdrop(g, W, H, elapsed, cutIdx, p, theme, particles) {
    // 1) Base gradiente do cenário escolhido
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, cutIdx === 1 ? theme.bg2 : theme.bg1);
    bg.addColorStop(1, cutIdx === 1 ? theme.bg1 : theme.bg2);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // 2) Iluminação neutra comercial de estúdio (ZERO brilho/contorno azul neon, ZERO anéis gráficos ou halos artificiais)
    g.save();
    if (theme.kind === "white_studio" || theme.kind === "warm_home") {
      const sun = g.createLinearGradient(0, 0, W, H * 0.78);
      sun.addColorStop(0, theme.lightText ? "rgba(255,255,255,0.58)" : "rgba(255,248,235,0.22)");
      sun.addColorStop(0.55, "rgba(255,255,255,0.04)");
      sun.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = sun;
      g.fillRect(0, 0, W, H);
    } else {
      const keySoftbox = g.createRadialGradient(W * 0.5, H * 0.34, 10, W * 0.5, H * 0.38, W * 0.82);
      keySoftbox.addColorStop(0, "rgba(255,255,255,0.14)");
      keySoftbox.addColorStop(0.55, "rgba(255,255,255,0.03)");
      keySoftbox.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = keySoftbox;
      g.fillRect(0, 0, W, H);
    }
    g.restore();

    // 3) Sombra de contato realista embaixo do produto (sem pedestal artificial)
    g.save();
    const shadowGrad = g.createRadialGradient(W * 0.5, H * 0.72, 4, W * 0.5, H * 0.72, W * 0.38);
    shadowGrad.addColorStop(0, theme.lightText ? "rgba(15,23,42,0.20)" : "rgba(0,0,0,0.45)");
    shadowGrad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = shadowGrad;
    g.beginPath(); g.ellipse(W * 0.5, H * 0.72, W * 0.36, 12, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function startAnimated4sPreview() {
    const c = document.getElementById("nxLive4sCanvas");
    if (!c) return;
    if (state.previewRafId) cancelAnimationFrame(state.previewRafId);

    const g = c.getContext("2d");
    const W = c.width;
    const H = c.height;
    const LOOP_SEC = 4.0;
    const tStart = performance.now();

    const particles = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 1.5 + (i % 4) * 1.0,
      sp: 0.14 + (i % 5) * 0.05,
      ph: i * 1.3
    }));

    const drawFrame = () => {
      const nowEl = document.getElementById("nxLive4sCanvas");
      if (!nowEl) return;
      syncPreviewProductAngles();

      const elapsed = ((performance.now() - tStart) / 1000) % LOOP_SEC;
      const profile = window.NEXORA_GET_NICHE_PROFILE();
      const scenObj = getActiveScenarioObj();
      const theme = getScenarioVisualTheme(scenObj, profile);

      // 3 ÂNGULOS / PLANOS DINÂMICOS DENTRO DOS 4 SEGUNDOS:
      // 0.00–1.33s: Plano 1 (Hero Frontal Grande)
      // 1.33–2.66s: Plano 2 (Ângulo Lateral / Super Macro)
      // 2.66–4.00s: Plano 3 (Ângulo Superior / Perspectiva 3D Final)
      const cutCount = 3;
      const cutDur = LOOP_SEC / cutCount;
      const cutIdx = Math.min(cutCount - 1, Math.floor(elapsed / cutDur));
      const localT = elapsed - cutIdx * cutDur;
      const p = Math.min(1, localT / cutDur);

      renderScenarioBackdrop(g, W, H, elapsed, cutIdx, p, theme, particles);

      const M = window.NEXORA_CINEMA_MOTION;
      const ease = M ? M.easePower3Out(p) : (1 - Math.pow(1 - p, 3));
      const expoIn = M ? M.easeExpoOut(p) : (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
      const smooth = M ? M.easePower3InOut(p) : (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

      // Escolhe a foto certa para o plano atual (usa ângulos reais do Kit 6 se existirem!)
      let drawImg = state.previewAngleSlots.front;
      let usedRealAltAngle = false;
      if (cutIdx === 1 && state.previewAngleSlots.side) {
        drawImg = state.previewAngleSlots.side;
        usedRealAltAngle = true;
      } else if (cutIdx === 2 && state.previewAngleSlots.top) {
        drawImg = state.previewAngleSlots.top;
        usedRealAltAngle = true;
      }

      // Movimento 3D + troca de ângulo + PRODUTO BEM MAIOR (preenche ~82% da largura, ZERO skew/mirror!)
      let scX = 1.0, scY = 1.0, ox = 0, oy = 0, rot = 0;
      let planTag = "1/3 HERO";

      if (cutIdx === 0) {
        // Plano 1: Hero Frontal Grande com aproximação firme (GSAP expo.out punch-in)
        planTag = "1/3 HERO";
        const sc = 0.94 + expoIn * 0.08;
        scX = sc; scY = sc;
        oy = (0.45 - ease) * 8;
        rot = Math.sin(p * Math.PI) * 0.02;
      } else if (cutIdx === 1) {
        // Plano 2: Ângulo Lateral ou Super Macro com pan lateral limpo (GSAP power3)
        planTag = usedRealAltAngle ? "2/3 LATERAL" : "2/3 MACRO";
        if (usedRealAltAngle) {
          const sc = 0.98 + smooth * 0.08;
          scX = sc; scY = sc;
          ox = (smooth - 0.5) * 14;
          rot = -0.025 + smooth * 0.04;
        } else {
          const sc = 1.02 + expoIn * 0.08;
          scX = sc; scY = sc;
          ox = (0.5 - smooth) * 16;
          oy = (smooth - 0.5) * 8;
          rot = -0.025 + smooth * 0.03;
        }
      } else {
        // Plano 3: Perspectiva Superior / Final Hero 3D limpo
        planTag = usedRealAltAngle ? "3/3 TOPO 3D" : "3/3 FINAL 3D";
        const sc = 1.04 - ease * 0.05;
        scX = sc; scY = sc;
        ox = (ease - 0.5) * 10;
        oy = (ease - 0.5) * 6;
        rot = 0.025 * (1 - ease);
      }

      g.save();
      g.translate(W * 0.5 + ox, H * 0.44 + oy);
      if (rot) g.rotate(rot);
      g.scale(scX, scY);

      if (drawImg && (drawImg.width || drawImg.naturalWidth)) {
        const iw = drawImg.width || drawImg.naturalWidth;
        const ih = drawImg.height || drawImg.naturalHeight;
        // PRODUTO BEM MAIOR: ocupa até 82% da largura e 64% da altura do quadro 9:16!
        const maxW = W * 0.82, maxH = H * 0.64;
        const ratio = Math.min(maxW / iw, maxH / ih);
        const dw = iw * ratio;
        const dh = ih * ratio;
        g.shadowColor = theme.lightText ? "rgba(15,23,42,0.28)" : "rgba(0,0,0,0.58)";
        g.shadowBlur = 16;
        g.shadowOffsetY = 6;
        g.drawImage(drawImg, -dw / 2, -dh / 2, dw, dh);
      } else {
        g.fillStyle = theme.lightText ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.09)";
        g.beginPath();
        g.roundRect(-42, -56, 84, 112, 16);
        g.fill();
        g.fillStyle = theme.lightText ? "#0f172a" : "#f8fafc";
        g.font = "800 11px Inter, sans-serif";
        g.textAlign = "center";
        g.fillText("SEU", 0, -5);
        g.fillText("PRODUTO", 0, 11);
      }
      g.restore();

      // ZERO cortina/wipe/feixe de brilho/clarão artificial na prévia (corte seco limpo)
      // No Modo Limpo, não desenha overlays/textos queimados sobre a prévia 4s
      const isCleanPreviewNow = typeof window.NX_IS_CLEAN_VIDEO_MODE === "function" && window.NX_IS_CLEAN_VIDEO_MODE();
      if (!isCleanPreviewNow) {
        // Badge discreta no topo indicando o clima do cenário ativo
        g.fillStyle = "rgba(5,8,15,0.62)";
        g.fillRect(0, 0, W, 20);
        g.fillStyle = "#e2e8f0";
        g.font = "700 8.5px Inter, sans-serif";
        g.textAlign = "center";
        g.fillText(theme.tag.toUpperCase(), W * 0.5, 13);

        // Rodapé com indicador de ângulo + barra de 4s
        g.fillStyle = "rgba(5,8,15,0.78)";
        g.fillRect(0, H - 28, W, 28);
        g.fillStyle = "#f8fafc";
        g.font = "800 8.8px Inter, sans-serif";
        g.textAlign = "left";
        g.fillText(`▶ ${planTag}`, 7, H - 11);
        g.fillStyle = "#94a3b8";
        g.textAlign = "right";
        g.fillText(`${elapsed.toFixed(1)}s/4.0s`, W - 7, H - 11);
        g.fillStyle = "rgba(148,163,184,0.28)";
        g.fillRect(0, H - 3, W, 3);
        g.fillStyle = theme.accent;
        g.fillRect(0, H - 3, (elapsed / LOOP_SEC) * W, 3);
      }

      state.previewRafId = requestAnimationFrame(drawFrame);
    };

    state.previewRafId = requestAnimationFrame(drawFrame);
  }

  function injectStyles() {
    if (document.getElementById("nxCinemaUiStyles")) return;
    const style = document.createElement("style");
    style.id = "nxCinemaUiStyles";
    style.textContent = `
      .nx-smart-card {
        background: #0c1322;
        border: 1px solid rgba(148, 163, 184, 0.16);
        border-radius: 18px;
        padding: 20px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.32);
        display: flex;
        flex-direction: column;
        gap: 15px;
      }
      .nx-smart-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding-bottom: 12px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      }
      .nx-smart-title {
        font-family: "Plus Jakarta Sans", "Inter", sans-serif;
        font-size: 15px;
        font-weight: 800;
        color: #f8fafc;
        display: flex;
        align-items: center;
        gap: 9px;
        flex-wrap: wrap;
      }
      .nx-step-badge {
        width: 26px;
        height: 26px;
        border-radius: 8px;
        background: rgba(34, 197, 94, 0.15);
        border: 1px solid rgba(34, 197, 94, 0.45);
        color: #4ade80;
        font-size: 11.5px;
        font-weight: 900;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .nx-pill-veo {
        font-size: 10.5px;
        font-weight: 800;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(34, 197, 94, 0.14);
        border: 1px solid rgba(34, 197, 94, 0.42);
        color: #86efac;
      }
      .nx-niche-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        background: linear-gradient(135deg, rgba(34, 197, 94, 0.10), rgba(56, 189, 248, 0.08));
        border: 1px solid rgba(34, 197, 94, 0.34);
        border-radius: 12px;
        padding: 10px 14px;
        font-size: 12px;
        color: #e2e8f0;
      }
      .nx-niche-banner strong { color: #86efac; }
      .nx-two-col {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }
      .nx-choice-box {
        background: #0f172a;
        border: 1px solid rgba(148, 163, 184, 0.14);
        border-radius: 14px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .nx-choice-box label.nx-lbl {
        font-size: 11px;
        font-weight: 800;
        color: #cbd5e1;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        margin: 0;
      }
      .nx-mode-pair {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .nx-mode-opt {
        background: #141f35;
        border: 1.5px solid rgba(148, 163, 184, 0.22);
        color: #cbd5e1;
        border-radius: 10px;
        padding: 10px;
        min-height: 42px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        text-align: center;
        transition: all 0.16s ease;
      }
      .nx-mode-opt:hover:not(:disabled) {
        border-color: rgba(148, 163, 184, 0.48);
        color: #fff;
      }
      .nx-mode-opt.active {
        background: rgba(34, 197, 94, 0.16);
        border-color: #22c55e;
        color: #86efac;
        box-shadow: 0 0 0 1px rgba(34, 197, 94, 0.18);
      }
      .nx-mode-opt.locked-auto,
      .nx-mode-opt:disabled {
        background: rgba(34, 197, 94, 0.07) !important;
        border-color: rgba(34, 197, 94, 0.30) !important;
        color: rgba(134, 239, 172, 0.65) !important;
        opacity: 0.62 !important;
        cursor: not-allowed !important;
        box-shadow: none !important;
      }
      .nx-locked-choice-pill {
        background: rgba(34, 197, 94, 0.09);
        border: 1px solid rgba(34, 197, 94, 0.30);
        border-radius: 10px;
        padding: 8px 11px;
        font-size: 11.5px;
        color: #dcfce7;
        font-weight: 700;
        line-height: 1.38;
      }
      .nx-locked-choice-pill span {
        color: #4ade80;
        font-weight: 900;
      }
      .nx-sub-hint {
        font-size: 11.5px;
        color: #94a3b8;
        line-height: 1.45;
      }
      .nx-audio-bar {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
      }
      .nx-btn-sm {
        background: #162238;
        border: 1px solid rgba(148, 163, 184, 0.24);
        color: #e2e8f0;
        border-radius: 9px;
        padding: 8px 12px;
        min-height: 36px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: all 0.15s ease;
      }
      .nx-btn-sm:hover { border-color: #22c55e; color: #fff; background: #1a2a44; }
      .nx-btn-sm.nx-playing-now {
        background: rgba(220, 38, 38, 0.22);
        border-color: #ef4444;
        color: #fecaca;
      }
      .nx-btn-sm.nx-upload-ok {
        border-color: rgba(34, 197, 94, 0.55);
        background: rgba(34, 197, 94, 0.14);
        color: #86efac;
      }
      .nx-preview-box {
        background: #080e1a;
        border: 1px solid rgba(148, 163, 184, 0.15);
        border-radius: 14px;
        padding: 14px;
        display: grid;
        grid-template-columns: 144px 1fr;
        gap: 16px;
        align-items: center;
      }
      .nx-preview-video-wrap {
        width: 144px;
        aspect-ratio: 9 / 16;
        border-radius: 13px;
        overflow: hidden;
        background: #070b13;
        border: 1.5px solid rgba(34, 197, 94, 0.42);
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.48);
      }
      .nx-preview-video-wrap video,
      .nx-preview-video-wrap canvas {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .nx-preview-info {
        display: flex;
        flex-direction: column;
        gap: 7px;
        min-width: 0;
      }
      .nx-preview-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        width: fit-content;
        font-size: 10px;
        font-weight: 800;
        color: #86efac;
        background: rgba(34, 197, 94, 0.12);
        border: 1px solid rgba(34, 197, 94, 0.35);
        padding: 3px 9px;
        border-radius: 999px;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
      .nx-preview-title {
        font-size: 13.5px;
        font-weight: 800;
        color: #f8fafc;
      }
      .nx-preview-meta {
        font-size: 12px;
        color: #cbd5e1;
        line-height: 1.45;
      }
      .nx-preview-meta strong { color: #86efac; }
      @media (max-width: 720px) {
        .nx-smart-card { padding: 15px; }
        .nx-two-col, .nx-preview-box { grid-template-columns: 1fr; }
        .nx-preview-video-wrap { margin: 0 auto; width: 158px; }
      }
    `;
    document.head.appendChild(style);
  }

  function forceVeoDefault() {
    const ve = document.getElementById("videoEngine");
    if (!ve) return;
    // V117: motor padrão econômico = Google Veo 3.1 Fast Contínuo (sem áudio nativo); Ultra/Seedance/H3/Kling ficam como opções
    const veoOpt = Array.from(ve.options).find((o) => o.value === "veo31_fast");
    if (veoOpt && !ve.dataset.nxUserPicked) ve.value = "veo31_fast";
    else {
      const sdOpt = Array.from(ve.options).find((o) => o.value === "seedance_25");
      if (sdOpt && !ve.dataset.nxUserPicked) ve.value = "seedance_25";
    }
    if (!ve.dataset.nxBound) {
      ve.dataset.nxBound = "1";
      ve.addEventListener("change", () => { ve.dataset.nxUserPicked = "1"; });
    }
  }

  function buildPanelHTML() {
    return `
      <section class="nx-smart-card" id="nxSmartPromptPanel">
        <div class="nx-smart-head">
          <div class="nx-smart-title">
            <span class="nx-step-badge">02</span>
            <span>Diretor IA: Estilo, Cenário &amp; Trilha Sonora</span>
            <span class="nx-pill-veo">Adaptação por Nicho Ativa</span>
          </div>
          <span style="font-size:11.5px;color:#94a3b8;font-weight:600;">Cenário, ritmo, cortes e música moldados ao seu produto</span>
        </div>

        <div class="nx-niche-banner" id="nxNicheBanner">
          <span>🎯 Diretor IA: <strong id="nxNicheBadgeTxt">✨ Universal Pro • Alta Conversão</strong></span>
          <span id="nxNichePaceTxt" style="font-size:11.5px;color:#cbd5e1;">Cenas de ~2,5s • Vitrine cinema • Trilha viral</span>
        </div>

        <div class="nx-two-col">
          <!-- 1) MODELO DE VÍDEO -->
          <div class="nx-choice-box">
            <label class="nx-lbl">🎬 Estilo de Comercial (10 Modelos)</label>
            <div class="nx-mode-pair">
              <button type="button" class="nx-mode-opt locked-auto" id="nxBtnModeloAuto" disabled>✓ Melhor Opção</button>
              <button type="button" class="nx-mode-opt" id="nxBtnModeloManual">🎯 Escolher Manual</button>
            </div>
            <div class="nx-locked-choice-pill" id="nxModeloAutoPill"><span>✓ IA escolheu:</span> 6. Vitrine Dinâmica Multi-Ângulos / Hollywood Cut</div>
            <select id="nxSelectModeloManual" style="display:none;"></select>
            <div class="nx-sub-hint" id="nxModeloHint">Escolha travada pela IA conforme o nicho do seu produto.</div>
          </div>

          <!-- 2) TRILHA SONORA UNIFICADA -->
          <div class="nx-choice-box">
            <label class="nx-lbl">🎵 Trilha Sonora (200 Trilhas Livres • por Categoria)</label>
            <div class="nx-mode-pair">
              <button type="button" class="nx-mode-opt locked-auto" id="nxBtnTrilhaAuto" disabled>✓ Melhor Opção</button>
              <button type="button" class="nx-mode-opt" id="nxBtnTrilhaManual">🎧 Escolher Estilo</button>
            </div>
            <div class="nx-locked-choice-pill" id="nxTrilhaAutoPill"><span>✓ IA escolheu:</span> Relógios, Joias &amp; Luxo Dark Bass</div>
            <select id="nxSelectTrilhaManual" style="display:none;"></select>
            <div class="nx-audio-bar">
              <select id="nxSelectFonteTrilha" style="flex:1;min-height:36px;padding:6px 10px;font-size:11.5px;">
                <option value="instant" selected>💿 Trilha Local Grátis (pasta tracks/ • escolhida pelo nicho • R$ 0,00)</option>
                <option value="mute">🔇 Sem Música (Somente Voz / Efeitos)</option>
              </select>
            </div>
            <div class="nx-audio-bar">
              <button type="button" class="nx-btn-sm" id="nxBtnOuvirTrilha">🔊 Ouvir Trilha</button>
              <button type="button" class="nx-btn-sm" id="nxBtnUploadMp3Unified">📁 Subir Meu MP3 (0 cr)</button>
              <button type="button" class="nx-btn-sm" id="nxBtnClearMp3Unified" style="display:none;color:#fca5a5;">✕ Remover MP3</button>
            </div>
            <div class="nx-sub-hint" id="nxTrilhaHint">Clique em "🔊 Ouvir Trilha" para testar o ritmo em 0 segundos (0 créditos).</div>
          </div>
        </div>

        <!-- 3) CENÁRIO / UNIVERSO 3D (COM MELHOR OPÇÃO TRAVADA + MANUAL 105 UNIVERSOS!) -->
        <div class="nx-choice-box" id="nxScenarioChoiceBox">
          <label class="nx-lbl">🌍 Cenário do Vídeo (105 Universos 3D • Muda a Prévia 4s ao vivo)</label>
          <div class="nx-mode-pair">
            <button type="button" class="nx-mode-opt locked-auto" id="nxBtnCenarioAuto" disabled>✓ Melhor Opção</button>
            <button type="button" class="nx-mode-opt" id="nxBtnCenarioManual">🎨 Escolher Cenário (105)</button>
          </div>
          <div class="nx-locked-choice-pill" id="nxCenarioAutoPill"><span>✓ IA escolheu:</span> #101 Eclipse Vulcânico &amp; Faíscas Ouro</div>
          <div class="nx-sub-hint" id="nxCenarioHint">A IA escolheu o cenário ideal para o seu produto. Clique em "Escolher Cenário (105)" para testar outros universos na prévia abaixo.</div>
        </div>

        <!-- PRÉVIA ANIMADA DE 4 SEGUNDOS (0 CRÉDITOS • 3 ÂNGULOS + PRODUTO GRANDE + CENÁRIO AO VIVO!) -->
        <div class="nx-preview-box" id="nxExamplePreviewBox">
          <div class="nx-preview-video-wrap" id="nxPreviewVideoWrap">
            <canvas id="nxLive4sCanvas" width="180" height="320"></canvas>
            <video id="nxExampleVideo" muted loop playsinline autoplay style="display:none;"></video>
          </div>
          <div class="nx-preview-info">
            <span class="nx-preview-badge">▶ Prévia Animada 4s • 3 Ângulos • 0 Créditos</span>
            <div class="nx-preview-title" id="nxPrevModelTitle">6. Vitrine Dinâmica Multi-Ângulos / Hollywood Cut</div>
            <div class="nx-preview-meta" id="nxPrevScenarioLine">🌍 Cenário na prévia: <strong>#101 Eclipse Vulcânico &amp; Faíscas Ouro</strong></div>
            <div class="nx-preview-meta" id="nxPrevModelDesc">Troca de ângulos em tempo real com o seu produto em destaque — mude o cenário acima para ver a prévia se adaptar na hora!</div>
            <div class="nx-preview-meta" id="nxPrevTrackInfo"></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px;">
              <button type="button" class="nx-btn-sm" id="nxBtnMuteExample" style="display:none;">🔇 Ativar Som</button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function populateSelects() {
    const selM = document.getElementById("nxSelectModeloManual");
    const selT = document.getElementById("nxSelectTrilhaManual");
    if (selM) {
      selM.innerHTML = state.modelos
        .map((m) => `<option value="${m.id}">${m.nome}</option>`)
        .join("");
      selM.value = state.modeloManualId;
    }
    if (selT) {
      selT.innerHTML = state.trilhas
        .map((t) => `<option value="${t.id}">${t.nome}</option>`)
        .join("");
      selT.value = state.trilhaManualId;
    }
  }

  // V53: gênero obrigatório da voz = gênero da pessoa/mãos na cena final (beleza/perfumes → feminino; relógios/tech → masculino)
  const NICHE_VOICE_FIXED = { beleza: "female", perfumes: "female", relogios: "male", eletronicos: "male" };
  function enforceVoiceCoherence() {
    const fixed = NICHE_VOICE_FIXED[state.ultimaCategoria];
    const gSel = document.getElementById("inlineVoiceGender");
    if (!fixed || !gSel || gSel.value === fixed) return false;
    gSel.value = fixed;
    gSel.dispatchEvent(new Event("change", { bubbles: true }));
    setTimeout(() => {
      const vSel = document.getElementById("inlineVoiceStyle");
      const p = NICHE_PROFILES[state.ultimaCategoria];
      if (vSel && p && p.voiceGender === fixed && p.voiceStyleId && Array.from(vSel.options).some((o) => o.value === p.voiceStyleId)) vSel.value = p.voiceStyleId;
    }, 60);
    return true;
  }
  window.NEXORA_ENFORCE_VOICE = enforceVoiceCoherence;
  document.addEventListener("click", (e) => {
    if (e.target && e.target.closest && e.target.closest("#btnBuild, #btnBuildMirror, #btnDockBuild")) enforceVoiceCoherence();
  }, true);

  function applySuggestedVoiceForNiche(profile) {
    enforceVoiceCoherence();
    if (state.userTouchedVoice || !profile) return;
    const gSel = document.getElementById("inlineVoiceGender");
    const vSel = document.getElementById("inlineVoiceStyle");
    if (!gSel || !vSel) return;
    if (profile.voiceGender && gSel.value !== profile.voiceGender) {
      gSel.value = profile.voiceGender;
      gSel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    setTimeout(() => {
      if (state.userTouchedVoice) return;
      if (profile.voiceStyleId && Array.from(vSel.options).some((o) => o.value === profile.voiceStyleId)) {
        vSel.value = profile.voiceStyleId;
      }
    }, 30);
  }

  function updateDurationPillsForNiche(profile) {
    const realCutsLabelMap = {
      10: { cuts: "6", pace: "~1,6s cada" },
      15: { cuts: "8-9", pace: "~1,7s cada" },
      20: { cuts: "11-12", pace: "~1,7s cada" },
      30: { cuts: "15-18", pace: "~1,8s cada" }
    };
    document.querySelectorAll(".nx-dur-pill").forEach((pill) => {
      const d = Number(pill.dataset.dur);
      const span = pill.querySelector("span");
      const info = realCutsLabelMap[d];
      if (span && info) {
        span.textContent = `${info.cuts} Cortes • ${info.pace}`;
      }
    });
    const minDurSel = document.getElementById("minDuration");
    if (minDurSel) {
      Array.from(minDurSel.options).forEach((opt) => {
        const d = Number(opt.value);
        const info = realCutsLabelMap[d];
        if (info) {
          opt.textContent = `${d}s (${info.cuts} Cortes)`;
        }
      });
    }
    if (typeof window.__NEXORA_REFRESH_BTN__ === "function") {
      try { window.__NEXORA_REFRESH_BTN__(); } catch {}
    }
  }

  function applyLockedUIState() {
    const profile = window.NEXORA_GET_NICHE_PROFILE();
    const scenObj = getActiveScenarioObj();

    const btnMAuto = document.getElementById("nxBtnModeloAuto");
    const btnMMan = document.getElementById("nxBtnModeloManual");
    const selM = document.getElementById("nxSelectModeloManual");
    const pillM = document.getElementById("nxModeloAutoPill");
    const hintM = document.getElementById("nxModeloHint");

    const btnTAuto = document.getElementById("nxBtnTrilhaAuto");
    const btnTMan = document.getElementById("nxBtnTrilhaManual");
    const selT = document.getElementById("nxSelectTrilhaManual");
    const pillT = document.getElementById("nxTrilhaAutoPill");
    const hintT = document.getElementById("nxTrilhaHint");

    const btnCAuto = document.getElementById("nxBtnCenarioAuto");
    const btnCMan = document.getElementById("nxBtnCenarioManual");
    const pillC = document.getElementById("nxCenarioAutoPill");
    const hintC = document.getElementById("nxCenarioHint");

    const badgeTxt = document.getElementById("nxNicheBadgeTxt");
    const paceTxt = document.getElementById("nxNichePaceTxt");
    if (badgeTxt) badgeTxt.textContent = profile.badge;
    if (paceTxt) paceTxt.textContent = profile.summaryHint;

    const activeModObj = state.modelos.find((m) => Number(m.id) === Number(getActiveModeloPreferido())) || state.modelos[5] || state.modelos[0];
    const activeTrkObj = state.trilhas.find((t) => t.id === getActiveTrilhaPreferida()) || state.trilhas[0];

    // 1) Modelo
    if (state.modoModelo === "melhor_opcao") {
      if (btnMAuto) {
        btnMAuto.disabled = true;
        btnMAuto.classList.add("locked-auto");
        btnMAuto.classList.remove("active");
        btnMAuto.textContent = "✓ Melhor Opção";
      }
      if (btnMMan) btnMMan.classList.remove("active");
      if (selM) selM.style.display = "none";
      if (pillM) {
        pillM.style.display = "block";
        pillM.innerHTML = `<span>✓ IA escolheu (${profile.nome}):</span> ${activeModObj.nome}`;
      }
      if (hintM) hintM.textContent = "Escolha travada pela IA (não gera outras sozinha). Clique em \"Escolher Manual\" só se quiser trocar.";
    } else {
      if (btnMAuto) {
        btnMAuto.disabled = false;
        btnMAuto.classList.remove("locked-auto");
        btnMAuto.textContent = "⭐ Melhor Opção";
      }
      if (btnMMan) btnMMan.classList.add("active");
      if (selM) selM.style.display = "block";
      if (pillM) pillM.style.display = "none";
      if (hintM) hintM.textContent = "Modo manual ativo: o vídeo seguirá exatamente o modelo selecionado acima.";
    }

    // 2) Trilha
    if (state.modoTrilha === "melhor_opcao") {
      if (btnTAuto) {
        btnTAuto.disabled = true;
        btnTAuto.classList.add("locked-auto");
        btnTAuto.classList.remove("active");
        btnTAuto.textContent = "✓ Melhor Opção";
      }
      if (btnTMan) btnTMan.classList.remove("active");
      if (selT) selT.style.display = "none";
      if (pillT) {
        pillT.style.display = "block";
        pillT.innerHTML = `<span>✓ IA escolheu (${profile.nome}):</span> ${activeTrkObj.nome}`;
      }
    } else {
      if (btnTAuto) {
        btnTAuto.disabled = false;
        btnTAuto.classList.remove("locked-auto");
        btnTAuto.textContent = "⭐ Melhor Opção";
      }
      if (btnTMan) btnTMan.classList.add("active");
      if (selT) selT.style.display = "block";
      if (pillT) pillT.style.display = "none";
    }

    // 3) Cenário (105 Universos)
    if (state.modoCenario === "melhor_opcao") {
      if (btnCAuto) {
        btnCAuto.disabled = true;
        btnCAuto.classList.add("locked-auto");
        btnCAuto.classList.remove("active");
        btnCAuto.textContent = "✓ Melhor Opção";
      }
      if (btnCMan) btnCMan.classList.remove("active");
      if (pillC) {
        pillC.style.display = "block";
        pillC.innerHTML = `<span>✓ IA escolheu (${profile.nome}):</span> ${scenObj.name || profile.cenarioNome}`;
      }
      if (hintC) hintC.textContent = "Cenário travado pela IA para o nicho do produto. Clique em \"Escolher Cenário (105)\" se quiser testar outros universos na prévia.";
    } else {
      if (btnCAuto) {
        btnCAuto.disabled = false;
        btnCAuto.classList.remove("locked-auto");
        btnCAuto.textContent = "⭐ Melhor Opção";
      }
      if (btnCMan) btnCMan.classList.add("active");
      if (pillC) {
        pillC.style.display = "block";
        pillC.innerHTML = `<span>🎨 Cenário manual ativo:</span> ${scenObj.name}`;
      }
      if (hintC) hintC.textContent = "Escolha qualquer um dos 105 Universos na lista logo abaixo — a prévia de 4 segundos muda ao vivo!";
    }

    // 4) Bloco da Prévia 4s
    const titleEl = document.getElementById("nxPrevModelTitle");
    const scenEl = document.getElementById("nxPrevScenarioLine");
    const descEl = document.getElementById("nxPrevModelDesc");
    const trackEl = document.getElementById("nxPrevTrackInfo");

    if (titleEl) titleEl.textContent = `${activeModObj.nome}`;
    if (scenEl) {
      const modoC = state.modoCenario === "manual" ? "Manual" : "Melhor Opção IA";
      scenEl.innerHTML = `🌍 Cenário na prévia (${modoC}): <strong>${scenObj.name}</strong>`;
    }
    if (descEl) {
      descEl.innerHTML =
        `Nicho: <strong>${profile.badge}</strong> • Ritmo: <strong>${profile.pacing === "gentle" ? "Suave & Natural (~1,9s/corte)" : "Dinâmico & Cadenciado (~1,6s/corte)"}</strong>.<br/>` +
        `Animação de 3 ângulos com o seu produto em destaque (<strong>0 créditos</strong>) — 100% fiel no vídeo final.`;
    }
    if (trackEl) {
      const fonteLbl =
        state.fonteTrilha === "mute"
          ? "Sem música"
          : state.fonteTrilha === "instant"
            ? "MP3 Local Grátis (R$ 0,00)"
            : state.fonteTrilha === "fast"
              ? "IA Rápida (~12s)"
              : "Google Lyria 2 Pro";
      trackEl.innerHTML = `🎵 Trilha adaptada: <strong>${activeTrkObj.nome}</strong> (${fonteLbl})`;
    }

    updateDurationPillsForNiche(profile);

    if (hintT && !state.synthPlaying && !state.previewAudioEl) {
      hintT.textContent = "Clique em \"🔊 Ouvir Trilha\" para testar o ritmo em 0 segundos (0 créditos).";
    }
    notifySummaryUpdate();
  }

  function syncAutoScenarioToCatalog(profile) {
    if (!profile || state.modoCenario !== "melhor_opcao") return;
    state.cenarioAutoTravadoId = profile.cenarioId || 101;
    if (typeof window.__NEXORA_SET_VIDEO_MODEL_BY_ID__ === "function") {
      try { window.__NEXORA_SET_VIDEO_MODEL_BY_ID__(state.cenarioAutoTravadoId, true); } catch {}
    }
  }

  function updateCategoryAutoLockIfChanged(forceUpdate = false) {
    const prod = getProductInfoFromDOM();
    const cat = detectNicheFromText(prod.nome, prod.detalhes);
    if (!forceUpdate && cat === state.ultimaCategoria) return;
    state.ultimaCategoria = cat;
    const profile = NICHE_PROFILES[cat] || NICHE_PROFILES.universal;
    state.modeloAutoTravadoId = profile.modeloId;
    state.trilhaAutoTravadaId = profile.trilhaId;
    syncAutoScenarioToCatalog(profile);
    applySuggestedVoiceForNiche(profile);
    applyLockedUIState();
  }

  window.__NEXORA_APPLY_NICHE__ = () => updateCategoryAutoLockIfChanged(true);

  // Chamado pelo index.html toda vez que o usuário escolhe um dos 105 cenários manualmente!
  window.__NEXORA_ON_SCENARIO_CHANGE__ = (vidModel, isFromAuto = false) => {
    if (!isFromAuto) {
      state.modoCenario = "manual";
      state.cenarioManualObj = vidModel;
    }
    applyLockedUIState();
  };

  function bindPanelEvents() {
    const btnMAuto = document.getElementById("nxBtnModeloAuto");
    const btnMMan = document.getElementById("nxBtnModeloManual");
    const selM = document.getElementById("nxSelectModeloManual");

    const btnTAuto = document.getElementById("nxBtnTrilhaAuto");
    const btnTMan = document.getElementById("nxBtnTrilhaManual");
    const selT = document.getElementById("nxSelectTrilhaManual");
    const selFonte = document.getElementById("nxSelectFonteTrilha");
    loadTrackCatalog();

    const btnCAuto = document.getElementById("nxBtnCenarioAuto");
    const btnCMan = document.getElementById("nxBtnCenarioManual");
    const catDetails = document.getElementById("nxManualCatalogDetails");

    const hintT = document.getElementById("nxTrilhaHint");
    const btnOuvir = document.getElementById("nxBtnOuvirTrilha");
    const btnUpMp3 = document.getElementById("nxBtnUploadMp3Unified");
    const btnClrMp3 = document.getElementById("nxBtnClearMp3Unified");
    const legacyMp3Inp = document.getElementById("customAudioFile");
    const legacyMusicSel = document.getElementById("musicPreset");

    ["inlineVoiceGender", "inlineVoiceStyle"].forEach((id) => {
      document.getElementById(id)?.addEventListener("mousedown", () => { state.userTouchedVoice = true; });
      document.getElementById(id)?.addEventListener("touchstart", () => { state.userTouchedVoice = true; }, { passive: true });
    });

    btnMAuto?.addEventListener("click", () => {
      if (state.modoModelo === "melhor_opcao") return;
      state.modoModelo = "melhor_opcao";
      updateCategoryAutoLockIfChanged(true);
    });

    btnMMan?.addEventListener("click", () => {
      state.modoModelo = "manual";
      applyLockedUIState();
    });

    selM?.addEventListener("change", () => {
      state.modeloManualId = selM.value;
      applyLockedUIState();
    });

    btnTAuto?.addEventListener("click", () => {
      if (state.modoTrilha === "melhor_opcao") return;
      stopAnyTrackPreview();
      state.modoTrilha = "melhor_opcao";
      updateCategoryAutoLockIfChanged(true);
    });

    btnTMan?.addEventListener("click", () => {
      stopAnyTrackPreview();
      state.modoTrilha = "manual";
      applyLockedUIState();
    });

    selT?.addEventListener("change", () => {
      stopAnyTrackPreview();
      state.trilhaManualId = selT.value;
      applyLockedUIState();
    });

    btnCAuto?.addEventListener("click", () => {
      if (state.modoCenario === "melhor_opcao") return;
      state.modoCenario = "melhor_opcao";
      const prof = window.NEXORA_GET_NICHE_PROFILE();
      syncAutoScenarioToCatalog(prof);
      if (catDetails) catDetails.open = false;
      applyLockedUIState();
    });

    btnCMan?.addEventListener("click", () => {
      state.modoCenario = "manual";
      if (catDetails) {
        catDetails.open = true;
        catDetails.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      applyLockedUIState();
    });

    selFonte?.addEventListener("change", () => {
      stopAnyTrackPreview();
      state.fonteTrilha = selFonte.value === "mute" ? "mute" : "instant";
      syncLegacyMusicEngine();
      if (legacyMusicSel) {
        if (state.fonteTrilha === "mute") legacyMusicSel.value = "mute";
        else if (legacyMusicSel.value === "mute") legacyMusicSel.value = "hollywood_luxury";
      }
      applyLockedUIState();
    });

    btnUpMp3?.addEventListener("click", () => {
      legacyMp3Inp?.click();
    });

    legacyMp3Inp?.addEventListener("change", () => {
      stopAnyTrackPreview();
      const f = legacyMp3Inp.files && legacyMp3Inp.files[0];
      if (f) {
        if (btnUpMp3) {
          btnUpMp3.textContent = `✓ MP3: ${f.name.slice(0, 18)}`;
          btnUpMp3.classList.add("nx-upload-ok");
        }
        if (btnClrMp3) btnClrMp3.style.display = "inline-flex";
        if (hintT) hintT.textContent = `✅ Sua trilha própria "${f.name}" está ativa (0 créditos)!`;
      }
      notifySummaryUpdate();
    });

    btnClrMp3?.addEventListener("click", () => {
      stopAnyTrackPreview();
      if (legacyMp3Inp) {
        legacyMp3Inp.value = "";
        legacyMp3Inp.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (legacyMusicSel && legacyMusicSel.value === "custom") {
        legacyMusicSel.value = state.fonteTrilha === "mute" ? "mute" : "hollywood_luxury";
      }
      if (btnUpMp3) {
        btnUpMp3.textContent = "📁 Subir Meu MP3 (0 cr)";
        btnUpMp3.classList.remove("nx-upload-ok");
      }
      if (btnClrMp3) btnClrMp3.style.display = "none";
      applyLockedUIState();
    });

    btnOuvir?.addEventListener("click", async () => {
      if (state.synthPlaying || (state.previewAudioEl && !state.previewAudioEl.paused)) {
        stopAnyTrackPreview();
        if (hintT) hintT.textContent = "Prévia pausada. Clique em \"🔊 Ouvir Trilha\" para testar novamente (0 créditos).";
        return;
      }

      const customFile = legacyMp3Inp?.files && legacyMp3Inp.files[0];
      if (customFile && legacyMusicSel?.value === "custom") {
        const u = URL.createObjectURL(customFile);
        const audio = new Audio(u);
        state.previewAudioEl = audio;
        btnOuvir.textContent = "⏹️ Parar Trilha";
        btnOuvir.classList.add("nx-playing-now");
        if (hintT) hintT.textContent = `🔊 Ouvindo seu MP3: ${customFile.name} (0 créditos)`;
        audio.onended = () => stopAnyTrackPreview();
        audio.play().catch(() => stopAnyTrackPreview());
        return;
      }

      const activeId = getActiveTrilhaPreferida();
      const trkObj = state.trilhas.find((t) => t.id === activeId) || state.trilhas[0];
      const mp3Candidates = [trkObj?.arquivoPreviewMp3 || "", "tracks/trap-pesado.mp3"].filter(Boolean);
      for (const relMp3 of mp3Candidates) {
        try {
          const check = await fetch(`./${relMp3.replace(/^\/+/, "")}`);
          const ct = String(check.headers.get("content-type") || "").toLowerCase();
          if (check.ok && !ct.includes("text/html")) {
            const blobUrl = URL.createObjectURL(await check.blob());
            const audio = new Audio(blobUrl);
            state.previewAudioEl = audio;
            btnOuvir.textContent = "⏹️ Parar Trilha";
            btnOuvir.classList.add("nx-playing-now");
            if (hintT) hintT.textContent = `🔊 Ouvindo MP3 local grátis (${relMp3} • R$ 0,00)`;
            audio.onended = () => stopAnyTrackPreview();
            audio.play().catch(() => stopAnyTrackPreview());
            return;
          }
        } catch {}
      }

      btnOuvir.textContent = "⏹️ Parar Prévia";
      btnOuvir.classList.add("nx-playing-now");
      if (hintT) {
        hintT.textContent = `🔊 Prévia instantânea: ${trkObj.nome} (0s • 0 créditos). A trilha completa Lyria 2 entra no vídeo final!`;
      }
      playInstantStyleSynth(activeId, () => {
        if (hintT) hintT.textContent = `✓ Estilo "${trkObj.nome}" selecionado. Trilha completa Lyria 2 será gerada com o vídeo.`;
      });
    });

    let catTimer = null;
    ["inlineProductName", "productDetailHint"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        clearTimeout(catTimer);
        catTimer = setTimeout(() => updateCategoryAutoLockIfChanged(false), 320);
      });
      document.getElementById(id)?.addEventListener("change", () => {
        updateCategoryAutoLockIfChanged(false);
      });
    });
  }

  // V54: catálogo local de 200 trilhas livres (CC0 / Domínio Público) agrupadas por categoria — tracks/catalog.js
  const TRACK_CATEGORY_LABELS = {
    veo: "🎬 Veo Comercial (instrumentais reais • sem voz)",
    gym: "🏋️ Academia & Treino (Tech-House / Phonk-House)", sport: "🏃 Esporte ao Ar Livre (Electro-Pop)",
    luxo: "💎 Luxo & Cinemático", energetico: "⚡ Energético & Pop", tech: "🤖 Tech & Eletrônico", beleza: "💄 Beleza & Moda",
    "cozinha-casa": "🏠 Cozinha & Casa", fitness: "🏋️ Fitness & Suplementos", automotivo: "🏎️ Automotivo & Phonk",
    calma: "🌙 Calmas (somente bebê / sono / meditação)"
  };
  const NICHE_TO_TRACK_CATEGORY = {
    moda_feminina: "beleza", beleza: "beleza", perfumes: "luxo", relogios: "luxo", oculos: "luxo", calcados: "fitness",
    eletronicos: "tech", tech: "tech", suplementos: "fitness", fitness: "fitness", ferramentas: "tech", automotivo: "automotivo",
    cozinha: "cozinha-casa", casa: "cozinha-casa", pet: "cozinha-casa", brinquedos: "energetico", universal: "energetico"
  };
  function catalogTracks() {
    const c = window.NEXORA_TRACK_CATALOG;
    return c && Array.isArray(c.tracks) ? c.tracks : [];
  }
  function trackCategoryForNiche() {
    const txt = `${document.getElementById("inlineProductName")?.value || ""} ${document.getElementById("productDetailHint")?.value || ""}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (/\b(carro|automotiv|moto|pneu|veicul|volante|farol|painel automotivo)/.test(txt)) return "automotivo";
    if (/\b(cozinha|panela|frigideira|utensilio|airfryer|air fryer|talher|marmita)/.test(txt)) return "cozinha-casa";
    if (/\b(ferramenta|furadeira|parafusadeira|chaves?|alicate|serra|martelo)/.test(txt)) return "tech";
    return NICHE_TO_TRACK_CATEGORY[state.ultimaCategoria] || "energetico";
  }
  // v148: modo automático TRAVADO em faixas comprovadamente rápidas/alegres/comerciais (pop/eletrônico): BPM medido 115–165, brilho (centroide ≥ 1150 Hz), batida marcada, sem orquestral/grave pesado/cinematográfico lento
  const PROVEN_BAD_RX = /(orchestr|epic|dramatic|cinematic|slow|dark|bass|trap|heavy|drone|ambient|piano|strings|sad|funeral|suspense|tension|lofi|chill|calm|soft)/i;
  // v150: blocklist dura (inclui veo-34) + pool restrito a batida percussiva rápida real (punch ≥ 1,8/s, BPM 115–165, brilho ≥ 1150 Hz)
  const TRACK_BLOCKLIST = /(^|\/)(veo-34)\.mp3$/i;
  function provenFastPool() {
    if (v168Tracks().length) return v168Tracks().map((t) => t.file); // v168: catálogo novo já vetado (energia/BPM medidos no script)
    const base = catalogTracks().filter((t) => t.energetic === true && !t.excluded && t.auto !== false && !TRACK_BLOCKLIST.test(String(t.file || "")) && !PROVEN_BAD_RX.test(String((t.mood || "") + " " + (t.tags || []).join(" ") + " " + (t.title || ""))));
    const strict = base.filter((t) => Number(t.bpm) >= 122 && Number(t.bpm) <= 135 && Number(t.centroid) >= 1150 && Number(t.punch) >= 1.8).map((t) => t.file); // v164: só 122–135 BPM, pop/eletrônico vibrante
    if (strict.length >= 4) return strict;
    const mid = base.filter((t) => Number(t.bpm) >= 122 && Number(t.bpm) <= 135 && Number(t.punch) >= 1.4).map((t) => t.file);
    if (mid.length >= 4) return mid;
    return base.filter((t) => Number(t.bpm) >= 118 && Number(t.bpm) <= 140 && Number(t.punch) >= 1.4).map((t) => t.file);
  }
  // v167: trilhas comerciais novas (tools/gen-tracks.cjs): Fitness/Academia/Esporte → gym/sport (126–130 BPM); relógios/tech/beleza → Luxury Groove (124 BPM)
  function productTextNorm() { return ((document.getElementById("inlineProductName")?.value || "") + " " + (document.getElementById("productDetailHint")?.value || "")).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  // v168: biblioteca de 100 trilhas (track-001..100): pool por nicho (campo niches), nunca fora do catálogo vetado
  function v168Tracks() { return catalogTracks().filter((t) => t.v168 === true && t.auto !== false && !t.excluded); }
  function v168NicheKey() {
    const txt = productTextNorm(), cat = String(state.ultimaCategoria || "");
    if (/(suplement|whey|creatina|vitamina|colageno|proteina)/.test(txt)) return "suplementos";
    if (/(tenis|sapato|sapatilha|sandalia|chinelo|bota|calcado)/.test(txt)) return "calcados";
    if (/(legging|macaquinho|top fitness|conjunto|vestido|camiseta|blusa|roupa|biquini|moletom|jaqueta)/.test(txt)) return "moda_feminina";
    if (/(fitness|academia|treino|esport|corrida|yoga|gym|workout)/.test(txt)) return "fitness";
    if (/(relogio|watch)/.test(txt)) return "relogios";
    if (/(perfume|colonia)/.test(txt)) return "perfumes";
    if (/(oculos)/.test(txt)) return "oculos";
    if (/(maquiagem|skincare|beleza|unha|cabelo|batom|esmalte|alicate)/.test(txt)) return "beleza";
    if (/(liquidific|cozinha|panela|cafeteira|garrafa|airfryer|air fryer|mixer)/.test(txt)) return "cozinha";
    if (/(pet|cachorro|gato)/.test(txt)) return "pet";
    if (/(brinquedo|infantil)/.test(txt)) return "brinquedos";
    if (/(ferramenta|furadeira|parafusadeira)/.test(txt)) return "ferramentas";
    if (/(carro|automotiv|moto|pneu)/.test(txt)) return "automotivo";
    if (/(fone|gadget|smart|tech|eletronic|carregador)/.test(txt)) return "tech";
    return NICHE_TO_TRACK_CATEGORY[cat] ? (cat === "universal" ? "universal" : cat) : "universal";
  }
  function v168NichePool() {
    const all = v168Tracks(); if (!all.length) return [];
    const key = v168NicheKey();
    let pool = all.filter((t) => (t.niches || []).includes(key));
    if (pool.length < 8) pool = all.filter((t) => (t.niches || []).includes("universal") || pool.includes(t));
    if (pool.length < 8) pool = all;
    // v186: suplementos/fitness/calçados esportivos → trap esportivo / rock industrial percussivo, 128–142 BPM, gancho imediato (energética + punch alto)
    if (key === "suplementos" || key === "fitness" || key === "calcados") {
      // v189: 135–155 BPM (gancho em 0s); cai para 128–155 só se o nicho não tiver 3 faixas
      const hot = pool.filter((t) => Number(t.bpm) >= 135 && Number(t.bpm) <= 155 && t.energetic === true && Number(t.punch || 0) >= 6);
      const hot2 = hot.length >= 3 ? hot : pool.filter((t) => Number(t.bpm) >= 135 && Number(t.bpm) <= 155 && t.energetic === true);
      const hot3 = hot2.length >= 3 ? hot2 : pool.filter((t) => Number(t.bpm) >= 128 && Number(t.bpm) <= 155 && t.energetic === true);
      if (hot3.length >= 3) pool = hot3;
    }
    // V5.2: trilha intensa/energética em TODOS os nichos (exceto bebê/relax): nunca faixas lentas — energetic:true e >= 120 BPM, com batida para sincronizar os cortes
    if (!isCalmProductNow()) {
      const hotAll = pool.filter((t) => t.energetic === true && Number(t.bpm) >= 120);
      if (hotAll.length >= 3) pool = hotAll;
    }
    return pool.map((t) => t.file);
  }
  function v167NichePool() {
    if (v168Tracks().length) return v168NichePool();
    const txt = productTextNorm(), cat = String(state.ultimaCategoria || "");
    const ok = (t) => t.v167 === true && !t.excluded && t.auto !== false;
    let want = "";
    if (/(fitness|academia|treino|esport|corrida|running|legging|macaquinho|suplex|conjunto de treino|top fitness|yoga|gym|workout|tenis|sapatilha)/.test(txt) || cat === "fitness" || cat === "calcados") want = "fit";
    else if (/(relogio|watch|perfume|beleza|maquiagem|skincare|gadget|smartwatch|fone)/.test(txt) || ["relogios", "beleza", "tech", "eletronicos", "perfumes", "oculos"].includes(cat)) want = "lux";
    if (!want) return [];
    return catalogTracks().filter((t) => ok(t) && (want === "fit" ? (t.category === "gym" || t.category === "sport") : t.category === "luxo")).map((t) => t.file);
  }
  function isCalmProductNow() {
    return /\b(bebe|baby|recem|sono|dormir|meditac\w*|relax\w*|aromaterapia|mindful)\b/.test(((document.getElementById("inlineProductName")?.value || "") + " " + (document.getElementById("productDetailHint")?.value || "")).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase());
  }
  function pickPreselectedTrack(forceNew) {
    const v167 = isCalmProductNow() ? [] : v167NichePool();
    const pool = v167.length ? v167 : provenFastPool();
    if (!pool.length) return "";
    const cur = window.__nxPreselectedTrack || "";
    if (cur && !forceNew && pool.includes(cur)) return cur;
    const used = getUsedList(STORAGE_USED_TRACKS);
    const fresh = pool.filter((p) => p !== cur && !used.includes(p));
    const cand = fresh.length ? fresh : pool.filter((p) => p !== cur);
    const pickFrom = cand.length ? cand : pool;
    window.__nxPreselectedTrack = pickFrom[Math.floor(Math.random() * pickFrom.length)];
    return window.__nxPreselectedTrack;
  }
  function updateTrackPreview(forceNew) {
    const sel = document.getElementById("nxSelectFonteTrilha");
    if (!sel) return;
    let box = document.getElementById("nxTrackPreview");
    if (!box) {
      box = document.createElement("div");
      box.id = "nxTrackPreview";
      box.className = "nx-audio-bar";
      box.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px;";
      box.innerHTML = '<span id="nxTrackPreviewName" style="font-size:11.5px;color:#cbd5e1;flex:1 1 100%;"></span><audio id="nxTrackPreviewAudio" controls preload="none" style="flex:1;min-width:160px;height:34px;"></audio><button type="button" class="nx-btn-sm" id="nxBtnTrocarTrilha">🔄 Trocar trilha</button>';
      const bar = sel.closest(".nx-audio-bar") || sel.parentElement;
      bar.parentElement.insertBefore(box, bar.nextSibling);
      box.querySelector("#nxBtnTrocarTrilha").addEventListener("click", () => { pickPreselectedTrack(true); updateTrackPreview(false); });
      sel.addEventListener("change", () => updateTrackPreview(false));
    }
    const nameEl = box.querySelector("#nxTrackPreviewName");
    const audio = box.querySelector("#nxTrackPreviewAudio");
    const btn = box.querySelector("#nxBtnTrocarTrilha");
    const v = sel.value;
    let file = "";
    if (v === "mute") { box.style.display = "none"; try { audio.pause(); } catch {} return; }
    if (String(v).startsWith("nxproc:") || (v === "instant" && !isCalmProductNow())) { box.style.display = "none"; try { audio.pause(); } catch {} window.__nxPreselectedTrack = ""; return; } // v171: trilha procedural é gerada na hora
    box.style.display = "flex";
    if (String(v).startsWith("tracks/")) { file = v; btn.style.display = "none"; }
    else if (isCalmProductNow()) { box.style.display = "none"; window.__nxPreselectedTrack = ""; return; }
    else { file = pickPreselectedTrack(Boolean(forceNew)); btn.style.display = ""; }
    if (!file) { box.style.display = "none"; return; }
    const meta = catalogTracks().find((t) => t.file === file) || {};
    nameEl.textContent = "🎵 Trilha desta geração: " + file.replace(/^tracks\//, "").replace(/\.mp3$/, "") + (meta.bpm ? " • " + Math.round(meta.bpm) + " BPM" : "") + " — ouça antes de gerar; use \"Trocar\" ou escolha outra no seletor";
    if (audio.getAttribute("data-file") !== file) { try { audio.pause(); } catch {} audio.src = "./" + file; audio.setAttribute("data-file", file); }
  }
  window.NX_REPICK_TRACK = function () { if (document.getElementById("nxSelectFonteTrilha")?.value === "instant") { window.__nxPreselectedTrack = ""; updateTrackPreview(true); } };
  function renderCatalogSelect() {
    const sel = document.getElementById("nxSelectFonteTrilha");
    if (!sel) return;
    const list = catalogTracks();
    const keep = sel.value || "instant";
    sel.innerHTML = "";
    const auto = document.createElement("option");
    auto.value = "instant";
    auto.textContent = "🎛️ Automático por Nicho (12 Presets de Comercial TV • R$ 0,00)"; const _legacyAuto = v168Tracks().length ? `🎲 Automático Inteligente por Nicho (${v168Tracks().length} Trilhas em Alta • R$ 0,00)` : `💿 Trilha Local Grátis (escolhida pelo nicho • sorteia entre ${list.length} • R$ 0,00)`;
    sel.appendChild(auto);
    { // v171: 12 presets procedurais de comercial de TV (48 kHz estéreo)
      const pg = document.createElement("optgroup"); pg.label = "🎛️ Presets de Comercial TV (procedural 48 kHz)";
      Object.keys(TV_PRESETS).forEach((k) => { const o = document.createElement("option"); o.value = "nxproc:" + k; o.textContent = TV_PRESETS[k].name + " · " + TV_PRESETS[k].bpm + " BPM"; pg.appendChild(o); });
      sel.appendChild(pg);
    }
    const v168List = v168Tracks();
    const catKeys = v168List.length ? [...new Set(v168List.map((t) => t.category))] : Object.keys(TRACK_CATEGORY_LABELS);
    catKeys.forEach((cat) => {
      const items = v168List.length ? v168List.filter((t) => t.category === cat) : list.filter((t) => (t.mood === "calm" ? "calma" : t.category) === cat);
      if (!items.length) return;
      const og = document.createElement("optgroup");
      og.label = `${TRACK_CATEGORY_LABELS[cat] || ("🎵 " + cat)} (${items.length})`;
      items.forEach((t) => {
        const o = document.createElement("option");
        o.value = t.file;
        o.textContent = t.v168 ? `${String(t.id || "").replace("track-", "#")} · ${String(t.title || "").slice(0, 36)}${t.bpm ? " · " + t.bpm + " BPM" : ""}` : `${t.file.replace(/^tracks\//, "").replace(/\.mp3$/, "")} — ${String(t.title || "").slice(0, 38)}`;
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
    const mute = document.createElement("option");
    mute.value = "mute";
    mute.textContent = "🔇 Sem Música (Somente Voz / Efeitos)";
    sel.appendChild(mute);
    sel.value = [...sel.options].some((o) => o.value === keep) ? keep : "instant";
    try { updateTrackPreview(false); } catch (e) { console.warn("[v148] preview de trilha:", e); }
  }
  function loadTrackCatalog() {
    if (catalogTracks().length) { renderCatalogSelect(); return; }
    const sc = document.createElement("script");
    sc.src = "tracks/catalog.js";
    sc.onload = renderCatalogSelect;
    document.head.appendChild(sc);
  }

  // V54: escolhe do catálogo (200 trilhas CC0): trilha manual > categoria do nicho; nunca repete a última usada
  function localTrackCandidates(id, trk) {
    const used = getUsedList(STORAGE_USED_TRACKS);
    const last = used[used.length - 1];
    const shuffle = (arr) => arr.slice().sort(() => Math.random() - 0.5);
    const manual = document.getElementById("nxSelectFonteTrilha")?.value;
    const all = catalogTracks().filter((t) => !t.excluded && t.auto !== false).map((t) => t.file);
    const out = [];
    const preSel = (!(manual && String(manual).startsWith("tracks/")) && manual !== "mute" && !isCalmProductNow()) ? (window.__nxPreselectedTrack || "") : "";
    if (manual && String(manual).startsWith("tracks/")) out.push(manual);
    else if (preSel) out.push(preSel);
    const cat = trackCategoryForNiche();
    // Trilha de comercial de TV: SOMENTE faixas alegres/dinâmicas; calmas apenas para bebê, sono ou meditação
    const calmNiche = /\b(bebe|baby|recem|sono|dormir|meditac\w*|relax\w*|aromaterapia|mindful)\b/.test(`${document.getElementById("inlineProductName")?.value || ""} ${document.getElementById("productDetailHint")?.value || ""}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
    // Só faixas alegres/comerciais (upbeat/happy/bright/commercial/energetic/pop). NUNCA suspense/dark/tension/mystery/horror/sad/ambient no sorteio automático.
    const BAD_MOOD_RX = /(funeral|sad|melancholic|slow|dark|horror|gloom|somber|velorio|lento|triste|sombrio|downbeat|lofi|dramatic|epic|orchestral|cinematic|suspense|ambient|deep.?house|bass|trap|heavy|drone|boss|distort|metal|industrial|mystery|tension|creep|eerie|sombr|ghost|battle|doom|rock|aggress|intense|evil|fight|combat)/i;
    // v143: modo automático = SÓ trilhas upbeat/energéticas/comerciais (115–130 BPM, batida marcada). Lentas/calmas/ambient/melancólicas/orquestrais ficam FORA do automático (exceto nicho bebê/sono).
    const SLOW_TAG_RX = /(ambient|piano|strings|jazz|bells|fantasy|rpg|adventure|space|soft|calm|lofi|chill|acoustic|classical|relax|lullaby|meditat|slow|sleep|sad|melanchol|nostalg|romantic|waltz|folk|lento|suave)/i;
    const trackOk = (t) => !t.excluded && t.auto !== false && (!t.duration || Number(t.duration) >= 8.5) && !BAD_MOOD_RX.test(`${t.mood || ""} ${(t.tags || []).join(" ")} ${t.title || ""}`) && (calmNiche || (t.mood !== "calm" && !SLOW_TAG_RX.test(`${(t.tags || []).join(" ")} ${t.title || ""}`)));
    const ENERGETIC_TAG_RX = /(electronic|synth|beats?|techno|funky|house|edm|dance|pop|upbeat|happy|drums?|commercial|veo|groove|percussion|funk)/i;
    const moodOk = (t) => trackOk(t) && (calmNiche ? t.mood === "calm" : (/^(upbeat|happy|bright|commercial|energetic|pop)$/.test(t.mood || "") || !t.mood));
    const inCat = catalogTracks().filter((t) => t.category === cat && moodOk(t)).map((t) => t.file);
    const allMood = catalogTracks().filter(moodOk).map((t) => t.file);
    // V130: prioridade máxima para faixas alegres/upbeat/pop sem dramático/velório
    const happyPool = catalogTracks().filter((t) => /^(upbeat|happy|bright|energetic|pop)$/.test(t.mood || "") && trackOk(t)).map((t) => t.file);
    const veoPool = catalogTracks().filter((t) => t.category === "veo" && trackOk(t)).map((t) => t.file);
    // v145: o catálogo foi MEDIDO (ffmpeg: RMS ≥ 0,20 e andamento ≥ 105 BPM) e as faixas agitadas ficaram marcadas com energetic:true — o automático usa SÓ elas (sem piano/ambient/suave)
    const v167Pool = calmNiche ? [] : v167NichePool();
    const measuredPool = calmNiche ? [] : (v167Pool.length ? v167Pool : provenFastPool()); // v148: pool travado em faixas rápidas/alegres/pop
    const strongPool = catalogTracks().filter((t) => trackOk(t) && /^(upbeat|happy|bright|energetic|pop)$/.test(t.mood || "") && ENERGETIC_TAG_RX.test(`${(t.tags || []).join(" ")} ${t.title || ""}`)).map((t) => t.file);
    const pool = (v167Pool.length && measuredPool.length) ? measuredPool : measuredPool.length >= 8 ? measuredPool : strongPool.length >= 4 ? strongPool : happyPool.length >= 4 ? happyPool : (inCat.length >= 4 ? inCat : (veoPool.length >= 4 ? veoPool : (allMood.length ? allMood : all)));
    const notLast = pool.filter((p) => p !== last);
    out.push(...shuffle(notLast.filter((p) => !used.includes(p))), ...shuffle(notLast.filter((p) => used.includes(p))));
    const slug = String(id || "").replace(/_/g, "-");
    // v143: sem fallbacks cegos (trap-pesado etc.) — só faixas já filtradas como energéticas
    out.push(...shuffle(veoPool.filter((p) => !out.includes(p))));
    const bannedFiles = new Set(catalogTracks().filter((t) => !t.v168 && !trackOk(t)).map((t) => t.file)); // v168: faixas novas já vetadas
    return [...new Set(out.filter((f) => f && (f === manual || f === preSel || !bannedFiles.has(f))))];
  }

  // ===========================================================================
  // V55: CAPTURA 1-CLIQUE — receptor do Bookmarklet (#nexora_import=<JSON>) + galeria rápida + proxy anti-CORS
  // ===========================================================================
  (function installCaptureReceiver() {
    const $ = (id) => document.getElementById(id);
    const capStatus = (msg, color) => { const e = $("nxCaptureStatus"); if (e) { e.textContent = msg || ""; e.style.color = color || "#94a3b8"; } };
    const cleanText = (t, max) => {
      let v = String(t || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").replace(/\s+/g, " ").trim();
      v = v.replace(/^\s*(este|esse|esta|essa|aquele|aquela)\s+/i, "").replace(/\s*[|\-–]\s*(TikTok( Shop)?|Shopee|Mercado Livre|Amazon).*$/i, "");
      if (typeof window.NX_CLEAN_COPY === "function") { try { v = window.NX_CLEAN_COPY(v) || v; } catch {} }
      return v.slice(0, max);
    };
    const setField = (id, val) => {
      const el = $(id);
      if (!el || !val) return;
      el.value = val;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };
    function dataUrlToFile(dataUrl, name) {
      const comma = dataUrl.indexOf(",");
      const mime = (dataUrl.slice(0, comma).match(/:(.*?);/) || [])[1] || "image/jpeg";
      const bin = atob(dataUrl.slice(comma + 1));
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new File([arr], name, { type: mime });
    }
    // fetch direto; se o CDN bloquear (CORS/hotlink), cai automaticamente no proxy do Worker
    async function proxyToFile(url, name) {
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "proxy_image", task: "proxy_image", url }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.dataUrl) throw new Error(data.error || `proxy HTTP ${res.status}`);
      return dataUrlToFile(data.dataUrl, name);
    }
    async function imageUrlToFile(url, name, inlineDataUrl) {
      if (inlineDataUrl && /^data:image\//.test(inlineDataUrl)) { try { return dataUrlToFile(inlineDataUrl, name); } catch {} }
      try {
        const r = await fetch(url, { mode: "cors", referrerPolicy: "no-referrer" });
        const blob = r.ok ? await r.blob() : null;
        if (blob && /^image\//.test(blob.type) && blob.size > 4000) return new File([blob], name, { type: blob.type });
      } catch {}
      return proxyToFile(url, name);
    }
    // Reduz uma imagem (File) para um DataURL JPEG pequeno (para a visão do Gemini)
    async function compactDataUrl(file, max = 512) {
      const bmp = await createImageBitmap(file);
      const sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.max(16, Math.round(bmp.width * sc));
      c.height = Math.max(16, Math.round(bmp.height * sc));
      const g = c.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(bmp, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.8);
    }
    async function postJson(payload) {
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      return data;
    }
    // Gemini: quais fotos têm APENAS UMA unidade do produto? (fundo branco NÃO basta — kit com 3 cores também tem fundo branco)
    async function pickSingleUnit(files) {
      const images = [];
      for (const f of files) images.push(await compactDataUrl(f, 512));
      return postJson({ task: "pick_single_unit_photo", action: "pick_single_unit_photo", images });
    }
    // true = foto com várias unidades/cores; false = 1 unidade; null = não deu para saber
    window.NX_CHECK_MULTI = async function (dataUrlOrFile) {
      try {
        let du = dataUrlOrFile;
        if (typeof du !== "string") du = await compactDataUrl(du, 512);
        else if (du.length > 600000) {
          const blob = await (await fetch(du)).blob();
          du = await compactDataUrl(new File([blob], "a.png", { type: blob.type }), 512);
        }
        const r = await postJson({ task: "pick_single_unit_photo", action: "pick_single_unit_photo", images: [du] });
        if (!r.ok) return null;
        if ((r.multiUnitIndexes || []).includes(0)) return true;
        if ((r.singleUnitIndexes || []).includes(0)) return false;
        return null;
      } catch { return null; }
    }
    // Trava de valor: depois que a IA grava nome/macro/descrição, NENHUM outro código (reset do upload, troca de nicho,
    // refreshVisualFields...) consegue apagar ou sobrescrever por 2 min — só o usuário (evento confiável) destrava.
    const NX_FIELD_IDS = ["inlineProductName", "productDetailHint", "macroTarget"];
    const nxValDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    let nxBypass = false;
    function lockField(el) {
      if (!el || el.__nxLocked) return;
      Object.defineProperty(el, "value", {
        configurable: true,
        get() { return nxValDesc.get.call(this); },
        set(v) { if (!nxBypass && (this.__nxLockUntil || 0) > Date.now()) return; nxValDesc.set.call(this, v); },
      });
      el.__nxLocked = true;
    }
    function forceSetField(id, val) {
      const el = $(id);
      if (!el || !val) return false;
      lockField(el);
      nxBypass = true;
      try { nxValDesc.set.call(el, val); } finally { nxBypass = false; }
      el.__nxLockUntil = Date.now() + 600000;
      el.dataset.nxAuto = "1";
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    window.NX_LOCK_SET = forceSetField;
    window.NX_UNLOCK_FIELDS = () => NX_FIELD_IDS.forEach((id) => { const el = $(id); if (el) el.__nxLockUntil = 0; });
    document.addEventListener("input", (e) => { if (e.isTrusted && e.target && NX_FIELD_IDS.includes(e.target.id)) e.target.__nxLockUntil = 0; }, true);
    document.addEventListener("change", (e) => { if (e.isTrusted && e.target && e.target.id === "productImg") { window.NX_UNLOCK_FIELDS(); window.NX_NEEDS_FRONT_PHOTO = false; } }, true);
    document.addEventListener("click", (e) => { if (e.isTrusted && e.target && e.target.closest && e.target.closest(".nx-vault-card")) window.NX_UNLOCK_FIELDS(); }, true);
    // Triagem em 1 chamada (Gemini 2.5 Flash): foto limpa + prints + nome + macro + descrição visual
    async function triagePhotos(files) {
      const images = [];
      const imgs = await Promise.allSettled(files.slice(0, 8).map((f) => compactDataUrl(f, 512))); // v173: até 8 miniaturas 512px JPEG (triagem barata, payload leve), em paralelo
      imgs.forEach((r) => { if (r.status === "fulfilled") images.push(r.value); });
      const nm = $("inlineProductName");
      const pc = window.NX_PAGE_CTX || {};
      return postJson({ task: "triage_product_photos", action: "triage_product_photos", images, productHint: nm ? String(nm.value || "").slice(0, 80) : "", pageTitle: pc.t || "", pageDescription: pc.d || "", pageSpecs: pc.s || "" });
    }
    const isBlankOrGeneric = (id) => { const el = $(id); const v = el ? String(el.value || "").trim() : ""; return !v || v.length < 12 || (el && el.dataset.nxAuto === "1"); };
    // Piloto automático: extrai dados dos prints e GRAVA em .value (nome, descrição visual e detalhe p/ super macro 100mm)
    async function autopilotFillFields(mainFile, specFiles) {
      const imgs = [...specFiles, mainFile].slice(0, 3);
      const stash = {};
      try {
        const shots = [];
        for (const f of imgs) shots.push(await compactDataUrl(f, 1100));
        const nm = $("inlineProductName");
        const d = await postJson({ task: "analyze_product_screenshots", action: "analyze_product_screenshots", screenshots: shots, productHint: nm ? String(nm.value || "").slice(0, 80) : "" });
        stash.name = d.productName || ""; stash.desc = d.visualDescription || ""; stash.macro = d.macroDetail || "";
        window.NX_PRODUCT_SPECS = { specsSummary: String(d.specsSummary || ""), restrictions: Array.isArray(d.restrictions) ? d.restrictions : [] };
      } catch {}
      // análise indisponível/vazia → padrão coerente do nicho (nunca deixa vazio)
      if ((!stash.desc || !stash.macro) && typeof window.NX_V48_NICHE_DEFAULTS === "function") {
        try {
          const nd = window.NX_V48_NICHE_DEFAULTS(stash.name || ($("inlineProductName") ? $("inlineProductName").value : ""), "");
          if (nd) { stash.desc = stash.desc || nd.desc || ""; stash.macro = stash.macro || nd.macro || ""; }
        } catch {}
      }
      const apply = () => {
        if (stash.name && isBlankOrGeneric("inlineProductName")) forceSetField("inlineProductName", stash.name);
        if (stash.desc && isBlankOrGeneric("productDetailHint")) forceSetField("productDetailHint", stash.desc);
        if (stash.macro && isBlankOrGeneric("macroTarget")) forceSetField("macroTarget", stash.macro);
      };
      apply();
      // outros handlers podem limpar os campos logo após o upload: confirma de novo
      [2500, 7000, 14000].forEach((ms) => setTimeout(() => {
        const empty = ["productDetailHint", "macroTarget"].some((id) => { const el = $(id); return el && !String(el.value || "").trim(); });
        if (empty) apply();
      }, ms));
      try { window.NX_GENERATE_SEO && setTimeout(() => window.NX_GENERATE_SEO(), 800); } catch {}
    }
    function injectFiles(inputId, files) {
      const inp = $(inputId);
      if (!inp) throw new Error("campo não encontrado");
      const dt = new DataTransfer();
      files.forEach((f) => dt.items.add(f));
      inp.files = dt.files;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function injectFile(inputId, file) {
      const inp = $(inputId);
      if (!inp) throw new Error("campo não encontrado");
      const dt = new DataTransfer();
      dt.items.add(file);
      inp.files = dt.files;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function renderGallery(urls, inlineData) {
      const box = $("nxCaptureGallery");
      if (!box) return;
      box.innerHTML = "";
      urls.forEach((url, idx) => {
        const item = document.createElement("div");
        item.className = "nx-cap-item";
        const img = document.createElement("img");
        img.alt = `Foto ${idx + 1}`;
        img.referrerPolicy = "no-referrer";
        img.loading = "lazy";
        const inline = inlineData && inlineData[idx] ? inlineData[idx] : "";
        img.onerror = async () => { // carregamento direto falhou (hotlink/assinatura): baixa pelo proxy_image do Worker
          img.onerror = null;
          try { const f = await proxyToFile(url, `thumb-${idx}.jpg`); img.src = URL.createObjectURL(f); }
          catch { img.alt = "Prévia indisponível — use os botões abaixo"; img.style.opacity = ".45"; }
        };
        img.src = inline || url;
        const mk = (label, inputId, okMsg) => {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = label;
          b.addEventListener("click", async () => {
            b.disabled = true;
            capStatus("Baixando a foto...", "#fde047");
            try {
              injectFile(inputId, await imageUrlToFile(url, `captura-${idx + 1}.jpg`, inline));
              capStatus(okMsg, "#86efac");
            } catch (e) {
              capStatus(`Não consegui usar essa foto (${(e && e.message) || "erro"}). Tente outra ou envie manualmente.`, "#fca5a5");
            } finally { b.disabled = false; }
          });
          return b;
        };
        item.append(img, mk("⭐ Foto Principal", "productImg", "Foto principal definida — clique em \"✨ Gerar Imagem Hero PNG\"."), mk("🔍 + Print (Specs)", "nxShotsInput", "Foto adicionada aos Prints do Anúncio."));
        box.appendChild(item);
      });
      box.style.display = urls.length ? "grid" : "none";
      const det = $("nxCapDetails");
      if (det) det.style.display = urls.length ? "block" : "none";
    }
    // Pontua a "limpeza" da foto: fundo claro e liso, pouca borda/texto promocional, proporção próxima do quadrado
    async function analyzeImage(file) {
      let bmp;
      try { bmp = await createImageBitmap(file); } catch { return null; }
      const W = 48, H = 48;
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(bmp, 0, 0, W, H);
      const px = g.getImageData(0, 0, W, H).data;
      const lum = new Float32Array(W * H);
      let sat = 0;
      for (let i = 0; i < W * H; i++) {
        const r = px[i * 4], gg = px[i * 4 + 1], b = px[i * 4 + 2];
        lum[i] = 0.299 * r + 0.587 * gg + 0.114 * b;
        const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
        if (mx > 60 && (mx - mn) / mx > 0.6) sat++;
      }
      let sum = 0, sum2 = 0, n = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (x < 4 || y < 4 || x >= W - 4 || y >= H - 4) { const v = lum[y * W + x]; sum += v; sum2 += v * v; n++; }
      }
      const mean = sum / n;
      const std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
      let edges = 0;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const gx = lum[y * W + x + 1] - lum[y * W + x - 1], gy = lum[(y + 1) * W + x] - lum[(y - 1) * W + x];
        if (Math.abs(gx) + Math.abs(gy) > 70) edges++;
      }
      const edgeFrac = edges / ((W - 2) * (H - 2));
      const light = Math.min(1, Math.max(0, (mean - 140) / 100));
      const plain = Math.min(1, Math.max(0, 1 - std / 55));
      const edgePen = Math.min(1, Math.max(0, (edgeFrac - 0.1) / 0.25));
      const satPen = Math.min(1, (sat / (W * H)) / 0.45);
      const ratio = (bmp.width || 1) / (bmp.height || 1);
      const aspectPen = Math.min(1, Math.abs(Math.log(ratio)));
      const clean = 40 * light + 35 * plain - 25 * edgePen - 10 * satPen - 10 * aspectPen;
      // "spec": foto com muito texto/tabela (especificações, medidas) sobre fundo claro
      return { clean, edge: edgeFrac, light, plain, spec: edgeFrac * 100 * (0.4 + 0.6 * light) };
    }
    window.NX_SCORE_IMAGE = analyzeImage;
    // v97: campos genericos/placeholder (macro + descricao visual) sao SUBSTITUIDOS por texto real lido da foto da unica unidade
    const NX_GENERIC_FIELD_RX = /(id[eê]nticos?\s+(à|a)\s+foto|textura do material,\s+bordas\s+e\s+encaixes|lacra[cç][aã]o da tampa|solado amortecedor, costura|dobradi[cç]a met[aá]lica, lente e haste|l[aâ]minas, encaixes e bot[aã]o|bot[oõ]es, portas, grade e acabamento|trama do tecido, costuras|fecho, ferragens e brilho|encaixe de fixa[cç][aã]o, bot[oõ]es e acabamento|textura do material, costuras e fecho|encaixes, partes m[oó]veis e textura|formato, cores, materiais e detalhes)/i;
    window.NX_IS_GENERIC_FIELD = (v) => { const t = String(v || "").trim(); return t.length < 25 || NX_GENERIC_FIELD_RX.test(t); };
    window.NX_ENSURE_REAL_FIELDS = async function (imageDataUrl) {
      try {
        const macroEl = $("macroTarget"), descEl = $("productDetailHint"), nameEl = $("inlineProductName");
        const needMacro = !macroEl || window.NX_IS_GENERIC_FIELD(macroEl.value);
        const needDesc = !descEl || window.NX_IS_GENERIC_FIELD(descEl.value);
        if (!needMacro && !needDesc) return true;
        if (!imageDataUrl) return false;
        const ctx = window.NX_PAGE_CTX || {};
        const r = await postJson({
          task: "fill_visual_fields", action: "fill_visual_fields", image: imageDataUrl,
          productName: (nameEl && nameEl.value) || ctx.t || "", pageDescription: ctx.d || "", pageSpecs: ctx.s || "",
          prints: Array.isArray(window.NX_PRINT_IMAGES) ? window.NX_PRINT_IMAGES.slice(0, 3) : []
        });
        if (r && r.ok) {
          if (needMacro && r.macroDetail) forceSetField("macroTarget", r.macroDetail);
          if (needDesc && r.visualDescription) forceSetField("productDetailHint", r.visualDescription);
          return true;
        }
      } catch (e) {}
      return false;
    };
    // PILOTO AUTOMÁTICO (v116): varre TODA a galeria (até 12 fotos), descarta variações múltiplas lado a lado,
    // isola 1 ÚNICA unidade via FLUX 3 Image Edit quando todas as fotos tiverem múltiplas variações, e gera Hero PNG + 2º Ângulo PNG (720x1280) sem intervenção do usuário
    const NX_ISO_PROMPT = "CRITICAL SINGLE-UNIT ISOLATION: Keep ONLY ONE (1) single primary/central product unit in ONE single dominant color centered in the frame; COMPLETELY ERASE all other units, side-by-side color variations, kits, boxes, packaging, hands, and promotional text overlays. Preserve 100% of its exact geometry, component count, silhouette, and materials on a pure solid white #FFFFFF studio background. Vertical 9:16, strictly 1 unit, 1 color, no horizontal flip, nothing else in the picture.";
    async function isolateSingleUnitFile(file) {
      const src = await compactDataUrl(file, 1024);
      for (let t = 0; t < 2; t++) {
        try {
          const q = await postJson({
            task: "generate_angle",
            action: "generate_angle",
            heroPng: true,
            strictSingleUnitRequired: true,
            aspectRatio: "9:16",
            aspect_ratio: "9:16",
            imageUrl: src,
            referenceImages: [src],
            imagePrompt: NX_ISO_PROMPT,
            ...(t > 0 ? { kitRetry: true } : {}),
          });
          const r = typeof window.pollFalJob === "function" ? await window.pollFalJob(q, null, null) : q;
          const u = r && (r.imageUrl || r.image_url);
          if (u) return await imageUrlToFile(u, "produto-1-unidade-isolada.png", null);
        } catch (e) {}
      }
      return null;
    }
    async function autoPickMainPhoto(urls, inlineData, commercialTicket) {
      const items = $("nxCaptureGallery") ? Array.from($("nxCaptureGallery").children) : [];
      const cand = [];
      const buildBtnEl = $("btnBuild");
      if (buildBtnEl) { buildBtnEl.disabled = true; buildBtnEl.title = "Aguardando triagem de 1 única unidade + Hero PNG + 2º Ângulo PNG..."; }
      capStatus(`Analisando TODAS as ${urls.length} foto(s) da galeria para descartar variações múltiplas...`, "#fde047");
      const got = await Promise.allSettled(urls.map(async (url, i) => {
        const f = await imageUrlToFile(url, `captura-${i + 1}.jpg`, inlineData && inlineData[i]);
        const a = await analyzeImage(f);
        return a ? { idx: i, file: f, a } : null;
      }));
      got.forEach((r) => { if (r.status === "fulfilled" && r.value) cand.push(r.value); });
      if (!cand.length) { window.NXCapture134?.finish(commercialTicket,null); capStatus("Não consegui baixar as fotos capturadas — escolha manualmente em \"Trocar foto escolhida pela IA\".", "#fbbf24"); return; }
      cand.sort((x, y) => y.a.clean - x.a.clean);
      let best = cand[0];
      let multiSet = new Set();
      let needsIso = false;
      window.NX_NEEDS_FRONT_PHOTO = false; // v185: triagem frontal obrigatória (verso/tabela nutricional nunca vira Hero PNG)
      let frontWarn = "";
      // UMA chamada Gemini 2.5 Flash em TODA a galeria: descarta variações múltiplas lado a lado + escolhe foto limpa de 1 única unidade + prints + campos
      let triage = null, triagePrints = [];
      try {
        capStatus(`IA inspecionando ${cand.length} fotos da galeria (descartando variações lado a lado)...`, "#fde047");
        const t = await triagePhotos(cand.map((c) => c.file));
        if (t && t.ok) {
          triage = t;
          if(window.NXCapture134?.current(commercialTicket)){
            const extracted=window.NXCapture134.start("page");
            window.NXCapture134.finish(extracted,t);
          }
          (Array.isArray(t.multiUnitIndexes) ? t.multiUnitIndexes : []).forEach((mi) => {
            if (cand[mi]) multiSet.add(cand[mi].idx);
          });
          if (t.needsIsolation) {
            needsIso = true;
            window.NX_FORCE_ISOLATE = true;
          }
          if (t.needsFrontPhoto) { window.NX_NEEDS_FRONT_PHOTO = true; frontWarn = t.frontPhotoWarning || "Envie a foto FRONTAL do produto (marca/logotipo/nome)."; }
          const c = cand[t.cleanProductIndex];
          if (c) best = c;
          triagePrints = (t.printIndices || []).map((i) => cand[i]).filter((x) => x && x !== best);
          forceSetField("inlineProductName", t.productName);
          forceSetField("productDetailHint", t.visualDescription);
          forceSetField("macroTarget", t.macroDetail);
          if (t.productName) window.NX_CAPTURE_NAME = t.productName;
          setTimeout(() => { try { window.NX_GENERATE_NARRATION && window.NX_GENERATE_NARRATION(); } catch {} }, 150);
          window.NX_TRIAGE_DONE = true;
        }
      } catch {}
      if (!triage) {
        // plano B: checagem explícita de unidade única vs múltiplas variações
        try {
          const pick = await pickSingleUnit(cand.map((c) => c.file));
          if (pick && pick.ok) {
            (pick.multiUnitIndexes || []).forEach((mi) => { if (cand[mi]) multiSet.add(cand[mi].idx); });
            if (pick.needsFrontPhoto) { window.NX_NEEDS_FRONT_PHOTO = true; frontWarn = pick.frontPhotoWarning || "Envie a foto FRONTAL do produto (marca/logotipo/nome)."; }
            const singles = (pick.singleUnitIndexes || []).map((i) => cand[i]).filter(Boolean);
            if (singles.length) {
              singles.sort((x, y) => y.a.clean - x.a.clean);
              best = (pick.bestIndex >= 0 && cand[pick.bestIndex] && singles.includes(cand[pick.bestIndex]) && cand[pick.bestIndex].a.clean > singles[0].a.clean - 12) ? cand[pick.bestIndex] : singles[0];
            } else {
              needsIso = true;
              window.NX_FORCE_ISOLATE = true;
            }
          }
        } catch {}
      }
      if (window.NX_NEEDS_FRONT_PHOTO) { // v185: só verso/tabela nutricional — pede a frontal e NÃO gera Hero PNG nem inventa rótulo
        capStatus("⚠️ " + frontWarn, "#fbbf24");
        try { window.dispatchEvent(new CustomEvent("nx-front-photo-required", { detail: { message: frontWarn } })); } catch {}
        try { window.alert("⚠️ " + frontWarn); } catch {}
        return;
      }
      const badge = (el, text, color) => {
        if (!el) return;
        const d = document.createElement("div");
        d.textContent = text;
        d.style.cssText = `font-size:9.5px;color:${color};text-align:center;`;
        el.insertBefore(d, el.firstChild);
      };
      items.forEach((el, i) => {
        el.style.outline = i === best.idx ? "2px solid #22c55e" : "";
        if (multiSet.has(i) && i !== best.idx) {
          el.style.opacity = "0.45";
          badge(el, "🚫 Descartada (várias variações)", "#fca5a5");
        }
      });
      badge(items[best.idx], needsIso ? "⚙️ Isolando 1 unidade (FLUX 3)..." : "✓ Principal (1 única unidade)", needsIso ? "#fde047" : "#86efac");
      const others = triage
        ? (triagePrints.length ? triagePrints : cand.filter((c) => c !== best).sort((x, y) => y.a.spec - x.a.spec).slice(0, 2)).slice(0, 3)
        : cand.filter((c) => c !== best).sort((x, y) => y.a.spec - x.a.spec).slice(0, 3);
      if (others.length) {
        others.forEach((o) => badge(items[o.idx], "📋 Print de specs", "#fde047"));
        if(window.NXCapture134?.current(commercialTicket))window.NXCapture134.queuePrint();
        setTimeout(() => { try { injectFiles("nxShotsInput", others.map((o) => o.file)); } catch {} }, 150);
      }
      if (!triage) await autopilotFillFields(best.file, others.map((o) => o.file));
      else { try { window.NX_GENERATE_SEO && setTimeout(() => window.NX_GENERATE_SEO(), 600); } catch {} }
      try { window.__NEXORA_APPLY_NICHE__ && window.__NEXORA_APPLY_NICHE__(); } catch {}

      // REGRA ABSOLUTA: se TODAS as fotos da galeria têm variações múltiplas, isola automaticamente 1 única unidade via FLUX 3 Image Edit ANTES de preencher o preview principal e gerar os 2 ângulos PNG!
      let mainFileForHero = best.file;
      let preIsolatedOk = false;
      if (needsIso) {
        capStatus("🛡️ Todas as fotos têm múltiplas variações — isolando automaticamente 1 única unidade via FLUX 3 Edit...", "#fde047");
        const isolatedFile = await isolateSingleUnitFile(best.file);
        if (isolatedFile) {
          mainFileForHero = isolatedFile;
          preIsolatedOk = true;
          capStatus("✓ 1 única unidade isolada via FLUX 3 Edit! Gerando Hero PNG + 2º Ângulo PNG (720x1280 sem fundo)...", "#86efac");
        } else {
          capStatus("⚙️ Enviando para isolamento rigoroso de 1 única unidade (FLUX 3 Edit + birefnet)...", "#fde047");
        }
      } else {
        capStatus(`✓ Foto individual nº ${best.idx + 1} escolhida (${multiSet.size} foto(s) com variações descartada(s)). Gerando Hero PNG + 2º Ângulo PNG (720x1280)...`, "#86efac");
      }

      // Guarda APENAS referências limpas de 1 única unidade (nunca contamina NX_LISTING_REF_IMAGES com fotos descartadas de múltiplas variações!)
      try {
        const cleanExtraFiles = needsIso
          ? []
          : cand.filter((c) => c !== best && !others.includes(c) && !multiSet.has(c.idx)).slice(0, 2).map((c) => c.file);
        const refFiles = [mainFileForHero, ...cleanExtraFiles];
        window.NX_LISTING_REF_IMAGES = (await Promise.all(refFiles.map((f) => compactDataUrl(f, 1024).catch(() => "")))).filter(Boolean);
      } catch {
        window.NX_LISTING_REF_IMAGES = [];
      }

      try {
        const dUrl = await new Promise((res) => {
          const fr = new FileReader();
          fr.onload = () => res(fr.result);
          fr.onerror = () => res(null);
          fr.readAsDataURL(mainFileForHero);
        });
        // Só preenche o preview principal com foto já limpa de 1 única unidade (se ainda precisar isolar, o preview só recebe o Hero PNG 1-unidade após FLUX 3 + birefnet!)
        if (dUrl && (!needsIso || preIsolatedOk) && typeof window.setUploadedProduct === "function") {
          const b64 = String(dUrl).split(",")[1] || "";
          window.setUploadedProduct(dUrl, b64, mainFileForHero.type || "image/png", false, false);
        }
        if (typeof window.NX_GENERATE_HERO_PNG === "function") {
          await window.NX_GENERATE_HERO_PNG({
            sourceDataUrl: dUrl || "",
            forceSingleUnitIsolation: needsIso && !preIsolatedOk,
            requireDualAngles: true,
          });
        } else {
          await new Promise((r) => setTimeout(r, 250));
          const g3 = $("btnGen3Angles");
          if (g3) { g3.disabled = false; g3.style.display = "inline-flex"; try { g3.click(); } catch {} }
        }
      } catch (heroErr) {
        capStatus(`Foto analisada, mas a geração dos 2 Ângulos PNG falhou: ${(heroErr && heroErr.message) || "clique em '✨ Gerar Imagem Hero PNG'"}`, "#fbbf24");
      }
      return;
    }
    function receive() {
      const m = String(location.hash || "").match(/[#&]nexora_import=([^&]*)/);
      if (!m) return;
      let p;
      try { p = JSON.parse(decodeURIComponent(m[1])); } catch { capStatus("Captura inválida — clique no favorito de novo.", "#fca5a5"); return; }
      try { history.replaceState(null, "", location.pathname + location.search); } catch {}
      handlePayload(p);
    }
    // payload {t,d,s,i,x} vindo do favorito, da extensão (aba oculta) ou de qualquer outra captura
    function handlePayload(p) {
      p.x = (Array.isArray(p.x) ? p.x : []).filter((_, k) => /^https:\/\//i.test(String((p.i || [])[k] || "")));
      const urls = (Array.isArray(p.i) ? p.i : []).filter((u) => /^https:\/\//i.test(String(u))).slice(0, 12);
      const name = cleanText(p.t, 60);
      const visual = cleanText(p.d, 220);
      if (name) {
        window.NX_CAPTURE_NAME = name;
        setField("inlineProductName", name);
        const nm = $("inlineProductName");
        if (nm) nm.dataset.nxAuto = "1"; // a IA (describe_product) pode refinar com o nome limpo
      }
      if (visual) { setField("productDetailHint", visual); const dh = $("productDetailHint"); if (dh) dh.dataset.nxAuto = "1"; }
      window.NX_PRODUCT_SPECS = { specsSummary: cleanText(p.s, 480), restrictions: [] };
      window.NX_PAGE_CTX = { product:name, imageCount:urls.length, price:p.price, discount:p.discount,
        attributes:p.attributes, restrictions:p.restrictions, t: cleanText(p.t, 160), d: cleanText(p.d, 500), s: cleanText(p.s, 400) };
      const inlineList = Array.isArray(p.x) ? p.x.map((v) => (typeof v === "string" && /^data:image\//.test(v) ? v : "")) : [];
      renderGallery(urls, inlineList);
      const commercialTicket=window.NXCapture134?.gallery(p);
      autoPickMainPhoto(urls, inlineList, commercialTicket).then(
        ()=>window.NXCapture134?.finish(commercialTicket,{}),
        ()=>window.NXCapture134?.finish(commercialTicket,null));
      $("nxBmBox")?.scrollIntoView({ behavior: "smooth", block: "center" });
      capStatus(`Capturado: ${name || "produto"} • ${urls.length} foto(s). Escolha "⭐ Foto Principal" e, se quiser, "🔍 + Print (Specs)".`, "#86efac");
      const chk = $("enableVideoVoiceover");
      if (chk) chk.checked = true;
      if (name) {
        setTimeout(() => { try { window.__NEXORA_APPLY_NICHE__ && window.__NEXORA_APPLY_NICHE__(); } catch {} }, 300);
        setTimeout(() => { try { window.NX_GENERATE_NARRATION && window.NX_GENERATE_NARRATION(); } catch {} }, 600);
        setTimeout(() => { try { window.NX_GENERATE_SEO && window.NX_GENERATE_SEO(); } catch {} }, 1200);
      }
    }
    window.NX_HANDLE_CAPTURE = handlePayload;
    window.addEventListener("hashchange", receive);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(receive, 400));
    else setTimeout(receive, 400);
  })();

  function installFetchBridge() {
    const origFetch = window.fetch.bind(window);
    window.fetch = async function (input, init) {
      const urlStr = typeof input === "string" ? input : (input && input.url) || "";
      if (urlStr.includes("/api/generate") && init && typeof init.body === "string") {
        try {
          const parsed = JSON.parse(init.body);
          const act = String(parsed.action || parsed.task || parsed.mode || "").toLowerCase();
          const nicheProf = window.NEXORA_GET_NICHE_PROFILE();
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && !parsed.creativeStyle) {
            // v153: estilo criativo (Automático por nicho = servidor escolhe entre os de maior conversão) viaja em roteiro, keyframes e clipes
            parsed.creativeStyle = document.getElementById("nxSelectEstiloCriativo")?.value || "auto";
            init = { ...init, body: JSON.stringify(parsed) };
          }

          if (act === "submit_clip" || act === "generate_video" || act === "video" || act === "clip") {
            const prod = getProductInfoFromDOM();
            parsed.usePromptDatabase = true;
            parsed.personaGender = document.getElementById("inlineVoiceGender")?.value || "";
            parsed.engine = document.getElementById("videoEngine")?.value || "veo31_fast";
            parsed.nomeProduto = parsed.nomeProduto || prod.nome || "premium commercial product";
            parsed.detalhesProduto = parsed.detalhesProduto || prod.detalhes;
            parsed.detalheMacro = parsed.detalheMacro || prod.macro;
            parsed.modeloPreferido = getActiveModeloPreferido();
            parsed.trilhaPreferida = getActiveTrilhaPreferida();
            parsed.idsJaUsados = getUsedList(STORAGE_USED_PROMPTS);
            parsed.arquivosTrilhaJaUsados = getUsedList(STORAGE_USED_TRACKS);
            init = { ...init, body: JSON.stringify(parsed) };
          } else if (act === "generate_angle" || act === "submit_scene" || act === "scene" || act === "generate_image") {
            // V53: Kit de Ângulos e cenas sempre sem logotipo/marca registrada (blindagem de propriedade intelectual)
            parsed.keepBrandOnProduct = false;
            init = { ...init, body: JSON.stringify(parsed) };
          } else if (act === "submit_music" || act === "music") {
            const prod = getProductInfoFromDOM();
            let effectiveMusicMode = state.fonteTrilha === "instant" ? "instant" : "lyria2";
            const activeTrkId = getActiveTrilhaPreferida();

            if (!parsed.__isMusicPreviewDirect) {
              // V53 + Alta Retencao: prioriza veo-01..62.mp3 (custo zero) e casa BPM/energia real com o nicho e produto
              const trkObj = state.trilhas.find((t) => t.id === activeTrkId);
              const localCandidates = localTrackCandidates(activeTrkId, trkObj);
              const manualSel = document.getElementById("nxSelectFonteTrilha")?.value || "";
              let hasManual = String(manualSel).startsWith("tracks/");
              const nicheKeyNow = String(nicheProf?.id || state.ultimaCategoria || "universal").toLowerCase();
              const prodTextNow = `${prod.nome || ""} ${prod.detalhes || ""}`.toLowerCase();
              const isCalmBaby = /\b(bebe|baby|recem|sono|dormir|meditac|relax|aromaterapia)\b/.test(prodTextNow);
              if (!hasManual && !isCalmBaby && manualSel === "instant" && window.__nxPreselectedTrack) hasManual = true; // v148: trilha pré-selecionada (ouvida antes de gerar)
              const isHighEnergyNiche = /^(eletronicos|tech|suplementos|fitness|calcados|automotivo|brinquedos|ferramentas)/.test(nicheKeyNow) || /\b(carro|moto|treino|fitness|gamer|tech|fone|led|esport|ferramenta|furadeira|brinquedo)\b/i.test(prodTextNow);
              const isLuxuryNiche = /^(relogios|perfumes|oculos|moda_feminina|beleza)/.test(nicheKeyNow) || /\b(relogio|perfume|oculos|joia|bolsa|skincare|serum|luxo|vestido|manicure|unha)\b/i.test(prodTextNow);
              const targetBpm = isCalmBaby ? 92 : (isHighEnergyNiche ? 128 : (isLuxuryNiche ? 108 : 120));
              const targetEnergy = isCalmBaby ? 0.12 : (isHighEnergyNiche ? 0.22 : (isLuxuryNiche ? 0.16 : 0.19));

              // v171: automático por nicho (ou preset escolhido) = motor procedural de comercial de TV; MP3 do catálogo só quando escolhido manualmente
              const nxReqDur = Math.max(8, Math.min(45, Number(parsed && (parsed.duration || parsed.durationSec)) || 15));
              const procKey = String(manualSel).startsWith("nxproc:") ? String(manualSel).slice(7) : ((manualSel === "instant" && !isCalmBaby) ? pickTvPreset(nicheKeyNow, prodTextNow) : "");
              if (procKey && TV_PRESETS[procKey]) {
                try {
                  const tv = await renderTvTrack(procKey, procKey === "sport_industrial" ? nxReqDur + 3 : 32, procKey === "sport_industrial" ? { sport: { total: nxReqDur } } : undefined);
                  const tvUrl = tvBufferToWavUrl(tv.buffer);
                  pushUsedItem(STORAGE_USED_TRACKS, "nxproc:" + procKey);
                  console.info("[v171] trilha procedural de comercial TV:", tv.name, tv.bpm + " BPM");
                  try { const stEl = document.getElementById("nxMusicStatus"); if (stEl) stEl.textContent = "🎛️ Trilha de comercial TV: " + tv.name + " • " + tv.bpm + " BPM"; } catch {}
                  window.__nxTrackAnalysis = { file: "nxproc:" + procKey, bpm: tv.bpm, energy: 0.24, peaks: tv.peaks };
                  return new Response(JSON.stringify({ status: "COMPLETED", engine: "Trilha TV (" + tv.name + " • " + tv.bpm + " BPM • R$ 0,00)", audioUrl: tvUrl, audio_url: tvUrl, url: tvUrl, bpm: tv.bpm, charged: 0 }), { status: 200, headers: { "Content-Type": "application/json" } });
                } catch (e) { console.warn("[v171] motor procedural falhou; usando MP3 do catálogo:", e); }
              }
              const analyzeMusicBuffer = async (blob) => {
                try {
                  const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
                  if (!AC) return null;
                  const ctx = new AC(1, 44100, 44100);
                  const buf = await ctx.decodeAudioData(await blob.slice(0).arrayBuffer());
                  const ch = buf.getChannelData(0);
                  const sr = buf.sampleRate;
                  const step = Math.max(1, Math.floor(sr * 0.02));
                  const energies = [];
                  let sumSq = 0;
                  for (let i = 0; i < ch.length; i += step) {
                    const e = Math.min(ch.length, i + step);
                    let s = 0;
                    for (let j = i; j < e; j++) s += ch[j] * ch[j];
                    const rms = Math.sqrt(s / Math.max(1, e - i));
                    energies.push(rms);
                    sumSq += rms;
                  }
                  const avgE = sumSq / Math.max(1, energies.length);
                  const peaks = [];
                  for (let k = 2; k < energies.length - 2; k++) {
                    if (energies[k] > avgE * 1.28 && energies[k] >= energies[k - 1] && energies[k] >= energies[k + 1]) {
                      const t = k * 0.02;
                      if (!peaks.length || t - peaks[peaks.length - 1] >= 0.34) peaks.push(t);
                    }
                  }
                  let bpm = targetBpm;
                  if (peaks.length >= 4) {
                    const diffs = [];
                    for (let k = 1; k < peaks.length; k++) {
                      const dt = peaks[k] - peaks[k - 1];
                      if (dt >= 0.36 && dt <= 0.85) diffs.push(60 / dt);
                    }
                    if (diffs.length) {
                      diffs.sort((a, b) => a - b);
                      bpm = Math.round(diffs[Math.floor(diffs.length / 2)]);
                    }
                  }
                  const score = 100 - Math.abs(bpm - targetBpm) * 0.7 - Math.abs(avgE - targetEnergy) * 140 + Math.min(12, peaks.length * 0.6);
                  return { bpm, energy: avgE, peaks, score };
                } catch {
                  return null;
                }
              };

              let remaining = hasManual ? 1 : 12;
              let chosen = null;
              let slowFallback = null;
              for (const relPath of localCandidates) {
                try {
                  const testRes = await origFetch(`./${relPath.replace(/^\/+/, "")}`);
                  const ct = String(testRes.headers.get("content-type") || "").toLowerCase();
                  if (testRes.ok && !ct.includes("text/html")) {
                    const blob = await testRes.blob();
                    const metrics = await analyzeMusicBuffer(blob);
                    const candObj = { relPath, blob, metrics, score: metrics ? metrics.score : 50 };
                    // v143: rejeita faixa lenta/sem energia (BPM medido < 104 ou energia fraca) no modo automático; guarda só como último recurso
                    const tooSlow = !hasManual && !isCalmBaby && metrics && (metrics.bpm < 104 || metrics.energy < 0.1);
                    if (tooSlow) { if (!slowFallback || candObj.score > slowFallback.score) slowFallback = candObj; remaining--; if (remaining <= 0) break; continue; }
                    if (!chosen || candObj.score > chosen.score) chosen = candObj;
                    remaining--;
                    if (hasManual || !metrics || remaining <= 0) break;
                  }
                } catch {}
              }
              if (!chosen && slowFallback) chosen = slowFallback;
              if (chosen) {
                const mp3OkUrl = URL.createObjectURL(chosen.blob);
                pushUsedItem(STORAGE_USED_TRACKS, chosen.relPath);
                console.info("[v148] Trilha escolhida:", chosen.relPath, chosen.metrics ? Math.round(chosen.metrics.bpm) + " BPM" : "BPM n/d");
                try { const stEl = document.getElementById("nxMusicStatus"); if (stEl) stEl.textContent = "🎵 Trilha escolhida: " + chosen.relPath.replace(/^tracks\//, "") + (chosen.metrics ? " • " + Math.round(chosen.metrics.bpm) + " BPM" : ""); } catch (_) {}
                if (typeof window.NX_REPICK_TRACK === "function" && manualSel === "instant") setTimeout(() => { try { window.NX_REPICK_TRACK(); } catch {} }, 1500);
                window.__nxTrackAnalysis = {
                  file: chosen.relPath,
                  bpm: chosen.metrics ? chosen.metrics.bpm : targetBpm,
                  energy: chosen.metrics ? chosen.metrics.energy : targetEnergy,
                  peaks: chosen.metrics ? chosen.metrics.peaks : []
                };
                return new Response(JSON.stringify({
                  status: "COMPLETED",
                  engine: `Trilha Alta Retenção (${chosen.relPath} • ${chosen.metrics ? chosen.metrics.bpm + " BPM" : "Auto"} • R$ 0,00)`,
                  audioUrl: mp3OkUrl,
                  audio_url: mp3OkUrl,
                  url: mp3OkUrl,
                  bpm: window.__nxTrackAnalysis.bpm,
                  charged: 0
                }), { status: 200, headers: { "Content-Type": "application/json" } });
              }
              return new Response(JSON.stringify({
                error: "Nenhuma trilha MP3 encontrada na pasta tracks/ — adicione os arquivos (ex.: tracks/veo-01.mp3). Nenhuma música por IA foi gerada.",
                status: "FAILED"
              }), { status: 404, headers: { "Content-Type": "application/json" } });
            }

            const customTrkPrompts = {
              moda_editorial: NICHE_PROFILES.moda_feminina.lyriaPrompt,
              brinquedos_alegre: NICHE_PROFILES.brinquedos.lyriaPrompt,
              pet_carinhoso: NICHE_PROFILES.pet.lyriaPrompt,
              luxo_asmr: NICHE_PROFILES.beleza.lyriaPrompt,
              hollywood_phonk: NICHE_PROFILES.relogios.lyriaPrompt,
              scifi_cyberpunk: NICHE_PROFILES.eletronicos.lyriaPrompt,
              impacto_industrial: NICHE_PROFILES.calcados.lyriaPrompt,
              virada_dinamica: NICHE_PROFILES.casa.lyriaPrompt,
              lounge_executivo: NICHE_PROFILES.oculos.lyriaPrompt,
              epico_cinematografico: "IMMEDIATE HOLLYWOOD BLOCKBUSTER COMMERCIAL SCORE AT 0:00, ZERO SLOW INTRO. Monumental percussion, heroic modern brass and clean sub-bass, pure instrumental, strictly no vocals."
            };
            const chosenPrompt = (state.modoTrilha === "melhor_opcao" && nicheProf.lyriaPrompt)
              ? nicheProf.lyriaPrompt
              : (customTrkPrompts[activeTrkId] || nicheProf.lyriaPrompt);

            if (chosenPrompt) {
              parsed.musicPrompt = chosenPrompt;
              parsed.prompt = chosenPrompt;
              parsed.useMusicDatabase = false;
            } else {
              parsed.useMusicDatabase = true;
            }
            parsed.musicMode = effectiveMusicMode;
            if (state.fonteTrilha === "fast" && parsed.engineIndex === 0) {
              parsed.engineIndex = 1;
            }
            parsed.nomeProduto = parsed.nomeProduto || prod.nome;
            parsed.detalhesProduto = parsed.detalhesProduto || prod.detalhes;
            parsed.modeloPreferido = getActiveModeloPreferido();
            parsed.trilhaPreferida = activeTrkId;
            parsed.arquivosTrilhaJaUsados = getUsedList(STORAGE_USED_TRACKS);
            init = { ...init, body: JSON.stringify(parsed) };
          }

          const resp = await origFetch(input, init);
          if (resp.ok && (act === "submit_clip" || act === "submit_music")) {
            resp.clone().json().then((data) => {
              if (data?.promptMeta?.idPromptUsado) {
                pushUsedItem(STORAGE_USED_PROMPTS, data.promptMeta.idPromptUsado);
              }
              if (data?.trilhaMeta?.arquivoMp3) {
                pushUsedItem(STORAGE_USED_TRACKS, data.trilhaMeta.arquivoMp3);
              }
            }).catch(() => {});
          }
          return resp;
        } catch {}
      }
      return origFetch(input, init);
    };
  }

  // ===========================================================================
  // v171: MOTOR PROCEDURAL DE ÁUDIO DE COMERCIAL DE TV (OfflineAudioContext 48 kHz estéreo) — 12 presets por nicho
  // Kick punchy + sub-bass 808 (50–65 Hz) + linha de baixo rítmica + hi-hats de 16 semicolcheias com swing + clap/snare estalado
  // + plucks/arpejos modernos + acordes com reverb curto. Sidechain real: baixo, acordes e plucks abaixam a cada kick.
  // ===========================================================================
  const TV_NOTE = { Gs1: 51.91, A1: 55.0, As1: 58.27, B1: 61.74, C2: 65.41 };
  const TV_PRESETS = {
    sport_industrial: { name: "Industrial Trap Performance", cat: "master", bpm: 140, sub: [TV_NOTE.A1, TV_NOTE.A1, TV_NOTE.As1, TV_NOTE.Gs1], types: ["min", "min", "maj", "min"], swing: 0.0, kick: [0, 6, 10], clap: [8], bass: [0, 6, 10], open: [14], arp: [0, 3, 6, 8, 11, 14], cutoff: 2200, long808: true, cow: false, pumpBass: false, rolls: true, drive: 2.8, metal: [4, 12] },
    tvhouse_a: { name: "Commercial Tech-House A", cat: "tech", bpm: 124, sub: [TV_NOTE.A1, TV_NOTE.A1, TV_NOTE.C2, TV_NOTE.As1], types: ["min", "min", "maj", "maj"], swing: 0.12, kick: [0, 4, 8, 12], clap: [4, 12], bass: [2, 6, 10, 14], open: [2, 6, 10, 14], arp: [0, 3, 6, 10, 12, 15], cutoff: 4200, long808: false, cow: false, pumpBass: false },
    tvhouse_b: { name: "Commercial Tech-House B", cat: "tech", bpm: 126, sub: [TV_NOTE.B1, TV_NOTE.As1, TV_NOTE.A1, TV_NOTE.Gs1], types: ["min", "maj", "min", "maj"], swing: 0.14, kick: [0, 4, 8, 12], clap: [4, 12], bass: [3, 7, 11, 14], open: [2, 6, 10, 14], arp: [1, 4, 7, 9, 12, 14], cutoff: 3800, long808: false, cow: false, pumpBass: false },
    luxbass_a: { name: "Luxury Bass Groove A", cat: "lux", bpm: 116, sub: [TV_NOTE.A1, TV_NOTE.As1, TV_NOTE.A1, TV_NOTE.Gs1], types: ["min", "maj", "min", "maj"], swing: 0.16, kick: [0, 6, 8, 14], clap: [4, 12], bass: [0, 3, 6, 8, 11, 14], open: [6, 14], arp: [0, 5, 8, 13], cutoff: 2600, long808: true, cow: false, pumpBass: false },
    luxbass_b: { name: "Luxury Bass Groove B", cat: "lux", bpm: 118, sub: [TV_NOTE.B1, TV_NOTE.A1, TV_NOTE.C2, TV_NOTE.A1], types: ["min", "min", "maj", "min"], swing: 0.15, kick: [0, 4, 10, 12], clap: [4, 12], bass: [0, 2, 6, 10, 12, 15], open: [6, 14], arp: [2, 6, 10, 15], cutoff: 2400, long808: true, cow: false, pumpBass: false },
    trap808_a: { name: "Sport Trap 808 A", cat: "trap", bpm: 140, sub: [TV_NOTE.A1, TV_NOTE.A1, TV_NOTE.As1, TV_NOTE.Gs1], types: ["min", "min", "maj", "min"], swing: 0.0, kick: [0, 7, 10], clap: [8], bass: [0, 7, 10], open: [14], arp: [0, 3, 6, 8, 11, 14], cutoff: 3600, long808: true, cow: false, pumpBass: false, rolls: true },
    trap808_b: { name: "Sport Trap 808 B", cat: "trap", bpm: 144, sub: [TV_NOTE.B1, TV_NOTE.B1, TV_NOTE.A1, TV_NOTE.C2], types: ["min", "min", "maj", "maj"], swing: 0.0, kick: [0, 6, 11], clap: [8], bass: [0, 6, 11], open: [15], arp: [1, 4, 7, 9, 12, 15], cutoff: 3400, long808: true, cow: false, pumpBass: false, rolls: true },
    beautypop_a: { name: "Beauty Pop Modern A", cat: "pop", bpm: 118, sub: [TV_NOTE.As1, TV_NOTE.C2, TV_NOTE.A1, TV_NOTE.As1], types: ["maj", "maj", "min", "maj"], swing: 0.08, kick: [0, 6, 8, 12], clap: [4, 12], bass: [0, 6, 8, 14], open: [2, 10], arp: [0, 2, 4, 6, 8, 10, 12, 14], cutoff: 5200, long808: false, cow: false, pumpBass: false },
    beautypop_b: { name: "Beauty Pop Modern B", cat: "pop", bpm: 122, sub: [TV_NOTE.C2, TV_NOTE.As1, TV_NOTE.A1, TV_NOTE.As1], types: ["maj", "maj", "min", "maj"], swing: 0.1, kick: [0, 4, 8, 12], clap: [4, 12], bass: [2, 6, 10, 14], open: [2, 6, 10, 14], arp: [0, 2, 3, 6, 8, 10, 11, 14], cutoff: 5000, long808: false, cow: false, pumpBass: false },
    phonk_a: { name: "Viral Phonk Drive A", cat: "phonk", bpm: 130, sub: [TV_NOTE.A1, TV_NOTE.A1, TV_NOTE.As1, TV_NOTE.Gs1], types: ["min", "min", "min", "maj"], swing: 0.06, kick: [0, 4, 7, 10, 12], clap: [4, 12], bass: [0, 3, 6, 10], open: [14], arp: [0, 3, 6, 10, 13], cutoff: 3000, long808: true, cow: true, pumpBass: false, drive: 3.2 },
    phonk_b: { name: "Viral Phonk Drive B", cat: "phonk", bpm: 135, sub: [TV_NOTE.B1, TV_NOTE.A1, TV_NOTE.B1, TV_NOTE.C2], types: ["min", "min", "min", "maj"], swing: 0.05, kick: [0, 3, 6, 10, 12], clap: [4, 12], bass: [0, 3, 7, 10], open: [14], arp: [1, 4, 7, 11, 14], cutoff: 2800, long808: true, cow: true, pumpBass: false, drive: 3.6 },
    electro_a: { name: "Electro Action A", cat: "action", bpm: 128, sub: [TV_NOTE.A1, TV_NOTE.A1, TV_NOTE.C2, TV_NOTE.As1], types: ["min", "min", "maj", "maj"], swing: 0.0, kick: [0, 4, 8, 12], clap: [4, 12], bass: [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], open: [2, 6, 10, 14], arp: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], cutoff: 4800, long808: false, cow: false, pumpBass: true },
    electro_b: { name: "Electro Action B", cat: "action", bpm: 132, sub: [TV_NOTE.B1, TV_NOTE.B1, TV_NOTE.A1, TV_NOTE.C2], types: ["min", "min", "maj", "maj"], swing: 0.0, kick: [0, 4, 8, 12], clap: [4, 12], bass: [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], open: [2, 6, 10, 14], arp: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15], cutoff: 5200, long808: false, cow: false, pumpBass: true }
  };
  const TV_CAT_BY_NICHE = [
    [/^(relogios|perfumes|oculos)|\b(relogio|watch|perfume|oculos|joia|luxo)\b/, "lux"],
    [/^(beleza|moda_feminina|pet|brinquedos)|\b(maquiagem|skincare|serum|vestido|unha|manicure|pet|brinquedo|batom|cabelo)\b/, "pop"],
    [/^(fitness|calcados|suplementos)|\b(treino|academia|fitness|tenis|legging|whey|creatina|suplemento|esport)\b/, "sport"],
    [/^(automotivo)|\b(carro|moto|pneu|automotiv|veicul)\b/, "phonk"],
    [/^(eletronicos|tech|ferramentas|casa|cozinha)|\b(fone|gadget|tech|liquidificador|cozinha|ferramenta|furadeira|cafeteira|aspirador)\b/, "tech"]
  ];
  function pickTvPreset(nicheKey, text) {
    const key = String(nicheKey || "").toLowerCase(), txt = String(text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    if (/\b(creatina|whey|suplementos?|proteina|pre.?treino|bcaa|hipercalorico|termogenico)\b/.test(txt)) return "sport_industrial"; // v177: suplementos = trilha industrial/trap com arco dramático
    let cat = "tech";
    for (const [rx, c] of TV_CAT_BY_NICHE) { if (rx.test(key) || rx.test(txt)) { cat = c; break; } }
    let pool = cat === "sport" ? ["trap", "action"] : cat === "tech" ? ["tech", "action"] : [cat];
    const all = Object.keys(TV_PRESETS).filter((k) => pool.includes(TV_PRESETS[k].cat));
    const used = (typeof getUsedList === "function" ? getUsedList(STORAGE_USED_TRACKS) : []).filter((x) => String(x).startsWith("nxproc:")).map((x) => String(x).slice(7));
    const last = used[used.length - 1];
    const fresh = all.filter((k) => k !== last && !used.slice(-3).includes(k));
    const cand = fresh.length ? fresh : all.filter((k) => k !== last);
    const arr = cand.length ? cand : all;
    return arr[Math.floor(Math.random() * arr.length)];
  }
  async function renderTvTrack(key, seconds, opts) {
    const P = TV_PRESETS[key];
    if (!P) throw new Error("preset inválido");
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AC) throw new Error("OfflineAudioContext indisponível");
    const SR = 48000, dur = Math.max(8, Number(seconds) || 32);
    const SPT = opts && opts.sport && Number(opts.sport.total) > 6 ? Number(opts.sport.total) : 0; // v177: duração do vídeo (arco dramático cravado em frações dela)
    const tDrop = SPT ? SPT * (11.8 / 15) : 1e9, tBrk = SPT ? SPT * (10.4 / 15) : 1e9;
    const ctx = new AC(2, Math.ceil(dur * SR), SR);
    const beat = 60 / P.bpm, step = beat / 4, bars = Math.floor(dur / (beat * 4));
    const steps = Math.floor(dur / step);
    // --- cadeia master: bus de bateria + bus musical (sidechain) -> compressor -> saturação leve
    const master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 3.2; comp.attack.value = 0.004; comp.release.value = 0.14;
    master.connect(comp); comp.connect(ctx.destination);
    const drumBus = ctx.createGain(); drumBus.gain.value = 1; drumBus.connect(master);
    const musicBus = ctx.createGain(); musicBus.gain.value = 1; musicBus.connect(master);
    const curve = (k) => { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; };
    const sat = (k) => { const w = ctx.createWaveShaper(); w.curve = curve(k); w.oversample = "2x"; return w; };
    // ruído e reverb sintético curto (acordes/plucks)
    const noise = ctx.createBuffer(1, SR, SR); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const irLen = Math.floor(SR * 0.9), ir = ctx.createBuffer(2, irLen, SR);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < irLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6); }
    const verb = ctx.createConvolver(); verb.buffer = ir; const verbG = ctx.createGain(); verbG.gain.value = 0.22; verb.connect(verbG); verbG.connect(musicBus);
    const dly = ctx.createDelay(1.0); dly.delayTime.value = beat * 0.75; const dlyFb = ctx.createGain(); dlyFb.gain.value = 0.28; const dlyLp = ctx.createBiquadFilter(); dlyLp.type = "lowpass"; dlyLp.frequency.value = 3200;
    const dlyG = ctx.createGain(); dlyG.gain.value = 0.3; dly.connect(dlyLp); dlyLp.connect(dlyFb); dlyFb.connect(dly); dlyLp.connect(dlyG); dlyG.connect(musicBus);
    const pan = (v) => { try { const p = ctx.createStereoPanner(); p.pan.value = v; return p; } catch (e) { return ctx.createGain(); } };
    const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const kickTimes = [];
    // --- instrumentos
    const kick = (t, v) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), w = sat(1.8); o.type = "sine";
      o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
      env(g, t, 0.003, 0.95 * v, 0.30); o.connect(w); w.connect(g); g.connect(drumBus); o.start(t); o.stop(t + 0.36);
      const n = ctx.createBufferSource(); n.buffer = noise; const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2800; const ng = ctx.createGain(); env(ng, t, 0.001, 0.32 * v, 0.012);
      n.connect(hp); hp.connect(ng); ng.connect(drumBus); n.start(t); n.stop(t + 0.03);
      // sidechain real: tudo que é musical cede ao kick e volta suavemente
      musicBus.gain.setValueAtTime(0.22, t); musicBus.gain.setTargetAtTime(1, t + 0.025, 0.075);
      kickTimes.push(t);
    };
    const sub808 = (t, f, len, v) => {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), w = sat(P.drive || 2.0), g2 = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
      o2.type = "triangle"; o2.frequency.setValueAtTime(f * 2, t); g2.gain.value = 0.18;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.8 * v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(w); o2.connect(g2); g2.connect(w); w.connect(g); g.connect(musicBus); o.start(t); o2.start(t); o.stop(t + len + 0.03); o2.stop(t + len + 0.03);
    };
    const bassLine = (t, f, len, v) => { // linha de baixo rítmica moderna (serra filtrada, uma oitava acima do sub)
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = "sawtooth"; o.frequency.value = f * 2;
      lp.type = "lowpass"; lp.Q.value = 4; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(180, t + len);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.26 * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(lp); lp.connect(g); g.connect(musicBus); o.start(t); o.stop(t + len + 0.03);
    };
    const hat = (t, open, v, p) => {
      const n = ctx.createBufferSource(); n.buffer = noise; const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = open ? 7000 : 8500; const g = ctx.createGain(), pn = pan(p);
      env(g, t, 0.001, (open ? 0.2 : 0.16) * v, open ? 0.13 : 0.035); n.connect(hp); hp.connect(g); g.connect(pn); pn.connect(drumBus); n.start(t); n.stop(t + (open ? 0.16 : 0.06));
    };
    const clap = (t, v) => {
      [0, 0.011, 0.023].forEach((dt, i) => {
        const n = ctx.createBufferSource(); n.buffer = noise; const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1600; bp.Q.value = 1.1; const g = ctx.createGain();
        env(g, t + dt, 0.001, 0.5 * v, i === 2 ? 0.16 : 0.02); n.connect(bp); bp.connect(g); g.connect(drumBus); n.start(t + dt); n.stop(t + dt + 0.2);
      });
      const o = ctx.createOscillator(), g2 = ctx.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08); env(g2, t, 0.002, 0.22 * v, 0.1);
      o.connect(g2); g2.connect(drumBus); o.start(t); o.stop(t + 0.14);
    };
    const metal = (t, v) => { // impacto metálico industrial: parciais inarmônicos + estalo de ruído
      [523, 1187, 1831, 2750, 4173].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i % 2 ? "triangle" : "sine"; o.frequency.value = f; env(g, t, 0.002, 0.07 * v / (1 + i * 0.35), 0.55 - i * 0.05); o.connect(g); g.connect(drumBus); o.start(t); o.stop(t + 0.7); });
      const n = ctx.createBufferSource(); n.buffer = noise; const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 5200; bp.Q.value = 1.4; const ng = ctx.createGain(); env(ng, t, 0.001, 0.16 * v, 0.09); n.connect(bp); bp.connect(ng); ng.connect(drumBus); n.start(t); n.stop(t + 0.12);
    };
    const thump = (t, f, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08); env(g, t, 0.006, 0.7 * v, 0.2); o.connect(g); g.connect(drumBus); o.start(t); o.stop(t + 0.3); };
    const cowbell = (t, v) => { // sino de phonk (dois tons filtrados, curto)
      const g = ctx.createGain(), bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 780; bp.Q.value = 2.2; env(g, t, 0.001, 0.12 * v, 0.14);
      [545, 815].forEach((f) => { const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = f; o.connect(bp); o.start(t); o.stop(t + 0.18); });
      bp.connect(g); g.connect(musicBus);
    };
    const pluck = (t, f, len, v, p) => { // pluck moderno: 2 serras destunadas + filtro com varredura rápida + delay sincronizado
      const lp = ctx.createBiquadFilter(), g = ctx.createGain(), pn = pan(p); lp.type = "lowpass"; lp.Q.value = 3.5;
      lp.frequency.setValueAtTime(P.cutoff, t); lp.frequency.exponentialRampToValueAtTime(650, t + Math.min(0.22, len));
      env(g, t, 0.003, 0.12 * v, len);
      [-7, 7].forEach((d) => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + len + 0.05); });
      lp.connect(g); g.connect(pn); pn.connect(musicBus); const send = ctx.createGain(); send.gain.value = 0.5; g.connect(send); send.connect(dly);
    };
    const chord = (t, freqs, len, v) => { // acorde largo (supersaw filtrada) com reverb
      const lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = "lowpass"; lp.frequency.setValueAtTime(P.cutoff * 0.55, t); lp.Q.value = 0.8;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.055 * v, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      freqs.forEach((f) => [-9, 0, 9].forEach((d) => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + len + 0.05); }));
      lp.connect(g); g.connect(musicBus); const s = ctx.createGain(); s.gain.value = 0.6; g.connect(s); s.connect(verb);
    };
    // --- sequenciamento
    const third = (type) => (type === "min" ? 1.1892 : 1.2599);
    for (let s = 0; s < steps; s++) {
      const bar = Math.floor(s / 16), sb = s % 16, ci = bar % 4;
      const sw = (sb % 2 === 1) ? P.swing * step : 0;
      const t = s * step, tSw = t + sw;
      if (SPT && t >= tBrk && t < tDrop - 0.001) continue; // v177: pausa de tensão antes da Grande Revelação
      const root = P.sub[ci], type = P.types[ci];
      const lastBarFill = (bar % 4 === 3) && sb >= 12;
      if (P.kick.includes(sb)) kick(t, sb === 0 ? 1.0 : 0.88);
      if (P.clap.includes(sb)) clap(t, 0.95);
      if (P.metal && SPT && P.metal.includes(sb) && bar % 2 === 1) metal(t, 0.55); // efeitos metálicos sincronizados nos cortes de treino
      if (lastBarFill && sb >= 13 && !P.clap.includes(sb)) clap(t, 0.5 + 0.12 * (sb - 12)); // virada de compasso (fill)
      const vel = (sb % 4 === 0) ? 0.55 : (sb % 2 === 0 ? 0.9 : 0.55);
      if (P.open.includes(sb)) hat(tSw, true, 0.9, (sb % 4 === 2) ? 0.35 : -0.35);
      else hat(tSw, false, vel, (sb % 2 ? 0.28 : -0.28));
      if (P.rolls && (sb === 14 || sb === 15 || (bar % 2 === 1 && sb >= 12))) hat(t + step / 2, false, 0.6, 0.2); // rolls de trap (32avos)
      if (P.bass.includes(sb)) {
        const len = P.long808 ? beat * 1.1 : beat * 0.42;
        sub808(t, root, len, sb === 0 ? 1.0 : 0.85);
        if (!P.long808 || sb % 4 === 2) bassLine(t, root, Math.min(len, beat * 0.45), 0.8);
      }
      if (P.pumpBass && !P.kick.includes(sb) && !P.bass.includes(sb)) { /* já coberto: bass 16ths em P.bass */ }
      if (sb === 0) chord(t, [1, third(type), 1.4983, 1.7818].map((r) => root * 4 * r), beat * 3.6, 1.0);
      if (P.cow && [2, 6, 10, 14].includes(sb)) cowbell(t, 0.9);
      const ai = P.arp.indexOf(sb);
      if (ai >= 0) {
        const degs = [1, third(type), 1.4983, 2, third(type) * 2, 1.4983 * 2];
        pluck(tSw, root * 8 * degs[(ai + bar) % degs.length], step * 1.6, 0.9, (ai % 2 ? 0.4 : -0.4));
      }
    }
    if (SPT) { // v177: arco dramático — impacto grave em 0,0s | pausa com batimento cardíaco | explosão + assinatura final
      sub808(0, 55, 1.6, 1.15); metal(0.0, 1.1);
      for (let hb = tBrk + 0.2, k = 0; hb < tDrop - 0.35; hb += 0.8, k++) { const v = 0.8 + 0.5 * (hb - tBrk) / Math.max(0.5, tDrop - tBrk); thump(hb, 60, v); thump(hb + 0.2, 50, v * 0.7); }
      { const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 2; bp.frequency.setValueAtTime(400, tBrk); bp.frequency.exponentialRampToValueAtTime(6000, tDrop); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tBrk); g.gain.exponentialRampToValueAtTime(0.16, tDrop - 0.05); g.gain.linearRampToValueAtTime(0.0001, tDrop + 0.02); n.connect(bp); bp.connect(g); g.connect(musicBus); n.start(tBrk); n.stop(tDrop + 0.05); }
      kick(tDrop, 1.0); clap(tDrop, 1.0); sub808(tDrop, 55, 2.4, 1.2); metal(tDrop, 1.4);
      [1, 1.5, 2].forEach((r, i) => pluck(Math.max(tDrop + 0.5, SPT - 1.7) + i * 0.3, P.sub[0] * 16 * r, 0.7, 1.0, i % 2 ? 0.3 : -0.3)); // assinatura sonora final
      metal(SPT - 0.28, 1.2); sub808(SPT - 0.28, 55, 0.5, 1.1);
    }
    // --- render + normalização
    const buf = await ctx.startRendering();
    let peak = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; } }
    const g = peak > 0 ? 0.92 / peak : 1;
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= g; }
    return { buffer: buf, bpm: P.bpm, peaks: kickTimes.filter((t) => t < dur), name: P.name, key };
  }
  function tvBufferToWavUrl(buf) {
    const n = buf.length, ch = buf.numberOfChannels, sr = buf.sampleRate, out = new ArrayBuffer(44 + n * ch * 2), v = new DataView(out);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n * ch * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * ch * 2, true);
    const chans = []; for (let c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const x = Math.max(-1, Math.min(1, chans[c][i])); v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2; }
    return URL.createObjectURL(new Blob([out], { type: "audio/wav" }));
  }
  window.NX_TV_PRESETS = TV_PRESETS;
  window.NX_RENDER_COMMERCIAL_TRACK = renderTvTrack;
  window.NX_PICK_TV_PRESET = pickTvPreset;

  async function init() {
    injectStyles();
    forceVeoDefault();
    installFetchBridge();

    const vidSection = document.getElementById("vidCatalogSection");
    if (vidSection && !document.getElementById("nxSmartPromptPanel")) {
      vidSection.insertAdjacentHTML("afterbegin", buildPanelHTML());
      populateSelects();
      bindPanelEvents();
      syncLegacyMusicEngine();
      updateCategoryAutoLockIfChanged(true);
      startAnimated4sPreview();
    }

    try {
      const res = await fetch("/api/generate?action=get_options");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.modelos) && data.modelos.length) state.modelos = data.modelos;
        populateSelects();
        applyLockedUIState();
      }
    } catch {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

// ===========================================================================
// V59: TikTok Shop bloqueado (code 100000) → popup centralizada + modal guiado de 1 clique + extensão Chrome (.zip gerado na hora)
// ===========================================================================
(function installTikTokGuide() {
  "use strict";
  const $ = (id) => document.getElementById(id);

  function crc32(bytes) {
    let c, crc = 0xffffffff;
    if (!crc32.t) { crc32.t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc32.t[n] = c >>> 0; } }
    for (let i = 0; i < bytes.length; i++) crc = crc32.t[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  // ZIP "store" (sem compressão) mínimo: suficiente para uma extensão com poucos arquivos de texto
  function buildZip(files) {
    const enc = new TextEncoder();
    const chunks = [], central = [];
    let offset = 0;
    const u16 = (n) => [n & 255, (n >> 8) & 255];
    const u32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
    files.forEach((f) => {
      const name = enc.encode(f.name), data = enc.encode(f.content), crc = crc32(data);
      const local = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...name]);
      chunks.push(local, data);
      central.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...name]));
      offset += local.length + data.length;
    });
    const cdSize = central.reduce((a, b) => a + b.length, 0);
    const end = new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cdSize), ...u32(offset), ...u16(0)]);
    return new Blob([...chunks, ...central, end], { type: "application/zip" });
  }

  const BG_JS = String.raw`var NEXORA_URL = "__ORIGIN__/";
function extractProduct() {
  return new Promise(function (resolve) {
    var q = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
    var meta = function (p) { var e = document.querySelector('meta[property="' + p + '"]'); return e ? e.content : ""; };
    var t = (meta("og:title") || (document.querySelector("h1") || {}).innerText || document.title || "").trim();
    var d = (meta("og:description") || (document.querySelector("meta[name=description]") || {}).content || "").trim();
    var s = q("table tr,li,dl div").map(function (e) { return (e.innerText || "").replace(/\s+/g, " ").trim(); }).filter(function (x) { return x.length > 5 && x.length < 120 && x.indexOf(":") > 0; }).slice(0, 16).join("; ");
    var seen = {}, im = [];
    var add = function (u) {
      if (!u || u.indexOf("http") !== 0) return;
      if (/avt|avatar|emoji|logo|icon|sprite/i.test(u)) return;
      var k = u.split("~")[0].split("?")[0];
      if (seen[k]) return; seen[k] = 1; im.push(u);
    };
    add(meta("og:image"));
    q("img").forEach(function (i) { var nw = i.naturalWidth || 0; if (nw >= 150 || (!nw && (i.width || 0) >= 150)) add(i.currentSrc || i.src || i.getAttribute("data-src")); });
    im = im.slice(0, 8);
    var total = 0;
    var conv = function (u, idx) {
      return new Promise(function (res) {
        if (idx > 5) { res(""); return; }
        var done = false, fin = function (v) { if (!done) { done = true; res(v || ""); } };
        setTimeout(function () { fin(""); }, 4000);
        try {
          var m = new Image(); m.crossOrigin = "anonymous";
          m.onload = function () {
            try {
              if (m.naturalWidth < 150) { fin(""); return; }
              var mx = Math.max(m.naturalWidth, m.naturalHeight), sc = mx > 720 ? 720 / mx : 1;
              var c = document.createElement("canvas");
              c.width = Math.round(m.naturalWidth * sc); c.height = Math.round(m.naturalHeight * sc);
              c.getContext("2d").drawImage(m, 0, 0, c.width, c.height);
              var dt = c.toDataURL("image/jpeg", 0.85);
              if (total + dt.length > 1300000) { fin(""); return; }
              total += dt.length; fin(dt);
            } catch (e) { fin(""); }
          };
          m.onerror = function () { fin(""); };
          m.src = u;
        } catch (e) { fin(""); }
      });
    };
    Promise.all(im.map(conv)).then(function (x) { resolve({ t: t.slice(0, 200), d: d.slice(0, 600), s: s.slice(0, 700), i: im, x: x }); });
  });
}
function waitTab(tabId, ms) {
  return new Promise(function (resolve) {
    var done = false;
    var fin = function () { if (!done) { done = true; chrome.tabs.onUpdated.removeListener(on); resolve(); } };
    var on = function (id, info) { if (id === tabId && info.status === "complete") fin(); };
    chrome.tabs.onUpdated.addListener(on);
    setTimeout(fin, ms);
  });
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
// Ponte com a página da NEXORA: abre o TikTok Shop em ABA OCULTA, lê o DOM, fecha a aba e devolve os dados
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.type !== "fetch") return false;
  (async function () {
    var tabId = null;
    try {
      var tab = await chrome.tabs.create({ url: msg.url, active: false });
      tabId = tab.id;
      await waitTab(tabId, 20000);
      var payload = null;
      for (var k = 0; k < 3 && !(payload && payload.i && payload.i.length); k++) {
        await sleep(k === 0 ? 1500 : 2000);
        var r = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: extractProduct });
        payload = r && r[0] && r[0].result;
      }
      sendResponse({ payload: payload });
    } catch (e) {
      sendResponse({ error: String(e && e.message || e) });
    } finally {
      if (tabId !== null) setTimeout(function () { chrome.tabs.remove(tabId).catch(function () {}); }, 2000);
    }
  })();
  return true;
});
chrome.action.onClicked.addListener(function (tab) {
  chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extractProduct }).then(function (r) {
    var p = r && r[0] && r[0].result;
    if (!p || !p.i || !p.i.length) {
      chrome.scripting.executeScript({ target: { tabId: tab.id }, func: function () { alert("NEXORA: nenhuma foto encontrada. Abra a pagina do produto no TikTok Shop e clique de novo."); } });
      return;
    }
    chrome.tabs.create({ url: NEXORA_URL + "#nexora_import=" + encodeURIComponent(JSON.stringify(p)) });
  });
});
`;

  const CONTENT_JS = String.raw`window.addEventListener("message", function (e) {
  var d = e.data;
  if (e.source !== window || !d) return;
  if (d.type === "NEXORA_EXT_PING") window.postMessage({ type: "NEXORA_EXT_PONG" }, "*");
  if (d.type === "NEXORA_EXT_FETCH") {
    chrome.runtime.sendMessage({ type: "fetch", url: d.url }, function (r) {
      window.postMessage({ type: "NEXORA_EXT_RESULT", id: d.id, payload: r && r.payload, error: (r && r.error) || (chrome.runtime.lastError && chrome.runtime.lastError.message) || "" }, "*");
    });
  }
});
window.postMessage({ type: "NEXORA_EXT_PONG" }, "*");
`;

  window.NX_DOWNLOAD_EXTENSION = function () {
    const manifest = JSON.stringify({
      manifest_version: 3,
      name: "NEXORA 1-Clique TikTok Shop",
      version: "1.0.0",
      description: "Abra o produto no TikTok Shop, clique no ícone e a NEXORA recebe título, descrição e fotos.",
      permissions: ["activeTab", "scripting", "tabs"],
      host_permissions: ["*://*.tiktok.com/*", "*://*.tiktokglobalshop.com/*"],
      content_scripts: [{ matches: [location.origin + "/*"], js: ["content.js"], run_at: "document_start" }],
      action: { default_title: "Puxar produto para a NEXORA" },
      background: { service_worker: "background.js" },
    }, null, 2);
    const blob = buildZip([
      { name: "manifest.json", content: manifest },
      { name: "background.js", content: BG_JS.replace("__ORIGIN__", location.origin) },
      { name: "content.js", content: CONTENT_JS },
      { name: "LEIA-ME.txt", content: "1) Descompacte este .zip em uma pasta.\n2) No Chrome abra chrome://extensions e ative o Modo do desenvolvedor.\n3) Clique em 'Carregar sem compactação' e escolha a pasta.\n4) Pronto: ao colar o link do TikTok Shop na NEXORA e clicar em Puxar Produto, a extensão lê tudo em segundo plano (aba oculta). Atualize a página da NEXORA depois de instalar.\n" },
    ]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nexora-extensao-1clique-chrome.zip";
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };

  // ---- Ponte invisível com a extensão Chrome NEXORA (aba oculta lê o TikTok Shop e devolve título/descrição/fotos) ----
  window.NX_EXT_PRESENT = false;
  window.addEventListener("message", (e) => {
    if (e.source !== window || !e.data) return;
    if (e.data.type === "NEXORA_EXT_PONG") window.NX_EXT_PRESENT = true;
  });
  try { window.postMessage({ type: "NEXORA_EXT_PING" }, "*"); } catch {}
  window.NX_EXT_FETCH = function (url, timeoutMs = 45000) {
    return new Promise((resolve) => {
      const id = `x${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
      const done = (v) => { window.removeEventListener("message", onMsg); clearTimeout(timer); resolve(v); };
      const onMsg = (e) => {
        if (e.source !== window || !e.data || e.data.type !== "NEXORA_EXT_RESULT" || e.data.id !== id) return;
        done(e.data.payload && Array.isArray(e.data.payload.i) && e.data.payload.i.length ? e.data.payload : null);
      };
      const timer = setTimeout(() => done(null), timeoutMs);
      window.addEventListener("message", onMsg);
      window.postMessage({ type: "NEXORA_EXT_FETCH", id, url }, "*");
    });
  };

  // botão discreto permanente, ao lado do favorito
  function addExtLink() {
    const hint = document.querySelector("#nxBmBox .nx-bm-hint");
    if (!hint || $("nxExtDownload")) return;
    const a = document.createElement("a");
    a.id = "nxExtDownload"; a.href = "#";
    a.textContent = "Baixar Extensão 1-Clique Chrome";
    a.style.cssText = "display:inline-block;margin-left:8px;font-size:10.5px;color:#7dd3fc;text-decoration:underline;opacity:.85;";
    a.onclick = (e) => { e.preventDefault(); window.NX_DOWNLOAD_EXTENSION(); };
    hint.after(a);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addExtLink); else addExtLink();

  // =========================================================================
  // MOTOR CINEMA GSAP (GREENSOCK) PARA HTML5 CANVAS — CUSTO ZERO
  // Curvas cinematográficas power3.out, expo.out, back.out, speed-ramps nos
  // cortes secos, entrada de legendas na zona segura 72,5% e sync com beatPeaks
  // =========================================================================
  (function initNexoraGsapCinemaMotion() {
    const clamp01 = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
    const cache = {};
    function getGsapEase(name, fallbackFn) {
      if (cache[name] && cache[name].gsap === window.gsap) return cache[name].fn;
      if (window.gsap && typeof window.gsap.parseEase === "function") {
        try {
          const parsed = window.gsap.parseEase(name);
          if (typeof parsed === "function") {
            cache[name] = { gsap: window.gsap, fn: (t) => parsed(clamp01(t)) };
            return cache[name].fn;
          }
        } catch {}
      }
      return (t) => fallbackFn(clamp01(t));
    }

    const fbPower3Out = (t) => 1 - Math.pow(1 - t, 3);
    const fbPower3In = (t) => t * t * t;
    const fbPower3InOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const fbExpoOut = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
    const fbExpoIn = (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10));
    const fbBackOut = (t) => {
      const c1 = 1.52;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };

    const easePower3Out = (t) => getGsapEase("power3.out", fbPower3Out)(t);
    const easePower3In = (t) => getGsapEase("power3.in", fbPower3In)(t);
    const easePower3InOut = (t) => getGsapEase("power3.inOut", fbPower3InOut)(t);
    const easeExpoOut = (t) => getGsapEase("expo.out", fbExpoOut)(t);
    const easeExpoIn = (t) => getGsapEase("expo.in", fbExpoIn)(t);
    const easeBackOut = (t) => getGsapEase("back.out(1.52)", fbBackOut)(t);

    // Pulso rítmico sincronizado ao milissegundo com beatPeaks da trilha (veo-01..62.mp3)
    function computeBeatPulse(clockSec, beatPeaks, isHumanSeg) {
      if (!Array.isArray(beatPeaks) || !beatPeaks.length) return 0;
      let minDt = 99;
      for (let i = 0; i < beatPeaks.length; i++) {
        const dt = clockSec - beatPeaks[i];
        if (dt >= -0.012 && dt <= 0.24 && dt < minDt) {
          minDt = Math.max(0, dt);
        }
      }
      if (minDt > 0.24) return 0;
      // Ataque instantâneo (0..32ms) com expo.out e decaimento elástico suave (32..240ms)
      const env = minDt < 0.032
        ? easeExpoOut(minDt / 0.032)
        : (1 - easePower3Out((minDt - 0.032) / 0.208));
      const amp = isHumanSeg ? 0.008 : 0.022;
      return Math.max(0, env) * amp;
    }

    // Speed-ramp cinematográfico seco nos cortes (ZERO motion blur artificial — foco 100% nítido no produto!)
    function computeCutSpeedRamp({ sIdx, cEl, cRem, isLastCut, isPullBackCut, isHumanSeg, zoomOutStrength, zoomInStrength, isElegantZoomNiche }) {
      const outWindow = isElegantZoomNiche ? 0.20 : 0.22;
      const inWindow = isPullBackCut ? 0.44 : (isElegantZoomNiche ? 0.38 : 0.42);
      let scaleDelta = 0;

      // Abertura hero frame 0 com pouso expo.out nítido
      if (sIdx === 0 && cEl < 0.32) {
        const openCurve = 1 - easeExpoOut(cEl / 0.32);
        scaleDelta += openCurve * (zoomInStrength * 0.36);
      }

      // Saída do corte: punch-in controlado power3.in (sem borrão)
      if (!isLastCut && cRem < outWindow) {
        const outP = clamp01(1 - cRem / outWindow);
        const outCurve = easePower3In(outP) * 0.70 + easeExpoIn(outP) * 0.30;
        scaleDelta += outCurve * zoomOutStrength * 1.10;
      }

      // Entrada do corte seguinte: desaceleração expo.out limpa e estável
      if (sIdx > 0 && cEl < inWindow) {
        const inP = clamp01(cEl / inWindow);
        const inCurve = 1 - easeExpoOut(inP);
        scaleDelta += inCurve * zoomInStrength * 1.05;
      }

      if (isHumanSeg) scaleDelta *= 0.45;
      return { scaleDelta, blurDelta: 0 };
    }

    // Entrada de legenda GSAP na zona segura 72,5% (back.out elástico + deslocamento vertical expo.out)
    function computeCaptionEntrance(elapsedInBlock) {
      const el = Math.max(0, Number(elapsedInBlock) || 0);
      const dur = 0.145;
      if (el >= dur) return { scale: 1.0, offsetY: 0, alpha: 1.0 };
      const t = clamp01(el / dur);
      const back = easeBackOut(t);
      const expo = easeExpoOut(t);
      return {
        scale: 0.84 + back * 0.16,
        offsetY: (1 - expo) * 11,
        alpha: 0.25 + expo * 0.75
      };
    }

    // Curva cinematográfica por estilo de corte (orbit_180, punch_zoom, macro_100mm, zenith_top, hero)
    function computeStyleTransform(cutStyle, p, camDyn, isRevKin) {
      const lp = clamp01(p);
      const p3Out = easePower3Out(lp);
      const expOut = easeExpoOut(lp);
      const p3InOut = easePower3InOut(lp);
      const breathe = Math.sin(lp * Math.PI);
      const slowPull = 0.65 * lp + 0.35 * p3Out;

      if (cutStyle === "orbit_180") {
        return {
          scale: 1.03 + p3Out * 0.14,
          panX: (p3InOut - 0.5) * 32,
          panY: Math.max(0, (p3Out * 0.14) * 14),
          angle: 0.015 * Math.sin(lp * Math.PI)
        };
      }
      if (cutStyle === "punch_zoom") {
        return {
          scale: 1.02 + expOut * 0.22,
          panX: (0.5 - p3Out) * 22,
          panY: Math.max(0, (expOut * 0.22) * 14),
          angle: 0
        };
      }
      if (cutStyle === "whip_zoom") {
        const snap = easeExpoOut(Math.min(1, lp * 1.65));
        return {
          scale: 1.26 - snap * 0.19 + breathe * 0.02,
          panX: (1 - snap) * 42 - 14 * lp,
          panY: Math.max(0, (1.26 - snap * 0.19 - 1.03) * 12),
          angle: (1 - snap) * 0.018
        };
      }
      if (cutStyle === "macro_100mm") {
        return {
          scale: 1.18 + p3Out * 0.10 + breathe * 0.02,
          panX: (p3InOut - 0.5) * 24,
          panY: Math.max(0, (0.10 + p3Out * 0.08) * 12),
          angle: 0
        };
      }
      if (cutStyle === "zenith_top") {
        return {
          scale: 1.16 - p3Out * 0.12,
          panX: 0,
          panY: (0.5 - p3InOut) * 14,
          angle: -0.012 * (1 - p3Out)
        };
      }
      if (cutStyle === "kinetic_showcase") {
        const sc = isRevKin ? (1.22 - slowPull * 0.18) : (1.03 + p3Out * 0.19);
        return {
          scale: sc,
          panX: -(p3InOut - 0.5) * Math.round(9 * camDyn),
          panY: Math.max(0, (sc - 1.02) * 14),
          angle: isRevKin ? -(0.020 * (1 - slowPull * 0.45)) : -(0.014 + breathe * 0.008)
        };
      }
      if (cutStyle === "continuous_10s") {
        // Veo 3.1 / Seedance 2.5 Contínuo: fluxo 100% nativo sem recorte/zoom artificial, sem circle wipe e sem cross-dissolve fantasma
        return {
          scale: 1.0,
          panX: 0,
          panY: 0,
          angle: 0
        };
      }
      if (cutStyle === "hero_close") {
        // Movimento contínuo garantido até lp = 1.0 (sem desaceleração morta nos últimos 2.5s)
        const steadyPull = 0.85 * lp + 0.15 * p3InOut;
        const sc = 1.19 - steadyPull * 0.15;
        return {
          scale: sc,
          panX: (1 - steadyPull) * Math.round(7 * camDyn),
          panY: Math.max(0, (sc - 1.02) * 14),
          angle: 0.014 * (1 - steadyPull * 0.65)
        };
      }
      const sc = 1.02 + expOut * 0.16;
      return {
        scale: sc,
        panX: (p3InOut - 0.5) * Math.round(6 * camDyn),
        panY: Math.max(0, (sc - 1.02) * 14),
        angle: 0.014 + breathe * 0.008
      };
    }

    window.NEXORA_CINEMA_MOTION = {
      version: "gsap-cinema-1.2",
      isGsapLoaded: () => Boolean(window.gsap && typeof window.gsap.parseEase === "function"),
      isCleanMuteMode: () => typeof window.NX_IS_CLEAN_VIDEO_MODE === "function" && window.NX_IS_CLEAN_VIDEO_MODE(),
      shouldBypassCompositor: (mediaItems) => Boolean(
        typeof window.NX_IS_CLEAN_VIDEO_MODE === "function" &&
        window.NX_IS_CLEAN_VIDEO_MODE() &&
        Array.isArray(mediaItems) &&
        mediaItems.length === 1 &&
        mediaItems[0] &&
        mediaItems[0].type === "video" &&
        mediaItems[0].blob
      ),
      easePower3Out,
      easePower3In,
      easePower3InOut,
      easeExpoOut,
      easeExpoIn,
      easeBackOut,
      computeBeatPulse,
      computeCutSpeedRamp,
      computeCaptionEntrance,
      computeStyleTransform
    };
  })();
})();
