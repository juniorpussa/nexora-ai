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
  // A sessão oficial é a única autoridade no cliente; nunca escolher um token arbitrário do storage.
  function session() { return window.NexoraSaas?.librarySession?.() || {owner:"",token:"",epoch:-1}; }
  function current(s) {
    var now=session(); return !!(s&&s.owner&&now.token&&s.owner===now.owner&&s.epoch===now.epoch);
  }
  var listVersion=0;
  function syncIdentity() {
    var now=session();
    if(state.owner===now.owner&&state.epoch===now.epoch) return false;
    state.owner=now.owner; state.epoch=now.epoch; state.items=[]; state.total=0;
    state.errors=[]; state.loading=false; state.q=""; listVersion++;
    contextBySrc.clear(); seen={}; queue=Promise.resolve();
    window.NX_ML_ORIGIN=null;
    var search=$("mlSearch"); if(search) search.value="";
    toast(""); banner(); render();
    return true;
  }
  var contextBySrc = new Map();
  function field(id) { return String(($(id)||{}).value||"").trim(); }
  function snapshot() {
    var auth=session(), uid=auth.owner, origin=current(window.NX_ML_ORIGIN) ? window.NX_ML_ORIGIN : {}, sp=window.NX_PRODUCT_SPECS||{};
    return { owner:uid, epoch:auth.epoch, context:{name:field("inlineProductName")||origin.name||"", description:origin.description||field("productDetailHint"), visual:field("productDetailHint"), macro:field("macroTarget"), specsSummary:sp.specsSummary||origin.specsSummary||"", restrictions:sp.restrictions||origin.restrictions||[], sourceUrl:origin.sourceUrl||"", imageUrls:origin.imageUrls||[]} };
  }
  window.NX_ML_SET_ORIGIN=function(p) { var auth=session(); window.NX_ML_ORIGIN=Object.assign({}, p||{}, {owner:auth.owner,epoch:auth.epoch}); };
  window.NX_ML_CONTEXT=snapshot;
  window.NX_ML_MARK=function(src, snap, kind, source, title) {
    syncIdentity();
    if(!src||!current(snap)) return;
    contextBySrc.set(src,Object.assign({},snap,{kind:kind,source:source,title:title}));
    if(contextBySrc.size>40) contextBySrc.delete(contextBySrc.keys().next().value);
    if(kind) enqueue({kind:kind,src:src,source:source||"Superprodução",title:title||snap.context.name||"Mídia",owner:snap.owner,epoch:snap.epoch,context:snap.context});
    schedule(100);
  };
  window.NX_ML_CONTEXT_FOR=function(src) { var s=contextBySrc.get(src); return current(s)?s.context:null; };
  function call(method, qs, opts) {
    var auth = session(), t = auth.token;
    if (!t) return Promise.reject(Object.assign(new Error("Entre na sua conta NEXORA para usar a biblioteca."), { code: "NAO_AUTENTICADO" }));
    opts = opts || {};
    if (opts.binding && !current(opts.binding)) return Promise.reject(new Error("Sessão alterada"));
    var headers = Object.assign({ Authorization: "Bearer " + t }, opts.headers || {});
    return fetch("/api/media-library" + (qs ? "?" + qs : ""), { method: method, headers: headers, body: opts.body }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!current(auth)) throw new Error("Sessão alterada.");
        if (!r.ok || !d.ok) throw Object.assign(new Error(d.message || d.code || "Falha HTTP " + r.status), { code: d.code });
        return d;
      });
    });
  }

  // ---------- captura automática (passiva e à prova de falhas) ----------
  // Seletores REAIS dos resultados (index.html): PNG sem fundo (img.preview-png), imagens 9:16 (img.preview-916),
  // Hero Frontal / 2º ângulo (#nxAngle1Thumb / #nxAngle2Thumb), produto transparente (#thumbPreview.checker-bg) e vídeo final (#outPlayer).
  function dims(src) {
    return new Promise(function (resolve) {
      try { var im = new Image(); im.onload = function () { resolve({ w: im.naturalWidth, h: im.naturalHeight }); }; im.onerror = function () { resolve({}); }; im.src = src; } catch (e) { resolve({}); }
    });
  }
  function productName() { return (($("inlineProductName") || {}).value || "").trim(); }
  function candidates() {
    var out = [], nm = productName();
    function img(el, source, title) {
      var s = el && el.getAttribute && el.getAttribute("src") || "";
      if (/^(data:image\/(png|jpeg|webp)|blob:|https:)/.test(s)) out.push({ kind: "image", src: s, source: source, title: title, w: el.naturalWidth, h: el.naturalHeight });
    }
    document.querySelectorAll("img.preview-png").forEach(function (e) { img(e, "Remover Fundo", nm ? nm + " (sem fundo)" : "PNG sem fundo"); });
    document.querySelectorAll("img.preview-916").forEach(function (e) { img(e, "Superprodução", nm ? nm + " (imagem 9:16)" : "Imagem 9:16"); });
    var a1 = $("nxAngle1Thumb"); if (a1 && a1.style.display !== "none") img(a1, "Superprodução", nm ? nm + " (Hero Frontal)" : "Hero Frontal");
    var a2 = $("nxAngle2Thumb"); if (a2 && a2.style.display !== "none") img(a2, "Superprodução", nm ? nm + " (2º ângulo)" : "2º ângulo");
    var tp = $("thumbPreview"); if (tp && tp.classList.contains("checker-bg") && tp.style.display !== "none") img(tp, "Remover Fundo", nm ? nm + " (sem fundo)" : "PNG sem fundo");
    var hero = window.__nxHeroPngDataUrl; if (typeof hero === "string" && /^data:image\//.test(hero)) out.push({ kind: "image", src: hero, source: "Superprodução", title: nm ? nm + " (Hero Frontal)" : "Hero Frontal" });
    var v = $("outPlayer"), vs = v && v.getAttribute("src") || "";
    if (/^(blob:|https:)/.test(vs)) out.push({ kind: "video", src: vs, source: "Superprodução", title: nm || "Vídeo Superprodução", w: v.videoWidth, h: v.videoHeight });
    // A presença de um resultado no DOM não prova a origem. Nunca atribuir mídia sem marca à conta atual.
    return out.flatMap(function(c){ var s=contextBySrc.get(c.src); return current(s)?[Object.assign(c,{owner:s.owner,epoch:s.epoch,context:s.context,source:s.source||c.source,title:s.title||c.title})]:[]; });
  }
  function problem(text) {
    state.errors = (state.errors || []).concat([text]).slice(-3);
    try { console.warn("[Minha Biblioteca] " + text); } catch (e) {}
    banner();
  }
  function banner() {
    var b = $("mlBanner"); if (!b) return;
    var e = state.errors || [];
    b.hidden = !e.length; b.textContent = e.length ? "⚠️ Falha ao salvar automaticamente na biblioteca: " + e[e.length - 1] : "";
    if (e.length) b.appendChild(h("button", { type: "button", text: "✕ Dispensar", style: "margin-left:10px", onclick: function () { state.errors = []; banner(); } }));
    if (tab) tab.classList.toggle("ml-warn", !!e.length);
  }
  function upload(blob, meta) {
    var type = (blob.type || "").split(";")[0] || (meta.kind === "video" ? "video/mp4" : "image/png");
    if (!/^(image\/(png|jpeg|webp)|video\/mp4)$/.test(type)) return Promise.reject(new Error("formato não suportado (" + type + ")"));
    if (!blob.size) return Promise.reject(new Error("arquivo vazio"));
    if (blob.size > MAX) return Promise.reject(new Error("arquivo acima de 50 MB"));
    var headers = { "Content-Type": type, "x-source-module": encodeURIComponent(meta.source || ""), "x-title": encodeURIComponent(meta.title || "") };
    if (meta.w) headers["x-width"] = String(meta.w);
    if (meta.h) headers["x-height"] = String(meta.h);
    var body=blob;
    if(meta.context){ body=new FormData(); body.append("file",new Blob([blob],{type:type}),"media"); body.append("productContext",JSON.stringify(meta.context)); delete headers["Content-Type"]; }
    return call("POST", "", { headers: headers, body: body, binding:meta });
  }
  // Salva o binário; não registra URLs externas como se fossem mídias privadas.
  function saveCandidate(c) {
    if(!current(c)) return Promise.reject(new Error("Sessão alterada"));
    return fetch(c.src).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.blob(); }).then(function (b) {
      return (c.kind === "image" && !c.w ? dims(c.src) : Promise.resolve({ w: c.w, h: c.h })).then(function (d) { return upload(b, { kind: c.kind, source: c.source, title: c.title, w: c.w || d.w, h: c.h || d.h, context:c.context, owner:c.owner, epoch:c.epoch }); });
    }, function (readErr) {
      throw new Error("Não foi possível obter o arquivo para o armazenamento privado. Baixe a mídia original e importe novamente, se disponível.");
    });
  }
  function keyOf(c) { return c.owner + ":" + c.epoch + ":" + c.kind + ":" + c.source + ":" + c.src.length + ":" + c.src.slice(-60); }
  // Fila sequencial automática: uma captura por vez; falha nunca bloqueia a geração e SEMPRE aparece no banner da Biblioteca.
  function enqueue(c) {
    if(!current(c)) return;
    var k = keyOf(c), st = seen[k];
    if (st && (st.ok || Date.now() - st.t < 60000)) return;
    seen[k] = { t: Date.now(), ok: false };
    queue = queue.then(function () { return saveCandidate(c); }).then(function () { if(!current(c)) return; seen[k] = { t: Date.now(), ok: true }; if (state.opened) load(); })
      .catch(function (e) { if(!current(c)) return; seen[k] = { t: Date.now(), ok: false }; problem((c.title || c.kind) + ": " + (e && e.message || e)); });
  }
  function scan() {
    scanTimer = null;
    try { syncIdentity(); if (!session().token) return; candidates().forEach(enqueue); } catch (e) { problem("leitura da tela: " + (e && e.message || e)); }
  }
  function schedule(delay) { if (!scanTimer) scanTimer = setTimeout(scan, delay || 2000); }
  // Botão manual: força a captura do que está na tela AGORA (ignora o histórico de capturas) e informa o resultado.
  function saveCurrent() {
    syncIdentity(); var auth=session();
    var btn = $("mlSaveNow"); if (btn) btn.disabled = true;
    toast("Procurando mídias na tela…");
    var list = candidates();
    return Promise.resolve().then(function () {
      var uniq = {}; list = list.filter(function (c) { var k = keyOf(c); if (uniq[k]) return false; uniq[k] = 1; return true; });
      if (!list.length) { toast("Nenhuma mídia vinculada à sua sessão foi encontrada. Gere ou abra uma mídia da sua biblioteca.", "err"); return null; }
      var ok = 0, dup = 0, errs = [];
      return list.reduce(function (p, c) {
        return p.then(function () { return saveCandidate(c); }).then(function (d) { if (d && d.duplicate) dup++; else ok++; seen[keyOf(c)] = { t: Date.now(), ok: true }; })
          .catch(function (e) { errs.push((c.title || c.kind) + ": " + (e && e.message || e)); });
      }, Promise.resolve()).then(function () {
        if(!current(auth)) return;
        if (errs.length) problem(errs[0]);
        var resumo = ok + " salva(s), " + dup + " já estava(m) na biblioteca" + (errs.length ? ", " + errs.length + " com erro (veja o aviso acima)" : "") + ".";
        return load().then(function () { if(current(auth)) toast(resumo, errs.length ? "err" : "ok"); }); // load() limpa a mensagem; o resumo é exibido depois
      });
    }).catch(function (e) { if(current(auth)){problem(e && e.message || e); toast("Não foi possível salvar: " + (e && e.message || e), "err");} })
      .then(function () { if (btn) btn.disabled = false; });
  }
  function startCapture() {
    try { new MutationObserver(function () { schedule(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "style", "class"] }); } catch (e) {}
    // Interceptação LEVE do fetch: só observa (ramo lateral) o término das chamadas de geração e agenda uma varredura. A promessa original é devolvida intacta.
    try {
      var orig = window.fetch;
      if (typeof orig === "function" && !orig.__nxMl) {
        var wrapped = function (input) {
          var p = orig.apply(this, arguments);
          try {
            var u = typeof input === "string" ? input : (input && input.url) || "";
            if (/\/api\/(generate|hidden-video|hidden-narration)/.test(u)) p.then(function () { schedule(1500); }, function () {});
          } catch (e) {}
          return p;
        };
        wrapped.__nxMl = true; window.fetch = wrapped;
      }
    } catch (e) {}
    schedule();
  }

  // ---------- ações ----------
  function itemLabel(it) { return it.title || (it.media_type === "video" ? "Vídeo" : "Imagem"); }
  function toast(text, kind) { var m = $("mlMsg"); if (!m) return; m.textContent = text || ""; m.className = "ml-msg" + (kind ? " " + kind : ""); m.hidden = !text; }
  function freshItem(it) {
    var auth=session();
    if(!current({owner:it.__owner,epoch:it.__epoch})) return Promise.reject(new Error("Sessão alterada. Atualize a biblioteca."));
    return call("GET","id="+encodeURIComponent(it.id)+"&limit=1",{binding:auth}).then(function(d){
      if(!current(auth)) throw new Error("Sessão alterada.");
      var row=d.items&&d.items[0];
      if(!row||!row.file_url) throw new Error("Mídia indisponível. Atualize a biblioteca.");
      return row;
    });
  }
  function useInVideo(it) {
    var auth=session();
    toast("Carregando imagem…");
    freshItem(it).then(function(row){return fetch(row.file_url);}).then(function (r) { if(!r.ok)throw new Error("HTTP "+r.status); return r.blob(); }).then(function (b) {
      return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsDataURL(b); }).then(function (dataUrl) { return { dataUrl: dataUrl, mime: b.type || it.mime_type || "image/png", blob: b }; });
    }).then(function (o) {
      if (typeof window.setUploadedProduct !== "function") throw new Error("Superprodução indisponível nesta página.");
      if(!current(auth)) throw new Error("Sessao alterada");
      var p=it.product_context||{};
      if(typeof window.NX_HARD_RESET_PRODUCT==="function") window.NX_HARD_RESET_PRODUCT();
      window.NX_ML_SET_ORIGIN(p);
      window.NX_PAGE_CTX={t:p.name||"",d:p.description||"",s:p.specsSummary||""};
      window.NX_PRODUCT_SPECS={specsSummary:p.specsSummary||"",restrictions:p.restrictions||[]};
      window.NX_CAPTURE_NAME=p.name||"";
      window.NX_LISTING_REF_IMAGES=[];
      window.__nxHeroPngDataUrl="";window.__nxSideAnglePngDataUrl="";window.__nxHeroPngRemoteUrl="";window.__nxSideAngleRemoteUrl="";window.__nxHeroCleanOk=false;
      [["nxLinkInput",p.sourceUrl],["inlineProductName",p.name],["productDetailHint",p.visual||p.description],["macroTarget",p.macro]].forEach(function(pair){var el=$(pair[0]); if(el) el.value=pair[1]||"";});
      var prev = window.__nxHookSkip; window.__nxHookSkip = true; // desliga o gatilho de higienização paga: reutilizar a mídia custa 0 créditos
      try { window.setUploadedProduct(o.dataUrl, o.dataUrl.split(",")[1] || "", o.mime, /png/.test(o.mime)); } finally { window.__nxHookSkip = prev; }
      // Atualiza o input sem evento change: o Creative Studio não pode herdar a foto anterior.
      var input=$("productImg");
      if(input&&typeof DataTransfer==="function"){
        var dt=new DataTransfer();
        dt.items.add(new File([o.blob],"biblioteca." + (/png/.test(o.mime)?"png":/webp/.test(o.mime)?"webp":"jpg"),{type:o.mime}));
        input.files=dt.files;
      }
      window.NX_ML_MARK(o.dataUrl,snapshot());
      close();
      var b = document.querySelector('.mode-btn[data-mode="video"]'); if (b) b.click();
    }).catch(function (e) { if(current(auth))toast("Não foi possível usar a imagem: " + (e.message || e), "err"); });
  }
  function publish(it) {
    var auth=session(), api = window.__nxSocialPublisher;
    if (!api || typeof api.useMedia !== "function") { toast("O módulo Publicar & Agendar não está disponível.", "err"); return; }
    freshItem(it).then(function(row){
      if(!current(auth)) return;
      close();
      if (!api.useMedia({ url: row.file_url, libraryId:row.id, type: row.media_type, title: row.title || "", source: "Minha Biblioteca", binding:{owner:auth.owner,epoch:auth.epoch}, context:row.product_context||{} })) throw new Error("Mídia indisponível.");
    }).catch(function(e){if(current(auth))toast(e.message,"err");});
  }
  function download(it) {
    var ext = it.media_type === "video" ? "mp4" : (/jpe?g/.test(it.mime_type || "") ? "jpg" : /webp/.test(it.mime_type || "") ? "webp" : "png");
    var name = (itemLabel(it).replace(/[^\w\-]+/g, "-").slice(0, 50) || "nexora") + "." + ext;
    var auth=session();
    freshItem(it).then(function(row){return fetch(row.file_url);}).then(function (r) { if(!r.ok)throw new Error("HTTP "+r.status); return r.blob(); }).then(function (b) {
      if(!current(auth)) throw new Error("Sessão alterada.");
      var u = URL.createObjectURL(b), a = h("a", { href: u, download: name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    }).catch(function(e) { if(current(auth))toast("Não foi possível baixar: "+e.message,"err"); });
  }
  function remove(it) {
    if (!window.confirm("Excluir \"" + itemLabel(it) + "\" da biblioteca? Esta ação apaga o arquivo.")) return;
    var auth=session();
    if(!current({owner:it.__owner,epoch:it.__epoch})) {toast("Sessão alterada. Atualize a biblioteca.","err");return;}
    call("DELETE", "id=" + encodeURIComponent(it.id),{binding:auth}).then(function () {
      if(!current(auth)) return;
      state.items = state.items.filter(function (x) { return x.id !== it.id; }); state.total = Math.max(0, state.total - 1); render(); toast("Item excluído.", "ok");
    }).catch(function (e) { if(current(auth))toast("Não foi possível excluir: " + e.message, "err"); });
  }

  // ---------- interface ----------
  function visible() {
    if(!current(state)) return [];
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
      var thumb = !it.file_url ? h("span",{text:"Mídia indisponível. Atualize a biblioteca."}) : it.media_type === "video"
        ? h("video", { src: it.file_url + "#t=0.4", controls: "", muted: "", playsinline: "", preload: "metadata" })
        : h("img", { src: it.file_url, alt: itemLabel(it), loading: "lazy", class: "ml-checker" });
      var acts = [];
      if (it.media_type === "image") acts.push(h("button", { type: "button", class: "ml-main", text: "🎬 Usar no Vídeo", onclick: function () { useInVideo(it); } }));
      if(it.media_type==="video" && it.product_context?.sourceUrl) acts.push(h("button",{type:"button",class:"ml-main",text:"Reutilizar produto",onclick:function(){
        var p=it.product_context,im=state.items.find(function(x){return x.media_type==="image"&&x.product_context?.sourceUrl===p.sourceUrl;});
        if(im) useInVideo(Object.assign({},im,{product_context:p})); else toast("Nenhuma imagem deste produto na biblioteca carregada. Use a imagem original para criar outro projeto.","err");
      }}));
      acts.push(h("button", { type: "button", text: "📲 Publicar / Agendar", onclick: function () { publish(it); } }));
      acts.push(h("button", { type: "button", text: "⬇️ Baixar", onclick: function () { download(it); } }));
      acts.push(h("button", { type: "button", class: "ml-del", text: "🗑️ Excluir", onclick: function () { remove(it); } }));
      grid.appendChild(h("div", { class: "ml-card" }, [
        h("div", { class: "ml-thumb" }, [thumb]),
        h("strong", { text: itemLabel(it), "data-nx-i18n": "off" }), // nome/produto do usuário: não traduzir
        h("small", { text: (it.media_type === "video" ? "🎬 Vídeo" : "🖼️ Imagem") + " · " + (it.source_module || "—") + " · " + (it.created_at ? new Date(it.created_at).toLocaleString("pt-BR") : "") }),
        it.product_context&&it.product_context.sourceUrl ? h("small",{text:"Produto: "+(it.product_context.name||"")+" · Link original salvo","data-nx-i18n":"off"}) : h("small",{text:"Sem link original registrado"}),
        h("div", { class: "ml-acts" }, acts)
      ]));
    });
  }
  function load(manual) {
    syncIdentity(); var auth=session();
    var btn = manual === true ? $("mlRefresh") : null;
    if (btn && btn.disabled) return Promise.resolve();
    var requestId=++listVersion;
    var stillCurrent=function(){return current(auth)&&requestId===listVersion;};

    var lang = (window.nxI18n && window.nxI18n.lang) || "pt";
    var labels = {
      pt: ["Atualizando...", "Biblioteca atualizada com sucesso."],
      en: ["Refreshing...", "Library refreshed successfully."],
      es: ["Actualizando...", "Biblioteca actualizada correctamente."]
    }[lang] || ["Atualizando...", "Biblioteca atualizada com sucesso."];

    var original = btn ? btn.textContent : "";

    if (btn) {
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      btn.textContent = labels[0];
      toast(labels[0]);
    }

    state.loading = true;
    render();

    if(!auth.token){state.loading=false;render();toast("Entre na sua conta NEXORA para usar a biblioteca.","err");if(btn){btn.disabled=false;btn.removeAttribute("aria-busy");btn.textContent=original;}return Promise.resolve();}
    return call("GET", "type=" + state.type + "&limit=100",{binding:auth})
      .then(function (d) {
        if(!stillCurrent()) return;
        state.items = (d.items || []).map(function(it){return Object.assign(it,{__owner:auth.owner,__epoch:auth.epoch});});
        state.total = d.total || state.items.length;
        state.loading = false;
        toast(btn ? labels[1] : "", btn ? "ok" : undefined);
        render();
      }).catch(function (e) {
        if(!stillCurrent()) return;
        state.loading = false;
        render();
        toast(e.code === "NAO_AUTENTICADO" ? e.message : "Não foi possível carregar a biblioteca: " + e.message, "err");
      }).finally(function () {
        if (btn) {
          btn.disabled = false;
          btn.removeAttribute("aria-busy");
          btn.textContent = original;
        }
      });
  }
  var CSS = [
    ".nx-ml-tab{background:linear-gradient(155deg,rgba(167,139,250,.20),rgba(11,24,20,.96));border:1.5px solid #a78bfa;border-radius:var(--radius-md,12px);padding:12px 14px;cursor:pointer;text-align:left;color:#ede9fe;display:flex;flex-direction:column;gap:3px;min-height:66px;font:inherit}",
    ".nx-ml-tab strong{font-size:13.5px;font-weight:800;color:#fff}.nx-ml-tab small{font-size:11px;color:#c4b5fd;line-height:1.3}",
    ".nx-ml-tab.ml-warn{border-color:#f59e0b}",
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
      '<div class="ml-row"><button type="button" id="mlF_all" class="on">Todos</button><button type="button" id="mlF_video">🎬 Vídeos</button><button type="button" id="mlF_image">🖼️ Imagens PNG</button><input type="text" id="mlSearch" placeholder="🔎 Buscar por nome ou origem…"><button type="button" id="mlRefresh">↻ Atualizar</button><button type="button" id="mlSaveNow" title="Força o salvamento da imagem/vídeo que já está carregado na tela">+ Salvar mídia atual</button><span class="ml-count" id="mlCount"></span></div>' +
      '<div class="ml-msg err" id="mlBanner" hidden style="font-weight:700"></div><div class="ml-msg" id="mlMsg" hidden></div><div class="ml-grid" id="mlGrid"></div>';
    nav.insertAdjacentElement("afterend", panel);
    $("mlBack").onclick = close; tab.onclick = open; $("mlRefresh").onclick = function () { load(true); }; $("mlSaveNow").onclick = saveCurrent; banner();
    ["all", "video", "image"].forEach(function (k) { $("mlF_" + k).onclick = function () { setType(k); }; });
    $("mlSearch").addEventListener("input", function () { state.q = this.value.trim(); render(); });
    // Qualquer outra aba apenas fecha este painel; o handler original dela continua intacto.
    nav.addEventListener("click", function (ev) { var b = ev.target && ev.target.closest && ev.target.closest("button"); if (b && b !== tab && state.opened) close(); }, true);
    window.__nxMediaLibrary = { open: open, close: close, refresh: load, onSessionChanged: function(){if(syncIdentity()&&state.opened) load();} };
    syncIdentity();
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
  window.__nxMlInternals = { candidates: candidates, saveCandidate: saveCandidate, enqueue: enqueue, saveCurrent: saveCurrent, state: state, syncIdentity:syncIdentity, load:load, whenIdle: function () { return queue; } }; // usado nos testes locais
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
