/* NEXORA.AI — interações leves da apresentação (spotlight, inclinação 3D suave, cena por ponteiro).
   Sem bibliotecas. Respeita prefers-reduced-motion. Apenas decorativo: não altera navegação, créditos nem geração. */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");
  var fine = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)");
  function root() { return document.getElementById("nxLanding"); }

  function bind(el, tilt, max) {
    if (el.__nxPrem) return; el.__nxPrem = 1;
    var raf = 0, ev = null;
    function apply() {
      raf = 0; if (!ev) return;
      var r = el.getBoundingClientRect(); if (!r.width) return;
      var x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
      el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      if (tilt && !(reduce && reduce.matches)) {
        el.style.setProperty("--ry", ((x - .5) * 2 * max).toFixed(2) + "deg");
        el.style.setProperty("--rx", ((.5 - y) * 2 * max).toFixed(2) + "deg");
      }
    }
    el.addEventListener("pointermove", function (e) { ev = e; if (!raf) raf = requestAnimationFrame(apply); }, { passive: true });
    el.addEventListener("pointerleave", function () {
      ev = null; el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
    });
  }

  function scene(aud) {
    if (aud.__nxScene) return; aud.__nxScene = 1;
    var sc = aud.querySelector(".nx-scene"), raf = 0, ev = null;
    aud.addEventListener("pointermove", function (e) {
      ev = e; if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0; if (!ev) return;
        var r = aud.getBoundingClientRect(); if (!r.width) return;
        var x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        aud.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        aud.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        if (sc && !(reduce && reduce.matches)) {
          sc.style.setProperty("--sx", ((x - .5) * 2).toFixed(2));
          sc.style.setProperty("--sy", ((y - .5) * 2).toFixed(2));
        }
      });
    }, { passive: true });
    aud.addEventListener("pointerleave", function () { if (sc) { sc.style.setProperty("--sx", "0"); sc.style.setProperty("--sy", "0"); } });
  }


  // ---------- imagem do Cinema Engine por idioma (texto incorporado na arte; sem a imagem do idioma, mantém o cartão textual traduzido) ----------
  function cineSync() {
    var L = root(), c = L && L.querySelector(".nx-bcard.c4"); if (!c) return;
    var lang = (window.nxI18n && window.nxI18n.lang) || "pt"; if (!/^(pt|en|es)$/.test(lang)) lang = "pt";
    var img = c.querySelector(".nx-cine-img");
    if (!img) { img = document.createElement("img"); img.className = "nx-cine-img"; img.decoding = "async"; img.draggable = false; img.alt = ""; c.insertBefore(img, c.firstChild); }
    if (img.getAttribute("data-l") === lang) return; img.setAttribute("data-l", lang);
    var t = new Image(), src = "./showcase/cinema-engine-" + lang + ".png";
    t.onload = function () { if (img.getAttribute("data-l") !== lang) return; img.src = src; c.classList.add("has-cine-img"); };
    t.onerror = function () { if (img.getAttribute("data-l") !== lang) return; c.classList.remove("has-cine-img"); img.removeAttribute("src"); };
    t.src = src;
  }
  // ---------- galeria: revelação dos textos ao entrar na tela ----------
  function galReveal() {
    var L = root(); if (!L) return;
    var items = L.querySelectorAll(".nx-gal-i"); if (!items.length) return;
    if (!("IntersectionObserver" in window) || (reduce && reduce.matches)) { Array.prototype.forEach.call(items, function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { threshold: .35 });
    Array.prototype.forEach.call(items, function (e, i) { e.style.transitionDelay = ""; if (!e.__nxIo) { e.__nxIo = 1; io.observe(e); } });
  }
  // ---------- iPhone da cena "Afiliados": toca só quando visível (mudo, loop); capa enquanto carrega ----------
  function ipxPlay() {
    var L = root(), v = L && L.querySelector(".ipx-v"); if (!v || v.__nxIpx) return; v.__nxIpx = 1;
    v.muted = true; v.loop = true;
    v.addEventListener("playing", function () { v.classList.add("on"); });
    v.addEventListener("pause", function () { /* mantém último quadro visível, sem tela preta */ });
    var sc = L.querySelector(".sc0");
    function want(vis) { var active = sc && sc.classList.contains("on"); if (vis && active && !document.hidden && !(reduce && reduce.matches)) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { try { v.pause(); } catch (e) {} } }
    var vis = false;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; want(vis); }, { threshold: .25 }).observe(v);
    if (sc) new MutationObserver(function () { want(vis); }).observe(sc, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", function () { want(vis); });
    if (reduce && reduce.matches) v.classList.remove("on");
  }

  function init() {
    var L = root(); if (!L || L.__nxPremInit) return;
    L.__nxPremInit = 1;
    if (!fine || fine.matches) {
    Array.prototype.forEach.call(L.querySelectorAll(".nx-sstep"), function (e) { bind(e, true, 5); });
    Array.prototype.forEach.call(L.querySelectorAll(".nx-bento6 .nx-bcard"), function (e) { bind(e, true, 3.5); });
    Array.prototype.forEach.call(L.querySelectorAll(".nx-gal-i"), function (e) { bind(e, true, 4); });
    Array.prototype.forEach.call(L.querySelectorAll(".nx-aud"), scene);
    }
    cineSync(); galReveal(); ipxPlay();
    new MutationObserver(cineSync).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    document.addEventListener("click", function () { setTimeout(cineSync, 120); }, true);
  }

  // a apresentação é (re)construída dinamicamente: observa e reaplica quando surgir
  init();
  var mo = new MutationObserver(function () { var L = root(); if (L && !L.__nxPremInit) init(); });
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("load", init);
})();

