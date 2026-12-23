/* NEXORA Local Image — processing on the user's device, no provider calls. */
(function (root) {
  'use strict';
  const MAX_FILE = 5 * 1024 * 1024, MAX_PIXELS = 12000000, MAX_SIDE = 4096;
  const TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
  function dimensions(w, h, scale) {
    if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 || w * h > MAX_PIXELS || Math.max(w,h) > MAX_SIDE) throw new Error('Imagem muito grande. Limite: 12 MP e 4096 px por lado.');
    if (![1,2].includes(scale)) throw new Error('Escala inválida.');
    if (w*scale > MAX_SIDE || h*scale > MAX_SIDE || w*h*scale*scale > MAX_PIXELS) throw new Error('A ampliação ultrapassa o limite. Escolha tamanho original.');
    return {width:w*scale,height:h*scale};
  }
  // Small luminance-only unsharp, with clipping and transparent-edge protection.
  // Changes one common RGB offset, never the alpha/mask or the original asset.
  function sharpen(source, width, height) {
    if (!(source instanceof Uint8ClampedArray) || source.length !== width*height*4) throw new Error('Pixels inválidos.');
    const dst = new Uint8ClampedArray(source), stride = width*4;
    const y = (i) => (54*source[i]+183*source[i+1]+19*source[i+2])/256;
    for (let row=1; row<height-1; row++) for (let col=1; col<width-1; col++) {
      const i = row*stride+col*4;
      if (source[i+3]!==255 || source[i-1]!==255 || source[i+7]!==255 || source[i-stride+3]!==255 || source[i+stride+3]!==255) continue;
      let d = (y(i)-(y(i-4)+y(i+4)+y(i-stride)+y(i+stride))/4)*0.28;
      if (Math.abs(d)<1.25) continue;
      d = Math.round(Math.max(-7, Math.min(7,d)));
      d = Math.max(-Math.min(source[i],source[i+1],source[i+2]),Math.min(255-Math.max(source[i],source[i+1],source[i+2]),d));
      for(let c=0;c<3;c++) dst[i+c] = source[i+c]+d;
    }
    return dst;
  }
  function canvas(w,h){ const c = document.createElement('canvas'); c.width=w;c.height=h;return c; }
  function png(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('Falha na exportação PNG.')),'image/png'));}
  async function open(file){
    if (!file || !TYPES.has(file.type) || !file.size || file.size > MAX_FILE) throw new Error('Selecione uma imagem JPG, PNG ou WebP de até 5 MB.');
    if (typeof createImageBitmap !== 'function') throw new Error('Navegador incompatível. Use Chrome ou Edge atualizado.');
    const bitmap = await createImageBitmap(file);
    try { dimensions(bitmap.width,bitmap.height,1); return bitmap; } catch(e){bitmap.close();throw e;}
  }
  async function enhance(bitmap, scale, useSharpen) {
    const t0=performance.now(), {width,height}=dimensions(bitmap.width,bitmap.height,scale);
    const c=canvas(width,height), g=c.getContext('2d',{willReadFrequently:!!useSharpen});
    if(!g) throw new Error('Canvas indisponível.');
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(bitmap,0,0,width,height);
    if(useSharpen){const img=g.getImageData(0,0,width,height);img.data.set(sharpen(img.data,width,height));g.putImageData(img,0,0);}
    const blob=await png(c);
    c.width=1;c.height=1;
    return {blob,width,height,elapsedMs:Math.round(performance.now()-t0),externalProviderCalls:0};
  }
  const api={MAX_FILE,MAX_PIXELS,MAX_SIDE,dimensions,sharpen,open,enhance};
  if(typeof module==='object'&&module.exports) module.exports=api; else root.NX_LOCAL_IMAGE=api;
})(typeof window!=='undefined'?window:globalThis);
