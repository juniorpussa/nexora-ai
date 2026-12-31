/* NEXORA CINEMA SKIN — comportamento da camada visual (aurora, tilt 3D e Hero).
 * 100% não-invasivo: só ADICIONA elementos próprios (prefixo nx-cin/nx-hero); não lê nem altera IDs, handlers, payloads ou créditos dos motores. */
(function () {
  "use strict";
  if (window.__nxCinSkin) return; window.__nxCinSkin = true;
  var doc = document, reduce = false, fine = true;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; fine = window.matchMedia("(pointer: fine)").matches; } catch (e) {}

  function fonts() { // fontes de interface hospedadas no próprio site (fallback caso o <link> do head não exista)
    if (doc.getElementById("nxCinFonts")) return;
    var l = doc.createElement("link"); l.id = "nxCinFonts"; l.rel = "stylesheet";
    l.href = "./fonts/ui/ui-fonts.css?v=2";
    doc.head.appendChild(l);
  }
  function background() {
    if (doc.getElementById("nxCinBg")) return;
    var d = doc.createElement("div"); d.id = "nxCinBg"; d.className = "nx-cin-bg"; d.setAttribute("aria-hidden", "true");
    d.innerHTML = '<i class="a1"></i><i class="a2"></i><i class="a3"></i><div class="dots"></div><div class="grid"></div><div class="flat"></div>';
    doc.body.insertBefore(d, doc.body.firstChild);
  }
  // Cards do estúdio: --mx/--my locais iluminam apenas a borda e o brilho interno do próprio card (nenhum elemento flutuante no ponteiro)
  function cardGlow() {
    if (!fine || reduce) return;
    var raf = 0, ev = null, cur = null;
    doc.addEventListener("pointermove", function (e) { ev = e; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    function tick() {
      raf = 0; if (!ev || !ev.target || !ev.target.closest) return;
      var c = ev.target.closest(".card"); if (cur && cur !== c) { cur.style.removeProperty("--mx"); cur.style.removeProperty("--my"); } cur = c; if (!c) return;
      var r = c.getBoundingClientRect(); c.style.setProperty("--mx", (ev.clientX - r.left) + "px"); c.style.setProperty("--my", (ev.clientY - r.top) + "px");
    }
    doc.documentElement.addEventListener("pointerleave", function () { if (cur) { cur.style.removeProperty("--mx"); cur.style.removeProperty("--my"); cur = null; } });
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
  // Separação real: com a apresentação ativa, tudo que é do estúdio recebe hidden+inert (sai do layout, do foco e da árvore de acessibilidade); no estúdio, a apresentação é que sai
  var lastOn = null;
  function sepSync() {
    var on = doc.documentElement.classList.contains("nx-landing-on");
    var studio = doc.querySelectorAll("main.shell > :not(#nxLanding), footer.site-footer, #nxGlobalLegalFooter, #nxRecBar");
    Array.prototype.forEach.call(studio, function (e) {
      if (on) {
        if (!e.hasAttribute("hidden")) {
          e.setAttribute("hidden", "");
          e.setAttribute("data-nx-lh", "1");
        }
        if (e.inert !== undefined && !e.inert) {
          e.inert = true;
          e.setAttribute("data-nx-li", "1");
        }
      } else {
        if (e.getAttribute("data-nx-lh") === "1") {
          e.removeAttribute("hidden");
          e.removeAttribute("data-nx-lh");
        }
        if (e.getAttribute("data-nx-li") === "1") {
          e.inert = false;
          e.removeAttribute("data-nx-li");
        }
      }
    });
    var L = doc.getElementById("nxLanding"); if (L) { if (on) { L.removeAttribute("hidden"); if (L.inert !== undefined) L.inert = false; } else { L.setAttribute("hidden", ""); if (L.inert !== undefined) L.inert = true; } }
  }
  window.NX_SEPARATE = sepSync;
  function applyLanding() {
    var on = forced === null ? !logged : forced;
    doc.documentElement.classList.toggle("nx-landing-on", on); doc.documentElement.classList.toggle("nx-logged", logged);
    sepSync();
    if (lastOn !== null && lastOn !== on) { try { window.scrollTo(0, 0); } catch (e) {} }  // troca de ambiente: sempre no topo da página de destino
    lastOn = on;
  }
  // Entrada no estúdio = ação explícita do usuário (ACESSAR STUDIO). Marca por aba (sessionStorage); novo login, logout e "Apresentação" a limpam
  function stGet() { try { return sessionStorage.getItem("nxStudioEntered") === "1"; } catch (e) { return false; } }
  function stSet(v) { try { if (v) sessionStorage.setItem("nxStudioEntered", "1"); else sessionStorage.removeItem("nxStudioEntered"); } catch (e) {} }
  function setLogged(v) { if (v === logged) return; logged = v; stSet(false); forced = v ? true : null; applyLanding(); if (v) { try { window.scrollTo(0, 0); } catch (e) {} } }  // login -> APRESENTAÇÃO (o estúdio só abre pelo ACESSAR STUDIO)
  function watchSession() {
    var bar = doc.getElementById("nxExecTopBar"); if (!bar) return false;
    function check() { var e = doc.getElementById("nxExecUserEmail"), has = !!(e && e.textContent.trim()); if (has) { seenEmail = true; setLogged(true); } else if (seenEmail) { seenEmail = false; setLogged(false); } }
    try { new MutationObserver(check).observe(bar, { childList: true, subtree: true, characterData: true }); } catch (e) {}
    check(); return true;
  }
  function openStudio() {
    // visitante: abre o login existente e permanece na apresentação; ao autenticar, setLogged(true) leva à apresentação (topo). Autenticado: entra direto
    if (!logged) { if (window.NexoraSaas && window.NexoraSaas.openAuthModal) { try { window.NexoraSaas.openAuthModal("login"); } catch (e) {} } return; }
    stSet(true); vt(function () { forced = false; applyLanding(); });
  }
  // O modal de login só pode abrir por ação do usuário: a varredura gratuita de produções (v5_start) devolve 401 a visitantes no carregamento e abria o modal sobre a Apresentação, bloqueando os cliques
  function loginGuard() {
    var ov = null;
    function watch() {
      if (ov) return true; ov = doc.getElementById("nxExecOverlay"); if (!ov) return false;
      var wasOpen = false;
      new MutationObserver(function () {
        // só a ABERTURA (fechado->aberto) sem gesto é barrada; reabrir/re-renderizar o login já aberto, ou um login restaurado/voluntário (data-nx-keep), nunca o fecha
        var isOpen = ov.classList.contains("open"), opened = isOpen && !wasOpen; wasOpen = isOpen;
        if (!opened || logged || ov.getAttribute("data-nx-keep") === "1") return;
        var g = window.NX_PAID && window.NX_PAID.gestureAt || 0;
        if (Date.now() - g > 2500 && doc.documentElement.classList.contains("nx-landing-on")) { try { window.NexoraSaas.closeModal(); } catch (e) { ov.classList.remove("open"); } }
      }).observe(ov, { attributes: true, attributeFilter: ["class"] });
      return true;
    }
    if (!watch()) { var n = 0, iv = setInterval(function () { if (watch() || ++n > 60) clearInterval(iv); }, 250); }
  }
  function showLanding() { stSet(false); vt(function () { forced = true; applyLanding(); }); try { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); } catch (e) { window.scrollTo(0, 0); } }
  function landing() {
    if (doc.getElementById("nxLanding")) return;
    var main = doc.querySelector("main.shell, main"); if (!main) return;
    var L = doc.createElement("section"); L.id = "nxLanding"; L.setAttribute("aria-label", "NEXORA.AI");
    var BOT = '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
    var BOTTLE = '<rect x="168" y="128" width="64" height="112" rx="14" fill="URL" /><rect x="188" y="100" width="24" height="32" rx="5" fill="URL2" /><rect x="183" y="82" width="34" height="22" rx="6" fill="URL3" />';
    var SVG_BEFORE = BOT + '<defs><linearGradient id="nxB1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8d0bf"/><stop offset="1" stop-color="#a99f8a"/></linearGradient><linearGradient id="nxB2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d8794"/><stop offset="1" stop-color="#5d6672"/></linearGradient></defs>' +
      '<rect width="400" height="300" fill="url(#nxB1)"/><rect y="236" width="400" height="64" fill="#8c826e"/><circle cx="62" cy="214" r="26" fill="#b4a98f"/><rect x="292" y="196" width="70" height="42" rx="6" fill="#9a907a"/><rect x="24" y="60" width="54" height="40" rx="4" fill="#c5bba5"/>' +
      BOTTLE.replace("URL3", "#4d5560").replace("URL2", "#6a737f").replace("URL", "url(#nxB2)") + '</svg>';
    var SVG_AFTER = BOT + '<defs><radialGradient id="nxA1" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#1a1f3a"/><stop offset="1" stop-color="#05060c"/></radialGradient><linearGradient id="nxA2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#93c5fd"/><stop offset=".5" stop-color="#3b82f6"/><stop offset="1" stop-color="#7c3aed"/></linearGradient><linearGradient id="nxA3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00f0ff" stop-opacity=".55"/><stop offset="1" stop-color="#00f0ff" stop-opacity="0"/></linearGradient></defs>' +
      '<rect width="400" height="300" fill="url(#nxA1)"/><polygon points="170,0 230,0 330,240 70,240" fill="url(#nxA3)" opacity=".5"/><ellipse cx="200" cy="244" rx="120" ry="16" fill="#7c3aed" opacity=".35"/><rect y="240" width="400" height="60" fill="#07080d" opacity=".85"/>' +
      '<g opacity=".35" transform="translate(0 480) scale(1 -1.0)"></g>' + BOTTLE.replace("URL3", "#c4b5fd").replace("URL2", "#93c5fd").replace("URL", "url(#nxA2)") +
      '<rect x="176" y="136" width="8" height="96" rx="4" fill="#fff" opacity=".35"/><circle cx="90" cy="70" r="2" fill="#00f0ff"/><circle cx="320" cy="110" r="2.4" fill="#a855f7"/><circle cx="52" cy="170" r="1.6" fill="#60a5fa"/><circle cx="352" cy="60" r="1.8" fill="#00f0ff"/></svg>';
    L.innerHTML =
      '<section class="nx-fold nx-fold1"><div class="nx-fold1-copy">' +
      '<div class="nx-land-logo"><svg viewBox="0 0 44 44" fill="none" aria-hidden="true"><defs><linearGradient id="nxLandGrad" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#7C3AED"/><stop offset="100%" stop-color="#00F0FF"/></linearGradient></defs>' +
      '<rect x="2" y="2" width="40" height="40" rx="12" fill="#0B1324" stroke="url(#nxLandGrad)" stroke-width="2.2"/><path d="M13 30V14L23.5 26.5V14" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M27.5 16.5L34.5 22L27.5 27.5V16.5Z" fill="url(#nxLandGrad)"/></svg></div>' +
      '<div class="nx-land-brand">NEXORA.AI</div>' +
      '<h2 class="nx-land-title">Transforme produtos em <em class="nx-serif">campanhas extraordinárias.</em></h2>' +
      '<p class="nx-land-sub">Da foto do produto ao comercial pronto e publicado: vídeo, criativos e distribuição em um só estúdio.</p>' +
      '<div class="nx-hero-cta"><button type="button" class="btn-generate nx-cin-cta nx-land-cta" id="nxLandCta">CONHEÇA A PLATAFORMA ↓</button><button type="button" class="nx-btn-glass" id="nxLandDemo">Ver Demo de 10s</button><button type="button" class="nx-land-close" id="nxLandClose">Voltar ao Estúdio</button></div>' +
      '</div><div class="nx-mock" aria-hidden="true"><div class="nx-mock-bar"><i></i><i></i><i></i></div><div class="nx-mock-body"><div class="nx-mock-side"><b></b><b></b><b></b><b></b></div><div class="nx-mock-phone"><span class="nx-mock-play"></span></div><div class="nx-mock-panel"><b></b><b></b><b class="s"></b><u></u></div></div><div class="nx-mock-tl"><i></i><i></i><i></i></div></div>' +
      '<div class="nx-viewer" id="nxViewer" role="img" aria-label="Estúdio 3D interativo"><canvas id="nxViewerCanvas"></canvas><div class="nx-viewer-hint">Arraste para girar</div></div></section>' +
      '<section class="nx-cred" aria-label="NEXORA.AI"><div><b class="nx-mono">1080×1920 Full HD · 30 FPS</b></div><div><b>20 formatos publicitários</b></div><div><b>Higienização fiel do produto</b></div><div><b>Publicação em 4 redes</b></div></section>' +
      '<section class="nx-story" id="nxStory" aria-label="Do produto à campanha"><div class="nx-story-sticky"><h3 class="nx-fold-title">Do produto à campanha</h3><div class="nx-story-steps">' +
      '<div class="nx-sstep" tabindex="0"><span class="n">01</span><span class="sfx sfx1" aria-hidden="true"><i class="ph"></i><i class="br a"></i><i class="br b"></i><i class="br c"></i><i class="br d"></i><i class="scan"></i></span><b>Fotografia Original</b><small>Seu produto, exatamente como ele é.</small></div>' +
      '<div class="nx-sstep" tabindex="0"><span class="n">02</span><span class="sfx sfx2" aria-hidden="true"><svg viewBox="0 0 120 56"><g class="lk"><path d="M14 40 40 14 64 34 92 12M40 14 56 48 64 34M64 34 102 44M56 48 102 44M14 40 56 48"/></g><g class="nd"><circle cx="14" cy="40" r="3"/><circle cx="40" cy="14" r="3.4"/><circle cx="64" cy="34" r="3.6"/><circle cx="92" cy="12" r="3"/><circle cx="56" cy="48" r="2.8"/><circle cx="102" cy="44" r="3.2"/></g></svg></span><b>Inteligência Artificial</b><small>Higieniza, roteiriza e dirige a cena.</small></div>' +
      '<div class="nx-sstep" tabindex="0"><span class="n">03</span><span class="sfx sfx3" aria-hidden="true"><i class="fr"><i class="pl"></i></i><i class="bar"></i></span><b>Criativo Cinematográfico</b><small>Vídeo 9:16 e criativos prontos.</small></div>' +
      '<div class="nx-sstep" tabindex="0"><span class="n">04</span><span class="sfx sfx4" aria-hidden="true"><i class="hub"></i><i class="p p1"><svg viewBox="0 0 16 16"><path fill="currentColor" d="M9 2v8.2a2.8 2.8 0 1 1-2-2.7V5.4a5.6 5.6 0 1 0 5 5.5V6.2c.9.7 1.9 1 3 1V4.4c-1.8-.1-3-1.3-3.3-2.4z"/></svg></i><i class="p p2"><svg viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" rx="3.6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="2.8" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="11.7" cy="4.3" r=".9" fill="currentColor"/></svg></i><i class="p p3"><svg viewBox="0 0 16 16"><rect x="1" y="3.5" width="14" height="9" rx="2.6" fill="currentColor"/><path d="M6.7 6v4l3.4-2z" fill="#0b1020"/></svg></i><i class="p p4"><svg viewBox="0 0 16 16"><path fill="currentColor" d="M9.2 14V8.6h1.8l.3-2.1H9.2V5.2c0-.6.2-1 1-1h1.1V2.3c-.3 0-.9-.1-1.6-.1C8.1 2.2 7 3.2 7 5v1.5H5.2v2.1H7V14z"/></svg></i></span><b>Campanha Publicitária</b><small>Publique ou agende em 4 redes.</small></div>' +
      '</div><div class="nx-story-bar"><i></i><span class="pw"><span class="pulse"></span></span><b class="dot d1"></b><b class="dot d2"></b><b class="dot d3"></b><b class="dot d4"></b></div></div></section>' +
      '<section class="nx-fold nx-fold2"><h3 class="nx-fold-title">Tudo o que sua campanha precisa</h3><div class="nx-bento nx-bento6">' +
      '<div class="nx-bcard c4"><i class="nx-cine-bg" aria-hidden="true"></i><i class="nx-cine-shade" aria-hidden="true"></i><span class="ico">🎬</span><h3>Cinema Engine</h3><em>Vídeos 9:16</em><p>Comerciais de 10s em 9:16 Full HD, com narração e legendas em português, inglês e espanhol, trilha e efeitos sonoros.</p></div>' +
      '<div class="nx-bcard c1"><span class="bfx fx-imp" aria-hidden="true"><i class="doc d1"></i><i class="doc d2"></i><i class="doc d3"></i><i class="tray"></i></span><span class="ico">📥</span><h3>Importação</h3><p>Envie a foto ou cole o link do produto. Importe também vídeos prontos para adicionar voz e legenda.</p></div>' +
      '<div class="nx-bcard c2"><span class="bfx fx-hig" aria-hidden="true"><i class="chk"></i><i class="obj"></i><i class="swp"></i></span><span class="ico">✨</span><h3>Higienização Fiel</h3><p>Remove fundo e ruídos preservando o produto exatamente como ele é, sem deformar nem inventar detalhes.</p></div>' +
      '<div class="nx-bcard c3"><span class="bfx fx-rot" aria-hidden="true"><i class="ln l1"></i><i class="ln l2"></i><i class="ln l3"></i><i class="cr"></i></span><span class="ico">✍️</span><h3>Motor de Roteiros</h3><p>Roteiros persuasivos únicos, com gancho e chamada para ação adaptados ao produto.</p></div>' +
      '<div class="nx-bcard c5"><span class="bfx fx-cre" aria-hidden="true"><i class="fm a"></i><i class="fm b"></i><i class="fm c"></i></span><span class="ico">🎨</span><h3>Creative Studio</h3><p>Criativos e thumbnails em vários formatos, com textos editáveis na zona segura.</p></div>' +
      '<div class="nx-bcard c6"><span class="bfx fx-bib" aria-hidden="true"><i class="sq s1"></i><i class="sq s2"></i><i class="sq s3"></i><i class="sq s4"></i><i class="sq s5"></i><i class="sq s6"></i><i class="fd"></i></span><span class="ico">🗂️</span><h3>Biblioteca Inteligente</h3><p>Tudo o que você gera fica salvo para reutilizar sem gastar créditos de novo.</p></div>' +
      '</div></section>' +
      '<section class="nx-fold nx-fold3" id="nxCmpSection"><h3 class="nx-fold-title">Antes vs. Depois</h3><p class="nx-fold-sub">Arraste para comparar a foto simples com o anúncio pronto.</p>' +
      '<div class="nx-ba"><div class="nx-ba-left"><div class="nx-cmp" style="--pos:50%"><div class="nx-cmp-layer">' + SVG_BEFORE + '</div><div class="nx-cmp-layer nx-cmp-after">' + SVG_AFTER + '</div>' +
      '<span class="nx-cmp-tag l">Antes</span><span class="nx-cmp-tag r">Depois</span><span class="nx-cmp-line"><i></i></span>' +
      '<input type="range" min="0" max="100" value="50" id="nxCmpRange" class="nx-cmp-range" aria-label="Comparar antes e depois"></div>' +
      '<p class="nx-fold-note">Ilustração demonstrativa.</p></div>' +
      '<div class="nx-ba-right nx-gal" role="list" aria-label="Galeria de produtos"><figure class="nx-gal-i g1" role="listitem"><img src="./showcase/bg-watch.webp" alt="Relógio esqueletizado em cenário cinematográfico" decoding="async"><figcaption class="nx-gal-t"><b>O TEMPO É SEU.</b><span>Presença em cada detalhe.</span></figcaption></figure><figure class="nx-gal-i g2" role="listitem"><img src="./showcase/bg-headphone.webp" alt="Headphone premium em cenário cinematográfico" decoding="async"><figcaption class="nx-gal-t"><b>SINTA CADA DETALHE.</b><span>Transforme o som em experiência.</span></figcaption></figure><figure class="nx-gal-i g3" role="listitem"><img src="./showcase/bg-styler.webp" alt="Modelador de cabelo com acessórios em cenário cinematográfico" decoding="async"><figcaption class="nx-gal-t"><b>ESTILO EM TRANSFORMAÇÃO.</b><span>Beleza que chama atenção.</span></figcaption></figure></div></div></section>' +
      '<section class="nx-fold nx-fold4"><h3 class="nx-fold-title">Para quem é a NEXORA.AI</h3>' +
      '<div class="nx-aud"><div class="nx-aud-main"><div class="nx-tabs" role="tablist"><button type="button" role="tab" class="nx-tab on" data-t="0" aria-selected="true">Afiliados</button><button type="button" role="tab" class="nx-tab" data-t="1" aria-selected="false">Lojistas</button><button type="button" role="tab" class="nx-tab" data-t="2" aria-selected="false">Influenciadores</button><button type="button" role="tab" class="nx-tab" data-t="3" aria-selected="false">Agências</button><button type="button" role="tab" class="nx-tab" data-t="4" aria-selected="false">Gestores de Tráfego</button></div>' +
      '<div class="nx-tabpane on" role="tabpanel"><h4>Venda mais com vídeos prontos para o seu link.</h4><p>Crie comerciais 9:16 com narração para os produtos que você divulga, sem editar nada.</p><ul><li>Envie a foto ou cole o link</li><li>Narração e legendas automáticas</li><li>Pronto para TikTok, Reels e Shorts</li></ul></div>' +
      '<div class="nx-tabpane" role="tabpanel"><h4>Transforme o catálogo em anúncios profissionais.</h4><p>Mantenha o produto fiel à foto original, com cenas e criativos de estúdio.</p><ul><li>Higienização fiel do produto</li><li>Criativos em vários formatos</li><li>Biblioteca para reutilizar</li></ul></div>' +
      '<div class="nx-tabpane" role="tabpanel"><h4>Conteúdo de produto com visual de estúdio, sem equipe.</h4><p>Produza vídeos e imagens de alto nível e publique direto nas suas redes.</p><ul><li>Cenas 3D e trilha por nicho</li><li>Voz em português, inglês e espanhol</li><li>Publicação e agendamento</li></ul></div>' +
      '<div class="nx-tabpane" role="tabpanel"><h4>Entregue mais campanhas por cliente.</h4><p>Um fluxo único do vídeo à publicação, com tudo salvo na biblioteca.</p><ul><li>Vídeo, criativos e thumbnails</li><li>Agendamento em 4 redes</li><li>Controle de créditos transparente</li></ul></div>' +
      '<div class="nx-tabpane" role="tabpanel"><h4>Teste variações de criativos com rapidez.</h4><p>Gere novas versões de vídeo e imagem para cada público e cada rede.</p><ul><li>Variações por nicho</li><li>Formatos para cada plataforma</li><li>Reaproveitamento sem custo extra</li></ul></div>' +
      '</div>' + '<div class="nx-scene" aria-hidden="true"><div class="nx-sc sc0 on"><i class="lk"></i><i class="ar a1"></i><i class="ipx"><span class="ipx-fr"><img class="ipx-poster" src="./showcase/poster-1-v2.webp" alt="" decoding="async"><video class="ipx-v" muted loop playsinline preload="auto" poster="./showcase/poster-1-v2.webp" src="./showcase/demo-1-v2.mp4" tabindex="-1"></video><span class="ipx-isl"></span><span class="ipx-gl"></span></span><span class="ipx-bt b1"></span><span class="ipx-bt b2"></span><span class="ipx-bt b3"></span></i><i class="ar a2"></i><i class="cart"></i><i class="run"></i></div><div class="nx-sc sc1"><i class="t t1"></i><i class="t t2"></i><i class="t t3"></i><i class="t t4"></i><i class="t t5"></i><i class="t t6"></i></div><div class="nx-sc sc2"><i class="ph"><b></b></i><i class="hr h1">♥</i><i class="hr h2">♥</i><i class="hr h3">★</i></div><div class="nx-sc sc3"><i class="cd c1"></i><i class="cd c2"></i><i class="cd c3"></i></div><div class="nx-sc sc4"><i class="vr v1"><b></b><b></b><b></b></i><i class="vr v2"><b></b><b></b><b></b></i><i class="vr v3"><b></b><b></b><b></b></i></div></div></div>' +
      '</section>' +
      '<section class="nx-final-cta" aria-label="Acessar o estúdio"><div class="nx-final-glow" aria-hidden="true"></div><button type="button" class="nx-final-btn" id="nxLandFinal"><span class="lb">ACESSAR STUDIO</span><svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></section>' +
      '<section class="nx-fold nx-footer"><div class="nx-trust"><span>🔒 Pagamentos seguros via Stripe</span><span>🛡️ Estorno automático de créditos em caso de falha</span><span>👁️ Você vê o custo em créditos antes de gerar</span><span>🔐 Login seguro</span></div>' +
      '<div class="nx-foot-links"><b>NEXORA.AI</b><a href="./termos.html" rel="noopener">Termos de Uso</a><a href="./privacidade.html" rel="noopener">Política de Privacidade</a><a href="mailto:comercial@jcaatacadista.com.br">Suporte</a><a href="https://wa.me/5511975381981?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20na%20NEXORA.AI" target="_blank" rel="noopener">Suporte WhatsApp</a></div></section>';
    main.insertBefore(L, main.firstChild);
    var mk = L.querySelector(".nx-mock"); if (mk) tilt(mk);
    var cta = L.querySelector("#nxLandCta"), ctaIdle = cta.textContent;
    // Cliques da Apresentação por delegação (funcionam mesmo se os botões forem recriados/traduzidos)
    doc.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("#nxLandCta, #nxLandFinal, #nxLandClose, #nxLandDemo") : null; if (!t) return;
      if (t.id === "nxLandDemo") {
        var c = doc.getElementById("nxCmpSection"); if (!c) return;
        c.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); c.classList.remove("nx-hl"); void c.offsetWidth; c.classList.add("nx-hl"); setTimeout(function () { c.classList.remove("nx-hl"); }, 2600); return;
      }
      // O visitante abre o modal sincronicamente; o temporizador visual não pode bloquear reabrir/login.
      if (t.id === "nxLandFinal" && logged) { if (t.getAttribute("data-state") === "loading") return; t.setAttribute("data-state", "loading"); t.setAttribute("aria-busy", "true"); setTimeout(function () { t.removeAttribute("data-state"); t.removeAttribute("aria-busy"); }, 1400); }
      if (t.id === "nxLandCta") {
        var nx = L.querySelector(".nx-cred") || (L.querySelector(".nx-fold1") || {}).nextElementSibling;
        if (nx) nx.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        return;
      }
      openStudio();
    });
    compare(L); story(L); showcase(L); tabsInit(L); bento(L); viewer(L); thumbbar(); tilt(L.querySelector(".nx-mock"));
    logged = loggedHint(); forced = (logged && !stGet()) ? true : null; applyLanding(); doc.documentElement.classList.add("nx-lp-ready");
    watchSession() || retry(watchSession, 300, 40);
    // botão "Apresentação" ao lado da logo + clique na logo reabrem a landing
    retry(function () {
      var left = doc.querySelector(".nx-exec-left"), brand = left && left.querySelector(".brand-wrap"); if (!left || !brand) return false;
      if (!left.querySelector(".nx-apres-btn")) { var b = doc.createElement("button"); b.type = "button"; b.className = "nx-apres-btn"; b.textContent = "Apresentação"; b.addEventListener("click", showLanding); brand.insertAdjacentElement("afterend", b); brand.addEventListener("click", showLanding); }
      return true;
    }, 300, 40);
  }
  // ---- Bento: spotlight só na borda/brilho interno do próprio card + paralaxe multicamadas (ícone desloca mais que o cartão) ----
  function bento(L) {
    if (!fine || reduce) return;
    Array.prototype.forEach.call(L.querySelectorAll(".nx-bcard"), function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px");
        c.style.setProperty("--px", (nx * 14).toFixed(1) + "px"); c.style.setProperty("--py", (ny * 14).toFixed(1) + "px");
      }, { passive: true });
      c.addEventListener("pointerleave", function () { c.style.setProperty("--mx", "-999px"); c.style.setProperty("--my", "-999px"); c.style.setProperty("--px", "0px"); c.style.setProperty("--py", "0px"); });
    });
  }
  // ---- Etapa 2: visualizador 3D interativo em Canvas 2D (projeção em perspectiva própria, ~3 KB, sem assets de rede) ----
  // ---- "Prism & Obsidian": cluster de cristais prismáticos com refração + dispersão cromática, em shader WebGL (ray-marching GLSL; sem libs/assets).
  // Retorna false se o WebGL não estiver disponível → cai no visualizador Canvas 2D. Renderiza em resolução reduzida (cristais são suaves) para manter 60fps.
  var GL_VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
  var GL_FRAG = [
    "precision highp float;",
    "uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uSpin; uniform float uKick; uniform float uScr;",
    "mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }",
    "float crystal(vec3 p, vec3 c, float sc, float ph, float sp){",
    "  p -= c; p.xz *= rot(uSpin*sp + ph + uTime*.11*sp + uMouse.x*.55); p.yz *= rot(.4 + ph*.4 + uMouse.y*.45);",
    "  p /= sc; p.y *= .6;",
    "  float o = (abs(p.x)+abs(p.y)+abs(p.z)-1.)*.57735;",
    "  float h = max(abs(p.z), abs(p.x)*.866 + abs(p.z)*.5) - .62;",
    "  return max(o, h) * sc * .8;",
    "}",
    "float map(vec3 p){",
    "  float d = crystal(p, vec3(2.0,.05,0.), .72, 0., 1.);",
    "  d = min(d, crystal(p, vec3(3.3,-.95,-.8), .42, 2.1, -1.3));",
    "  d = min(d, crystal(p, vec3(.9,1.05,-1.4), .32, 4., 1.7));",
    "  d = min(d, crystal(p, vec3(3.0,1.25,.5), .24, 1., -.8));",
    "  d = min(d, crystal(p, vec3(1.1,-1.1,.7), .28, 5., 1.1));",
    "  return d;",
    "}",
    "vec3 nrm(vec3 p){ vec2 e=vec2(.002,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy), map(p+e.yxy)-map(p-e.yxy), map(p+e.yyx)-map(p-e.yyx))); }",
    "vec3 CY = vec3(.149,.875,.961), BL = vec3(.196,.482,1.), VI = vec3(.506,.361,1.), CH = vec3(.839,.722,.478);",
    "vec3 env(vec3 d){",
    "  vec3 L1 = normalize(vec3(-.6,.7,.5)), L2 = normalize(vec3(.8,-.3,.6));",
    "  float b = .5 + .5*sin(d.y*6. + d.x*4. + uTime*.25);",
    "  return vec3(.02,.03,.07) + CY*pow(max(dot(d,L1),0.),5.)*2.0 + VI*pow(max(dot(d,L2),0.),3.5)*1.8 + BL*(.35+b*b*.9) + CH*pow(max(dot(d,normalize(vec3(.2,.9,.4))),0.),24.)*.9 + vec3(1.)*pow(max(dot(d,L1),0.),50.)*1.1;",
    "}",
    "void main(){",
    "  vec2 uv = (gl_FragCoord.xy - .5*uRes) / min(uRes.x, uRes.y);",
    "  bool portrait = uRes.x < uRes.y*1.1;",
    "  vec3 ro = vec3(uMouse.x*.35 + (portrait ? 2.0 : 0.), uMouse.y*.25, 5.8), rd = normalize(vec3(uv, -1.5));",
    "  float t = 0., d = 1., glow = 0.; bool hit = false;",
    "  for(int i=0;i<64;i++){ vec3 p = ro + rd*t; d = map(p); glow += .0016/(.05 + d*d); if(d < .002){ hit = true; break; } t += d*.95; if(t > 14.) break; }",
    "  vec3 col; float a;",
    "  vec2 vb = uv - vec2(portrait ? 0. : .38, .05);",
    "  vec3 vol = VI*.07*exp(-length(vb)*1.5) + CY*.035*exp(-length(vb - vec2(-.3,.2))*2.2);",
    "  if(hit){",
    "    vec3 p = ro + rd*t, n = nrm(p), rl = reflect(rd, n);",
    "    float fres = pow(1. - max(dot(n, -rd), 0.), 2.6);",
    "    vec3 rr = refract(rd, n, 1./1.38), rg = refract(rd, n, 1./(1.46+.05*uKick)), rb = refract(rd, n, 1./(1.55+.11*uKick));",
    "    col = vec3(env(rr).r, env(rg).g, env(rb).b) * 1.2;",
    "    col = mix(col, env(rl), fres*.7 + .1);",
    "    col += CY*pow(fres, 3.)*.7 + (BL+VI)*.1*uKick;",
    "    col += (BL*(.5+.5*sin(rl.x*5. + uScr*5.)) + VI*(.5+.5*sin(rl.y*5. - uScr*3.5 + 1.2)))*(.05 + .22*uKick)*(.4 + fres);",
    "    a = .97;",
    "  } else {",
    "    col = (CY*.35 + BL*.4 + VI*.35) * clamp(glow, 0., 1.2) * .6 + vol;",
    "    a = clamp(max(col.r, max(col.g, col.b)), 0., 1.);",
    "  }",
    "  gl_FragColor = vec4(col, a);",
    "}"
  ].join("\n");
  function viewerGL(L) {
    var box = L.querySelector("#nxViewer"), old = L.querySelector("#nxViewerCanvas"), host = L.querySelector(".nx-fold1") || box; if (!box || !old) return false;
    var cv = doc.createElement("canvas"), gl = null;
    try { gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false }); } catch (e) {}
    if (!gl) return false;
    function mk(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = mk(gl.VERTEX_SHADER, GL_VERT), fs = mk(gl.FRAGMENT_SHADER, GL_FRAG); if (!vs || !fs) return false;
    var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = function (n) { return gl.getUniformLocation(prog, n); }, uRes = U("uRes"), uTime = U("uTime"), uMouse = U("uMouse"), uSpin = U("uSpin"), uKick = U("uKick"), uScr = U("uScr");
    cv.id = "nxViewerCanvas"; cv.setAttribute("aria-hidden", "true"); old.parentNode.replaceChild(cv, old);
    var q = Math.min(window.devicePixelRatio || 1, 1.25) * .9, spin = .6, vel = reduce ? 0 : .0035, mx = 0, my = 0, tmx = 0, tmy = 0, kickV = 0;
    var spinV = reduce ? 0 : .0035, drag = false, lx = 0, raf = 0, vis = true, t0 = performance.now(), lastY = window.pageYOffset || 0, sv = 0;
    function size() { var r = box.getBoundingClientRect(); cv.width = Math.max(2, Math.round(r.width * q)); cv.height = Math.max(2, Math.round(r.height * q)); gl.viewport(0, 0, cv.width, cv.height); }
    function draw(now) {
      var y = window.pageYOffset || 0; sv = sv * .85 + (y - lastY) * .15; lastY = y; // velocidade de rolagem suavizada
      kickV += (Math.min(1, Math.abs(sv) / 30) - kickV) * .1;
      if (!drag && !reduce) { var tgt = vel + Math.max(-.14, Math.min(.14, sv * .0042)); spinV += (tgt - spinV) * .06; spin += spinV; vel += (.0035 - vel) * .03; }
      mx += (tmx - mx) * .07; my += (tmy - my) * .07;
      gl.uniform2f(uRes, cv.width, cv.height); gl.uniform1f(uTime, (now - t0) / 1000); gl.uniform2f(uMouse, mx, my); gl.uniform1f(uSpin, spin); gl.uniform1f(uKick, kickV); gl.uniform1f(uScr, y / Math.max(1, window.innerHeight));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function frame(now) { raf = 0; draw(now); if (vis && !doc.hidden && !reduce) raf = requestAnimationFrame(frame); }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    size(); draw(performance.now());
    if (window.ResizeObserver) new ResizeObserver(function () { size(); draw(performance.now()); }).observe(box); else window.addEventListener("resize", function () { size(); draw(performance.now()); });
    if (window.IntersectionObserver) new IntersectionObserver(function (en) { vis = en[0].isIntersecting; if (vis) kick(); }, { threshold: .05 }).observe(host);
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) kick(); });
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
    // interação na dobra inteira (o texto fica por cima do canvas): cursor/toque reagem; arrastar fora de botões gira os cristais
    host.addEventListener("pointerdown", function (e) { if (e.target.closest && e.target.closest("button,a")) return; drag = true; lx = e.clientX; });
    host.addEventListener("pointermove", function (e) {
      var r = host.getBoundingClientRect(); tmx = ((e.clientX - r.left) / r.width - .5) * 2; tmy = -((e.clientY - r.top) / r.height - .5) * 2;
      if (drag) { var dx = e.clientX - lx; lx = e.clientX; spin += dx * .012; vel = dx * .0007; if (reduce) draw(performance.now()); }
    });
    function end() { drag = false; }
    host.addEventListener("pointerup", end); host.addEventListener("pointercancel", end); host.addEventListener("pointerleave", function () { tmx = 0; tmy = 0; end(); });
    kick(); return true;
  }
  function viewer(L) {
    try { if (viewerGL(L)) return; } catch (e) {} // WebGL indisponível/erro: segue com o Canvas 2D abaixo
    var box = L.querySelector("#nxViewer"), cv = L.querySelector("#nxViewerCanvas"); if (!box || !cv || !cv.getContext) return;
    var ctx = cv.getContext("2d"), W = 1, H = 1, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var base = .7, pitch = -.3, vel = reduce ? 0 : .0035, cx = 0, cy = 0, tcx = 0, tcy = 0, drag = false, lx = 0, ly = 0, raf = 0, vis = true, t0 = performance.now();
    var CUBE = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    var FACES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]];
    var COL = [["124,58,237", "59,130,246"], ["59,130,246", "0,240,255"], ["124,58,237", "0,240,255"], ["59,130,246", "124,58,237"], ["0,240,255", "59,130,246"], ["124,58,237", "59,130,246"]];
    var TOP = [], BOT = [], k;
    for (k = 0; k < 3; k++) { var a = k * 2.0944 + .5236; TOP.push([Math.cos(a) * 2.5, -2.1, Math.sin(a) * 2.5]); BOT.push([Math.cos(a) * 2.5, 1.9, Math.sin(a) * 2.5]); }
    function size() { var r = box.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function rot(p, yaw, pit) { var x = p[0], y = p[1], z = p[2], c = Math.cos(yaw), s = Math.sin(yaw), x1 = x * c + z * s, z1 = -x * s + z * c, cp = Math.cos(pit), sp = Math.sin(pit); return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; }
    function proj(p) { var d = 7, f = d / (d + p[2]), sc = Math.min(W, H) / 6.6; return [W / 2 + p[0] * f * sc, H / 2 + 14 + p[1] * f * sc, f]; }
    function draw(now) {
      var t = (now - t0) / 1000, yaw = base + cx * .7, pit = pitch + cy * .35, fy = reduce ? 0 : Math.sin(t * 1.6) * .22 - .25, spin = reduce ? .4 : t * .6, i, j;
      ctx.clearRect(0, 0, W, H); ctx.lineWidth = 1.2; ctx.lineJoin = "round";
      var T = TOP.map(function (p) { return proj(rot(p, yaw, pit)); }), B = BOT.map(function (p) { return proj(rot(p, yaw, pit)); });
      // piso: anéis concêntricos (plataforma do estúdio)
      for (i = 1; i <= 3; i++) { ctx.beginPath(); for (j = 0; j <= 48; j++) { var q = proj(rot([Math.cos(j / 48 * 6.2832) * i * .95, 1.9, Math.sin(j / 48 * 6.2832) * i * .95], yaw, pit)); j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.strokeStyle = "rgba(59,130,246," + (.34 - i * .07) + ")"; ctx.stroke(); }
      // prisma (estrutura do estúdio)
      ctx.strokeStyle = "rgba(124,58,237,.85)"; ctx.beginPath(); for (i = 0; i < 3; i++) { ctx.moveTo(T[i][0], T[i][1]); ctx.lineTo(T[(i + 1) % 3][0], T[(i + 1) % 3][1]); ctx.moveTo(B[i][0], B[i][1]); ctx.lineTo(B[(i + 1) % 3][0], B[(i + 1) % 3][1]); } ctx.stroke();
      ctx.strokeStyle = "rgba(0,240,255,.55)"; ctx.beginPath(); for (i = 0; i < 3; i++) { ctx.moveTo(T[i][0], T[i][1]); ctx.lineTo(B[i][0], B[i][1]); } ctx.stroke();
      // produto flutuante (cubo girando sobre si mesmo; faces ordenadas por profundidade)
      var V = CUBE.map(function (p) { var r1 = rot([p[0] * .7, p[1] * .7 + fy, p[2] * .7], spin, 0); return rot(r1, yaw, pit); }), P = V.map(proj);
      var order = FACES.map(function (f, n) { return { n: n, z: (V[f[0]][2] + V[f[1]][2] + V[f[2]][2] + V[f[3]][2]) / 4 }; }).sort(function (a, b) { return b.z - a.z; });
      order.forEach(function (o) {
        var f = FACES[o.n], g = ctx.createLinearGradient(P[f[0]][0], P[f[0]][1], P[f[2]][0], P[f[2]][1]);
        g.addColorStop(0, "rgba(" + COL[o.n][0] + ",.62)"); g.addColorStop(1, "rgba(" + COL[o.n][1] + ",.5)");
        ctx.beginPath(); ctx.moveTo(P[f[0]][0], P[f[0]][1]); for (j = 1; j < 4; j++) ctx.lineTo(P[f[j]][0], P[f[j]][1]); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.stroke();
      });
      // feixes volumétricos dos vértices do prisma até o produto
      var c = proj(rot([0, fy, 0], yaw, pit)); ctx.globalCompositeOperation = "lighter";
      for (i = 0; i < 3; i++) {
        var g2 = ctx.createLinearGradient(T[i][0], T[i][1], c[0], c[1]); g2.addColorStop(0, "rgba(0,240,255,.0)"); g2.addColorStop(.35, "rgba(59,130,246,.20)"); g2.addColorStop(1, "rgba(124,58,237,.30)");
        var a1 = proj(rot([Math.cos(i * 2.0944 + .5236 - .5) * .9, fy + .5, Math.sin(i * 2.0944 + .5236 - .5) * .9], yaw, pit)), a2 = proj(rot([Math.cos(i * 2.0944 + .5236 + .5) * .9, fy + .5, Math.sin(i * 2.0944 + .5236 + .5) * .9], yaw, pit));
        ctx.beginPath(); ctx.moveTo(T[i][0], T[i][1]); ctx.lineTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.closePath(); ctx.fillStyle = g2; ctx.fill();
      }
      var halo = ctx.createRadialGradient(c[0], c[1], 2, c[0], c[1], Math.min(W, H) * .32); halo.addColorStop(0, "rgba(16,185,129,.22)"); halo.addColorStop(1, "rgba(16,185,129,0)"); ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    }
    function frame(now) {
      raf = 0; if (!drag) { base += vel; vel += ((reduce ? 0 : .0035) - vel) * .03; }
      cx += (tcx - cx) * .08; cy += (tcy - cy) * .08; draw(now);
      if (vis && !document.hidden && !reduce) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    size(); draw(performance.now());
    if (window.ResizeObserver) new ResizeObserver(function () { size(); draw(performance.now()); }).observe(box); else window.addEventListener("resize", function () { size(); draw(performance.now()); });
    if (window.IntersectionObserver) new IntersectionObserver(function (en) { vis = en[0].isIntersecting; if (vis) kick(); }, { threshold: .05 }).observe(box);
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) kick(); });
    box.addEventListener("pointerdown", function (e) { drag = true; lx = e.clientX; ly = e.clientY; try { box.setPointerCapture(e.pointerId); } catch (x) {} });
    box.addEventListener("pointermove", function (e) {
      var r = box.getBoundingClientRect(); tcx = (e.clientX - r.left) / r.width - .5; tcy = (e.clientY - r.top) / r.height - .5; // reage ao cursor
      if (drag) { var dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; base += dx * .012; pitch = Math.max(-.95, Math.min(.35, pitch + dy * .008)); vel = dx * .0007; if (reduce) draw(performance.now()); }
    });
    function end() { drag = false; }
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end); box.addEventListener("pointerleave", function () { tcx = 0; tcy = 0; end(); });
    kick();
  }
  // ---- Etapa 3: Magnetic CTA (atração leve ao aproximar o cursor) + Barra de Ação fixa no mobile (Thumb Zone) ----
  function magnetic() {
    if (!fine || reduce) return;
    var raf = 0, ev = null;
    doc.addEventListener("pointermove", function (e) { ev = e; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    function tick() {
      raf = 0; if (!ev) return;
      Array.prototype.forEach.call(doc.querySelectorAll(".nx-cin-cta, .btn-generate"), function (b) {
        var r = b.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return;
        var dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2), near = Math.abs(dx) < r.width / 2 + 90 && Math.abs(dy) < r.height / 2 + 90, f = r.width > 320 ? .06 : .22;
        if (near) { b.style.setProperty("--tx", Math.max(-9, Math.min(9, dx * f)).toFixed(1) + "px"); b.style.setProperty("--ty", Math.max(-7, Math.min(7, dy * f)).toFixed(1) + "px"); }
        else if (b.style.getPropertyValue("--tx")) { b.style.removeProperty("--tx"); b.style.removeProperty("--ty"); }
      });
    }
  }
  function thumbbar() {
    if (doc.getElementById("nxThumbBar")) return;
    var t = doc.createElement("div"); t.id = "nxThumbBar"; t.className = "nx-thumbbar";
    t.innerHTML = '<button type="button" class="btn-generate nx-cin-cta">Começar Agora</button>';
    t.querySelector("button").addEventListener("click", openStudio); doc.body.appendChild(t);
  }
  // ---- Etapa 4: Motor de Indicação Viral (widget discreto no topo + celebração após concluir vídeo/publicação) ----
  var SHARE_TEXT = "Conheça a NEXORA.AI: transforme uma foto de produto em vídeo, criativos e publicação em um só estúdio.";
  function shareUrl() { return (location.origin || "") + "/"; }
  function shareMsg() { var l = window.nxI18n && window.nxI18n.lang; return window.nxI18n && l && l !== "pt" ? window.nxI18n.translate(SHARE_TEXT, l) : SHARE_TEXT; }
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
    return new Promise(function (ok, no) { try { var t = doc.createElement("textarea"); t.value = txt; t.style.cssText = "position:fixed;opacity:0"; doc.body.appendChild(t); t.select(); doc.execCommand("copy"); t.remove(); ok(); } catch (e) { no(e); } });
  }
  function sharePop(celebrate) {
    var id = celebrate ? "nxSharePopCel" : "nxSharePop", p = doc.getElementById(id);
    if (!p) {
      p = doc.createElement("div"); p.id = id; p.className = "nx-share-pop" + (celebrate ? " celebrate" : ""); p.setAttribute("role", "dialog");
      p.innerHTML = '<button type="button" class="nx-share-x" aria-label="Fechar">×</button>' +
        (celebrate ? '<h4>🎉 Seu resultado está pronto!</h4><p>Gostou? Indique a NEXORA.AI para quem vende online.</p>' : '<h4>🎁 Indique a NEXORA.AI</h4><p>Compartilhe com um amigo em 1 clique.</p>') +
        '<div class="nx-share-row"><button type="button" class="wa" data-s="wa">WhatsApp</button><button type="button" data-s="tg">Telegram</button><button type="button" data-s="copy">Copiar link de convite</button>' + (navigator.share ? '<button type="button" data-s="native">Mais redes…</button>' : "") + "</div>";
      p.addEventListener("click", function (e) {
        var b = e.target.closest && e.target.closest("button"); if (!b) return;
        if (b.classList.contains("nx-share-x")) { p.classList.remove("open"); return; }
        var s = b.getAttribute("data-s"), u = shareUrl(), m = shareMsg();
        if (s === "wa") window.open("https://wa.me/?text=" + encodeURIComponent(m + " " + u), "_blank", "noopener");
        else if (s === "tg") window.open("https://t.me/share/url?url=" + encodeURIComponent(u) + "&text=" + encodeURIComponent(m), "_blank", "noopener");
        else if (s === "native") { try { navigator.share({ title: "NEXORA.AI", text: m, url: u }); } catch (x) {} }
        else if (s === "copy") { var old = b.textContent; copyText(u).then(function () { b.textContent = "Link copiado!"; toast("Link de convite copiado", "ok"); setTimeout(function () { b.textContent = old; }, 1800); }, function () { b.textContent = u; }); }
      });
      doc.body.appendChild(p);
    }
    return p;
  }
  function shareButton() {
    var left = doc.querySelector(".nx-exec-left"); if (!left) return false;
    if (left.querySelector(".nx-share-btn")) return true;
    var b = doc.createElement("button"); b.type = "button"; b.className = "nx-share-btn"; b.textContent = "🎁 Indicar";
    b.addEventListener("click", function () { var p = sharePop(false); if (p.classList.contains("open")) { p.classList.remove("open"); return; } var r = b.getBoundingClientRect(); p.style.left = Math.max(12, Math.min(r.left, window.innerWidth - 352)) + "px"; p.style.top = (r.bottom + 8) + "px"; p.classList.add("open"); });
    left.appendChild(b); return true;
  }
  function celebrate() {
    play("success");
    try { var last = Number(localStorage.getItem("nxCinShareAt") || 0); if (Date.now() - last < 10 * 60 * 1000) return; localStorage.setItem("nxCinShareAt", String(Date.now())); } catch (e) {}
    var p = sharePop(true); setTimeout(function () { p.classList.add("open"); }, 1200);
  }
  function watchDone() { // observa só a chegada do botão final de download do MP4 ou da confirmação "publicado ✅" — leitura passiva, sem tocar nos motores
    if (!window.MutationObserver) return;
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
        var n = ms[i].addedNodes[j];
        if (n.nodeType === 1 && (n.id === "btnDlVideo" || (n.querySelector && n.querySelector("#btnDlVideo")))) { celebrate(); return; }
        if (n.nodeType === 3 && n.nodeValue && n.nodeValue.length < 400 && n.nodeValue.indexOf("publicado ✅") >= 0) { celebrate(); return; }
      }
    }).observe(doc.body, { childList: true, subtree: true });
  }
  // ---- Landing: comparador Antes/Depois (range nativo) e abas "Para quem é" ----
  function compare(L) {
    var box = L.querySelector(".nx-cmp"), r = L.querySelector("#nxCmpRange"); if (!box || !r) return;
    function set() { box.style.setProperty("--pos", r.value + "%"); } r.addEventListener("input", set); set();
  }
  function tabsInit(L) {
    var tabs = L.querySelectorAll(".nx-tab"), panes = L.querySelectorAll(".nx-tabpane"), scenes = L.querySelectorAll(".nx-sc");
    function pick(n) { Array.prototype.forEach.call(tabs, function (t, k) { t.classList.toggle("on", k === n); t.setAttribute("aria-selected", k === n ? "true" : "false"); }); Array.prototype.forEach.call(panes, function (p, k) { p.classList.toggle("on", k === n); }); Array.prototype.forEach.call(scenes, function (c, k) { c.classList.toggle("on", k === n); }); var au = L.querySelector(".nx-aud"); if (au) au.setAttribute("data-t", String(n)); }
    Array.prototype.forEach.call(tabs, function (t, k) { t.addEventListener("click", function () { pick(k); }); t.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { var n = (k + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length; pick(n); tabs[n].focus(); } }); });
  }
  // ---- Sidebar de estúdio (CRIAR / GERENCIAR / DISTRIBUIR): o próprio <nav.mode-switch> vira a sidebar (mesmos nós, mesmos listeners; as abas Creative Studio/Biblioteca/Publicar dependem dele) ----
  function sidebar() {
    var nav = doc.querySelector("nav.mode-switch"); if (!nav) return false;
    if (!nav.getAttribute("data-nx-side")) {
      nav.setAttribute("data-nx-side", "1"); doc.documentElement.classList.add("nx-side");
      [["l1", "CRIAR"], ["l2", "GERENCIAR"], ["l3", "DISTRIBUIR"]].forEach(function (g) { var d = doc.createElement("div"); d.className = "nx-side-lab " + g[0]; d.textContent = g[1]; nav.appendChild(d); });
      var t = doc.createElement("button"); t.type = "button"; t.id = "nxSideToggle"; t.className = "nx-side-toggle"; t.setAttribute("aria-label", "Recolher menu");
      try { if (localStorage.getItem("nxSideCollapsed") === "1") doc.documentElement.classList.add("nx-side-collapsed"); } catch (e) {}
      function paint() { t.textContent = doc.documentElement.classList.contains("nx-side-collapsed") ? "»" : "«"; } paint();
      t.addEventListener("click", function () { var c = doc.documentElement.classList.toggle("nx-side-collapsed"); try { localStorage.setItem("nxSideCollapsed", c ? "1" : "0"); } catch (e) {} paint(); });
      doc.body.appendChild(t);
      try { new MutationObserver(function () { tidy(nav); }).observe(nav, { childList: true }); } catch (e) {}
    }
    tidy(nav); return true;
  }
  function tidy(nav) { // separa o emoji do rótulo (para o modo recolhido) e traz o Painel Admin para o grupo DISTRIBUIR
    Array.prototype.forEach.call(nav.querySelectorAll("button strong"), function (st) {
      if (st.getAttribute("data-nx-ico")) return; var n = st.firstChild; if (!n || n.nodeType !== 3) return;
      var m = /^(\p{Extended_Pictographic}️?)\s*([\s\S]*)$/u.exec(n.data); if (!m) return;
      st.setAttribute("data-nx-ico", "1"); var sp = doc.createElement("span"); sp.className = "nx-ico"; sp.textContent = m[1]; n.data = m[2]; st.insertBefore(sp, n);
    });
    var ad = doc.getElementById("nxExecBtnAdmin"); if (ad && ad.parentNode !== nav) { ad.classList.add("nx-side-admin"); nav.appendChild(ad); }
  }
  // ---- Fase 2: Command Palette (Ctrl/⌘ + K) ----
  var cmdOpen = false, cmdIdx = 0, cmdList = [];
  function goStudio() {
    if (!logged) { if (window.NexoraSaas && window.NexoraSaas.openAuthModal) { try { window.NexoraSaas.openAuthModal("login"); } catch (e) {} } return false; }
    if (doc.documentElement.classList.contains("nx-landing-on")) { stSet(true); forced = false; applyLanding(); }
    return true;
  }
  function clickMode(m) { return function () { if (!goStudio()) return; var b = doc.querySelector('.mode-btn[data-mode="' + m + '"]'); if (b) b.click(); }; }
  function clickId(id, studio) { return function () { if (studio && !goStudio()) return; var b = doc.getElementById(id); if (b) b.click(); }; }
  function cmdItems() {
    var admin = doc.getElementById("nxExecBtnAdmin"), adminOn = admin && admin.style.display !== "none";
    var L = [
      ["Ferramentas", "🎬", "Superprodução", "video cinema comercial", clickMode("video")], ["Ferramentas", "🧪", "Importar Vídeo", "importar video voz legenda", clickMode("videolab")],
      ["Ferramentas", "🖼️", "Imagens 9:16", "imagem png foto", clickMode("image")], ["Ferramentas", "🎙️", "Narração PT-BR", "voz locução audio", clickMode("voice")],
      ["Ferramentas", "✂️", "Remover Fundo", "recorte png transparente", clickMode("removebg")], ["Ferramentas", "🎨", "Creative Studio", "criativo anuncio thumbnail", clickId("nxCiTab", true)],
      ["Ferramentas", "🗂️", "Minha Biblioteca", "biblioteca midia salvos", clickId("nxMlTab", true)], ["Ferramentas", "📲", "Publicar & Agendar", "publicar agendar redes youtube instagram tiktok facebook", clickId("nxSpTab", true)],
      ["Conta", "💳", "Planos e Recarga", "planos recarga creditos comprar", clickId("nxExecBtnPlans")], ["Conta", "🧾", "Extrato", "extrato creditos historico", clickId("nxExecBtnLedger")]
    ];
    if (adminOn) L.push(["Conta", "🛠️", "Painel Admin", "admin", clickId("nxExecBtnAdmin")]);
    L.push(["Geral", "✨", "Apresentação", "landing inicio home", showLanding]);
    L.push(["Geral", "💬", "Suporte WhatsApp", "suporte ajuda whatsapp contato", function () { window.open("https://wa.me/5511975381981?text=" + encodeURIComponent("Olá, preciso de suporte na NEXORA.AI"), "_blank", "noopener"); }]);
    [["pt", "🇧🇷", "Idioma: Português"], ["en", "🇺🇸", "Idioma: English"], ["es", "🇪🇸", "Idioma: Español"]].forEach(function (g) { L.push(["Idioma", g[1], g[2], "language idioma lingua " + g[0], function () { if (window.nxI18n) window.nxI18n.set(g[0]); }]); });
    return L;
  }
  function norm(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function cmdBuild() {
    var ov = doc.getElementById("nxCmdk"); if (ov) return ov;
    ov = doc.createElement("div"); ov.id = "nxCmdk"; ov.className = "nx-cmdk"; ov.hidden = true; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.innerHTML = '<div class="nx-cmdk-box"><input type="text" id="nxCmdkInput" class="nx-cmdk-input" placeholder="Buscar ou ir para…" autocomplete="off" aria-label="Buscar ou ir para…"><ul class="nx-cmdk-list" id="nxCmdkList" role="listbox"></ul><div class="nx-cmdk-foot"><span>↑↓</span><span>Enter</span><span>Esc</span></div></div>';
    doc.body.appendChild(ov);
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) cmdClose(); });
    var inp = ov.querySelector("input"); inp.addEventListener("input", function () { cmdIdx = 0; cmdRender(inp.value); });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); cmdIdx = Math.min(cmdList.length - 1, cmdIdx + 1); cmdMark(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); cmdIdx = Math.max(0, cmdIdx - 1); cmdMark(); }
      else if (e.key === "Enter") { e.preventDefault(); cmdRun(cmdIdx); }
    });
    ov.querySelector("ul").addEventListener("click", function (e) { var li = e.target.closest && e.target.closest("li[data-i]"); if (li) cmdRun(+li.getAttribute("data-i")); });
    return ov;
  }
  function cmdRender(q) {
    var ul = doc.getElementById("nxCmdkList"), lang = (window.nxI18n && window.nxI18n.lang) || "pt", tokens = norm(q || "").split(/\s+/).filter(Boolean), last = "", html = "";
    cmdList = cmdItems().filter(function (it) { var hay = norm(it[2] + " " + (window.nxI18n ? window.nxI18n.translate(it[2], lang) : "") + " " + it[3]); return tokens.every(function (t) { return hay.indexOf(t) >= 0; }); });
    cmdList.forEach(function (it, i) { if (it[0] !== last) { last = it[0]; html += '<li class="nx-cmdk-grp" role="presentation">' + it[0] + "</li>"; } html += '<li role="option" data-i="' + i + '"><span class="ico">' + it[1] + "</span><span>" + it[2] + "</span></li>"; });
    ul.innerHTML = html || '<li class="nx-cmdk-empty" role="presentation">Nada encontrado</li>'; cmdMark();
  }
  function cmdMark() { var ul = doc.getElementById("nxCmdkList"); Array.prototype.forEach.call(ul.querySelectorAll("li[data-i]"), function (li) { var on = +li.getAttribute("data-i") === cmdIdx; li.classList.toggle("on", on); li.setAttribute("aria-selected", on ? "true" : "false"); if (on && li.scrollIntoView) li.scrollIntoView({ block: "nearest" }); }); }
  function cmdRun(i) { var it = cmdList[i]; if (!it) return; cmdClose(); try { it[4](); } catch (e) {} }
  function cmdShow() { var ov = cmdBuild(); cmdOpen = true; ov.hidden = false; var inp = doc.getElementById("nxCmdkInput"); inp.value = ""; cmdIdx = 0; cmdRender(""); setTimeout(function () { inp.focus(); }, 0); }
  function cmdClose() { var ov = doc.getElementById("nxCmdk"); if (ov) ov.hidden = true; cmdOpen = false; }
  function commandPalette() {
    doc.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === "k") { e.preventDefault(); cmdOpen ? cmdClose() : cmdShow(); }
      else if (e.key === "Escape" && cmdOpen) { cmdClose(); }
    });
  }
  function cmdButton() {
    var right = doc.querySelector(".nx-exec-right"); if (!right) return false;
    if (right.querySelector(".nx-cmd-btn")) return true;
    var mac = /Mac|iPhone|iPad/i.test(navigator.platform || ""), b = doc.createElement("button"); b.type = "button"; b.className = "nx-cmd-btn"; b.setAttribute("aria-label", "Buscar ou ir para…");
    b.innerHTML = '<span aria-hidden="true">🔎</span><span class="t">Buscar</span><kbd>' + (mac ? "⌘ K" : "Ctrl K") + "</kbd>";
    b.addEventListener("click", cmdShow); right.insertBefore(b, right.firstChild); return true;
  }
  // ---- Skeleton loaders (shimmer) na Biblioteca enquanto os cards carregam (só CSS + classe; não altera o DOM do módulo) ----
  function skeletons() {
    var grid = doc.getElementById("mlGrid"); if (!grid) return false;
    function chk() { var f = grid.firstElementChild, t = f && f.classList.contains("ml-empty") ? f.textContent.trim().toLowerCase() : ""; grid.classList.toggle("nx-skel", /^(carregando|loading|cargando)/.test(t)); }
    try { new MutationObserver(chk).observe(grid, { childList: true, subtree: true, characterData: true }); } catch (e) {} chk(); return true;
  }
  // ---- Estúdio: moldura de monitor + timeline decorativa (só visual, aria-hidden) abaixo do preview 9:16 ----
  function studioChrome() {
    var st = doc.getElementById("stage"); if (!st || !st.parentNode) return false;
    if (st.parentNode.querySelector(".nx-timeline")) return true;
    var tl = doc.createElement("div"); tl.className = "nx-timeline"; tl.setAttribute("aria-hidden", "true");
    var ticks = ""; for (var i = 0; i < 40; i++) ticks += "<i" + (i % 5 === 0 ? ' class="m"' : "") + "></i>";
    tl.innerHTML = '<div class="nx-tl-track">' + ticks + '<span class="nx-tl-head"></span></div><div class="nx-tl-clips"><b></b><b></b><b></b><b></b></div>';
    st.parentNode.insertBefore(tl, st.nextSibling); st.parentNode.classList.add("nx-monitor"); return true;
  }
  // ================= SPATIAL 2027 =================
  // Toasts elegantes (API global leve: window.nxToast(msg, "ok"|"err"|""))
  function toast(msg, kind) {
    var box = doc.getElementById("nxToasts"); if (!box) { box = doc.createElement("div"); box.id = "nxToasts"; box.className = "nx-toasts"; box.setAttribute("aria-live", "polite"); doc.body.appendChild(box); }
    var t = doc.createElement("div"); t.className = "nx-toast" + (kind ? " " + kind : ""); t.textContent = msg; box.appendChild(t); setTimeout(function () { t.remove(); }, 3600);
  }
  window.nxToast = toast;
  // View Transitions (progressivo): troca landing <-> estúdio com transição suave quando o navegador suporta
  function vt(fn) { if (!reduce && doc.startViewTransition) { try { doc.startViewTransition(fn); return; } catch (e) {} } fn(); }
  // ---- Identidade sonora própria (sintetizada via WebAudio, sem arquivos): desligada por padrão, com ativação e volume; contexto separado do áudio dos comerciais ----
  var snd = { on: false, vol: .5, ctx: null };
  try { var sv = JSON.parse(localStorage.getItem("nxSnd") || "null"); if (sv) { snd.on = !!sv.on; snd.vol = Math.max(0, Math.min(1, Number(sv.vol) || 0)); } } catch (e) {}
  function sndSave() { try { localStorage.setItem("nxSnd", JSON.stringify({ on: snd.on, vol: snd.vol })); } catch (e) {} }
  function sndCtx() { if (!snd.ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; snd.ctx = new C(); } if (snd.ctx.state === "suspended") snd.ctx.resume(); return snd.ctx; }
  var SND = { click: [[1500, 0, .035, "sine", .45]], select: [[880, 0, .05, "triangle", .5], [1320, .045, .07, "triangle", .4]], start: [[392, 0, .12, "sine", .6], [587, .1, .18, "sine", .6]],
    success: [[523, 0, .14, "sine", .7], [659, .1, .14, "sine", .7], [784, .2, .3, "sine", .7]], error: [[196, 0, .2, "triangle", .5]], signature: [[262, 0, .3, "sine", .5], [392, .12, .35, "sine", .5], [523, .26, .55, "sine", .5]] };
  function play(kind) {
    if (!snd.on || snd.vol <= 0) return; var c = sndCtx(); if (!c) return;
    (SND[kind] || []).forEach(function (n) {
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + n[1];
      o.type = n[3]; o.frequency.setValueAtTime(n[0], t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0003, n[4] * snd.vol * .22), t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + n[2]);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + n[2] + .03);
    });
  }
  function soundUI() {
    var right = doc.querySelector(".nx-exec-right"); if (!right) return false; if (right.querySelector(".nx-snd-btn")) return true;
    var b = doc.createElement("button"); b.type = "button"; b.className = "nx-snd-btn"; b.setAttribute("data-tip", "Som da interface"); b.setAttribute("aria-label", "Som da interface");
    function paint() { b.textContent = snd.on ? "🔊" : "🔈"; b.setAttribute("aria-pressed", snd.on ? "true" : "false"); } paint();
    var pop = doc.createElement("div"); pop.className = "nx-share-pop nx-snd-pop"; pop.innerHTML = '<h4>Som da interface</h4><p>Cliques, confirmações e avisos discretos. Não afeta o áudio dos comerciais.</p><label><input type="checkbox" id="nxSndOn"><span>Ativar sons</span></label><label><span>Volume</span><input type="range" id="nxSndVol" min="0" max="100" step="5" aria-label="Volume"></label>';
    doc.body.appendChild(pop);
    var on = pop.querySelector("#nxSndOn"), vol = pop.querySelector("#nxSndVol"); on.checked = snd.on; vol.value = Math.round(snd.vol * 100);
    on.addEventListener("change", function () { snd.on = on.checked; sndSave(); paint(); if (snd.on) play("signature"); });
    vol.addEventListener("input", function () { snd.vol = vol.value / 100; sndSave(); });
    vol.addEventListener("change", function () { play("select"); });
    b.addEventListener("click", function () { if (pop.classList.contains("open")) { pop.classList.remove("open"); return; } var r = b.getBoundingClientRect(); pop.style.left = Math.max(12, Math.min(r.left - 120, window.innerWidth - 352)) + "px"; pop.style.top = (r.bottom + 8) + "px"; pop.classList.add("open"); });
    doc.addEventListener("pointerdown", function (e) { if (pop.classList.contains("open") && !pop.contains(e.target) && e.target !== b) pop.classList.remove("open"); });
    right.insertBefore(b, right.firstChild); return true;
  }
  function soundHooks() {
    doc.addEventListener("click", function (e) {
      if (!snd.on || !e.target.closest) return; var b = e.target.closest("button, a, [role=tab]"); if (!b || b.disabled) return;
      if (b.id === "btnBuildMirror" || b.id === "btnDockBuild" || b.id === "btnBuild") play("start");
      else if (b.classList.contains("mode-btn") || b.closest("nav.mode-switch") || b.classList.contains("nx-tab") || b.classList.contains("nx-chip")) play("select");
      else play("click");
    }, true);
  }
  // ---- Scrollytelling: Do produto à campanha (progresso ligado à rolagem; só calcula enquanto visível) ----
  function story(L) {
    var sec = L.querySelector("#nxStory"); if (!sec) return;
    var steps = sec.querySelectorAll(".nx-sstep"), vis = false, ticking = false;
    // Rolagem livre: sem scroll-scrubbing — os 4 passos nascem visíveis e iluminados
    sec.style.setProperty("--p", "1"); Array.prototype.forEach.call(steps, function (x) { x.classList.add("on"); }); return;
    function calc() {
      ticking = false; var r = sec.getBoundingClientRect(), range = Math.max(1, r.height - window.innerHeight + 72), p = Math.max(0, Math.min(1, -(r.top - 72) / range));
      if (window.innerWidth <= 900 || reduce) p = 1; sec.style.setProperty("--p", p.toFixed(3));
      var n = Math.min(steps.length - 1, Math.floor(p * steps.length * .999)); Array.prototype.forEach.call(steps, function (s, i) { s.classList.toggle("on", i <= n); });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(calc); } }
    if (window.IntersectionObserver) new IntersectionObserver(function (en) { vis = en[0].isIntersecting; if (vis) { window.addEventListener("scroll", onScroll, { passive: true }); calc(); } else window.removeEventListener("scroll", onScroll); }, { rootMargin: "100px" }).observe(sec); else calc();
    calc();
  }
  // ---- Vitrine REAL: se existir showcase/manifest.json (pares antes/depois aprovados), substitui a ilustração; sem arquivos, mantém a ilustração rotulada ----
  function showcase(L) {
    var box = L.querySelector(".nx-cmp"); if (!box || !window.fetch) return;
    fetch("./showcase/manifest.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (list) {
      if (!Array.isArray(list) || !list.length) return;
      var layers = box.querySelectorAll(".nx-cmp-layer"), note = L.querySelector(".nx-fold-note"), chips = doc.createElement("div"); chips.className = "nx-chips";
      function show(i) {
        var it = list[i];
        ["before", "after"].forEach(function (key, k) {
          var img = doc.createElement("img"); img.loading = "lazy"; img.decoding = "async"; img.alt = String(it[key + "Alt"] || ""); img.src = encodeURI(it[key]); layers[k].replaceChildren(img);
        });
        if (note) { note.hidden = !it.illustrative; if (it.illustrative) note.textContent = "Exemplo ilustrativo gerado por IA."; }
        Array.prototype.forEach.call(chips.children, function (c, k) { c.classList.toggle("on", k === i); });
      }
      list.forEach(function (it, i) { var c = doc.createElement("button"); c.type = "button"; c.className = "nx-chip"; c.textContent = String(it.niche || "Nicho " + (i + 1)); c.setAttribute("data-nx-i18n", "off"); c.addEventListener("click", function () { show(i); }); chips.appendChild(c); });
      if (list.length > 1) box.parentNode.insertBefore(chips, box); show(0);
    }).catch(function () {});
  }
  // ---- Atalhos de teclado (Alt+1…8 abrem as ferramentas), link de pular ao conteúdo e dicas contextuais ----
  function shortcuts() {
    doc.addEventListener("keydown", function (e) {
      if (!e.altKey || e.ctrlKey || e.metaKey || cmdOpen) return; var n = parseInt(e.key, 10); if (!(n >= 1 && n <= 8)) return;
      var it = cmdItems()[n - 1]; if (it) { e.preventDefault(); try { it[4](); } catch (x) {} }
    });
  }
  function skipLink() {
    if (doc.querySelector(".nx-skip")) return; var main = doc.querySelector("main"); if (!main) return; if (!main.id) main.id = "nxMain";
    var a = doc.createElement("a"); a.className = "nx-skip"; a.href = "#" + main.id; a.textContent = "Pular para o conteúdo"; doc.body.insertBefore(a, doc.body.firstChild);
  }
  function tips() {
    var map = [[".nx-cmd-btn", "Busca e comandos"], ["#nxExecBtnPlans", "Planos e recarga de créditos"], [".nx-share-btn", "Indique a NEXORA.AI"], [".nx-apres-btn", "Voltar à apresentação"]];
    map.forEach(function (m) { var e = doc.querySelector(m[0]); if (e && !e.getAttribute("data-tip")) e.setAttribute("data-tip", m[1]); });
  }
  function init() { try { fonts(); background(); loginGuard(); cardGlow(); hero(); skipLink(); landing(); sidebar() || retry(sidebar, 400, 40); commandPalette(); cmdButton() || retry(cmdButton, 400, 40); skeletons() || retry(skeletons, 600, 60); studioChrome() || retry(studioChrome, 400, 25); magnetic(); shareButton() || retry(shareButton, 400, 40); watchDone(); soundHooks(); shortcuts(); soundUI() || retry(soundUI, 400, 40); tips(); retry(function () { tips(); return false; }, 1500, 6); unifyHeader() || retry(unifyHeader, 300, 40); moveAdvanced() || retry(moveAdvanced, 500, 40); } catch (e) { if (window.console) console.warn("nexora-cinema-skin:", e); } }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
})();



