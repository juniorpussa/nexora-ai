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

  function init() {
    var L = root(); if (!L || L.__nxPremInit) return;
    if (fine && !fine.matches) return;
    L.__nxPremInit = 1;
    Array.prototype.forEach.call(L.querySelectorAll(".nx-sstep"), function (e) { bind(e, true, 5); });
    Array.prototype.forEach.call(L.querySelectorAll(".nx-bento6 .nx-bcard"), function (e) { bind(e, true, 3.5); });
    Array.prototype.forEach.call(L.querySelectorAll(".nx-gal-i"), function (e) { bind(e, true, 4); });
    Array.prototype.forEach.call(L.querySelectorAll(".nx-aud"), scene);
  }

  // a apresentação é (re)construída dinamicamente: observa e reaplica quando surgir
  init();
  var mo = new MutationObserver(function () { var L = root(); if (L && !L.__nxPremInit) init(); });
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("load", init);
})();
