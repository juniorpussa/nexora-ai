const fs = require("fs");
const cp = require("child_process");
let js = fs.readFileSync("nexora-cinema-skin.js", "utf8").replace(/\/\* ==== v=35 ==== \*\/[\s\S]*$/, "");
let css = fs.readFileSync("nexora-cinema-skin.css", "utf8").replace(/\/\* ==== v=35 ==== \*\/[\s\S]*$/, "");
js += `
/* ==== v=36 ==== */
(function () {
  var V = ["./showcase/demo-1.mp4", "./showcase/demo-2.mp4", "./showcase/demo-3.mp4", "./showcase/demo-4.mp4", "./showcase/demo-5.mp4"];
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
  function sc() {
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
      if (/^(Come\u00e7ar Agora|Voltar ao Est\u00fadio|Start Now|Back to Studio|Empezar Ahora|Volver al Estudio)$/i.test((e.textContent || "").trim())) e.remove();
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
      ab.innerHTML = '<span class="nx-ab-badge">\uD83D\uDEE1\uFE0F EXCLUSIVO</span> <strong>A \u00fanica plataforma com Sistema Anti-Banimento nativo para TikTok Shop.</strong>';
      var anchor = demoBtn.parentElement && demoBtn.parentElement !== h ? demoBtn.parentElement : demoBtn;
      anchor.parentNode.insertBefore(ab, anchor);
    }
    var m = rawMock.cloneNode(false);
    rawMock.parentNode.replaceChild(m, rawMock);
    m.classList.add("nx-iphone-pro");
    m.innerHTML = '<div class="nx-ip-btn nx-ip-btn-l1"></div><div class="nx-ip-btn nx-ip-btn-l2"></div><div class="nx-ip-btn nx-ip-btn-r"></div><div class="nx-ip-bezel"><div class="nx-ip-island"><span></span></div><video class="nx-ip-vid" muted playsinline preload="metadata"></video><div class="nx-ip-glare"></div><div class="nx-ip-hud"><span class="nx-ip-pill" data-nx-i18n="off"><i class="nx-ip-dot"></i> NEXORA.AI 9:16</span><button type="button" class="nx-ip-mute">\uD83D\uDD07</button><button type="button" class="nx-ip-next">\u21BB</button></div></div>';
    var v = m.querySelector(".nx-ip-vid"), mu = m.querySelector(".nx-ip-mute"), nx = m.querySelector(".nx-ip-next");
    var switching = false;
    function pl(u) {
      if (switching) return;
      switching = true;
      v.src = nxt();
      if (u) { v.muted = false; mu.textContent = "\uD83D\uDD0A"; }
      var p = v.play();
      if (p && p.then) {
        p.then(function () { switching = false; }).catch(function () {
          v.muted = true; mu.textContent = "\uD83D\uDD07";
          v.play().catch(function () {});
          switching = false;
        });
      } else { switching = false; }
    }
    v.addEventListener("ended", function () { pl(false); });
    v.addEventListener("error", function () { switching = false; setTimeout(function () { pl(false); }, 300); });
    mu.addEventListener("click", function (e) {
      e.stopPropagation();
      v.muted = !v.muted;
      mu.textContent = v.muted ? "\uD83D\uDD07" : "\uD83D\uDD0A";
      if (v.paused) v.play().catch(function () {});
    });
    nx.addEventListener("click", function (e) { e.stopPropagation(); pl(false); });
    m.addEventListener("click", function () { pl(false); });
    if (demoBtn) {
      demoBtn.addEventListener("click", function (e) {
        e.preventDefault(); e.stopImmediatePropagation();
        m.scrollIntoView({ behavior: "smooth", block: "center" });
        pl(true);
      }, true);
    }
    if (!l.querySelector(".nx-legal-disclaimer")) {
      var disc = document.createElement("div");
      disc.className = "nx-legal-disclaimer";
      disc.innerHTML = '<strong>Aviso de Responsabilidade:</strong> A NEXORA.AI entrega criativos e roteiros protegidos pelo nosso sistema anti-banimento nativo. N\u00e3o nos responsabilizamos por bloqueios, restri\u00e7\u00f5es ou banimentos de conta caso o usu\u00e1rio edite, altere textos, \u00e1udios, imagens ou modifique qualquer elemento gerado antes ou depois da publica\u00e7\u00e3o.';
      l.appendChild(disc);
    }
    if (!document.getElementById("nxGlobalLegalFooter")) {
      var gf = document.createElement("footer");
      gf.id = "nxGlobalLegalFooter";
      gf.className = "nx-legal-disclaimer nx-legal-global";
      gf.innerHTML = '<strong>Aviso de Responsabilidade:</strong> A NEXORA.AI aplica blindagem anti-banimento nativa nos v\u00eddeos e criativos gerados. N\u00e3o nos responsabilizamos por restri\u00e7\u00f5es ou banimentos caso o usu\u00e1rio edite qualquer coisa no material gerado.';
      document.body.appendChild(gf);
    }
    pl(false);
    sc();
  }
  window.addEventListener("scroll", sc, { passive: true });
  new MutationObserver(go).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(go, 80);
  setTimeout(go, 400);
})();
`;
css += `
/* ==== v=36 ==== */
.nx-hero-has-bg{position:relative!important;overflow:hidden!important;display:grid!important;grid-template-columns:minmax(0,1.15fr) minmax(280px,.85fr)!important;align-items:center!important;justify-items:center!important;gap:clamp(24px,4vw,56px)!important;max-width:1180px!important;margin:0 auto!important}
.nx-hero-has-bg>*:not(.nx-mock):not(.nx-hero-right):not(.nx-hero-media){justify-self:start!important;text-align:left!important}
@media(max-width:900px){.nx-hero-has-bg{grid-template-columns:1fr!important}.nx-hero-has-bg>*:not(.nx-mock){justify-self:center!important;text-align:center!important}}
.nx-antiban-hero{display:inline-flex;flex-wrap:wrap;align-items:center;gap:10px;margin:14px 0 18px;padding:11px 16px;border-radius:14px;background:linear-gradient(135deg,rgba(16,185,129,.16),rgba(56,189,248,.14));border:1px solid rgba(52,211,153,.5);box-shadow:0 0 28px rgba(16,185,129,.18);color:#ecfdf5;font-size:14px;line-height:1.4;max-width:560px}
.nx-antiban-hero strong{color:#ffffff;font-weight:700}
.nx-ab-badge{padding:3px 9px;border-radius:999px;background:rgba(16,185,129,.28);border:1px solid rgba(52,211,153,.65);color:#6ee7b7;font-size:11px;font-weight:800;letter-spacing:.05em;white-space:nowrap}
.nx-legal-disclaimer{max-width:960px;margin:32px auto 12px;padding:14px 20px;border-radius:12px;background:rgba(15,23,42,.72);border:1px solid rgba(148,163,184,.22);color:#94a3b8;font-size:12.5px;line-height:1.55;text-align:center}
.nx-legal-disclaimer strong{color:#e2e8f0}
.nx-legal-global{margin:28px auto 36px;width:calc(100% - 32px)}
.nx-mock.nx-iphone-pro{width:300px!important;max-width:78vw!important;aspect-ratio:9/19.3!important;height:auto!important;margin:0 auto!important;padding:10px!important;border-radius:46px!important;background:linear-gradient(145deg,#4b5262,#1c202b 28%,#2e3442 52%,#13161f 78%,#3e4554)!important;box-shadow:0 30px 70px rgba(0,0,0,.78),0 0 0 1px rgba(255,255,255,.22),0 0 48px rgba(56,189,248,.18)!important;position:relative!important;cursor:pointer!important;display:flex!important;transform:translateZ(0)}
.nx-mock.nx-iphone-pro>*:not(.nx-ip-bezel):not(.nx-ip-btn){display:none!important}
.nx-ip-btn{position:absolute;background:linear-gradient(180deg,#525969,#232834);border-radius:3px;pointer-events:none}
.nx-ip-btn-l1{left:-3px;top:108px;width:3px;height:34px}.nx-ip-btn-l2{left:-3px;top:154px;width:3px;height:54px}.nx-ip-btn-r{right:-3px;top:136px;width:3px;height:68px}
.nx-ip-bezel{position:relative;width:100%;height:100%;border-radius:37px;overflow:hidden;background:#05070e;box-shadow:inset 0 0 0 2px #090c14;transform:translateZ(0)}
.nx-ip-island{position:absolute;top:11px;left:50%;transform:translateX(-50%);width:88px;height:24px;border-radius:999px;background:#040509;z-index:5;display:flex;align-items:center;justify-content:flex-end;padding-right:9px}
.nx-ip-island span{width:9px;height:9px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#38bdf8,#0f172a 70%);opacity:.75}
.nx-ip-vid{width:100%;height:100%;object-fit:cover;display:block;transform:translateZ(0)}
.nx-ip-glare{position:absolute;inset:0;pointer-events:none;z-index:3;background:linear-gradient(125deg,rgba(255,255,255,.12),rgba(255,255,255,.01) 34%,transparent 55%)}
.nx-ip-hud{position:absolute;left:12px;right:12px;bottom:14px;z-index:4;display:flex;align-items:center;gap:6px}
.nx-ip-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:rgba(7,11,22,.85);border:1px solid rgba(255,255,255,.16);color:#f8fafc;font-size:11px;font-weight:600}
.nx-ip-dot{width:6px;height:6px;border-radius:50%;background:#38bdf8;box-shadow:0 0 8px #38bdf8}
.nx-ip-mute,.nx-ip-next{width:28px;height:28px;border-radius:50%;background:rgba(7,11,22,.85);border:1px solid rgba(255,255,255,.18);color:#f8fafc;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.nx-ip-mute{margin-left:auto}
html.nx-landing-on:not(.nx-past-landing) .nx-side,html.nx-landing-on:not(.nx-past-landing) aside,html.nx-landing-on:not(.nx-past-landing) [class*="sidebar"]{display:none!important}
html.nx-landing-on:not(.nx-past-landing) #nxLanding{margin-left:0!important;width:100%!important;max-width:100%!important}
html.nx-landing-on.nx-past-landing .layout{display:grid!important;opacity:1!important;visibility:visible!important;pointer-events:auto!important}
#nxLanding{position:relative!important;z-index:5!important}
`;
fs.writeFileSync("nexora-cinema-skin.js", js, "utf8");
fs.writeFileSync("nexora-cinema-skin.css", css, "utf8");
fs.writeFileSync("index.html", fs.readFileSync("index.html", "utf8").replace(/\?v=\d+/g, "?v=36"), "utf8");
cp.execSync('node --check nexora-cinema-skin.js && git add -A && git commit -m "fix(landing): v=36 videos fluidos, destaque anti-ban tiktok shop e aviso legal" && git push origin main', { stdio: "inherit" });
