/* NEXORA — iluminação reativa unificada: complemento não invasivo do Liquid Glass.
 * Apenas decoração local, sem alterar classes, geometria, conteúdo ou eventos de ação.
 * Dois overlays reutilizáveis, um RAF pendente, nenhum scan do documento a cada movimento. */
(function () {
  "use strict";
  if (window.__nxSiteGlow) return;
  window.__nxSiteGlow = true;
  const doc = document;
  const fine = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const ACTION = "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=menuitem],[role=option],[role=checkbox],[role=radio],[contenteditable=true],label[for]";
  const SURFACE = "section,article,aside,nav,header,footer,fieldset,dialog,figure,[role=dialog],[role=group],.card,.nx-bcard,.nx-pillar,.nx-legal-disclaimer,#nxGlobalLegalFooter,.nx-monitor,.preview-stage,.nx-studio-iphone,.nx-timeline,.upload-area,.sub-panel,.audio-panel,.adv-panel,.nx-bm-box,.nx-link-box,.nx-quick-summary,.nx-dur-pill,.nxl-glass,.nxl-feat li,.nxl-copy,.nxl-logo,.nx-fold1,.nx-gal-i,.nx-aud,.feature-bullets,.box-group,.req-box,.nx-qs-row,.site-footer";
  const MEDIA = "video,audio,canvas,img,iframe";
  const BLOCK = /^(DIV|LI|LABEL|P|H[1-6]|TD|TH|TR|FORM|DETAILS|SPAN|FIGCAPTION|BLOCKQUOTE)$/;
  const LEGAL = /\/(termos|privacidade)\.html$/i.test(location.pathname);
  const root = doc.documentElement;
  let point = null, raf = 0, layers = null;
  const px = x => x + "px";
  const rectHasPoint = (r, p) => r.width > 0 && r.height > 0 && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
  function glassAlready(el) {
    return (window.__nxCinSkin && !root.classList.contains("nx-landing-on") && el.matches(".card")) ||
      (window.__nxCinSkin && el.matches(".nx-bcard")) ||
      (el.__nxPrem && el.matches(".nx-pillar,.nx-gal-i,.nx-bcard")) ||
      (el.__nxScene && el.matches(".nx-aud"));
  }
  function painted(s) {
    return s.backgroundImage !== "none" && s.backgroundImage !== "" ||
      s.backgroundColor !== "transparent" && s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "" ||
      s.boxShadow !== "none" && s.boxShadow !== "" ||
      ["Top","Right","Bottom","Left"].some(k => parseFloat(s["border"+k+"Width"]) > 0 && s["border"+k+"Style"] !== "none" && s["border"+k+"Color"] !== "rgba(0, 0, 0, 0)" && s["border"+k+"Color"] !== "transparent");
  }
  // Procura somente o caminho real do ponteiro: controle + bloco mais próximo.
  // Isso alcança também biblioteca, filas, modais e cards inseridos depois do login.
  function targets(hit, p) {
    let action = hit.closest(ACTION), surface = null, medium = false, disabled = false;
    if (action && !rectHasPoint(action.getBoundingClientRect(), p)) action = null;
    if (action) disabled = action.matches(':disabled,[aria-disabled=true]');
    // Ignore icons and other decorative descendants of controls.
    for (let el = hit; el && el !== doc.body && el !== root; el = el.parentElement) {
      if (el.matches(MEDIA)) medium = true;
      if (el === action) break;
    }
    for (let el = action ? action.parentElement : hit; el && el !== doc.body && el !== root; el = el.parentElement) {
      if (!el.matches) continue;
      if (el.matches(MEDIA)) medium = true;
      if (el.matches(ACTION)) continue;
      if (el.matches(SURFACE) || BLOCK.test(el.tagName)) {
        const r = el.getBoundingClientRect();
        if (!rectHasPoint(r, p) || r.width < 20 || r.height < 14) continue;
        const s = getComputedStyle(el);
        if (el.matches(SURFACE) || painted(s) || (LEGAL && /^(P|H[1-6])$/.test(el.tagName))) {
          surface = el;
          break;
        }
      }
    }
    return { action, surface, medium, disabled };
  }
  function makeLayers() {
    const style = doc.createElement("style");
    style.id = "nx-site-glow-css";
    style.textContent = `
.nx-site-glow-layer {
  position:fixed!important; display:block; box-sizing:border-box!important;
  margin:0!important; padding:0!important; border:0!important;
  z-index:2147483646!important; pointer-events:none!important;
  user-select:none!important; overflow:hidden!important; visibility:hidden;
  left:0; top:0; width:0; height:0; opacity:calc(.75 * var(--nx-sg-opacity,1));
  background:radial-gradient(var(--nx-sg-radius,360px) circle at var(--nx-sg-x) var(--nx-sg-y),
    rgba(56,189,248,.16), rgba(139,92,246,.14) 45%, transparent 72%),
    linear-gradient(145deg,rgba(56,189,248,.035),rgba(139,92,246,.035))!important;
}
.nx-site-glow-layer[data-edge-only="1"] { background:transparent!important; }
.nx-site-glow-layer::after {
  content:""; position:absolute; inset:0; border-radius:inherit; padding:1px; pointer-events:none;
  background:radial-gradient(var(--nx-sg-border-radius,280px) circle at var(--nx-sg-x) var(--nx-sg-y),
    rgba(56,189,248,.95),rgba(139,92,246,.65) 45%,transparent 72%);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  -webkit-mask-composite:xor; mask-composite:exclude;
}
.nx-site-glow-layer[data-action="1"] { z-index:2147483647!important; }
@media (prefers-reduced-motion:reduce),(any-hover:none) {
  .nx-site-glow-layer { display:none!important; }
}`;
    doc.head.appendChild(style);
    return [0,1].map(i => {
      const el = doc.createElement("div");
      el.className = "nx-site-glow-layer";
      el.setAttribute("aria-hidden","true");
      el.setAttribute("data-action",String(i));
      doc.body.appendChild(el);
      return el;
    });
  }
  function hide() {
    if (layers) for (const el of layers) el.style.visibility = "hidden";
  }
  function clear() {
    point = null;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    hide();
  }
  // O recorte respeita os limites de containers roláveis e a própria janela.
  function clipping(el, r) {
    let l = Math.max(0,r.left), t = Math.max(0,r.top), rr = Math.min(root.clientWidth,r.right), b = Math.min(root.clientHeight,r.bottom);
    for (let a = el.parentElement; a && a !== doc.body && a !== root; a = a.parentElement) {
      const s = getComputedStyle(a);
      const cx = /hidden|clip|auto|scroll/.test(s.overflowX);
      const cy = /hidden|clip|auto|scroll/.test(s.overflowY);
      if (!cx && !cy) continue;
      const q = a.getBoundingClientRect();
      if (cx) { l=Math.max(l,q.left); rr=Math.min(rr,q.right); }
      if (cy) { t=Math.max(t,q.top); b=Math.min(b,q.bottom); }
    }
    return {l,t,r:rr,b};
  }
  function draw(layer, el, p, action, edgeOnly, disabled) {
    if (!el || glassAlready(el)) { layer.style.visibility="hidden"; return; }
    const r = el.getBoundingClientRect(), s = getComputedStyle(el), c = clipping(el,r);
    if (!rectHasPoint(r,p) || c.r <= c.l || c.b <= c.t || s.visibility !== "visible" ||
       p.x < c.l || p.x > c.r || p.y < c.t || p.y > c.b) {
      layer.style.visibility="hidden"; return;
    }
    // Não encobrir mídia nem aparência de campo em autofill. O anel fica fora do conteúdo.
    const edge = edgeOnly || (action && el.matches('input[type=password],input[type=checkbox],input[type=radio],input[type=range],input[type=color]'));
    layer.setAttribute("data-edge-only",edge?"1":"0");
    const z = layer.style;
    z.left=px(r.left); z.top=px(r.top); z.width=px(r.width); z.height=px(r.height);
    // getComputedStyle retorna os raios computados reais; links sem contorno recebem raio discreto.
    z.borderRadius=s.borderRadius === "0px" && action ? "4px" : s.borderRadius;
    z.clipPath="inset("+[c.t-r.top,r.right-c.r,r.bottom-c.b,c.l-r.left].map(n=>px(Math.max(0,n))).join(" ")+")";
    z.setProperty("--nx-sg-x",px(p.x-r.left));
    z.setProperty("--nx-sg-y",px(p.y-r.top));
    z.setProperty("--nx-sg-radius",px(action?Math.max(70,Math.min(220,Math.max(r.width,r.height))):360));
    z.setProperty("--nx-sg-border-radius",px(action?Math.max(70,Math.min(200,Math.max(r.width,r.height))):280));
    z.setProperty("--nx-sg-opacity",disabled?".42":"1");
    z.visibility="visible";
  }
  function frame() {
    raf=0;
    if (!point || !fine.matches || reduce.matches || doc.hidden) { hide(); return; }
    const p=point;
    const hit=doc.elementFromPoint(p.x,p.y);
    if(!hit || hit===root || hit===doc.body || hit.matches("iframe")) { hide(); return; }
    const found=targets(hit,p);
    if (!layers && (found.action || found.surface)) layers=makeLayers();
    if (!layers) return;
    draw(layers[0],found.surface,p,false,found.medium,false);
    draw(layers[1],found.action,p,true,false,found.disabled);
  }
  function schedule() { if (point && !raf) raf=requestAnimationFrame(frame); }
  function move(e) {
    if (!fine.matches || reduce.matches || e.pointerType==="touch" || e.buttons) { clear(); return; }
    point={x:e.clientX,y:e.clientY}; schedule();
  }
  // Só observa o ponteiro; não altera propagação, foco, navegação, geração ou valores.
  doc.addEventListener("pointermove",move,{passive:true,capture:true});
  doc.addEventListener("pointerover",move,{passive:true,capture:true});
  doc.addEventListener("pointerout",e=>{if(!e.relatedTarget)clear();},{passive:true,capture:true});
  root.addEventListener("pointerleave",clear,{passive:true});
  doc.addEventListener("pointercancel",clear,{passive:true});
  doc.addEventListener("pointerdown",clear,{passive:true,capture:true});
  doc.addEventListener("scroll",schedule,{passive:true,capture:true});
  window.addEventListener("resize",schedule,{passive:true});
  window.addEventListener("blur",clear);
  window.addEventListener("pagehide",clear);
  doc.addEventListener("visibilitychange",()=>{if(doc.hidden)clear();});
  // Quando o mouse fica parado durante a abertura de um menu/modal ou troca
  // de conteúdo, esconder a luz anterior. Sem observar atributos ou estilos
  // dos overlays, nem criar um loop contínuo.
  doc.addEventListener("click",clear,{capture:true,passive:true});
  for (const mq of [fine,reduce]) {
    if(mq.addEventListener)mq.addEventListener("change",clear);
    else if(mq.addListener)mq.addListener(clear);
  }
})();
