/* NEXORA — registro versionado AIDA TikTok Shop BR (importado de NEXORA_AI_Biblioteca_AIDA_TikTok_Shop.json v1.0.0: 50 padrões N01–N50, 30 CTAs C01–C30, 10 vozes, 12 formatos, perfis 10/15/20/30 s, caption, áudio, restrições). Dados puros; não editar à mão sem revalidar (test-hidden-aida.js). */
(function () { /* escopo isolado: sem const/let globais — recarregar via <script> (?v=...) não redeclara LIB/CTA/etc. */
"use strict";
const LIB = {
 "schema_version": "1.0.0",
 "profile": "tiktok_shop_br",
 "locale": "pt-BR",
 "patterns": [
  {
   "id": "N01",
   "name": "Pare tudo",
   "category": "Ganchos explosivos",
   "aida": {
    "attention": "Para tudo e olha isso!",
    "interest": "O [PRODUTO] combina [DIFERENCIAL] com [BENEFÍCIO].",
    "desire": "Imagina ter essa praticidade todos os dias!",
    "action": "Quer o seu? Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N02",
   "name": "Antes de comprar",
   "category": "Ganchos explosivos",
   "aida": {
    "attention": "Não compre outro [TIPO DE PRODUTO] antes de conhecer esse!",
    "interest": "Com [DIFERENCIAL], você ganha [BENEFÍCIO].",
    "desire": "Confira de perto.",
    "action": "Garanta o seu. Clique na sacolinha!"
   },
   "variables": [
    "TIPO DE PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N03",
   "name": "Descoberta surpreendente",
   "category": "Ganchos explosivos",
   "aida": {
    "attention": "Olha o que eu encontrei no TikTok Shop!",
    "interest": "Esse [PRODUTO] tem [DIFERENCIAL] e facilita [ATIVIDADE].",
    "desire": "É o tipo de descoberta que vale conferir.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "ATIVIDADE"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "discovery_context"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N04",
   "name": "Você precisa ver",
   "category": "Ganchos explosivos",
   "aida": {
    "attention": "Você precisa ver isso funcionando!",
    "interest": "O [PRODUTO] entrega [BENEFÍCIO] com [CARACTERÍSTICA].",
    "desire": "Muito mais praticidade para sua rotina.",
    "action": "Gostou? Clique na sacolinha e peça o seu!"
   },
   "variables": [
    "PRODUTO",
    "BENEFÍCIO",
    "CARACTERÍSTICA"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "demo_asset"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N05",
   "name": "Não passe direto",
   "category": "Ganchos explosivos",
   "aida": {
    "attention": "Ei, não passa direto!",
    "interest": "Se você procura [BENEFÍCIO], olha esse [PRODUTO].",
    "desire": "O diferencial está em [CARACTERÍSTICA].",
    "action": "Quer experimentar? Clique na sacolinha!"
   },
   "variables": [
    "BENEFÍCIO",
    "PRODUTO",
    "CARACTERÍSTICA"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N06",
   "name": "Chega de complicação",
   "category": "Problema e solução",
   "aida": {
    "attention": "Cansou de [PROBLEMA]?",
    "interest": "Conheça o [PRODUTO]! Desenvolvido para [FUNÇÃO].",
    "desire": "Ele facilita sua rotina e oferece [BENEFÍCIO].",
    "action": "Simplifique seu dia. Clique na sacolinha!"
   },
   "variables": [
    "PROBLEMA",
    "PRODUTO",
    "FUNÇÃO",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N07",
   "name": "Resolva de maneira inteligente",
   "category": "Problema e solução",
   "aida": {
    "attention": "Ainda perde tempo com [PROBLEMA]?",
    "interest": "Olha essa solução: o [PRODUTO] permite [FUNÇÃO].",
    "desire": "Mais praticidade para sua rotina.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PROBLEMA",
    "PRODUTO",
    "FUNÇÃO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N08",
   "name": "Sua rotina merece mais",
   "category": "Problema e solução",
   "aida": {
    "attention": "Por que complicar o que pode ser simples?",
    "interest": "Com o [PRODUTO], você consegue [BENEFÍCIO].",
    "desire": "Tudo graças a [DIFERENCIAL].",
    "action": "Transforme sua rotina. Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "BENEFÍCIO",
    "DIFERENCIAL"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N09",
   "name": "Problema cotidiano",
   "category": "Problema e solução",
   "aida": {
    "attention": "Sabe aquele problema chato de [PROBLEMA]?",
    "interest": "Esse [PRODUTO] foi desenvolvido para [FUNÇÃO].",
    "desire": "Mais praticidade no seu dia.",
    "action": "Garanta o seu clicando na sacolinha!"
   },
   "variables": [
    "PROBLEMA",
    "PRODUTO",
    "FUNÇÃO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N10",
   "name": "Faça diferente",
   "category": "Problema e solução",
   "aida": {
    "attention": "Se você ainda faz [ATIVIDADE] desse jeito, olha essa alternativa!",
    "interest": "O [PRODUTO] oferece [DIFERENCIAL].",
    "desire": "Experimente uma nova maneira de facilitar sua rotina.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "ATIVIDADE",
    "PRODUTO",
    "DIFERENCIAL"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "demo_asset"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N11",
   "name": "Imagine ter um desses",
   "category": "Desejo e estilo de vida",
   "aida": {
    "attention": "Imagina ter isso na sua rotina!",
    "interest": "O [PRODUTO] reúne [CARACTERÍSTICA] e [BENEFÍCIO].",
    "desire": "Você merece essa experiência.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "CARACTERÍSTICA",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N12",
   "name": "Você merece",
   "category": "Desejo e estilo de vida",
   "aida": {
    "attention": "Que tal se presentear hoje?",
    "interest": "Esse [PRODUTO] combina [DIFERENCIAL] com [BENEFÍCIO].",
    "desire": "Um detalhe especial para aproveitar ainda mais seu dia.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N13",
   "name": "Eleve seu padrão",
   "category": "Desejo e estilo de vida",
   "aida": {
    "attention": "Eleve o nível da sua [ATIVIDADE]!",
    "interest": "Com [DIFERENCIAL], o [PRODUTO] proporciona [BENEFÍCIO].",
    "desire": "Escolha uma experiência diferente.",
    "action": "Garanta o seu clicando na sacolinha!"
   },
   "variables": [
    "ATIVIDADE",
    "DIFERENCIAL",
    "PRODUTO",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N14",
   "name": "Pequenos detalhes, grandes diferenças",
   "category": "Desejo e estilo de vida",
   "aida": {
    "attention": "Olha como um detalhe pode fazer diferença!",
    "interest": "O [PRODUTO] oferece [CARACTERÍSTICA].",
    "desire": "Deixe sua rotina mais [BENEFÍCIO].",
    "action": "Experimente essa novidade. Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "CARACTERÍSTICA",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N15",
   "name": "Seu novo favorito",
   "category": "Desejo e estilo de vida",
   "aida": {
    "attention": "Esse pode ser seu novo favorito!",
    "interest": "Além de [DIFERENCIAL], o [PRODUTO] oferece [BENEFÍCIO].",
    "desire": "Uma escolha que combina com você.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "DIFERENCIAL",
    "PRODUTO",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N16",
   "name": "Olha esse preço",
   "category": "Preço e custo-benefício",
   "aida": {
    "attention": "Olha o preço desse [PRODUTO]!",
    "interest": "Com [DIFERENCIAL] e [BENEFÍCIO], vale conhecer essa opção.",
    "desire": "Confira o valor de hoje.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "current_price"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N17",
   "name": "Compra inteligente",
   "category": "Preço e custo-benefício",
   "aida": {
    "attention": "Quer comprar bem sem gastar à toa?",
    "interest": "Conheça o [PRODUTO]. Ele reúne [CARACTERÍSTICA] e [BENEFÍCIO].",
    "desire": "Uma escolha para avaliar pelo custo-benefício.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "CARACTERÍSTICA",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "value_evidence"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N18",
   "name": "Qualidade que cabe no orçamento",
   "category": "Preço e custo-benefício",
   "aida": {
    "attention": "Procurando qualidade com preço acessível?",
    "interest": "Esse [PRODUTO] oferece [DIFERENCIAL] e [BENEFÍCIO].",
    "desire": "Confira quanto custa e escolha o seu.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "value_evidence"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N19",
   "name": "Oferta especial",
   "category": "Preço e custo-benefício",
   "aida": {
    "attention": "Atenção nessa oferta!",
    "interest": "O [PRODUTO] está com [DESCONTO REAL].",
    "desire": "E ainda oferece [BENEFÍCIO].",
    "action": "Aproveite enquanto disponível. Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DESCONTO REAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "discount_active"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N20",
   "name": "Oportunidade de economizar",
   "category": "Preço e custo-benefício",
   "aida": {
    "attention": "Quer economizar na compra do seu [PRODUTO]?",
    "interest": "Confira essa opção com [DIFERENCIAL] e [BENEFÍCIO].",
    "desire": "Veja as condições disponíveis agora.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "value_evidence"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N21",
   "name": "Veja funcionando",
   "category": "Demonstração e prova visual",
   "aida": {
    "attention": "Não precisa imaginar, olha funcionando!",
    "interest": "O [PRODUTO] consegue [DEMONSTRAÇÃO REAL].",
    "desire": "Praticidade que você pode conferir, graças a [DIFERENCIAL].",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DEMONSTRAÇÃO REAL",
    "DIFERENCIAL"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "demo_asset"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N22",
   "name": "Repare nos detalhes",
   "category": "Demonstração e prova visual",
   "aida": {
    "attention": "Presta atenção nesse acabamento!",
    "interest": "Cada detalhe do [PRODUTO] destaca [CARACTERÍSTICA].",
    "desire": "Isso proporciona [BENEFÍCIO].",
    "action": "Gostou do que viu? Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "CARACTERÍSTICA",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "detail_asset"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N23",
   "name": "Teste na prática",
   "category": "Demonstração e prova visual",
   "aida": {
    "attention": "Vamos ver esse [PRODUTO] em ação!",
    "interest": "Repara como ele [FUNÇÃO DEMONSTRADA].",
    "desire": "É esse diferencial que facilita [ATIVIDADE].",
    "action": "Quer o seu? Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "FUNÇÃO DEMONSTRADA",
    "ATIVIDADE"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "demo_asset"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N24",
   "name": "Transformação demonstrada",
   "category": "Demonstração e prova visual",
   "aida": {
    "attention": "Olha como estava antes e veja agora!",
    "interest": "Com o [PRODUTO], conseguimos [RESULTADO REAL].",
    "desire": "Uma alternativa prática para [ATIVIDADE].",
    "action": "Confira na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "RESULTADO REAL",
    "ATIVIDADE"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "verified_before_after",
    "category_permission"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N25",
   "name": "Resistência e construção",
   "category": "Demonstração e prova visual",
   "aida": {
    "attention": "Olha de perto a construção desse [PRODUTO]!",
    "interest": "Com [MATERIAL] e [CARACTERÍSTICA COMPROVADA].",
    "desire": "Ele oferece [BENEFÍCIO].",
    "action": "Escolha o seu clicando na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "MATERIAL",
    "CARACTERÍSTICA COMPROVADA",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "material_evidence",
    "demo_or_spec"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N26",
   "name": "Avaliações de compradores",
   "category": "Prova social e confiança",
   "aida": {
    "attention": "Olha o que os compradores destacam nesse [PRODUTO]:",
    "interest": "[ELOGIO REAL].",
    "desire": "Com [DIFERENCIAL], fica fácil entender o interesse.",
    "action": "Confira as avaliações clicando na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "ELOGIO REAL",
    "DIFERENCIAL"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "review_evidence"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N27",
   "name": "Bem avaliado",
   "category": "Prova social e confiança",
   "aida": {
    "attention": "Esse [PRODUTO] tem [NOTA REAL] nas avaliações!",
    "interest": "E olha o diferencial: [CARACTERÍSTICA].",
    "desire": "Uma opção que vale conhecer.",
    "action": "Confira os detalhes na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "NOTA REAL",
    "CARACTERÍSTICA"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "rating_evidence"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N28",
   "name": "Escolha dos consumidores",
   "category": "Prova social e confiança",
   "aida": {
    "attention": "Mais de [QUANTIDADE REAL] unidades vendidas!",
    "interest": "O [PRODUTO] oferece [DIFERENCIAL] e [BENEFÍCIO].",
    "desire": "Descubra se ele combina com você.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "QUANTIDADE REAL",
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "sales_count_evidence"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N29",
   "name": "Recomendação fundamentada",
   "category": "Prova social e confiança",
   "aida": {
    "attention": "Se você procura [BENEFÍCIO], vale conhecer esse [PRODUTO].",
    "interest": "O diferencial está em [CARACTERÍSTICA COMPROVADA].",
    "desire": "Veja como isso se encaixa na sua rotina.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "BENEFÍCIO",
    "PRODUTO",
    "CARACTERÍSTICA COMPROVADA"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N15",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N30",
   "name": "Confiança na escolha",
   "category": "Prova social e confiança",
   "aida": {
    "attention": "Quer conhecer o produto antes de decidir?",
    "interest": "Olha o acabamento, a funcionalidade e [DIFERENCIAL] do [PRODUTO].",
    "desire": "Confira também as avaliações reais.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "DIFERENCIAL",
    "PRODUTO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "review_evidence"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N31",
   "name": "O detalhe que surpreende",
   "category": "Curiosidade e descoberta",
   "aida": {
    "attention": "Sabe o que mais chama atenção nesse [PRODUTO]?",
    "interest": "Esse detalhe aqui: [DIFERENCIAL].",
    "desire": "Ele permite [BENEFÍCIO] de maneira prática.",
    "action": "Descubra mais clicando na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N32",
   "name": "Descoberta escondida",
   "category": "Curiosidade e descoberta",
   "aida": {
    "attention": "Você já conhecia essa funcionalidade?",
    "interest": "O [PRODUTO] conta com [RECURSO].",
    "desire": "Ideal para [BENEFÍCIO] na sua rotina.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "RECURSO",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N33",
   "name": "Três motivos para comprar",
   "category": "Curiosidade e descoberta",
   "aida": {
    "attention": "Três motivos para conhecer esse [PRODUTO]:",
    "interest": "[BENEFÍCIO 1], [BENEFÍCIO 2] e [BENEFÍCIO 3].",
    "desire": "Tudo em uma única escolha.",
    "action": "Garanta o seu na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "BENEFÍCIO 1",
    "BENEFÍCIO 2",
    "BENEFÍCIO 3"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "three_distinct_benefits"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N34",
   "name": "Parece simples, mas surpreende",
   "category": "Curiosidade e descoberta",
   "aida": {
    "attention": "Parece simples, até você ver o que ele faz!",
    "interest": "O [PRODUTO] permite [FUNÇÃO] com [DIFERENCIAL].",
    "desire": "Quer experimentar essa praticidade?",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "FUNÇÃO",
    "DIFERENCIAL"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "demo_asset"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N35",
   "name": "Como funciona?",
   "category": "Curiosidade e descoberta",
   "aida": {
    "attention": "Quer saber como isso funciona?",
    "interest": "Basta [INSTRUÇÃO SIMPLES] para usar o [PRODUTO].",
    "desire": "Aproveite [BENEFÍCIO].",
    "action": "Confira na sacolinha!"
   },
   "variables": [
    "INSTRUÇÃO SIMPLES",
    "PRODUTO",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "verified_instructions"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N36",
   "name": "Últimas unidades",
   "category": "Urgência verdadeira",
   "aida": {
    "attention": "Atenção! Restam [ESTOQUE REAL] unidades desse [PRODUTO].",
    "interest": "Com [DIFERENCIAL] e [BENEFÍCIO], vale conferir.",
    "desire": "Garanta o seu enquanto disponível.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "ESTOQUE REAL",
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "stock_fresh"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N37",
   "name": "Promoção com prazo",
   "category": "Urgência verdadeira",
   "aida": {
    "attention": "Essa oferta termina [PRAZO REAL]!",
    "interest": "Aproveite o [PRODUTO] com [BENEFÍCIO] por [PREÇO REAL].",
    "desire": "Não deixe passar essa oportunidade.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRAZO REAL",
    "PRODUTO",
    "BENEFÍCIO",
    "PREÇO REAL"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "promotion_active",
    "price_fresh",
    "deadline_fresh"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N38",
   "name": "Cupom disponível",
   "category": "Urgência verdadeira",
   "aida": {
    "attention": "Tem cupom disponível para esse [PRODUTO]!",
    "interest": "Aproveite [DIFERENCIAL].",
    "desire": "Confira as condições do desconto e veja se pode economizar.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "coupon_active",
    "coupon_terms"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N39",
   "name": "Edição especial",
   "category": "Urgência verdadeira",
   "aida": {
    "attention": "Olha essa edição especial do [PRODUTO]!",
    "interest": "Com [DIFERENCIAL EXCLUSIVO].",
    "desire": "Ela oferece [BENEFÍCIO].",
    "action": "Escolha sua versão favorita clicando na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL EXCLUSIVO",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "edition_evidence"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N40",
   "name": "Disponível agora",
   "category": "Urgência verdadeira",
   "aida": {
    "attention": "Gostou desse [PRODUTO]?",
    "interest": "Ele está disponível no TikTok Shop!",
    "desire": "Aproveite [BENEFÍCIO] e confira as condições atuais.",
    "action": "Garanta o seu clicando na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "availability_fresh"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N41",
   "name": "Conversa entre amigos",
   "category": "UGC e linguagem natural",
   "aida": {
    "attention": "Gente, olha isso aqui!",
    "interest": "Esse [PRODUTO] tem [DIFERENCIAL].",
    "desire": "Se você gosta de praticidade, veja como facilita [ATIVIDADE].",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "ATIVIDADE"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N42",
   "name": "Descoberta do dia",
   "category": "UGC e linguagem natural",
   "aida": {
    "attention": "Olha essa descoberta de hoje!",
    "interest": "Um [PRODUTO] com [CARACTERÍSTICA], pensado para [BENEFÍCIO].",
    "desire": "Uma opção interessante para quem busca praticidade.",
    "action": "Confira na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "CARACTERÍSTICA",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "discovery_context"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N43",
   "name": "Identificação com o consumidor",
   "category": "UGC e linguagem natural",
   "aida": {
    "attention": "Se você também procura [BENEFÍCIO], presta atenção!",
    "interest": "Esse [PRODUTO] tem [DIFERENCIAL].",
    "desire": "Pode facilitar sua rotina.",
    "action": "Quer conhecer? Clique na sacolinha!"
   },
   "variables": [
    "BENEFÍCIO",
    "PRODUTO",
    "DIFERENCIAL"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N44",
   "name": "Desembalando o produto",
   "category": "UGC e linguagem natural",
   "aida": {
    "attention": "Olha o que vem nessa embalagem!",
    "interest": "Temos [ITENS REAIS], além de [DIFERENCIAL].",
    "desire": "Tudo pensado para [BENEFÍCIO].",
    "action": "Gostou do conjunto? Clique na sacolinha!"
   },
   "variables": [
    "ITENS REAIS",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support",
    "unboxing_asset",
    "package_contents"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N45",
   "name": "Dica de compra",
   "category": "UGC e linguagem natural",
   "aida": {
    "attention": "Uma dica para quem procura [TIPO DE PRODUTO]:",
    "interest": "Confira [DIFERENCIAL] desse modelo!",
    "desire": "Ele oferece [BENEFÍCIO] e [CARACTERÍSTICA].",
    "action": "Veja todos os detalhes na sacolinha!"
   },
   "variables": [
    "TIPO DE PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO",
    "CARACTERÍSTICA"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N46",
   "name": "O protagonista",
   "category": "Cinematográfico premium",
   "aida": {
    "attention": "Conheça o novo protagonista da sua rotina!",
    "interest": "[PRODUTO]. [DIFERENCIAL].",
    "desire": "[BENEFÍCIO] e uma experiência pensada para você.",
    "action": "Garanta o seu. Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N47",
   "name": "Performance e energia",
   "category": "Cinematográfico premium",
   "aida": {
    "attention": "Mais energia. Mais movimento. Mais possibilidades!",
    "interest": "O [PRODUTO] combina [DIFERENCIAL] e [BENEFÍCIO].",
    "desire": "Para acompanhar seu ritmo.",
    "action": "Escolha o seu. Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N48",
   "name": "Sofisticação e desejo",
   "category": "Cinematográfico premium",
   "aida": {
    "attention": "Sofisticação que se percebe nos detalhes.",
    "interest": "O [PRODUTO] reúne [MATERIAL] e [DIFERENCIAL].",
    "desire": "Descubra [BENEFÍCIO] em uma nova experiência.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "PRODUTO",
    "MATERIAL",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N49",
   "name": "Revolução na rotina",
   "category": "Cinematográfico premium",
   "aida": {
    "attention": "Uma nova maneira de aproveitar [ATIVIDADE].",
    "interest": "Conheça o [PRODUTO], com [DIFERENCIAL] e [BENEFÍCIO].",
    "desire": "Dê um novo ritmo ao seu dia.",
    "action": "Clique na sacolinha!"
   },
   "variables": [
    "ATIVIDADE",
    "PRODUTO",
    "DIFERENCIAL",
    "BENEFÍCIO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  },
  {
   "id": "N50",
   "name": "Comercial de impacto máximo",
   "category": "Cinematográfico premium",
   "aida": {
    "attention": "Olha isso!",
    "interest": "Design, [DIFERENCIAL] e [BENEFÍCIO] em um só produto.",
    "desire": "Conheça o [PRODUTO] e descubra o que ele pode oferecer.",
    "action": "Gostou? Clique na sacolinha!"
   },
   "variables": [
    "DIFERENCIAL",
    "BENEFÍCIO",
    "PRODUTO"
   ],
   "required_evidence": [
    "sku_match",
    "claim_support"
   ],
   "fallback": "N29",
   "duration_strategy": "rewrite_for_selected_duration"
  }
 ],
 "ctas": [
  {
   "id": "C01",
   "text": "Garanta o seu! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C02",
   "text": "Gostou? Clique na sacolinha agora!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C03",
   "text": "Quer o seu? Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C04",
   "text": "Aproveite a oferta! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "promotion_active"
   ]
  },
  {
   "id": "C05",
   "text": "Peça o seu agora, na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C06",
   "text": "Confira o preço clicando na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "price_fresh"
   ]
  },
  {
   "id": "C07",
   "text": "Escolha o seu! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C08",
   "text": "Aproveite essa oportunidade! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "opportunity_evidence"
   ]
  },
  {
   "id": "C09",
   "text": "Seu próximo favorito está na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C10",
   "text": "Bora garantir o seu? Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C11",
   "text": "Confira essa novidade na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "novelty_evidence"
   ]
  },
  {
   "id": "C12",
   "text": "Aproveite o desconto! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "discount_active"
   ]
  },
  {
   "id": "C13",
   "text": "Confira as cores clicando na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "color_variants"
   ]
  },
  {
   "id": "C14",
   "text": "Escolha seu modelo na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "model_variants"
   ]
  },
  {
   "id": "C15",
   "text": "Transforme sua rotina! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C16",
   "text": "Não deixe essa oferta passar! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "promotion_active"
   ]
  },
  {
   "id": "C17",
   "text": "Quer experimentar? Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C18",
   "text": "Confira o cupom na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "coupon_active"
   ]
  },
  {
   "id": "C19",
   "text": "Escolha o seu tamanho na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "size_variants"
   ]
  },
  {
   "id": "C20",
   "text": "Presenteie quem você ama! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C21",
   "text": "Dê esse presente a você! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C22",
   "text": "Aproveite enquanto estiver disponível! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "availability_fresh"
   ]
  },
  {
   "id": "C23",
   "text": "Leve essa praticidade para casa! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C24",
   "text": "Gostou dos detalhes? Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C25",
   "text": "Faça sua escolha! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C26",
   "text": "Confira as avaliações na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "review_evidence"
   ]
  },
  {
   "id": "C27",
   "text": "Seu próximo pedido começa na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C28",
   "text": "Experimente essa novidade! Clique na sacolinha!",
   "required_evidence": [
    "product_anchor_verified",
    "novelty_evidence"
   ]
  },
  {
   "id": "C29",
   "text": "Confira todos os detalhes na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  },
  {
   "id": "C30",
   "text": "Gostou? Escolha, compre e garanta o seu na sacolinha!",
   "required_evidence": [
    "product_anchor_verified"
   ]
  }
 ],
 "durations": {
  "10": {
   "seconds": 10,
   "phase_boundaries_s": [
    0,
    1.8,
    4,
    7.3,
    10
   ],
   "word_target": [
    18,
    23
   ],
   "voice_target_s": [
    9,
    9.7
   ],
   "voice_start_max_s": 0.3,
   "tail_min_s": 0.3,
   "fps": 30,
   "frames": 300
  },
  "15": {
   "seconds": 15,
   "phase_boundaries_s": [
    0,
    3,
    7,
    12,
    15
   ],
   "word_target": [
    28,
    34
   ],
   "voice_target_s": [
    13,
    14.7
   ],
   "voice_start_max_s": 0.3,
   "tail_min_s": 0.3,
   "fps": 30,
   "frames": 450
  },
  "20": {
   "seconds": 20,
   "phase_boundaries_s": [
    0,
    3,
    8,
    16.5,
    20
   ],
   "word_target": [
    38,
    47
   ],
   "voice_target_s": [
    18,
    19.7
   ],
   "voice_start_max_s": 0.3,
   "tail_min_s": 0.3,
   "fps": 30,
   "frames": 600
  },
  "30": {
   "seconds": 30,
   "phase_boundaries_s": [
    0,
    3,
    11,
    25.5,
    30
   ],
   "word_target": [
    58,
    70
   ],
   "voice_target_s": [
    27,
    29.7
   ],
   "voice_start_max_s": 0.3,
   "tail_min_s": 0.3,
   "fps": 30,
   "frames": 900
  }
 },
 "voice_profiles": [
  "Explosiva: impacto imediato; contraste e pausa curta, sem gritar.",
  "Demonstrativa: objetiva, confiante; acentuar ação e resultado.",
  "Conversacional UGC: espontânea, calorosa, sem testemunho inventado.",
  "Premium: elegante, dicção precisa, presença sem lentidão.",
  "Esportiva: energia crescente e ataques rítmicos.",
  "Tecnológica: firme, moderna, clara nos recursos.",
  "Afetiva: acolhedora, leve e positiva.",
  "Oferta: ritmo vivo, números articulados, sem urgência falsa.",
  "Especialista: didática, segura, sem simular credenciais.",
  "Sensorial: expressiva, suave no início e decidida no CTA."
 ],
 "visual_formats": [
  "Demonstração pura",
  "Macro / ASMR visual",
  "POV sem rosto",
  "Gancho A/B",
  "Prova social real",
  "Antes/depois permitido",
  "Unboxing real",
  "Lifestyle",
  "Teste real de uso/resistência",
  "Comparativo fundamentado",
  "Expert hands-on (credenciais reais se alegadas)",
  "Hero product"
 ],
 "quality_weights": {
  "gancho": 20,
  "desejo": 20,
  "beneficios": 15,
  "cta": 15,
  "interpretacao": 10,
  "naturalidade": 10,
  "sincronia": 5,
  "originalidade": 5
 },
 "quality_min": 90,
 "quality_premium": 95,
 "caption": {
  "width": 1080,
  "height": 1920,
  "font": "Montserrat Bold",
  "font_size_px": 54,
  "font_min_px": 48,
  "font_max_px": 60,
  "stroke_px": 4,
  "stroke_color": "#000000",
  "color": "#FFFFFF",
  "highlight": "#FFD700",
  "line_height_px": 65,
  "center": [
   480,
   780
  ],
  "bbox": [
   150,
   690,
   810,
   870
  ],
  "max_lines": 2,
  "max_layers": 1,
  "top_headline": false,
  "cta_replaces_caption": true,
  "device_validation": true
 },
 "audio": {
  "wpm_starting_range": [
   140,
   165
  ],
  "max_peak_dbtp": -1,
  "loudness_target_lufs_i": -14,
  "ducking_starting_db": [
   8,
   12
  ],
  "dramatic_pause_ms": [
   100,
   250
  ]
 },
 "examples": {
  "10": "Olha esse detalhe! Crochê feito à mão, búzios naturais e um visual cheio de personalidade. Garanta o seu, clique na sacolinha!",
  "15": "Seu verão merece um toque especial! Esse biquíni de crochê feito à mão traz búzios naturais e acabamento artesanal. Crie um visual cheio de personalidade. Garanta o seu, clique na sacolinha!",
  "20": "Olha esse acabamento de perto! Esse biquíni de crochê feito à mão combina pontos artesanais com búzios naturais. O detalhe transforma a composição do visual. Imagine montar seu look de verão com uma peça cheia de personalidade. Escolha o seu, clique na sacolinha!",
  "30": "Seu look de verão pode começar por um detalhe! Olha esse biquíni de crochê feito à mão, com búzios naturais e acabamento artesanal. Repare nos pontos e na textura da peça. Combine com uma saída de praia e acessórios que expressem o seu estilo. Da piscina ao passeio à beira-mar, crie uma produção com personalidade. Gostou do visual? Confira os detalhes e escolha o seu. Clique na sacolinha!"
 },
 "constraints": [
  "No unsupported claims or fake scarcity/reviews",
  "No fabricated personal experience",
  "Check product eligibility and regional policy; block if not permitted",
  "No unresolved variables",
  "CTA must point to verified SKU anchor",
  "One CTA only; replace template CTA, never append",
  "Measure actual TTS and align phases; rewrite if necessary",
  "No static people in final video",
  "No top headline; one subtitle or CTA layer at a time",
  "Use distinct creative assets, no evasion of platform enforcement"
 ],
 "notes": "Reference configuration, not executable implementation. All internal targets require validation; examples are illustrative."
};
if (typeof module !== "undefined" && module.exports) module.exports = LIB; else if (typeof self !== "undefined") self.NX_AIDA_LIB = LIB;
})();
