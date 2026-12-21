const fs = require("fs");
const cp = require("child_process");

function fixMojibake(str) {
  const map = {8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
  let out = str;
  for (let pass = 0; pass < 3; pass++) {
    const next = out.replace(/(?:[\u00C2-\u00F4][\u0080-\u00BF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u0192\u02C6\u02DC\u2013-\u203A\u20AC\u2122]{1,5})+/g, (seg) => {
      const bytes = [];
      for (let i = 0; i < seg.length; i++) {
        const c = seg.charCodeAt(i);
        bytes.push(c <= 255 ? c : (map[c] || 63));
      }
      const dec = Buffer.from(bytes).toString("utf8");
      return dec.includes("\uFFFD") ? seg : dec;
    });
    if (next === out) break;
    out = next;
  }
  return out;
}

for (const file of fs.readdirSync(".")) {
  if (!/\.(html|js|css)$/.test(file) || file === "_v35.js") continue;
  const raw = fs.readFileSync(file, "utf8");
  const fixed = fixMojibake(raw);
  if (fixed !== raw) fs.writeFileSync(file, fixed, "utf8");
}

let js = fs.readFileSync("nexora-cinema-skin.js", "utf8").replace(/\/\* ==== v=30[\s\S]*$/, "");
let css = fs.readFileSync("nexora-cinema-skin.css", "utf8").replace(/\/\* ==== v=30[\s\S]*$/, "");

js += `
/* ==== v=35 ==== */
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
    var l = document.getElementById("nxLanding");
    if (!l || l.dataset.v35 === "1") return;
    var m = l.querySelector(".nx-mock");
    if (!m) return;
    l.dataset.v35 = "1";
    l.querySelectorAll("button,a").forEach(function (e) {
      if (/^(Come\u00e7ar Agora|Voltar ao Est\u00fadio|Start Now|Back to Studio|Empezar Ahora|Volver al Estudio)$/i.test((e.textContent || "").trim())) e.remove();
    });
    var h = l.querySelector(".nx-hero") || m.closest("section") || l;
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
    m.classList.add("nx-iphone-pro");
    m.innerHTML = '<div class="nx-ip-btn nx-ip-btn-l1"></div><div class="nx-ip-btn nx-ip-btn-l2"></div><div class="nx-ip-btn nx-ip-btn-r"></div><div class="nx-ip-bezel"><div class="nx-ip-island"><span></span></div><video class="nx-ip-vid" muted playsinline preload="auto"></video><div class="nx-ip-glare"></div><div class="nx-ip-hud"><span class="nx-ip-pill" data-nx-i18n="off"><i class="nx-ip-dot"></i> NEXORA.AI 9:16</span><button type="button" class="nx-ip-mute">\uD83D\uDD07</button><button type="button" class="nx-ip-next">\u21BB</button></div></div>';
    var v = m.querySelector(".nx-ip-vid"), mu = m.querySelector(".nx-ip-mute"), nx = m.querySelector(".nx-ip-next");
    function pl(u) {
      var s = nxt();
      v.pause(); v.src = s; v.load();
      if (u) { v.muted = false; mu.textContent = "\uD83D\uDD0A"; }
      var p = v.play();
      if (p && p.catch) p.catch(function () { v.muted = true; mu.textContent = "\uD83D\uDD07"; v.play().catch(function () {}); });
    }
    v.addEventListener("ended", function () { pl(false); });
    v.addEventListener("error", function () { pl(false); });
    mu.addEventListener("click", function (e) {
      e.stopPropagation();
      v.muted = !v.muted;
      mu.textContent = v.muted ? "\uD83D\uDD07" : "\uD83D\uDD0A";
      if (v.paused) v.play().catch(function () {});
    });
    nx.addEventListener("click", function (e) { e.stopPropagation(); pl(false); });
    m.addEventListener("click", function () { pl(false); });
    l.querySelectorAll("button,a").forEach(function (b) {
      if (/Ver Demo/i.test(b.textContent || "")) {
        b.addEventListener("click", function (e) {
          e.preventDefault(); e.stopImmediatePropagation();
          m.scrollIntoView({ behavior: "smooth", block: "center" });
          pl(true);
        }, true);
      }
    });
    pl(false);
    sc();
  }
  window.addEventListener("scroll", sc, { passive: true });
  new MutationObserver(go).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(go, 100);
  setTimeout(go, 500);
})();
`;

css += `
/* ==== v=35 ==== */
.nx-hero-has-bg{position:relative!important;overflow:hidden!important;display:grid!important;grid-template-columns:minmax(0,1.15fr) minmax(280px,.85fr)!important;align-items:center!important;justify-items:center!important;gap:clamp(24px,4vw,56px)!important;max-width:1180px!important;margin:0 auto!important}
.nx-hero-has-bg>*:not(.nx-mock):not(.nx-hero-right):not(.nx-hero-media){justify-self:start!important;text-align:left!important}
@media(max-width:900px){.nx-hero-has-bg{grid-template-columns:1fr!important}.nx-hero-has-bg>*:not(.nx-mock){justify-self:center!important;text-align:center!important}}
.nx-mock.nx-iphone-pro{width:300px!important;max-width:78vw!important;aspect-ratio:9/19.3!important;height:auto!important;margin:0 auto!important;padding:10px!important;border-radius:46px!important;background:linear-gradient(145deg,#4b5262,#1c202b 28%,#2e3442 52%,#13161f 78%,#3e4554)!important;box-shadow:0 30px 70px rgba(0,0,0,.78),0 0 0 1px rgba(255,255,255,.22),0 0 48px rgba(56,189,248,.18)!important;position:relative!important;cursor:pointer!important;display:flex!important}
.nx-mock.nx-iphone-pro>*:not(.nx-ip-bezel):not(.nx-ip-btn){display:none!important}
.nx-ip-btn{position:absolute;background:linear-gradient(180deg,#525969,#232834);border-radius:3px;pointer-events:none}
.nx-ip-btn-l1{left:-3px;top:108px;width:3px;height:34px}.nx-ip-btn-l2{left:-3px;top:154px;width:3px;height:54px}.nx-ip-btn-r{right:-3px;top:136px;width:3px;height:68px}
.nx-ip-bezel{position:relative;width:100%;height:100%;border-radius:37px;overflow:hidden;background:#05070e;box-shadow:inset 0 0 0 2px #090c14}
.nx-ip-island{position:absolute;top:11px;left:50%;transform:translateX(-50%);width:88px;height:24px;border-radius:999px;background:#040509;z-index:5;display:flex;align-items:center;justify-content:flex-end;padding-right:9px}
.nx-ip-island span{width:9px;height:9px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#38bdf8,#0f172a 70%);opacity:.75}
.nx-ip-vid{width:100%;height:100%;object-fit:cover;display:block}
.nx-ip-glare{position:absolute;inset:0;pointer-events:none;z-index:3;background:linear-gradient(125deg,rgba(255,255,255,.14),rgba(255,255,255,.02) 34%,transparent 55%)}
.nx-ip-hud{position:absolute;left:12px;right:12px;bottom:14px;z-index:4;display:flex;align-items:center;gap:6px}
.nx-ip-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:rgba(7,11,22,.72);border:1px solid rgba(255,255,255,.16);color:#f8fafc;font-size:11px;font-weight:600;backdrop-filter:blur(8px)}
.nx-ip-dot{width:6px;height:6px;border-radius:50%;background:#38bdf8;box-shadow:0 0 8px #38bdf8}
.nx-ip-mute,.nx-ip-next{width:28px;height:28px;border-radius:50%;background:rgba(7,11,22,.75);border:1px solid rgba(255,255,255,.18);color:#f8fafc;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.nx-ip-mute{margin-left:auto}
html.nx-landing-on:not(.nx-past-landing) .nx-side,html.nx-landing-on:not(.nx-past-landing) aside,html.nx-landing-on:not(.nx-past-landing) [class*="sidebar"]{display:none!important}
html.nx-landing-on:not(.nx-past-landing) #nxLanding{margin-left:0!important;width:100%!important;max-width:100%!important}
html.nx-landing-on.nx-past-landing .layout{display:grid!important;opacity:1!important;visibility:visible!important;pointer-events:auto!important}
#nxLanding{position:relative!important;z-index:5!important}
`;

fs.writeFileSync("nexora-cinema-skin.js", js, "utf8");
fs.writeFileSync("nexora-cinema-skin.css", css, "utf8");
fs.writeFileSync("index.html", fs.readFileSync("index.html", "utf8").replace(/\?v=\d+/g, "?v=35"), "utf8");
cp.execSync('node --check nexora-cinema-skin.js && git add -A && git commit -m "fix(ui): v=35 utf8, player unico e estudio limpo" && git push origin main', { stdio: "inherit" });
