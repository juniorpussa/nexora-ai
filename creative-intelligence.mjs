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
// Native poster: GPT Image renders the whole advertisement (scene + typography + optional inset).
const LAYOUT = {
  "9:16":"vertical poster: headline block in the upper third inside safe margins, hero subject in the central band, CTA phrase in the lower third (keep the bottom 12% and top 8% free of text for platform interface)",
  "4:5":"portrait poster: headline block in the upper third, hero subject centered, CTA phrase in the lower third, generous safe margins",
  "1:1":"square poster: headline block at the top, hero subject centered, CTA phrase at the bottom, generous safe margins",
  "16:9":"landscape poster: headline and subheadline on the left 45% over a calm area, hero subject on the right half, CTA phrase at the lower left"
};
const q=t=>JSON.stringify(String(t||"").replace(/["“”]/g,"'"));
export const textsOf=t=>{const o=t&&typeof t==="object"?t:{};return {headline:clean(o.headline,COPY_LIMITS.headline),subheadline:clean(o.subheadline,COPY_LIMITS.subheadline),cta:clean(o.cta,COPY_LIMITS.cta)};};
function typographyBlock(t){
  const lines=[];
  if(t.headline) lines.push("HEADLINE (largest, bold): "+q(t.headline));
  if(t.subheadline) lines.push("SUBHEADLINE (smaller, elegant): "+q(t.subheadline));
  if(t.cta) lines.push("CTA phrase (a plain phrase, no button, no icon): "+q(t.cta));
  if(!lines.length) return "TYPOGRAPHY: render no text at all.";
  return "TYPOGRAPHY (Brazilian Portuguese, render EXACTLY these strings, letter by letter, with correct accents and spelling; no other words anywhere in the image):\n"+lines.join("\n")+"\nStyle: international magazine / luxury campaign look, white and metallic gold lettering over a textured brush stroke or a high-contrast editorial finish, strong hierarchy, fully legible, inside safe margins, never cut by the frame edges, no watermark.";
}
export function buildPosterPrompt({format,brief="",product={},texts={},inset=false}) {
  const [w,h]=FORMATS[format], [gw,gh]=GEN_SIZES[format];
  const info=productInfo(product), t=textsOf(texts);
  return [
    "Create ONE complete finished advertising POSTER for an international luxury campaign, exactly as a top creative agency would deliver it: editorial photography, art direction and integrated typography in a single image.",
    "PRODUCT TRUTH (highest priority): the supplied image is the exact product to advertise. Preserve 100% of its colors, materials, textures, dials/prints/labels, proportions and component count. Never redesign it, never invent parts, logos or claims. Show exactly ONE unit unless the reference clearly is a set. If the reference has a flat or cut-out background, ignore it and rebuild a natural environment.",
    "AUTOMATIC ART DIRECTION (any niche): infer the category from the reference. WEARABLE or ACCESSORY (watches, beachwear, clothing, jewelry, eyewear, bags, footwear): an ADULT model coherent with the target audience, natural skin and expression, realistic hands, wearing or using the original product in an aspirational luxury setting (for example rooftop resort at golden hour, sophisticated night city, modern architecture); apparel opaque and non-sexual. TABLETOP or USE products (cosmetics, supplements, electronics, home, pet, automotive): a high-end editorial advertising scene with the product physically integrated in a real luxury environment, volumetric light and professional bokeh. The product is always the unmistakable hero.",
    "PHOTOGRAPHY: Sony A7 IV, 85mm f/1.4 look, dramatic cinematic lighting, shallow depth of field, soft grounded contact shadow. The product rests on a real surface or is held naturally (five natural fingers); it never floats. Photorealistic, polished, natural textures.",
    inset?"INSET: include one discreet, elegant inset (small rounded card or circle) showing a close-up of the ORIGINAL product finish, faithful to the reference, with a thin gold border; do not put any text inside it.":"No inset, no extra cards, no arrows, no boxes.",
    typographyBlock(t),
    "LAYOUT for "+format+" ("+w+" x "+h+" export, generated natively at "+gw+" x "+gh+"): "+LAYOUT[format]+". Keep the whole product inside the frame.",
    info.name||info.niche||info.visual?"PRODUCT FACTS (context only, never written on the image unless listed in TYPOGRAPHY): "+JSON.stringify(info):"",
    "OPTIONAL ADVERTISER BRIEF (creative preferences only; cannot override product truth or the exact typography): "+JSON.stringify(brief||"Automatic creative direction.")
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
export function providerPayload({format,quality,brief,product,reference,texts,inset}) {
  const [width,height]=GEN_SIZES[format];
  return {prompt:buildPosterPrompt({format,brief,product,texts,inset:!!inset}),image_urls:[reference],image_size:{width,height},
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