/* ===== Idioma central + registro por produção + aviso prévio de limitação (sem cobrança) =====
   A interface (i18n.js) é PT/EN/ES. Os motores de produção (roteiro, ganchos, narração TTS, legendas, textos de criativos) hoje só geram PT-BR.
   Por isso: (1) todo pedido a /api/generate leva o campo `lang` (registro do idioma de cada produção, ignorado pelos motores atuais);
   (2) antes de iniciar uma geração com idioma ≠ PT, o usuário é avisado da limitação e só segue após escolher Português — nada é cobrado nem gerado no idioma errado. */
(function () {
  "use strict";
  function lang() { var l = (window.nxI18n && window.nxI18n.lang) || "pt"; return /^(pt|en|es)$/.test(l) ? l : "pt"; }
  /* Prontidão por idioma. `implemented` = código pronto e testado SEM custo (roteiro, catálogo de vozes, TTS/ASR por idioma no servidor).
     `homologated` = validado com saída REAL paga (narração + legenda + MP4). Enquanto homologated[l] for false, a geração é bloqueada com aviso (sem cobrança).
     Para liberar um idioma, o proprietário autoriza os testes pagos e muda homologated.en / homologated.es para true. */
  window.NX_LANG = { get: lang, implemented: { pt: true, en: true, es: true }, homologated: { pt: true, en: false, es: false }, engines: { script: ["pt", "en", "es"], tts: ["pt", "en", "es"], captions: ["pt", "en", "es"], stills: ["pt"] }, supports: function (engine) { return (this.engines[engine] || []).indexOf(lang()) >= 0; } };
  var of = window.fetch;
  window.fetch = function (input, init) {
    try {
      var url = typeof input === "string" ? input : (input && input.url) || "";
      if (/\/api\/generate(\?|$)/.test(url) && init && typeof init.body === "string" && init.body.charAt(0) === "{") { var b = JSON.parse(init.body); if (b && typeof b === "object" && !b.lang) { b.lang = lang(); b.nx_lang_ui = lang(); init = Object.assign({}, init, { body: JSON.stringify(b) }); } }
    } catch (e) {}
    return of.call(window, input, init);
  };
  var MSG = {
    en: "Language notice: EN-US production (scripts, narration, captions) is built but not yet validated with real paid output, so full production is only enabled in Brazilian Portuguese for now. Nothing has been generated or charged.\n\nSwitch to Portuguese (PT-BR) and generate now?\n(Cancel keeps your language and does not start any production.)",
    es: "Aviso de idioma: la producción en español (guiones, narración, subtítulos) está construida pero aún no se validó con resultados reales de pago, por lo que la producción completa solo está habilitada en portugués de Brasil por ahora. No se ha generado ni cobrado nada.\n\n¿Cambiar a Portugués (PT-BR) y generar ahora?\n(Cancelar mantiene tu idioma y no inicia ninguna producción.)"
  };
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("#btnBuild, #btnBuildMirror, #btnDockBuild, .nx-qs-btn") : null; if (!t) return;
    var l = lang(); if (l === "pt" || t.__nxLangOk || (window.NX_LANG.homologated && window.NX_LANG.homologated[l])) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var ok = false; try { ok = window.confirm(MSG[l] || MSG.en); } catch (x) {}
    if (!ok) return;
    try { window.nxI18n.set("pt"); } catch (x) {}
    t.__nxLangOk = true; setTimeout(function () { try { t.click(); } finally { t.__nxLangOk = false; } }, 250);
  }, true);
})();

/* ===== Gerador de roteiro EN/ES (motor AIDA localizado; GRATUITO, local) =====
   Carrega sob demanda (só quando o idioma ≠ PT) a biblioteca + pacote de idiomas + motor e passa a responder window.buildAidaScript no idioma da interface.
   Em PT nada muda (função original). Se o motor ainda não carregou, devolve "" em vez de misturar com português. */
(function () {
  "use strict";
  var loading = null, orig = null, wrapped = false;
  function lang() { var l = (window.nxI18n && window.nxI18n.lang) || "pt"; return /^(pt|en|es)$/.test(l) ? l : "pt"; }
  function load(src) { return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function ensure() {
    if (window.NX_HV_AIDA && window.NX_AIDA_I18N) return Promise.resolve();
    if (loading) return loading;
    loading = load("./hidden-aida-library.js?v=1").then(function () { return load("./hidden-aida-i18n.js?v=1"); }).then(function () { return load("./hidden-aida-engine.js?v=1"); }).catch(function () { loading = null; });
    return loading;
  }
  function build(prod, sec, l) {
    var A = window.NX_HV_AIDA; if (!A) return "";
    var r = A.buildAidaScript({ title: String(prod || "").trim(), description: "", category: "" }, Number(sec) || 10, { lang: l, seed: String(prod || "") + "|" + Date.now() % 9973 });
    return r && r.ok ? r.text : "";
  }
  window.NX_SCRIPT_I18N = { ensure: ensure, build: function (p, s, l) { return build(p, s, l || lang()); } };
  function wrap() {
    if (wrapped || typeof window.buildAidaScript !== "function") return; wrapped = true; orig = window.buildAidaScript;
    var f = function (prod, sec) { var l = lang(); if (l === "pt") return orig.apply(this, arguments); ensure(); return build(prod, sec, l); };
    f.__nxLang = true; window.buildAidaScript = f;
  }
  function onLang() { if (lang() !== "pt") ensure(); }
  window.addEventListener("load", function () { setTimeout(function () { wrap(); onLang(); }, 1500); });
  new MutationObserver(onLang).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
