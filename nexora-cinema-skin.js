/* NEXORA CINEMA SKIN — comportamento da camada visual (aurora, spotlight magnético, tilt 3D e Hero).
 * 100% não-invasivo: só ADICIONA elementos próprios (prefixo nx-cin/nx-hero); não lê nem altera IDs, handlers, payloads ou créditos dos motores. */
(function () {
  "use strict";
  if (window.__nxCinSkin) return; window.__nxCinSkin = true;
  var doc = document, reduce = false, fine = true;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; fine = window.matchMedia("(pointer: fine)").matches; } catch (e) {}

  function fonts() { // Google Fonts sem bloquear a renderização
    if (doc.getElementById("nxCinFonts")) return;
    var l = doc.createElement("link"); l.id = "nxCinFonts"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
    doc.head.appendChild(l);
  }
  function background() {
    if (doc.getElementById("nxCinBg")) return;
    var d = doc.createElement("div"); d.id = "nxCinBg"; d.className = "nx-cin-bg"; d.setAttribute("aria-hidden", "true");
    d.innerHTML = '<i class="a1"></i><i class="a2"></i><i class="a3"></i><div class="dots"></div><div class="grid"></div>';
    doc.body.insertBefore(d, doc.body.firstChild);
  }
  // Spotlight magnético: um único listener delegado, throttled por rAF (60fps)
  function spotlight() {
    if (!fine || reduce) return;
    var raf = 0, ev = null;
    doc.addEventListener("pointermove", function (e) { ev = e; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    function tick() {
      raf = 0; if (!ev || !ev.target || !ev.target.closest) return;
      var c = ev.target.closest(".card, .nx-glass"); if (!c) return;
      var r = c.getBoundingClientRect(); c.style.setProperty("--mx", (ev.clientX - r.left) + "px"); c.style.setProperty("--my", (ev.clientY - r.top) + "px");
    }
    doc.addEventListener("pointerout", function (e) { var c = e.target && e.target.closest && e.target.closest(".card, .nx-glass"); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty("--mx"); c.style.removeProperty("--my"); } }, { passive: true });
  }
  function tilt(card) {
    if (!fine || reduce) return;
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.setProperty("--ry", (x * 16).toFixed(1) + "deg"); card.style.setProperty("--rx", (-y * 14).toFixed(1) + "deg");
    }, { passive: true });
    card.addEventListener("pointerleave", function () { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); });
  }
  function hero() {
    if (doc.getElementById("nxCinHero")) return;
    var main = doc.querySelector("main.shell, main"); if (!main) return;
    var min = true; try { min = localStorage.getItem("nxCinHeroMin") !== "0"; } catch (e) {} // compacto por padrão: o estúdio sobe para o topo
    var h = doc.createElement("section"); h.id = "nxCinHero"; h.className = "nx-hero"; h.setAttribute("data-min", min ? "1" : "0");
    h.innerHTML =
      '<div class="nx-hero-top"><span class="nx-hero-badge">✦ ESTÚDIO AUDIOVISUAL DE IA • PADRÃO MUNDIAL</span><button type="button" class="nx-hero-min" aria-expanded="' + (min ? "false" : "true") + '">' + (min ? "Expandir" : "Minimizar") + "</button></div>" +
      '<div class="nx-hero-body">' +
      '<h2 class="nx-hero-title">Transforme uma simples foto em um Comercial Cinematográfico Viral em segundos.</h2>' +
      '<div class="nx-hero-pills"><span class="nx-hero-pill">🎬 Vídeo 9:16 com Narração &amp; Trilha</span><span class="nx-hero-pill">🎨 Criativos Estáticos de Alta Conversão</span><span class="nx-hero-pill">📲 Publicação Automática em 4 Redes</span></div>' +
      '<div class="nx-flow">' +
      '<div class="nx-flow-card"><span class="nx-flow-ico">📸</span><b>Foto Simples</b><small>Um clique de upload</small></div><span class="nx-flow-arrow" aria-hidden="true">➜</span>' +
      '<div class="nx-flow-card"><span class="nx-flow-ico">🧠</span><b>Roteiro + Cena 3D</b><small>Direção de arte por IA</small></div><span class="nx-flow-arrow" aria-hidden="true">➜</span>' +
      '<div class="nx-flow-card"><span class="nx-flow-ico">🎞️</span><b>Comercial Pronto</b><small>Pronto para publicar</small></div>' +
      "</div></div>";
    main.insertBefore(h, main.firstChild);
    var btn = h.querySelector(".nx-hero-min");
    btn.addEventListener("click", function () {
      var m = h.getAttribute("data-min") !== "1"; h.setAttribute("data-min", m ? "1" : "0");
      btn.textContent = m ? "Expandir" : "Minimizar"; btn.setAttribute("aria-expanded", m ? "false" : "true");
      try { localStorage.setItem("nxCinHeroMin", m ? "1" : "0"); } catch (e) {}
    });
    Array.prototype.forEach.call(h.querySelectorAll(".nx-flow-card"), tilt);
  }
  // ---- limpeza: cabeçalho único (logo vai para a barra de conta/créditos) e opções secundárias dentro do acordeão avançado ----
  function unifyHeader() {
    var bar = doc.getElementById("nxExecTopBar"), brand = doc.querySelector("header.navbar .brand-wrap, .nx-exec-left .brand-wrap");
    var left = bar && bar.querySelector(".nx-exec-left"); if (!left || !brand) return false;
    if (!left.contains(brand)) left.insertBefore(brand, left.firstChild);
    doc.documentElement.classList.add("nx-clean"); return true;
  }
  var ADV_IDS = ["nxAltSidesBox", "nxMotorCustoBox", "nxSubOptionsGrid", "nxProExtrasDetails"];
  function moveAdvanced() {
    var wrap = doc.getElementById("slaBarWrap"), body = wrap && wrap.querySelector(".adv-body"); if (!body) return false;
    if (!wrap.getAttribute("data-nx-closed")) { wrap.open = false; wrap.setAttribute("data-nx-closed", "1"); } // fechado por padrão
    var all = true;
    ADV_IDS.forEach(function (id) { var e = doc.getElementById(id); if (!e) { all = false; return; } if (e.parentNode !== body) body.appendChild(e); }); // mover mantém IDs, listeners e valores
    return all;
  }
  function retry(fn, ms, max) { var n = 0, t = setInterval(function () { n++; var ok = false; try { ok = fn(); } catch (e) {} if (ok || n >= max) clearInterval(t); }, ms); }
  function init() { try { fonts(); background(); spotlight(); hero(); unifyHeader() || retry(unifyHeader, 300, 40); moveAdvanced() || retry(moveAdvanced, 500, 40); } catch (e) { if (window.console) console.warn("nexora-cinema-skin:", e); } }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
})();
