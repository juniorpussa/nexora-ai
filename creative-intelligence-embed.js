// NEXORA.AI -> 🎨 Creative Studio embutido na tela principal.
// Loaded by index.html with ONE <script> tag. It adds a tab to the existing mode bar and a full-width panel that hosts
// /creative-intelligence.html (same origin, so the user's session is shared). It only READS the page:
//   Hero PNG (window.__nxHeroPngDataUrl, once sanitized), the uploaded photo, #inlineProductName,
//   #productDetailHint (visual description detected by the app) and NEXORA_GET_NICHE_PROFILE() (detected niche).
// It never calls setMode, never edits the video DOM/state and never makes a network or paid call: hiding the video UI is
// pure CSS (body.nx-ci-open), so any running video job and every field keep their state.
(function () {
  "use strict";
  var FRAME_SRC = "/creative-intelligence.html?embed=1&v=15";
  var frame = null, panel = null, tab = null, nav = null, ready = false, opened = false, timer = 0, lastSig = "", lastInfo = "";
  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e && typeof e.value === "string" ? e.value.trim() : ""; }

  var CSS = [
    ".nx-ci-tab{background:linear-gradient(155deg,rgba(167,139,250,.22),rgba(11,24,20,.96));border:1.5px solid #a78bfa;border-radius:var(--radius-md,12px);padding:12px 14px;cursor:pointer;text-align:left;color:#e9e3ff;display:flex;flex-direction:column;gap:3px;min-height:66px;position:relative;font:inherit;transition:transform .14s ease,box-shadow .16s ease}",
    ".nx-ci-tab:hover{transform:translateY(-1px);box-shadow:0 8px 24px rgba(167,139,250,.22)}",
    ".nx-ci-tab strong{display:flex;align-items:center;gap:6px;font-size:13.5px;font-weight:800;color:#fff}",
    ".nx-ci-tab small{font-size:11px;color:#c4b5fd;line-height:1.3}",
    ".nx-ci-tab .nx-ci-new{position:absolute;top:-8px;right:10px;background:#a78bfa;color:#140b2e;font-size:9.5px;font-weight:900;letter-spacing:.06em;border-radius:999px;padding:2px 8px}",
    ".nx-ci-tab.active{box-shadow:0 0 0 1px rgba(167,139,250,.5),0 8px 24px rgba(167,139,250,.28)}",
    "@media(min-width:1081px){.mode-switch.nx-ci-six{grid-template-columns:repeat(6,1fr)}}",
    "@media(max-width:750px){.nx-ci-tab{min-width:148px;flex:0 0 auto;scroll-snap-align:start;padding:10px 12px;min-height:58px}}",
    "#nxCiPanel{background:var(--bg-surface,#0f1a17);border:1.5px solid #a78bfa;border-radius:14px;overflow:hidden;margin-bottom:18px}",
    "#nxCiPanel[hidden]{display:none!important}",
    ".nx-ci-bar{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:10px 14px;border-bottom:1px solid rgba(167,139,250,.35);background:rgba(167,139,250,.08)}",
    ".nx-ci-bar strong{color:#fff;font-size:14px}.nx-ci-info{color:#c4b5fd;font-size:12.5px;flex:1;min-width:200px}",
    ".nx-ci-bar button{background:#1d2c40;color:#e9edf5;border:1px solid #435167;border-radius:9px;padding:7px 12px;font-weight:700;cursor:pointer}",
    "#nxCiFrame{display:block;width:100%;height:1100px;border:0;background:#0b1017}",
    // Hide the video studio (pure CSS, state untouched) while the Creative Studio is open.
    "body.nx-ci-open main.shell>:not(nav.mode-switch):not(#nxCiPanel){display:none!important}",
    "body.nx-ci-open #nxMobileDock{display:none!important}",
    "body.nx-ci-open .mode-btn.active{border-color:var(--border,#243230);background:var(--bg-surface,#0f1a17);box-shadow:none;color:var(--text-soft,#9fb3ad)}",
    "body.nx-ci-open .mode-btn.active small{color:var(--text-muted,#7c918b)}"
  ].join("\n");

  function niche(name) {
    try {
      var p = typeof window.NEXORA_GET_NICHE_PROFILE === "function" ? window.NEXORA_GET_NICHE_PROFILE() : null;
      // "universal" is the app's generic fallback profile (not a real niche): ignore it and infer from the name instead.
      if (p && p.nome && !/universal/i.test(String(p.id || "") + " " + String(p.nome))) return String(p.nome);
    } catch (e) {}
    try { if (typeof window.__ciInferNiche === "function") return window.__ciInferNiche(name) || ""; } catch (e) {}
    return "";
  }
  // Fallback while the Hero PNG is still processing: the photo the user uploaded / imported.
  function photoSig() {
    var f = $("productImg") && $("productImg").files && $("productImg").files[0];
    if (f) return "f:" + f.name + ":" + f.size + ":" + f.lastModified;
    var t = $("thumbPreview");
    if (t && t.complete && t.naturalWidth > 0 && t.src) return "t:" + t.src.length + ":" + t.src.slice(-40);
    return "";
  }
  function readPhoto() {
    return new Promise(function (resolve) {
      var f = $("productImg") && $("productImg").files && $("productImg").files[0];
      if (f) {
        var r = new FileReader();
        r.onload = function () { resolve(String(r.result || "")); };
        r.onerror = function () { resolve(""); };
        r.readAsDataURL(f);
        return;
      }
      var t = $("thumbPreview");
      try {
        if (t && t.complete && t.naturalWidth > 0) {
          if (/^data:image\//.test(t.src)) return resolve(t.src);
          var c = document.createElement("canvas");
          c.width = t.naturalWidth; c.height = t.naturalHeight;
          c.getContext("2d").drawImage(t, 0, 0);
          return resolve(c.toDataURL("image/png"));
        }
      } catch (e) {}
      resolve("");
    });
  }
  function heroReady() {
    var h = window.__nxHeroPngDataUrl;
    return typeof h === "string" && h.length > 100 && h.length < 14000000 && window.__nxHeroCleanOk === true ? h : "";
  }
  function setInfo(text) {
    if (text === lastInfo) return;
    lastInfo = text;
    var el = $("nxCiInfo"); if (el) el.textContent = text;
  }
  var busy = false;
  async function sendHandoff() {
    if (!opened || !ready || !frame || !frame.contentWindow || busy) return;
    var owner=window.NexoraSaas?.getMediaOwner?.();if(!owner)return;
    busy = true;
    try {
      var name = val("inlineProductName"), visual = val("productDetailHint"), n = niche(name);
      var hero = heroReady(), kind = hero ? "hero" : "photo", sig = [owner,name, visual, n, hero ? "h:" + hero.length + ":" + hero.slice(-48) : "p:" + photoSig()].join("|");
      if (sig === lastSig) return;
      var data = hero || (photoSig() ? await readPhoto() : "");
      if(owner!==window.NexoraSaas?.getMediaOwner?.())return;
      lastSig = sig;
      frame.contentWindow.postMessage({ v: 2,owner:owner, type: "nx-ci-handoff", name: name, niche: n, visual: visual, image: data ? { data: data, kind: kind } : null, productContext: data ? window.NX_ML_CONTEXT_FOR?.(data) : null }, location.origin);
      setInfo(data
        ? "Herdado do NEXORA: " + (kind === "hero" ? "Hero PNG higienizado" : "foto original (o Hero ainda está processando — troca sozinho quando ficar pronto)") + (name ? " · " + name : "") + (n ? " · nicho: " + n : "") + (visual ? " · descrição visual" : "")
        : "Envie a foto ou o link do produto na tela principal; os dados aparecem aqui automaticamente.");
    } catch (e) {} finally { busy = false; }
  }
  function openStudio() {
    if (opened) return;
    opened = true;
    document.body.classList.add("nx-ci-open");
    panel.hidden = false; tab.classList.add("active");
    if (!frame.getAttribute("src") || frame.getAttribute("src") === "about:blank") frame.setAttribute("src", FRAME_SRC);
    lastSig = ""; sendHandoff();
    timer = setInterval(sendHandoff, 1500);
    try { panel.scrollIntoView({ block: "start" }); } catch (e) {}
  }
  function closeStudio() {
    if (!opened) return;
    opened = false;
    document.body.classList.remove("nx-ci-open");
    panel.hidden = true; tab.classList.remove("active");
    clearInterval(timer);
  }
  function build() {
    nav = document.querySelector("nav.mode-switch");
    var shell = document.querySelector("main.shell");
    if (!nav || !shell || $("nxCiTab")) return;
    var style = document.createElement("style"); style.id = "nxCiStyle"; style.textContent = CSS; document.head.appendChild(style);
    tab = document.createElement("button");
    tab.type = "button"; tab.id = "nxCiTab"; tab.className = "nx-ci-tab";
    tab.innerHTML = '<span class="nx-ci-new">NOVO</span><strong>🎨 Creative Studio</strong><small>Anúncio 9:16 • 4:5 • 1:1 • 16:9 com texto editável</small>';
    nav.appendChild(tab); nav.classList.add("nx-ci-six");
    panel = document.createElement("section");
    panel.id = "nxCiPanel"; panel.hidden = true; panel.setAttribute("aria-label", "Creative Studio");
    panel.innerHTML = '<div class="nx-ci-bar"><strong>🎨 Creative Studio</strong><span class="nx-ci-info" id="nxCiInfo" role="status" aria-live="polite"></span><button type="button" id="nxCiBack">← Voltar ao estúdio de vídeo</button></div><iframe id="nxCiFrame" title="Creative Studio" loading="lazy" allow="clipboard-write"></iframe>';
    nav.insertAdjacentElement("afterend", panel);
    frame = $("nxCiFrame");
    tab.addEventListener("click", openStudio);
    $("nxCiBack").addEventListener("click", closeStudio);
    // Any other mode button simply leaves the Creative Studio; its own handler (setMode) still runs untouched.
    nav.addEventListener("click", function (ev) { var b = ev.target && ev.target.closest && ev.target.closest("button"); if (b && b !== tab && opened) closeStudio(); }, true);
    window.addEventListener("message", function (ev) {
      if (ev.origin !== location.origin || !frame || ev.source !== frame.contentWindow) return;
      var m = ev.data; if (!m || typeof m !== "object") return;
      if (m.type === "nx-ci-ready") { ready = true; lastSig = ""; sendHandoff(); }
      else if (m.type === "nx-ci-height" && Number.isFinite(m.h)) frame.style.height = Math.max(700, Math.min(6000, Math.ceil(m.h))) + "px";
    });
    window.__nxCreativeStudio = { open: openStudio, close: closeStudio };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
