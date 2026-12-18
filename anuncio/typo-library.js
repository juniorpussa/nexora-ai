// NEXORA AD STUDIO — biblioteca de direção tipográfica (somente para os TÍTULOS superiores).
// São referências ESTÉTICAS para o modelo generativo. Não garantem reprodução exata de fontes.
// Sem rede, sem chamadas pagas. Usado pelo servidor (functions/api/ad-studio.js) e pela interface.

export const TYPEFACES = [
  { id: "t01", nome: "Didot", classe: "serifa de alto contraste", carater: "elegância clássica, hastes finíssimas" },
  { id: "t02", nome: "Bodoni", classe: "serifa de alto contraste", carater: "contraste extremo, editorial de luxo" },
  { id: "t03", nome: "Canela", classe: "serifa moderna", carater: "sofisticada e suave" },
  { id: "t04", nome: "Ogg", classe: "serifa display", carater: "contemporânea e firme" },
  { id: "t05", nome: "Druk Wide", classe: "sans extended pesada", carater: "impacto gráfico largo" },
  { id: "t06", nome: "Monument Extended", classe: "sans extended", carater: "geométrica, monumental" },
  { id: "t07", nome: "Gotham Ultra", classe: "sans geométrica ultra pesada", carater: "autoridade e clareza" },
  { id: "t08", nome: "Tungsten", classe: "sans condensada pesada", carater: "compacta e intensa" },
  { id: "t09", nome: "DIN Condensed", classe: "sans condensada técnica", carater: "precisa e industrial" },
  { id: "t10", nome: "Noe Display", classe: "serifa display", carater: "refinada, de contraste médio" },
  { id: "t11", nome: "GT Super Display", classe: "serifa display", carater: "alto contraste moderno" },
  { id: "t12", nome: "Neue Machina", classe: "sans geométrica", carater: "futurista e limpa" },
  { id: "t13", nome: "Futura PT", classe: "sans geométrica clássica", carater: "limpa e icônica" },
  { id: "t14", nome: "Bickham Script Pro", classe: "script caligráfico", carater: "caligrafia de gravura, fluida" },
  { id: "t15", nome: "Playfair Display", classe: "serifa de alto contraste", carater: "dramática e elegante" },
  { id: "t16", nome: "Cormorant Garamond", classe: "serifa humanista", carater: "delicada e aristocrática" },
  { id: "t17", nome: "Bodoni Moda", classe: "serifa de alto contraste", carater: "editorial clássica" },
  { id: "t18", nome: "Abril Fatface", classe: "serifa display grossa", carater: "ousada e vintage" },
  { id: "t19", nome: "Bebas Neue", classe: "sans condensada caixa alta", carater: "direta e esportiva" },
  { id: "t20", nome: "Oswald", classe: "sans condensada", carater: "forte e legível" },
  { id: "t21", nome: "Anton", classe: "sans condensada de impacto", carater: "massiva" },
  { id: "t22", nome: "League Gothic", classe: "sans condensada", carater: "esportiva e agressiva" },
  { id: "t23", nome: "Montserrat Black", classe: "sans geométrica pesada", carater: "contemporânea e forte" },
  { id: "t24", nome: "Poppins Black", classe: "sans geométrica", carater: "amigável e enérgica" },
  { id: "t25", nome: "Raleway Black", classe: "sans elegante", carater: "fina e urbana" },
  { id: "t26", nome: "Josefin Sans", classe: "sans vintage", carater: "geométrica retrô" },
  { id: "t27", nome: "Cinzel", classe: "capitais romanas", carater: "monumental e cerimonial" },
  { id: "t28", nome: "Trajan Pro", classe: "capitais clássicas", carater: "inscrição de pedra" },
  { id: "t29", nome: "Optima", classe: "humanista de contraste leve", carater: "cosmética e fina" },
  { id: "t30", nome: "Gill Sans", classe: "humanista britânica", carater: "cordial e refinada" },
  { id: "t31", nome: "Univers Condensed", classe: "sans condensada neutra", carater: "limpa e moderna" },
  { id: "t32", nome: "Helvetica Neue Bold", classe: "grotesca neutra", carater: "institucional e firme" },
  { id: "t33", nome: "Avenir Next Heavy", classe: "geométrica humanista", carater: "moderna e acolhedora" },
  { id: "t34", nome: "Brush Script", classe: "script pincel", carater: "pincelada manuscrita" },
  { id: "t35", nome: "Pacifico", classe: "script arredondado", carater: "descontraída e tropical" },
  { id: "t36", nome: "Great Vibes", classe: "script fino", carater: "delicada e romântica" },
  { id: "t37", nome: "Allura", classe: "script de convite", carater: "cerimonial e leve" },
  { id: "t38", nome: "Playball", classe: "script esportivo", carater: "dinâmica e vintage" },
  { id: "t39", nome: "Monsieur La Doulaise", classe: "script ornamentado", carater: "floreada e luxuosa" },
  { id: "t40", nome: "Sacramento", classe: "script leve", carater: "fluida e íntima" },
  { id: "t41", nome: "Yellowtail", classe: "script retrô", carater: "alegre e de época" },
  { id: "t42", nome: "Lobster", classe: "script display", carater: "chamativa e festiva" },
  { id: "t43", nome: "Dancing Script", classe: "script casual", carater: "espontânea" },
  { id: "t44", nome: "Satisfy", classe: "script manuscrito", carater: "natural e acolhedora" },
  { id: "t45", nome: "Rochester", classe: "script inglês", carater: "clássica e pessoal" },
  { id: "t46", nome: "Berkshire Swash", classe: "script com floreios", carater: "ornamentada" },
  { id: "t47", nome: "Fraunces", classe: "serifa soft", carater: "calorosa e de personalidade" },
  { id: "t48", nome: "Recoleta", classe: "serifa display arredondada", carater: "suave e memorável" },
  { id: "t49", nome: "Sora Bold", classe: "sans geométrica moderna", carater: "tecnológica e limpa" },
  { id: "t50", nome: "Syne Extra Bold", classe: "display experimental", carater: "autoral e ousada" }
];

