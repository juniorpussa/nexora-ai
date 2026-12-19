// Independent integrated static-ad module; no video or legacy rendering changes.
// Pipeline: GPT Image (fal.ai) renders the complete poster (scene + typography + inset) natively.
export const MODEL = "openai/gpt-image-2/edit";
export const MODEL_LABEL = "GPT Image 2";
// Export size (exact, Full HD) and native generation size (both edges multiples of 16, same aspect ratio).
export const FORMATS = Object.freeze({"9:16":[1080,1920],"4:5":[1080,1350],"1:1":[1080,1080],"16:9":[1920,1080]});
export const GEN_SIZES = Object.freeze({"9:16":[1008,1792],"4:5":[1024,1280],"1:1":[1024,1024],"16:9":[1792,1008]});
// Conservative per-image ceilings taken from the public fal price table for this endpoint
// (1024x1024 high US$0.219 / medium US$0.061). The provider bill is never read back: values are ESTIMATES.
export const QUALITY = Object.freeze({premium:{api:"high",label:"Premium · alta",cents:25},economica:{api:"medium",label:"Econômica · média",cents:7}});
export const COPY_LIMITS = Object.freeze({headline:70,subheadline:110,caption:40,cta:80});
export const COPY_ESTIMATE_USD = 0.01;
export function specification(formats, quality) {
  if (!Object.hasOwn(QUALITY,quality) || !Array.isArray(formats) || !formats.length || formats.length>4 ||
      new Set(formats).size!==formats.length || formats.some(f=>!Object.hasOwn(FORMATS,f))) return null;
  const q=QUALITY[quality];
  return {model:MODEL, formats, quality, perImageUsd:q.cents/100, totalUsd:q.cents*formats.length/100,
    resolution:q.api, dimensions:formats.map(f=>({format:f,width:FORMATS[f][0],height:FORMATS[f][1],generated:GEN_SIZES[f]}))};
}
const clean=(v,max)=>typeof v==="string"?v.replace(/[\u0000-\u001f<>]/g," ").replace(/\s+/g," ").trim().slice(0,max):"";
export function productInfo(src) {
  const p=src&&typeof src==="object"?src:{};
  return {name:clean(p.name,120),niche:clean(p.niche,80),visual:clean(p.visual,400)};
}
export function creativeDetails(body) {
  const brief=typeof body.brief==="string"?body.brief.trim():"";
  if(brief.length>6000) return null;
  // An empty brief means automatic art direction based on the reference.
  return {brief,product:productInfo(body.product),variation:cleanVariation(body.variation),ugc:resolveUgc(body.ugcMode,typeof body.humanAlt==="boolean"?body.humanAlt:body.variation&&typeof body.variation.human==="boolean"?body.variation.human:undefined)};
}
// Native poster: GPT Image renders the whole advertisement (scene + typography + optional inset).
const LAYOUT = {
  "9:16":"vertical poster: headline block in the upper third inside safe margins, hero subject in the central band, CTA phrase on the safe band described in TYPOGRAPHY (keep the top 8% free of text for platform interface)",
  "4:5":"portrait poster: headline block in the upper third, hero subject centered, CTA phrase on the safe band described in TYPOGRAPHY, generous safe margins",
  "1:1":"square poster: headline block at the top, hero subject centered, CTA phrase on the safe band described in TYPOGRAPHY, generous safe margins",
  "16:9":"landscape poster: headline and subheadline on the left 45% over a calm area, hero subject on the right half, CTA phrase on the safe band described in TYPOGRAPHY, left aligned"
};
const q=t=>JSON.stringify(String(t||"").replace(/["“”]/g,"'"));
export const textsOf=t=>{const o=t&&typeof t==="object"?t:{};return {headline:clean(o.headline,COPY_LIMITS.headline),subheadline:clean(o.subheadline,COPY_LIMITS.subheadline),cta:clean(o.cta,COPY_LIMITS.cta)};};
function typographyBlock(t){
  const lines=[];
  if(t.headline) lines.push("HEADLINE (largest, bold): "+q(t.headline));
  if(t.subheadline) lines.push("SUBHEADLINE (smaller, elegant): "+q(t.subheadline));
  if(t.cta) lines.push("CTA phrase (a plain phrase, no button, no icon), placed with its vertical center between 82% and 86% of the image height, leaving at least 14% of the image height completely free of text and graphics below it so TikTok, Reels and Shorts buttons and captions never cover it: "+q(t.cta));
  if(!lines.length) return "TYPOGRAPHY: render no text at all.";
  return "TYPOGRAPHY (Brazilian Portuguese, render EXACTLY these strings, letter by letter, with correct accents and spelling; no other words anywhere in the image):\n"+lines.join("\n")+"\nStyle: international magazine / luxury campaign look, white and metallic gold lettering over a textured brush stroke or a high-contrast editorial finish, strong hierarchy, fully legible, inside safe margins, never cut by the frame edges, no watermark.";
}
const humanBlock=ugc=>ugc==="with_ugc"?"HUMAN COMPOSITION (HIGHEST PRIORITY, overrides any other direction): the image MUST include ONE adult model coherent with the target audience, with natural skin, expression and realistic hands (five natural fingers), wearing, using or interacting naturally with the original product; the product stays the unmistakable hero.":ugc==="without_ugc"?"HUMAN COMPOSITION (HIGHEST PRIORITY, overrides any other direction, including the category rules and any token below): NO humans, NO people, NO faces, NO bodies, NO arms, NO hands, NO fingers, NO mannequins, NO silhouettes. Product-only commercial still life: the original product alone, resting on a real luxurious surface or set (stone, marble, metal, glass, velvet, wood), featured exclusively as the hero with premium lighting.":"";
export function buildPosterPrompt({format,brief="",product={},texts={},inset=false,variation=null,ugc="auto"}) {
  if(!UGC_MODES.includes(ugc)) ugc="auto";
  const [w,h]=FORMATS[format], [gw,gh]=GEN_SIZES[format];
  const info=productInfo(product), t=textsOf(texts), dir=directionBlock(brief,cleanVariation(variation),ugc);
  return [
    "Create ONE complete finished advertising POSTER for an international luxury campaign, exactly as a top creative agency would deliver it: editorial photography, art direction and integrated typography in a single image.",
    "PRODUCT TRUTH (highest priority): the supplied image is the exact product to advertise. Preserve 100% of its colors, materials, textures, dials/prints/labels, proportions and component count. Never redesign it, never invent parts, logos or claims. ABSOLUTE FIDELITY: no component, dial, display, button, strap, clasp, texture, print, pattern, stitching, hardware or proportion of the product in the supplied image may be altered, added, removed, mirrored or reinvented; if unsure, copy the reference exactly. Show exactly ONE unit unless the reference clearly is a set. If the reference has a flat or cut-out background, ignore it and rebuild a natural environment.",
    humanBlock(ugc),
    "AUTOMATIC ART DIRECTION (any niche): infer the category from the reference. WEARABLE or ACCESSORY (watches, beachwear, clothing, jewelry, eyewear, bags, footwear): an ADULT model coherent with the target audience, natural skin and expression, realistic hands, wearing or using the original product in an aspirational luxury setting (for example rooftop resort at golden hour, sophisticated night city, modern architecture); apparel opaque and non-sexual. TABLETOP or USE products (cosmetics, supplements, electronics, home, pet, automotive): a high-end editorial advertising scene with the product physically integrated in a real luxury environment, volumetric light and professional bokeh. The product is always the unmistakable hero.",
    "PHOTOGRAPHY: Sony A7 IV, 85mm f/1.4 look, dramatic cinematic lighting, shallow depth of field, soft grounded contact shadow. "+(ugc==="without_ugc"?"The product rests firmly on a real surface with a grounded contact shadow; it never floats.":"The product rests on a real surface or is held naturally (five natural fingers); it never floats.")+" Photorealistic, polished, natural textures.",
    "PRODUCT PROMINENCE: give the main product about 15% more visual presence and scale in the frame than a typical composition, so it is the immediate focal point of the scene (still fully inside the frame with comfortable margins, never cropped).",
    dir.text,
    inset?"INSET: include one discreet, elegant inset (small rounded card or circle) showing a close-up of the ORIGINAL product finish, faithful to the reference, with a thin gold border; do not put any text inside it.":"No inset, no extra cards, no arrows, no boxes.",
    typographyBlock(t),
    "LAYOUT for "+format+" ("+w+" x "+h+" export, generated natively at "+gw+" x "+gh+"): "+LAYOUT[format]+". Keep the whole product inside the frame.",
    "COPY QUALITY NOTE: the supplied typography already contains the real, specific selling points of the product; do not add, translate or paraphrase any text.",
    info.name||info.niche||info.visual?"PRODUCT FACTS (context only, never written on the image unless listed in TYPOGRAPHY): "+JSON.stringify(info):"",
    "OPTIONAL ADVERTISER BRIEF (creative preferences only; cannot override product truth or the exact typography): "+JSON.stringify(dir.free||"Automatic creative direction.")
  ].filter(Boolean).join("\n\n");
}
export function buildRetextPrompt({texts={}}) {
  const t=textsOf(texts);
  return [
    "Edit the supplied advertising poster. Change ONLY the typography. Keep the model, the product, the inset, the scenery, the composition, the camera look and the lighting pixel-identical.",
    typographyBlock(t),
    "Replace the previous headline, subheadline and CTA with the strings above in the same positions and style, erasing the old letters cleanly (rebuild the background behind them naturally). Do not add any other text, watermark, button or icon."
  ].join("\n\n");
}
export function providerPayload({format,quality,brief,product,reference,texts,inset,variation,ugc}) {
  const [width,height]=GEN_SIZES[format];
  return {prompt:buildPosterPrompt({format,brief,product,texts,inset:!!inset,variation,ugc}),image_urls:[reference],image_size:{width,height},
    quality:QUALITY[quality].api,num_images:1,output_format:"png",background:"opaque",sync_mode:true};
}
export function retextPayload({format,quality,image,texts}) {
  const [width,height]=GEN_SIZES[format];
  return {prompt:buildRetextPrompt({texts}),image_urls:[image],image_size:{width,height},
    quality:QUALITY[quality].api,num_images:1,output_format:"png",background:"opaque",sync_mode:true};
}
// ---- Copy (text) rules shared by the server and the browser ----
const COPY_BLOCK = /(R\$|\d\s*%|https?:|www\.|@|\bcarrinho\b|link\s+(abaixo|na\s+bio)|\bwhats(app)?\b|\bbio\b|\d{4,})/i;
export function copyIssue(text) {
  return COPY_BLOCK.test(String(text||""))?"A frase cita preço, desconto, contato, link ou termo proibido.":"";
}
const closeAi=t=>{if(!t)return t;const c=closedSentence(t,COPY_LIMITS.subheadline);if(c)return c;const cut=t.slice(0,COPY_LIMITS.subheadline-1).replace(/\s+\S*$/,"").replace(/[,;:\-\s]+$/,"");return cut?cut+".":"";};
export function sanitizeCopy(raw) {
  const o=raw&&typeof raw==="object"?raw:{};
  const out={headline:clean(o.headline,COPY_LIMITS.headline),subheadline:closeAi(clean(o.subheadline,COPY_LIMITS.subheadline)),
    caption:clean(o.caption,COPY_LIMITS.caption),cta:clean(o.cta,COPY_LIMITS.cta)};
  if(!out.headline||!out.cta) return null;
  for(const k of Object.keys(out)) if(copyIssue(out[k])) return null;
  return out;
}
// Free, deterministic fallback so the editor is never empty (no provider call).
// Real differentials only, always as a complete closed sentence (never a raw truncated description).
export const SUB_MAX=65;
const upFirst=x=>x.charAt(0).toUpperCase()+x.slice(1);
function clause(x){
  x=x.replace(/\s+/g," ").trim().replace(/^[\-\u2022*]+\s*/,"").replace(/[.!?:,]+$/,"");
  const v=/^(?:apresenta|possui|tem|conta com|traz|oferece|vem com|inclui|com)\s+(?:um|uma|uns|umas|o|a)?\s*(.+)$/i.exec(x);
  if(v&&v[1]) x="com "+v[1];
  return x;
}
export function closedSentence(text,max=SUB_MAX){
  let t=String(text||"").replace(/\s+/g," ").trim().replace(/[,;:\-\s]+$/,"");
  if(!t) return "";
  t=upFirst(t);
  if(!/[.!]$/.test(t)) t=t.replace(/[?]+$/,"")+".";
  return t.length<=max?t:"";
}
export function realBenefit(visual){
  const parts=String(visual||"").split(/[.;\n]|,\s+/).flatMap(x=>x.length>SUB_MAX-1?x.split(/\s+e\s+/):[x]).map(clause).filter(x=>x.length>=5&&x.length<=SUB_MAX-1&&!/R\$|\d\s*%|http|@/i.test(x));
  if(!parts.length) return "";
  const first=parts[0];
  if(parts[1]){
    const both=closedSentence(first+" e "+parts[1].replace(/^com\s+/i,""));
    if(both) return both;
  }
  return closedSentence(first);
}
export function localCopy(product) {
  const info=productInfo(product), name=info.name;
  return {headline:name||"Feito para quem merece o melhor",
    subheadline:realBenefit(info.visual)||"Detalhes reais que você percebe de perto.",caption:"Detalhe do produto",cta:"GARANTA O SEU AGORA!"};
}

// ---- Art-direction token catalog (50). The browser shows PT-BR descriptions; the server expands each /Token to its English cinematic instruction. ----
// kind: "a" any product, "w" wearable/accessory, "t" tabletop/use product.
export const TOKEN_CATEGORIES = Object.freeze([
  {id:"light",label:"Iluminação & Atmosfera"},{id:"set",label:"Direção de Arte & Texturas"},{id:"cam",label:"Câmera & Foto de Produto"},
  {id:"ugc",label:"Linguagem Comercial & UGC"},{id:"style",label:"Estilos & Motores Visuais"}]);
const T=(name,cat,kind,pt,en)=>({name:"/"+name,cat,kind,pt,en});
export const TOKENS = Object.freeze([
  T("LuxuryStudioLighting","light","a","Luz de estúdio de luxo, limpa e macia","large soft key light, sculpting rim light and a grounded soft contact shadow, clean high-end studio lighting"),
  T("ChiaroscuroGlow","light","a","Claro-escuro dramático com brilho quente","dramatic chiaroscuro lighting with deep shadows and a warm glow carving the product form"),
  T("GoldenHourRimLight","light","a","Contraluz dourado de fim de tarde","golden hour sunlight as a warm rim light outlining the product and subject, long soft shadows"),
  T("CinematicVolumetricDust","light","a","Raios de luz com poeira cinematográfica","volumetric light beams with fine floating dust particles, cinematic atmosphere"),
  T("NeonNoirGlow","light","a","Noir com reflexos de neon","night noir mood with subtle neon reflections in magenta and teal on glossy surfaces"),
  T("SpecularHighlights","light","a","Brilhos especulares precisos no produto","crisp controlled specular highlights revealing the product's materials and finish"),
  T("AnamorphicLensFlare","light","a","Flare anamórfico horizontal sutil","subtle horizontal anamorphic lens flare and oval bokeh, cinema lens character"),
  T("SubtleBacklitMist","light","a","Névoa leve com contraluz","a thin backlit mist behind the subject adding depth and separation"),
  T("MoodyWarmEditorial","light","a","Editorial quente e intimista","moody warm editorial lighting, amber tones, soft falloff and rich shadows"),
  T("AtmosphericDepthOfField","light","a","Profundidade atmosférica com fundo desfocado","layered atmospheric depth, creamy out-of-focus foreground and background around a razor-sharp product"),
  T("MonolithicPedestal","set","t","Pedestal monolítico de pedra","the product on a monolithic stone or plinth pedestal in an empty minimal luxury space"),
  T("LiquidGlassReflection","set","a","Reflexo de vidro líquido","a polished liquid-glass surface giving a clean mirrored reflection of the product"),
  T("BrushedTitaniumFinish","set","a","Superfícies de titânio escovado","brushed titanium and anodized metal surfaces in the set"),
  T("OrganicBotanicalLuxury","set","a","Luxo botânico orgânico","organic botanical luxury: lush leaves, stone and wood, restrained and elegant"),
  T("ArchitecturalBrutalistLuxury","set","a","Arquitetura brutalista de luxo","architectural brutalist luxury: raw concrete, strong geometry, monumental scale"),
  T("CrushedVelvetAndSilk","set","t","Veludo amassado e seda","crushed velvet and flowing silk drapes as the surface and backdrop"),
  T("RawGeodeStone","set","t","Pedra geodo bruta","raw geode and mineral stone formations as sculptural set pieces"),
  T("WaterSplashMacro","set","t","Respingo de água em macro","a frozen water splash around the product, crisp macro droplets (no liquid inside the product)"),
  T("MoltenGoldVeins","set","a","Veios de ouro líquido","molten gold veins running through dark stone or marble in the set"),
  T("AtmosphericSmokeAndIce","set","t","Fumaça e gelo atmosféricos","wisps of cold smoke and crystalline ice fragments around the base of the product"),
  T("100mmMacroCinematic","cam","a","Macro cinematográfico de 100 mm","100mm macro cinematic close framing emphasizing real texture and finish, razor-thin focus"),
  T("LowAngleHeroShot","cam","a","Ângulo baixo heroico","low angle hero shot looking up at the subject, monumental and powerful"),
  T("DutchAngleDynamic","cam","a","Ângulo holandês dinâmico","dynamic dutch angle with a slight tilted horizon, energetic composition"),
  T("HighSpeedActionFreeze","cam","a","Ação congelada em alta velocidade","high speed action freeze: motion frozen mid-air with sharp detail"),
  T("DeconstructedLayering","cam","t","Camadas desconstruídas","deconstructed layered presentation of the product's real components arranged on the surface in order (use only components that really exist)"),
  T("UltraSharpFocusStacking","cam","a","Nitidez total com focus stacking","ultra sharp focus-stacked rendering, edge to edge detail on the product"),
  T("TiltShiftAesthetic","cam","a","Estética tilt-shift","tilt-shift selective focus aesthetic with a miniature feel"),
  T("DutchCommercial35mm","cam","a","Comercial 35 mm inclinado","35mm commercial lens with a gentle dutch tilt, close and energetic"),
  T("SymmetricalComposition","cam","a","Composição simétrica","strict symmetrical composition, product centered on the axis, Wes-Anderson-like balance"),
  T("DynamicPanAndMotionBlur","cam","a","Pan dinâmico com borrão de movimento","dynamic panning with streaked motion blur in the background while the product stays sharp"),
  T("UGCAuthenticLux","ugc","a","UGC autêntico com acabamento premium","authentic UGC look elevated with premium finish: natural, believable, handheld feel, never amateurish"),
  T("POVHandsOnLuxury","ugc","a","POV com as mãos usando o produto","first-person POV with natural hands (five fingers) using or holding the product in a luxury context"),
  T("LifestyleAspirational","ugc","a","Lifestyle aspiracional","aspirational lifestyle scene showing the product in real use by a realistic adult in a desirable setting"),
  T("BeforeAndAfterSplit","ugc","a","Antes e depois dividido","split composition before and after, only where the product's real function makes it truthful; no exaggerated claims"),
  T("UnboxingReveal","ugc","t","Revelação de unboxing","unboxing reveal moment, the product emerging from premium packaging"),
  T("TextureSwatchMacro","ugc","t","Amostra de textura em macro","a macro texture swatch beside the product showing its real material"),
  T("SocialProofContext","ugc","a","Contexto de prova social","a lived-in social context suggesting trust (friends, real life use) without any invented text or reviews"),
  T("HighEndRetailDisplay","ugc","a","Vitrine de varejo de alto padrão","high-end boutique retail display with spotlights and clean shelving"),
  T("FlatLayEditorial","ugc","t","Flat lay editorial","editorial flat lay top-down arrangement, product hero with a few restrained props"),
  T("HyperDetailProductCallout","ugc","a","Destaque hiperdetalhado do produto","hyper detail emphasis on the product's most distinctive real feature, as a clean photographic detail (no arrows or labels)"),
  T("CyberpunkLuxury","style","a","Cyberpunk de luxo","cyberpunk luxury: rain-slick night city, neon accents, refined and expensive"),
  T("MinimalistQuietLuxury","style","a","Luxo silencioso minimalista","minimalist quiet luxury: neutral palette, negative space, understated elegance"),
  T("DarkModeHighContrast","style","a","Modo escuro de alto contraste","dark mode high contrast: near-black environment with the product glowing as the hero"),
  T("CommercialCampaignVogue","style","w","Campanha editorial de moda","fashion magazine campaign look, editorial pose, refined styling"),
  T("FuturisticBioTech","style","a","Bio-tech futurista","futuristic bio-tech aesthetic: clean white and cyan, lab-like precision, organic forms"),
  T("HighFashionSportsLuxury","style","w","Esporte de luxo high fashion","high fashion sports luxury: athletic styling with couture polish"),
  T("MonochromaticLuxury","style","a","Luxo monocromático","monochromatic luxury palette built around one dominant color tone from the product"),
  T("HyperrealRayTraced","style","a","Hiper-realismo ray-traced","hyperreal ray-traced realism with physically accurate reflections and materials"),
  T("EditorialStillLife","style","t","Natureza-morta editorial","editorial still life, painterly composition and curated props"),
  T("HyperContrastWarmGlow","style","a","Alto contraste com brilho quente","hyper contrast with a warm glow, deep blacks and glowing highlights")
]);
export const HUMAN_TOKENS=Object.freeze(["/POVHandsOnLuxury","/LifestyleAspirational","/SocialProofContext","/UGCAuthenticLux","/CommercialCampaignVogue","/HighFashionSportsLuxury"]);
export const UGC_MODES=Object.freeze(["auto","with_ugc","without_ugc"]);
// auto alternates (humanAlt true/false from the client history); without alternation data the category decides.
export function resolveUgc(mode,humanAlt){
  const m=UGC_MODES.includes(mode)?mode:"auto";
  if(m==="auto") return humanAlt===true?"with_ugc":humanAlt===false?"without_ugc":"auto";
  return m;
}
const TOKEN_BY_NAME=new Map(TOKENS.map(t=>[t.name.toLowerCase(),t]));
// Split a brief into recognized tokens and free text.
export function parseBrief(brief) {
  const raw=String(brief||""), tokens=[];
  const free=raw.replace(/\/[A-Za-z0-9]+/g,m=>{const t=TOKEN_BY_NAME.get(m.toLowerCase());if(t){if(!tokens.includes(t))tokens.push(t);return " ";}return m;}).replace(/\s+/g," ").trim();
  return {tokens:tokens.slice(0,6),free};
}
// Automatic, never-repeating direction: 2-3 niche-compatible tokens + framing, pose/camera angle and lighting variants.
export const FRAMINGS=Object.freeze(["wide environmental framing with generous space around the product","medium framing, product slightly off-center on a rule-of-thirds line","tight close framing filling the frame with the product","centered hero framing with strong depth layers","diagonal composition leading the eye to the product","low foreground framing with out-of-focus foreground elements"]);
export const POSES=Object.freeze(["camera at eye level, straight on","camera slightly above looking down about 30 degrees","low camera looking up about 15 degrees","three-quarter angle from the left","three-quarter angle from the right","over-the-shoulder perspective"]);
export const LIGHTS=Object.freeze(["warm key light from the left with cool rim light","soft overhead light with a gentle gradient background","backlight halo with a soft front fill","hard directional side light with deep sculpting shadows","even luminous high-key lighting","low-key light with a single glowing accent"]);
export function nicheKind(niche) {
  return /moda|roupa|biqu|praia|rel[oó]gio|joia|j[oó]ia|[oó]culos|bolsa|cal[cç]ad|t[eê]nis|sapat|vestu|acess[oó]ri|fitness|esport/i.test(String(niche||""))?"w":"t";
}
export const variationKey=v=>(v.human?"H":"P")+[...v.tokens].sort().join("+")+"|"+v.frame+"|"+v.pose+"|"+v.light;
// rng: () => [0,1). used: Set/array of previously used keys. Returns a combination not present in `used` (best effort after many tries).
export function pickVariation(niche,used=[],rng=Math.random,lastHuman) {
  const kind=nicheKind(niche), seen=new Set(used);
  const human=typeof lastHuman==="boolean"?!lastHuman:rng()<.5;
  const pool=TOKENS.filter(t=>(t.kind==="a"||t.kind===kind)&&(human||!HUMAN_TOKENS.includes(t.name)));
  const int=n=>Math.min(n-1,Math.floor(rng()*n));
  let v=null;
  for(let i=0;i<500;i++){
    const n=2+int(2), names=[], cats=new Set();
    for(let g=0;g<40&&names.length<n;g++){const t=pool[int(pool.length)];if(!names.includes(t.name)&&!cats.has(t.cat)){names.push(t.name);cats.add(t.cat);}}
    v={human,tokens:names,frame:int(FRAMINGS.length),pose:int(POSES.length),light:int(LIGHTS.length)};
    if(!seen.has(variationKey(v)))break;
  }
  return v;
}
export function cleanVariation(v) {
  if(!v||typeof v!=="object"||!Array.isArray(v.tokens)) return null;
  const tokens=[...new Set(v.tokens.map(x=>String(x)).filter(x=>TOKEN_BY_NAME.has(x.toLowerCase())))].slice(0,3).map(x=>TOKEN_BY_NAME.get(x.toLowerCase()).name);
  const ix=(x,n)=>Number.isInteger(x)&&x>=0&&x<n?x:0;
  return {human:typeof v.human==="boolean"?v.human:undefined,tokens,frame:ix(v.frame,FRAMINGS.length),pose:ix(v.pose,POSES.length),light:ix(v.light,LIGHTS.length)};
}
export function directionBlock(brief,variation,ugc="auto") {
  const p=parseBrief(brief), lines=[];
  if(ugc==="without_ugc") p.tokens=p.tokens.filter(t=>!HUMAN_TOKENS.includes(t.name));
  const picked=p.tokens.length?p.tokens:(variation?variation.tokens.map(n=>TOKEN_BY_NAME.get(n.toLowerCase())).filter(t=>ugc!=="without_ugc"||!HUMAN_TOKENS.includes(t.name)):[]);
  if(picked.length) lines.push("ART DIRECTION TOKENS (apply all, combined coherently): "+picked.map(t=>t.name.slice(1)+" = "+t.en).join("; ")+".");
  if(!picked.length&&!variation){} 
  if(!p.tokens.length&&variation) lines.push("UNIQUE VARIATION (this poster must look clearly different from previous ones): "+FRAMINGS[variation.frame]+"; "+POSES[variation.pose]+"; "+LIGHTS[variation.light]+".");
  return {text:lines.join("\n"),free:p.free};
}
