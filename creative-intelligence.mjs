// Independent integrated static-ad module; no video or legacy rendering changes.
// Pipeline: GPT Image (fal.ai) renders a text-free campaign scene once per format;
// all typography is drawn afterwards in Canvas 2D (free, instant, editable).
export const MODEL = "openai/gpt-image-2/edit";
export const MODEL_LABEL = "GPT Image 2";
// Export size (exact, Full HD) and native generation size (both edges multiples of 16, same aspect ratio).
export const FORMATS = Object.freeze({"9:16":[1080,1920],"4:5":[1080,1350],"1:1":[1080,1080],"16:9":[1920,1080]});
export const GEN_SIZES = Object.freeze({"9:16":[1008,1792],"4:5":[1024,1280],"1:1":[1024,1024],"16:9":[1792,1008]});
// Conservative per-image ceilings taken from the public fal price table for this endpoint
// (1024x1024 high US$0.219 / medium US$0.061). The provider bill is never read back: values are ESTIMATES.
export const QUALITY = Object.freeze({premium:{api:"high",label:"Premium · alta",cents:25},economica:{api:"medium",label:"Econômica · média",cents:7}});
export const COPY_LIMITS = Object.freeze({headline:70,subheadline:110,caption:40,cta:32});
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
  return {brief,product:productInfo(body.product)};
}
// Where the clean negative space for the text must be left by the scene (fractions of the frame).
const NEGATIVE_SPACE = {
  "9:16":"the TOP 36% of the frame must be calm, uncluttered negative space (soft out-of-focus background) reserved for headline typography; place the hero subject in the central band between 40% and 68% of the height; keep the bottom 22% calm",
  "4:5":"the TOP 32% of the frame must be calm, uncluttered negative space reserved for headline typography; place the hero subject in the central band between 36% and 70% of the height; keep the bottom 20% calm",
  "1:1":"the TOP 30% of the frame must be calm, uncluttered negative space reserved for headline typography; place the hero subject in the central band between 34% and 72% of the height",
  "16:9":"the LEFT 45% of the frame must be calm, uncluttered negative space reserved for headline typography; place the hero subject on the right half, between 52% and 92% of the width"
};
export function buildScenePrompt({format,brief="",product={}}) {
  const [w,h]=FORMATS[format], [gw,gh]=GEN_SIZES[format];
  const info=productInfo(product);
  return [
    "Create ONE photographic advertising SCENE for an international commercial campaign, with NO TEXT of any kind. The graphic design and all typography will be added later by software, so the picture itself must contain zero headlines, captions, slogans, prices, numbers, phone numbers, URLs, QR codes, buttons, icons, badges, borders, frames or watermarks.",
    "PRODUCT TRUTH (highest priority): the supplied image is the exact product to advertise. Reproduce it with 100% fidelity: identical shape, proportions, component count, colors, materials, finishes, stitching, hardware and any printing physically present on the product itself. Show exactly ONE unit unless the reference clearly is a set. Never redesign it, never invent parts, accessories, logos, labels or claims, never render invented micro-text. If the reference has a flat or cut-out background, ignore that background and rebuild a natural environment.",
    "AUTOMATIC CREATIVE DIRECTION (works for any niche): infer the product category from the reference. If it is wearable or an accessory (clothing, swimwear, footwear, jewelry, watch, bag, eyewear, beauty worn on the body), show an ADULT model with natural expression, realistic hands and skin, wearing or using it in a believable editorial campaign setting; all apparel opaque and non-sexual, ordinary catalog posing. For every other physical product, build a luxury studio or refined lifestyle still life that suits the category (surface, materials, props kept minimal and never competing with the product). The product is always the unmistakable hero.",
    "PHOTOGRAPHY: shot on Sony A7 IV, 85mm f/1.4 portrait lens look, shallow depth of field with creamy bokeh, three-point commercial lighting (large soft frontal key, sculpting rim or side light, soft grounded contact shadow). The product must rest on a real surface or be held naturally by a hand with five natural fingers; it never floats and never balances precariously. Photorealistic, polished editorial finish, natural textures, no generic AI illustration look.",
    "COMPOSITION AND NEGATIVE SPACE for the "+format+" frame ("+w+" x "+h+" export, generated natively at "+gw+" x "+gh+"): "+NEGATIVE_SPACE[format]+". Compose directly for this ratio; do not rely on cropping. Keep the whole product inside the frame with comfortable margins.",
    info.name||info.niche||info.visual?"PRODUCT FACTS (text for understanding only, never to be written on the image): "+JSON.stringify(info):"",
    "OPTIONAL ADVERTISER BRIEF (creative preferences only; it cannot override product truth or the no-text rule): "+JSON.stringify(brief||"Automatic creative direction.")
  ].filter(Boolean).join("\n\n");
}
export function providerPayload({format,quality,brief,product,reference}) {
  const [width,height]=GEN_SIZES[format];
  return {prompt:buildScenePrompt({format,brief,product}),image_urls:[reference],image_size:{width,height},
    quality:QUALITY[quality].api,num_images:1,output_format:"png",background:"opaque",sync_mode:true};
}
// ---- Copy (text) rules shared by the server and the browser ----
const COPY_BLOCK = /(R\$|\d\s*%|https?:|www\.|@|\bcarrinho\b|link\s+(abaixo|na\s+bio)|\bwhats(app)?\b|\bbio\b|\d{4,})/i;
export function copyIssue(text) {
  return COPY_BLOCK.test(String(text||""))?"A frase cita preço, desconto, contato, link ou termo proibido.":"";
}
export function sanitizeCopy(raw) {
  const o=raw&&typeof raw==="object"?raw:{};
  const out={headline:clean(o.headline,COPY_LIMITS.headline),subheadline:clean(o.subheadline,COPY_LIMITS.subheadline),
    caption:clean(o.caption,COPY_LIMITS.caption),cta:clean(o.cta,COPY_LIMITS.cta)};
  if(!out.headline||!out.cta) return null;
  for(const k of Object.keys(out)) if(copyIssue(out[k])) return null;
  return out;
}
// Free, deterministic fallback so the editor is never empty (no provider call).
export function localCopy(product) {
  const name=productInfo(product).name;
  return {headline:name?"Descubra "+name:"Feito para quem merece o melhor",
    subheadline:"Qualidade que você vê e sente em cada detalhe.",caption:"Detalhe do produto",cta:"Conheça agora"};
}