export const FINISHES = [
  { id: "f01", nome: "dourado metálico liso", descr: "ouro metálico uniforme com brilho suave" },
  { id: "f02", nome: "dourado metálico tridimensional", descr: "ouro metálico com volume 3D e brilho espelhado" },
  { id: "f03", nome: "gold foil com relevo", descr: "lâmina de ouro em relevo, bordas nítidas" },
  { id: "f04", nome: "alto-relevo dourado", descr: "letras em alto-relevo com sombra dourada" },
  { id: "f05", nome: "tipografia 3D cinematográfica dourada", descr: "extrusão dourada com profundidade de cena" },
  { id: "f06", nome: "cromado prateado espelhado", descr: "cromo espelhado com reflexos frios" },
  { id: "f07", nome: "prata escovada", descr: "prata com textura de escovamento fino" },
  { id: "f08", nome: "rose gold metálico", descr: "ouro rosa metálico suave" },
  { id: "f09", nome: "bronze escovado", descr: "bronze quente com textura escovada" },
  { id: "f10", nome: "champagne metálico", descr: "tom champagne metálico, discreto" },
  { id: "f11", nome: "ouro envelhecido", descr: "ouro com patina antiga" },
  { id: "f12", nome: "gradiente dourado âmbar", descr: "degradê do dourado claro ao âmbar" },
  { id: "f13", nome: "pincelada dourada texturizada", descr: "traço de pincel dourado com textura" },
  { id: "f14", nome: "pincelada vermelha com borda dourada", descr: "faixa de pincel vermelho com filete dourado" },
  { id: "f15", nome: "pincelada preta com brilho sutil", descr: "traço de pincel preto com brilho discreto" },
  { id: "f16", nome: "pincelada champagne sobre escuro", descr: "pincel champagne sobre fundo escuro" },
  { id: "f17", nome: "vidro translúcido com borda luminosa", descr: "letras de vidro com borda de luz" },
  { id: "f18", nome: "neon quente suave", descr: "brilho neon âmbar suave" },
  { id: "f19", nome: "neon frio ciano suave", descr: "brilho neon ciano suave" },
  { id: "f20", nome: "tinta branca com sombra longa", descr: "tinta branca com sombra longa e limpa" },
  { id: "f21", nome: "branco perolado com sombra refinada", descr: "branco perolado com sombra fina" },
  { id: "f22", nome: "esmalte preto brilhante", descr: "esmalte preto laqueado com reflexo" },
  { id: "f23", nome: "veludo dourado", descr: "dourado com textura de veludo" },
  { id: "f24", nome: "ornamento filigrana dourado", descr: "filigrana dourada ornamental" },
  { id: "f25", nome: "linhas douradas finas e sombra", descr: "filetes dourados finos com sombra" },
  { id: "f26", nome: "iluminação integrada na borda", descr: "luz de contorno integrada à cena" },
  { id: "f27", nome: "relevo em cerâmica branca", descr: "cerâmica branca em relevo" },
  { id: "f28", nome: "madeira escura com filete dourado", descr: "madeira escura com filete dourado" },
  { id: "f29", nome: "textura de tinta a óleo", descr: "tinta a óleo com empaste visível" },
  { id: "f30", nome: "sombra cinematográfica profunda", descr: "sombra profunda sem brilho metálico" }
];

