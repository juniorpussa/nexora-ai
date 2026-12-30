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
  var state = { cfg: {}, conns: {}, checks: {}, diagnostics: {}, candidates: {}, queue: [], media: null, opened: false, busy: false };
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
    ".sp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin-bottom:14px}",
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
    "#nxSpPanel .sp-publish-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-start;gap:8px;margin:12px 0}",
    "#nxSpPanel .sp-publish-actions button{box-sizing:border-box;flex:0 1 auto;width:auto;max-width:100%;min-width:0;min-height:36px;padding:7px 14px;border-radius:8px;font-size:12px;line-height:1.25;letter-spacing:.025em;white-space:normal;text-align:center;margin:0}",
    "#nxSpPanel #spNow{background:#08735a;border-color:#17967a;color:#fff}",
    "#nxSpPanel #spScheduleToggle{background:#25264c;border-color:#5659a8;color:#e1e3ff}",
    "#nxSpPanel #spScheduleToggle[aria-expanded=true]{background:#343266;border-color:#8784ee;box-shadow:inset 0 0 0 1px #8784ee}",
    "#nxSpPanel .sp-publish-actions button:focus-visible,#nxSpPanel .sp-schedule button:focus-visible{outline:2px solid #a5b4fc;outline-offset:2px}",
    "#nxSpPanel .sp-schedule{box-sizing:border-box;width:100%;max-width:720px;min-width:0;background:rgba(129,140,248,.045);border:1px solid #354052;border-radius:11px;padding:12px;margin:0 0 14px}",
    "#nxSpPanel .sp-schedule h3{font-size:14px}#nxSpPanel .sp-schedule .sp-hint{font-size:12px;margin:0 0 6px;overflow-wrap:anywhere}",
    "#nxSpPanel #spSlots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:10px 14px;margin-top:12px}",
    "#nxSpPanel .sp-slot{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px;min-width:0;margin:0}",
    "#nxSpPanel .sp-slot label{flex:1 1 190px;min-width:0;max-width:100%;margin:0;font-size:11px}",
    "#nxSpPanel .sp-slot input{display:block;width:100%;min-width:0;max-width:100%;min-height:34px;box-sizing:border-box;padding:5px 8px;font-size:13px;color-scheme:dark}",
    "#nxSpPanel .sp-slot button,#nxSpPanel .sp-schedule-footer button{flex:0 1 auto;width:auto;max-width:100%;min-width:0;min-height:34px;padding:6px 10px;font-size:12px;line-height:1.25;white-space:normal;box-sizing:border-box;margin:0}",
    "#nxSpPanel .sp-schedule[hidden]{display:none!important}",
    "#nxSpPanel #spQueue{overflow-x:auto}#nxSpPanel .sp-schedule-footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px}",
    "#nxSpPanel #spScheduleSummary{flex:1 1 150px;min-width:0;font-size:12px;color:#9fb6c3;overflow-wrap:anywhere}",
    "@media (max-width:640px),(pointer:coarse){#nxSpPanel .sp-publish-actions button,#nxSpPanel .sp-slot button,#nxSpPanel .sp-schedule-footer button,#nxSpPanel .sp-slot input{min-height:44px}#nxSpPanel .sp-publish-actions{gap:8px}#nxSpPanel .sp-schedule-footer{align-items:flex-start}}",
    // A 16px field font avoids automatic zoom on iOS; touch controls stay reachable
    // without changing desktop layout or the approved publishing workflow.
    "@media (max-width:640px),(pointer:coarse){#nxSpPanel{box-sizing:border-box;min-width:0;max-width:100%}#nxSpPanel input[type=text],#nxSpPanel input[type=url],#nxSpPanel input[type=datetime-local],#nxSpPanel textarea,#nxSpPanel select{font-size:16px;min-width:0;box-sizing:border-box}#nxSpPanel button,#nxSpPanel select{min-height:44px}#nxSpPanel .sp-card{min-width:0;overflow-wrap:anywhere}#nxSpPanel #spQueue{max-width:100%;-webkit-overflow-scrolling:touch}#nxSpPanel .sp-q td{overflow-wrap:anywhere}}",
    ".sp-media{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap;margin-bottom:12px}",
    ".sp-media video,.sp-media img{max-height:220px;max-width:160px;border-radius:10px;background:#000}",
    ".sp-msg{font-size:13px;margin:8px 0;padding:8px 10px;border-radius:9px;background:rgba(56,189,248,.1)}.sp-msg.err{background:rgba(239,68,68,.15);color:#fecaca}.sp-msg.ok{background:rgba(34,197,94,.15);color:#bbf7d0}",
    "#spTiktok{border:1px solid #435167;border-radius:12px;padding:12px;margin:12px 0;display:flex;flex-direction:column;gap:8px}#spTiktok[hidden],#spTiktok [hidden]{display:none!important}#spTiktok a{color:#7dd3fc}#spTiktok .sp-tt-check{display:block;margin:8px 0;line-height:1.5}#spTiktok select{width:100%}#spTiktok .sp-hint{margin:3px 0}",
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
    try { var id=window.NexoraSaas?.getMediaOwner?.(), t=window.NexoraSaas?.getMediaToken?.()||""; if(id&&tokenOwner(t)===id)return t; } catch (e) {}
    return "";
  }
  function api(body) {
    var t = token();
    if (!t) return Promise.reject(Object.assign(new Error("Entre na sua conta NEXORA para usar o módulo."), { code: "NAO_AUTENTICADO" }));
    var owner=libraryOwner();
    return fetch("/api/social", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify(body) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { if(owner!==libraryOwner())throw new Error("Sessão alterada"); if (!r.ok || !d.ok) throw Object.assign(new Error(d.message || d.code || "Falha HTTP " + r.status), { code: d.code, data: d }); return d; });
    });
  }
  function uploadLocal(m) {
    var t = token();
    if (!t) return Promise.reject(Object.assign(new Error("Entre na sua conta NEXORA para usar o módulo."), { code: "NAO_AUTENTICADO" }));
    if(!m.owner||m.owner!==libraryOwner())return Promise.reject(new Error("Sessão alterada"));
    return fetch(m.src).then(function (r) { if(!r.ok)throw new Error("Mídia indisponível");return r.blob(); }).then(function (blob) {
      if(m.owner!==libraryOwner())throw new Error("Sessão alterada");
      var type = (blob.type || "").split(";")[0] || (m.type === "video" ? "video/mp4" : "image/png");
      if (blob.size > 50 * 1024 * 1024) throw Object.assign(new Error("Arquivo acima de 50 MB."), { code: "ARQUIVO_GRANDE" });
      return fetch("/api/social?action=upload-media", { method: "POST", headers: { "Content-Type": type, Authorization: "Bearer " + t, "x-file-name": encodeURIComponent(m.name || (m.type === "video" ? "nexora-video" : "nexora-criativo")) }, body: blob });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.ok || !/^nx-social:social\//.test(d.ref || "")) throw Object.assign(new Error(d.message || d.code || "Falha no upload (HTTP " + r.status + ")"), { code: d.code }); return d.ref; });
    });
  }
  var ERR = {
    DATA_INVALIDA: "Escolha uma data e hora válidas.", HORARIOS_INVALIDOS: "Escolha de 1 a 30 horários.", AGENDAMENTO_DISTANTE: "Escolha um horário dentro dos próximos 366 dias.",
    AGENDAMENTO_DUPLICADO: "Esta mídia já possui um agendamento no horário selecionado para uma das redes, ou há horários repetidos. Consulte a fila e ajuste o lote.",
    LOTE_INDISPONIVEL: "Não foi possível confirmar o lote. Confira a fila antes de tentar novamente.", LOTE_NAO_CONFIRMADO: "O servidor não confirmou todos os agendamentos. Confira a fila antes de tentar novamente.",
    ARQUIVO_GRANDE: "Arquivo acima de 50 MB.", TIPO_DE_ARQUIVO_INVALIDO: "Formato não suportado. Use MP4/MOV/WEBM ou PNG/JPG/WEBP.", UPLOAD_FALHOU: "Não foi possível enviar a mídia para a nuvem de publicação.",
    NAO_AUTENTICADO: "Entre na sua conta NEXORA para usar o módulo.", CHAVE_NAO_CONFIGURADA: "A chave de API desta rede ainda não foi configurada no servidor.",
    AGENDAMENTO_NO_PASSADO: "Escolha uma data/hora de pelo menos 1 minuto no futuro.", MIDIA_PRECISA_DE_URL_PUBLICA: "Para agendar, selecione uma mídia ou informe uma URL externa https.",
    LEGENDA_OBRIGATORIA: "Escreva ou gere a legenda antes de publicar.", REDE_INVALIDA: "Selecione ao menos uma rede.", STATE_INVALIDO: "A conexão expirou ou foi recusada por segurança. Tente conectar novamente.",
    ACESSO_NEGADO: "Você cancelou a autorização na rede.", INSTAGRAM_PROFISSIONAL_NAO_ENCONTRADO: "Nenhuma conta Instagram Profissional vinculada a uma Página foi encontrada.", PAGINA_NAO_ENCONTRADA: "Nenhuma Página do Facebook encontrada nesta conta.",
    YOUTUBE_IDENTIDADE_NAO_CONFIRMADA: "Não foi possível confirmar o canal autorizado do YouTube. A conexão anterior foi preservada.", TROCA_DE_TOKEN_FALHOU: "A rede recusou a troca do código por token.", SALVAR_CONEXAO_FALHOU: "Autorizado, mas o banco recusou salvar a conexão.", CONTA_NAO_ENCONTRADA: "A autorização voltou sem a conta desta rede.", ERRO_INTERNO: "Erro interno ao concluir a conexão.", CODE_AUSENTE: "A rede não devolveu o código de autorização."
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
    var owner=libraryOwner(); if(!owner)return Promise.resolve(null);
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.open("ci_scene_cache", 1);
        req.onupgradeneeded = function () { try { req.transaction.abort(); } catch (e) {} };
        req.onerror = function () { resolve(null); };
        req.onsuccess = function () {
          var db = req.result, best = null;
          if(owner!==libraryOwner()){db.close();resolve(null);return;}
          try {
            var cur = db.transaction("posters").objectStore("posters").openCursor();
            cur.onsuccess = function () { var c = cur.result; if (c) { if (c.value && c.value.owner===owner && typeof c.key==="string" && c.key.startsWith(owner+"|") && c.value.data && (!best || c.value.ts > best.ts)) best = c.value; c.continue(); } else { db.close(); resolve(owner===libraryOwner()?best:null); } };
            cur.onerror = function () { db.close(); resolve(null); };
          } catch (e) { db.close(); resolve(null); }
        };
      } catch (e) { resolve(null); }
    });
  }
  function setMedia(m) { var owner=libraryOwner(); if(!owner||(m.owner&&m.owner!==owner)){msg("Entre na sua conta NEXORA para usar o módulo.","err");return;} m.owner=owner; state.media = m; renderMedia(); genSeo(false); }
  function useVideo() {
    var p = $("outPlayer"), src = p && p.getAttribute("src");
    if (!src) { msg("Ainda não há vídeo gerado na Superprodução nesta sessão.", "err"); return; }
    setMedia({ type: "video", src: src, source: "Superprodução", pub: /^https:/.test(src) ? src : "" });
  }
  function useCreative() {
    var owner=libraryOwner();
    lastCreative().then(function (r) {
      if(owner!==libraryOwner())return;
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
  function tokenOwner(t) {
    try { var p=t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"); return JSON.parse(atob(p.padEnd(Math.ceil(p.length/4)*4,"="))).sub||""; }catch(_){return "";}
  }
  function libraryOwner(){return tokenOwner(token());}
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
    var preview=box.querySelector("video");if(preview){preview.addEventListener("loadedmetadata",ttUpdateForm);preview.addEventListener("durationchange",ttUpdateForm);preview.addEventListener("error",ttUpdateForm);}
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
    if (!name) name = ({en:"Find of the day",es:"Hallazgo del día"}[document.documentElement.lang.slice(0,2)] || "Achado do dia");
    var script = clean(val("inlineVoiceScript") || val("labVoiceScript") || val("studioVoiceScript")).replace(/\s+/g, " ");
    var sent = (script.match(/[^.!?]+[.!?]?/g) || []).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 12; }).slice(0, 2).join(" ").slice(0, 220);
    return { name: name.slice(0, 60), niche: clean(niche()), script: sent };
  }
  function buildSeo() {
    var c = seoContext(), n = c.niche, name = c.name, low = n.toLowerCase();
    var lang = document.documentElement.lang.slice(0,2);
    if (lang === "en" || lang === "es") {
      var en = lang === "en", slugName = slug(name.split(/\s+/).slice(0,2).join(""));
      var title = (en ? name + ": take a closer look" : name + ": descubre los detalles").slice(0,100);
      var desc = (en ? "Discover " + name + ".\nSee the details for yourself.\n👉 Save this video and explore more on our profile." : "Descubre " + name + ".\nMira los detalles por ti mismo.\n👉 Guarda este vídeo y descubre más en nuestro perfil.");
      var kws = uniq([name.toLowerCase(), en?"product review":"reseña de producto",en?"shopping tips":"consejos de compras",en?"new finds":"novedades"]);
      var tags = uniq([slugName,en?"productfinds":"hallazgos",en?"shoppingtips":"compras",en?"discovermore":"descubremas"].filter(Boolean)).slice(0,3);
      return {title:title,desc:desc,kws:kws.join(", "),tags:tags.map(t=>"#"+t).join(" ")};
    }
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
      var badge = conn ? ["Conectado", "sp-b-ok"] : cfg ? ["Pronto para conectar", "sp-b-ready"] : ["Aguardando chave API no servidor", "sp-b-wait"];
      var check = state.checks[p.id], diagnostic = state.diagnostics[p.id];
      var renew = !!(conn && cfg && check === "refresh_needed" && (p.id === "youtube" || p.id === "tiktok"));
      var candidate = p.id === "youtube" && check === "identity_unknown" ? state.candidates.youtube : null;
      var reconnect = !!(conn && cfg && check && check !== "verified" && !renew && !candidate);
      var okType = !state.media || (state.media.type === "video" ? p.video : p.image);
      var chk = h("input", { type: "checkbox", id: "spChk_" + p.id });
      chk.checked = first ? false : keep.indexOf(p.id) >= 0; chk.disabled = !okType || (p.id === "youtube" && conn && (conn.account_name === "YouTube Conectado" || check === "identity_unknown"));
      var btn = conn ? h("button", { text: "Desconectar", onclick: function () { disconnect(p.id); } }) : h("button", { text: "Conectar", disabled: cfg ? null : "", onclick: function () { connect(p.id); } });
      if (cfg) btn.removeAttribute("disabled");
      grid.appendChild(h("div", { class: "sp-card" + (chk.checked ? " on" : "") }, [
        h("strong", { style: "display:flex;align-items:center;gap:8px" }, [h("span", { class: "sp-ico", html: ICONS[p.id] }), p.name]), h("small", { text: p.sub }), h("span", { class: "sp-badge " + badge[1], text: badge[0] }),
        conn && conn.account_name ? h("small", {text:conn.account_name,"data-nx-i18n":"off",style:"overflow-wrap:anywhere"}) : null,
        conn ? h("small",{text:CHECK_LABELS[check] || "Identidade ainda não verificada",style:"overflow-wrap:anywhere"}) : null,
        diagnostic ? h("small",{text:diagnostic,"data-nx-i18n":"off"}) : null,
        candidate ? h("small",{text:[candidate.title,candidate.handle,candidate.id].filter(Boolean).join(" · "),"data-nx-i18n":"off",style:"overflow-wrap:anywhere"}) : null,
        candidate ? h("button",{text:"Confirmar canal identificado",onclick:function(){repairYouTube(candidate);}}) : null,
        renew ? h("button",{text:"Renovar autorização",onclick:function(){renewConnections([p.id]);}}) : null,
        reconnect ? h("button",{text:"Reconectar",onclick:function(){connect(p.id);}}) : null,
        h("label", {}, [chk, " Publicar aqui" + (okType ? "" : " (indisponível p/ este tipo)")]), btn
      ]));
    });
    if ($("spSlots")) showSlotCount();
    syncTiktok(false);
  }
  var CHECK_LABELS = {verified:"Identidade verificada na rede",refresh_needed:"Token precisa de renovação",reauth_needed:"Reconexão necessária",permission_needed:"Permissão precisa de revisão",identity_unknown:"Identidade não confirmada",unavailable:"Verificação indisponível",not_connected:"Não conectado"};
  // One explicit click checks identities, then renews only existing expired grants
  // for providers with a supported refresh flow. No post, reconnect or automatic retry.
  async function verifyConnections() {
    var btn = $("spVerify"), owner = libraryOwner(); if (!btn || btn.disabled || renewing || !owner) return;
    btn.disabled = true; renewing = true;
    try {
      var d = await api({action:"verify-connections"});
      if (owner !== libraryOwner()) return;
      state.checks = {}; state.diagnostics = {}; state.candidates = {};
      (d.checks || []).forEach(rememberCheck);
      var platforms = ["youtube","tiktok"].filter(function(p){return state.checks[p]==="refresh_needed";});
      if(platforms.length){
        try {
          var r=await api({action:"renew-connections",platforms:platforms});
          if(owner!==libraryOwner())return;
          (r.checks||[]).forEach(rememberCheck);
          msg("Renovação consultada. Nenhuma publicação foi criada.",platforms.every(function(p){return state.checks[p]==="verified";})?"ok":"err");
        } catch(e) { if(owner===libraryOwner())msg("Não foi possível renovar a autorização agora.","err"); }
      } else {
        msg("Verificação de identidade concluída. Nenhuma publicação foi criada.","ok");
      }
    } catch(e) {if(owner===libraryOwner())msg("Não foi possível verificar as conexões agora.","err");}
    finally {renewing=false;btn.disabled=false;if(owner===libraryOwner())renderCards();}
  }
  function rememberCheck(c) {
    state.checks[c.platform]=c.status;
    delete state.diagnostics[c.platform]; delete state.candidates[c.platform];
    if(c.diagnostic)state.diagnostics[c.platform]=c.diagnostic;
    if(c.platform==="youtube"&&c.candidate)state.candidates.youtube=c.candidate;
  }
  var repairingYouTube = false;
  async function repairYouTube(candidate) {
    var owner=libraryOwner(); if(repairingYouTube||!owner||!candidate?.id)return;
    if(!confirm("Confirmar este canal do YouTube?\n"+[candidate.title,candidate.handle,candidate.id].filter(Boolean).join(" · ")))return;
    repairingYouTube=true;
    try {
      var d=await api({action:"repair-youtube-identity",channelId:candidate.id});
      if(owner!==libraryOwner())return;
      if(d.channel&&state.conns.youtube)state.conns.youtube.account_name=d.channel.title;
      (d.checks||[]).forEach(rememberCheck);renderCards();
      msg("Identidade do YouTube confirmada. Nenhuma publicação foi criada.","ok");
    } catch(e){msg("Não foi possível confirmar o canal. Verifique as conexões novamente.","err");}
    finally{repairingYouTube=false;}
  }
  var renewing = false;
  async function renewConnections(platforms) {
    var owner=libraryOwner(); if(renewing||!owner)return;renewing=true;
    try {
      var d=await api({action:"renew-connections",platforms:platforms});
      if(owner!==libraryOwner())return;
      (d.checks||[]).forEach(rememberCheck);
      renderCards();
      msg("Renovação consultada. Nenhuma publicação foi criada.",d.checks?.every(c=>c.status==="verified")?"ok":"err");
    } catch(e){msg("Não foi possível renovar a autorização agora.","err");}finally{renewing=false;}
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
  var MAX_SLOTS = 30;
  function localDateTime(d) {
    var pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth()+1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function slotInputs() { return Array.from($("spSlots").querySelectorAll("input")); }
  function showSlotCount() {
    var n = slotInputs().length, p = selected().length;
    $("spScheduleSummary").textContent = n + (n === 1 ? " horário" : " horários") + " × " + p + (p === 1 ? " rede" : " redes") + " = " + n*p + (n*p===1 ? " publicação" : " publicações");
    $("spAddSlot").disabled = state.busy || n >= MAX_SLOTS;
    ttUpdateButtons();
    $("spSlots").querySelectorAll("button").forEach(function(b) { b.disabled = state.busy || n <= 1; });
  }
  function addSlot(value) {
    if (state.busy || slotInputs().length >= MAX_SLOTS) return;
    var inputs = slotInputs(), last = inputs.length ? new Date(inputs[inputs.length-1].value).getTime() : NaN;
    var now = Date.now(), fallback = Math.ceil((now + 60000)/1800000)*1800000;
    var next = Number.isFinite(last) ? Math.max(last + 3600000, fallback) : fallback;
    var input = h("input", {type:"datetime-local", step:"60", required:""});
    input.value = value || localDateTime(new Date(next));
    input.min = localDateTime(new Date(Math.ceil((now+60000)/60000)*60000));
    input.max = localDateTime(new Date(now+366*86400000));
    var row = h("div", {class:"sp-slot"}, [
      h("label", {class:"sp-lbl"}, ["Data e horário", input]),
      h("button", {type:"button", text:"Remover", onclick:function(){if(!state.busy && slotInputs().length>1){row.remove();showSlotCount();}}})
    ]);
    $("spSlots").appendChild(row); showSlotCount();
  }
  function toggleSchedule(force) {
    if (state.busy) return;
    var box = $("spSchedule"), open = typeof force === "boolean" ? force : box.hidden;
    box.hidden = !open; $("spScheduleToggle").setAttribute("aria-expanded",String(open));
    if (open && !slotInputs().length) addSlot();
    showSlotCount();
  }
  function setPublishBusy(busy) {
    state.busy = busy;
    ["spNow","spScheduleToggle","spConfirmSchedule"].forEach(function(id){$(id).disabled=busy;});
    slotInputs().forEach(function(e){e.disabled=busy;});
    showSlotCount();
  }
  function readSlots() {
    var now = Date.now(), seen = new Set(), out = [];
    for (var input of slotInputs()) {
      var d = new Date(input.value), t = d.getTime();
      if (!input.value || !Number.isFinite(t) || localDateTime(d)!==input.value) throw new Error("DATA_INVALIDA");
      if (t < now + 60000) throw new Error("AGENDAMENTO_NO_PASSADO");
      if (t > now + 366*86400000) throw new Error("AGENDAMENTO_DISTANTE");
      if (seen.has(t)) throw new Error("AGENDAMENTO_DUPLICADO");
      seen.add(t); out.push(d.toISOString());
    }
    if (!out.length || out.length > MAX_SLOTS) throw new Error("HORARIOS_INVALIDOS");
    return out.sort();
  }
  function dateLabel(iso) {
    return new Date(iso).toLocaleString("pt-BR",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",timeZoneName:"short"});
  }
  function hashtagList() { return val("spTags").split(/[\s,]+/).filter(Boolean); }
  // Each export shows the provider's current account and settings; never preselect privacy.
  var TT_LABELS = {PUBLIC_TO_EVERYONE:"Todos",MUTUAL_FOLLOW_FRIENDS:"Amigos (seguidores mútuos)",FOLLOWER_OF_CREATOR:"Seguidores",SELF_ONLY:"Só eu"};
  function ttSelected(){return selected().indexOf("tiktok")>=0;}
  function ttDuration(){var v=$("spMedia")?.querySelector("video");return v&&Number.isFinite(v.duration)&&v.duration>0?v.duration:0;}
  function ttChecked(id){return !!$(id)?.checked;}
  function ttOptions(){
    var c=state.tt?.creator;
    if(!ttSelected()||!c||state.tt.owner!==libraryOwner()||state.tt.media!==state.media||!ttChecked("spTtConsent"))return null;
    var duration=ttDuration(),mode=val("spTtMode");
    if(!duration||duration>c.maxDuration||!["direct","draft"].includes(mode))return null;
    if(mode==="draft")return {mode,accountId:c.accountId,duration,consent:true};
    var privacy=val("spTtPrivacy"),commercial=ttChecked("spTtCommercial"),ownBrand=ttChecked("spTtOwn"),branded=ttChecked("spTtBranded");
    if(!privacy||!c.privacy.includes(privacy)||(!c.audited&&(privacy!=="SELF_ONLY"||c.privacy.includes("PUBLIC_TO_EVERYONE")))||
       (commercial&&!(ownBrand||branded))||(branded&&privacy==="SELF_ONLY"))return null;
    return {mode,accountId:c.accountId,duration,consent:true,title:$("spTtTitle").value,privacy,
      allowComment:ttChecked("spTtComment"),allowDuet:ttChecked("spTtDuet"),allowStitch:ttChecked("spTtStitch"),
      commercial,ownBrand,branded,aigc:ttChecked("spTtAI")};
  }
  function ttUpdateButtons(){
    if(!$("spNow"))return;
    var blocked=!libraryOwner()||state.busy||(ttSelected()&&!ttOptions());
    $("spNow").disabled=blocked; $("spConfirmSchedule").disabled=blocked;
  }
  function ttUpdateForm(){
    var c=state.tt?.creator;if(!c||!$("spTtMode")){ttUpdateButtons();return;}
    var direct=val("spTtMode")==="direct",privacy=$("spTtPrivacy"),commercial=ttChecked("spTtCommercial");
    $("spTtDirect").hidden=!direct;
    $("spTtBrands").hidden=!commercial;
    if(!commercial){$("spTtOwn").checked=false;$("spTtBranded").checked=false;}
    var own=$("spTtOwn"),branded=$("spTtBranded"),privateChoice=privacy.value==="SELF_ONLY";
    branded.disabled=privateChoice;
    if(privateChoice)branded.checked=false;
    Array.from(privacy.options).forEach(function(o){if(!o.value)return;o.disabled=(!c.audited&&o.value!=="SELF_ONLY")||(branded.checked&&o.value==="SELF_ONLY");});
    $("spTtLabel").textContent=!commercial?"":branded.checked?"O TikTok identificará como parceria paga.":own.checked?"O TikTok identificará como conteúdo promocional.":"Informe se promove sua marca ou a de terceiros.";
    $("spTtBrandPolicy").hidden=!direct||!branded.checked;
    $("spTtWarning").textContent=direct&&!c.audited?(c.privacy.includes("PUBLIC_TO_EVERYONE")?"Direct Post em teste: o TikTok exige conta privada até a auditoria. Você pode optar por enviar um rascunho.":"Direct Post em teste: somente ‘Só eu’ até a auditoria."):"";
    var seconds=ttDuration();
    $("spTtDuration").textContent=seconds?(seconds.toFixed(1)+" s · Limite da conta: "+c.maxDuration+" s"+(seconds>c.maxDuration?" · Vídeo excede o limite.":"")):"Selecione um vídeo e aguarde a leitura da duração.";
    $("spTtModeHint").textContent=direct?"Aguarde a confirmação de processamento após o envio.":"O vídeo será enviado à caixa de entrada do TikTok; finalize a edição e a publicação no aplicativo.";
    ttUpdateButtons();
  }
  function ttRender(c){
    var box=$("spTiktok");box.textContent="";
    var labels=h("p",{class:"sp-hint",text:"Destino: "+c.nickname+" (@"+c.username+")","data-nx-i18n":"off"});
    var mode=h("select",{id:"spTtMode"},[h("option",{value:"direct",text:"Publicação direta"}),h("option",{value:"draft",text:"Enviar como rascunho ao TikTok"})]);
    var privacy=h("select",{id:"spTtPrivacy"},[h("option",{value:"",text:"Escolha a privacidade"})].concat(c.privacy.map(function(v){return h("option",{value:v,text:TT_LABELS[v],disabled:!c.audited&&v!=="SELF_ONLY"?"":null});})));
    Array.from(privacy.options).forEach(function(o){o.disabled=!!o.value&&!c.audited&&o.value!=="SELF_ONLY";});
    var title=h("textarea",{id:"spTtTitle",maxlength:"2200"});title.value=[val("spCaption"),val("spTags")].filter(Boolean).join("\n\n").slice(0,2200);
    function check(id,label,disabled){var input=h("input",{id,type:"checkbox"});input.disabled=!!disabled;return h("label",{class:"sp-tt-check"},[input,label+(disabled?" (indisponível na conta)":"")]);}
    var brandOptions=h("div",{id:"spTtBrands",hidden:""},[check("spTtOwn","Minha marca"),check("spTtBranded","Parceria paga / marca de terceiros"),h("p",{id:"spTtLabel",class:"sp-hint"})]);
    var direct=h("div",{id:"spTtDirect"},[
      h("label",{class:"sp-lbl",for:"spTtTitle",text:"Legenda exata do TikTok"}),title,
      h("label",{class:"sp-lbl",for:"spTtPrivacy",text:"Quem pode assistir?"}),privacy,
      h("p",{class:"sp-hint",id:"spTtWarning"}),h("label",{class:"sp-lbl",text:"Permitir interações"}),
      check("spTtComment","Comentários",c.commentDisabled),check("spTtDuet","Dueto",c.duetDisabled),check("spTtStitch","Costura / Stitch",c.stitchDisabled),
      check("spTtCommercial","Informar conteúdo comercial"),brandOptions,
      check("spTtAI","Identificar conteúdo gerado por IA")
    ]);
    var consent=h("input",{type:"checkbox",id:"spTtConsent"});
    box.append(h("h3",{text:"Configurar envio ao TikTok"}),labels,h("p",{id:"spTtDuration",class:"sp-hint"}),
      h("label",{class:"sp-lbl",for:"spTtMode",text:"Modo de envio"}),mode,h("p",{id:"spTtModeHint",class:"sp-hint"}),direct,
      h("label",{class:"sp-tt-check"},[consent," Autorizo o envio do vídeo à conta indicada e concordo com a ",h("a",{href:"https://www.tiktok.com/legal/page/global/music-usage-confirmation/en",target:"_blank",rel:"noopener noreferrer",text:"Confirmação de uso de música do TikTok"}),h("span",{id:"spTtBrandPolicy",hidden:""},[" e a ",h("a",{href:"https://www.tiktok.com/legal/page/global/bc-policy/en",target:"_blank",rel:"noopener noreferrer",text:"Política de conteúdo de marca"}),"."])]),
      h("button",{type:"button",text:"Consultar opções atuais da conta",onclick:function(){syncTiktok(true);}}));
    box.onchange=function(e){if(e.target!==consent)consent.checked=false;ttUpdateForm();};
    title.addEventListener("input",function(){consent.checked=false;ttUpdateButtons();});
    ttUpdateForm();
  }
  function syncTiktok(force){
    var box=$("spTiktok");if(!box)return;
    if(!ttSelected()){state.tt=null;box.hidden=true;box.textContent="";ttUpdateButtons();return;}
    box.hidden=false;
    var owner=libraryOwner(),media=state.media,conn=state.conns.tiktok;
    if(!conn){state.tt=null;box.textContent="Conecte o TikTok para configurar o envio.";ttUpdateButtons();return;}
    if(!force&&state.tt&&state.tt.owner===owner&&state.tt.media===media&&state.tt.connection===conn.account_name){ttUpdateButtons();return;}
    var marker={owner,media,connection:conn.account_name};state.tt=marker;box.textContent="Consultando opções e conta no TikTok…";ttUpdateButtons();
    api({action:"tiktok-creator"}).then(function(d){
      if(state.tt!==marker||owner!==libraryOwner()||media!==state.media||!ttSelected())return;
      marker.creator=d.creator;ttRender(d.creator);
    }).catch(function(e){
      if(state.tt!==marker)return;
      box.textContent=errMsg(e.code||e.message,e.message);
      box.appendChild(h("button",{type:"button",text:"Consultar novamente",onclick:function(){syncTiktok(true);}}));ttUpdateButtons();
    });
  }
  function ttConsult(q,btn){
    if(btn.disabled)return;btn.disabled=true;var owner=libraryOwner();
    api({action:"tiktok-post-status",postId:q.id}).then(function(d){
      if(owner!==libraryOwner())return;
      Object.assign(q,d.result);renderQueue();msg(d.result.error_message||"Status atualizado sem nova publicação.","ok");
    }).catch(function(e){msg(errMsg(e.code||e.message,e.message),"err");}).finally(function(){btn.disabled=false;});
  }
  function providerReceipt(q){
    var id=String(q.external_post_id||"");
    return q.status==="published" && (q.platform==="youtube"?/^[A-Za-z0-9_-]{11}$/.test(id):["instagram","facebook"].indexOf(q.platform)>=0 && /^\d{1,30}(?:_\d{1,30})?$/.test(id));
  }
  var RECEIPT_LABELS={
    public_confirmed:"Publicado público ✅",
    nonpublic:"Localizado · não público",
    found:"Localizado na rede · visibilidade não confirmada",
    processing:"Processamento confirmado na rede",
    provider_failed:"Falha informada pela rede",
    not_confirmed:"Publicação não confirmada na consulta",
    identity_unknown:"Conta da publicação não confirmada",
    reauth_needed:"Verifique ou renove a conexão antes de consultar",
    permission_needed:"A rede não autorizou a consulta",
    unavailable:"Consulta indisponível · não reenviar"
  };
  function providerConsult(q,btn){
    if(btn.disabled||q.receiptBusy||!providerReceipt(q))return;
    var owner=libraryOwner();if(!owner)return;
    btn.disabled=true;q.receiptBusy=true;
    return api({action:"provider-post-receipt",postId:q.id}).then(function(d){
      if(owner!==libraryOwner()||state.queue.indexOf(q)<0)return;
      if(d.postId!==q.id||d.platform!==q.platform||!Object.prototype.hasOwnProperty.call(RECEIPT_LABELS,d.status))throw new Error("Consulta não confirmada");
      q.receiptCheck=d.status;
      msg(RECEIPT_LABELS[d.status],["public_confirmed","found","nonpublic","processing"].indexOf(d.status)>=0?"ok":"err");
    }).catch(function(){
      if(owner!==libraryOwner()||state.queue.indexOf(q)<0)return;
      q.receiptCheck="unavailable";msg(RECEIPT_LABELS.unavailable,"err");
    }).finally(function(){
      q.receiptBusy=false;btn.disabled=false;
      if(owner===libraryOwner()&&state.queue.indexOf(q)>=0)renderQueue();
    });
  }
  function submit(schedule) {
    if (state.busy) return;
    var plats = selected(), m = state.media;
    if(m&&m.owner!==libraryOwner()){state.media=null;renderMedia();msg("Sessão alterada. Selecione a mídia novamente.","err");return;}
    if (!m) { msg("Selecione a mídia (vídeo, criativo, arquivo ou URL).", "err"); return; }
    if (!plats.length) { msg("Marque ao menos uma rede.", "err"); return; }
    var caption=val("spCaption");
    if(!caption){msg(ERR.LEGENDA_OBRIGATORIA,"err");return;}
    var tiktokOptions=null;
    if(plats.indexOf("tiktok")>=0){
      tiktokOptions=ttOptions();
      if(!tiktokOptions){msg("Revise e confirme as opções do TikTok antes de enviar.","err");return;}
      if(!m.libraryId&&!m.socialRef&&m.pub){msg("Para o TikTok, selecione um arquivo local ou um vídeo da Minha Biblioteca.","err");return;}
    }
    var times=[];
    if(schedule){try{times=readSlots();}catch(e){msg(errMsg(e.message),"err");return;}}
    var networks=PLATS.filter(function(p){return plats.indexOf(p.id)>=0;}).map(function(p){return p.name;}).join(", ");
    var summary=(schedule ? "Confirmar " + times.length*plats.length + " publicação(ões) agendada(s)?" : "PUBLICAR AGORA nas redes selecionadas?") +
      "\nMídia: " + (m.name || m.source || "Selecionada") + "\nRedes: " + networks +
      (tiktokOptions?"\nTikTok: "+state.tt.creator.nickname+" — "+(tiktokOptions.mode==="draft"?"rascunho":TT_LABELS[tiktokOptions.privacy]):"") +
      (schedule ? "\nHorários:\n" + times.map(dateLabel).join("\n") : "");
    if(!window.confirm(summary))return;
    var payload={action:schedule?"schedule-batch":"publish-or-schedule", platforms:plats, mediaType:m.type,
      title:val("spTitle"),description:caption,caption:caption,keywords:val("spKeywords"),hashtags:hashtagList()};
    if(tiktokOptions)payload.tiktokOptions=tiktokOptions;
    if(schedule)payload.scheduledForList=times;else payload.scheduledFor="now";
    setPublishBusy(true);
    var ready;
    if (m.libraryId || m.socialRef) { msg(schedule ? "Agendando…" : "Publicando…"); ready = Promise.resolve(null); }
    else if (m.pub) { msg(schedule ? "Agendando…" : "Publicando…"); ready = Promise.resolve(m.pub); }
    else { msg("Enviando mídia para nuvem de publicação..."); ready = uploadLocal(m).then(function (u) { if(m.owner!==libraryOwner()||state.media!==m)throw new Error("Sessão ou mídia alterada"); m.socialRef = u; msg(schedule ? "Mídia enviada. Agendando…" : "Mídia enviada. Publicando…"); renderMedia(); return null; }); }
    ready.then(function(pubUrl){
      if(m.owner!==libraryOwner()||state.media!==m)throw new Error("Sessão ou mídia alterada");
      return api(Object.assign(payload,{mediaUrl:pubUrl,libraryId:m.libraryId||undefined,socialRef:m.socialRef||undefined}));
    }).then(function(d){
      if(schedule){
        if(d.scheduled!==true||!Array.isArray(d.results)||d.results.length!==times.length*plats.length)throw new Error("LOTE_NAO_CONFIRMADO");
        var expected=new Set(times.flatMap(function(t){return plats.map(function(p){return p+"|"+t;});}));
        if(d.results.some(function(r){return !r.postId||r.status!=="pending"||!expected.delete(r.platform+"|"+r.scheduledFor);})||expected.size)throw new Error("LOTE_NAO_CONFIRMADO");
        $("spSlots").textContent=""; $("spSchedule").hidden=true; $("spScheduleToggle").setAttribute("aria-expanded","false");
        msg(d.results.length+" publicações agendadas com sucesso. Confira na fila abaixo.","ok");
        return loadStatus();
      }
      var lines=d.results.map(function(r){return r.platform+": "+({published:"publicado ✅",pending:"Em processamento",ready_manual:"pacote pronto 📦",failed:"falhou ❌"}[r.status]||r.status)+(r.message?" — "+r.message:"");});
      var manual=d.results.some(function(r){return r.status==="ready_manual";});
      msg(lines.join("\n")+(manual?"\nUse “Baixar mídia” e “Copiar legenda” para publicar manualmente.":""),d.results.every(function(r){return r.status!=="failed";})?"ok":"err");
      return loadStatus();
    }).catch(function(e){
      msg(errMsg(e.code||e.message,e.message),"err");
      if(schedule && (e.code==="AGENDAMENTO_DUPLICADO"||e.code==="LOTE_NAO_CONFIRMADO"||e.code==="LOTE_INDISPONIVEL"||!e.code)) return loadStatus();
    }).then(function(){if($("spTtConsent"))$("spTtConsent").checked=false;setPublishBusy(false);});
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
      var receipt=q.platform==="tiktok" && /^(?:tt-post:)?v_(?:pub|inbox)_/.test(q.external_post_id||"");
      if(receipt){var check=h("button",{type:"button",text:"Consultar status",onclick:function(){ttConsult(q,check);}});action.appendChild(check);}
      var otherReceipt=providerReceipt(q);
      if(otherReceipt){var confirm=h("button",{type:"button",text:"Consultar status",onclick:function(){providerConsult(q,confirm);}});confirm.disabled=!!q.receiptBusy;action.appendChild(confirm);}
      var label=q.status === "pending" && q.claimed_at ? "Em processamento" : L[q.status] || q.status;
      if(otherReceipt)label=RECEIPT_LABELS[q.receiptCheck]||"Envio registrado · consultar status";
      else if(q.status==="published" && q.platform!=="tiktok")label="Publicado · sem recibo consultável";
      if(/^nx-attempt:/.test(q.external_post_id||""))label="Revisão manual";
      if(receipt && q.status==="pending" && /Rascunho enviado/.test(q.error_message||""))label="Aguardando no TikTok";
      if(receipt && q.status==="published")label=/pública confirmada/.test(q.error_message||"")?"Publicado público ✅":/visibilidade pública/.test(q.error_message||"")?"Publicado · visibilidade não confirmada":"Envio registrado · consultar status";
      tb.appendChild(h("tr", {}, [h("td", { text: q.platform }), h("td", { text: label }),
        h("td", { text: q.scheduled_for ? new Date(q.scheduled_for).toLocaleString("pt-BR") : "" }), h("td", { "data-nx-i18n":"off", text: (q.caption || "").slice(0, 60) + (q.error_message ? " · " + q.error_message : "") }), action]));
    });
    box.appendChild(h("table", { class: "sp-q" }, [h("thead", {}, [h("tr", {}, ["Rede", "Status", "Quando", "Detalhes", "Ações"].map(function (t) { return h("th", { text: t }); }))]), tb]));
  }
  function loadStatus() {
    var owner=libraryOwner();
    return api({ action: "status" }).then(function (d) {
      if(!owner||owner!==libraryOwner())return;
      state.cfg = d.configured || {}; state.conns = {}; state.checks = {}; state.diagnostics = {}; state.candidates = {};
      (d.connections || []).forEach(function (c) { if (c.status === "connected") state.conns[c.platform] = c; });
      state.queue = d.queue || []; renderCards(); renderQueue();
    }).catch(function (e) { if(owner!==libraryOwner())return; renderCards(); renderQueue(); if (e.code !== "NAO_AUTENTICADO") msg(errMsg(e.code || e.message), "err"); else msg(errMsg(e.code), "err"); });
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
      '<div class="sp-media" id="spMedia"></div><div class="sp-row"><button type="button" id="spVerify">Verificar e renovar conexões (sem publicar)</button></div><div class="sp-grid" id="spCards"></div>' +
      '<div class="sp-row"><input type="text" id="spProduct" placeholder="Nome do produto (opcional se já preenchido no estúdio)" style="flex:1;min-width:220px"><button type="button" id="spSeo">✨ Regerar SEO Completo</button><button type="button" id="spCopy">📋 Copiar tudo</button></div>' +
      '<label class="sp-lbl" for="spTitle">Título SEO <small>(YouTube e cabeçalho · máx. 100)</small></label><input type="text" id="spTitle" maxlength="100" placeholder="Título SEO" style="width:100%;box-sizing:border-box">' +
      '<label class="sp-lbl" for="spCaption">Descrição Otimizada <small>(gancho, benefícios e CTA)</small></label><textarea id="spCaption" maxlength="2200" placeholder="Descrição Otimizada"></textarea>' +
      '<label class="sp-lbl" for="spKeywords">Palavras-chave SEO <small>(separadas por vírgula)</small></label><input type="text" id="spKeywords" placeholder="palavra 1, palavra 2, palavra 3" style="width:100%;box-sizing:border-box">' +
      '<label class="sp-lbl" for="spTags">Hashtags Otimizadas <small>(3 hashtags, do menor ao maior alcance)</small></label><div class="sp-row"><input type="text" id="spTags" placeholder="#hashtag1 #hashtag2 #hashtag3" style="flex:1;min-width:220px"></div>' +
      '<section id="spTiktok" hidden aria-label="Configurações TikTok"></section>' +
      '<div class="sp-publish-actions"><button type="button" id="spNow">▶ PUBLICAR AGORA</button><button type="button" id="spScheduleToggle" aria-expanded="false" aria-controls="spSchedule">▣ AGENDAR PUBLICAÇÃO</button></div>' +
      '<section class="sp-schedule" id="spSchedule" hidden aria-label="Agendamento de publicações"><h3>Datas e horários</h3><p class="sp-hint">Até 30 horários para a mídia selecionada. Para outra mídia, crie outro lote.</p><p class="sp-hint" id="spZone"></p><div id="spSlots"></div><div class="sp-schedule-footer"><button type="button" id="spAddSlot">＋ Adicionar horário</button><button type="button" class="sp-main" id="spConfirmSchedule">Confirmar agendamentos</button><span id="spScheduleSummary" role="status"></span></div></section>' +
      '<div class="sp-msg" id="spMsg" hidden style="white-space:pre-line"></div>' +
      '<div class="sp-bar" style="margin-top:14px"><h3>🗂️ Fila de Publicações</h3><button type="button" id="spRefresh">↻ Atualizar</button></div><div id="spQueue"></div>';
    nav.insertAdjacentElement("afterend", panel);
    $("spBack").onclick = close; tab.onclick = open;
    $("spUseVideo").onclick = useVideo; $("spUseCreative").onclick = useCreative; $("spFile").onchange = useFile; $("spUseUrl").onclick = useUrl;
    $("spSeo").onclick = function () { genSeo(true); };
    SEO_IDS.forEach(function (id) { $(id).addEventListener("input", function () { this.setAttribute("data-dirty", "1"); }); }); $("spNow").onclick = function(){submit(false);}; $("spScheduleToggle").onclick = function(){toggleSchedule();}; $("spAddSlot").onclick=function(){addSlot();}; $("spConfirmSchedule").onclick=function(){submit(true);}; $("spCards").addEventListener("change",function(){showSlotCount();syncTiktok(false);}); $("spRefresh").onclick = refresh; $("spVerify").onclick = verifyConnections;
    $("spCopy").onclick = function () { var t = [val("spTitle"), val("spCaption"), val("spKeywords") && "Palavras-chave: " + val("spKeywords"), val("spTags")].filter(Boolean).join("\n\n"); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { msg("SEO copiado (título, descrição, palavras-chave e hashtags).", "ok"); }, function () { $("spCaption").select(); msg("Selecione e copie manualmente (Ctrl+C).", "err"); }); };
    // Qualquer outra aba da barra apenas fecha este painel; o handler original dela continua intacto.
    nav.addEventListener("click", function (ev) { var b = ev.target && ev.target.closest && ev.target.closest("button"); if (b && b !== tab && state.opened) close(); }, true);
    $("spZone").textContent = "Fuso horário: " + (Intl.DateTimeFormat().resolvedOptions().timeZone || "local do dispositivo");
    renderMedia(); toggleSchedule(false);
    try { var sb = JSON.parse(sessionStorage.getItem("nxSpBanner") || "null"); if (sb && !/[?&]social_(connected|error)=/.test(location.search)) { open(); banner(sb[0], sb[1]); } } catch (e) {}
    var q = new URLSearchParams(location.search), ok = q.get("social_connected"), er = q.get("social_error"), det = q.get("social_detail");
    if (ok || er) {
      open();
      banner(ok ? "✅ Conta conectada com sucesso: " + ok : "❌ Não foi possível conectar: " + errMsg(er) + (er ? " [" + er + "]" : "") + (det ? "\nDetalhe: " + det : ""), ok ? "ok" : "err");
      try { panel.scrollIntoView({ block: "start" }); } catch (e) {}
      try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
    }
    // API para outros módulos (ex.: Minha Biblioteca): abre a aba com a mídia já pronta (URL pública) e dispara o SEO automático.
    var previousOwner=libraryOwner();
    window.addEventListener("nx:media-owner",function(){
      var owner=libraryOwner();if(owner===previousOwner)return;
      if(previousOwner){
        state.media=null; state.cfg={};state.conns={};state.checks={};state.diagnostics={};state.candidates={};state.queue=[];state.tt=null;
        ["spProduct","spUrl"].concat(SEO_IDS).forEach(function(id){var el=$(id);if(el){el.value="";el.removeAttribute("data-dirty");}});
        try{sessionStorage.removeItem("nxSpBanner");}catch(_){} banner("");
        renderMedia();renderCards();renderQueue();
      }
      previousOwner=owner;
      if(state.opened&&owner)loadStatus();
    });
    window.__nxSocialPublisher = { open: open, close: close, useMedia: function (m) {
      if (!libraryOwner() || !m || !/^https:\/\//.test(m.url || "")) return false;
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