/* ==== v=36 ==== */
(function () {
  var V = ["./showcase/demo-1-v2.mp4", "./showcase/demo-2-v2.mp4", "./showcase/demo-3.mp4", "./showcase/demo-4.mp4", "./showcase/demo-5.mp4"];
  var B = [], L = "";
  function nxt() {
    if (!B.length) {
      B = V.slice();
      for (var i = B.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = B[i];
        B[i] = B[j]; B[j] = t;
      }
      if (B.length > 1 && B[0] === L) { var s = B[0]; B[0] = B[1]; B[1] = s; }
    }
    L = B.shift();
    return L;
  }
  function sc() { var r = l ? l.getBoundingClientRect() : null; if (r && r.bottom <= window.innerHeight * 0.88) { document.documentElement.classList.add("nx-past-landing"); return; }
    var l = document.getElementById("nxLanding");
    if (!l || !document.documentElement.classList.contains("nx-landing-on")) {
      document.documentElement.classList.remove("nx-past-landing");
      return;
    }
    var y = l.getBoundingClientRect().bottom + window.scrollY - window.innerHeight * 0.45;
    document.documentElement.classList.toggle("nx-past-landing", window.scrollY >= Math.max(250, y));
  }
  function go() {
    if (window.__nxV36Done) return;
    var l = document.getElementById("nxLanding");
    if (!l) return;
    var rawMock = l.querySelector(".nx-mock");
    if (!rawMock) return;
    window.__nxV36Done = true;
    l.querySelectorAll("button,a").forEach(function (e) {
      if (/^(Começar Agora|Voltar ao Estúdio|Start Now|Back to Studio|Empezar Ahora|Volver al Estudio)$/i.test((e.textContent || "").trim())) e.remove();
    });
    var h = l.querySelector(".nx-hero") || rawMock.closest("section") || l;
    h.classList.add("nx-hero-has-bg");
    h.querySelectorAll("canvas,.nx-crystal,.nx-gem,.nx-3d-wrap").forEach(function (e) {
      var p = e.parentElement;
      e.remove();
      if (p && p !== h && !p.querySelector(".nx-mock") && (p.textContent || "").trim().length < 25) p.remove();
    });
    h.querySelectorAll("*").forEach(function (e) {
      if (!e.children.length && /Arraste para girar/i.test(e.textContent || "")) {
        var p = e.parentElement;
        e.remove();
        if (p && p !== h && !p.children.length && !(p.textContent || "").trim()) p.remove();
      }
    });
    var demoBtn = null;
    l.querySelectorAll("button,a").forEach(function (b) {
      if (!demoBtn && /Ver Demo/i.test(b.textContent || "")) demoBtn = b;
    });
    if (demoBtn && !l.querySelector(".nx-antiban-hero")) {
      var ab = document.createElement("div");
      ab.className = "nx-antiban-hero";
      ab.innerHTML = '<div class="nx-ab-top"><span class="nx-ab-badge">🛡️ SISTEMA ANTI-BANIMENTO</span><span class="nx-ab-live">● PREVENÇÃO ATIVA</span></div><div class="nx-ab-text">Tecnologia <strong>Anti-Banimento</strong> nativa, desenvolvida para ajudar seus criativos a respeitar as regras do TikTok Shop.</div>';
      var titleEl = Array.from(l.querySelectorAll("h1,h2,div,p")).find(function(el){ return el.children.length <= 2 && /Transforme produtos/i.test(el.textContent || ""); });
      if (titleEl && titleEl.parentNode) { titleEl.parentNode.insertBefore(ab, titleEl); } else { l.insertBefore(ab, l.firstChild); }
    }
    var m = rawMock.cloneNode(false);
    rawMock.parentNode.replaceChild(m, rawMock);
    m.classList.add("nx-iphone-pro");
    m.removeAttribute("aria-hidden");
    m.innerHTML = '<div class="nx-ip-btn nx-ip-btn-l1"></div><div class="nx-ip-btn nx-ip-btn-l2"></div><div class="nx-ip-btn nx-ip-btn-r"></div><div class="nx-ip-bezel"><div class="nx-ip-island"><span></span></div><img class="nx-ip-poster" alt="" decoding="async"><video class="nx-ip-vid is-front" muted playsinline webkit-playsinline preload="auto"></video><video class="nx-ip-vid" muted playsinline webkit-playsinline preload="auto"></video><div class="nx-ip-glare"></div><div class="nx-ip-hud"><span class="nx-ip-pill" data-nx-i18n="off"><i class="nx-ip-dot"></i> NEXORA.AI 9:16</span><button type="button" class="nx-ip-mute">🔇</button><button type="button" class="nx-ip-next">↻</button></div></div>';
    var vids = m.querySelectorAll(".nx-ip-vid"), poster = m.querySelector(".nx-ip-poster"), mu = m.querySelector(".nx-ip-mute"), nx = m.querySelector(".nx-ip-next");
    var v = vids[0], back = vids[1], pending = null, switching = null, preloadTimer = 0;
    // Autoplay silencioso até ação deliberada; preferência permanece em toda a playlist.
    var audioOn = false;
    mu.setAttribute("data-nx-i18n", "off");
    nx.setAttribute("data-nx-i18n", "off");
    nx.setAttribute("aria-label", "Trocar vídeo");
    nx.title = "Trocar vídeo";
    // Apenas o relógio restante tem fundo correspondente.
    var SYNC = { "demo-3.mp4": 0 };
    function base(u) { return String(u).split("/").pop(); }
    function posterOf(u) { return "./showcase/" + base(u).replace(/^demo-/, "poster-").replace(/\.mp4$/, ".webp"); }
    function syncBg(u) { var bg = window.NX_HEROBG; if (!bg) return; var i = SYNC[base(u)]; if (i === undefined) bg.unpin(); else bg.pin(i); }
    function syncMu() {
      var active = switching ? switching.incoming : v;
      var audible = audioOn && !active.muted && active.volume > 0;
      mu.textContent = audible ? "🔊" : "🔇";
      mu.setAttribute("aria-pressed", String(audible));
      mu.setAttribute("aria-label", audible ? "Silenciar vídeo" : "Ativar som do vídeo");
      mu.title = audible ? "Silenciar vídeo" : "Ativar som do vídeo";
    }
    function applyAudio(el) {
      el.defaultMuted = !audioOn;
      el.muted = !audioOn; el.volume = 1;
    }
    function play(el) { try { return Promise.resolve(el.play()); } catch (e) { return Promise.reject(e); } }
    function prepare() {
      clearTimeout(preloadTimer); preloadTimer = 0;
      if (switching || pending) return;
      pending = nxt();
      back.pause(); back.muted = true; back.defaultMuted = true;
      back.poster = posterOf(pending); back.src = pending; back.preload = "auto";
      back.load();
    }
    function pl(fromClick) {
      if (switching) {
        // Clique durante o carregamento não é perdido; completa o próximo clipe primeiro.
        if (fromClick) switching.advance = true;
        return;
      }
      if (!pending) prepare();
      var url = pending; pending = null;
      var incoming = back, outgoing = v;
      var request = { incoming: incoming, advance: false, timer: 0 };
      switching = request;
      outgoing.muted = true;
      applyAudio(incoming); syncMu();
      try { incoming.currentTime = 0; } catch (e) {}
      function clean() {
        clearTimeout(request.timer);
        incoming.removeEventListener("playing", swap);
        incoming.removeEventListener("error", fail);
      }
      function fail() {
        if (switching !== request) return;
        clean(); incoming.pause(); incoming.muted = true;
        switching = null; applyAudio(outgoing); syncMu();
        if (outgoing.ended || !outgoing.currentSrc) {
          preloadTimer = setTimeout(function () { pl(false); }, 500);
        } else { prepare(); }
      }
      function swap() {
        if (switching !== request) return;
        clean();
        if (poster) poster.src = posterOf(url);
        incoming.classList.add("is-front"); outgoing.classList.remove("is-front");
        outgoing.muted = true; outgoing.pause();
        v = incoming; back = outgoing; switching = null;
        syncMu(); syncBg(url);
        if (request.advance) pl(false);
        else preloadTimer = setTimeout(prepare, 550);
      }
      incoming.addEventListener("playing", swap, { once: true });
      incoming.addEventListener("error", fail, { once: true });
      request.timer = setTimeout(fail, 10000);
      play(incoming).then(swap).catch(function () {
        if (switching !== request) return;
        // Alguns navegadores bloqueiam autoplay audível na troca. Não interromper a demo;
        // manter a preferência e permitir reativação direta no botão.
        incoming.muted = true; syncMu();
        play(incoming).then(swap).catch(fail);
      });
    }
    Array.prototype.forEach.call(vids, function (el) {
      el.addEventListener("ended", function () { if (el === v) pl(false); });
      el.addEventListener("volumechange", function () { if (el === v || (switching && el === switching.incoming)) syncMu(); });
    });
    function setSound(on) {
      audioOn = on;
      var active = switching ? switching.incoming : v;
      (active === v ? back : v).muted = true;
      applyAudio(active); syncMu();
      play(active).catch(function () {
        if (active !== v && (!switching || switching.incoming !== active)) return;
        active.muted = true; syncMu(); play(active).catch(function () {});
      });
    }
    mu.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var active = switching ? switching.incoming : v;
      setSound(active.muted || active.volume === 0);
    });
    function demoWithSound() {
      var ip = document.querySelector(".ipx-v"); if (ip) ip.muted = true;
      var active = switching ? switching.incoming : v;
      try { active.currentTime = 0; } catch (e) {}
      setSound(true);
    }
    nx.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); pl(true); });
    m.addEventListener("click", function (e) { if (!e.target.closest("button")) pl(true); });
    if (demoBtn) {
      demoBtn.addEventListener("click", function (e) {
        e.preventDefault(); e.stopImmediatePropagation();
        m.scrollIntoView({ behavior: "smooth", block: "center" });
        demoWithSound();
      }, true);
    }
    if (!l.querySelector(".nx-legal-disclaimer")) {
      var disc = document.createElement("div");
      disc.className = "nx-legal-disclaimer";
      disc.innerHTML = '<strong>Aviso de Responsabilidade:</strong> A NEXORA.AI oferece recursos de prevenção e conformidade com as regras das plataformas, mas não garante a aprovação de conteúdo nem a ausência de bloqueios, restrições ou banimentos. O resultado depende das políticas de cada plataforma e do uso que o usuário faz do material gerado, inclusive de edições feitas antes ou depois da publicação.';
      l.appendChild(disc);
    }
    if (!document.getElementById("nxGlobalLegalFooter")) {
      var gf = document.createElement("footer");
      gf.id = "nxGlobalLegalFooter";
      gf.className = "nx-legal-disclaimer nx-legal-global";
      gf.innerHTML = '<strong>Aviso de Responsabilidade:</strong> Os recursos de prevenção e conformidade da NEXORA.AI não garantem imunidade a restrições ou banimentos. A responsabilidade pela publicação e por eventuais edições do material gerado é do usuário.';
      document.body.appendChild(gf);
    }
    pl(false);
    sc();
    if (window.NX_SEPARATE) window.NX_SEPARATE();
  }
  window.addEventListener("scroll", sc, { passive: true });
  new MutationObserver(go).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(go, 80);
  setTimeout(go, 400);
})();

