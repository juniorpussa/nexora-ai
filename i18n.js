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
    ["Narração", "Narration", "Narración"],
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
    // Guia de Design: landing de 6 seções, sidebar, command palette
    ["Comerciais de 10s em 9:16 Full HD, com narração e legendas em português, inglês e espanhol, trilha e efeitos sonoros.", "10-second Full HD 9:16 commercials, with narration and captions in Portuguese, English and Spanish, music and sound effects.", "Comerciales de 10 s en 9:16 Full HD, con narración y subtítulos en portugués, inglés y español, música y efectos de sonido."],
    ["Voz em português, inglês e espanhol", "Voice in Portuguese, English and Spanish", "Voz en portugués, inglés y español"],
    ["Ativar som do vídeo", "Unmute video", "Activar sonido del video"],
    ["Silenciar vídeo", "Mute video", "Silenciar video"],
    ["Trocar vídeo", "Change video", "Cambiar video"],
    ["Galeria de produtos", "Product gallery", "Galería de productos"],
    ["Perfume árabe ZAYR Oud Amber em foto simples", "ZAYR Oud Amber Arabic perfume in a simple product photo", "Perfume árabe ZAYR Oud Amber en una foto sencilla"],
    ["Mesmo perfume árabe em cenário publicitário cinematográfico", "The same Arabic perfume in a cinematic advertising scene", "El mismo perfume árabe en una escena publicitaria cinematográfica"],
    ["Relógio esqueletizado em cenário cinematográfico", "Skeleton watch in a cinematic scene", "Reloj esqueletizado en una escena cinematográfica"],
    ["Headphone premium em cenário cinematográfico", "Premium headphones in a cinematic scene", "Auriculares prémium en una escena cinematográfica"],
    ["Modelador de cabelo com acessórios em cenário cinematográfico", "Hair styler with accessories in a cinematic scene", "Moldeador de cabello con accesorios en una escena cinematográfica"],
    ["Acessar o estúdio", "Access the studio", "Acceder al estudio"],
    ["Envio acima do limite de 32 MB. Reduza as fotos ou o áudio e tente novamente.", "Upload exceeds 32 MB. Reduce the size of the photos or audio and try again.", "La carga supera 32 MB. Reduce el tamaño de las fotos o el audio e inténtalo de nuevo."],
    ["Envio acima do limite público. Entre na sua conta para enviar mídia.", "Upload exceeds the public limit. Sign in to upload media.", "La carga supera el límite público. Inicia sesión para subir archivos multimedia."],
    ["Solicitação JSON inválida.", "Invalid JSON request.", "Solicitud JSON no válida."],
    ["Transforme produtos em", "Turn products into", "Transforma productos en"], ["campanhas.", "campaigns.", "campañas."],
    ["Da foto do produto ao comercial pronto e publicado: vídeo, criativos e distribuição em um só estúdio.", "From product photo to a finished, published commercial: video, creatives and distribution in a single studio.", "De la foto del producto al comercial listo y publicado: video, creativos y distribución en un solo estudio."],
    ["Ver Demo de 10s", "Watch 10s Demo", "Ver demostración de 10s"],
    ["20 formatos publicitários", "20 advertising formats", "20 formatos publicitarios"], ["Higienização fiel do produto", "Faithful product sanitization", "Higienización fiel del producto"], ["Publicação em 4 redes", "Publishing on 4 networks", "Publicación en 4 redes"],
    ["Importação", "Import", "Importación"], ["Higienização Fiel", "Faithful Sanitization", "Higienización Fiel"], ["Motor de Roteiros", "Script Engine", "Motor de Guiones"], ["Biblioteca Inteligente", "Smart Library", "Biblioteca Inteligente"],
    ["Comerciais 9:16 em Full HD com cenas 3D por nicho, narração em português, trilha e legendas na zona segura.", "Full HD 9:16 commercials with niche-based 3D scenes, Portuguese narration, soundtrack and captions in the safe zone.", "Comerciales 9:16 en Full HD con escenas 3D por nicho, narración en portugués, banda sonora y subtítulos en la zona segura."],
    ["Envie a foto ou cole o link do produto. Importe também vídeos prontos para adicionar voz e legenda.", "Upload the photo or paste the product link. You can also import finished videos to add voice and captions.", "Sube la foto o pega el enlace del producto. También puedes importar videos listos para añadir voz y subtítulos."],
    ["Remove fundo e ruídos preservando o produto exatamente como ele é, sem deformar nem inventar detalhes.", "Removes background and noise while preserving the product exactly as it is, without distorting it or inventing details.", "Quita el fondo y el ruido preservando el producto exactamente como es, sin deformarlo ni inventar detalles."],
    ["Roteiros persuasivos únicos, com gancho e chamada para ação adaptados ao produto.", "Unique persuasive scripts, with a hook and call to action tailored to the product.", "Guiones persuasivos únicos, con gancho y llamada a la acción adaptados al producto."],
    ["Criativos e thumbnails em vários formatos, com textos editáveis na zona segura.", "Creatives and thumbnails in multiple formats, with editable text in the safe zone.", "Creativos y miniaturas en varios formatos, con textos editables en la zona segura."],
    ["Tudo o que você gera fica salvo para reutilizar sem gastar créditos de novo.", "Everything you generate is saved so you can reuse it without spending credits again.", "Todo lo que generas queda guardado para reutilizar sin gastar créditos de nuevo."],
    ["Antes vs. Depois", "Before vs. After", "Antes vs. Después"], ["Arraste para comparar a foto simples com o anúncio pronto.", "Drag to compare the simple photo with the finished ad.", "Arrastra para comparar la foto simple con el anuncio listo."],
    ["Antes", "Before", "Antes"], ["Depois", "After", "Después"], ["Ilustração demonstrativa.", "Demonstrative illustration.", "Ilustración demostrativa."], ["Exemplo ilustrativo gerado por IA.", "AI-generated illustrative example.", "Ejemplo ilustrativo generado por IA."], ["Comparar antes e depois", "Compare before and after", "Comparar antes y después"],
    ["Para quem é a NEXORA.AI", "Who NEXORA.AI is for", "Para quién es NEXORA.AI"], ["Afiliados", "Affiliates", "Afiliados"], ["Lojistas", "Store Owners", "Comerciantes"], ["Influenciadores", "Influencers", "Influencers"], ["Agências", "Agencies", "Agencias"], ["Gestores de Tráfego", "Traffic Managers", "Gestores de Tráfico"],
    ["Venda mais com vídeos prontos para o seu link.", "Sell more with ready-made videos for your link.", "Vende más con videos listos para tu enlace."],
    ["Crie comerciais 9:16 com narração para os produtos que você divulga, sem editar nada.", "Create 9:16 commercials with narration for the products you promote, without editing anything.", "Crea comerciales 9:16 con narración para los productos que promocionas, sin editar nada."],
    ["Envie a foto ou cole o link", "Upload the photo or paste the link", "Sube la foto o pega el enlace"], ["Narração e legendas automáticas", "Automatic narration and captions", "Narración y subtítulos automáticos"], ["Pronto para TikTok, Reels e Shorts", "Ready for TikTok, Reels and Shorts", "Listo para TikTok, Reels y Shorts"],
    ["Transforme o catálogo em anúncios profissionais.", "Turn your catalog into professional ads.", "Convierte el catálogo en anuncios profesionales."],
    ["Mantenha o produto fiel à foto original, com cenas e criativos de estúdio.", "Keep the product faithful to the original photo, with studio-quality scenes and creatives.", "Mantén el producto fiel a la foto original, con escenas y creativos de estudio."],
    ["Criativos em vários formatos", "Creatives in multiple formats", "Creativos en varios formatos"], ["Biblioteca para reutilizar", "Library to reuse", "Biblioteca para reutilizar"],
    ["Conteúdo de produto com visual de estúdio, sem equipe.", "Product content with a studio look, no crew needed.", "Contenido de producto con aspecto de estudio, sin equipo."],
    ["Produza vídeos e imagens de alto nível e publique direto nas suas redes.", "Produce high-quality videos and images and publish straight to your networks.", "Produce videos e imágenes de alto nivel y publica directamente en tus redes."],
    ["Cenas 3D e trilha por nicho", "3D scenes and soundtrack by niche", "Escenas 3D y banda sonora por nicho"], ["Voz em português", "Portuguese voice", "Voz en portugués"], ["Publicação e agendamento", "Publishing and scheduling", "Publicación y programación"],
    ["Entregue mais campanhas por cliente.", "Deliver more campaigns per client.", "Entrega más campañas por cliente."],
    ["Um fluxo único do vídeo à publicação, com tudo salvo na biblioteca.", "A single flow from video to publishing, with everything saved in the library.", "Un flujo único del video a la publicación, con todo guardado en la biblioteca."],
    ["Vídeo, criativos e thumbnails", "Video, creatives and thumbnails", "Video, creativos y miniaturas"], ["Agendamento em 4 redes", "Scheduling on 4 networks", "Programación en 4 redes"], ["Controle de créditos transparente", "Transparent credit control", "Control de créditos transparente"],
    ["Teste variações de criativos com rapidez.", "Test creative variations quickly.", "Prueba variaciones de creativos con rapidez."],
    ["Gere novas versões de vídeo e imagem para cada público e cada rede.", "Generate new video and image versions for each audience and each network.", "Genera nuevas versiones de video e imagen para cada público y cada red."],
    ["Variações por nicho", "Variations by niche", "Variaciones por nicho"], ["Formatos para cada plataforma", "Formats for each platform", "Formatos para cada plataforma"], ["Reaproveitamento sem custo extra", "Reuse at no extra cost", "Reutilización sin costo extra"],
    ["🔒 Pagamentos seguros via Stripe", "🔒 Secure payments via Stripe", "🔒 Pagos seguros con Stripe"], ["🛡️ Estorno automático de créditos em caso de falha", "🛡️ Automatic credit refund on failure", "🛡️ Reembolso automático de créditos en caso de falla"],
    ["👁️ Você vê o custo em créditos antes de gerar", "👁️ You see the credit cost before generating", "👁️ Ves el costo en créditos antes de generar"], ["🔐 Login seguro", "🔐 Secure login", "🔐 Inicio de sesión seguro"],
    ["Termos de Uso", "Terms of Use", "Términos de Uso"], ["Política de Privacidade", "Privacy Policy", "Política de Privacidad"], ["Suporte", "Support", "Soporte"],
    ["CRIAR", "CREATE", "CREAR"], ["GERENCIAR", "MANAGE", "GESTIONAR"], ["DISTRIBUIR", "DISTRIBUTE", "DISTRIBUIR"], ["Recolher menu", "Collapse menu", "Contraer menú"],
    ["Buscar ou ir para…", "Search or jump to…", "Buscar o ir a…"], ["Buscar", "Search", "Buscar"], ["Ferramentas", "Tools", "Herramientas"], ["Conta", "Account", "Cuenta"], ["Geral", "General", "General"], ["Idioma", "Language", "Idioma"], ["Nada encontrado", "Nothing found", "Nada encontrado"],
    ["Idioma: Português", "Language: Português", "Idioma: Português"], ["Idioma: English", "Language: English", "Idioma: English"], ["Idioma: Español", "Language: Español", "Idioma: Español"],
    ["Planos e Recarga", "Plans & Top-up", "Planes y Recarga"], ["Extrato", "Statement", "Extracto"], ["Painel Admin", "Admin Panel", "Panel Admin"],
    // Prism & Obsidian: headline editorial (dois nós de texto: normal + serifado)
    ["Transforme Produtos em", "Turn Products into", "Transforma Productos en"], ["Realidades Cinematográficas.", "Cinematic Realities.", "Realidades Cinematográficas."],
    // Blueprint: landing em 3 dobras, simulador, indicação viral
    ["Sua foto vira campanha em segundos.", "Your photo becomes a campaign in seconds.", "Tu foto se convierte en campaña en segundos."],
    ["Vídeo, criativos e publicação em um só estúdio.", "Video, creatives and publishing in a single studio.", "Video, creativos y publicación en un solo estudio."],
    ["⚡ Entrega Rápida", "⚡ Fast Delivery", "⚡ Entrega Rápida"], ["🎬 Vídeo 9:16 Full HD", "🎬 9:16 Full HD Video", "🎬 Video 9:16 Full HD"], ["📲 Publicação em 4 Redes", "📲 Publishing on 4 Networks", "📲 Publicación en 4 Redes"],
    ["Arraste para girar", "Drag to rotate", "Arrastra para girar"], ["Tudo o que sua campanha precisa", "Everything your campaign needs", "Todo lo que tu campaña necesita"],
    ["Entrega Rápida em Segundos", "Fast Delivery in Seconds", "Entrega Rápida en Segundos"], ["Do upload ao resultado", "From upload to result", "De la subida al resultado"],
    ["Envie uma foto e acompanhe a criação. Sem edição manual, sem ferramentas separadas.", "Upload a photo and follow the creation. No manual editing, no separate tools.", "Sube una foto y sigue la creación. Sin edición manual, sin herramientas separadas."],
    ["9:16 + Narração", "9:16 + Narration", "9:16 + Narración"],
    ["Comerciais verticais com voz em português, trilha, legendas e cenas 3D adaptadas ao nicho.", "Vertical commercials with Portuguese voice, soundtrack, captions and 3D scenes tailored to the niche.", "Comerciales verticales con voz en portugués, banda sonora, subtítulos y escenas 3D adaptadas al nicho."],
    ["+ Biblioteca Inteligente", "+ Smart Library", "+ Biblioteca Inteligente"],
    ["Criativos e thumbnails editáveis, salvos automaticamente na sua biblioteca.", "Editable creatives and thumbnails, automatically saved to your library.", "Creativos y miniaturas editables, guardados automáticamente en tu biblioteca."],
    ["Veja a transformação", "See the transformation", "Mira la transformación"], ["Um único upload", "A single upload", "Una sola subida"],
    ["Comercial + Postagem", "Commercial + Post", "Comercial + Publicación"], ["Começar Agora", "Start Now", "Empezar Ahora"], ["ACESSAR STUDIO", "ACCESS STUDIO", "ACCEDER AL STUDIO"], ["Relogios e Acessorios", "Watches & Accessories", "Relojes y Accesorios"], ["A NEXORA.AI oferece recursos de prevenção e conformidade com as regras das plataformas, mas não garante a aprovação de conteúdo nem a ausência de bloqueios, restrições ou banimentos. O resultado depende das políticas de cada plataforma e do uso que o usuário faz do material gerado, inclusive de edições feitas antes ou depois da publicação.", "NEXORA.AI offers prevention and compliance features aligned with platform rules, but does not guarantee content approval or the absence of blocks, restrictions or bans. The outcome depends on each platform's policies and on how the user uses the generated material, including edits made before or after publishing.", "NEXORA.AI ofrece recursos de prevención y cumplimiento de las reglas de las plataformas, pero no garantiza la aprobación del contenido ni la ausencia de bloqueos, restricciones o suspensiones. El resultado depende de las políticas de cada plataforma y del uso que el usuario haga del material generado, incluidas las ediciones realizadas antes o después de la publicación."], ["Os recursos de prevenção e conformidade da NEXORA.AI não garantem imunidade a restrições ou banimentos. A responsabilidade pela publicação e por eventuais edições do material gerado é do usuário.", "NEXORA.AI's prevention and compliance features do not guarantee immunity from restrictions or bans. The user is responsible for publishing and for any edits made to the generated material.", "Los recursos de prevención y cumplimiento de NEXORA.AI no garantizan inmunidad frente a restricciones o suspensiones. La responsabilidad por la publicación y por cualquier edición del material generado es del usuario."], ["Criativos limpos, sem logos, preços ou selos, seguindo as boas práticas do", "Clean creatives with no logos, prices or badges, following the best practices of", "Creativos limpios, sin logos, precios ni sellos, siguiendo las buenas prácticas de"], ["O TEMPO É SEU.", "THE TIME IS YOURS.", "EL TIEMPO ES TUYO."], ["Presença em cada detalhe.", "Presence in every detail.", "Presencia en cada detalle."], ["SINTA CADA DETALHE.", "FEEL EVERY DETAIL.", "SIENTE CADA DETALLE."], ["Transforme o som em experiência.", "Turn sound into an experience.", "Convierte el sonido en experiencia."], ["ESTILO EM TRANSFORMAÇÃO.", "STYLE IN TRANSFORMATION.", "ESTILO EN TRANSFORMACIÓN."], ["Beleza que chama atenção.", "Beauty that turns heads.", "Belleza que llama la atención."], ["Aviso de Responsabilidade:", "Disclaimer:", "Aviso de Responsabilidad:"], ["SISTEMA ANTI-BANIMENTO", "ANTI-BAN SYSTEM", "SISTEMA ANTIBANEO"], ["Seu produto.", "Your product.", "Tu producto."], ["Uma foto.", "One photo.", "Una foto."], ["Uma campanha extraordinária.", "One extraordinary campaign.", "Una campaña extraordinaria."], ["Transforme seus produtos em comerciais cinematográficos, criativos publicitários e campanhas com qualidade profissional.", "Turn your products into cinematic commercials, advertising creatives and campaigns with professional quality.", "Transforma tus productos en comerciales cinematográficos, creativos publicitarios y campañas con calidad profesional."], ["Produção cinematográfica", "Cinematic production", "Producción cinematográfica"], ["Inteligência artificial criativa", "Creative artificial intelligence", "Inteligencia artificial creativa"], ["Campanhas multiplataforma", "Multiplatform campaigns", "Campañas multiplataforma"], ["Bem-vindo à NEXORA.AI", "Welcome to NEXORA.AI", "Bienvenido a NEXORA.AI"], ["Entre na sua conta e transforme suas ideias em campanhas.", "Sign in to your account and turn your ideas into campaigns.", "Inicia sesión en tu cuenta y convierte tus ideas en campañas."], ["Sua próxima grande campanha.", "Your next big campaign.", "Tu próxima gran campaña."], ["Transforme uma simples fotografia em comerciais cinematográficos, criativos publicitários e conteúdo para suas redes sociais.", "Turn a simple photo into cinematic commercials, advertising creatives and content for your social networks.", "Convierte una simple fotografía en comerciales cinematográficos, creativos publicitarios y contenido para tus redes sociales."], ["E-mail", "Email", "Correo electrónico"], ["Senha", "Password", "Contraseña"], ["Mostrar senha", "Show password", "Mostrar contraseña"], ["ENTRAR NA NEXORA.AI", "SIGN IN TO NEXORA.AI", "ENTRAR EN NEXORA.AI"], ["CONHEÇA A PLATAFORMA", "EXPLORE THE PLATFORM", "CONOZCA LA PLATAFORMA"], ["Tecnologia", "Built-in", "Tecnología"], ["Anti-Banimento", "Anti-Ban", "Anti-Baneo"], ["nativa, desenvolvida para ajudar seus criativos a respeitar as regras do TikTok Shop.", "technology, designed to help your creatives follow TikTok Shop rules.", "nativa, desarrollada para ayudar a que tus creativos respeten las reglas de TikTok Shop."], ["CONFORMIDADE", "COMPLIANCE", "CUMPLIMIENTO"], ["PREVENÇÃO ATIVA", "ACTIVE PREVENTION", "PREVENCIÓN ACTIVA"],
    ["🎁 Indicar", "🎁 Refer", "🎁 Invitar"], ["🎉 Seu resultado está pronto!", "🎉 Your result is ready!", "🎉 ¡Tu resultado está listo!"],
    ["Gostou? Indique a NEXORA.AI para quem vende online.", "Liked it? Refer NEXORA.AI to anyone who sells online.", "¿Te gustó? Recomienda NEXORA.AI a quien vende en línea."],
    ["🎁 Indique a NEXORA.AI", "🎁 Refer NEXORA.AI", "🎁 Recomienda NEXORA.AI"], ["Compartilhe com um amigo em 1 clique.", "Share with a friend in 1 click.", "Comparte con un amigo en 1 clic."],
    ["Copiar link de convite", "Copy invite link", "Copiar enlace de invitación"], ["Mais redes…", "More networks…", "Más redes…"], ["Link copiado!", "Link copied!", "¡Enlace copiado!"], ["Fechar", "Close", "Cerrar"],
    ["Conheça a NEXORA.AI: transforme uma foto de produto em vídeo, criativos e publicação em um só estúdio.", "Meet NEXORA.AI: turn a product photo into video, creatives and publishing in a single studio.", "Conoce NEXORA.AI: transforma una foto de producto en video, creativos y publicación en un solo estudio."],
    // Landing Page imersiva (nexora-cinema-skin.js)
    ["Transforme produtos em campanhas. Da foto de produto à campanha completa.", "Turn products into campaigns. From a product photo to a complete campaign.", "Transforma productos en campañas. De la foto del producto a la campaña completa."],
    ["Envie uma foto e receba vídeo, criativos e publicação — tudo em um só estúdio.", "Upload a photo and get video, creatives and publishing — all in one studio.", "Sube una foto y recibe video, creativos y publicación — todo en un solo estudio."],
    ["Acessar Estúdio", "Access Studio", "Acceder al Estudio"], ["Voltar ao Estúdio", "Back to Studio", "Volver al Estudio"], ["Apresentação", "Overview", "Presentación"],
    ["Foto de Produto", "Product Photo", "Foto de Producto"], ["Envie uma única foto", "Upload a single photo", "Sube una sola foto"],
    ["Rolo de Filme • Cenas 3D", "Film Reel • 3D Scenes", "Rollo de Película • Escenas 3D"], ["Roteiro, voz, trilha e cenas", "Script, voice, soundtrack and scenes", "Guion, voz, banda sonora y escenas"],
    ["Comercial Pronto + Publicação em 4 Redes", "Finished Commercial + Publishing on 4 Networks", "Comercial Listo + Publicación en 4 Redes"], ["YouTube • Instagram • TikTok • Facebook", "YouTube • Instagram • TikTok • Facebook", "YouTube • Instagram • TikTok • Facebook"],
    ["Cinema Engine", "Cinema Engine", "Cinema Engine"], ["Vídeos 9:16", "9:16 Videos", "Videos 9:16"],
    ["Comerciais verticais com narração, trilha, legendas e cenas 3D adaptadas ao nicho do produto.", "Vertical commercials with narration, soundtrack, captions and 3D scenes tailored to the product's niche.", "Comerciales verticales con narración, banda sonora, subtítulos y escenas 3D adaptadas al nicho del producto."],
    ["Creative Studio", "Creative Studio", "Creative Studio"], ["Criativos & Thumbnails", "Creatives & Thumbnails", "Creativos y Miniaturas"],
    ["Imagens publicitárias em vários formatos, com textos e chamadas totalmente editáveis.", "Advertising images in multiple formats, with fully editable text and calls to action.", "Imágenes publicitarias en varios formatos, con textos y llamadas totalmente editables."],
    ["Publicação & Agendamento", "Publishing & Scheduling", "Publicación y Programación"], ["4 Redes", "4 Networks", "4 Redes"],
    ["Publique ou agende em YouTube, Instagram, TikTok e Facebook sem sair do estúdio.", "Publish or schedule on YouTube, Instagram, TikTok and Facebook without leaving the studio.", "Publica o programa en YouTube, Instagram, TikTok y Facebook sin salir del estudio."],
    // Limpeza visual: labels curtos
    ["Estilo Visual", "Visual Style", "Estilo Visual"], ["🎬 Estilo Visual", "🎬 Visual Style", "🎬 Estilo Visual"],
    ["🌍 Cenário do Vídeo", "🌍 Video Scene", "🌍 Escenario del Video"], ["Cenário do Vídeo", "Video Scene", "Escenario del Video"],
    ["🛡️ Incluir Legendas", "🛡️ Include Captions", "🛡️ Incluir Subtítulos"], ["Incluir Legendas", "Include Captions", "Incluir Subtítulos"],
    ["Descrição do Produto", "Product Description", "Descripción del Producto"], ["Detalhe em Macro", "Macro Detail", "Detalle en Macro"],
    ["Posição do Produto", "Product Position", "Posición del Producto"],
    ["⚙️ Configurações Avançadas", "⚙️ Advanced Settings", "⚙️ Configuración Avanzada"], ["Configurações Avançadas", "Advanced Settings", "Configuración Avanzada"],
    // Hero cinematográfico (nexora-cinema-skin.js)
    ["✦ ESTÚDIO AUDIOVISUAL DE IA • PADRÃO MUNDIAL", "✦ AI AUDIOVISUAL STUDIO • WORLD-CLASS STANDARD", "✦ ESTUDIO AUDIOVISUAL DE IA • ESTÁNDAR MUNDIAL"],
    ["Transforme uma simples foto em um Comercial Cinematográfico Viral em segundos.", "Turn a simple photo into a Viral Cinematic Commercial in seconds.", "Transforma una simple foto en un Comercial Cinematográfico Viral en segundos."],
    ["🎬 Vídeo 9:16 com Narração & Trilha", "🎬 9:16 Video with Narration & Soundtrack", "🎬 Video 9:16 con Narración y Banda Sonora"],
    ["🎨 Criativos Estáticos de Alta Conversão", "🎨 High-Conversion Static Creatives", "🎨 Creativos Estáticos de Alta Conversión"],
    ["📲 Publicação Automática em 4 Redes", "📲 Automatic Publishing on 4 Networks", "📲 Publicación Automática en 4 Redes"],
    ["Foto Simples", "Simple Photo", "Foto Simple"], ["Um clique de upload", "One-click upload", "Subida en un clic"],
    ["Roteiro + Cena 3D", "Script + 3D Scene", "Guion + Escena 3D"], ["Direção de arte por IA", "AI art direction", "Dirección de arte por IA"],
    ["Comercial Pronto", "Commercial Ready", "Comercial Listo"], ["Pronto para publicar", "Ready to publish", "Listo para publicar"],
    ["Minimizar", "Minimize", "Minimizar"], ["Expandir", "Expand", "Expandir"],
    ["Configurações Avançadas (padrão já ativo)", "Advanced Settings (already on by default)", "Configuración Avanzada (ya activa por defecto)"],
    ["Seguro para anúncios:", "Ad-safe:", "Seguro para anuncios:"],
    ["sem preço na fala, produto sempre em destaque.", "no price in the speech, product always in the spotlight.", "sin precio en el habla, producto siempre destacado."],
    ["Modo Cinema Premium", "Premium Cinema Mode", "Modo Cine Premium"],
    ["— gancho de impacto, produto em destaque e finalização profissional, com revisão automática de qualidade.", "— impact hook, product in the spotlight and professional finishing, with automatic quality review.", "— gancho de impacto, producto destacado y acabado profesional, con revisión automática de calidad."],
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
    ["Base de vídeo até US$ 0,40 • narração cotada separadamente", "Source video up to US$0.40 • narration quoted separately", "Video base hasta US$ 0,40 • narración cotizada por separado"],
    ["MiniMax H3 Max Turbo • 10s • 60 vozes • montagem local 9:16 Full HD", "MiniMax H3 Max Turbo • 10s • 60 voices • local 9:16 Full HD editing", "MiniMax H3 Max Turbo • 10s • 60 voces • montaje local 9:16 Full HD"],
    ["Gerar Vídeo 9:16 Econômico (10s)", "Generate Economy 9:16 Video (10s)", "Generar video económico 9:16 (10 s)"],
    ["O motor econômico gera exclusivamente 10s. Use 10s para manter o teto de US$ 0,40 da base.", "The economy engine generates 10s only. Use 10s to keep the US$0.40 source video cap.", "El motor económico genera únicamente 10 s. Usa 10 s para mantener el límite de US$ 0,40 del video base."],
    ["Cotação acima do teto ou indisponível.", "Quote exceeds the cap or is unavailable.", "Cotización superior al límite o no disponible."],
    ["Produção econômica de 10s", "10s economy production", "Producción económica de 10 s"],
    ["Vídeo-base", "Source video", "Video base"],
    ["teto de US$ 0,40", "US$0.40 cap", "límite de US$ 0,40"],
    ["Estimativa total", "Estimated total", "Total estimado"],
    ["teto de US$ 0,46", "US$0.46 cap", "límite de US$ 0,46"],
    ["créditos NEXORA", "NEXORA credits", "créditos NEXORA"],
    ["Vídeo 768p ampliado localmente para Full HD; voz paga, trilha, whoosh e legendas locais.", "768p video upscaled locally to Full HD; paid voice, local soundtrack, whoosh and captions.", "Video 768p ampliado localmente a Full HD; voz de pago, pista, whoosh y subtítulos locales."],
    ["Sem nova tentativa paga automática. Autoriza uma geração?", "No automatic paid retry. Authorize one generation?", "Sin reintento de pago automático. ¿Autorizas una generación?"],
    ["Cancelado, sem geração.", "Cancelled, no generation.", "Cancelado, sin generación."],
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
    ["Estúdio de Narração Comercial (60 Vozes)", "Commercial Narration Studio (60 Voices)", "Estudio de Narración Comercial (60 Voces)"],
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
    ["Roteiro da narração", "Narration script", "Guion de la narración"],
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
    ["Gerar Narração (10s • Voz Masculina)", "Generate Narration (10s • Male Voice)", "Generar Narración (10s • Voz Masculina)"],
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
    // ===== Creative Studio (creative-intelligence.html / .mjs) =====
    ["NEXORA · Criativos inteligentes", "NEXORA · Smart Creatives", "NEXORA · Creativos inteligentes"],
    ["Voltar ao estúdio", "Back to the studio", "Volver al estudio"],
    ["Criativos inteligentes", "Smart Creatives", "Creativos inteligentes"],
    ["Foto do produto → pôster publicitário completo gerado pelo GPT Image (modelo, cenário, tipografia e CTA) → PNG Full HD sem marca d’água.", "Product photo → complete advertising poster generated by GPT Image (model, scene, typography and CTA) → Full HD PNG with no watermark.", "Foto del producto → póster publicitario completo generado por GPT Image (modelo, escenario, tipografía y CTA) → PNG Full HD sin marca de agua."],
    ["Acessar sua conta NEXORA", "Access your NEXORA account", "Accede a tu cuenta NEXORA"],
    ["Entre com a conta que você já utiliza. A foto e os dados do criativo permanecem nesta página.", "Sign in with the account you already use. The photo and creative data stay on this page.", "Inicia sesión con la cuenta que ya usas. La foto y los datos del creativo permanecen en esta página."],
    ["E-mail da conta", "Account e-mail", "Correo de la cuenta"],
    ["Senha da conta", "Account password", "Contraseña de la cuenta"],
    ["Entrar na NEXORA", "Sign in to NEXORA", "Entrar a NEXORA"],
    ["Conta conectada. Verificando a configuração do módulo…", "Account connected. Checking the module configuration…", "Cuenta conectada. Verificando la configuración del módulo…"],
    ["1 · Produto", "1 · Product", "1 · Producto"],
    ["Foto do produto (ou Hero PNG)", "Product photo (or Hero PNG)", "Foto del producto (o Hero PNG)"],
    ["Usar o Hero PNG higienizado do NEXORA", "Use the sanitized NEXORA Hero PNG", "Usar el Hero PNG higienizado de NEXORA"],
    ["Nome do produto", "Product name", "Nombre del producto"],
    ["Nicho", "Niche", "Nicho"],
    ["Descrição visual", "Visual description", "Descripción visual"],
    ["Preferências para a cena (opcional)", "Scene preferences (optional)", "Preferencias para la escena (opcional)"],
    ["Clique para adicionar ou remover tokens (passe o mouse para ver a descrição). Em branco, a IA sorteia 2 a 3 tokens inéditos, compatíveis com o nicho, e varia enquadramento, ângulo e luz a cada geração", "Click to add or remove tokens (hover to see the description). If left blank, the AI picks 2 to 3 new tokens compatible with the niche and varies framing, angle and light on every generation", "Haz clic para añadir o quitar tokens (pasa el ratón para ver la descripción). En blanco, la IA sortea 2 a 3 tokens inéditos, compatibles con el nicho, y varía encuadre, ángulo y luz en cada generación"],
    ["Composição humana", "Human composition", "Composición humana"],
    ["Automático (Alternar)", "Automatic (Alternate)", "Automático (Alternar)"],
    ["Com UGC (com modelo humano)", "With UGC (with a human model)", "Con UGC (con modelo humano)"],
    ["Sem UGC (sem modelo humano) — somente o produto premium", "Without UGC (no human model) — premium product only", "Sin UGC (sin modelo humano) — solo el producto premium"],
    ["2 · Formato", "2 · Format", "2 · Formato"],
    ["Formato (exportação Full HD)", "Format (Full HD export)", "Formato (exportación Full HD)"],
    ["Qualidade · GPT Image 2", "Quality · GPT Image 2", "Calidad · GPT Image 2"],
    ["Premium · alta", "Premium · high", "Premium · alta"],
    ["Econômica · média", "Economy · medium", "Económica · media"],
    ["3 · Textos da arte (edite à vontade)", "3 · Art texts (edit freely)", "3 · Textos del arte (edita libremente)"],
    ["Sugerir textos com IA", "Suggest texts with AI", "Sugerir textos con IA"],
    ["Subheadline / benefício", "Subheadline / benefit", "Subtítulo / beneficio"],
    ["Frase de CTA (livre)", "CTA phrase (free text)", "Frase de CTA (libre)"],
    ["Inset discreto com o acabamento do produto original", "Discreet inset showing the original product's finish", "Recuadro discreto con el acabado del producto original"],
    ["Gerar Criativo Agora", "Generate Creative Now", "Generar Creativo Ahora"],
    ["O pôster inteiro (modelo, cenário, tipografia e CTA) é gerado pelo GPT Image. sem reenvio automático. Confira produto e português antes de baixar.", "The entire poster (model, scene, typography and CTA) is generated by GPT Image. No automatic resend. Check the product and the Portuguese text before downloading.", "El póster completo (modelo, escenario, tipografía y CTA) lo genera GPT Image. Sin reenvío automático. Revisa el producto y el portugués antes de descargar."],
    ["Pré-visualização", "Preview", "Vista previa"],
    ["O criativo gerado aparece aqui, no formato exato escolhido.", "The generated creative appears here, in the exact chosen format.", "El creativo generado aparece aquí, en el formato exacto elegido."],
    ["Atualizar Texto na Arte", "Update Text on the Art", "Actualizar Texto en el Arte"],
    ["Baixar PNG Full HD", "Download Full HD PNG", "Descargar PNG Full HD"],
    ["Salvo em Minha Biblioteca.", "Saved to My Library.", "Guardado en Mi Biblioteca."],
    ["Salvando em Minha Biblioteca...", "Saving to My Library...", "Guardando en Mi Biblioteca..."],
    ["Falha ao salvar. Tente novamente sem gerar outra imagem.", "Save failed. Retry without generating another image.", "Error al guardar. Intenta de nuevo sin generar otra imagen."],
    ["Tentar salvar novamente", "Retry saving", "Reintentar guardado"],
    ["Produto selecionado", "Selected product", "Producto seleccionado"],
    ["Ex.: Biquíni Cortininha Floral", "E.g.: Floral Curtain Bikini", "Ej.: Biquini Cortinilla Floral"],
    ["Ex.: moda praia", "E.g.: beachwear", "Ej.: moda playa"],
    ["Ex.: laço, tecido liso", "E.g.: bow, plain fabric", "Ej.: lazo, tela lisa"],
    ["Ex.: luz de fim de tarde, ambiente sofisticado. Em branco = direção automática.", "E.g.: late-afternoon light, sophisticated setting. Blank = automatic direction.", "Ej.: luz de atardecer, ambiente sofisticado. En blanco = dirección automática."],
    ["Categorias de direção de arte", "Art direction categories", "Categorías de dirección de arte"],
    ["Tokens de direção de arte", "Art direction tokens", "Tokens de dirección de arte"],
    ["Criativo gerado pelo GPT Image", "Creative generated by GPT Image", "Creativo generado por GPT Image"],
    ["A autenticação demorou demais para carregar.", "Authentication took too long to load.", "La autenticación tardó demasiado en cargar."],
    ["Autenticação indisponível.", "Authentication unavailable.", "Autenticación no disponible."],
    ["Não foi possível carregar a autenticação.", "Could not load authentication.", "No se pudo cargar la autenticación."],
    ["O fornecedor de imagens não está configurado. Nenhum custo foi gerado.", "The image provider is not configured. No cost was incurred.", "El proveedor de imágenes no está configurado. No se generó ningún costo."],
    ["O teto de orçamento do módulo ainda não está configurado. Nenhum custo foi gerado.", "The module's budget cap is not configured yet. No cost was incurred.", "El tope de presupuesto del módulo aún no está configurado. No se generó ningún costo."],
    ["O controle de orçamento está indisponível. Nenhuma geração foi iniciada.", "Budget control is unavailable. No generation was started.", "El control de presupuesto no está disponible. No se inició ninguna generación."],
    ["O orçamento global do módulo está insuficiente.", "The module's global budget is insufficient.", "El presupuesto global del módulo es insuficiente."],
    ["O orçamento desta produção é insuficiente.", "This production's budget is insufficient.", "El presupuesto de esta producción es insuficiente."],
    ["O provedor de textos não está configurado. Nenhum custo foi gerado.", "The text provider is not configured. No cost was incurred.", "El proveedor de textos no está configurado. No se generó ningún costo."],
    ["Recurso disponível apenas para a conta administrativa.", "Feature available only to the administrator account.", "Función disponible solo para la cuenta administrativa."],
    ["Saldo de créditos insuficiente. Recarregue seu saldo ou assine um plano. Nenhum crédito foi cobrado.", "Insufficient credit balance. Top up your balance or subscribe to a plan. No credit was charged.", "Saldo de créditos insuficiente. Recarga tu saldo o suscríbete a un plan. No se cobró ningún crédito."],
    ["Não foi possível consultar seu saldo de créditos agora. Nenhum crédito foi cobrado.", "Could not check your credit balance right now. No credit was charged.", "No se pudo consultar tu saldo de créditos ahora. No se cobró ningún crédito."],
    ["Diagnóstico gratuito da última tentativa:", "Free diagnostic of the last attempt:", "Diagnóstico gratuito del último intento:"],
    ["Diagnóstico gratuito indisponível. Nenhuma geração enviada.", "Free diagnostic unavailable. No generation sent.", "Diagnóstico gratuito no disponible. Ninguna generación enviada."],
    ["O módulo ainda não está pronto. Nenhuma geração enviada.", "The module is not ready yet. No generation sent.", "El módulo aún no está listo. Ninguna generación enviada."],
    ["Motor habilitado. Envie a foto e consulte o orçamento.", "Engine enabled. Upload the photo and check the budget.", "Motor habilitado. Sube la foto y consulta el presupuesto."],
    ["Conectando à sua conta…", "Connecting to your account…", "Conectando a tu cuenta…"],
    ["Entre com sua conta NEXORA antes de continuar.", "Sign in with your NEXORA account before continuing.", "Inicia sesión con tu cuenta NEXORA antes de continuar."],
    ["Entre na sua conta NEXORA antes de continuar.", "Sign in to your NEXORA account before continuing.", "Inicia sesión en tu cuenta NEXORA antes de continuar."],
    ["Sua sessão expirou. Entre novamente.", "Your session expired. Sign in again.", "Tu sesión expiró. Inicia sesión de nuevo."],
    ["Texto editado: clique em “Atualizar Texto na Arte” para o GPT Image regravar só as letras (modelo, produto e cenário permanecem).", "Text edited: click “Update Text on the Art” for GPT Image to rewrite only the lettering (model, product and scene stay).", "Texto editado: haz clic en “Actualizar Texto en el Arte” para que GPT Image regrabe solo las letras (modelo, producto y escenario permanecen)."],
    ["pronto. Confira produto e português antes de baixar.", "ready. Check the product and the Portuguese text before downloading.", "listo. Revisa el producto y el portugués antes de descargar."],
    ["A foto precisa ter pelo menos 256 × 256 pixels.", "The photo must be at least 256 × 256 pixels.", "La foto debe tener al menos 256 × 256 píxeles."],
    ["Criativo restaurado do cache local deste navegador (sem custo).", "Creative restored from this browser's local cache (no cost).", "Creativo restaurado de la caché local de este navegador (sin costo)."],
    ["Envie uma foto PNG, JPEG ou WebP de até 8 MB.", "Upload a PNG, JPEG or WebP photo up to 8 MB.", "Sube una foto PNG, JPEG o WebP de hasta 8 MB."],
    ["Nenhum Hero PNG recente encontrado no NEXORA. Higienize o produto no estúdio ou envie a foto.", "No recent Hero PNG found in NEXORA. Sanitize the product in the studio or upload the photo.", "No se encontró ningún Hero PNG reciente en NEXORA. Higieniza el producto en el estudio o sube la foto."],
    ["nicho sugerido:", "suggested niche:", "nicho sugerido:"],
    ["(editável)", "(editable)", "(editable)"],
    ["Foto do produto carregada do NEXORA (o Hero PNG entra sozinho quando ficar pronto).", "Product photo loaded from NEXORA (the Hero PNG is added automatically when ready).", "Foto del producto cargada desde NEXORA (el Hero PNG se añade solo cuando esté listo)."],
    ["Gerar textos com IA?", "Generate texts with AI?", "¿Generar textos con IA?"], ["Confirme a operação.", "Confirm the operation.", "Confirma la operación."],
    ["Incluído, sem cobrança de créditos.", "Included, no credits charged.", "Incluido, sin cobro de créditos."],
    ["Você pode editar tudo depois, sem custo.", "You can edit everything afterwards at no cost.", "Puedes editar todo después, sin costo."],
    ["Gerando textos em português…", "Generating texts in Portuguese…", "Generando textos en portugués…"],
    ["incluído no seu plano", "included in your plan", "incluido en tu plan"],
    ["A IA devolveu um texto fora das regras (preço, link ou contato).", "The AI returned text outside the rules (price, link or contact).", "La IA devolvió un texto fuera de las reglas (precio, enlace o contacto)."],
    ["cobrança estimada pendente:", "estimated charge pending:", "cobro estimado pendiente:"],
    ["Um dos textos cita preço, desconto, contato, link ou termo proibido.", "One of the texts mentions price, discount, contact, link or a prohibited term.", "Uno de los textos cita precio, descuento, contacto, enlace o un término prohibido."],
    ["A frase cita preço, desconto, contato, link ou termo proibido.", "The phrase mentions price, discount, contact, link or a prohibited term.", "La frase cita precio, descuento, contacto, enlace o un término prohibido."],
    ["Envie a foto do produto ou use o Hero PNG do NEXORA.", "Upload the product photo or use the NEXORA Hero PNG.", "Sube la foto del producto o usa el Hero PNG de NEXORA."],
    ["Gerando o pôster completo com GPT Image (pode levar cerca de 1 minuto)…", "Generating the complete poster with GPT Image (may take about 1 minute)…", "Generando el póster completo con GPT Image (puede tardar cerca de 1 minuto)…"],
    ["Criativo pronto (", "Creative ready (", "Creativo listo ("],
    [". Edite os textos e use “Atualizar Texto na Arte”, ou baixe o PNG.", ". Edit the texts and use “Update Text on the Art”, or download the PNG.", ". Edita los textos y usa “Actualizar Texto en el Arte”, o descarga el PNG."],
    ["Geração interrompida:", "Generation interrupted:", "Generación interrumpida:"],
    ["Não houve reenvio automático.", "There was no automatic resend.", "No hubo reenvío automático."],
    ["Seus créditos foram estornados automaticamente.", "Your credits were automatically refunded.", "Tus créditos fueron reembolsados automáticamente."],
    ["Confira a cobrança no provedor antes de nova tentativa.", "Check the charge with the provider before trying again.", "Revisa el cobro con el proveedor antes de un nuevo intento."],
    ["Não reenvie esta referência; consulte o suporte do fornecedor.", "Do not resend this reference; contact the provider's support.", "No reenvíes esta referencia; consulta con el soporte del proveedor."],
    ["Texto atualizado (", "Text updated (", "Texto actualizado ("],
    [". Confira o português antes de baixar.", ". Check the Portuguese text before downloading.", ". Revisa el portugués antes de descargar."],
    ["Atualização interrompida:", "Update interrupted:", "Actualización interrumpida:"],
    ["O criativo anterior foi mantido. Não houve reenvio automático.", "The previous creative was kept. There was no automatic resend.", "Se mantuvo el creativo anterior. No hubo reenvío automático."],
    ["Confira a cobrança no provedor.", "Check the charge with the provider.", "Revisa el cobro con el proveedor."],
    ["limite de solicitações", "request limit", "límite de solicitudes"],
    ["Falha na exportação PNG.", "PNG export failed.", "Falló la exportación PNG."],
    ["A configuração de acesso não está disponível neste ambiente.", "Access configuration is not available in this environment.", "La configuración de acceso no está disponible en este entorno."],
    ["Configuração de acesso inválida.", "Invalid access configuration.", "Configuración de acceso no válida."],
    ["Sua sessão não pôde ser recuperada. Entre novamente.", "Your session could not be recovered. Sign in again.", "No se pudo recuperar tu sesión. Inicia sesión de nuevo."],
    ["E-mail ou senha não reconhecidos pela NEXORA. Use as credenciais da sua conta NEXORA, não necessariamente as do e-mail.", "E-mail or password not recognized by NEXORA. Use your NEXORA account credentials, not necessarily your e-mail ones.", "Correo o contraseña no reconocidos por NEXORA. Usa las credenciales de tu cuenta NEXORA, no necesariamente las del correo."],
    ["Limite de tentativas de acesso atingido. Aguarde antes de tentar novamente.", "Sign-in attempt limit reached. Wait before trying again.", "Límite de intentos de acceso alcanzado. Espera antes de volver a intentarlo."],
    ["O serviço de autenticação está temporariamente indisponível. Nenhuma imagem foi gerada.", "The authentication service is temporarily unavailable. No image was generated.", "El servicio de autenticación no está disponible temporalmente. No se generó ninguna imagen."],
    ["Não foi possível entrar. O serviço de autenticação não identificou a causa. Nenhuma imagem foi gerada.", "Could not sign in. The authentication service did not identify the cause. No image was generated.", "No se pudo entrar. El servicio de autenticación no identificó la causa. No se generó ninguna imagen."],
    ["A conta não retornou uma sessão válida.", "The account did not return a valid session.", "La cuenta no devolvió una sesión válida."],
    ["Conta verificada:", "Account verified:", "Cuenta verificada:"],
    ["Iluminação & Atmosfera", "Lighting & Atmosphere", "Iluminación y Atmósfera"],
    ["Direção de Arte & Texturas", "Art Direction & Textures", "Dirección de Arte y Texturas"],
    ["Câmera & Foto de Produto", "Camera & Product Photography", "Cámara y Foto de Producto"],
    ["Linguagem Comercial & UGC", "Commercial Language & UGC", "Lenguaje Comercial y UGC"],
    ["Estilos & Motores Visuais", "Visual Styles & Engines", "Estilos y Motores Visuales"],
    ["Detalhes reais que você percebe de perto.", "Real details you notice up close.", "Detalles reales que percibes de cerca."],
    ["Feito para quem merece o melhor", "Made for those who deserve the best", "Hecho para quien merece lo mejor"],
    // tokens de direção de arte (tooltips)
    ["Luz de estúdio de luxo, limpa e macia", "Luxury studio light, clean and soft", "Luz de estudio de lujo, limpia y suave"],
    ["Claro-escuro dramático com brilho quente", "Dramatic chiaroscuro with a warm glow", "Claroscuro dramático con brillo cálido"],
    ["Contraluz dourado de fim de tarde", "Golden late-afternoon backlight", "Contraluz dorado de atardecer"],
    ["Raios de luz com poeira cinematográfica", "Light rays with cinematic dust", "Rayos de luz con polvo cinematográfico"],
    ["Noir com reflexos de neon", "Noir with neon reflections", "Noir con reflejos de neón"],
    ["Brilhos especulares precisos no produto", "Precise specular highlights on the product", "Brillos especulares precisos en el producto"],
    ["Flare anamórfico horizontal sutil", "Subtle horizontal anamorphic flare", "Flare anamórfico horizontal sutil"],
    ["Névoa leve com contraluz", "Light backlit mist", "Niebla ligera con contraluz"],
    ["Editorial quente e intimista", "Warm, intimate editorial", "Editorial cálido e intimista"],
    ["Profundidade atmosférica com fundo desfocado", "Atmospheric depth with a blurred background", "Profundidad atmosférica con fondo desenfocado"],
    ["Pedestal monolítico de pedra", "Monolithic stone pedestal", "Pedestal monolítico de piedra"],
    ["Reflexo de vidro líquido", "Liquid glass reflection", "Reflejo de vidrio líquido"],
    ["Superfícies de titânio escovado", "Brushed titanium surfaces", "Superficies de titanio cepillado"],
    ["Luxo botânico orgânico", "Organic botanical luxury", "Lujo botánico orgánico"],
    ["Arquitetura brutalista de luxo", "Brutalist luxury architecture", "Arquitectura brutalista de lujo"],
    ["Veludo amassado e seda", "Crushed velvet and silk", "Terciopelo arrugado y seda"],
    ["Pedra geodo bruta", "Raw geode stone", "Piedra geoda en bruto"],
    ["Respingo de água em macro", "Macro water splash", "Salpicadura de agua en macro"],
    ["Veios de ouro líquido", "Liquid gold veins", "Vetas de oro líquido"],
    ["Fumaça e gelo atmosféricos", "Atmospheric smoke and ice", "Humo y hielo atmosféricos"],
    ["Macro cinematográfico de 100 mm", "100 mm cinematic macro", "Macro cinematográfico de 100 mm"],
    ["Ângulo baixo heroico", "Heroic low angle", "Ángulo bajo heroico"],
    ["Ângulo holandês dinâmico", "Dynamic Dutch angle", "Ángulo holandés dinámico"],
    ["Ação congelada em alta velocidade", "High-speed frozen action", "Acción congelada a alta velocidad"],
    ["Camadas desconstruídas", "Deconstructed layers", "Capas deconstruidas"],
    ["Nitidez total com focus stacking", "Total sharpness with focus stacking", "Nitidez total con focus stacking"],
    ["Estética tilt-shift", "Tilt-shift aesthetic", "Estética tilt-shift"],
    ["Comercial 35 mm inclinado", "Tilted 35 mm commercial", "Comercial 35 mm inclinado"],
    ["Composição simétrica", "Symmetrical composition", "Composición simétrica"],
    ["Pan dinâmico com borrão de movimento", "Dynamic pan with motion blur", "Paneo dinámico con desenfoque de movimiento"],
    ["UGC autêntico com acabamento premium", "Authentic UGC with premium finish", "UGC auténtico con acabado premium"],
    ["POV com as mãos usando o produto", "POV with hands using the product", "POV con las manos usando el producto"],
    ["Lifestyle aspiracional", "Aspirational lifestyle", "Lifestyle aspiracional"],
    ["Antes e depois dividido", "Split before and after", "Antes y después dividido"],
    ["Revelação de unboxing", "Unboxing reveal", "Revelación de unboxing"],
    ["Amostra de textura em macro", "Macro texture swatch", "Muestra de textura en macro"],
    ["Contexto de prova social", "Social proof context", "Contexto de prueba social"],
    ["Vitrine de varejo de alto padrão", "High-end retail display", "Vitrina de retail de alto nivel"],
    ["Flat lay editorial", "Editorial flat lay", "Flat lay editorial"],
    ["Destaque hiperdetalhado do produto", "Hyper-detailed product highlight", "Destaque hiperdetallado del producto"],
    ["Cyberpunk de luxo", "Luxury cyberpunk", "Cyberpunk de lujo"],
    ["Luxo silencioso minimalista", "Minimalist quiet luxury", "Lujo silencioso minimalista"],
    ["Modo escuro de alto contraste", "High-contrast dark mode", "Modo oscuro de alto contraste"],
    ["Campanha editorial de moda", "Fashion editorial campaign", "Campaña editorial de moda"],
    ["Bio-tech futurista", "Futuristic bio-tech", "Bio-tech futurista"],
    ["Esporte de luxo high fashion", "High-fashion luxury sport", "Deporte de lujo high fashion"],
    ["Luxo monocromático", "Monochromatic luxury", "Lujo monocromático"],
    ["Hiper-realismo ray-traced", "Ray-traced hyper-realism", "Hiperrealismo ray-traced"],
    ["Natureza-morta editorial", "Editorial still life", "Naturaleza muerta editorial"],
    ["Alto contraste com brilho quente", "High contrast with a warm glow", "Alto contraste con brillo cálido"],
    ["Confira produto e português antes de baixar.", "Check the product and the Portuguese text before downloading.", "Revisa el producto y el portugués antes de descargar."],
    ["Confira o português antes de baixar.", "Check the Portuguese text before downloading.", "Revisa el portugués antes de descargar."],
    ["Edite os textos e use “Atualizar Texto na Arte”, ou baixe o PNG.", "Edit the texts and use “Update Text on the Art”, or download the PNG.", "Edita los textos y usa “Actualizar Texto en el Arte”, o descarga el PNG."],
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
    ["Sua senha (mínimo 12 caracteres)", "Your password (minimum 12 characters)", "Tu contraseña (mínimo 12 caracteres)"],
    ["Sua senha", "Your password", "Tu contraseña"],
    ["Use pelo menos 12 caracteres e no máximo 72 bytes na nova senha.", "Use at least 12 characters and no more than 72 bytes in your new password.", "Usa al menos 12 caracteres y un máximo de 72 bytes en tu nueva contraseña."],
    ["Confira seu e-mail para confirmar a conta antes de entrar.", "Check your email to confirm your account before signing in.", "Revisa tu correo para confirmar tu cuenta antes de iniciar sesión."],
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
    ["Remover Fundo", "Remove Background", "Quitar Fondo"],
    // Superprodução: recuperação, tempos reais e telemetria
    ["♻ RECUPERAÇÃO DE PRODUÇÃO", "♻ PRODUCTION RECOVERY", "♻ RECUPERACIÓN DE PRODUCCIÓN"],
    ["RECUPERAÇÃO DE PRODUÇÃO", "PRODUCTION RECOVERY", "RECUPERACIÓN DE PRODUCCIÓN"],
    ["(consulta gratuita — nada é gerado nem cobrado sem a sua confirmação)", "(free lookup — nothing is generated or charged without your confirmation)", "(consulta gratuita — nada se genera ni se cobra sin tu confirmación)"],
    ["Nenhuma produção interrompida nos últimos 7 dias.", "No interrupted production in the last 7 days.", "Ninguna producción interrumpida en los últimos 7 días."],
    ["Verificando produções interrompidas…", "Checking for interrupted productions…", "Verificando producciones interrumpidas…"],
    ["Produção recuperada: MP4 montado e exportado.", "Production recovered: MP4 assembled and exported.", "Producción recuperada: MP4 montado y exportado."],
    ["A retomada foi encerrada.", "The resume has ended.", "La reanudación ha finalizado."],
    ["REEDITAR COMERCIAL EXISTENTE", "RE-EDIT EXISTING COMMERCIAL", "REEDITAR COMERCIAL EXISTENTE"],
    ["REEDITAR COMERCIAL EXISTENTE (sem regerar clipes)", "RE-EDIT EXISTING COMMERCIAL (without regenerating clips)", "REEDITAR COMERCIAL EXISTENTE (sin regenerar clips)"],
    ["REEDITAR COMERCIAL EXISTENTE (sem regenerar clipes)", "RE-EDIT EXISTING COMMERCIAL (without regenerating clips)", "REEDITAR COMERCIAL EXISTENTE (sin regenerar clips)"],
    ["— escolha a produção (todos os clipes disponíveis):", "— choose the production (all clips available):", "— elige la producción (todos los clips disponibles):"],
    ["Retomar produção interrompida", "Resume interrupted production", "Reanudar producción interrumpida"],
    ["♻ Retomar produção interrompida", "♻ Resume interrupted production", "♻ Reanudar producción interrumpida"],
    ["FINALIZAR MONTAGEM MP4", "FINALIZE MP4 ASSEMBLY", "FINALIZAR MONTAJE MP4"],
    ["Arme a retomada primeiro", "Arm the resume first", "Prepara primero la reanudación"],
    ["Criar novo comercial original", "Create new original commercial", "Crear nuevo comercial original"],
    ["Novo comercial original: nenhum clipe antigo será reutilizado.", "New original commercial: no old clip will be reused.", "Nuevo comercial original: no se reutilizará ningún clip anterior."],
    ["▶ RETOMAR SOMENTE ETAPAS PENDENTES", "▶ RESUME PENDING STEPS ONLY", "▶ REANUDAR SOLO ETAPAS PENDIENTES"],
    ["Nada é cobrado até você confirmar.", "Nothing is charged until you confirm.", "No se cobra nada hasta que confirmes."],
    ["Tempo real de produção", "Real production time", "Tiempo real de producción"],
    ["Tempos reais da produção", "Real production times", "Tiempos reales de producción"],
    ["⏱ Tempos reais da produção", "⏱ Real production times", "⏱ Tiempos reales de producción"],
    ["Higienização", "Sanitization", "Higienización"], ["Geração paralela", "Parallel generation", "Generación paralela"],
    ["Montagem", "Assembly", "Montaje"], ["Montagem MP4", "MP4 Assembly", "Montaje MP4"], ["Narração", "Narration", "Narración"],
    ["Locução", "Voiceover", "Locución"], ["Mixagem", "Mixing", "Mezcla"], ["Legenda", "Caption", "Subtítulo"],
    ["Exportação", "Export", "Exportación"], ["Auditoria final", "Final audit", "Auditoría final"],
    ["Clipes avaliados", "Clips evaluated", "Clips evaluados"], ["Clipes auditados:", "Clips audited:", "Clips auditados:"],
    ["ok", "ok", "ok"], ["reprovados", "rejected", "rechazados"], ["regenerados", "regenerated", "regenerados"],
    ["Fila fal.ai:", "fal.ai queue:", "Cola fal.ai:"], ["simultâneos", "simultaneous", "simultáneos"],
    ["Habilitar / desabilitar", "Enable / disable", "Habilitar / deshabilitar"], ["Habilitar", "Enable", "Habilitar"], ["Desabilitar", "Disable", "Deshabilitar"],
    // Diretor IA / cards dinâmicos
    ["Diretor IA: Estilo, Cenário & Trilha Sonora", "AI Director: Style, Scene & Soundtrack", "Director IA: Estilo, Escenario y Banda Sonora"],
    ["Diretor IA: Estilo, Cenário & Soundtrack", "AI Director: Style, Scene & Soundtrack", "Director IA: Estilo, Escenario y Banda Sonora"],
    ["Adaptação por Nicho Ativa", "Niche Adaptation Active", "Adaptación por Nicho Activa"],
    ["Cenário, ritmo, cortes e música moldados ao seu produto", "Scene, pacing, cuts and music tailored to your product", "Escenario, ritmo, cortes y música adaptados a tu producto"],
    ["Diretor IA:", "AI Director:", "Director IA:"],
    ["Estilo de Comercial (10 Modelos)", "Commercial Style (10 Models)", "Estilo de Comercial (10 Modelos)"],
    ["Soundtrack (200 Trilhas Livres • por Categoria)", "Soundtrack (200 Free Tracks • by Category)", "Banda Sonora (200 Pistas Libres • por Categoría)"],
    ["Estilo de Comercial (16 Modelos)", "Commercial Style (16 Models)", "Estilo de Comercial (16 Modelos)"],
    ["Trilha Sonora (200 Trilhas Livres • por Categoria)", "Soundtrack (200 Free Tracks • by Category)", "Banda Sonora (200 Pistas Libres • por Categoría)"],
    ["Cenário do Vídeo (105 Universos 3D • Muda a Prévia 4s ao vivo)", "Video Scene (105 3D Universes • Changes the 4s Preview Live)", "Escenario del Video (105 Universos 3D • Cambia la Vista Previa de 4s en vivo)"],
    ["Cenas do Vídeo (105 Universos 3D • Muda a Prévia 4s ao vivo)", "Video Scenes (105 3D Universes • Changes the 4s Preview Live)", "Escenas del Video (105 Universos 3D • Cambia la Vista Previa de 4s en vivo)"],
    ["Melhor Opção", "Best Option", "Mejor Opción"], ["✓ Melhor Opção", "✓ Best Option", "✓ Mejor Opción"], ["⭐ Melhor Opção", "⭐ Best Option", "⭐ Mejor Opción"],
    ["🎯 Escolher Manual", "🎯 Choose Manually", "🎯 Elegir Manual"], ["🎧 Escolher Estilo", "🎧 Choose Style", "🎧 Elegir Estilo"], ["🎨 Escolher Cenário (105)", "🎨 Choose Scene (105)", "🎨 Elegir Escenario (105)"],
    ["✓ IA escolheu:", "✓ AI chose:", "✓ La IA eligió:"], ["🎨 Cenário manual ativo:", "🎨 Manual scene active:", "🎨 Escenario manual activo:"],
    ["Escolha travada pela IA conforme o nicho do seu produto.", "Choice locked by the AI according to your product's niche.", "Elección bloqueada por la IA según el nicho de tu producto."],
    ["💿 Trilha Local Grátis (pasta tracks/ • escolhida pelo nicho)", "💿 Free Local Track (tracks/ folder • chosen by niche)", "💿 Pista Local Gratis (carpeta tracks/ • elegida por nicho)"],
    ["🔇 Sem Música (Somente Voz / Efeitos)", "🔇 No Music (Voice / Effects Only)", "🔇 Sin Música (Solo Voz / Efectos)"],
    ["🔊 Ouvir Trilha", "🔊 Listen to Track", "🔊 Escuchar Pista"], ["📁 Subir Meu MP3 (0 cr)", "📁 Upload My MP3 (0 cr)", "📁 Subir Mi MP3 (0 cr)"], ["✕ Remover MP3", "✕ Remove MP3", "✕ Quitar MP3"],
    ["Clique em \"🔊 Ouvir Trilha\" para testar o ritmo em 0 segundos (0 créditos).", "Click \"🔊 Listen to Track\" to test the rhythm in 0 seconds (0 credits).", "Haz clic en \"🔊 Escuchar Pista\" para probar el ritmo en 0 segundos (0 créditos)."],
    ["A IA escolheu o cenário ideal para o seu produto. Clique em \"Escolher Cenário (105)\" para testar outros universos na prévia abaixo.", "The AI chose the ideal scene for your product. Click \"Choose Scene (105)\" to test other universes in the preview below.", "La IA eligió el escenario ideal para tu producto. Haz clic en \"Elegir Escenario (105)\" para probar otros universos en la vista previa de abajo."],
    ["Escolha qualquer um dos 105 Universos na lista logo abaixo — a prévia de 4 segundos muda ao vivo!", "Pick any of the 105 Universes in the list right below — the 4-second preview changes live!", "Elige cualquiera de los 105 Universos de la lista de abajo: ¡la vista previa de 4 segundos cambia en vivo!"],
    ["Clique em 'Escolher Cena 360°' se quiser testar outros cenários no nicho.", "Click 'Choose 360° Scene' if you want to test other scenes in the niche.", "Haz clic en 'Elegir Escena 360°' si quieres probar otros escenarios en el nicho."],
    ["▶ Prévia Animada 4s • 3 Ângulos • 0 Créditos", "▶ Animated 4s Preview • 3 Angles • 0 Credits", "▶ Vista Previa Animada 4s • 3 Ángulos • 0 Créditos"],
    ["🔇 Ativar Som", "🔇 Turn Sound On", "🔇 Activar Sonido"],
    ["Troca de ângulos em tempo real com o seu produto em destaque — mude o cenário acima para ver a prévia se adaptar na hora!", "Real-time angle changes with your product in the spotlight — change the scene above to see the preview adapt instantly!", "Cambio de ángulos en tiempo real con tu producto destacado: ¡cambia el escenario de arriba para ver la vista previa adaptarse al instante!"],
    ["🌍 Cenário na prévia (Melhor Opção IA):", "🌍 Scene in preview (AI Best Option):", "🌍 Escenario en la vista previa (Mejor Opción IA):"],
    ["🌍 Cenário na prévia (Manual):", "🌍 Scene in preview (Manual):", "🌍 Escenario en la vista previa (Manual):"],
    ["Câmera e ritmo:", "Camera and pacing:", "Cámara y ritmo:"], ["Cenas no palco (Melhor Opção IA):", "Scenes on stage (AI Best Option):", "Escenas en el escenario (Mejor Opción IA):"],
    ["🎵 Trilha adaptada:", "🎵 Adapted track:", "🎵 Pista adaptada:"], ["Trilha adaptada:", "Adapted track:", "Pista adaptada:"],
    ["Nicho:", "Niche:", "Nicho:"], ["Ritmo:", "Pacing:", "Ritmo:"],
    ["Sem música", "No music", "Sin música"], ["MP3 Local Grátis", "Free Local MP3", "MP3 Local Gratis"], ["IA Rápida (~12s)", "Fast AI (~12s)", "IA Rápida (~12s)"],
    ["Suave & Natural (~1,9s/corte)", "Smooth & Natural (~1.9s/cut)", "Suave y Natural (~1,9s/corte)"], ["Dinâmico & Cadenciado (~1,6s/corte)", "Dynamic & Cadenced (~1.6s/cut)", "Dinámico y Cadenciado (~1,6s/corte)"],
    ["Edição Avançada & Placa Final / WhatsApp (Opcional)", "Advanced Editing & End Card / WhatsApp (Optional)", "Edición Avanzada y Placa Final / WhatsApp (Opcional)"],
    ["Configurar", "Configure", "Configurar"], ["Configure", "Configure", "Configurar"],
    ["Escolha arquivos", "Choose files", "Elegir archivos"],
    ["Pacote Inicial", "Starter Plan", "Plan Inicial"], ["Plano Criador Pro", "Creator Pro Plan", "Plan Creador Pro"], ["Plano Escala", "Scale Plan", "Plan Escala"],
    ["Pacote Inicial — 60 Créditos", "Starter Plan — 60 Credits", "Plan Inicial — 60 Créditos"], ["Plano Criador Pro — 180 Créditos", "Creator Pro Plan — 180 Credits", "Plan Creador Pro — 180 Créditos"], ["Plano Escala — 450 Créditos", "Scale Plan — 450 Credits", "Plan Escala — 450 Créditos"],
    // Homologação V5.0
    ["🧪 HOMOLOGAÇÃO V5.0 — 3 Testes Isolados", "🧪 V5.0 VALIDATION — 3 Isolated Tests", "🧪 HOMOLOGACIÓN V5.0 — 3 Pruebas Aisladas"],
    ["HOMOLOGAÇÃO V5.0 — 3 Testes Isolados", "V5.0 VALIDATION — 3 Isolated Tests", "HOMOLOGACIÓN V5.0 — 3 Pruebas Aisladas"],
    ["Não gera comercial completo e não mexe no fluxo atual. Cada teste tem teto de custo travado no servidor (token assinado) e", "Does not generate a full commercial and does not touch the current flow. Each test has a cost cap locked on the server (signed token) and", "No genera un comercial completo ni toca el flujo actual. Cada prueba tiene un tope de costo bloqueado en el servidor (token firmado) y"],
    ["não debita créditos do usuário", "does not debit user credits", "no debita créditos del usuario"],
    ["Restrito aos e-mails de", "Restricted to the e-mails in", "Restringido a los correos de"],
    ["✅ 5 TESTES DE HOMOLOGAÇÃO V5.5 — o render final já está liberado", "✅ 5 V5.5 VALIDATION TESTS — the final render is already unlocked", "✅ 5 PRUEBAS DE HOMOLOGACIÓN V5.5 — el render final ya está liberado"],
    ["TESTES DE HOMOLOGAÇÃO V5.0 — o render final já está liberado", "V5.0 VALIDATION TESTS — the final render is already unlocked", "PRUEBAS DE HOMOLOGACIÓN V5.0 — el render final ya está liberado"],
    ["5 TESTES DE HOMOLOGAÇÃO V5.0 — o render final já está liberado", "5 V5.0 VALIDATION TESTS — the final render is already unlocked", "5 PRUEBAS DE HOMOLOGACIÓN V5.0 — el render final ya está liberado"],
    ["TESTE 01 — Produto Original Protegido (≤ $0,50)", "TEST 01 — Original Product Protected (≤ $0.50)", "PRUEBA 01 — Producto Original Protegido (≤ $0,50)"],
    ["TESTE 02 — Ação Esportiva Real (≤ $0,70)", "TEST 02 — Real Sports Action (≤ $0.70)", "PRUEBA 02 — Acción Deportiva Real (≤ $0,70)"],
    ["TESTE 03 — Transição Imersiva (≤ $0,85)", "TEST 03 — Immersive Transition (≤ $0.85)", "PRUEBA 03 — Transición Inmersiva (≤ $0,85)"],
    ["TESTE 03 — Transição Imersiva/Inédita (≤ $0,85)", "TEST 03 — Immersive/Unprecedented Transition (≤ $0.85)", "PRUEBA 03 — Transición Inmersiva/Inédita (≤ $0,85)"],
    ["TESTE 04 — Mockup Premium A×B×C (≤ $0,42, só imagens)", "TEST 04 — Premium Mockup A×B×C (≤ $0.42, images only)", "PRUEBA 04 — Mockup Premium A×B×C (≤ $0,42, solo imágenes)"],
    ["TESTE 03 — Transição Imersiva/Inédita", "TEST 03 — Immersive/Unprecedented Transition", "PRUEBA 03 — Transición Inmersiva/Inédita"],
    ["TESTE 04 — Mockup Premium A+B+C", "TEST 04 — Premium Mockup A+B+C", "PRUEBA 04 — Mockup Premium A+B+C"],
    ["TESTE 01 — Personagem em movimento", "TEST 01 — Moving character", "PRUEBA 01 — Personaje en movimiento"],
    ["TESTE 02 — Produto em movimento", "TEST 02 — Moving product", "PRUEBA 02 — Producto en movimiento"],
    ["TESTE 03 — Cortes e transições", "TEST 03 — Cuts and transitions", "PRUEBA 03 — Cortes y transiciones"],
    ["TESTE 04 — Direção musical", "TEST 04 — Music direction", "PRUEBA 04 — Dirección musical"],
    ["TESTE 05 — Locução publicitária", "TEST 05 — Advertising voiceover", "PRUEBA 05 — Locución publicitaria"],
    ["Produto Original Protegido", "Original Product Protected", "Producto Original Protegido"], ["Ação Esportiva Real", "Real Sports Action", "Acción Deportiva Real"],
    ["Transição Imersiva/Inédita", "Immersive/Unprecedented Transition", "Transición Inmersiva/Inédita"], ["Mockup Premium A+B+C", "Premium Mockup A+B+C", "Mockup Premium A+B+C"],
    ["Remoção de mão (T1)", "Hand removal (T1)", "Eliminación de mano (T1)"], ["Vídeo T1 / T2", "Video T1 / T2", "Video T1 / T2"], ["Transição T3", "Transition T3", "Transición T3"],
    ["Mockup ATUAL do app (opcional, para o lado A)", "CURRENT app mockup (optional, for side A)", "Mockup ACTUAL de la app (opcional, para el lado A)"],
    ["Cancelar", "Cancel", "Cancelar"],
    ["Validações individuais V5.2 (antes do render completo)", "Individual validations V5.2 (before the full render)", "Validaciones individuales V5.2 (antes del render completo)"],
    ["VALIDAR Locução + Roteiro + Trilha + Whooshes (15s)", "VALIDATE Voiceover + Script + Soundtrack + Whooshes (15s)", "VALIDAR Locución + Guion + Banda Sonora + Whooshes (15s)"],
    ["VALIDAR Multi-Planos & Movimento Hero (sem créditos)", "VALIDATE Multi-Shots & Hero Motion (no credits)", "VALIDAR Multiplanos y Movimiento Hero (sin créditos)"],
    ["campanhas extraordinárias.", "extraordinary campaigns.", "campañas extraordinarias."],
    ["Do produto à campanha", "From product to campaign", "Del producto a la campaña"],
    ["Fotografia Original", "Original Photo", "Fotografía Original"],
    ["Inteligência Artificial", "Artificial Intelligence", "Inteligencia Artificial"],
    ["Criativo Cinematográfico", "Cinematic Creative", "Creativo Cinematográfico"],
    ["Campanha Publicitária", "Advertising Campaign", "Campaña Publicitaria"],
    ["Seu produto, exatamente como ele é.", "Your product, exactly as it is.", "Tu producto, exactamente como es."],
    ["Higieniza, roteiriza e dirige a cena.", "Cleans, scripts and directs the scene.", "Limpia, guioniza y dirige la escena."],
    ["Vídeo 9:16 e criativos prontos.", "9:16 video and creatives, ready.", "Video 9:16 y creativos listos."],
    ["Publique ou agende em 4 redes.", "Publish or schedule on 4 networks.", "Publica o programa en 4 redes."],
    ["Som da interface", "Interface sound", "Sonido de la interfaz"],
    ["Cliques, confirmações e avisos discretos. Não afeta o áudio dos comerciais.", "Discreet clicks, confirmations and alerts. Does not affect commercial audio.", "Clics, confirmaciones y avisos discretos. No afecta el audio de los comerciales."],
    ["Ativar sons", "Enable sounds", "Activar sonidos"],
    ["Volume", "Volume", "Volumen"],
    ["Pular para o conteúdo", "Skip to content", "Saltar al contenido"],
    ["Busca e comandos", "Search and commands", "Búsqueda y comandos"],
    ["Indique a NEXORA.AI", "Refer NEXORA.AI", "Recomienda NEXORA.AI"],
    ["Voltar à apresentação", "Back to presentation", "Volver a la presentación"],
    ["Link de convite copiado", "Invite link copied", "Enlace de invitación copiado"],
    ["Suporte WhatsApp", "WhatsApp Support", "Soporte WhatsApp"],
    ["Abrindo estúdio…", "Opening studio…", "Abriendo estudio…"]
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
    ["fornecedor", "provider", "proveedor"], ["provedor", "provider", "proveedor"], ["limite", "limit", "límite"], ["solicitações", "requests", "solicitudes"], ["solicitação", "request", "solicitud"],
    ["superprodução", "super production", "superproducción"], ["criativo", "creative", "creativo"], ["criativos", "creatives", "creativos"], ["confira", "check", "revisa"], ["origem", "source", "origen"], ["ideal para", "ideal for", "ideal para"], ["dinâmicos", "dynamic", "dinámicos"], ["mídia", "media", "medio"], ["rede", "network", "red"],
    ["ação", "action", "acción"], ["retenção", "retention", "retención"], ["energia viral", "viral energy", "energía viral"], ["envolvente", "immersive", "envolvente"],
    ["dinâmico", "dynamic", "dinámico"], ["sofisticação", "sophistication", "sofisticación"], ["limpo", "clean", "limpio"], ["ângulos", "angles", "ángulos"], ["ângulo", "angle", "ángulo"],
    ["únicos", "unique", "únicos"], ["panorâmica", "pan", "panorámica"], ["equipamento", "equipment", "equipo"], ["alternativo", "alternative", "alternativo"],
    ["econômico", "economy", "económico"], ["manual", "manual", "manual"], ["rápido", "fast", "rápido"], ["máximo", "maximum", "máximo"], ["natural", "natural", "natural"], ["comercial", "commercial", "comercial"],
    ["remover fundo", "remove background", "quitar fondo"], ["fundo removido", "background removed", "fondo quitado"], ["remover", "remove", "quitar"], ["enviar", "upload", "subir"],
    ["escolher", "choose", "elegir"], ["escolha", "choose", "elige"], ["adicionar", "add", "añadir"], ["criar", "create", "crear"], ["importar", "import", "importar"],
    ["aplicar", "apply", "aplicar"], ["limpar", "clear", "borrar"], ["usar", "use", "usar"], ["abrir", "open", "abrir"], ["agora", "now", "ahora"], ["aqui", "here", "aquí"], ["ou", "or", "o"],
    ["reprovados", "rejected", "rechazados"], ["reprovado", "rejected", "rechazado"], ["regenerados", "regenerated", "regenerados"], ["regenerado", "regenerated", "regenerado"], ["tela", "screen", "pantalla"], ["segundos", "seconds", "segundos"], ["minutos", "minutes", "minutos"]
  ];
  var LABEL = { pt: "pt-BR", en: "en", es: "es" };
  var IDX = { pt: 0, en: 1, es: 2 };

  // ---------- utilitários de tradução (sem DOM) ----------
  ROWS.push(["Renovar autorização", "Renew authorization", "Renovar autorización"], ["Renovação consultada. Nenhuma publicação foi criada.", "Renewal checked. No post was created.", "Renovación consultada. No se creó ninguna publicación."], ["Não foi possível renovar a autorização agora.", "Authorization could not be renewed now.", "No se pudo renovar la autorización ahora."]);
  ROWS.push(["Confirmar canal identificado","Confirm identified channel","Confirmar canal identificado"], ["Identidade do YouTube confirmada. Nenhuma publicação foi criada.","YouTube identity confirmed. No post was created.","Identidad de YouTube confirmada. No se creó ninguna publicación."], ["Não foi possível confirmar o canal. Verifique as conexões novamente.","Unable to confirm the channel. Check connections again.","No se pudo confirmar el canal. Verifique las conexiones nuevamente."], ["Não foi possível confirmar o canal autorizado do YouTube. A conexão anterior foi preservada.","Could not confirm the authorized YouTube channel. Previous connection was preserved.","No se pudo confirmar el canal autorizado de YouTube. Se conservó la conexión anterior."]);
  ROWS.push(["Reconectar", "Reconnect", "Reconectar"], ["Em processamento", "Processing", "En procesamiento"]);
  ROWS.push(...[["Publicar e Agendar", "Publish & Schedule", "Publicar y programar"], ["AGENDAR PUBLICAÇÃO", "SCHEDULE POST", "PROGRAMAR PUBLICACIÓN"], ["Cancelado", "Cancelled", "Cancelado"], ["Ações", "Actions", "Acciones"], ["Verificar conexões (sem publicar)", "Check connections (without posting)", "Verificar conexiones (sin publicar)"], ["Verificar e renovar conexões (sem publicar)", "Check and renew connections (without posting)", "Verificar y renovar conexiones (sin publicar)"], ["Identidade ainda não verificada", "Identity not yet verified", "Identidad aún no verificada"], ["Identidade verificada na rede", "Identity verified on network", "Identidad verificada en la red"], ["Token precisa de renovação", "Token needs renewal", "El token necesita renovación"], ["Reconexão necessária", "Reconnection required", "Reconexión necesaria"], ["Permissão precisa de revisão", "Permissions need review", "Los permisos necesitan revisión"], ["Identidade não confirmada", "Identity not confirmed", "Identidad no confirmada"], ["Verificação indisponível", "Verification unavailable", "Verificación no disponible"], ["Não conectado", "Not connected", "No conectado"], ["Verificação de identidade concluída. Nenhuma publicação foi criada.", "Identity check completed. No post was created.", "Verificación de identidad completada. No se creó ninguna publicación."], ["Não foi possível verificar as conexões agora.", "Unable to verify connections right now.", "No se pudieron verificar las conexiones ahora."], ["Em processamento", "Processing", "En procesamiento"], ["Datas e horários", "Dates and times", "Fechas y horarios"], ["Confirmar agendamentos", "Confirm schedules", "Confirmar programaciones"], ["Adicionar horário", "Add time", "Añadir horario"], ["Idioma da narração", "Narration language", "Idioma de la narración"]]);
  // Core multilingual import/reuse workflow: exact copy, no change to values or handlers.
  ROWS.push(...[
  [
    "Importe seu vídeo vertical de 10 segundos e reutilize uma narração existente. A montagem e a sincronização local não consomem créditos de IA.",
    "Import your 10-second vertical video and reuse an existing narration. Local editing and synchronization do not consume AI credits.",
    "Importa tu video vertical de 10 segundos y reutiliza una narración existente. La edición y sincronización locales no consumen créditos de IA."
  ],
  [
    "Validar e exportar vídeo-base 10s (grátis)",
    "Validate and export 10s source video (free)",
    "Validar y exportar video base de 10 s (gratis)"
  ],
  [
    "Importe um vídeo de 10 segundos em 9:16. Este teste preserva o áudio original, não gera narração e não consome créditos.",
    "Import a 10-second 9:16 video. This test preserves the original audio, generates no narration and uses no credits.",
    "Importa un video de 10 segundos en 9:16. Esta prueba conserva el audio original, no genera narración y no consume créditos."
  ],
  [
    "Base 9:16 carregada. Clique em Validar e exportar vídeo-base 10s. Nenhuma narração será gerada.",
    "9:16 source loaded. Click Validate and export 10s source video. No narration will be generated.",
    "Video base 9:16 cargado. Pulsa Validar y exportar video base de 10 s. No se generará ninguna narración."
  ],
  [
    "Ouvir Locutor Selecionado",
    "Listen to Selected Voice",
    "Escuchar la voz seleccionada"
  ],
  [
    "Ouça qualquer um dos 60 locutores antes de gerar • Cache ativo",
    "Listen to any of the 60 voices before generating • Cache active",
    "Escucha cualquiera de las 60 voces antes de generar • Caché activa"
  ],
  [
    "Viral TikTok Shop (Amarelo Ouro)",
    "Viral TikTok Shop (Golden Yellow)",
    "Viral TikTok Shop (Amarillo dorado)"
  ],
  [
    "Nativo TikTok (Caixa Branca)",
    "TikTok Native (White Box)",
    "Nativo TikTok (Caja blanca)"
  ],
  [
    "Karaokê Pílula (CapCut Pro)",
    "Karaoke Pill (CapCut Pro)",
    "Karaoke pastilla (CapCut Pro)"
  ],
  [
    "Sem Legenda (Só Narração)",
    "No captions (Narration only)",
    "Sin subtítulos (Solo narración)"
  ],
  [
    "Padrão TikTok Shop (45px Full HD)",
    "TikTok Shop Standard (45px Full HD)",
    "Estándar TikTok Shop (45px Full HD)"
  ],
  [
    "Centralizada • zona segura (67%)",
    "Centered • safe zone (67%)",
    "Centrada • zona segura (67%)"
  ],
  [
    "Volume do áudio original (modo preservar)",
    "Original audio volume (preserve mode)",
    "Volumen del audio original (modo conservar)"
  ],
  [
    "Trilha Original Normal (100%)",
    "Original Soundtrack (100%)",
    "Pista original (100%)"
  ],
  [
    "Bem Baixinha (45%)",
    "Very Quiet (45%)",
    "Muy baja (45%)"
  ],
  [
    "Silenciar Original (0%)",
    "Mute Original (0%)",
    "Silenciar original (0%)"
  ],
  [
    "Automático (Duração exata do vídeo)",
    "Automatic (Exact video duration)",
    "Automático (Duración exacta del video)"
  ],
  [
    "Efeitos de transição",
    "Transition effects",
    "Efectos de transición"
  ],
  [
    "Whoosh enviado • CapCut (0,418s) — substituir áudio-base",
    "Uploaded whoosh • CapCut (0.418s) — replace source audio",
    "Whoosh proporcionado • CapCut (0,418 s) — sustituir audio base"
  ],
  [
    "Preservar áudio original (sem adicionar whoosh)",
    "Preserve original audio (no added whoosh)",
    "Conservar audio original (sin añadir whoosh)"
  ],
  [
    "Silenciar áudio-base e efeitos",
    "Mute source audio and effects",
    "Silenciar audio base y efectos"
  ],
  [
    "No modo aprovado, os efeitos antigos e demais sons do vídeo-base são substituídos pela mixagem da voz, trilha escolhida e efeito original enviado, com intensidade média +30%; use o vídeo-base sem legendas gravadas.",
    "Approved mode replaces the source audio with the voice, selected soundtrack and uploaded effects, with average intensity increased by 30%; use a source video without burned-in captions.",
    "El modo aprobado sustituye el audio base por la voz, la pista elegida y los efectos proporcionados, con una intensidad media aumentada un 30%; utiliza un video base sin subtítulos incrustados."
  ],
  [
    "Trilha musical adicional (biblioteca local • grátis)",
    "Additional soundtrack (local library • free)",
    "Pista musical adicional (biblioteca local • gratis)"
  ],
  [
    "Energética — Hit and Run (aprovada)",
    "Energetic — Hit and Run (approved)",
    "Enérgica — Hit and Run (aprobada)"
  ],
  [
    "Sem trilha adicional",
    "No additional soundtrack",
    "Sin pista adicional"
  ],
  [
    "Trilha independente da voz, com a redução de 40% já aplicada. No modo preservar áudio original, evite adicionar outra música.",
    "Soundtrack is separate from the voice, with gain reduced by 40%. When preserving original audio, avoid adding a second soundtrack.",
    "La pista es independiente de la voz, con una reducción del 40% aplicada. Al conservar el audio original, evita añadir otra música."
  ],
  [
    "A voz paga atual da NEXORA permanece no módulo Narração PT-BR. Use o botão de envio da narração gerada ao vídeo importado; não é necessário baixar e reenviar o MP3.",
    "NEXORA's existing paid voices remain in the Narration module. Send the narration from that module directly to the imported video; no need to download and upload the MP3 again.",
    "Las voces de pago de NEXORA siguen en el módulo Narración. Envía la narración desde ese módulo directamente al video importado; no es necesario descargar y volver a subir el MP3."
  ],
  [
    "Nenhuma narração do Studio selecionada.",
    "No Studio narration selected.",
    "No se ha seleccionado una narración del estudio."
  ],
  [
    "Narração selecionada.",
    "Narration selected.",
    "Narración seleccionada."
  ],
  [
    "Nenhuma narração selecionada.",
    "No narration selected.",
    "No se ha seleccionado una narración."
  ],
  [
    "Abrir catálogo de vozes atuais",
    "Open current voice catalog",
    "Abrir catálogo de voces actuales"
  ],
  [
    "Ou reutilizar uma narração já salva (opcional)",
    "Or reuse a saved narration (optional)",
    "O reutiliza una narración guardada (opcional)"
  ],
  [
    "Calibrar ritmo da narração (grátis)",
    "Calibrate narration pace (free)",
    "Calibrar ritmo de la narración (gratis)"
  ],
  [
    "Navegador (sem instalação)",
    "Browser (no installation)",
    "Navegador (sin instalación)"
  ],
  [
    "Faster-Whisper instalado",
    "Installed Faster-Whisper",
    "Faster-Whisper instalado"
  ],
  [
    "Legendas sem cobrança de API. No navegador, o modelo é baixado no primeiro acesso; a voz fica no dispositivo.",
    "Captions with no API charge. The browser downloads the model on first use; the voice stays on your device.",
    "Subtítulos sin coste de API. El navegador descarga el modelo en el primer uso; la voz permanece en tu dispositivo."
  ],
  [
    "Importar legendas previamente sincronizadas (opcional)",
    "Import previously synchronized captions (optional)",
    "Importar subtítulos sincronizados previamente (opcional)"
  ],
  [
    "JSON da mesma narração",
    "JSON for the same narration",
    "JSON de la misma narración"
  ],
  [
    "Montar vídeo de 10s com narração existente (grátis)",
    "Assemble 10s video using existing narration (free)",
    "Montar video de 10 s con narración existente (gratis)"
  ],
  [
    "Preview Vídeo Importado + Narração & Legenda TikTok Shop",
    "Imported Video + Narration & TikTok Shop Captions Preview",
    "Vista previa del video importado + narración y subtítulos TikTok Shop"
  ],
  [
    "Posição da legenda centralizada: 67% da altura do vídeo",
    "Centered caption position: 67% of video height",
    "Posición centrada de subtítulos: 67% de la altura del video"
  ],
  [
    "Sincronize as legendas para esta narração.",
    "Synchronize captions for this narration.",
    "Sincroniza los subtítulos de esta narración."
  ],
  [
    "Confira e sincronize as legendas para o roteiro atual.",
    "Review and synchronize captions for the current script.",
    "Revisa y sincroniza los subtítulos del guion actual."
  ],
  [
    "Roteiro alterado. Confira com a fala; a montagem validará a transcrição local.",
    "Script changed. Check it against the speech; assembly will validate the local transcript.",
    "Guion modificado. Compáralo con la voz; el montaje validará la transcripción local."
  ],
  [
    "Preparando o reconhecimento da voz original…",
    "Preparing recognition of the original voice…",
    "Preparando el reconocimiento de la voz original…"
  ],
  [
    "Preparando modelo multilíngue gratuito (primeiro acesso baixa os arquivos).",
    "Preparing free multilingual model (files download on first use).",
    "Preparando el modelo multilingüe gratuito (descarga inicial de archivos)."
  ],
  [
    "Reconhecendo as palavras da narração original…",
    "Recognizing words in the original narration…",
    "Reconociendo las palabras de la narración original…"
  ],
  [
    "palavras sincronizadas. Confira o roteiro. Nenhuma API de legenda.",
    "words synchronized. Review the script. No caption API used.",
    "palabras sincronizadas. Revisa el guion. No se usó ninguna API de subtítulos."
  ],
  [
    "Renderizando Vídeo com Narração & Legenda",
    "Rendering Video with Narration & Captions",
    "Renderizando video con narración y subtítulos"
  ],
  [
    "Mixando áudio + gravando legendas sincronizadas em 30fps...",
    "Mixing audio + rendering synchronized captions at 30fps...",
    "Mezclando audio e incrustando subtítulos sincronizados a 30 fps..."
  ],
  [
    "Ativar Narração + Legendas Sincronizadas",
    "Enable Narration + Synchronized Captions",
    "Activar narración + subtítulos sincronizados"
  ],
  [
    "Exportação atual: COM legenda dinâmica centralizada na zona segura (67% da altura) + narração no idioma selecionado.",
    "Current export: WITH dynamic centered captions in the safe zone (67% height) + narration in the selected language.",
    "Exportación actual: CON subtítulos dinámicos centrados en la zona segura (67% de la altura) + narración en el idioma seleccionado."
  ],
  [
    "NOME DO PRODUTO",
    "PRODUCT NAME",
    "NOMBRE DEL PRODUCTO"
  ],
  [
    "Ritmo Comercial TV (1.18x)",
    "TV Commercial Pace (1.18x)",
    "Ritmo de anuncio de TV (1,18x)"
  ],
  [
    "Recuperar produção existente (grátis)",
    "Recover existing production (free)",
    "Recuperar producción existente (gratis)"
  ],
  [
    "Melhor Opção IA",
    "Best AI Option",
    "Mejor opción de IA"
  ],
  [
    "Escolher cenário",
    "Choose scenario",
    "Elegir escenario"
  ]
]);
  ROWS = ROWS.concat([
  [
    "Motor de legendas",
    "Caption engine",
    "Motor de subtítulos"
  ],
  [
    "Sincronizar legendas gratuitamente",
    "Synchronize captions for free",
    "Sincronizar subtítulos gratis"
  ],
  [
    "OPCIONAL PARA MONTAR ROTEIRO",
    "OPTIONAL FOR CREATING A SCRIPT",
    "OPCIONAL PARA CREAR EL GUION"
  ],
  [
    "Compacta (40px Full HD)",
    "Compact (40px Full HD)",
    "Compacta (40 px Full HD)"
  ],
  [
    "Grande (50px Full HD)",
    "Large (50px Full HD)",
    "Grande (50 px Full HD)"
  ],
  [
    "Centro (52%)",
    "Center (52%)",
    "Centro (52%)"
  ],
  [
    "Topo (22%)",
    "Top (22%)",
    "Parte superior (22%)"
  ],
  [
    "Original 21% (−60% vs. último teste)",
    "Original 21% (−60% vs. last test)",
    "Original 21% (−60% respecto a la última prueba)"
  ],
  [
    "Original 52,5% (anterior)",
    "Original 52.5% (previous)",
    "Original 52,5% (anterior)"
  ],
  [
    "Sincronize no idioma selecionado.",
    "Synchronize in the selected language.",
    "Sincroniza en el idioma seleccionado."
  ],
  [
    "Use a narração gerada pelo catálogo atual da NEXORA primeiro.",
    "First use a narration from NEXORA’s current catalog.",
    "Primero utiliza una narración del catálogo actual de NEXORA."
  ],
  [
    "A narração mudou. Sincronize novamente.",
    "The narration changed. Synchronize again.",
    "La narración cambió. Sincroniza de nuevo."
  ],
  [
    "A transcrição local diverge do roteiro. Revise as palavras antes de exportar.",
    "The local transcript differs from the script. Review the words before exporting.",
    "La transcripción local difiere del guion. Revisa las palabras antes de exportar."
  ],
  [
    "Envio sem confirmação final. Confira a publicação na rede antes de qualquer novo envio; não haverá reenvio automático.",
    "Submission not confirmed. Check the post on the platform before sending again; it will not be retried automatically.",
    "Envío sin confirmación final. Comprueba la publicación en la red antes de volver a enviar; no se reenviará automáticamente."
  ],
  [
    "Resultado ainda não confirmado no banco. Confira a fila e a rede; não reenviar.",
    "The result is not yet confirmed in the database. Check the queue and platform; do not resend.",
    "Resultado aún no confirmado en la base de datos. Consulta la cola y la red; no vuelvas a enviar."
  ],
  [
    "Revisão manual",
    "Manual review",
    "Revisión manual"
  ],
  [
    "Não foi possível consultar a fila. Tente atualizar.",
    "Could not check the queue. Try refreshing.",
    "No se ha podido consultar la cola. Intenta actualizar."
  ],
  [
    "Vídeo 10s (210–230 caracteres • alvo 220)",
    "10s video (210–230 characters • target 220)",
    "Video de 10 s (210–230 caracteres • objetivo 220)"
  ],
  [
    "Vídeo 15s (315–345 caracteres • alvo 330)",
    "15s video (315–345 characters • target 330)",
    "Video de 15 s (315–345 caracteres • objetivo 330)"
  ],
  [
    "Vídeo 20s (420–460 caracteres • alvo 440)",
    "20s video (420–460 characters • target 440)",
    "Video de 20 s (420–460 caracteres • objetivo 440)"
  ],
  [
    "Vídeo 30s (630–690 caracteres • alvo 660)",
    "30s video (630–690 characters • target 660)",
    "Video de 30 s (630–690 caracteres • objetivo 660)"
  ]
]);
  // Homologação do fluxo de publicação e controles de produção.
  ROWS.push(...[
  [
    "Agendado",
    "Scheduled",
    "Programado"
  ],
  [
    "Publicado",
    "Published",
    "Publicado"
  ],
  [
    "Falhou",
    "Failed",
    "Falló"
  ],
  [
    "Pacote pronto",
    "Package ready",
    "Paquete listo"
  ],
  [
    "Em processamento",
    "Processing",
    "En proceso"
  ],
  [
    "Aguardando no TikTok",
    "Waiting in TikTok",
    "En espera en TikTok"
  ],
  [
    "Publicado público",
    "Public post confirmed",
    "Publicación pública confirmada"
  ],
  [
    "Publicado · visibilidade não confirmada",
    "Posted · visibility not confirmed",
    "Publicado · visibilidad no confirmada"
  ],
  [
    "Envio registrado · consultar status",
    "Submission recorded · check status",
    "Envío registrado · consultar estado"
  ],
  [
    "Publicado · sem recibo consultável",
    "Posted · no receipt available",
    "Publicado · sin recibo consultable"
  ],
  [
    "Localizado · não público",
    "Found · not public",
    "Localizado · no público"
  ],
  [
    "Localizado na rede · visibilidade não confirmada",
    "Found on platform · visibility not confirmed",
    "Localizado en la red · visibilidad no confirmada"
  ],
  [
    "Processamento confirmado na rede",
    "Processing confirmed by platform",
    "Procesamiento confirmado por la red"
  ],
  [
    "Falha informada pela rede",
    "Platform reported failure",
    "Fallo informado por la red"
  ],
  [
    "Publicação não confirmada na consulta",
    "Post not confirmed by lookup",
    "Publicación no confirmada en la consulta"
  ],
  [
    "Conta da publicação não confirmada",
    "Posting account not confirmed",
    "Cuenta de publicación no confirmada"
  ],
  [
    "Verifique ou renove a conexão antes de consultar",
    "Verify or renew the connection before checking",
    "Verifica o renueva la conexión antes de consultar"
  ],
  [
    "A rede não autorizou a consulta",
    "Platform did not authorize the lookup",
    "La red no autorizó la consulta"
  ],
  [
    "Consulta indisponível · não reenviar",
    "Lookup unavailable · do not resend",
    "Consulta no disponible · no reenviar"
  ],
  [
    "Consultar status",
    "Check status",
    "Consultar estado"
  ],
  [
    "Rascunho enviado à caixa de entrada do TikTok; finalize no aplicativo.",
    "Draft sent to the TikTok inbox; finish in the app.",
    "Borrador enviado a la bandeja de entrada de TikTok; finaliza en la aplicación."
  ],
  [
    "Nenhuma publicação ainda.",
    "No posts yet.",
    "Aún no hay publicaciones."
  ],
  [
    "Arquivo acima de 50 MB.",
    "File exceeds 50 MB.",
    "El archivo supera los 50 MB."
  ],
  [
    "Envio do arquivo interrompido.",
    "File upload interrupted.",
    "Carga del archivo interrumpida."
  ],
  [
    "Baixar Extensão 1-Clique Chrome",
    "Download the 1-Click Chrome Extension",
    "Descargar la extensión de Chrome de 1 clic"
  ],
  [
    "Suba de 1 a 3 prints da página do produto (TikTok Shop, Shopee, Mercado Livre — ficha técnica, descrição, o que acompanha). Diferente da foto principal acima. A IA lê os prints, preenche nome, macro e descrição visual e já gera uma narração nova com dados reais.",
    "Upload 1 to 3 screenshots of the product page (TikTok Shop, Shopee, Mercado Livre — specifications, description and included items). These are separate from the main photo above. AI reads the screenshots, fills in the name, macro detail and visual description, and generates a new narration using real product data.",
    "Sube de 1 a 3 capturas de la página del producto (TikTok Shop, Shopee, Mercado Livre — ficha técnica, descripción y contenido del paquete). Son distintas de la foto principal de arriba. La IA lee las capturas, completa el nombre, el detalle macro y la descripción visual, y genera una narración nueva con datos reales."
  ],
  [
    "Blockbuster (Speed-Ramp + Corte Seco Limpo)",
    "Blockbuster (Speed Ramp + Clean Hard Cut)",
    "Blockbuster (Speed Ramp + Corte directo limpio)"
  ],
  [
    "Cinema Limpo (Cortes Secos Suaves)",
    "Clean Cinema (Smooth Hard Cuts)",
    "Cine limpio (Cortes directos suaves)"
  ],
  [
    "Hyper-Viral (Whip-Pan Agressivo)",
    "Hyper-Viral (Aggressive Whip Pan)",
    "Hiperviral (Barrido rápido intenso)"
  ],
  [
    "Viral (Branco + Amarelo)",
    "Viral (White + Yellow)",
    "Viral (Blanco + Amarillo)"
  ],
  [
    "Karaokê Pílula (CapCut)",
    "Karaoke Pill (CapCut)",
    "Karaoke pastilla (CapCut)"
  ],
  [
    "Sem Legenda (Limpo)",
    "No Captions (Clean)",
    "Sin subtítulos (Limpio)"
  ],
  [
    "Compacta (40px em Full HD)",
    "Compact (40px in Full HD)",
    "Compacta (40 px en Full HD)"
  ],
  [
    "Padrão aprovado (45px em Full HD)",
    "Approved Standard (45px in Full HD)",
    "Estándar aprobado (45 px en Full HD)"
  ],
  [
    "Média (50px em Full HD)",
    "Medium (50px in Full HD)",
    "Mediana (50 px en Full HD)"
  ],
  [
    "Centralizada (67%)",
    "Centered (67%)",
    "Centrada (67%)"
  ],
  [
    "Vídeo Limpo (Sem Botão na Tela • Padrão)",
    "Clean Video (No On-Screen Button • Standard)",
    "Video limpio (Sin botón en pantalla • Estándar)"
  ],
  [
    "Placa Final Limpa (Estilo Nexora / Spotify)",
    "Clean End Card (Nexora / Spotify Style)",
    "Tarjeta final limpia (Estilo Nexora / Spotify)"
  ],
  [
    "Selo Instagram / Facebook (Saiba Mais ➔)",
    "Instagram / Facebook Badge (Learn More ➔)",
    "Sello de Instagram / Facebook (Más información ➔)"
  ],
  [
    "Selo Verde WhatsApp (Chame Agora)",
    "Green WhatsApp Badge (Message Now)",
    "Sello verde de WhatsApp (Escribe ahora)"
  ],
  [
    "Automático por Nicho (12 Presets de Comercial TV)",
    "Automatic by Niche (12 TV Commercial Presets)",
    "Automático por nicho (12 ajustes de anuncio de TV)"
  ],
  [
    "Rápido (Veo 3.1 Fast • ~1.5 min)",
    "Fast (Veo 3.1 Fast • ~1.5 min)",
    "Rápido (Veo 3.1 Fast • ~1,5 min)"
  ],
  [
    "Econômico (Kling 2.5 Turbo Pro • menor custo)",
    "Economy (Kling 2.5 Turbo Pro • lower cost)",
    "Económico (Kling 2.5 Turbo Pro • menor coste)"
  ]
]);
  ROWS.push(["Publicado ✅","Published ✅","Publicado ✅"],
    ["Falhou ❌","Failed ❌","Falló ❌"],
    ["Agendado ⏰","Scheduled ⏰","Programado ⏰"],
    ["Pacote pronto 📦","Package ready 📦","Paquete listo 📦"]);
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
    // Dynamic import statuses: translate only known UI templates; preserve filenames and numbers exactly.
    var loaded = /^(✅\s*)?Vídeo carregado: (.+) \(([\d.]+)s • (\d+)x(\d+)\) — agora escreva o produto abaixo!$/.exec(body);
    if(loaded) return (loaded[1]||"")+(lang==="en"?"Video loaded: ":"Video cargado: ")+loaded[2]+" ("+loaded[3]+"s • "+loaded[4]+"x"+loaded[5]+") — "+(lang==="en"?"enter the product below!":"escribe el producto abajo!");
    var loading = /^Carregando modelo de legenda: (\d+)% do arquivo atual\.$/.exec(body);
    if(loading) return (lang==="en"?"Loading caption model: ":"Cargando modelo de subtítulos: ")+loading[1]+(lang==="en"?"% of the current file.":"% del archivo actual.");
    var frame = /^(?:(Renderizando Vídeo com Narração & Legenda) \()?Quadro (\d+)\/(\d+) • MP4 10 s(\))?$/.exec(body);
    if(frame) return (frame[1]?(lang==="en"?"Rendering Video with Narration & Captions (":"Renderizando video con narración y subtítulos ("):"")+(lang==="en"?"Frame ":"Fotograma ")+frame[2]+"/"+frame[3]+" • MP4 10 s"+(frame[4]||"");
    var encoding = /^(?:(Renderizando Vídeo com Narração & Legenda) \()?Codificando MP4 por software: (\d+)%(\))?$/.exec(body);
    if(encoding) return (encoding[1]?(lang==="en"?"Rendering Video with Narration & Captions (":"Renderizando video con narración y subtítulos ("):"")+(lang==="en"?"Software MP4 encoding: ":"Codificación MP4 por software: ")+encoding[2]+"%"+(encoding[3]||"");
    var counted = /^(\d+) palavras sincronizadas\. Confira o roteiro\. Nenhuma API de legenda\.$/.exec(body);
    if(counted) return counted[1]+" "+DICT[normKey("palavras sincronizadas. Confira o roteiro. Nenhuma API de legenda.")][i];
    if (row) return caps(body, row[i]);
    var p = split(body), r2 = p.core && DICT[normKey(p.core)];
    if (r2) return p.pre + caps(p.core, r2[i]) + p.post;
    var r3 = p.core && p.post && DICT[normKey(p.core + p.post)]; // ex.: "Título:" (pontuação final faz parte da chave)
    if (r3) return p.pre + r3[i];
    // linhas compostas por vários trechos separados por quebra de linha
    if (/\n/.test(body)) return body.split("\n").map(function (ln) { return ln.trim() ? translate(ln, lang) : ln; }).join("\n");
    // prefixo traduzível + resto dinâmico: "Chave: valor"
    var colon = /^([^:]{2,60}:)(\s*[\s\S]*)$/.exec(p.core);
    if (colon) { var rk = DICT[normKey(colon[1])]; if (rk) return p.pre + rk[i] + translate(colon[2], lang) + p.post; }
    // frases separadas por ". " / "! " / "? " / " · ": cada trecho tenta o dicionário (com e sem ponto final) e cai no glossário
    if (/[.!?…]\s+| · /.test(p.core)) {
      var parts = p.core.split(/([.!?…]\s+| · )/), out = "";
      for (var k = 0; k < parts.length; k++) out += k % 2 ? parts[k] : seg(parts[k], lang);
      return p.pre + out + p.post;
    }
    return p.pre + finish(gloss(p.core, lang), lang) + p.post;
  }
  // texto original TODO EM MAIÚSCULAS (ex.: "RECUPERAÇÃO DE PRODUÇÃO" casando com a linha do dicionário) mantém a caixa alta na tradução
  function caps(from, to) { return from.length > 3 && /\p{L}/u.test(from) && from === from.toUpperCase() && from !== from.toLowerCase() ? to.toUpperCase() : to; }
  function finish(g, lang) { return lang === "en" ? g.replace(/(\d) a (\d)/g, "$1 to $2") : g; }
  function seg(s, lang) {
    var core = s.trim(); if (!core) return s;
    var i = IDX[lang], lead = s.slice(0, s.indexOf(core)), trail = s.slice(s.indexOf(core) + core.length);
    var exact = DICT[normKey(core)], viaP = !exact && (DICT[normKey(core + ".")] || DICT[normKey(core + "!")] || DICT[normKey(core + "?")]);
    var out = exact ? exact[i] : viaP ? viaP[i].replace(/[.!?…]$/, "") : null; // com pontuação vinda do separador, a do dicionário é removida
    return lead + (out != null ? out : finish(gloss(core, lang), lang)) + trail;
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
  var SKIP_IDS = { nxQsDur: 1, btnDockBuild: 1, nxLinkStatus: 1, nxLangSwitch: 1, sessionReady: 1 }; // sessionReady: o Creative Studio lê o texto com regex (" · Saldo:")

  function skipEl(el, forAttrs) {
    for (var n = el; n && n.nodeType === 1; n = n.parentNode) {
      if (!forAttrs && SKIP_TAGS[String(n.tagName || "").toUpperCase()]) return true; // placeholder/title de inputs e textareas SÃO traduzidos
      if (n.id && SKIP_IDS[n.id]) return true;
      if (n.id === "nxExecUserEmail" || n.matches && n.matches("#spQueue tbody td:nth-child(4)")) return true;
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
  // Dentro de um iframe (ex.: Creative Studio) não há seletor próprio: o idioma vem do localStorage/postMessage da página principal.
  var embedded = false; try { embedded = !!root.top && root.top !== root; } catch (e) { embedded = true; }
  function buildSwitch() {
    if (embedded) return true;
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
    if (!embedded) broadcast();
    if (changed) {
      try { root.dispatchEvent(new root.CustomEvent("nx:language-changed", { detail: { lang: lang, locale: LABEL[lang] } })); } catch (e) {}
    }
    return lang;
  }
  // Propaga o idioma aos iframes de mesma origem (Creative Studio) — o iframe também escuta o evento "storage".
  function broadcast() {
    try {
      var frames = doc.getElementsByTagName ? doc.getElementsByTagName("iframe") : [];
      for (var i = 0; i < frames.length; i++) { try { if (frames[i].contentWindow) frames[i].contentWindow.postMessage({ type: "nx-lang", lang: lang }, root.location.origin); } catch (e) {} }
    } catch (e) {}
  }
  function listen() {
    try {
      root.addEventListener("message", function (ev) { try { if (ev && ev.data && ev.data.type === "nx-lang" && ev.origin === root.location.origin && ev.data.lang !== lang) setLang(ev.data.lang, true); } catch (e) {} });
      root.addEventListener("storage", function (ev) { try { if (ev && ev.key === STORE && ev.newValue && ev.newValue !== lang) setLang(ev.newValue, true); } catch (e) {} });
    } catch (e) {}
  }
  function init() {
    listen();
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
