// NEXORA -> Criativos inteligentes: READ-ONLY bridge. Loaded by index.html with one <script> tag.
// It only observes the already-sanitized Hero PNG (window.__nxHeroPngDataUrl) and the product name field,
// and copies them into a separate IndexedDB ("ci_handoff") for creative-intelligence.html.
// It never writes to the video pipeline, never calls a network or paid API, and never throws into the page.
(function () {
  "use strict";
  var last = "";
  function open(cb) {
    try {
      var req = indexedDB.open("ci_handoff", 1);
      req.onupgradeneeded = function () { req.result.createObjectStore("h"); };
      req.onsuccess = function () { cb(req.result); };
    } catch (e) {}
  }
  function save(hero) {
    var field = document.getElementById("inlineProductName");
    var rec = { hero: hero, name: field && field.value ? String(field.value).slice(0, 120) : "", ts: Date.now() };
    open(function (db) {
      try { db.transaction("h", "readwrite").objectStore("h").put(rec, "latest"); } catch (e) {}
    });
  }
  setInterval(function () {
    try {
      var hero = window.__nxHeroPngDataUrl;
      if (typeof hero !== "string" || hero.length < 100 || hero.length > 14000000) return;
      var sig = hero.length + ":" + hero.slice(-48);
      if (sig === last) return;
      last = sig;
      save(hero);
    } catch (e) {}
  }, 3000);
})();