/* === HERO BG: fundo cinematografico rotativo restrito ao .nx-fold1 === */
(function initNxHeroBg() {
  var IMGS = ["showcase/bg-watch.webp", "showcase/bg-headphone.webp", "showcase/bg-styler.webp"];
  var INTERVAL = 8000, MAX_PX = 15;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");
  var state = null;

  function mount() {
    var fold = document.querySelector(".nx-fold1");
    if (!fold || fold.querySelector(":scope > .nx-herobg")) return;
    var wrap = document.createElement("div");
    wrap.className = "nx-herobg"; wrap.setAttribute("aria-hidden", "true"); wrap.setAttribute("data-active", "0");
    var par = document.createElement("div"); par.className = "nx-herobg-par";
    var layers = IMGS.map(function (src, i) {
      var d = document.createElement("div");
      d.className = "nx-herobg-layer" + (i === 0 ? " is-active" : "");
      d.style.backgroundImage = "url(" + src + ")";
      par.appendChild(d); return d;
    });
    wrap.appendChild(par);
    fold.insertBefore(wrap, fold.firstChild);
    if (state && state.timer) clearInterval(state.timer);
    state = { fold: fold, wrap: wrap, par: par, layers: layers, idx: 0, tx: 0, ty: 0, cx: 0, cy: 0, raf: 0, timer: 0 };
    var st = state;
    st.pinned = false;
    st.activate = function (i) {
      if (i === st.idx) return;
      st.layers[st.idx].classList.remove("is-active");
      st.idx = i;
      st.layers[st.idx].classList.add("is-active"); st.wrap.setAttribute("data-active", String(st.idx));
    };
    st.timer = setInterval(function () {
      if (!st.fold.isConnected) { clearInterval(st.timer); return; }
      if (document.hidden || st.pinned || (reduce && reduce.matches)) return;
      st.activate((st.idx + 1) % st.layers.length);
    }, INTERVAL);
    function tick() {
      st.cx += (st.tx - st.cx) * 0.06; st.cy += (st.ty - st.cy) * 0.06;
      st.par.style.transform = "translate3d(" + st.cx.toFixed(2) + "px," + st.cy.toFixed(2) + "px,0)";
      st.raf = (Math.abs(st.tx - st.cx) > 0.05 || Math.abs(st.ty - st.cy) > 0.05) ? requestAnimationFrame(tick) : 0;
    }
    fold.addEventListener("mousemove", function (e) {
      if (reduce && reduce.matches) return;
      var r = fold.getBoundingClientRect();
      st.tx = Math.max(-MAX_PX, Math.min(MAX_PX, -((e.clientX - r.left) / r.width - 0.5) * 2 * MAX_PX));
      st.ty = Math.max(-MAX_PX, Math.min(MAX_PX, -((e.clientY - r.top) / r.height - 0.5) * 2 * MAX_PX));
      if (!st.raf) st.raf = requestAnimationFrame(tick);
    }, { passive: true });
  }
  // Sincronia com o comercial do iPhone: pin(i) fixa o produto correspondente; unpin() devolve ao ciclo normal de 8 s
  window.NX_HEROBG = {
    pin: function (i) { if (!state || !(i >= 0 && i < state.layers.length)) return; state.pinned = true; state.activate(i); },
    unpin: function () { if (state) state.pinned = false; }
  };
  function boot() {
    mount();
    new MutationObserver(function () { if (!document.querySelector(".nx-fold1 > .nx-herobg") && document.querySelector(".nx-fold1")) mount(); })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

/* === v62: MENU MOBILE COMPACTO (<=690px) — reaproveita os botoes/handlers existentes (Planos, Extrato, Indicar, Apresentacao, Som, Saldo) === */
(function initNxMobileMenu() {
  var doc = document, pop = null, btn = null;
  function q(s) { return doc.querySelector(s); }
  function txt(s, fb) { var e = q(s), t = e && (e.textContent || "").trim(); return t || fb; }
  function bar() { return doc.getElementById("nxExecTopBar"); }
  function isOpen() { return !!pop && !pop.hidden; }
  function close(refocus) {
    if (!pop || pop.hidden) return;
    pop.hidden = true; if (btn) btn.setAttribute("aria-expanded", "false");
    if (refocus && btn) btn.focus();
  }
  // Os popovers de Indicar e Som ancoram no botao de origem (oculto no mobile): ancora temporaria logo abaixo da barra
  function viaAnchor(src) {
    if (!src) return;
    var b = bar(), top = b ? b.getBoundingClientRect().bottom - 6 : 50, old = src.getAttribute("style");
    src.style.cssText = (old || "") + ";display:block!important;position:fixed!important;left:12px!important;top:" + top + "px!important;width:1px!important;height:1px!important;visibility:hidden!important;";
    try { src.click(); } finally { if (old === null) src.removeAttribute("style"); else src.setAttribute("style", old); }
  }
  function clickSrc(sel) { var e = q(sel); if (e) e.click(); }
  function items() {
    var logged = doc.documentElement.classList.contains("nx-logged");
    var credits = txt("#nxExecCreditsPill", "Saldo").replace(/^[^\p{L}\p{N}]+/u, "");
    var snd = q(".nx-snd-btn"), sndOn = snd && snd.getAttribute("aria-pressed") === "true";
    var share = txt(".nx-share-btn", "Indicar").replace(/^[^\p{L}\p{N}]+/u, "");
    return [
      { ico: "🪙", label: credits, cls: "nx-mm-bal", run: function () { clickSrc(logged ? "#nxExecBtnLedger" : "#nxExecBtnAuth"); } },
      { ico: "💳", label: txt("#nxExecBtnPlans", "Planos e Recarga"), run: function () { clickSrc("#nxExecBtnPlans"); } },
      { ico: "🧾", label: txt("#nxExecBtnLedger", "Extrato"), run: function () { clickSrc("#nxExecBtnLedger"); } },
      { ico: "🎁", label: share, run: function () { viaAnchor(q(".nx-share-btn")); } },
      { ico: "✨", label: txt(".nx-apres-btn", "Apresentação"), run: function () { clickSrc(".nx-apres-btn"); } },
      { ico: sndOn ? "🔊" : "🔈", label: (snd && snd.getAttribute("aria-label")) || "Som da interface", run: function () { viaAnchor(snd); } }
    ];
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function open() {
    if (!pop) return;
    var list = items(), b = bar();
    pop.innerHTML = list.map(function (it, i) { return '<button type="button" role="menuitem" class="nx-mm-item ' + (it.cls || "") + '" data-i="' + i + '"><span class="ico" aria-hidden="true">' + it.ico + '</span><span class="lb">' + esc(it.label) + "</span></button>"; }).join("");
    pop._items = list;
    pop.style.top = ((b ? b.getBoundingClientRect().bottom : 50) + 6) + "px";
    pop.hidden = false; btn.setAttribute("aria-expanded", "true");
    var f = pop.querySelector(".nx-mm-item"); if (f) f.focus({ preventScroll: true });
  }
  function build() {
    var right = q(".nx-exec-right"); if (!right) return false;
    if (right.querySelector(".nx-mm-btn")) return true;
    btn = doc.createElement("button"); btn.type = "button"; btn.className = "nx-mm-btn";
    btn.setAttribute("aria-label", "Menu"); btn.setAttribute("aria-haspopup", "menu"); btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>';
    pop = doc.createElement("div"); pop.className = "nx-mm-pop"; pop.setAttribute("role", "menu"); pop.setAttribute("aria-label", "Menu"); pop.hidden = true;
    btn.addEventListener("click", function () { isOpen() ? close(false) : open(); });
    pop.addEventListener("click", function (e) {
      var el = e.target.closest && e.target.closest(".nx-mm-item"); if (!el) return;
      var it = pop._items && pop._items[+el.getAttribute("data-i")]; close(false);
      if (it) setTimeout(function () { try { it.run(); } catch (x) {} }, 0);
    });
    doc.addEventListener("pointerdown", function (e) { if (isOpen() && !pop.contains(e.target) && !btn.contains(e.target)) close(false); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) { e.stopPropagation(); close(true); } }, true);
    window.addEventListener("resize", function () { if (window.innerWidth > 900) close(false); });
    right.appendChild(btn); doc.body.appendChild(pop); return true;
  }
  var n = 0, t = setInterval(function () { n++; if (build() || n >= 60) clearInterval(t); }, 400);
  build();
})();
