// NEXORA.AI -> 📲 Publicar & Agendar (módulo isolado). Carregado pelo index.html com UMA tag <script>.
// Adiciona uma aba na barra existente e um painel próprio. SOMENTE LÊ o que os estúdios já produziram:
//   vídeo da Superprodução (#outPlayer.src) e último criativo do Creative Studio (IndexedDB "ci_scene_cache", somente leitura).
// Nunca chama setMode, nunca altera o DOM/estado do vídeo ou do Creative Studio e nunca usa API paga: só /api/social.
(function () {
  "use strict";
  // Ícones de marca em SVG nítido (cores oficiais): YouTube vermelho, Instagram gradiente, Facebook azul, TikTok preto/ciano/rosa.
  var ICONS = {
    youtube: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="#FF0000" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8z"/><path fill="#fff" d="M9.6 15.6V8.4l6.2 3.6z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><defs><linearGradient id="nxSpIg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FEDA77"/><stop offset=".25" stop-color="#F58529"/><stop offset=".5" stop-color="#DD2A7B"/><stop offset=".75" stop-color="#8134AF"/><stop offset="1" stop-color="#515BD4"/></linearGradient></defs><rect x="1" y="1" width="22" height="22" rx="6.5" fill="url(#nxSpIg)"/><rect x="5" y="5" width="14" height="14" rx="4.2" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.2" cy="7.8" r="1.1" fill="#fff"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><circle cx="12" cy="12" r="11.5" fill="#1877F2"/><path fill="#fff" d="M13.4 22v-8h2.7l.5-3.2h-3.2V8.9c0-.9.4-1.7 1.8-1.7h1.5V4.4s-1.3-.2-2.6-.2c-2.6 0-4.3 1.6-4.3 4.4v2.2H6.9V14h2.9v8z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="6" fill="#000"/><g transform="translate(4.2 4)"><path fill="#25F4EE" transform="translate(-.8 -.6)" d="M11.6 1.4A3.6 3.6 0 0 0 10.7 0H8.2v10.3a2.1 2.1 0 1 1-1.5-2V5.9a4.7 4.7 0 1 0 4 4.6V5.2a6 6 0 0 0 3.5 1.1V3.8a3.6 3.6 0 0 1-2.6-1.4z"/><path fill="#FE2C55" transform="translate(.8 .6)" d="M11.6 1.4A3.6 3.6 0 0 0 10.7 0H8.2v10.3a2.1 2.1 0 1 1-1.5-2V5.9a4.7 4.7 0 1 0 4 4.6V5.2a6 6 0 0 0 3.5 1.1V3.8a3.6 3.6 0 0 1-2.6-1.4z"/><path fill="#fff" d="M11.6 1.4A3.6 3.6 0 0 0 10.7 0H8.2v10.3a2.1 2.1 0 1 1-1.5-2V5.9a4.7 4.7 0 1 0 4 4.6V5.2a6 6 0 0 0 3.5 1.1V3.8a3.6 3.6 0 0 1-2.6-1.4z"/></g></svg>'
  };
  var PLATS = [
    { id: "youtube", name: "YouTube", sub: "Shorts / Vídeo", video: true, image: false },
    { id: "instagram", name: "Instagram", sub: "Reels / Feed", video: true, image: true },
    { id: "facebook", name: "Facebook", sub: "Página", video: true, image: true },
    { id: "tiktok", name: "TikTok", sub: "Vídeo", video: true, image: false }
  ];
  var state = { cfg: {}, conns: {}, queue: [], media: null, opened: false, busy: false };
  var panel, tab, nav;
  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e && typeof e.value === "string" ? e.value.trim() : ""; }

  var CSS = [
    ".nx-sp-tab{background:linear-gradient(155deg,rgba(56,189,248,.20),rgba(11,24,20,.96));border:1.5px solid #38bdf8;border-radius:var(--radius-md,12px);padding:12px 14px;cursor:pointer;text-align:left;color:#e0f2fe;display:flex;flex-direction:column;gap:3px;min-height:66px;font:inherit}",
    ".nx-sp-tab strong{font-size:13.5px;font-weight:800;color:#fff}.nx-sp-tab small{font-size:11px;color:#7dd3fc;line-height:1.3}",
    ".nx-sp-tab.active{box-shadow:0 0 0 1px rgba(56,189,248,.5),0 8px 24px rgba(56,189,248,.25)}",
    "@media(min-width:1081px){.mode-switch.nx-sp-seven{grid-template-columns:repeat(7,1fr)}}",
    "@media(max-width:750px){.nx-sp-tab{min-width:148px;flex:0 0 auto;scroll-snap-align:start;padding:10px 12px;min-height:58px}}",
    "#nxSpPanel{background:var(--bg-surface,#0f1a17);border:1.5px solid #38bdf8;border-radius:14px;margin-bottom:18px;padding:14px;color:#e5eef2}",
    "#nxSpPanel[hidden]{display:none!important}",
    "#nxSpPanel h3{margin:0 0 4px;font-size:15px;color:#fff}#nxSpPanel .sp-hint{color:#7dd3fc;font-size:12.5px;margin:0 0 12px}",
    ".sp-bar{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:10px}",
    ".sp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-bottom:14px}",
    ".sp-card{border:1px solid #2b4452;border-radius:12px;padding:11px;background:rgba(56,189,248,.05);display:flex;flex-direction:column;gap:7px}",
    ".sp-card.on{border-color:#38bdf8}.sp-card strong{font-size:14px}.sp-card small{color:#9fb6c3}",
    ".sp-ico{display:inline-flex;width:28px;height:28px}.sp-lbl{display:block;font-size:12px;font-weight:700;color:#7dd3fc;margin:8px 0 3px}.sp-lbl small{font-weight:400;color:#9fb6c3}",
    ".sp-badge{display:inline-block;font-size:11px;font-weight:800;border-radius:999px;padding:2px 9px;width:fit-content}",
    ".sp-b-ok{background:#14532d;color:#bbf7d0}.sp-b-ready{background:#0c4a6e;color:#bae6fd}.sp-b-wait{background:#422006;color:#fed7aa}",
    ".sp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}",
    "#nxSpPanel input[type=text],#nxSpPanel input[type=url],#nxSpPanel input[type=datetime-local],#nxSpPanel textarea,#nxSpPanel select{background:#0b1017;color:#e5eef2;border:1px solid #435167;border-radius:9px;padding:8px 10px;font:inherit;max-width:100%}",
    "#nxSpPanel textarea{width:100%;min-height:96px;box-sizing:border-box}",
    "#nxSpPanel button{background:#1d2c40;color:#e9edf5;border:1px solid #435167;border-radius:9px;padding:7px 12px;font-weight:700;cursor:pointer}",
    "#nxSpPanel button.sp-main{background:#0369a1;border-color:#38bdf8;color:#fff}#nxSpPanel button:disabled{opacity:.5;cursor:not-allowed}",
    ".sp-media{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap;margin-bottom:12px}",
    ".sp-media video,.sp-media img{max-height:220px;max-width:160px;border-radius:10px;background:#000}",
    ".sp-msg{font-size:13px;margin:8px 0;padding:8px 10px;border-radius:9px;background:rgba(56,189,248,.1)}.sp-msg.err{background:rgba(239,68,68,.15);color:#fecaca}.sp-msg.ok{background:rgba(34,197,94,.15);color:#bbf7d0}",
    ".sp-q{width:100%;border-collapse:collapse;font-size:12.5px}.sp-q th,.sp-q td{border-bottom:1px solid #243a46;padding:6px 8px;text-align:left;vertical-align:top}",
    "body.nx-sp-open main.shell>:not(nav.mode-switch):not(#nxSpPanel){display:none!important}",
    "body.nx-sp-open #nxMobileDock{display:none!important}",
    "body.nx-sp-open .mode-btn.active{border-color:var(--border,#243230);background:var(--bg-surface,#0f1a17);box-shadow:none}"
  ].join("\n");

  function h(tag, props, kids) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === "class") e.className = props[k]; else if (k === "html") e.innerHTML = props[k]; else if (k === "text") e.textContent = props[k]; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), props[k]); else e.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function token() {
    try { var k = Object.keys(localStorage).find(function (x) { return x.indexOf("auth-token") >= 0; }); if (k) return JSON.parse(localStorage.getItem(k)).access_token || ""; } catch (e) {}
    return "";
  }
  function api(body) {
    var t = token();
    if (!t) return Promise.reject(Object.assign(new Error("Entre na sua conta NEXORA para usar o módulo."), { code: "NAO_AUTENTICADO" }));
    return fetch("/api/social", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify(body) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.ok) throw Object.assign(new Error(d.message || d.code || "Falha HTTP " + r.status), { code: d.code, data: d }); return d; });
    });
  }
  function uploadLocal(m) {
    var t = token();
    if (!t) return Promise.reject(Object.assign(new Error("Entre na sua conta NEXORA para usar o módulo."), { code: "NAO_AUTENTICADO" }));
    return fetch(m.src).then(function (r) { if(!r.ok)throw new Error("Mídia indisponível");return r.blob(); }).then(function (blob) {
      var type = (blob.type || "").split(";")[0] || (m.type === "video" ? "video/mp4" : "image/png");
      if (blob.size > 50 * 1024 * 1024) throw Object.assign(new Error("Arquivo acima de 50 MB."), { code: "ARQUIVO_GRANDE" });
      return fetch("/api/social?action=upload-media", { method: "POST", headers: { "Content-Type": type, Authorization: "Bearer " + t, "x-file-name": encodeURIComponent(m.name || (m.type === "video" ? "nexora-video" : "nexora-criativo")) }, body: blob });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.ok || !/^nx-social:social\//.test(d.ref || "")) throw Object.assign(new Error(d.message || d.code || "Falha no upload (HTTP " + r.status + ")"), { code: d.code }); return d.ref; });
    });
  }
  var ERR = {
    ARQUIVO_GRANDE: "Arquivo acima de 50 MB.", TIPO_DE_ARQUIVO_INVALIDO: "Formato não suportado. Use MP4/MOV/WEBM ou PNG/JPG/WEBP.", UPLOAD_FALHOU: "Não foi possível enviar a mídia para a nuvem de publicação.",
    NAO_AUTENTICADO: "Entre na sua conta NEXORA para usar o módulo.", CHAVE_NAO_CONFIGURADA: "A chave de API desta rede ainda não foi configurada no servidor.",
    AGENDAMENTO_NO_PASSADO: "Escolha uma data/hora de pelo menos 1 minuto no futuro.", MIDIA_PRECISA_DE_URL_PUBLICA: "Para agendar, selecione uma mídia ou informe uma URL externa https.",
    LEGENDA_OBRIGATORIA: "Escreva ou gere a legenda antes de publicar.", REDE_INVALIDA: "Selecione ao menos uma rede.", STATE_INVALIDO: "A conexão expirou ou foi recusada por segurança. Tente conectar novamente.",
    ACESSO_NEGADO: "Você cancelou a autorização na rede.", INSTAGRAM_PROFISSIONAL_NAO_ENCONTRADO: "Nenhuma conta Instagram Profissional vinculada a uma Página foi encontrada.", PAGINA_NAO_ENCONTRADA: "Nenhuma Página do Facebook encontrada nesta conta.",
    TROCA_DE_TOKEN_FALHOU: "A rede recusou a troca do código por token.", SALVAR_CONEXAO_FALHOU: "Autorizado, mas o banco recusou salvar a conexão.", CONTA_NAO_ENCONTRADA: "A autorização voltou sem a conta desta rede.", ERRO_INTERNO: "Erro interno ao concluir a conexão.", CODE_AUSENTE: "A rede não devolveu o código de autorização."
  };
  var errMsg = function (c, detail) { return (detail && /Motivo:/.test(detail)) ? detail : (ERR[c] || c || "Erro inesperado."); };
  function banner(text, kind) {
    var b = $("spBanner"); if (!b) return;
    b.textContent = text || ""; b.className = "sp-msg" + (kind ? " " + kind : ""); b.hidden = !text;
    if (text) b.appendChild(h("button", { type: "button", text: "✕ Fechar", style: "margin-left:10px", onclick: function () { banner(""); try { sessionStorage.removeItem("nxSpBanner"); } catch (e) {} } }));
    try { if (text) sessionStorage.setItem("nxSpBanner", JSON.stringify([text, kind || ""])); } catch (e) {}
  }
  function msg(text, kind) { var m = $("spMsg"); if (!m) return; m.textContent = text || ""; m.className = "sp-msg" + (kind ? " " + kind : ""); m.hidden = !text; }

  // ---------- mídia herdada (somente leitura) ----------
  function lastCreative() {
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
  function setMedia(m) { m.owner=libraryOwner(); state.media = m; renderMedia(); genSeo(false); }
  function useVideo() {
    var p = $("outPlayer"), src = p && p.getAttribute("src");
    if (!src) { msg("Ainda não há vídeo gerado na Superprodução nesta sessão.", "err"); return; }
    setMedia({ type: "video", src: src, source: "Superprodução", pub: /^https:/.test(src) ? src : "" });
  }
  function useCreative() {
    lastCreative().then(function (r) {
      if (!r) { msg("Nenhum criativo do Creative Studio encontrado neste navegador.", "err"); return; }
      setMedia({ type: "image", src: r.data, source: "Creative Studio", pub: "" });
    });
  }
  function useFile(ev) {
    var f = ev.target.files && ev.target.files[0]; if (!f) return;
    setMedia({ type: /^video\//.test(f.type) ? "video" : "image", src: URL.createObjectURL(f), source: "Arquivo: " + f.name, pub: "", name: f.name });
  }
  function useUrl() {
    var u = val("spUrl");
    if (!/^https:\/\/[^\s]+$/i.test(u)) { msg("Cole uma URL pública começando com https://", "err"); return; }
    setMedia({ type: /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u) ? "video" : "image", src: u, source: "URL pública", pub: u });
  }
  function libraryOwner() {
    try { var p=token().split(".")[1].replace(/-/g,"+").replace(/_/g,"/"); return JSON.parse(atob(p.padEnd(Math.ceil(p.length/4)*4,"="))).sub||""; }catch(_){return "";}
  }
  function libraryDownload(m) {
    var uid=libraryOwner();
    if(!uid||m.owner!==uid){msg("Sessão alterada. Selecione a mídia novamente.","err");return;}
    fetch("/api/media-library?id="+encodeURIComponent(m.libraryId)+"&limit=1",{headers:{Authorization:"Bearer "+token()}})
      .then(function(r){if(!r.ok)throw new Error("Mídia indisponível");return r.json();})
      .then(function(d){var row=d.items&&d.items[0];if(!row||!row.file_url||uid!==libraryOwner())throw new Error("Mídia indisponível");return fetch(row.file_url);})
      .then(function(r){if(!r.ok)throw new Error("Mídia indisponível");return r.blob();})
      .then(function(b){if(uid!==libraryOwner())throw new Error("Sessão alterada");var url=URL.createObjectURL(b),a=h("a",{href:url,download:m.name||"nexora"});document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},4000);})
      .catch(function(e){msg(e.message,"err");});
  }
  function renderMedia() {
    var box = $("spMedia"), m = state.media; box.textContent = "";
    if(m&&m.owner!==libraryOwner()){state.media=null;m=null;}
    if (!m) { box.appendChild(h("span", { class: "sp-hint", text: "Nenhuma mídia selecionada. Use um dos botões acima." })); return; }
    box.appendChild(m.type === "video" ? h("video", { src: m.src, controls: "", muted: "", playsinline: "" }) : h("img", { src: m.src, alt: "Prévia" }));
    var typeSel = h("select", { id: "spType", onchange: function () { state.media.type = this.value; renderCards(); } }, [h("option", { value: "video", text: "Tipo: vídeo" }), h("option", { value: "image", text: "Tipo: imagem" })]);
    typeSel.value = m.type;
    box.appendChild(h("div", {}, [
      h("div", { text: "Origem: " + m.source }),
      h("div", { class: "sp-hint", text: (m.libraryId||m.socialRef) ? "Mídia privada: o servidor libera o acesso no momento da publicação." : m.pub ? "URL pública detectada: publicação automática e agendamento disponíveis." : "Mídia local: será enviada automaticamente para a nuvem de publicação ao clicar em Publicar/Agendar (sem precisar de URL)." }),
      typeSel,
      h("div", { class: "sp-row" }, [m.libraryId ? h("button",{type:"button",text:"⬇️ Baixar mídia",onclick:function(){libraryDownload(m);}}) : h("a", { href: m.src, download: m.name || (m.type === "video" ? "nexora-video.mp4" : "nexora-criativo.png"), text: "⬇️ Baixar mídia" })])
    ]));
    renderCards();
  }

  // ---------- legenda SEO + hashtags (local, grátis, sem inventar preço/promessa) ----------
  function niche() { try { var p = window.NEXORA_GET_NICHE_PROFILE && window.NEXORA_GET_NICHE_PROFILE(); if (p && p.nome && !/universal/i.test(String(p.id || "") + p.nome)) return String(p.nome); } catch (e) {} return ""; }
  function slug(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase(); }
  // Termos proibidos/arriscados (anti-ban TikTok Shop): preço, desconto, escassez falsa, promessas enganosas, "link na bio".
  var BANNED = /R\$\s?\d[\d.,]*|\d+\s?%|(^|[^\p{L}\p{N}])(desconto|descontos|promo[cç][aã]o|oferta|ofertas|cupom|gr[aá]tis|frete|[uú]ltimas? unidades?|estoque|garantid[oa]|milagr\w*|cura|curar|imperd[ií]vel|compre j[aá]|link na bio|black friday|pre[cç]o|pre[cç]os|barat\w*)(?![\p{L}\p{N}])/giu;
  function clean(t) { return String(t || "").replace(BANNED, "$1").replace(/[ \t]{2,}/g, " ").replace(/\s+([.,!?])/g, "$1").trim(); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function uniq(a) { var seen = {}; return a.filter(function (x) { var k = x.toLowerCase(); if (!x || seen[k]) return false; seen[k] = 1; return true; }); }
  // Contexto: nome do produto (campo do estúdio/painel, ou nome do arquivo), nicho detectado e roteiro/narração já existentes (somente leitura).
  function seoContext() {
    var m = state.media, name = clean(val("spProduct") || val("inlineProductName"));
    if (!name && m && m.name) name = clean(m.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\d{6,}/g, ""));
    if (!name) name = "Achado do dia";
    var script = clean(val("inlineVoiceScript") || val("labVoiceScript") || val("studioVoiceScript")).replace(/\s+/g, " ");
    var sent = (script.match(/[^.!?]+[.!?]?/g) || []).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 12; }).slice(0, 2).join(" ").slice(0, 220);
    return { name: name.slice(0, 60), niche: clean(niche()), script: sent };
  }
  function buildSeo() {
    var c = seoContext(), n = c.niche, name = c.name, low = n.toLowerCase();
    var title = pick([name + ": veja em detalhes", "Conheça " + name, name + " em ação", name + " — review rápido"]).slice(0, 100);
    var hook = pick(["Olha esse achado: " + name + " 👀", "Você precisa conhecer: " + name + " ✨", name + " — veja em ação 🔥"]);
    var body = c.script || ((n ? "Ideal para quem curte " + low + ". " : "") + "Praticidade e estilo no seu dia a dia.");
    var desc = clean(hook + "\n" + body + "\n👉 Salve este vídeo e veja mais detalhes no perfil.");
    var words = name.split(/\s+/).filter(function (w) { return w.length >= 4; }).slice(0, 3).map(function (w) { return w.toLowerCase(); });
    var kws = uniq([name.toLowerCase()].concat(words, n ? [low, "dicas de " + low, name.toLowerCase() + " " + low] : [], ["review " + name.toLowerCase(), "achadinhos", "produto útil", "dicas de compras", "novidades"])).filter(function (k) { return k.length >= 2 && k.length <= 40; }).slice(0, 12);
    // Exatamente 3 hashtags, do MENOR para o MAIOR volume (produto → nicho → amplo), sem spam (#fyp/#viral).
    var tags = uniq([slug(name.split(/\s+/).slice(0, 2).join("")), slug(n), "achadinhos", "comprinhas", "dicasdecompras"].filter(Boolean)).slice(0, 3);
    return { title: title, desc: desc, kws: kws.join(", "), tags: tags.map(function (t) { return "#" + t; }).join(" ") };
  }
  var SEO_IDS = ["spTitle", "spCaption", "spKeywords", "spTags"];
  // force=true (botão): sobrescreve tudo. force=false (automático): só preenche campos que o usuário ainda não editou.
  function genSeo(force) {
    try {
      var r = buildSeo(), map = { spTitle: r.title, spCaption: r.desc, spKeywords: r.kws, spTags: r.tags };
      SEO_IDS.forEach(function (id) { var e = $(id); if (!e) return; if (force === true) e.removeAttribute("data-dirty"); if (e.getAttribute("data-dirty") !== "1") e.value = map[id]; });
      msg(force === true ? "SEO completo regerado (sem custo). Edite qualquer campo antes de confirmar." : "SEO gerado automaticamente (sem custo). Edite livremente antes de confirmar.", "ok");
    } catch (e) { msg("Não foi possível gerar o SEO agora; preencha os campos manualmente.", "err"); }
  }

  // ---------- cartões das redes ----------
  function selected() { return PLATS.filter(function (p) { var c = $("spChk_" + p.id); return c && c.checked && !c.disabled; }).map(function (p) { return p.id; }); }
  function renderCards() {
    var grid = $("spCards"); if (!grid) return;
    var keep = selected(), first = !grid.children.length;
    grid.textContent = "";
    PLATS.forEach(function (p) {
      var conn = state.conns[p.id], cfg = !!state.cfg[p.id];
      var badge = conn ? ["Conectado" + (conn.account_name ? " · " + conn.account_name : ""), "sp-b-ok"] : cfg ? ["Pronto para conectar", "sp-b-ready"] : ["Aguardando chave API no servidor", "sp-b-wait"];
      var okType = !state.media || (state.media.type === "video" ? p.video : p.image);
      var chk = h("input", { type: "checkbox", id: "spChk_" + p.id });
      chk.checked = first ? false : keep.indexOf(p.id) >= 0; chk.disabled = !okType;
      var btn = conn ? h("button", { text: "Desconectar", onclick: function () { disconnect(p.id); } }) : h("button", { text: "Conectar", disabled: cfg ? null : "", onclick: function () { connect(p.id); } });
      if (cfg) btn.removeAttribute("disabled");
      grid.appendChild(h("div", { class: "sp-card" + (chk.checked ? " on" : "") }, [
        h("strong", { style: "display:flex;align-items:center;gap:8px" }, [h("span", { class: "sp-ico", html: ICONS[p.id] }), p.name]), h("small", { text: p.sub }), h("span", { class: "sp-badge " + badge[1], text: badge[0] }),
        h("label", {}, [chk, " Publicar aqui" + (okType ? "" : " (indisponível p/ este tipo)")]), btn
      ]));
    });
  }
  function connect(platform) {
    msg("Abrindo autorização oficial da rede…");
    api({ action: "oauth-start", platform: platform }).then(function (d) { location.href = d.url; }).catch(function (e) { msg(errMsg(e.code || e.message), "err"); });
  }
  function disconnect(platform) {
    if (!confirm("Desconectar " + platform + "? Posts agendados dessa rede passarão a gerar o pacote manual.")) return;
    api({ action: "disconnect", platform: platform }).then(function () { msg("Rede desconectada.", "ok"); refresh(); }).catch(function (e) { msg(errMsg(e.code || e.message), "err"); });
  }

  // ---------- publicar / agendar ----------
  function toggleWhen() { $("spWhen").disabled = $("spMode").value !== "schedule"; }
  function hashtagList() { return val("spTags").split(/[\s,]+/).filter(Boolean); }
  function submit() {
    if (state.busy) return;
    var plats = selected(), m = state.media;
    if(m&&m.owner!==libraryOwner()){state.media=null;renderMedia();msg("Sessão alterada. Selecione a mídia novamente.","err");return;}
    if (!m) { msg("Selecione a mídia (vídeo, criativo, arquivo ou URL).", "err"); return; }
    if (!plats.length) { msg("Marque ao menos uma rede.", "err"); return; }
    var schedule = $("spMode").value === "schedule", when = "";
    if (schedule) {
      if (!$("spWhen").value) { msg("Escolha a data e a hora do agendamento.", "err"); return; }
      when = new Date($("spWhen").value).toISOString();
    }
    state.busy = true; $("spGo").disabled = true;
    var ready;
    if (m.libraryId || m.socialRef) { msg(schedule ? "Agendando…" : "Publicando…"); ready = Promise.resolve(null); }
    else if (m.pub) { msg(schedule ? "Agendando…" : "Publicando…"); ready = Promise.resolve(m.pub); }
    else { msg("Enviando mídia para nuvem de publicação..."); ready = uploadLocal(m).then(function (u) { if(m.owner!==libraryOwner()||state.media!==m)throw new Error("Sessão ou mídia alterada"); m.socialRef = u; msg(schedule ? "Mídia enviada. Agendando…" : "Mídia enviada. Publicando…"); renderMedia(); return null; }); }
    ready.then(function (pubUrl) { if(m.owner!==libraryOwner()||state.media!==m)throw new Error("Sessão ou mídia alterada"); return api({ action: "publish-or-schedule", platforms: plats, mediaUrl: pubUrl, libraryId: m.libraryId || undefined, socialRef: m.socialRef || undefined, mediaType: m.type, title: val("spTitle"), description: val("spCaption"), caption: val("spCaption"), keywords: val("spKeywords"), hashtags: hashtagList(), scheduledFor: when || "now" }); })
      .then(function (d) {
        var lines = d.results.map(function (r) { return r.platform + ": " + ({ published: "publicado ✅", pending: "agendado ⏰", ready_manual: "pacote pronto 📦", failed: "falhou ❌" }[r.status] || r.status) + (r.message ? " — " + r.message : ""); });
        var manual = d.results.some(function (r) { return r.status === "ready_manual"; });
        msg(lines.join("\n") + (manual ? "\nUse “Baixar mídia” e “Copiar legenda” para publicar manualmente." : ""), d.results.every(function (r) { return r.status !== "failed"; }) ? "ok" : "err");
        refresh();
      })
      .catch(function (e) { msg(errMsg(e.code || e.message, e.message), "err"); })
      .then(function () { state.busy = false; $("spGo").disabled = false; });
  }
  function cancelScheduled(q, btn) {
    if (btn.disabled || !window.confirm("Cancelar este agendamento? A publicação permanecerá no histórico.")) return;
    btn.disabled = true;
    api({ action: "cancel-scheduled", postId: q.id }).then(function (d) {
      if (d.status !== "cancelled" || d.postId !== q.id) throw new Error("Cancelamento não confirmado.");
      q.status = "cancelled"; renderQueue(); msg("Agendamento cancelado. Histórico preservado.", "ok");
      return loadStatus();
    }).catch(function (e) {
      var detail = { ID_INVALIDO: "Agendamento inválido.", AGENDAMENTO_NAO_CANCELAVEL: "Agendamento indisponível ou já em processamento.", CANCELAMENTO_INDISPONIVEL: "Não foi possível confirmar o cancelamento. Atualize a fila." };
      msg(detail[e.code] || errMsg(e.code || e.message), "err");
      return loadStatus();
    }).then(function () { btn.disabled = false; });
  }
  function renderQueue() {
    var box = $("spQueue"); box.textContent = "";
    if (!state.queue.length) { box.appendChild(h("span", { class: "sp-hint", text: "Nenhuma publicação ainda." })); return; }
    var L = { pending: "Agendado ⏰", published: "Publicado ✅", failed: "Falhou ❌", ready_manual: "Pacote pronto 📦", cancelled: "Cancelado" };
    var tb = h("tbody");
    state.queue.forEach(function (q) {
      var action = h("td");
      if (q.status === "pending" && !q.claimed_at) {
        var cancel = h("button", { type: "button", text: "Cancelar", onclick: function () { cancelScheduled(q, cancel); } });
        action.appendChild(cancel);
      }
      tb.appendChild(h("tr", {}, [h("td", { text: q.platform }), h("td", { text: q.status === "pending" && q.claimed_at ? "Em processamento" : L[q.status] || q.status }),
        h("td", { text: q.scheduled_for ? new Date(q.scheduled_for).toLocaleString("pt-BR") : "" }), h("td", { text: (q.caption || "").slice(0, 60) + (q.error_message ? " · " + q.error_message : "") }), action]));
    });
    box.appendChild(h("table", { class: "sp-q" }, [h("thead", {}, [h("tr", {}, ["Rede", "Status", "Quando", "Detalhes", "Ações"].map(function (t) { return h("th", { text: t }); }))]), tb]));
  }
  function loadStatus() {
    return api({ action: "status" }).then(function (d) {
      state.cfg = d.configured || {}; state.conns = {};
      (d.connections || []).forEach(function (c) { if (c.status === "connected") state.conns[c.platform] = c; });
      state.queue = d.queue || []; renderCards(); renderQueue();
    }).catch(function (e) { renderCards(); renderQueue(); if (e.code !== "NAO_AUTENTICADO") msg(errMsg(e.code || e.message), "err"); else msg(errMsg(e.code), "err"); });
  }
  // Processa os agendados vencidos do usuário (falha silenciosa) e só então lista a fila; o botão nunca fica preso.
  function refresh() {
    var btn = $("spRefresh");
    if (btn) btn.disabled = true;
    return Promise.resolve().then(function () { return api({ action: "run-due" }).catch(function () {}); })
      .then(loadStatus)
      .catch(function () {})
      .then(function () { if (btn) btn.disabled = false; });
  }

  // ---------- painel ----------
  function build() {
    nav = document.querySelector("nav.mode-switch");
    var shell = document.querySelector("main.shell");
    if (!nav || !shell || $("nxSpTab")) return;
    var st = document.createElement("style"); st.id = "nxSpStyle"; st.textContent = CSS; document.head.appendChild(st);
    tab = h("button", { type: "button", id: "nxSpTab", class: "nx-sp-tab" });
    tab.innerHTML = "<strong>📲 Publicar &amp; Agendar</strong><small>YouTube • Instagram • Facebook • TikTok</small>";
    nav.appendChild(tab); nav.classList.add("nx-sp-seven");
    panel = h("section", { id: "nxSpPanel", "aria-label": "Publicar e Agendar" });
    panel.hidden = true;
    panel.innerHTML =
      '<div class="sp-msg" id="spBanner" hidden style="white-space:pre-line;font-weight:700"></div><div class="sp-bar"><div><h3>📲 Publicar &amp; Agendar</h3><p class="sp-hint">Publique ou agende o que você já produziu. Sem chave da rede, você recebe o pacote pronto + legenda SEO.</p></div><button type="button" id="spBack">← Voltar</button></div>' +
      '<div class="sp-row"><button type="button" id="spUseVideo">🎬 Último vídeo da Superprodução</button><button type="button" id="spUseCreative">🎨 Último criativo do Creative Studio</button><label>📁 <input type="file" id="spFile" accept="video/*,image/*"></label></div>' +
      '<div class="sp-row"><input type="url" id="spUrl" placeholder="https://… URL pública da mídia" style="flex:1;min-width:220px"><button type="button" id="spUseUrl">Usar URL</button></div>' +
      '<div class="sp-media" id="spMedia"></div><div class="sp-grid" id="spCards"></div>' +
      '<div class="sp-row"><input type="text" id="spProduct" placeholder="Nome do produto (opcional se já preenchido no estúdio)" style="flex:1;min-width:220px"><button type="button" id="spSeo">✨ Regerar SEO Completo</button><button type="button" id="spCopy">📋 Copiar tudo</button></div>' +
      '<label class="sp-lbl" for="spTitle">Título SEO <small>(YouTube e cabeçalho · máx. 100)</small></label><input type="text" id="spTitle" maxlength="100" placeholder="Título SEO" style="width:100%;box-sizing:border-box">' +
      '<label class="sp-lbl" for="spCaption">Descrição Otimizada <small>(gancho, benefícios e CTA)</small></label><textarea id="spCaption" maxlength="2200" placeholder="Descrição Otimizada"></textarea>' +
      '<label class="sp-lbl" for="spKeywords">Palavras-chave SEO <small>(separadas por vírgula)</small></label><input type="text" id="spKeywords" placeholder="palavra 1, palavra 2, palavra 3" style="width:100%;box-sizing:border-box">' +
      '<label class="sp-lbl" for="spTags">Hashtags Otimizadas <small>(3 hashtags, do menor ao maior alcance)</small></label><div class="sp-row"><input type="text" id="spTags" placeholder="#hashtag1 #hashtag2 #hashtag3" style="flex:1;min-width:220px"></div>' +
      '<div class="sp-row"><select id="spMode"><option value="now">Publicar agora</option><option value="schedule">Agendar data/hora</option></select><input type="datetime-local" id="spWhen" disabled><button type="button" class="sp-main" id="spGo">📲 Confirmar</button></div>' +
      '<div class="sp-msg" id="spMsg" hidden style="white-space:pre-line"></div>' +
      '<div class="sp-bar" style="margin-top:14px"><h3>🗂️ Fila de Publicações</h3><button type="button" id="spRefresh">↻ Atualizar</button></div><div id="spQueue"></div>';
    nav.insertAdjacentElement("afterend", panel);
    $("spBack").onclick = close; tab.onclick = open;
    $("spUseVideo").onclick = useVideo; $("spUseCreative").onclick = useCreative; $("spFile").onchange = useFile; $("spUseUrl").onclick = useUrl;
    $("spSeo").onclick = function () { genSeo(true); };
    SEO_IDS.forEach(function (id) { $(id).addEventListener("input", function () { this.setAttribute("data-dirty", "1"); }); }); $("spMode").onchange = toggleWhen; $("spGo").onclick = submit; $("spRefresh").onclick = refresh;
    $("spCopy").onclick = function () { var t = [val("spTitle"), val("spCaption"), val("spKeywords") && "Palavras-chave: " + val("spKeywords"), val("spTags")].filter(Boolean).join("\n\n"); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { msg("SEO copiado (título, descrição, palavras-chave e hashtags).", "ok"); }, function () { $("spCaption").select(); msg("Selecione e copie manualmente (Ctrl+C).", "err"); }); };
    // Qualquer outra aba da barra apenas fecha este painel; o handler original dela continua intacto.
    nav.addEventListener("click", function (ev) { var b = ev.target && ev.target.closest && ev.target.closest("button"); if (b && b !== tab && state.opened) close(); }, true);
    renderMedia(); toggleWhen();
    try { var sb = JSON.parse(sessionStorage.getItem("nxSpBanner") || "null"); if (sb && !/[?&]social_(connected|error)=/.test(location.search)) { open(); banner(sb[0], sb[1]); } } catch (e) {}
    var q = new URLSearchParams(location.search), ok = q.get("social_connected"), er = q.get("social_error"), det = q.get("social_detail");
    if (ok || er) {
      open();
      banner(ok ? "✅ Conta conectada com sucesso: " + ok : "❌ Não foi possível conectar: " + errMsg(er) + (er ? " [" + er + "]" : "") + (det ? "\nDetalhe: " + det : ""), ok ? "ok" : "err");
      try { panel.scrollIntoView({ block: "start" }); } catch (e) {}
      try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
    }
    // API para outros módulos (ex.: Minha Biblioteca): abre a aba com a mídia já pronta (URL pública) e dispara o SEO automático.
    window.__nxSocialPublisher = { open: open, close: close, useMedia: function (m) {
      if (!m || !/^https:\/\//.test(m.url || "")) return false;
      open();
      if (m.title && $("spProduct")) $("spProduct").value = String(m.title).slice(0, 80);
      SEO_IDS.forEach(function (id) { var e = $(id); if (e) e.removeAttribute("data-dirty"); });
      setMedia({ type: m.type === "image" ? "image" : "video", src: m.url, source: m.source || "Minha Biblioteca", pub: m.libraryId ? "" : m.url, libraryId: m.libraryId || "", owner:libraryOwner(), name: m.title || "" });
      return true;
    } };
  }
  function open() {
    if (state.opened) return; state.opened = true;
    if(state.media&&state.media.owner!==libraryOwner()){state.media=null;renderMedia();}
    document.body.classList.add("nx-sp-open"); panel.hidden = false; tab.classList.add("active");
    if (!state.media) { var p = $("outPlayer"); if (p && p.getAttribute("src")) useVideo(); }
    refresh(); try { panel.scrollIntoView({ block: "start" }); } catch (e) {}
  }
  function close() {
    if (!state.opened) return; state.opened = false;
    document.body.classList.remove("nx-sp-open"); panel.hidden = true; tab.classList.remove("active");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
