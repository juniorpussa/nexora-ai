/* NEXORA — PACOTES DE IDIOMA do motor AIDA (EN-US e ES). Dados puros + regras por idioma; PT-BR continua sendo a biblioteca original (hidden-aida-library.js), intocada.
 * Mesma estrutura da biblioteca: 50 padrões N01–N50 (attention/interest/desire), 30 CTAs C01–C30, ganchos/identificação de 10 s, bancos neutros e de extensão, regex de política/fatos/alegações.
 * As variáveis entre colchetes ([PRODUTO], [DIFERENCIAL]…) são chaves INTERNAS do motor e ficam idênticas em todos os idiomas; o texto que as preenche vem do anúncio/fatos do usuário.
 * Espanhol: sem determinantes de gênero antes do produto (evita "el/la", "este/esta" errados); o nome do produto entra "puro".
 * Palavra da CTA (substitui "sacolinha"): EN "shopping bag" · ES "bolsa de compras" — rótulo do botão da plataforma; REVISAR com o proprietário/plataforma antes de publicar.
 * Calibração de ritmo (chars/s) por idioma = ESTIMATIVA inicial; o laço measureTiming/rewriteForTiming corrige com a medição real do TTS (exige 1 narração paga por idioma). */
(function () {
"use strict";
const P = (id, name, a, i, d) => ({ id, name, aida: { attention: a, interest: i, desire: d } });

const EN = {
  code: "en", locale: "en-US", ctaWord: "shopping bag", ctaWordRx: "shopping bag", charScale: 0.88,
  patterns: [
    P("N01", "Stop everything", "Stop everything and look at this!", "[PRODUTO] combines [DIFERENCIAL] with [BENEFÍCIO].", "Imagine having this convenience every single day!"),
    P("N02", "Before you buy", "Don't buy another [TIPO DE PRODUTO] before you see this one!", "With [DIFERENCIAL], you get [BENEFÍCIO].", "Take a closer look."),
    P("N03", "Surprising find", "Look what I found on TikTok Shop!", "[PRODUTO] has [DIFERENCIAL] and makes [ATIVIDADE] easier.", "It's the kind of find that's worth checking out."),
    P("N04", "You need to see this", "You need to see this in action!", "[PRODUTO] delivers [BENEFÍCIO] with [CARACTERÍSTICA].", "So much more convenience for your routine."),
    P("N05", "Don't scroll past", "Hey, don't scroll past this!", "If you're looking for [BENEFÍCIO], check out [PRODUTO].", "The difference is in [CARACTERÍSTICA]."),
    P("N06", "No more hassle", "Tired of [PROBLEMA]?", "Meet [PRODUTO]! Made for [FUNÇÃO].", "It simplifies your routine and gives you [BENEFÍCIO]."),
    P("N07", "Solve it the smart way", "Still wasting time with [PROBLEMA]?", "Check out this solution: [PRODUTO] lets you [FUNÇÃO].", "More convenience for your routine."),
    P("N08", "Your routine deserves more", "Why complicate what can be simple?", "With [PRODUTO], you can [BENEFÍCIO].", "All thanks to [DIFERENCIAL]."),
    P("N09", "Everyday problem", "You know that annoying problem of [PROBLEMA]?", "[PRODUTO] was made for [FUNÇÃO].", "More convenience in your day."),
    P("N10", "Do it differently", "If you still do [ATIVIDADE] that way, check out this alternative!", "[PRODUTO] offers [DIFERENCIAL].", "Try a new way to make your routine easier."),
    P("N11", "Imagine having one", "Imagine having this in your routine!", "[PRODUTO] brings together [CARACTERÍSTICA] and [BENEFÍCIO].", "You deserve this experience."),
    P("N12", "You deserve it", "How about treating yourself today?", "[PRODUTO] combines [DIFERENCIAL] with [BENEFÍCIO].", "A special touch to enjoy your day even more."),
    P("N13", "Raise your standard", "Take your [ATIVIDADE] to the next level!", "With [DIFERENCIAL], [PRODUTO] gives you [BENEFÍCIO].", "Choose a different experience."),
    P("N14", "Small details, big difference", "See how one detail can make a difference!", "[PRODUTO] offers [CARACTERÍSTICA].", "Make your routine more [BENEFÍCIO]."),
    P("N15", "Your new favorite", "This could be your new favorite!", "Besides [DIFERENCIAL], [PRODUTO] offers [BENEFÍCIO].", "A choice that fits you."),
    P("N16", "Check this price", "Check out the price of [PRODUTO]!", "With [DIFERENCIAL] and [BENEFÍCIO], this option is worth a look.", "See today's price."),
    P("N17", "Smart buy", "Want to buy well without overspending?", "Meet [PRODUTO]. It brings together [CARACTERÍSTICA] and [BENEFÍCIO].", "A choice to weigh by value for money."),
    P("N18", "Quality on a budget", "Looking for quality at an affordable price?", "[PRODUTO] offers [DIFERENCIAL] and [BENEFÍCIO].", "See what it costs and pick yours."),
    P("N19", "Special offer", "Pay attention to this offer!", "[PRODUTO] comes with [DESCONTO REAL].", "And it also offers [BENEFÍCIO]."),
    P("N20", "Chance to save", "Want to save on [PRODUTO]?", "Check this option with [DIFERENCIAL] and [BENEFÍCIO].", "See the conditions available right now."),
    P("N21", "See it working", "No need to imagine, see it working!", "[PRODUTO] can [DEMONSTRAÇÃO REAL].", "Convenience you can see for yourself, thanks to [DIFERENCIAL]."),
    P("N22", "Notice the details", "Look at this finish!", "Every detail of [PRODUTO] highlights [CARACTERÍSTICA].", "That brings you [BENEFÍCIO]."),
    P("N23", "Real-world test", "Let's see [PRODUTO] in action!", "Notice how it [FUNÇÃO DEMONSTRADA].", "That's the feature that makes [ATIVIDADE] easier."),
    P("N24", "Transformation shown", "Look at how it was before, and see it now!", "With [PRODUTO], we got [RESULTADO REAL].", "A practical alternative for [ATIVIDADE]."),
    P("N25", "Build and durability", "Take a close look at how [PRODUTO] is built!", "With [MATERIAL] and [CARACTERÍSTICA COMPROVADA].", "It offers [BENEFÍCIO]."),
    P("N26", "Buyer reviews", "See what buyers highlight about [PRODUTO]:", "[ELOGIO REAL].", "With [DIFERENCIAL], it's easy to see the interest."),
    P("N27", "Well rated", "[PRODUTO] has [NOTA REAL] in the reviews!", "And look at the difference: [CARACTERÍSTICA].", "An option worth knowing."),
    P("N28", "Shoppers' choice", "More than [QUANTIDADE REAL] units sold!", "[PRODUTO] offers [DIFERENCIAL] and [BENEFÍCIO].", "Find out if it fits you."),
    P("N29", "Grounded recommendation", "If you're looking for [BENEFÍCIO], [PRODUTO] is worth knowing.", "The difference is in [CARACTERÍSTICA COMPROVADA].", "See how this fits into your routine."),
    P("N30", "Confidence in the choice", "Want to see the product before you decide?", "Check the finish, the functionality and [DIFERENCIAL] of [PRODUTO].", "Check the real reviews too."),
    P("N31", "The detail that surprises", "Know what stands out most about [PRODUTO]?", "This detail right here: [DIFERENCIAL].", "It lets you [BENEFÍCIO] in a practical way."),
    P("N32", "Hidden feature", "Did you already know about this feature?", "[PRODUTO] comes with [RECURSO].", "Ideal for [BENEFÍCIO] in your routine."),
    P("N33", "Three reasons to buy", "Three reasons to check out [PRODUTO]:", "[BENEFÍCIO 1], [BENEFÍCIO 2] and [BENEFÍCIO 3].", "All in a single choice."),
    P("N34", "Simple, yet surprising", "Looks simple, until you see what it does!", "[PRODUTO] lets you [FUNÇÃO] with [DIFERENCIAL].", "Want to try this convenience?"),
    P("N35", "How does it work?", "Want to know how this works?", "All you need to do is [INSTRUÇÃO SIMPLES] to use [PRODUTO].", "Enjoy [BENEFÍCIO]."),
    P("N36", "Last units", "Heads up! Only [ESTOQUE REAL] units of [PRODUTO] left.", "With [DIFERENCIAL] and [BENEFÍCIO], it's worth a look.", "Get yours while it's available."),
    P("N37", "Limited-time deal", "This offer ends [PRAZO REAL]!", "Enjoy [PRODUTO] with [BENEFÍCIO] for [PREÇO REAL].", "Don't let this opportunity pass."),
    P("N38", "Coupon available", "There's a coupon available for [PRODUTO]!", "Enjoy [DIFERENCIAL].", "Check the discount terms and see if you can save."),
    P("N39", "Special edition", "Look at this special edition of [PRODUTO]!", "With [DIFERENCIAL EXCLUSIVO].", "It offers [BENEFÍCIO]."),
    P("N40", "Available now", "Like [PRODUTO]?", "It's available on TikTok Shop!", "Enjoy [BENEFÍCIO] and check the current terms."),
    P("N41", "Chat between friends", "Guys, look at this!", "[PRODUTO] has [DIFERENCIAL].", "If you like convenience, see how it makes [ATIVIDADE] easier."),
    P("N42", "Find of the day", "Look at today's find!", "[PRODUTO] with [CARACTERÍSTICA], made for [BENEFÍCIO].", "An interesting option for anyone who wants convenience."),
    P("N43", "Relatable", "If you're also looking for [BENEFÍCIO], pay attention!", "[PRODUTO] has [DIFERENCIAL].", "It could make your routine easier."),
    P("N44", "Unboxing", "Look what comes in this box!", "We have [ITENS REAIS], plus [DIFERENCIAL].", "All designed for [BENEFÍCIO]."),
    P("N45", "Buying tip", "A tip for anyone looking for [TIPO DE PRODUTO]:", "Check out [DIFERENCIAL] on this model!", "It offers [BENEFÍCIO] and [CARACTERÍSTICA]."),
    P("N46", "The star", "Meet the new star of your routine!", "[PRODUTO]. [DIFERENCIAL].", "[BENEFÍCIO] and an experience designed for you."),
    P("N47", "Performance and energy", "More energy. More movement. More possibilities!", "[PRODUTO] combines [DIFERENCIAL] and [BENEFÍCIO].", "To keep up with your pace."),
    P("N48", "Sophistication and desire", "Sophistication you can feel in the details.", "[PRODUTO] brings together [MATERIAL] and [DIFERENCIAL].", "Discover [BENEFÍCIO] in a new experience."),
    P("N49", "A routine revolution", "A new way to enjoy [ATIVIDADE].", "Meet [PRODUTO], with [DIFERENCIAL] and [BENEFÍCIO].", "Give your day a new rhythm."),
    P("N50", "Maximum-impact commercial", "Look at this!", "Design, [DIFERENCIAL] and [BENEFÍCIO] in a single product.", "Meet [PRODUTO] and find out what it can offer.")
  ],
  ctas: {
    C01: "Get yours! Tap the shopping bag!", C02: "Like it? Tap the shopping bag now!", C03: "Want yours? Tap the shopping bag!", C04: "Grab the deal! Tap the shopping bag!", C05: "Order yours now, in the shopping bag!",
    C06: "Check the price by tapping the shopping bag!", C07: "Pick yours! Tap the shopping bag!", C08: "Take this opportunity! Tap the shopping bag!", C09: "Your next favorite is in the shopping bag!", C10: "Ready to get yours? Tap the shopping bag!",
    C11: "Check out this new arrival in the shopping bag!", C12: "Grab the discount! Tap the shopping bag!", C13: "Check the colors by tapping the shopping bag!", C14: "Pick your model in the shopping bag!", C15: "Transform your routine! Tap the shopping bag!",
    C16: "Don't let this deal pass! Tap the shopping bag!", C17: "Want to try it? Tap the shopping bag!", C18: "Check the coupon in the shopping bag!", C19: "Pick your size in the shopping bag!", C20: "Gift someone you love! Tap the shopping bag!",
    C21: "Treat yourself! Tap the shopping bag!", C22: "Grab it while it's available! Tap the shopping bag!", C23: "Bring this convenience home! Tap the shopping bag!", C24: "Like the details? Tap the shopping bag!", C25: "Make your choice! Tap the shopping bag!",
    C26: "Check the reviews in the shopping bag!", C27: "Your next order starts in the shopping bag!", C28: "Try this new arrival! Tap the shopping bag!", C29: "Check every detail in the shopping bag!", C30: "Like it? Choose, buy and get yours in the shopping bag!"
  },
  cta10: "Tap the shopping bag!",
  hooks10: ["Stop! You need to see this!", "Pause the video! This is different!", "Don't scroll past! Look at this!", "Hold on! This will grab your attention!", "Stop scrolling now! Look what I found!", "Hey, you! Look what I found today!", "Wait! Before you scroll, look at this!", "Wait! This one can't be missed!"],
  ident10: ["It's this [PRODUTO] right here!", "This [PRODUTO] deserves a look.", "Check out this [PRODUTO]!"],
  neutral: [
    { id: "N29", name: "Grounded recommendation (neutral)", aida: { attention: "If you're looking for convenience, [PRODUTO] is worth knowing.", interest: "Take a close look and see how it works.", desire: "See how this fits into your routine.", action: "" } },
    { id: "N15", name: "Your new favorite (neutral)", aida: { attention: "This could be your new favorite!", interest: "Take a close look at [PRODUTO] and check it out.", desire: "A choice that fits you.", action: "" } },
    { id: "N29", name: "Grounded recommendation (neutral B)", aida: { attention: "Look what I found on TikTok Shop!", interest: "[PRODUTO] deserves a closer look.", desire: "It's the kind of find that's worth checking out.", action: "" } }
  ],
  neutralExt: ["Notice the whole picture.", "You can picture it in your daily life.", "It's easy to fit into your routine.", "Worth a calm look.", "Take a look at the details.", "See how it looks in use.", "Check every angle and decide.", "It's the kind of choice you picture yourself using.", "Pay attention to every detail.", "Picture it as part of your week.", "You can tell the care that went into it.", "Think about how this could simplify your day.", "People who like convenience usually notice this.", "Look again and notice what catches your eye.", "It's simple to understand when you see it up close.", "Choosing gets easy when you check every part.", "Worth a second look before you decide.", "One more reason to check this one out.", "Take your time and draw your own conclusions."],
  factExt: [(x) => "Notice " + x + ".", (x) => "See " + x + ".", (x) => "And it has " + x + "."], benExt: [(x) => "That means " + x + ".", (x) => "The result is " + x + "."],
  policyRx: /\b(firearms?|guns?|ammunition|cigarettes?|vapes?|alcohol(ic)?|beer|wine|whisk(e)?y|vodka|controlled (substance|medication)|steroids?|sarms?|prescription (drug|medication))\b/i,
  badFactRx: /\$|%|\b(\d+\s?(g|kg|mg|ml|l|oz|lb|cm|mm|in|w|v|mah)|shipping|warranty|guarantee[d]?|free gift|coupon|discount|sale|original|official|best|no\.?\s?1|number one|award|approved|cure|weight loss)\b/i,
  openingRx: /^\s*(hi|hello|hey guys|good (morning|afternoon|evening)|today i('| a)m going to|i('| a)m going to show you)\b/i,
  claimRx: /\b(guaranteed|100%|results? guaranteed|best[- ]seller|lowest price|exclusive|viral|#1|number one|miracle|cure[sd]?)\b/i,
  forbiddenRefRx: /\b(cart|link in (the )?bio|link below)\b/i,
  wpm: [135, 175]
};

const ES = {
  code: "es", locale: "es-ES", ctaWord: "bolsa de compras", ctaWordRx: "bolsa de compras", charScale: 1.05,
  patterns: [
    P("N01", "Para todo", "¡Para todo y mira esto!", "[PRODUTO] combina [DIFERENCIAL] con [BENEFÍCIO].", "¡Imagina tener esta practicidad todos los días!"),
    P("N02", "Antes de comprar", "¡No compres otro [TIPO DE PRODUTO] antes de conocer este!", "Con [DIFERENCIAL], consigues [BENEFÍCIO].", "Míralo de cerca."),
    P("N03", "Descubrimiento sorprendente", "¡Mira lo que encontré en TikTok Shop!", "[PRODUTO] tiene [DIFERENCIAL] y facilita [ATIVIDADE].", "Es el tipo de hallazgo que vale la pena conocer."),
    P("N04", "Tienes que verlo", "¡Tienes que verlo funcionando!", "[PRODUTO] ofrece [BENEFÍCIO] con [CARACTERÍSTICA].", "Mucha más practicidad para tu rutina."),
    P("N05", "No pases de largo", "¡Oye, no pases de largo!", "Si buscas [BENEFÍCIO], mira [PRODUTO].", "La diferencia está en [CARACTERÍSTICA]."),
    P("N06", "Basta de complicaciones", "¿Cansado de [PROBLEMA]?", "¡Conoce [PRODUTO]! Creado para [FUNÇÃO].", "Te facilita la rutina y ofrece [BENEFÍCIO]."),
    P("N07", "Resuélvelo con inteligencia", "¿Sigues perdiendo tiempo con [PROBLEMA]?", "Mira esta solución: [PRODUTO] te permite [FUNÇÃO].", "Más practicidad para tu rutina."),
    P("N08", "Tu rutina merece más", "¿Por qué complicar lo que puede ser simple?", "Con [PRODUTO], puedes [BENEFÍCIO].", "Todo gracias a [DIFERENCIAL]."),
    P("N09", "Problema cotidiano", "¿Conoces ese problema tan molesto de [PROBLEMA]?", "[PRODUTO] fue creado para [FUNÇÃO].", "Más practicidad en tu día."),
    P("N10", "Hazlo diferente", "Si todavía haces [ATIVIDADE] así, ¡mira esta alternativa!", "[PRODUTO] ofrece [DIFERENCIAL].", "Prueba una nueva forma de facilitar tu rutina."),
    P("N11", "Imagina tener uno", "¡Imagina tener esto en tu rutina!", "[PRODUTO] reúne [CARACTERÍSTICA] y [BENEFÍCIO].", "Te mereces esta experiencia."),
    P("N12", "Te lo mereces", "¿Qué tal regalarte algo hoy?", "[PRODUTO] combina [DIFERENCIAL] con [BENEFÍCIO].", "Un detalle especial para disfrutar aún más tu día."),
    P("N13", "Sube tu nivel", "¡Sube el nivel de tu [ATIVIDADE]!", "Con [DIFERENCIAL], [PRODUTO] te da [BENEFÍCIO].", "Elige una experiencia diferente."),
    P("N14", "Pequeños detalles, gran diferencia", "¡Mira cómo un detalle puede marcar la diferencia!", "[PRODUTO] ofrece [CARACTERÍSTICA].", "Haz tu rutina más [BENEFÍCIO]."),
    P("N15", "Tu nuevo favorito", "¡Este puede ser tu nuevo favorito!", "Además de [DIFERENCIAL], [PRODUTO] ofrece [BENEFÍCIO].", "Una elección que va contigo."),
    P("N16", "Mira este precio", "¡Mira el precio de [PRODUTO]!", "Con [DIFERENCIAL] y [BENEFÍCIO], vale la pena conocer esta opción.", "Consulta el valor de hoy."),
    P("N17", "Compra inteligente", "¿Quieres comprar bien sin gastar de más?", "Conoce [PRODUTO]. Reúne [CARACTERÍSTICA] y [BENEFÍCIO].", "Una elección para evaluar por su relación calidad-precio."),
    P("N18", "Calidad que cabe en tu presupuesto", "¿Buscas calidad a un precio accesible?", "[PRODUTO] ofrece [DIFERENCIAL] y [BENEFÍCIO].", "Consulta cuánto cuesta y elige el tuyo."),
    P("N19", "Oferta especial", "¡Atención a esta oferta!", "[PRODUTO] tiene [DESCONTO REAL].", "Y además ofrece [BENEFÍCIO]."),
    P("N20", "Oportunidad de ahorrar", "¿Quieres ahorrar en [PRODUTO]?", "Mira esta opción con [DIFERENCIAL] y [BENEFÍCIO].", "Consulta las condiciones disponibles ahora."),
    P("N21", "Míralo funcionando", "¡No hace falta imaginar, míralo funcionando!", "[PRODUTO] logra [DEMONSTRAÇÃO REAL].", "Practicidad que puedes comprobar, gracias a [DIFERENCIAL]."),
    P("N22", "Fíjate en los detalles", "¡Fíjate en este acabado!", "Cada detalle de [PRODUTO] destaca [CARACTERÍSTICA].", "Eso te da [BENEFÍCIO]."),
    P("N23", "Pruébalo en la práctica", "¡Vamos a ver [PRODUTO] en acción!", "Fíjate cómo [FUNÇÃO DEMONSTRADA].", "Esa es la característica que facilita [ATIVIDADE]."),
    P("N24", "Transformación demostrada", "¡Mira cómo estaba antes y compáralo con ahora!", "Con [PRODUTO], conseguimos [RESULTADO REAL].", "Una alternativa práctica para [ATIVIDADE]."),
    P("N25", "Resistencia y construcción", "¡Mira de cerca cómo está construido [PRODUTO]!", "Con [MATERIAL] y [CARACTERÍSTICA COMPROVADA].", "Ofrece [BENEFÍCIO]."),
    P("N26", "Opiniones de compradores", "Mira lo que destacan los compradores de [PRODUTO]:", "[ELOGIO REAL].", "Con [DIFERENCIAL], es fácil entender el interés."),
    P("N27", "Bien valorado", "¡[PRODUTO] tiene [NOTA REAL] en las valoraciones!", "Y mira la diferencia: [CARACTERÍSTICA].", "Una opción que vale la pena conocer."),
    P("N28", "Elección de los compradores", "¡Más de [QUANTIDADE REAL] unidades vendidas!", "[PRODUTO] ofrece [DIFERENCIAL] y [BENEFÍCIO].", "Descubre si va contigo."),
    P("N29", "Recomendación fundamentada", "Si buscas [BENEFÍCIO], vale la pena conocer [PRODUTO].", "La diferencia está en [CARACTERÍSTICA COMPROVADA].", "Mira cómo encaja en tu rutina."),
    P("N30", "Confianza en la elección", "¿Quieres conocer el producto antes de decidir?", "Mira el acabado, la funcionalidad y [DIFERENCIAL] de [PRODUTO].", "Consulta también las opiniones reales."),
    P("N31", "El detalle que sorprende", "¿Sabes qué es lo que más llama la atención de [PRODUTO]?", "Este detalle de aquí: [DIFERENCIAL].", "Te permite [BENEFÍCIO] de forma práctica."),
    P("N32", "Función escondida", "¿Ya conocías esta función?", "[PRODUTO] cuenta con [RECURSO].", "Ideal para [BENEFÍCIO] en tu rutina."),
    P("N33", "Tres motivos para comprar", "Tres motivos para conocer [PRODUTO]:", "[BENEFÍCIO 1], [BENEFÍCIO 2] y [BENEFÍCIO 3].", "Todo en una sola elección."),
    P("N34", "Parece simple, pero sorprende", "¡Parece simple, hasta que ves lo que hace!", "[PRODUTO] permite [FUNÇÃO] con [DIFERENCIAL].", "¿Quieres probar esta practicidad?"),
    P("N35", "¿Cómo funciona?", "¿Quieres saber cómo funciona?", "Solo tienes que [INSTRUÇÃO SIMPLES] para usar [PRODUTO].", "Disfruta de [BENEFÍCIO]."),
    P("N36", "Últimas unidades", "¡Atención! Quedan [ESTOQUE REAL] unidades de [PRODUTO].", "Con [DIFERENCIAL] y [BENEFÍCIO], vale la pena echar un vistazo.", "Consigue el tuyo mientras haya."),
    P("N37", "Promoción con plazo", "¡Esta oferta termina [PRAZO REAL]!", "Aprovecha [PRODUTO] con [BENEFÍCIO] por [PREÇO REAL].", "No dejes pasar esta oportunidad."),
    P("N38", "Cupón disponible", "¡Hay un cupón disponible para [PRODUTO]!", "Aprovecha [DIFERENCIAL].", "Consulta las condiciones del descuento y mira si puedes ahorrar."),
    P("N39", "Edición especial", "¡Mira esta edición especial de [PRODUTO]!", "Con [DIFERENCIAL EXCLUSIVO].", "Ofrece [BENEFÍCIO]."),
    P("N40", "Disponible ahora", "¿Te gustó [PRODUTO]?", "¡Está disponible en TikTok Shop!", "Disfruta de [BENEFÍCIO] y consulta las condiciones actuales."),
    P("N41", "Charla entre amigos", "¡Chicos, miren esto!", "[PRODUTO] tiene [DIFERENCIAL].", "Si te gusta la practicidad, mira cómo facilita [ATIVIDADE]."),
    P("N42", "Hallazgo del día", "¡Mira el hallazgo de hoy!", "[PRODUTO] con [CARACTERÍSTICA], pensado para [BENEFÍCIO].", "Una opción interesante para quien busca practicidad."),
    P("N43", "Identificación", "Si tú también buscas [BENEFÍCIO], ¡presta atención!", "[PRODUTO] tiene [DIFERENCIAL].", "Puede facilitar tu rutina."),
    P("N44", "Desempaquetado", "¡Mira lo que trae esta caja!", "Tenemos [ITENS REAIS], además de [DIFERENCIAL].", "Todo pensado para [BENEFÍCIO]."),
    P("N45", "Consejo de compra", "Un consejo para quien busca [TIPO DE PRODUTO]:", "¡Mira [DIFERENCIAL] de este modelo!", "Ofrece [BENEFÍCIO] y [CARACTERÍSTICA]."),
    P("N46", "El protagonista", "¡Conoce al nuevo protagonista de tu rutina!", "[PRODUTO]. [DIFERENCIAL].", "[BENEFÍCIO] y una experiencia pensada para ti."),
    P("N47", "Rendimiento y energía", "Más energía. Más movimiento. ¡Más posibilidades!", "[PRODUTO] combina [DIFERENCIAL] y [BENEFÍCIO].", "Para acompañar tu ritmo."),
    P("N48", "Sofisticación y deseo", "Sofisticación que se nota en los detalles.", "[PRODUTO] reúne [MATERIAL] y [DIFERENCIAL].", "Descubre [BENEFÍCIO] en una nueva experiencia."),
    P("N49", "Revolución en tu rutina", "Una nueva forma de disfrutar [ATIVIDADE].", "Conoce [PRODUTO], con [DIFERENCIAL] y [BENEFÍCIO].", "Dale un nuevo ritmo a tu día."),
    P("N50", "Comercial de máximo impacto", "¡Mira esto!", "Diseño, [DIFERENCIAL] y [BENEFÍCIO] en un solo producto.", "Conoce [PRODUTO] y descubre lo que puede ofrecerte.")
  ],
  ctas: {
    C01: "¡Consigue el tuyo! ¡Toca la bolsa de compras!", C02: "¿Te gustó? ¡Toca la bolsa de compras ahora!", C03: "¿Quieres el tuyo? ¡Toca la bolsa de compras!", C04: "¡Aprovecha la oferta! ¡Toca la bolsa de compras!", C05: "¡Pide el tuyo ahora, en la bolsa de compras!",
    C06: "¡Consulta el precio tocando la bolsa de compras!", C07: "¡Elige el tuyo! ¡Toca la bolsa de compras!", C08: "¡Aprovecha esta oportunidad! ¡Toca la bolsa de compras!", C09: "¡Tu próximo favorito está en la bolsa de compras!", C10: "¿Vamos a por el tuyo? ¡Toca la bolsa de compras!",
    C11: "¡Mira esta novedad en la bolsa de compras!", C12: "¡Aprovecha el descuento! ¡Toca la bolsa de compras!", C13: "¡Consulta los colores tocando la bolsa de compras!", C14: "¡Elige tu modelo en la bolsa de compras!", C15: "¡Transforma tu rutina! ¡Toca la bolsa de compras!",
    C16: "¡No dejes pasar esta oferta! ¡Toca la bolsa de compras!", C17: "¿Quieres probarlo? ¡Toca la bolsa de compras!", C18: "¡Consulta el cupón en la bolsa de compras!", C19: "¡Elige tu talla en la bolsa de compras!", C20: "¡Regala a quien quieres! ¡Toca la bolsa de compras!",
    C21: "¡Date este regalo! ¡Toca la bolsa de compras!", C22: "¡Aprovecha mientras esté disponible! ¡Toca la bolsa de compras!", C23: "¡Lleva esta practicidad a casa! ¡Toca la bolsa de compras!", C24: "¿Te gustaron los detalles? ¡Toca la bolsa de compras!", C25: "¡Haz tu elección! ¡Toca la bolsa de compras!",
    C26: "¡Consulta las opiniones en la bolsa de compras!", C27: "¡Tu próximo pedido empieza en la bolsa de compras!", C28: "¡Prueba esta novedad! ¡Toca la bolsa de compras!", C29: "¡Consulta todos los detalles en la bolsa de compras!", C30: "¿Te gustó? ¡Elige, compra y consigue el tuyo en la bolsa de compras!"
  },
  cta10: "¡Toca la bolsa de compras!",
  hooks10: ["¡Para! ¡Tienes que ver esto!", "¡Pausa el video! ¡Esto es diferente!", "¡No pases de largo! ¡Mira esto!", "¡Espera! ¡Esto va a llamar tu atención!", "¡Deja de deslizar ya! ¡Mira lo que encontré!", "¡Oye, tú! ¡Mira lo que encontré hoy!", "¡Un momento! ¡Antes de seguir, mira esto!", "¡Espera! ¡Esto no te lo puedes perder!"],
  ident10: ["¡Es este, [PRODUTO]!", "[PRODUTO] merece tu atención.", "¡Fíjate en [PRODUTO]!"],
  neutral: [
    { id: "N29", name: "Recomendación fundamentada (neutra)", aida: { attention: "Si buscas practicidad, vale la pena conocer [PRODUTO].", interest: "Míralo de cerca y descubre cómo funciona.", desire: "Mira cómo encaja en tu rutina.", action: "" } },
    { id: "N15", name: "Tu nuevo favorito (neutra)", aida: { attention: "¡Este puede ser tu nuevo favorito!", interest: "Mira [PRODUTO] de cerca y compruébalo.", desire: "Una elección que va contigo.", action: "" } },
    { id: "N29", name: "Recomendación fundamentada (neutra B)", aida: { attention: "¡Mira lo que encontré en TikTok Shop!", interest: "[PRODUTO] merece una mirada de cerca.", desire: "Es el tipo de hallazgo que vale la pena conocer.", action: "" } }
  ],
  neutralExt: ["Fíjate en el conjunto completo.", "Puedes imaginarlo en tu día a día.", "Es fácil de encajar en tu rutina.", "Vale la pena mirarlo con calma.", "Aprovecha y echa un vistazo a los detalles.", "Mira cómo se ve en uso.", "Revisa cada ángulo y decide.", "Es el tipo de elección que uno se imagina usando.", "Presta atención a cada detalle.", "Imagínalo como parte de tu semana.", "Se nota el cuidado en la imagen.", "Piensa en cómo esto puede simplificar tu día.", "A quien le gusta la practicidad suele fijarse en esto.", "Vuelve a mirar y fíjate en lo que más te llama la atención.", "Es sencillo de entender cuando lo ves de cerca.", "Elegir es fácil cuando revisas cada parte.", "Vale la pena una segunda mirada antes de decidir.", "Un motivo más para conocer este.", "Míralo con calma y saca tus propias conclusiones."],
  factExt: [(x) => "Fíjate en " + x + ".", (x) => "Mira " + x + ".", (x) => "Y tiene " + x + "."], benExt: [(x) => "Eso significa " + x + ".", (x) => "El resultado es " + x + "."],
  policyRx: /\b(armas? de fuego|munici[oó]n|cigarrillos?|vapeadores?|vapes?|bebidas? alcoh[oó]licas?|cerveza|vino|whisky|vodka|medicamentos? controlados?|anabolizantes?|esteroides?|sarms?|receta m[eé]dica)\b/i,
  badFactRx: /\$|€|%|\b(\d+\s?(g|kg|mg|ml|l|cm|mm|w|v|mah)|env[ií]o|garant[ií]a|regalo|cup[oó]n|descuento|promoci[oó]n|original|oficial|mejor|n[ºo]\s?1|premiado|aprobado|cura|adelgaz|garantizado)\b/i,
  openingRx: /^\s*(hola|buenos d[ií]as|buenas tardes|buenas noches|hoy (voy|te voy) a|voy a mostrarte)\b/i,
  claimRx: /\b(garantizad[oa]s?|100%|resultado garantizado|m[aá]s vendido|menor precio|precio m[aá]s bajo|exclusiv[oa]s?|viral|n[ºo]\s?1|milagro(so)?|cura)\b/i,
  forbiddenRefRx: /\b(carrito|enlace (en la bio|abajo)|link (en la bio|abajo))\b/i,
  wpm: [145, 185]
};

const PACKS = { en: EN, es: ES };
const API = { packs: PACKS, get: (l) => PACKS[String(l || "").toLowerCase().slice(0, 2)] || null, supported: ["pt", "en", "es"] };
if (typeof module !== "undefined" && module.exports) module.exports = API; else if (typeof self !== "undefined") self.NX_AIDA_I18N = API;
})();
