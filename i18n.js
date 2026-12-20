// NEXORA.AI -> i18n (PT | EN | ES). Módulo isolado em IIFE, carregado no final do index.html.
// 100% local e gratuito: dicionário + regras de substituição no navegador, sem API externa.
// Opera SOMENTE sobre texto visível (text nodes, placeholder, title, aria-label, alt, label de <option>/<optgroup>).
// O texto original em português fica em WeakMaps: voltar para PT restaura o texto EXATO. Nunca altera IDs, handlers, values,
// payloads, prompts nem a lógica dos motores. Textarea/input (conteúdo do usuário) nunca são traduzidos.
(function (root) {
  "use strict";

  // ---------- dicionário [PT, EN, ES] (chave = texto sem emojis/símbolos iniciais) ----------
  var ROWS = [
    // cabeçalho / marca
    ["NEXORA.AI — Estúdio Cinema IA para E-commerce & TikTok Shop", "NEXORA.AI — AI Cinema Studio for E-commerce & TikTok Shop", "NEXORA.AI — Estudio de Cine IA para E-commerce y TikTok Shop"],
    ["Estúdio Cinema IA para E-commerce & TikTok Shop", "AI Cinema Studio for E-commerce & TikTok Shop", "Estudio de Cine IA para E-commerce y TikTok Shop"],
    ["Único no Brasil", "One of a kind in Brazil", "Único en Brasil"],
    ["Blindagem Anti-Bloqueio e Anti-Punição para TikTok Shop", "Anti-Block and Anti-Penalty Shielding for TikTok Shop", "Blindaje Anti-Bloqueo y Anti-Sanción para TikTok Shop"],
    ["Rotação anti-repetição, 9:16 limpo na zona segura e proteção para contas TikTok Shop", "Anti-repetition rotation, clean 9:16 in the safe zone and protection for TikTok Shop accounts", "Rotación anti-repetición, 9:16 limpio en la zona segura y protección para cuentas de TikTok Shop"],
    ["105 Universos 3D", "105 3D Universes", "105 Universos 3D"],
    ["60 Vozes PT-BR", "60 PT-BR Voices", "60 Voces PT-BR"],
    ["Blindado TikTok Shop", "TikTok Shop Shielded", "Blindado TikTok Shop"],
    ["Estúdio Pro Ativo", "Pro Studio Active", "Estudio Pro Activo"],
    ["Sistema de créditos será ativado na próxima etapa", "Credits system will be enabled in the next stage", "El sistema de créditos se activará en la próxima etapa"],
    ["Ferramentas do Estúdio", "Studio Tools", "Herramientas del Estudio"],
    ["Etapas para criar seu vídeo", "Steps to create your video", "Pasos para crear tu video"],
    ["Ações rápidas", "Quick actions", "Acciones rápidas"],
    // abas
    ["Superprodução", "Super Production", "Superproducción"],
    ["Vídeo 9:16 Cinema + Voz + Legenda", "Cinema 9:16 Video + Voice + Captions", "Video 9:16 Cine + Voz + Subtítulos"],
    ["Importar Vídeo", "Import Video", "Importar Video"],
    ["Adicionar Voz & Legenda (Zero GPU)", "Add Voice & Captions (Zero GPU)", "Añadir Voz y Subtítulos (Cero GPU)"],
    ["Imagens 9:16", "9:16 Images", "Imágenes 9:16"],
    ["105 fotos Cinema • Macro • UGC", "105 Cinema • Macro • UGC photos", "105 fotos Cine • Macro • UGC"],
    ["Narração PT-BR", "PT-BR Narration", "Narración PT-BR"],
    ["60 Vozes (30 Masc + 30 Fem)", "60 Voices (30 Male + 30 Female)", "60 Voces (30 Masc + 30 Fem)"],
    ["Remover Fundo", "Remove Background", "Quitar Fondo"],
    ["Recorte em PNG Transparente", "Transparent PNG Cutout", "Recorte en PNG Transparente"],
    ["Publicar & Agendar", "Publish & Schedule", "Publicar y Programar"],
    ["YouTube • Instagram • Facebook • TikTok", "YouTube • Instagram • Facebook • TikTok", "YouTube • Instagram • Facebook • TikTok"],
    ["Minha Biblioteca", "My Library", "Mi Biblioteca"],
    ["Vídeos e imagens salvos • reutilize sem gastar créditos", "Saved videos and images • reuse without spending credits", "Videos e imágenes guardados • reutiliza sin gastar créditos"],
    ["Creative Studio", "Creative Studio", "Creative Studio"],
    // etapas
    ["Produto & Tempo", "Product & Duration", "Producto y Duración"],
    ["Envie a foto", "Upload the photo", "Sube la foto"],
    ["Estilo & Trilha", "Style & Soundtrack", "Estilo y Banda Sonora"],
    ["Automático ativo", "Automatic on", "Automático activo"],
    ["Voz & Legenda", "Voice & Captions", "Voz y Subtítulos"],
    ["Opcional PT-BR", "Optional PT-BR", "Opcional PT-BR"],
    ["Gerar Vídeo", "Generate Video", "Generar Video"],
    ["Pronto em 9:16", "Ready in 9:16", "Listo en 9:16"],
    ["Produto", "Product", "Producto"],
    ["Duração do Vídeo", "Video Duration", "Duración del Video"],
    ["Duração", "Duration", "Duración"],
    // produto
    ["Foto do Produto & Direção Visual", "Product Photo & Visual Direction", "Foto del Producto y Dirección Visual"],
    ["Qualquer produto •", "Any product •", "Cualquier producto •"],
    ["Zona Segura TikTok Shop", "TikTok Shop Safe Zone", "Zona Segura TikTok Shop"],
    ["Meus Produtos Salvos", "My Saved Products", "Mis Productos Guardados"],
    ["0 salvos • 0 créditos p/ reutilizar", "0 saved • 0 credits to reuse", "0 guardados • 0 créditos para reutilizar"],
    ["Salvar Produto", "Save Product", "Guardar Producto"],
    ["Novo Produto", "New Product", "Nuevo Producto"],
    ["Seus produtos preparados (PNG sem fundo + 6 ângulos 3D + descrição IA) são salvos automaticamente aqui para você criar novos vídeos em outros cenários sem pagar pelos PNGs de novo!", "Your prepared products (background-free PNG + 6 3D angles + AI description) are saved here automatically so you can create new videos in other scenes without paying for the PNGs again!", "¡Tus productos preparados (PNG sin fondo + 6 ángulos 3D + descripción IA) se guardan aquí automáticamente para crear nuevos videos en otros escenarios sin pagar de nuevo por los PNG!"],
    ["Cole o Link do Produto (TikTok Shop / Loja)", "Paste the Product Link (TikTok Shop / Store)", "Pega el Enlace del Producto (TikTok Shop / Tienda)"],
    ["(Opção principal • 1 clique)", "(Main option • 1 click)", "(Opción principal • 1 clic)"],
    ["Puxar Produto e Fotos do Link", "Fetch Product and Photos from Link", "Obtener Producto y Fotos del Enlace"],
    ["Puxar do TikTok Shop", "Pull from TikTok Shop", "Obtener de TikTok Shop"],
    ["Arraste o botão para a barra de favoritos. No TikTok Shop, abra o produto e clique nele: título, descrição e até 8 fotos (com a assinatura original do TikTok) chegam aqui.", "Drag the button to your bookmarks bar. On TikTok Shop, open the product and click it: title, description and up to 8 photos (with TikTok's original signature) arrive here.", "Arrastra el botón a la barra de marcadores. En TikTok Shop, abre el producto y haz clic en él: título, descripción y hasta 8 fotos (con la firma original de TikTok) llegan aquí."],
    ["Trocar foto escolhida pela IA (opcional)", "Replace the photo chosen by the AI (optional)", "Cambiar la foto elegida por la IA (opcional)"],
    ["Enviar Foto do Produto", "Upload Product Photo", "Subir Foto del Producto"],
    ["JPG, PNG ou WebP", "JPG, PNG or WebP", "JPG, PNG o WebP"],
    ["Aguardando Hero...", "Waiting for Hero...", "Esperando Hero..."],
    ["Ângulo 1: Hero Frontal", "Angle 1: Front Hero", "Ángulo 1: Hero Frontal"],
    ["PNG 720×1280 isolado", "Isolated 720×1280 PNG", "PNG 720×1280 aislado"],
    ["Aguardando 2º ângulo...", "Waiting for 2nd angle...", "Esperando 2.º ángulo..."],
    ["Ângulo 2: Lateral / Detalhe 3D", "Angle 2: Side / 3D Detail", "Ángulo 2: Lateral / Detalle 3D"],
    ["Referência 3D do vídeo", "Video 3D reference", "Referencia 3D del video"],
    ["Remover Fundo (PNG)", "Remove Background (PNG)", "Quitar Fondo (PNG)"],
    ["Fundo Branco — Remover Fundo (PNG)", "White Background — Remove Background (PNG)", "Fondo Blanco — Quitar Fondo (PNG)"],
    ["Fundo Removido (PNG Pronto)", "Background Removed (PNG Ready)", "Fondo Quitado (PNG Listo)"],
    ["Gerar Imagem Hero PNG", "Generate Hero PNG Image", "Generar Imagen Hero PNG"],
    ["Duração do Vídeo (Toque para escolher)", "Video Duration (Tap to choose)", "Duración del Video (Toca para elegir)"],
    ["6 Cortes • ~1,6s cada", "6 Cuts • ~1.6s each", "6 Cortes • ~1,6s cada uno"],
    ["8-9 Cortes • ~1,7s cada", "8-9 Cuts • ~1.7s each", "8-9 Cortes • ~1,7s cada uno"],
    ["11-12 Cortes • ~1,7s cada", "11-12 Cuts • ~1.7s each", "11-12 Cortes • ~1,7s cada uno"],
    ["15-18 Cortes • ~1,8s cada", "15-18 Cuts • ~1.8s each", "15-18 Cortes • ~1,8s cada uno"],
    ["Posição Física do Produto", "Product Physical Position", "Posición Física del Producto"],
    ["Auto-Universal (Qualquer Produto)", "Auto-Universal (Any Product)", "Auto-Universal (Cualquier Producto)"],
    ["Em pé na base (Perfume, Relógio, Pote)", "Standing on its base (Perfume, Watch, Jar)", "De pie sobre su base (Perfume, Reloj, Tarro)"],
    ["Deitado horizontal (Tênis, Óculos, Mouse)", "Lying horizontally (Sneakers, Glasses, Mouse)", "Acostado horizontal (Zapatillas, Gafas, Ratón)"],
    ["Em bandeja / maleta aberta (Kit, Joia)", "On a tray / open case (Kit, Jewelry)", "En bandeja / maletín abierto (Kit, Joya)"],
    ["Estilo de Direção", "Direction Style", "Estilo de Dirección"],
    ["Blockbuster Hollywood Universal (Padrão)", "Universal Hollywood Blockbuster (Default)", "Blockbuster Hollywood Universal (Predeterminado)"],
    ["Uso Real nas Mãos/Mesa (Tech / Gadget)", "Real Use in Hands/Desk (Tech / Gadget)", "Uso Real en Manos/Mesa (Tech / Gadget)"],
    ["Uso Real Aplicação (Perfume / Cosmético)", "Real Application Use (Perfume / Cosmetic)", "Uso Real Aplicación (Perfume / Cosmético)"],
    ["Uso Real no Pulso (Relógio / Pulseira)", "Real Use on the Wrist (Watch / Bracelet)", "Uso Real en la Muñeca (Reloj / Pulsera)"],
    ["Uso Real no Rosto/Corpo (Óculos / Joia)", "Real Use on Face/Body (Glasses / Jewelry)", "Uso Real en Rostro/Cuerpo (Gafas / Joya)"],
    ["Detecção IA automática: ao enviar a foto, a IA identifica o produto, preenche os campos abaixo e adapta cenário, ritmo e trilha.", "Automatic AI detection: when you upload the photo, the AI identifies the product, fills in the fields below and adapts scene, pacing and soundtrack.", "Detección IA automática: al subir la foto, la IA identifica el producto, rellena los campos de abajo y adapta escenario, ritmo y banda sonora."],
    ["Detalhe p/ Super Macro 100mm (Preenchido pela IA)", "Detail for Super Macro 100mm (Filled by AI)", "Detalle para Súper Macro 100mm (Rellenado por la IA)"],
    ["Descrição Visual do Produto (Fidelidade 100% • IA)", "Product Visual Description (100% Fidelity • AI)", "Descripción Visual del Producto (Fidelidad 100% • IA)"],
    ["Prints do Anúncio", "Ad Screenshots", "Capturas del Anuncio"],
    ["(Opcional — Extração Automática de Dados)", "(Optional — Automatic Data Extraction)", "(Opcional — Extracción Automática de Datos)"],
    ["Extrair dados dos prints", "Extract data from screenshots", "Extraer datos de las capturas"],
    ["Limpar prints", "Clear screenshots", "Borrar capturas"],
    ["SEO pronto para copiar", "SEO ready to copy", "SEO listo para copiar"],
    ["Copiar Tudo", "Copy All", "Copiar Todo"],
    ["Regenerar SEO", "Regenerate SEO", "Regenerar SEO"],
    // avançado
    ["Configurações Avançadas: Motor 3D, Coreografia, Edição & Limite de Tempo (padrão ativo)", "Advanced Settings: 3D Engine, Choreography, Editing & Time Limit (default on)", "Configuración Avanzada: Motor 3D, Coreografía, Edición y Límite de Tiempo (predeterminado activo)"],
    ["Motor de Vídeo 3D", "3D Video Engine", "Motor de Video 3D"],
    ["Acabamento da Montagem", "Edit Finish", "Acabado del Montaje"],
    ["Blockbuster (Speed-Ramp + Corte Seco Limpo)", "Blockbuster (Speed-Ramp + Clean Hard Cut)", "Blockbuster (Speed-Ramp + Corte Seco Limpio)"],
    ["Cinema Limpo (Cortes Secos Suaves)", "Clean Cinema (Soft Hard Cuts)", "Cine Limpio (Cortes Secos Suaves)"],
    ["Hyper-Viral (Whip-Pan Agressivo)", "Hyper-Viral (Aggressive Whip-Pan)", "Hiper-Viral (Whip-Pan Agresivo)"],
    ["Limite Máximo de Geração", "Maximum Generation Limit", "Límite Máximo de Generación"],
    ["4m30s (Padrão Rápido • 100% 3D)", "4m30s (Fast Default • 100% 3D)", "4m30s (Rápido Predeterminado • 100% 3D)"],
    ["10m00s (Estendido)", "10m00s (Extended)", "10m00s (Extendido)"],
    ["Rápido 3m15s", "Fast 3m15s", "Rápido 3m15s"],
    ["Coreografia 3D v15 (7 Ângulos Únicos + Panorâmica + Zero Equipamento):", "3D Choreography v15 (7 Unique Angles + Pan + Zero Equipment):", "Coreografía 3D v15 (7 Ángulos Únicos + Panorámica + Cero Equipo):"],
    ["100% universal nos 105 universos", "100% universal across the 105 universes", "100% universal en los 105 universos"],
    ["Escolha 1 dos 105 Cenários de Imagem 9:16", "Choose 1 of the 105 9:16 Image Scenes", "Elige 1 de los 105 Escenarios de Imagen 9:16"],
    ["Todas Categorias (105)", "All Categories (105)", "Todas las Categorías (105)"],
    ["Master Cinema (5)", "Master Cinema (5)", "Master Cine (5)"],
    ["Ação, Eclipse & Reator (10)", "Action, Eclipse & Reactor (10)", "Acción, Eclipse y Reactor (10)"],
    ["VFX 1000fps & Impacto (10)", "VFX 1000fps & Impact (10)", "VFX 1000fps e Impacto (10)"],
    ["Luxo Noir & Joalheria (10)", "Noir Luxury & Jewelry (10)", "Lujo Noir y Joyería (10)"],
    ["TikTok Shop Hard-Sell (10)", "TikTok Shop Hard-Sell (10)", "TikTok Shop Hard-Sell (10)"],
    ["Personagens & Cinema (10)", "Characters & Cinema (10)", "Personajes y Cine (10)"],
    ["UGC Criador Real (15)", "Real Creator UGC (15)", "UGC Creador Real (15)"],
    ["POV Primeira Pessoa (15)", "First-Person POV (15)", "POV Primera Persona (15)"],
    ["Estúdio Pro Macro (10)", "Pro Macro Studio (10)", "Estudio Pro Macro (10)"],
    ["Lifestyle & Ambientes (10)", "Lifestyle & Environments (10)", "Lifestyle y Ambientes (10)"],
    ["Sortear", "Randomize", "Sortear"],
    ["Escolher Cenário Manualmente (105 Universos 3D — Opcional)", "Choose Scene Manually (105 3D Universes — Optional)", "Elegir Escenario Manualmente (105 Universos 3D — Opcional)"],
    ["Abrir catálogo", "Open catalog", "Abrir catálogo"],
    ["Todos os 105 Universos", "All 105 Universes", "Todos los 105 Universos"],
    ["Buscar cenário (eclipse, água, estúdio branco, UGC, POV, garagem)...", "Search scene (eclipse, water, white studio, UGC, POV, garage)...", "Buscar escenario (eclipse, agua, estudio blanco, UGC, POV, garaje)..."],
    ["Buscar cenário (eclipse, água negra, estúdio branco, janela UGC, garagem)...", "Search scene (eclipse, black water, white studio, UGC window, garage)...", "Buscar escenario (eclipse, agua negra, estudio blanco, ventana UGC, garaje)..."],
    // narração
    ["Narração em Português (60 Vozes) & Legendas", "Portuguese Narration (60 Voices) & Captions", "Narración en Portugués (60 Voces) y Subtítulos"],
    ["Sincronia exata •", "Exact sync •", "Sincronía exacta •"],
    ["10s, 15s, 20s e 30s", "10s, 15s, 20s and 30s", "10s, 15s, 20s y 30s"],
    ["Trilha Sonora de Agência (Volume Baixo p/ Voz)", "Agency Soundtrack (Low Volume for Voice)", "Banda Sonora de Agencia (Volumen Bajo para la Voz)"],
    ["Minha Trilha MP3/WAV (Começa direto no Drop)", "My MP3/WAV Track (Starts right at the Drop)", "Mi Pista MP3/WAV (Empieza directo en el Drop)"],
    ["Mudo (Somente SFX Sutil ou Só Narração)", "Muted (Subtle SFX only or Narration only)", "Silencio (Solo SFX sutil o solo Narración)"],
    ["Ou Enviar Sua Trilha MP3/WAV", "Or Upload Your MP3/WAV Track", "O Sube Tu Pista MP3/WAV"],
    ["Ativar Narração PT-BR + Legendas Sincronizadas", "Enable PT-BR Narration + Synced Captions", "Activar Narración PT-BR + Subtítulos Sincronizados"],
    ["60 vozes profissionais com legenda automática na zona segura", "60 professional voices with automatic captions in the safe zone", "60 voces profesionales con subtítulos automáticos en la zona segura"],
    ["Efeitos Sonoros de Transição (Whoosh)", "Transition Sound Effects (Whoosh)", "Efectos de Sonido de Transición (Whoosh)"],
    ["Viradas limpas no ritmo dos cortes", "Clean turns on the beat of the cuts", "Giros limpios al ritmo de los cortes"],
    ["Alternar Lados (Direita ↔ Esquerda)", "Alternate Sides (Right ↔ Left)", "Alternar Lados (Derecha ↔ Izquierda)"],
    ["Desligar apenas para rótulos com texto: o Keyframe 2 usa o Hero espelhado para girar ao lado oposto.", "Turn off only for labels with text: Keyframe 2 uses the mirrored Hero to turn to the opposite side.", "Desactivar solo para etiquetas con texto: el Keyframe 2 usa el Hero reflejado para girar al lado opuesto."],
    ["Motor de vídeo / custo", "Video engine / cost", "Motor de video / costo"],
    ["Rápido (Veo 3.1 Fast • ~1.5 min)", "Fast (Veo 3.1 Fast • ~1.5 min)", "Rápido (Veo 3.1 Fast • ~1.5 min)"],
    ["Econômico (Kling 2.5 Turbo Pro • menor custo)", "Economy (Kling 2.5 Turbo Pro • lower cost)", "Económico (Kling 2.5 Turbo Pro • menor costo)"],
    ["Estilo Criativo TikTok Shop: Automático por Nicho ou escolha 1 dos 28 estilos", "TikTok Shop Creative Style: Automatic by Niche or pick 1 of 28 styles", "Estilo Creativo TikTok Shop: Automático por Nicho o elige 1 de los 28 estilos"],
    ["Gênero (30 Masc / 30 Fem)", "Gender (30 Male / 30 Female)", "Género (30 Masc / 30 Fem)"],
    ["Masculinas (30 Vozes)", "Male (30 Voices)", "Masculinas (30 Voces)"],
    ["Femininas (30 Vozes)", "Female (30 Voices)", "Femeninas (30 Voces)"],
    ["Escolha o Locutor", "Choose the Narrator", "Elige al Locutor"],
    ["Ritmo da Fala", "Speech Pace", "Ritmo del Habla"],
    ["Comercial Natural (1.08x)", "Natural Commercial (1.08x)", "Comercial Natural (1.08x)"],
    ["Dinâmico TikTok (1.14x)", "Dynamic TikTok (1.14x)", "Dinámico TikTok (1.14x)"],
    ["Ritmo Comercial TV (1.18x • Padrão)", "TV Commercial Pace (1.18x • Default)", "Ritmo Comercial TV (1.18x • Predeterminado)"],
    ["Máximo Vibrante (1.20x)", "Maximum Vibrant (1.20x)", "Máximo Vibrante (1.20x)"],
    ["Legenda Embutida no MP4 Final", "Burned-in Caption in Final MP4", "Subtítulo Incrustado en el MP4 Final"],
    ["Incluir Legendas na Zona Segura (72,5%)", "Include Captions in the Safe Zone (72.5%)", "Incluir Subtítulos en la Zona Segura (72,5%)"],
    ["Vídeo Limpo sem Legenda Embutida", "Clean Video without Burned-in Caption", "Video Limpio sin Subtítulo Incrustado"],
    ["Estilo da Legenda", "Caption Style", "Estilo del Subtítulo"],
    ["Viral (Branco + Amarelo)", "Viral (White + Yellow)", "Viral (Blanco + Amarillo)"],
    ["Nativo TikTok (Caixa Branca)", "TikTok Native (White Box)", "Nativo TikTok (Caja Blanca)"],
    ["Karaokê Pílula (CapCut)", "Karaoke Pill (CapCut)", "Karaoke Píldora (CapCut)"],
    ["Sem Legenda (Limpo)", "No Caption (Clean)", "Sin Subtítulo (Limpio)"],
    ["Tamanho da Letra", "Font Size", "Tamaño de la Letra"],
    ["Extra Compacta (19px)", "Extra Compact (19px)", "Extra Compacta (19px)"],
    ["Padrão TikTok Shop (23px)", "TikTok Shop Default (23px)", "Predeterminado TikTok Shop (23px)"],
    ["Média (28px)", "Medium (28px)", "Media (28px)"],
    ["Posição Segura", "Safe Position", "Posición Segura"],
    ["Zona Segura (72.5%)", "Safe Zone (72.5%)", "Zona Segura (72.5%)"],
    ["Centro (52%)", "Center (52%)", "Centro (52%)"],
    ["Topo (22%)", "Top (22%)", "Superior (22%)"],
    ["Onde você vai anunciar? (Amarra a chamada CTA da narração automaticamente)", "Where will you advertise? (Automatically ties in the narration CTA)", "¿Dónde vas a anunciar? (Vincula automáticamente el CTA de la narración)"],
    ["TikTok Shop — fecho natural de benefício", "TikTok Shop — natural benefit closing", "TikTok Shop — cierre natural de beneficio"],
    ["WhatsApp — CTA: \"Chama no WhatsApp agora e garanta o seu!\"", "WhatsApp — CTA: \"Message us on WhatsApp now and get yours!\"", "WhatsApp — CTA: \"¡Escríbenos por WhatsApp ahora y consigue el tuyo!\""],
    ["Instagram (Reels / Stories) — CTA: \"Toque em Saiba Mais agora e garanta o seu!\"", "Instagram (Reels / Stories) — CTA: \"Tap Learn More now and get yours!\"", "Instagram (Reels / Stories) — CTA: \"¡Toca en Más información ahora y consigue el tuyo!\""],
    ["Facebook Ads (Feed / Reels) — CTA: \"Clique em Saiba Mais aqui embaixo e garanta o seu!\"", "Facebook Ads (Feed / Reels) — CTA: \"Click Learn More below and get yours!\"", "Facebook Ads (Feed / Reels) — CTA: \"¡Haz clic en Más información aquí abajo y consigue el tuyo!\""],
    ["Universal — CTA: \"Clique no botão aqui embaixo e garanta o seu agora!\"", "Universal — CTA: \"Click the button below and get yours now!\"", "Universal — CTA: \"¡Haz clic en el botón de abajo y consigue el tuyo ahora!\""],
    ["Qual é o produto?", "What is the product?", "¿Cuál es el producto?"],
    ["OBRIGATÓRIO P/ GERAR NARRAÇÃO", "REQUIRED TO GENERATE NARRATION", "OBLIGATORIO PARA GENERAR NARRACIÓN"],
    ["Gerar Narração Persuasiva", "Generate Persuasive Narration", "Generar Narración Persuasiva"],
    ["Obrigatório digitar o nome do produto acima (ex: Óculos de Sol) antes de gerar a narração!", "You must type the product name above (e.g. Sunglasses) before generating the narration!", "¡Es obligatorio escribir el nombre del producto arriba (ej: Gafas de Sol) antes de generar la narración!"],
    ["Roteiro da Narração PT-BR (Sempre Único • Super Gancho + CTA • Edite se quiser)", "PT-BR Narration Script (Always Unique • Super Hook + CTA • Edit if you wish)", "Guion de la Narración PT-BR (Siempre Único • Súper Gancho + CTA • Edítalo si quieres)"],
    ["Ex: Óculos de Sol / Tênis Esportivo / Perfume Árabe / Relógio", "E.g.: Sunglasses / Running Shoes / Arabic Perfume / Watch", "Ej: Gafas de Sol / Zapatillas Deportivas / Perfume Árabe / Reloj"],
    ["Ex: Óculos de Sol / Tênis Esportivo / Perfume Árabe / Relógio / Whey Protein", "E.g.: Sunglasses / Running Shoes / Arabic Perfume / Watch / Whey Protein", "Ej: Gafas de Sol / Zapatillas Deportivas / Perfume Árabe / Reloj / Whey Protein"],
    ["Ex: Óculos de Sol / Perfume Importado / Tênis Esportivo / Relógio", "E.g.: Sunglasses / Imported Perfume / Running Shoes / Watch", "Ej: Gafas de Sol / Perfume Importado / Zapatillas Deportivas / Reloj"],
    ["1º escreva o produto acima e clique em '✨ Gerar Narração Persuasiva', ou digite sua narração aqui...", "First type the product above and click '✨ Generate Persuasive Narration', or type your narration here...", "Primero escribe el producto arriba y haz clic en '✨ Generar Narración Persuasiva', o escribe tu narración aquí..."],
    ["1º escreva o produto acima e clique em '✨ Gerar Narração Persuasiva', ou digite o seu próprio roteiro aqui...", "First type the product above and click '✨ Generate Persuasive Narration', or type your own script here...", "Primero escribe el producto arriba y haz clic en '✨ Generar Narración Persuasiva', o escribe tu propio guion aquí..."],
    ["Digite o texto da sua narração aqui ou gere uma persuasiva acima...", "Type your narration text here or generate a persuasive one above...", "Escribe el texto de tu narración aquí o genera una persuasiva arriba..."],
    ["Preenchido automaticamente ao enviar a foto...", "Filled in automatically when you upload the photo...", "Se rellena automáticamente al subir la foto..."],
    ["https://vt.tiktok.com/... ou link da loja", "https://vt.tiktok.com/... or store link", "https://vt.tiktok.com/... o enlace de la tienda"],
    ["Pré-visualização dos 2 ângulos isolados", "Preview of the 2 isolated angles", "Vista previa de los 2 ángulos aislados"],
    ["Modo de Legenda", "Caption Mode", "Modo de Subtítulo"],
    // importar vídeo / estúdio de narração
    ["Importar Vídeo Pronto • Narração & Legendas", "Import Finished Video • Narration & Captions", "Importar Video Listo • Narración y Subtítulos"],
    ["Zero custo de vídeo GPU", "Zero GPU video cost", "Cero costo de video GPU"],
    ["• Mantém trilha original", "• Keeps original soundtrack", "• Mantiene la pista original"],
    ["Clique para Importar seu Vídeo Pronto (.MP4 ou .WEBM)", "Click to Import your Finished Video (.MP4 or .WEBM)", "Haz clic para Importar tu Video Listo (.MP4 o .WEBM)"],
    ["Reaproveite qualquer vídeo 9:16 já gerado para aplicar qualquer uma das 60 vozes e legendas TikTok Shop sem gastar créditos de vídeo.", "Reuse any 9:16 video you already generated to apply any of the 60 voices and TikTok Shop captions without spending video credits.", "Reutiliza cualquier video 9:16 ya generado para aplicar cualquiera de las 60 voces y subtítulos TikTok Shop sin gastar créditos de video."],
    ["1. Gênero (60 Vozes)", "1. Gender (60 Voices)", "1. Género (60 Voces)"],
    ["2. Locutor Persuasivo PT-BR", "2. PT-BR Persuasive Narrator", "2. Locutor Persuasivo PT-BR"],
    ["3. Ritmo da Fala", "3. Speech Pace", "3. Ritmo del Habla"],
    ["4. Estilo da Legenda", "4. Caption Style", "4. Estilo del Subtítulo"],
    ["5. Tamanho da Letra", "5. Font Size", "5. Tamaño de la Letra"],
    ["6. Posição Segura", "6. Safe Position", "6. Posición Segura"],
    ["7. Volume da Trilha do Vídeo Original", "7. Original Video Track Volume", "7. Volumen de la Pista del Video Original"],
    ["8. Calibração de Duração", "8. Duration Calibration", "8. Calibración de Duración"],
    ["9. Escreva o Produto", "9. Write the Product", "9. Escribe el Producto"],
    ["Viral TikTok Shop (Amarelo Ouro)", "Viral TikTok Shop (Golden Yellow)", "Viral TikTok Shop (Amarillo Oro)"],
    ["Karaokê Pílula (CapCut Pro)", "Karaoke Pill (CapCut Pro)", "Karaoke Píldora (CapCut Pro)"],
    ["Sem Legenda (Só Narração)", "No Caption (Narration Only)", "Sin Subtítulo (Solo Narración)"],
    ["Trilha Original Baixa (75% • Ideal p/ Voz)", "Low Original Track (75% • Ideal for Voice)", "Pista Original Baja (75% • Ideal para la Voz)"],
    ["Trilha Original Normal (100%)", "Normal Original Track (100%)", "Pista Original Normal (100%)"],
    ["Bem Baixinha (45%)", "Very Low (45%)", "Muy Baja (45%)"],
    ["Silenciar Original (0%)", "Mute Original (0%)", "Silenciar Original (0%)"],
    ["Automático (Duração exata do vídeo)", "Automatic (Exact video duration)", "Automático (Duración exacta del video)"],
    ["OBRIGATÓRIO ANTES DE GERAR A NARRAÇÃO", "REQUIRED BEFORE GENERATING THE NARRATION", "OBLIGATORIO ANTES DE GENERAR LA NARRACIÓN"],
    ["Gerar Narração Persuasiva (Nova)", "Generate Persuasive Narration (New)", "Generar Narración Persuasiva (Nueva)"],
    ["Obrigatório digitar o produto acima (ex: Óculos de Sol) para a narração falar exatamente sobre ele!", "You must type the product above (e.g. Sunglasses) so the narration talks exactly about it!", "¡Es obligatorio escribir el producto arriba (ej: Gafas de Sol) para que la narración hable exactamente de él!"],
    ["Roteiro da Narração & Legenda (Grafia 100% Travada + Sync Whisper)", "Narration & Caption Script (100% Locked Spelling + Whisper Sync)", "Guion de Narración y Subtítulo (Ortografía 100% Bloqueada + Sync Whisper)"],
    ["Sync por Clock de Áudio Real + Grafia Original Travada", "Sync by Real Audio Clock + Original Spelling Locked", "Sync por Reloj de Audio Real + Ortografía Original Bloqueada"],
    ["Opcional: Clonar Voz Própria (MiniMax) — você já tem 60 vozes prontas acima", "Optional: Clone Your Own Voice (MiniMax) — you already have 60 ready voices above", "Opcional: Clonar Voz Propia (MiniMax) — ya tienes 60 voces listas arriba"],
    ["Opcional: Clonar Voz Própria (MiniMax)", "Optional: Clone Your Own Voice (MiniMax)", "Opcional: Clonar Voz Propia (MiniMax)"],
    ["Clone Masculino (Opcional)", "Male Clone (Optional)", "Clon Masculino (Opcional)"],
    ["Clone Feminino (Opcional)", "Female Clone (Optional)", "Clon Femenino (Opcional)"],
    ["Clone Masculino", "Male Clone", "Clon Masculino"],
    ["Clone Feminino", "Female Clone", "Clon Femenino"],
    ["Opcional (60 vozes já ativas)", "Optional (60 voices already active)", "Opcional (60 voces ya activas)"],
    ["Opcional (30 vozes prontas)", "Optional (30 ready voices)", "Opcional (30 voces listas)"],
    ["Enviar Áudio Masc", "Upload Male Audio", "Subir Audio Masc"],
    ["Enviar Áudio Fem", "Upload Female Audio", "Subir Audio Fem"],
    ["Limpar", "Clear", "Borrar"],
    ["Estúdio de Narração Comercial PT-BR (60 Vozes)", "PT-BR Commercial Narration Studio (60 Voices)", "Estudio de Narración Comercial PT-BR (60 Voces)"],
    ["30 Masculinas + 30 Femininas •", "30 Male + 30 Female •", "30 Masculinas + 30 Femeninas •"],
    ["10s a 30s", "10s to 30s", "10s a 30s"],
    ["1. Escolha o Gênero da Voz", "1. Choose the Voice Gender", "1. Elige el Género de la Voz"],
    ["Vozes Masculinas (30)", "Male Voices (30)", "Voces Masculinas (30)"],
    ["Vozes Femininas (30)", "Female Voices (30)", "Voces Femeninas (30)"],
    ["2. Duração do Vídeo Alvo", "2. Target Video Duration", "2. Duración del Video Objetivo"],
    ["3. Locutor / Timbre", "3. Narrator / Timbre", "3. Locutor / Timbre"],
    ["4. Ritmo / Dinamismo", "4. Pace / Dynamism", "4. Ritmo / Dinamismo"],
    ["Escreva o Produto", "Write the Product", "Escribe el Producto"],
    ["Gerar Persuasiva (Nova)", "Generate Persuasive (New)", "Generar Persuasiva (Nueva)"],
    ["Roteiro em Português (PT-BR)", "Script in Portuguese (PT-BR)", "Guion en Portugués (PT-BR)"],
    // remover fundo
    ["Removedor de Fundo Inteligente (PNG HD)", "Smart Background Remover (HD PNG)", "Removedor de Fondo Inteligente (PNG HD)"],
    ["Envie qualquer foto do seu produto no card acima. A IA recorta as bordas com precisão cirúrgica de estúdio e devolve um", "Upload any photo of your product in the card above. The AI cuts out the edges with surgical studio precision and returns a", "Sube cualquier foto de tu producto en la tarjeta de arriba. La IA recorta los bordes con precisión quirúrgica de estudio y devuelve un"],
    ["PNG 100% transparente", "100% transparent PNG", "PNG 100% transparente"],
    ["pronto para baixar ou aplicar imediatamente nos seus vídeos e imagens 9:16.", "ready to download or apply immediately to your 9:16 videos and images.", "listo para descargar o aplicar de inmediato en tus videos e imágenes 9:16."],
    ["Remover Fundo e Gerar PNG Transparente", "Remove Background and Generate Transparent PNG", "Quitar Fondo y Generar PNG Transparente"],
    // botões principais / preview
    ["Gerar Superprodução (10s • 6 Cortes Dinâmicos)", "Generate Super Production (10s • 6 Dynamic Cuts)", "Generar Superproducción (10s • 6 Cortes Dinámicos)"],
    ["Aplicar Narração + Legendas no Vídeo Importado (Zero Custo Vídeo)", "Apply Narration + Captions to the Imported Video (Zero Video Cost)", "Aplicar Narración + Subtítulos al Video Importado (Cero Costo de Video)"],
    ["Gerar Imagem 9:16 Cinema (Nano Banana)", "Generate Cinema 9:16 Image (Nano Banana)", "Generar Imagen 9:16 Cine (Nano Banana)"],
    ["Gerar Narração PT-BR (10s • Voz Masculina)", "Generate PT-BR Narration (10s • Male Voice)", "Generar Narración PT-BR (10s • Voz Masculina)"],
    ["Preview 9:16 & Download MP4", "9:16 Preview & MP4 Download", "Vista Previa 9:16 y Descarga MP4"],
    ["1080×1920 Full HD", "1080×1920 Full HD", "1080×1920 Full HD"],
    ["PREVIEW 9:16", "9:16 PREVIEW", "VISTA PREVIA 9:16"],
    ["ZONA SEGURA", "SAFE ZONE", "ZONA SEGURA"],
    ["105 Universos Cinema + 105 Imagens", "105 Cinema Universes + 105 Images", "105 Universos de Cine + 105 Imágenes"],
    ["universais p/ qualquer produto físico.", "universal for any physical product.", "universales para cualquier producto físico."],
    ["60 Vozes PT-BR (30 Masc + 30 Fem)", "60 PT-BR Voices (30 Male + 30 Female)", "60 Voces PT-BR (30 Masc + 30 Fem)"],
    ["com roteiros persuasivos inéditos.", "with brand-new persuasive scripts.", "con guiones persuasivos inéditos."],
    ["Legendas TikTok Shop 23px", "TikTok Shop 23px Captions", "Subtítulos TikTok Shop 23px"],
    ["com sincronia por relógio de áudio e grafia travada.", "with audio-clock sync and locked spelling.", "con sincronía por reloj de audio y ortografía bloqueada."],
    ["100% Blindado:", "100% Shielded:", "100% Blindado:"],
    ["zero preço na fala, produto na zona segura superior.", "no price in the speech, product in the upper safe zone.", "cero precio en el habla, producto en la zona segura superior."],
    ["Resumo antes de gerar", "Summary before generating", "Resumen antes de generar"],
    ["Foto do produto", "Product photo", "Foto del producto"],
    ["Aguardando foto", "Waiting for photo", "Esperando foto"],
    ["10s (4 Cenas)", "10s (4 Scenes)", "10s (4 Escenas)"],
    ["Modelo & Trilha", "Model & Soundtrack", "Modelo y Banda Sonora"],
    ["Automático • Lyria 2", "Automatic • Lyria 2", "Automático • Lyria 2"],
    ["Somente trilha", "Soundtrack only", "Solo pista"],
    ["Gerar Vídeo 9:16 Agora (10s)", "Generate 9:16 Video Now (10s)", "Generar Video 9:16 Ahora (10s)"],
    ["Estorno automático de créditos em caso de falha na IA", "Automatic credit refund if the AI fails", "Reembolso automático de créditos si la IA falla"],
    ["Preview", "Preview", "Vista previa"],
    ["Gerar Vídeo (10s)", "Generate Video (10s)", "Generar Video (10s)"],
    ["— Plataforma Comercial de Criação Audiovisual IA para E-commerce & TikTok Shop", "— AI Audiovisual Creation Commercial Platform for E-commerce & TikTok Shop", "— Plataforma Comercial de Creación Audiovisual IA para E-commerce y TikTok Shop"],
    ["Google Veo 3.1 Contínuo • Matriz Combinatória por Nicho • FLUX 3 Edit • Gate Gemini Vision • 60 Vozes PT-BR • Render 9:16 HD", "Google Veo 3.1 Continuous • Niche Combinatorial Matrix • FLUX 3 Edit • Gemini Vision Gate • 60 PT-BR Voices • 9:16 HD Render", "Google Veo 3.1 Continuo • Matriz Combinatoria por Nicho • FLUX 3 Edit • Gate Gemini Vision • 60 Voces PT-BR • Render 9:16 HD"],
    ["Comercial Natural (1.05x)", "Natural Commercial (1.05x)", "Comercial Natural (1.05x)"],
    ["Rápido Viral (1.18x)", "Fast Viral (1.18x)", "Rápido Viral (1.18x)"],
    ["Máximo ElevenLabs (1.20x)", "Maximum ElevenLabs (1.20x)", "Máximo ElevenLabs (1.20x)"],
    ["Selecionado:", "Selected:", "Seleccionado:"],
    // créditos / conta (nexora-saas.js)
    ["Saldo: -- créditos", "Balance: -- credits", "Saldo: -- créditos"],
    ["Planos e Recarga", "Plans & Top-up", "Planes y Recarga"],
    ["Extrato", "Statement", "Extracto"],
    ["Painel Admin", "Admin Panel", "Panel Admin"],
    ["Entrar / Criar Conta", "Sign in / Create Account", "Iniciar sesión / Crear Cuenta"],
    ["Sair", "Sign out", "Salir"],
    ["Fechar", "Close", "Cerrar"],
    ["Acessar NEXORA.AI", "Access NEXORA.AI", "Acceder a NEXORA.AI"],
    ["Criar Conta Profissional", "Create Professional Account", "Crear Cuenta Profesional"],
    ["Crie sua conta agora e receba créditos iniciais para produzir seus primeiros anúncios.", "Create your account now and get starter credits to produce your first ads.", "Crea tu cuenta ahora y recibe créditos iniciales para producir tus primeros anuncios."],
    ["Entre com seu e-mail e senha para carregar seus créditos e criar vídeos e imagens.", "Sign in with your e-mail and password to load your credits and create videos and images.", "Inicia sesión con tu correo y contraseña para cargar tus créditos y crear videos e imágenes."],
    ["Seu nome ou nome da loja", "Your name or store name", "Tu nombre o nombre de la tienda"],
    ["seu@email.com", "you@email.com", "tu@email.com"],
    ["Sua senha (mínimo 6 caracteres)", "Your password (minimum 6 characters)", "Tu contraseña (mínimo 6 caracteres)"],
    ["Criar Minha Conta", "Create My Account", "Crear Mi Cuenta"],
    ["Entrar no Estúdio", "Enter the Studio", "Entrar al Estudio"],
    ["Já tenho conta", "I already have an account", "Ya tengo cuenta"],
    ["Criar conta", "Create account", "Crear cuenta"],
    ["Preencha seu e-mail e sua senha.", "Fill in your e-mail and password.", "Completa tu correo y tu contraseña."],
    ["Autenticando com segurança...", "Authenticating securely...", "Autenticando de forma segura..."],
    ["Servidor de acesso indisponível no momento.", "Access server unavailable at the moment.", "Servidor de acceso no disponible en este momento."],
    ["Conectando ao Mercado Pago com segurança...", "Connecting to Mercado Pago securely...", "Conectando con Mercado Pago de forma segura..."],
    ["Planos e Recarga de Créditos", "Plans & Credit Top-up", "Planes y Recarga de Créditos"],
    ["Escolha o pacote ideal para escalar seus vídeos e fotos de alta conversão via Pix ou Cartão.", "Choose the ideal package to scale your high-converting videos and photos via Pix or Card.", "Elige el paquete ideal para escalar tus videos y fotos de alta conversión vía Pix o Tarjeta."],
    ["Pacote Inicial — 60 Créditos", "Starter Pack — 60 Credits", "Paquete Inicial — 60 Créditos"],
    ["Ideal para validar produtos e primeiras campanhas", "Ideal for validating products and first campaigns", "Ideal para validar productos y primeras campañas"],
    ["Plano Criador Pro — 180 Créditos", "Creator Pro Plan — 180 Credits", "Plan Creador Pro — 180 Créditos"],
    ["Mais escolhido • Rotina diária de vídeos 9:16", "Most popular • Daily 9:16 video routine", "El más elegido • Rutina diaria de videos 9:16"],
    ["Plano Escala — 450 Créditos", "Scale Plan — 450 Credits", "Plan Escala — 450 Créditos"],
    ["Alta produção para lojas e múltiplas contas", "High output for stores and multiple accounts", "Alta producción para tiendas y múltiples cuentas"],
    ["Comprar Agora", "Buy Now", "Comprar Ahora"],
    ["Extrato de Créditos", "Credits Statement", "Extracto de Créditos"],
    ["Nenhuma movimentação registrada ainda.", "No transactions recorded yet.", "Ninguna movimiento registrado todavía."],
    ["Movimentação", "Transaction", "Movimiento"],
    ["Painel Administrativo", "Administrative Panel", "Panel Administrativo"],
    ["Adicione ou ajuste créditos de qualquer cliente instantaneamente.", "Add or adjust any customer's credits instantly.", "Añade o ajusta los créditos de cualquier cliente al instante."],
    ["Quantidade de créditos", "Amount of credits", "Cantidad de créditos"],
    ["Nome do plano (ex: Plano Criador Pro)", "Plan name (e.g. Creator Pro Plan)", "Nombre del plan (ej: Plan Creador Pro)"],
    ["Seu pagamento foi confirmado! Seus créditos já foram liberados ou estão sendo atualizados no seu saldo.", "Your payment was confirmed! Your credits have been released or are being updated in your balance.", "¡Tu pago fue confirmado! Tus créditos ya fueron liberados o se están actualizando en tu saldo."],
    ["O pagamento foi cancelado ou não finalizado. Você pode tentar novamente quando quiser.", "The payment was canceled or not completed. You can try again whenever you want.", "El pago fue cancelado o no se finalizó. Puedes intentarlo de nuevo cuando quieras."],
    // Publicar & Agendar
    ["Publique ou agende o que você já produziu. Sem chave da rede, você recebe o pacote pronto + legenda SEO.", "Publish or schedule what you've already produced. Without the network key, you get the ready package + SEO caption.", "Publica o programa lo que ya produjiste. Sin la clave de la red, recibes el paquete listo + subtítulo SEO."],
    ["Voltar", "Back", "Volver"],
    ["Último vídeo da Superprodução", "Latest Super Production video", "Último video de la Superproducción"],
    ["Último criativo do Creative Studio", "Latest Creative Studio creative", "Último creativo del Creative Studio"],
    ["https://… URL pública da mídia", "https://… public media URL", "https://… URL pública del medio"],
    ["Usar URL", "Use URL", "Usar URL"],
    ["Nenhuma mídia selecionada. Use um dos botões acima.", "No media selected. Use one of the buttons above.", "Ningún medio seleccionado. Usa uno de los botones de arriba."],
    ["Nome do produto (opcional se já preenchido no estúdio)", "Product name (optional if already filled in the studio)", "Nombre del producto (opcional si ya está en el estudio)"],
    ["Regerar SEO Completo", "Regenerate Full SEO", "Regenerar SEO Completo"],
    ["Copiar tudo", "Copy all", "Copiar todo"],
    ["Título SEO", "SEO Title", "Título SEO"],
    ["(YouTube e cabeçalho · máx. 100)", "(YouTube and headline · max. 100)", "(YouTube y encabezado · máx. 100)"],
    ["Descrição Otimizada", "Optimized Description", "Descripción Optimizada"],
    ["(gancho, benefícios e CTA)", "(hook, benefits and CTA)", "(gancho, beneficios y CTA)"],
    ["Palavras-chave SEO", "SEO Keywords", "Palabras clave SEO"],
    ["(separadas por vírgula)", "(comma-separated)", "(separadas por comas)"],
    ["palavra 1, palavra 2, palavra 3", "word 1, word 2, word 3", "palabra 1, palabra 2, palabra 3"],
    ["Hashtags Otimizadas", "Optimized Hashtags", "Hashtags Optimizados"],
    ["(3 hashtags, do menor ao maior alcance)", "(3 hashtags, from smallest to largest reach)", "(3 hashtags, de menor a mayor alcance)"],
    ["Publicar agora", "Publish now", "Publicar ahora"],
    ["Agendar data/hora", "Schedule date/time", "Programar fecha/hora"],
    ["Confirmar", "Confirm", "Confirmar"],
    ["Fila de Publicações", "Publishing Queue", "Cola de Publicaciones"],
    ["Atualizar", "Refresh", "Actualizar"],
    ["Rede", "Network", "Red"],
    ["Status", "Status", "Estado"],
    ["Quando", "When", "Cuándo"],
    ["Detalhes", "Details", "Detalles"],
    ["Publicar aqui", "Publish here", "Publicar aquí"],
    ["Conectar", "Connect", "Conectar"],
    ["Desconectar", "Disconnect", "Desconectar"],
    ["Conectado", "Connected", "Conectado"],
    ["Pronto para conectar", "Ready to connect", "Listo para conectar"],
    ["Aguardando chave API no servidor", "Waiting for API key on the server", "Esperando clave API en el servidor"],
    ["Shorts / Vídeo", "Shorts / Video", "Shorts / Video"],
    ["Reels / Feed", "Reels / Feed", "Reels / Feed"],
    ["Página", "Page", "Página"],
    ["Vídeo", "Video", "Video"],
    ["Origem:", "Source:", "Origen:"],
    ["Baixar mídia", "Download media", "Descargar medio"],
    ["Tipo: vídeo", "Type: video", "Tipo: video"],
    ["Tipo: imagem", "Type: image", "Tipo: imagen"],
    ["Publicando…", "Publishing…", "Publicando…"],
    ["Agendando…", "Scheduling…", "Programando…"],
    ["Enviando mídia para nuvem de publicação...", "Uploading media to the publishing cloud...", "Subiendo el medio a la nube de publicación..."],
    ["Mídia enviada. Publicando…", "Media uploaded. Publishing…", "Medio subido. Publicando…"],
    ["Mídia enviada. Agendando…", "Media uploaded. Scheduling…", "Medio subido. Programando…"],
    ["Selecione ao menos uma rede.", "Select at least one network.", "Selecciona al menos una red."],
    ["Marque ao menos uma rede.", "Check at least one network.", "Marca al menos una red."],
    ["Selecione a mídia (vídeo, criativo, arquivo ou URL).", "Select the media (video, creative, file or URL).", "Selecciona el medio (video, creativo, archivo o URL)."],
    ["Escolha a data e a hora do agendamento.", "Choose the scheduling date and time.", "Elige la fecha y la hora de la programación."],
    ["Escreva ou gere a legenda antes de publicar.", "Write or generate the caption before publishing.", "Escribe o genera el subtítulo antes de publicar."],
    ["Entre na sua conta NEXORA para usar o módulo.", "Sign in to your NEXORA account to use the module.", "Inicia sesión en tu cuenta NEXORA para usar el módulo."],
    ["SEO gerado automaticamente (sem custo). Edite livremente antes de confirmar.", "SEO generated automatically (no cost). Edit freely before confirming.", "SEO generado automáticamente (sin costo). Edita libremente antes de confirmar."],
    ["SEO completo regerado (sem custo). Edite qualquer campo antes de confirmar.", "Full SEO regenerated (no cost). Edit any field before confirming.", "SEO completo regenerado (sin costo). Edita cualquier campo antes de confirmar."],
    ["publicado ✅", "published ✅", "publicado ✅"],
    ["agendado ⏰", "scheduled ⏰", "programado ⏰"],
    ["pacote pronto 📦", "package ready 📦", "paquete listo 📦"],
    ["falhou ❌", "failed ❌", "falló ❌"],
    ["Aguardando chave API", "Waiting for API key", "Esperando clave API"],
    // Minha Biblioteca
    ["Tudo o que você gera é salvo aqui automaticamente. Reutilize vídeos e PNGs prontos para economizar créditos.", "Everything you generate is saved here automatically. Reuse ready videos and PNGs to save credits.", "Todo lo que generas se guarda aquí automáticamente. Reutiliza videos y PNG listos para ahorrar créditos."],
    ["Todos", "All", "Todos"],
    ["Vídeos", "Videos", "Videos"],
    ["Imagens PNG", "PNG Images", "Imágenes PNG"],
    ["Buscar por nome ou origem…", "Search by name or source…", "Buscar por nombre u origen…"],
    ["+ Salvar mídia atual", "+ Save current media", "+ Guardar medio actual"],
    ["Força o salvamento da imagem/vídeo que já está carregado na tela", "Forces saving the image/video already loaded on screen", "Fuerza el guardado de la imagen/video ya cargado en pantalla"],
    ["Usar no Vídeo", "Use in Video", "Usar en el Video"],
    ["Publicar / Agendar", "Publish / Schedule", "Publicar / Programar"],
    ["Baixar", "Download", "Descargar"],
    ["Excluir", "Delete", "Eliminar"],
    ["Imagem", "Image", "Imagen"],
    ["Carregando…", "Loading…", "Cargando…"],
    ["Nenhuma mídia por aqui ainda. Vídeos, PNGs sem fundo e criativos gerados são salvos automaticamente.", "No media here yet. Videos, background-free PNGs and generated creatives are saved automatically.", "Aún no hay medios aquí. Los videos, PNG sin fondo y creativos generados se guardan automáticamente."],
    ["Item excluído.", "Item deleted.", "Elemento eliminado."],
    ["Dispensar", "Dismiss", "Descartar"],
    ["Falha ao salvar automaticamente na biblioteca:", "Failed to save automatically to the library:", "Error al guardar automáticamente en la biblioteca:"],
    ["Procurando mídias na tela…", "Looking for media on screen…", "Buscando medios en pantalla…"],
    ["Nenhuma imagem ou vídeo gerado foi encontrado na tela agora. Gere/abra a mídia e tente de novo.", "No generated image or video was found on screen right now. Generate/open the media and try again.", "No se encontró ninguna imagen o video generado en pantalla ahora. Genera/abre el medio e inténtalo de nuevo."],
    ["Remover Fundo", "Remove Background", "Quitar Fondo"]
  ];

  // ---------- glossário (palavras/frases PT -> EN/ES) para textos dinâmicos fora do dicionário ----------
  // chave minúscula; casamento case-insensitive com limites de palavra Unicode; replace preserva a capitalização inicial.
  var GLOSS = [
    ["créditos disponíveis", "available credits", "créditos disponibles"],
    ["crédito(s)", "credit(s)", "crédito(s)"], ["créditos", "credits", "créditos"], ["crédito", "credit", "crédito"],
    ["itens salvos", "saved items", "elementos guardados"], ["item salvo", "saved item", "elemento guardado"],
    ["na busca", "in search", "en la búsqueda"], ["salvos", "saved", "guardados"], ["salvo", "saved", "guardado"],
    ["p/ reutilizar", "to reuse", "para reutilizar"], ["para reutilizar", "to reuse", "para reutilizar"],
    ["cortes", "cuts", "cortes"], ["corte", "cut", "corte"], ["cada", "each", "cada uno"],
    ["caracteres", "characters", "caracteres"], ["alvo", "target", "objetivo"],
    ["vozes", "voices", "voces"], ["voz", "voice", "voz"], ["masculinas", "male", "masculinas"], ["femininas", "female", "femeninas"],
    ["masc", "male", "masc"], ["fem", "female", "fem"],
    ["vídeos", "videos", "videos"], ["vídeo", "video", "video"], ["imagens", "images", "imágenes"], ["imagem", "image", "imagen"],
    ["narração", "narration", "narración"], ["legendas", "captions", "subtítulos"], ["legenda", "caption", "subtítulo"],
    ["trilha sonora", "soundtrack", "banda sonora"], ["trilha", "track", "pista"], ["roteiro", "script", "guion"],
    ["produtos", "products", "productos"], ["produto", "product", "producto"], ["foto", "photo", "foto"], ["fotos", "photos", "fotos"],
    ["fundo", "background", "fondo"], ["cenário", "scene", "escenario"], ["cenários", "scenes", "escenarios"], ["cenas", "scenes", "escenas"],
    ["universos", "universes", "universos"], ["gerando", "generating", "generando"], ["gerar", "generate", "generar"], ["gerado", "generated", "generado"],
    ["baixar", "download", "descargar"], ["copiar", "copy", "copiar"], ["salvar", "save", "guardar"], ["excluir", "delete", "eliminar"],
    ["atualizar", "refresh", "actualizar"], ["buscar", "search", "buscar"], ["publicar", "publish", "publicar"], ["agendar", "schedule", "programar"],
    ["agendado", "scheduled", "programado"], ["publicado", "published", "publicado"], ["voltar", "back", "volver"], ["fechar", "close", "cerrar"],
    ["sair", "sign out", "salir"], ["entrar", "sign in", "entrar"], ["saldo", "balance", "saldo"], ["plano", "plan", "plan"], ["planos", "plans", "planes"],
    ["usuário", "user", "usuario"], ["senha", "password", "contraseña"], ["conta", "account", "cuenta"], ["erro", "error", "error"],
    ["sucesso", "success", "éxito"], ["aguardando", "waiting", "esperando"], ["pronto", "ready", "listo"], ["carregando", "loading", "cargando"],
    ["obrigatório", "required", "obligatorio"], ["opcional", "optional", "opcional"], ["padrão", "default", "predeterminado"], ["automático", "automatic", "automático"],
    ["superprodução", "super production", "superproducción"], ["origem", "source", "origen"], ["ideal para", "ideal for", "ideal para"], ["dinâmicos", "dynamic", "dinámicos"], ["mídia", "media", "medio"], ["rede", "network", "red"],
    ["ação", "action", "acción"], ["retenção", "retention", "retención"], ["energia viral", "viral energy", "energía viral"], ["envolvente", "immersive", "envolvente"],
    ["dinâmico", "dynamic", "dinámico"], ["sofisticação", "sophistication", "sofisticación"], ["limpo", "clean", "limpio"], ["ângulos", "angles", "ángulos"], ["ângulo", "angle", "ángulo"],
    ["únicos", "unique", "únicos"], ["panorâmica", "pan", "panorámica"], ["equipamento", "equipment", "equipo"], ["alternativo", "alternative", "alternativo"],
    ["econômico", "economy", "económico"], ["manual", "manual", "manual"], ["rápido", "fast", "rápido"], ["máximo", "maximum", "máximo"], ["natural", "natural", "natural"], ["comercial", "commercial", "comercial"],
    ["remover fundo", "remove background", "quitar fondo"], ["fundo removido", "background removed", "fondo quitado"], ["remover", "remove", "quitar"], ["enviar", "upload", "subir"],
    ["escolher", "choose", "elegir"], ["escolha", "choose", "elige"], ["adicionar", "add", "añadir"], ["criar", "create", "crear"], ["importar", "import", "importar"],
    ["aplicar", "apply", "aplicar"], ["limpar", "clear", "borrar"], ["usar", "use", "usar"], ["abrir", "open", "abrir"], ["agora", "now", "ahora"], ["aqui", "here", "aquí"], ["ou", "or", "o"],
    ["tela", "screen", "pantalla"], ["segundos", "seconds", "segundos"], ["minutos", "minutes", "minutos"]
  ];
  var LABEL = { pt: "pt-BR", en: "en", es: "es" };
  var IDX = { pt: 0, en: 1, es: 2 };

  // ---------- utilitários de tradução (sem DOM) ----------
  var DICT = {};
  ROWS.forEach(function (r) { DICT[normKey(r[0])] = r; });
  function normKey(s) { return String(s).replace(/\s+/g, " ").trim().toLowerCase(); }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  var GLOSS_RX = {}; var GLOSS_MAP = {};
  ["en", "es"].forEach(function (lang) {
    var i = IDX[lang], map = {}, keys = [];
    GLOSS.forEach(function (g) { map[g[0]] = g[i]; keys.push(g[0]); });
    keys.sort(function (a, b) { return b.length - a.length; });
    GLOSS_MAP[lang] = map;
    GLOSS_RX[lang] = new RegExp("(^|[^\\p{L}\\p{N}_])(" + keys.map(esc).join("|") + ")(?![\\p{L}\\p{N}_])", "giu");
  });
  function matchCase(from, to) {
    if (!from || !to || from[0] === from[0].toLowerCase()) return to;
    var words = from.split(" "); // "Remover Fundo" -> "Remove Background" (Title Case preservado)
    if (words.length > 1 && words.every(function (w) { return w[0] === w[0].toUpperCase(); })) return to.replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); });
    return to[0].toUpperCase() + to.slice(1);
  }
  function gloss(text, lang) {
    return text.replace(GLOSS_RX[lang], function (m, pre, word) { var to = GLOSS_MAP[lang][word.toLowerCase()]; return pre + matchCase(word, to); });
  }
  // separa símbolos/emojis iniciais e finais (ex.: "🎬 ", " ✅") do texto traduzível
  function split(text) {
    var m = /^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N})\]"'”’.!?…]*)$/u.exec(text);
    return m ? { pre: m[1], core: m[2], post: m[3] } : { pre: "", core: text, post: "" };
  }
  // Tradução de uma string PT -> lang. 'pt' (ou idioma desconhecido) devolve o original. Nunca lança.
  function translate(text, lang) {
    try {
      if (lang !== "en" && lang !== "es") return text;
      var s = String(text == null ? "" : text);
      if (!/\p{L}/u.test(s)) return s;
      var lead = /^\s*/.exec(s)[0], trail = /\s*$/.exec(s)[0], body = s.slice(lead.length, s.length - trail.length);
      if (!body) return s;
      var out = tr(body, lang);
      return lead + out + trail;
    } catch (e) { return text; }
  }
  function tr(body, lang) {
    var i = IDX[lang], row = DICT[normKey(body)];
    if (row) return row[i];
    var p = split(body), r2 = p.core && DICT[normKey(p.core)];
    if (r2) return p.pre + r2[i] + p.post;
    var r3 = p.core && p.post && DICT[normKey(p.core + p.post)]; // ex.: "Título:" (pontuação final faz parte da chave)
    if (r3) return p.pre + r3[i];
    // linhas compostas por vários trechos separados por quebra de linha
    if (/\n/.test(body)) return body.split("\n").map(function (ln) { return ln.trim() ? translate(ln, lang) : ln; }).join("\n");
    // prefixo traduzível + resto dinâmico: "Chave: valor"
    var colon = /^([^:]{2,60}:)(\s*[\s\S]*)$/.exec(p.core);
    if (colon) { var rk = DICT[normKey(colon[1])]; if (rk) return p.pre + rk[i] + colon[2] + p.post; }
    var g = gloss(p.core, lang);
    if (lang === "en") g = g.replace(/(\d) a (\d)/g, "$1 to $2");
    return p.pre + g + p.post;
  }

  var api = { translate: translate, rows: ROWS, glossary: GLOSS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; // testes locais

  // ---------- camada DOM ----------
  var doc = root && root.document;
  if (!doc || !root.addEventListener) return;
  var STORE = "nx_lang", lang = "pt";
  var textState = new WeakMap(), attrState = new WeakMap(), optState = new WeakMap(), titleState = null;
  var ATTRS = ["placeholder", "title", "aria-label", "alt"];
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1, PRE: 1, INPUT: 1, SVG: 1 }; // texto de conteúdo do usuário/código nunca é traduzido
  // Elementos cujo texto é lido/reescrito pela lógica do app (MutationObserver próprio): nunca tocados, para evitar ping-pong.
  var SKIP_IDS = { nxQsDur: 1, btnDockBuild: 1, nxLinkStatus: 1, nxLangSwitch: 1 };

  function skipEl(el, forAttrs) {
    for (var n = el; n && n.nodeType === 1; n = n.parentNode) {
      if (!forAttrs && SKIP_TAGS[String(n.tagName || "").toUpperCase()]) return true; // placeholder/title de inputs e textareas SÃO traduzidos
      if (n.id && SKIP_IDS[n.id]) return true;
      if (n.getAttribute && (n.getAttribute("data-nx-i18n") === "off" || n.getAttribute("contenteditable") === "true")) return true;
    }
    return false;
  }
  function processText(node) {
    var parent = node.parentNode;
    if (!parent || parent.nodeType !== 1) return;
    if (String(parent.tagName).toUpperCase() === "OPTION") { processOption(parent); return; }
    var st = textState.get(node), cur = node.data;
    if (!st) { if (lang === "pt" || !/\p{L}/u.test(cur) || skipEl(parent)) return; st = { orig: cur, last: cur, fights: 0 }; textState.set(node, st); }
    else if (cur !== st.last) { // o app reescreveu o texto: o novo valor é o novo original
      st.fights = cur === st.orig ? st.fights + 1 : 0; st.orig = cur; st.last = cur;
    }
    if (st.fights > 3) return; // o app reverte a tradução em loop: desiste deste nó
    var want = lang === "pt" ? st.orig : translate(st.orig, lang);
    if (node.data !== want) node.data = want;
    st.last = node.data;
  }
  function processOption(opt) {
    if (skipEl(opt.parentNode, true)) return;
    var st = optState.get(opt), text = opt.text != null ? opt.text : opt.textContent;
    if (!st) { if (lang === "pt") return; st = { orig: text, had: opt.hasAttribute("label") }; optState.set(opt, st); }
    else if (text !== st.orig && !st.setting) st.orig = text;
    if (st.had) return; // opção já tinha label próprio: não mexe
    if (lang === "pt") opt.removeAttribute("label");
    else { var t = translate(st.orig, lang); if (t !== st.orig) opt.setAttribute("label", t); else opt.removeAttribute("label"); }
  }
  function attrNames(el) { return String(el.tagName).toUpperCase() === "OPTGROUP" ? ATTRS.concat(["label"]) : ATTRS; }
  function processAttrs(el) {
    if (!el.getAttribute || skipEl(el, true)) return;
    var names = attrNames(el), map = attrState.get(el);
    for (var i = 0; i < names.length; i++) {
      var a = names[i], cur = el.getAttribute(a), st = map && map[a];
      if (cur == null) { if (st) delete map[a]; continue; }
      if (!st) { if (lang === "pt" || !/\p{L}/u.test(cur)) continue; if (!map) { map = {}; attrState.set(el, map); } st = map[a] = { orig: cur, last: cur }; }
      else if (cur !== st.last) { st.orig = cur; st.last = cur; }
      var want = lang === "pt" ? st.orig : translate(st.orig, lang);
      if (cur !== want) el.setAttribute(a, want);
      st.last = want;
    }
  }
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) { processText(node); return; }
    if (node.nodeType !== 1 && node.nodeType !== 9 && node.nodeType !== 11) return;
    if (node.nodeType === 1) {
      var tag = String(node.tagName).toUpperCase();
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return;
      if (tag === "TEXTAREA") { processAttrs(node); return; } // só placeholder/title: o texto digitado pelo usuário nunca é tocado
      if (node.id && SKIP_IDS[node.id]) return;
      if (tag === "OPTION") { processOption(node); return; }
      processAttrs(node);
    }
    var kids = node.childNodes || [];
    for (var i = 0; i < kids.length; i++) walk(kids[i]);
  }
  function processTitle() {
    if (!doc.title && !titleState) return;
    if (!titleState) { if (lang === "pt") return; titleState = { orig: doc.title, last: doc.title }; }
    else if (doc.title !== titleState.last) { titleState.orig = doc.title; titleState.last = doc.title; }
    var want = lang === "pt" ? titleState.orig : translate(titleState.orig, lang);
    if (doc.title !== want) doc.title = want;
    titleState.last = doc.title;
  }

  // ---------- observador com debounce (sem loop: descarta os registros gerados pelas próprias escritas) ----------
  var observer = null, pending = [], timer = null;
  function flush() {
    timer = null;
    var batch = pending; pending = [];
    for (var i = 0; i < batch.length; i++) { try { walk(batch[i]); } catch (e) {} }
    try { processTitle(); } catch (e) {}
    if (observer && observer.takeRecords) observer.takeRecords();
  }
  function onMutations(records) {
    if (lang === "pt" && !hasState) return;
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (r.type === "childList") { for (var j = 0; j < r.addedNodes.length; j++) pending.push(r.addedNodes[j]); }
      else if (r.type === "characterData" || r.type === "attributes") pending.push(r.target);
    }
    if (pending.length && !timer) timer = setTimeout(flush, 90);
  }
  var hasState = false;
  function startObserver() {
    if (observer || !root.MutationObserver) return;
    observer = new root.MutationObserver(onMutations);
    observer.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(["label"]) });
  }

  // ---------- seletor de idioma ----------
  var BTN = [["pt", "🇧🇷 PT", "Português"], ["en", "🇺🇸 EN", "English"], ["es", "🇪🇸 ES", "Español"]];
  var CSS = ".nx-lang{display:inline-flex;gap:2px;padding:2px;border-radius:999px;background:rgba(15,26,23,.72);border:1px solid rgba(148,163,184,.35);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);margin-right:8px;flex:0 0 auto}" +
    ".nx-lang button{background:transparent;border:0;color:#cbd5e1;font:inherit;font-size:11.5px;font-weight:800;padding:4px 9px;border-radius:999px;cursor:pointer;white-space:nowrap}" +
    ".nx-lang button:hover{color:#fff}.nx-lang button.on{background:linear-gradient(135deg,#0ea5e9,#22c55e);color:#04141a}" +
    ".nx-lang.nx-lang-float{position:fixed;top:8px;right:8px;z-index:99999}";
  function buildSwitch() {
    if (doc.getElementById("nxLangSwitch")) return true;
    var host = doc.querySelector(".nx-exec-right") || doc.querySelector(".nav-right");
    var box = doc.createElement("div"); box.id = "nxLangSwitch"; box.className = "nx-lang" + (host ? "" : " nx-lang-float");
    box.setAttribute("role", "group"); box.setAttribute("aria-label", "Language");
    BTN.forEach(function (b) {
      var el = doc.createElement("button"); el.type = "button"; el.setAttribute("data-lang", b[0]); el.title = b[2]; el.textContent = b[1];
      el.addEventListener("click", function () { setLang(b[0]); });
      box.appendChild(el);
    });
    if (!doc.getElementById("nxLangStyle")) { var st = doc.createElement("style"); st.id = "nxLangStyle"; st.textContent = CSS; doc.head.appendChild(st); }
    if (host) host.insertBefore(box, host.firstChild); else doc.body.appendChild(box);
    paintSwitch();
    return !!host;
  }
  function paintSwitch() {
    var box = doc.getElementById("nxLangSwitch"); if (!box) return;
    var bs = box.childNodes;
    for (var i = 0; i < bs.length; i++) { var on = bs[i].getAttribute("data-lang") === lang; bs[i].className = on ? "on" : ""; bs[i].setAttribute("aria-pressed", on ? "true" : "false"); }
  }
  function setLang(next, silent) {
    if (!IDX.hasOwnProperty(next)) next = "pt";
    var changed = next !== lang;
    lang = next;
    try { root.localStorage.setItem(STORE, lang); } catch (e) {}
    try { doc.documentElement.lang = LABEL[lang]; } catch (e) {}
    if (lang !== "pt") hasState = true;
    walk(doc.body); processTitle(); paintSwitch();
    if (observer && observer.takeRecords) observer.takeRecords();
    if (changed && !silent) {
      try { root.dispatchEvent(new root.CustomEvent("nx:language-changed", { detail: { lang: lang, locale: LABEL[lang] } })); } catch (e) {}
    }
    return lang;
  }
  function init() {
    var saved = "pt";
    try { saved = root.localStorage.getItem(STORE) || "pt"; } catch (e) {}
    if (!IDX.hasOwnProperty(saved)) saved = "pt";
    var attached = buildSwitch();
    startObserver();
    // a barra de conta (nexora-saas.js) pode ser criada depois: reposiciona o seletor quando ela aparecer
    if (!attached) { var tries = 0, iv = setInterval(function () { var host = doc.querySelector(".nx-exec-right"), box = doc.getElementById("nxLangSwitch"); if (host && box && box.parentNode !== host) { box.className = "nx-lang"; host.insertBefore(box, host.firstChild); clearInterval(iv); } if (++tries > 20) clearInterval(iv); }, 500); }
    if (saved !== "pt") setLang(saved, true); else { try { doc.documentElement.lang = LABEL.pt; } catch (e) {} paintSwitch(); }
  }
  root.nxI18n = { get lang() { return lang; }, set: setLang, t: function (s) { return translate(s, lang); }, translate: translate };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
