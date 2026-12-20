// NEXORA.AI -> 🗂️ Minha Biblioteca (módulo isolado). Carregado pelo index.html com UMA tag <script>.
// Guarda automaticamente as imagens (Remover Fundo, Creative Studio) e vídeos (Superprodução) do usuário em /api/media-library para reutilizar sem gastar créditos.
// Captura 100% passiva: só LÊ o DOM/IndexedDB depois que o motor já entregou o resultado; qualquer falha é silenciosa e nunca bloqueia ou altera a geração.
// "Usar no Vídeo" só chama as funções públicas já existentes (setUploadedProduct com o gatilho pago desligado) — nunca gera nem cobra nada.
(function () {
  "use strict";
  var MAX = 50 * 1024 * 1024;
  var state = { items: [], total: 0, type: "all", q: "", opened: false, loading: false };
  var panel, tab, nav, scanTimer = null, queue = Promise.resolve(), seen = {};
  function $(id) { return document.getElementById(id); }
  function h(tag, props, kids) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === "class") e.className = props[k]; else if (k === "text") e.textContent = props[k]; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), props[k]); else e.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function token() {
    try { var k = Object.keys(localStorage).find(function (x) { return x.indexOf("auth-token") >= 0; }); if (k) return JSON.parse(localStorage.getItem(k)).access_token || ""; } catch (e) {}
    return "";
  }
  function call(method, qs, opts) {
    var t = token();
    if (!t) return Promise.reject(Object.assign(new Error("Entre na sua conta NEXORA para usar a biblioteca."), { code: "NAO_AUTENTICADO" }));
    opts = opts || {};
    var headers = Object.assign({ Authorization: "Bearer " + t }, opts.headers || {});
    return fetch("/api/media-library" + (qs ? "?" + qs : ""), { method: method, headers: headers, body: opts.body }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || !d.ok) throw Object.assign(new Error(d.message || d.code || "Falha HTTP " + r.status), { code: d.code });
        return d;
      });
    });
  }

  // ---------- captura automática (passiva e à prova de falhas) ----------
  function dims(src, isVideo) {
    return new Promise(function (resolve) {
      try {
        if (isVideo) { resolve({}); return; }
        var im = new Image();
        im.onload = function () { resolve({ w: im.naturalWidth, h: im.naturalHeight }); };
        im.onerror = function () { resolve({}); };
        im.src = src;
      } catch (e) { resolve({}); }
    });
  }
  function saveBlob(blob, meta) {
    var type = (blob.type || "").split(";")[0] || (meta.video ? "video/mp4" : "image/png");
    if (!/^(image\/(png|jpeg|webp)|video\/mp4)$/.test(type)) return Promise.resolve(false);
    if (!blob.size || blob.size > MAX) return Promise.resolve(false);
    var headers = { "Content-Type": type, "x-source-module": encodeURIComponent(meta.source || ""), "x-title": encodeURIComponent(meta.title || "") };
    if (meta.w) headers["x-width"] = String(meta.w); if (meta.h) headers["x-height"] = String(meta.h);
    return call("POST", "", { headers: headers, body: blob }).then(function () { return true; });
  }
  // Fila sequencial: uma captura por vez, sem competir com a geração; erros são engolidos.
  function enqueue(key, job) {
    if (seen[key]) return; seen[key] = 1;
    queue = queue.then(job).then(function (ok) { if (ok && state.opened) load(); }).catch(function () { delete seen[key]; });
  }
  function captureImage(src, source, title) {
    var key = "i:" + source + ":" + src.length + ":" + src.slice(-60);
    enqueue(key, function () {
      return fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
        return dims(src, false).then(function (d) { return saveBlob(b, { source: source, title: title, w: d.w, h: d.h }); });
      });
    });
  }
  function captureVideo(v) {
    var src = v.getAttribute("src") || "";
    if (!/^(blob:|https:)/.test(src)) return;
    var title = (($("inlineProductName") || {}).value || "").trim() || "Vídeo Superprodução";
    var key = "v:" + src;
    enqueue(key, function () {
      return fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
        return saveBlob(b, { source: "Superprodução", title: title, video: true, w: v.videoWidth, h: v.videoHeight });
      }).catch(function (e) {
        // blob inacessível por CORS e já hospedado em URL pública: registra pela URL (fallback sem upload)
        if (!/^https:/.test(src)) throw e;
        return call("POST", "", { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileUrl: src, mediaType: "video", sourceModule: "Superprodução", title: title, mimeType: "video/mp4" }) }).then(function () { return true; });
      });
    });
  }
  function lastPoster() {
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.open("ci_scene_cache", 1);
        req.onupgradeneeded = function () { try { req.transaction.abort(); } catch (e) {} };
        req.onerror = function () { resolve(null); };
        req.onsuccess = function () {
          var db = req.result, best = null;
          try {
            var cur = db.transaction("posters").objectStore("posters").openCursor();
            cur.onsuccess = function () { var c = cur.result; if (c) { if (c.value && c.value.data && (!best || c.value.ts > best.ts)) best = c.value; c.continue(); } else { db.close(); resolve(best); } };
            cur.onerror = function () { db.close(); resolve(null); };
          } catch (e) { db.close(); resolve(null); }
        };
      } catch (e) { resolve(null); }
    });
  }
  function scanCreative() {
    if (!token() || document.hidden) return;
    lastPoster().then(function (r) {
      if (!r || !r.ts || typeof r.data !== "string") return;
      var prev = 0; try { prev = Number(localStorage.getItem("nxMlCiTs") || 0); } catch (e) {}
      if (r.ts <= prev) return;
      try { localStorage.setItem("nxMlCiTs", String(r.ts)); } catch (e) {}
      captureImage(r.data, "Creative Studio", "Criativo Creative Studio");
    }).catch(function () {});
  }
  function scan() {
    scanTimer = null;
    try {
      if (!token()) return;
      var nm = (($("inlineProductName") || {}).value || "").trim();
      document.querySelectorAll("img.preview-png").forEach(function (im) {
        var s = im.getAttribute("src") || ""; if (/^(data:image\/png|blob:)/.test(s)) captureImage(s, "Remover Fundo", nm ? nm + " (sem fundo)" : "PNG sem fundo");
      });
      var v = $("outPlayer"); if (v && v.getAttribute("src")) captureVideo(v);
    } catch (e) {}
  }
  function schedule() { if (!scanTimer) scanTimer = setTimeout(scan, 2000); }
  function startCapture() {
    try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] }); } catch (e) {}
    setInterval(scanCreative, 12000); setTimeout(scanCreative, 4000); schedule();
  }

  // ---------- ações ----------
  function itemLabel(it) { return it.title || (it.media_type === "video" ? "Vídeo" : "Imagem"); }
  function toast(text, kind) { var m = $("mlMsg"); if (!m) return; m.textContent = text || ""; m.className = "ml-msg" + (kind ? " " + kind : ""); m.hidden = !text; }
  function useInVideo(it) {
    toast("Carregando imagem…");
    fetch(it.file_url).then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsDataURL(b); }).then(function (dataUrl) { return { dataUrl: dataUrl, mime: b.type || it.mime_type || "image/png" }; });
    }).then(function (o) {
      if (typeof window.setUploadedProduct !== "function") throw new Error("Superprodução indisponível nesta página.");
      var prev = window.__nxHookSkip; window.__nxHookSkip = true; // desliga o gatilho de higienização paga: reutilizar a mídia custa 0 créditos
      try { window.setUploadedProduct(o.dataUrl, o.dataUrl.split(",")[1] || "", o.mime, /png/.test(o.mime)); } finally { window.__nxHookSkip = prev; }
      close();
      var b = document.querySelector('.mode-btn[data-mode="video"]'); if (b) b.click();
    }).catch(function (e) { toast("Não foi possível usar a imagem: " + (e.message || e), "err"); });
  }
  function publish(it) {
    var api = window.__nxSocialPublisher;
    if (!api || typeof api.useMedia !== "function") { toast("O módulo Publicar & Agendar não está disponível.", "err"); return; }
    close();
    if (!api.useMedia({ url: it.file_url, type: it.media_type, title: it.title || "", source: "Minha Biblioteca" })) toast("Mídia sem URL pública válida.", "err");
  }
  function download(it) {
    var ext = it.media_type === "video" ? "mp4" : (/jpe?g/.test(it.mime_type || "") ? "jpg" : /webp/.test(it.mime_type || "") ? "webp" : "png");
    var name = (itemLabel(it).replace(/[^\w\-]+/g, "-").slice(0, 50) || "nexora") + "." + ext;
    fetch(it.file_url).then(function (r) { return r.blob(); }).then(function (b) {
      var u = URL.createObjectURL(b), a = h("a", { href: u, download: name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    }).catch(function () { window.open(it.file_url, "_blank", "noopener"); });
  }
  function remove(it) {
    if (!window.confirm("Excluir \"" + itemLabel(it) + "\" da biblioteca? Esta ação apaga o arquivo.")) return;
    call("DELETE", "id=" + encodeURIComponent(it.id)).then(function () {
      state.items = state.items.filter(function (x) { return x.id !== it.id; }); state.total = Math.max(0, state.total - 1); render(); toast("Item excluído.", "ok");
    }).catch(function (e) { toast("Não foi possível excluir: " + e.message, "err"); });
  }

  // ---------- interface ----------
  function visible() {
    var q = state.q.toLowerCase();
    return state.items.filter(function (it) { return !q || (String(it.title || "") + " " + String(it.source_module || "")).toLowerCase().indexOf(q) >= 0; });
  }
  function render() {
    var grid = $("mlGrid"); if (!grid) return;
    grid.textContent = "";
    var list = visible();
    $("mlCount").textContent = state.total + " " + (state.total === 1 ? "item salvo" : "itens salvos") + (list.length !== state.items.length ? " · " + list.length + " na busca" : "");
    if (!list.length) { grid.appendChild(h("div", { class: "ml-empty", text: state.loading ? "Carregando…" : "Nenhuma mídia por aqui ainda. Vídeos, PNGs sem fundo e criativos gerados são salvos automaticamente." })); return; }
    list.forEach(function (it) {
      var thumb = it.media_type === "video"
        ? h("video", { src: it.file_url + "#t=0.4", controls: "", muted: "", playsinline: "", preload: "metadata" })
        : h("img", { src: it.file_url, alt: itemLabel(it), loading: "lazy", class: "ml-checker" });
      var acts = [];
      if (it.media_type === "image") acts.push(h("button", { type: "button", class: "ml-main", text: "🎬 Usar no Vídeo", onclick: function () { useInVideo(it); } }));
      acts.push(h("button", { type: "button", text: "📲 Publicar / Agendar", onclick: function () { publish(it); } }));
      acts.push(h("button", { type: "button", text: "⬇️ Baixar", onclick: function () { download(it); } }));
      acts.push(h("button", { type: "button", class: "ml-del", text: "🗑️ Excluir", onclick: function () { remove(it); } }));
      grid.appendChild(h("div", { class: "ml-card" }, [
        h("div", { class: "ml-thumb" }, [thumb]),
        h("strong", { text: itemLabel(it) }),
        h("small", { text: (it.media_type === "video" ? "🎬 Vídeo" : "🖼️ Imagem") + " · " + (it.source_module || "—") + " · " + (it.created_at ? new Date(it.created_at).toLocaleString("pt-BR") : "") }),
        h("div", { class: "ml-acts" }, acts)
      ]));
    });
  }
  function load() {
    state.loading = true; render();
    return call("GET", "type=" + state.type + "&limit=100").then(function (d) {
      state.items = d.items || []; state.total = d.total || state.items.length; state.loading = false; toast(""); render();
    }).catch(function (e) { state.loading = false; render(); toast(e.code === "NAO_AUTENTICADO" ? e.message : "Não foi possível carregar a biblioteca: " + e.message, "err"); });
  }
  var CSS = [
    ".nx-ml-tab{background:linear-gradient(155deg,rgba(167,139,250,.20),rgba(11,24,20,.96));border:1.5px solid #a78bfa;border-radius:var(--radius-md,12px);padding:12px 14px;cursor:pointer;text-align:left;color:#ede9fe;display:flex;flex-direction:column;gap:3px;min-height:66px;font:inherit}",
    ".nx-ml-tab strong{font-size:13.5px;font-weight:800;color:#fff}.nx-ml-tab small{font-size:11px;color:#c4b5fd;line-height:1.3}",
    ".nx-ml-tab.active{box-shadow:0 0 0 1px rgba(167,139,250,.5),0 8px 24px rgba(167,139,250,.25)}",
    "@media(min-width:1081px){.mode-switch.nx-ml-eight{grid-template-columns:repeat(8,1fr)}}",
    "@media(max-width:750px){.nx-ml-tab{min-width:148px;flex:0 0 auto;scroll-snap-align:start;padding:10px 12px;min-height:58px}}",
    "#nxMlPanel{background:var(--bg-surface,#0f1a17);border:1.5px solid #a78bfa;border-radius:14px;margin-bottom:18px;padding:14px;color:#e5eef2;backdrop-filter:blur(10px)}",
    "#nxMlPanel[hidden]{display:none!important}#nxMlPanel h3{margin:0 0 4px;font-size:15px;color:#fff}.ml-hint{color:#c4b5fd;font-size:12.5px;margin:0 0 12px}",
    ".ml-bar{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:10px}.ml-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}",
    "#nxMlPanel input[type=text]{background:#0b1017;color:#e5eef2;border:1px solid #435167;border-radius:9px;padding:8px 10px;font:inherit;flex:1;min-width:200px}",
    "#nxMlPanel button{background:#1d2c40;color:#e9edf5;border:1px solid #435167;border-radius:9px;padding:7px 12px;font-weight:700;cursor:pointer}#nxMlPanel button.on,#nxMlPanel button.ml-main{background:#6d28d9;border-color:#a78bfa;color:#fff}#nxMlPanel button.ml-del:hover{border-color:#ef4444;color:#fecaca}",
    ".ml-count{font-size:12.5px;color:#c4b5fd;font-weight:700}",
    ".ml-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}",
    ".ml-card{border:1px solid #3b3566;border-radius:12px;padding:10px;background:rgba(167,139,250,.06);display:flex;flex-direction:column;gap:6px}.ml-card strong{font-size:13.5px;word-break:break-word}.ml-card small{color:#a8b4c4;font-size:11.5px}",
    ".ml-thumb{height:200px;border-radius:10px;overflow:hidden;background:#000;display:flex;align-items:center;justify-content:center}.ml-thumb video,.ml-thumb img{max-width:100%;max-height:100%;object-fit:contain}",
    ".ml-checker{background:repeating-conic-gradient(#2a2f3a 0% 25%,#1a1e27 0% 50%) 50%/16px 16px}",
    ".ml-acts{display:flex;flex-direction:column;gap:5px}.ml-acts button{width:100%;font-size:12.5px}",
    ".ml-empty{grid-column:1/-1;color:#a8b4c4;font-size:13px;padding:18px;text-align:center}",
    ".ml-msg{font-size:13px;margin:8px 0;padding:8px 10px;border-radius:9px;background:rgba(167,139,250,.12)}.ml-msg.err{background:rgba(239,68,68,.15);color:#fecaca}.ml-msg.ok{background:rgba(34,197,94,.15);color:#bbf7d0}",
    "body.nx-ml-open main.shell>:not(nav.mode-switch):not(#nxMlPanel){display:none!important}body.nx-ml-open #nxMobileDock{display:none!important}",
    "body.nx-ml-open .mode-btn.active{border-color:var(--border,#243230);background:var(--bg-surface,#0f1a17);box-shadow:none}"
  ].join("\n");
  function setType(t) {
    state.type = t;
    ["all", "video", "image"].forEach(function (k) { var b = $("mlF_" + k); if (b) b.className = k === t ? "on" : ""; });
    load();
  }
  function build() {
    nav = document.querySelector("nav.mode-switch");
    var shell = document.querySelector("main.shell");
    if (!nav || !shell || $("nxMlTab")) return;
    var st = document.createElement("style"); st.id = "nxMlStyle"; st.textContent = CSS; document.head.appendChild(st);
    tab = h("button", { type: "button", id: "nxMlTab", class: "nx-ml-tab" });
    tab.innerHTML = "<strong>🗂️ Minha Biblioteca</strong><small>Vídeos e imagens salvos • reutilize sem gastar créditos</small>";
    nav.appendChild(tab); nav.classList.add("nx-sp-seven"); nav.classList.add("nx-ml-eight");
    panel = h("section", { id: "nxMlPanel", "aria-label": "Minha Biblioteca" });
    panel.hidden = true;
    panel.innerHTML =
      '<div class="ml-bar"><div><h3>🗂️ Minha Biblioteca</h3><p class="ml-hint">Tudo o que você gera é salvo aqui automaticamente. Reutilize vídeos e PNGs prontos para economizar créditos.</p></div><button type="button" id="mlBack">← Voltar</button></div>' +
      '<div class="ml-row"><button type="button" id="mlF_all" class="on">Todos</button><button type="button" id="mlF_video">🎬 Vídeos</button><button type="button" id="mlF_image">🖼️ Imagens PNG</button><input type="text" id="mlSearch" placeholder="🔎 Buscar por nome ou origem…"><button type="button" id="mlRefresh">↻ Atualizar</button><span class="ml-count" id="mlCount"></span></div>' +
      '<div class="ml-msg" id="mlMsg" hidden></div><div class="ml-grid" id="mlGrid"></div>';
    nav.insertAdjacentElement("afterend", panel);
    $("mlBack").onclick = close; tab.onclick = open; $("mlRefresh").onclick = load;
    ["all", "video", "image"].forEach(function (k) { $("mlF_" + k).onclick = function () { setType(k); }; });
    $("mlSearch").addEventListener("input", function () { state.q = this.value.trim(); render(); });
    // Qualquer outra aba apenas fecha este painel; o handler original dela continua intacto.
    nav.addEventListener("click", function (ev) { var b = ev.target && ev.target.closest && ev.target.closest("button"); if (b && b !== tab && state.opened) close(); }, true);
    window.__nxMediaLibrary = { open: open, close: close, refresh: load };
    startCapture();
  }
  function open() {
    if (state.opened) return; state.opened = true;
    document.body.classList.add("nx-ml-open"); panel.hidden = false; tab.classList.add("active");
    load(); try { panel.scrollIntoView({ block: "start" }); } catch (e) {}
  }
  function close() {
    if (!state.opened) return; state.opened = false;
    document.body.classList.remove("nx-ml-open"); panel.hidden = true; tab.classList.remove("active");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
