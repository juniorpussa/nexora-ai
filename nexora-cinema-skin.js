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
  // ---- Landing Page imersiva: visitantes (não logados) ou botão "Apresentação"/logo; usuário logado entra direto no estúdio ----
  var logged = false, forced = null, seenEmail = false;
  function loggedHint() { try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^sb-.+-auth-token$/.test(k) && localStorage.getItem(k)) return true; } } catch (e) {} return false; }
  function applyLanding() {
    var on = forced === null ? !logged : forced;
    doc.documentElement.classList.toggle("nx-landing-on", on); doc.documentElement.classList.toggle("nx-logged", logged);
  }
  function setLogged(v) { if (v === logged) return; logged = v; forced = null; applyLanding(); }
  function watchSession() {
    var bar = doc.getElementById("nxExecTopBar"); if (!bar) return false;
    function check() { var e = doc.getElementById("nxExecUserEmail"), has = !!(e && e.textContent.trim()); if (has) { seenEmail = true; setLogged(true); } else if (seenEmail) { seenEmail = false; setLogged(false); } }
    try { new MutationObserver(check).observe(bar, { childList: true, subtree: true, characterData: true }); } catch (e) {}
    check(); return true;
  }
  function openStudio() {
    var sw = doc.querySelector(".mode-switch");
    if (!logged && window.NexoraSaas && window.NexoraSaas.openAuthModal) { try { window.NexoraSaas.openAuthModal("login"); } catch (e) {} }
    if (logged) { forced = false; applyLanding(); }
    if (sw && sw.scrollIntoView) sw.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  function showLanding() { forced = true; applyLanding(); try { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); } catch (e) { window.scrollTo(0, 0); } }
  function landing() {
    if (doc.getElementById("nxLanding")) return;
    var main = doc.querySelector("main.shell, main"); if (!main) return;
    var L = doc.createElement("section"); L.id = "nxLanding"; L.setAttribute("aria-label", "NEXORA.AI");
    L.innerHTML =
      '<div class="nx-land-logo"><svg viewBox="0 0 44 44" fill="none" aria-hidden="true"><defs><linearGradient id="nxLandGrad" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#7C3AED"/><stop offset="100%" stop-color="#06B6D4"/></linearGradient></defs>' +
      '<rect x="2" y="2" width="40" height="40" rx="12" fill="#0B1324" stroke="url(#nxLandGrad)" stroke-width="2.2"/><path d="M13 30V14L23.5 26.5V14" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M27.5 16.5L34.5 22L27.5 27.5V16.5Z" fill="url(#nxLandGrad)"/></svg></div>' +
      '<div class="nx-land-brand">NEXORA.AI</div>' +
      '<h2 class="nx-land-title">Transforme produtos em campanhas. Da foto de produto à campanha completa.</h2>' +
      '<p class="nx-land-sub">Envie uma foto e receba vídeo, criativos e publicação — tudo em um só estúdio.</p>' +
      '<div><button type="button" class="btn-generate nx-cin-cta nx-land-cta" id="nxLandCta">Acessar Estúdio</button><button type="button" class="nx-land-close" id="nxLandClose">Voltar ao Estúdio</button></div>' +
      '<div class="nx-land-stage">' +
      '<div class="nx-land-node"><span class="ico">📸</span><b>Foto de Produto</b><small>Envie uma única foto</small></div><span class="nx-land-arrow" aria-hidden="true">➜</span>' +
      '<div class="nx-land-node"><div class="nx-film" aria-hidden="true"><i></i><i></i><i></i></div><b>Rolo de Filme • Cenas 3D</b><small>Roteiro, voz, trilha e cenas</small></div><span class="nx-land-arrow" aria-hidden="true">➜</span>' +
      '<div class="nx-land-node"><span class="ico">🎞️</span><b>Comercial Pronto + Publicação em 4 Redes</b><small>YouTube • Instagram • TikTok • Facebook</small></div>' +
      '</div>' +
      '<div class="nx-land-pillars">' +
      '<div class="nx-pillar"><span class="ico">🎬</span><h3>Cinema Engine</h3><em>Vídeos 9:16</em><p>Comerciais verticais com narração, trilha, legendas e cenas 3D adaptadas ao nicho do produto.</p></div>' +
      '<div class="nx-pillar"><span class="ico">🎨</span><h3>Creative Studio</h3><em>Criativos &amp; Thumbnails</em><p>Imagens publicitárias em vários formatos, com textos e chamadas totalmente editáveis.</p></div>' +
      '<div class="nx-pillar"><span class="ico">📲</span><h3>Publicação &amp; Agendamento</h3><em>4 Redes</em><p>Publique ou agende em YouTube, Instagram, TikTok e Facebook sem sair do estúdio.</p></div>' +
      '</div>';
    main.insertBefore(L, main.firstChild);
    L.querySelector("#nxLandCta").addEventListener("click", openStudio);
    L.querySelector("#nxLandClose").addEventListener("click", function () { forced = false; applyLanding(); var sw = doc.querySelector(".mode-switch"); if (sw && sw.scrollIntoView) sw.scrollIntoView({ block: "start" }); });
    Array.prototype.forEach.call(L.querySelectorAll(".nx-land-node"), tilt);
    Array.prototype.forEach.call(L.querySelectorAll(".nx-pillar"), function (c) { if (!fine || reduce) return; c.addEventListener("pointermove", function (e) { var r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px"); }, { passive: true }); });
    logged = loggedHint(); applyLanding();
    watchSession() || retry(watchSession, 300, 40);
    // botão "Apresentação" ao lado da logo + clique na logo reabrem a landing
    retry(function () {
      var left = doc.querySelector(".nx-exec-left"), brand = left && left.querySelector(".brand-wrap"); if (!left || !brand) return false;
      if (!left.querySelector(".nx-apres-btn")) { var b = doc.createElement("button"); b.type = "button"; b.className = "nx-apres-btn"; b.textContent = "Apresentação"; b.addEventListener("click", showLanding); brand.insertAdjacentElement("afterend", b); brand.addEventListener("click", showLanding); }
      return true;
    }, 300, 40);
  }
  function init() { try { fonts(); background(); spotlight(); hero(); landing(); unifyHeader() || retry(unifyHeader, 300, 40); moveAdvanced() || retry(moveAdvanced, 500, 40); } catch (e) { if (window.console) console.warn("nexora-cinema-skin:", e); } }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
})();
