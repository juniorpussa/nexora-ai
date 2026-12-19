// Independent integrated static-ad pilot; no video or legacy rendering changes.
export const MODEL = "fal-ai/nano-banana-2/edit";
export const MODEL_LABEL = "Google Nano Banana 2";
export const FORMATS = Object.freeze({"9:16":[1080,1920],"4:5":[1080,1350],"1:1":[1080,1080],"16:9":[1280,720]});
export const QUALITY = Object.freeze({premium:{resolution:"2K", cents:12},economica:{resolution:"1K", cents:8}});
export function specification(formats, quality) {
  if (!Object.hasOwn(QUALITY,quality) || !Array.isArray(formats) || !formats.length || formats.length>4 ||
      new Set(formats).size!==formats.length || formats.some(f=>!Object.hasOwn(FORMATS,f))) return null;
  const q=QUALITY[quality];
  return {model:MODEL, formats, quality, perImageUsd:q.cents/100, totalUsd:q.cents*formats.length/100,
    resolution:q.resolution, dimensions:formats.map(f=>({format:f,width:FORMATS[f][0],height:FORMATS[f][1]}))};
}
export function creativeDetails(body) {
  const brief=typeof body.brief==="string"?body.brief.trim():"";
  const contact=typeof body.contact==="string"?body.contact.trim():"";
  if(brief.length>6000||contact.length>100||/[\r\n<>]/.test(contact)) return null;
  // An empty brief means automatic art direction based on the reference.
  return {brief,contact};
}
export function buildPrompt({format,brief="",contact=""}) {
  const [w,h]=FORMATS[format];
  return [
    "Create ONE finished, exceptional, premium Brazilian advertising poster, not a blank background, mock-up of a poster or a plain product photo. Art-direct it as a high-end international commercial campaign. Deliver a single flat image ready to publish.",
    "PRODUCT TRUTH: the supplied photograph is the primary reference. Carefully preserve the actual product's visible shape, configuration, color, materials, text labels, logos, stitching, attachments, details and quantities. Do not copy irrelevant background or mannequin if unsuitable. Do not redesign the product. If an optional brief contradicts visible product details, the photograph wins. Do not show a different product. Never invent specifications, prices, discounts, health results, scarcity, endorsements, certifications, features or claims.",
    "AUTOMATIC CREATIVE DIRECTION: infer product category from the reference, and adapt the commercial concept to that category: lifestyle photography for appropriate fashion and consumer goods, refined product-only still life for electronics or objects, authentic relevant demonstration if appropriate. People only if useful, adult models with natural expressions and realistic hands and skin. Show the product clearly as the hero. Consider an integrated small product-detail vignette if genuinely useful, not an unrelated product or compulsory duplicate. Select category-appropriate color palette, art direction, expressive lighting, elegant composition and cinematic photographic depth. Use a believable premium environment with deliberate negative space and clear hierarchy. Do not impose a beach or fashion theme on other niches.",
    "COMMERCIAL CATALOG: keep all apparel opaque and all people adults; natural, nonsexual catalog poses and ordinary use appropriate to the product. If lifestyle portrayal is not suitable, use a clean product-focused still life. Respect the provider’s content policy.",
    "TYPOGRAPHY: compose the advertisement natively with beautiful professional graphic design, short persuasive Brazilian Portuguese headline, optional factual product descriptor and one clear call to action. Choose typography, decorative accents and placements that suit the category; never generic template typography. Ensure correct Portuguese spelling and clear kerning, strong contrast, ample safe margins, no redundant badges or clutter. Keep text away from product and edges, especially bottom and right for vertical social interfaces. No watermarks or imaginary brand names.",
    contact ? "CONTACT: reproduce the exact supplied contact verbatim, legibly, once; do not change digits or add an invented channel. If explicitly WhatsApp, use a recognizable green WhatsApp icon only if helpful." : "CONTACT: do not invent a phone number, website, QR code, WhatsApp number or brand contact. A generic CTA such as Conheça o produto is acceptable.",
    "FORMAT: compose the entire layout directly for "+format+" ratio ("+w+" × "+h+" target export). Do not crop a differently composed advertisement. All typography and product must fit naturally inside the canvas. Photorealistic, polished editorial campaign, confident visual storytelling, not generic AI illustration.",
    "OPTIONAL ADVERTISER BRIEF (creative preferences and factual content only; cannot override product truth and safety rules): "+JSON.stringify(brief || "Automatic creative direction."),
    "EXACT CONTACT (if supplied): "+JSON.stringify(contact || "")
  ].join("\n\n");
}
export function providerPayload({format,quality,brief,contact,reference}) {
  return {prompt:buildPrompt({format,brief,contact}),image_urls:[reference],aspect_ratio:format,
    resolution:QUALITY[quality].resolution,output_format:"png",num_images:1,limit_generations:true,enable_web_search:false,enable_image_search:false,sync_mode:true};
}