export const DIRECTIONS = [
  { id: "d01", nome: "luxo editorial noturno", categorias: ["perfume", "acessorio", "decoracao"] },
  { id: "d02", nome: "verão solar premium", categorias: ["moda", "beleza", "alimento", "generico"] },
  { id: "d03", nome: "campanha cinematográfica de moda", categorias: ["moda", "beleza"] },
  { id: "d04", nome: "lançamento minimalista", categorias: ["eletronico", "acessorio", "generico"] },
  { id: "d05", nome: "esportivo impacto", categorias: ["ferramenta", "alimento", "eletronico"] },
  { id: "d06", nome: "beleza suave e luminosa", categorias: ["beleza", "perfume"] },
  { id: "d07", nome: "romântico clássico", categorias: ["perfume", "beleza", "decoracao"] },
  { id: "d08", nome: "noir de alto contraste", categorias: ["acessorio", "perfume", "eletronico"] },
  { id: "d09", nome: "tropical sofisticado", categorias: ["moda", "alimento"] },
  { id: "d10", nome: "boutique de grife", categorias: ["moda", "acessorio", "perfume"] },
  { id: "d11", nome: "tecnologia futurista", categorias: ["eletronico"] },
  { id: "d12", nome: "artesanal e acolhedor", categorias: ["decoracao", "alimento", "moda"] },
  { id: "d13", nome: "casa e decoração editorial", categorias: ["decoracao"] },
  { id: "d14", nome: "gastronomia apetitosa", categorias: ["alimento"] },
  { id: "d15", nome: "ferramentas robustas", categorias: ["ferramenta"] },
  { id: "d16", nome: "acessório de precisão", categorias: ["acessorio", "eletronico"] },
  { id: "d17", nome: "campanha de verão cítrica", categorias: ["moda", "alimento", "beleza"] },
  { id: "d18", nome: "fim de tarde dourado", categorias: ["moda", "perfume", "generico"] },
  { id: "d19", nome: "urbano contemporâneo", categorias: ["eletronico", "acessorio", "generico"] },
  { id: "d20", nome: "natureza premium", categorias: ["beleza", "decoracao", "alimento", "generico"] }
];

// 100 estruturas de títulos = 10 aberturas × 10 fechamentos. Sem alegações: só emoção e atenção.
const ABERTURAS = ["PRESENÇA QUE", "ELEGÂNCIA QUE", "UM DETALHE QUE", "BELEZA QUE", "ESTILO QUE", "OLHAR QUE", "SENSAÇÃO QUE", "CHARME QUE", "MOMENTO QUE", "ESSÊNCIA QUE"];
const FECHAMENTOS = ["DESPERTA DESEJO", "FICA NA MEMÓRIA", "CHAMA ATENÇÃO", "SE NOTA DE LONGE", "CONQUISTA OLHARES", "NÃO PASSA DESPERCEBIDA", "CONTA SUA HISTÓRIA", "VALE CADA OLHAR", "INSPIRA QUEM VÊ", "ENCANTA À PRIMEIRA VISTA"];
export const STRUCTURES = [];
ABERTURAS.forEach((a, i) => FECHAMENTOS.forEach((f, j) => STRUCTURES.push({ id: "e" + String(i * 10 + j + 1).padStart(3, "0"), texto: a + " " + f })));

// Direção padrão por categoria (ids de DIRECTIONS). Cada composição escolhe uma direção coerente com o produto.
export function directionsFor(category) {
  const list = DIRECTIONS.filter((d) => d.categorias.includes(category));
  return list.length ? list : DIRECTIONS.filter((d) => d.categorias.includes("generico"));
}

// Escolha automática sem repetição consecutiva. history = [{typeface, finish, direction, headline}] (mais recente por último).
// Nunca repete a família, o acabamento, a direção ou a estrutura das últimas 5 composições, quando a biblioteca permite.
export function pickTypography({ category = "generico", history = [], seed = 0 } = {}) {
  const recent = history.slice(-5);
  const usedT = new Set(recent.map((h) => h.typeface)), usedF = new Set(recent.map((h) => h.finish));
  const usedD = new Set(recent.map((h) => h.direction)), usedH = new Set(recent.map((h) => h.headline));
  const pick = (list, used) => {
    const free = list.filter((x) => !used.has(x.id || x.texto));
    const pool = free.length ? free : list;
    return pool[((seed % pool.length) + pool.length) % pool.length];
  };
  const typeface = pick(TYPEFACES, usedT);
  const finish = pick(FINISHES, usedF);
  const direction = pick(directionsFor(category), usedD);
  const headline = pick(STRUCTURES.map((s) => ({ ...s, id: s.texto })), usedH);
  return { typeface: typeface.id, finish: finish.id, direction: direction.id, headline: headline.texto, structure: headline.id };
}

export function resolveTypography(sel) {
  const t = TYPEFACES.find((x) => x.id === sel.typeface), f = FINISHES.find((x) => x.id === sel.finish), d = DIRECTIONS.find((x) => x.id === sel.direction);
  if (!t || !f || !d) return null;
  return { typeface: t, finish: f, direction: d };
}

// Bloco de instrução de TÍTULO para o modelo generativo (somente o título superior muda).
export function headlineBlock(sel, highlights) {
  const r = resolveTypography(sel);
  if (!r) return "";
  const hl = (highlights || []).slice(0, 2).map((w) => `"${w}"`).join(", ");
  return [
    `HEADLINE TYPOGRAPHY (applies ONLY to the top headline; keep the supporting text and call to action exactly as approved):`,
    `Set the top headline in the aesthetic style of ${r.typeface.nome} (${r.typeface.classe}; ${r.typeface.carater}). This is a style reference for the generated lettering, not an exact font.`,
    `Finish: ${r.finish.nome} (${r.finish.descr}).`,
    hl ? `Give the strategic words ${hl} a three-dimensional metallic finish with depth and specular highlights.` : "",
    `Art direction: ${r.direction.nome}. Add a painterly artistic brush-stroke behind the headline, harmonised with the scene lighting, with refined shadows and cinematic depth.`,
    `Use only the words of the headline given in the TEXT section, unchanged.`
  ].filter(Boolean).join("\n");
}

export function validateSelection(sel) {
  return !!resolveTypography(sel) && STRUCTURES.length === 100;
}
