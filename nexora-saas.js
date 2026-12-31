(function () {
  const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

  const state = {
    sb: null,
    session: null,
    user: null,
    credits: null,
    planName: "",
    isAdmin: false,
    ledger: [],
    adminUsers: [],
    publicConfig: null,
    authMode: "login",
    ready: false,
  };

  const mediaBoundary = window.NXAccountIsolation?.createBoundary();
  let announcedOwner = "", logoutInProgress = false, boundaryReload = false;
  function getMediaOwner() {
    return mediaBoundary?.owner() || "";
  }
  function getMediaToken() {
    const id = getMediaOwner();
    return id && window.NXAccountIsolation.accountId(state.session?.user?.id) === id ? state.session.access_token || "" : "";
  }
  function announceMediaOwner() {
    const owner = getMediaOwner();
    if (owner === announcedOwner) return;
    announcedOwner = owner;
    window.dispatchEvent(new CustomEvent("nx:media-owner", { detail: { owner } }));
  }
  function observeMediaSession(session) {
    const blocked = mediaBoundary?.observeSession(session?.user?.id);
    announceMediaOwner();
    return blocked;
  }
  function clearProfile() {
    state.user = null; state.credits = null; state.planName = "";
    state.isAdmin = false; state.ledger = []; state.adminUsers = [];
  }
  function reloadForAccountBoundary(showLogin) {
    if (boundaryReload) return;
    boundaryReload = true;
    try {
      sessionStorage.removeItem("nxStudioEntered");
      if (showLogin) sessionStorage.setItem("nxLoginOpen", "login");
      else sessionStorage.removeItem("nxLoginOpen");
    } catch (_) {}
    window.location.reload();
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  function safeCheckoutUrl(value) {
    try {
      const u = new URL(value);
      return u.protocol === "https:" && u.hostname === "checkout.stripe.com" && !u.username && !u.password && !u.port ? u.href : "";
    } catch (_) { return ""; }
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (window.supabase && typeof window.supabase.createClient === "function") {
        return resolve();
      }
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () => reject(new Error("Falha ao carregar autenticação.")));
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Falha ao carregar autenticação."));
      document.head.appendChild(s);
    });
  }

  function ensureStyles() {
    if (document.getElementById("nexoraLuxurySaasStyles")) return;
    const style = document.createElement("style");
    style.id = "nexoraLuxurySaasStyles";
    style.textContent = `

      :root {
        --nx-bg-obsidian: #05070c;
        --nx-border: rgba(148, 163, 184, 0.16);
        --nx-gold: #fbbf24;
        --nx-cyan: #38bdf8;
        --nx-text-main: #f8fafc;
        --nx-text-muted: #94a3b8;
      }

      /* Atmosfera Mesh Gradient + Obsidian Dark sofisticada */
      html, body {
        background-color: var(--nx-bg-obsidian) !important;
        background-image:
          radial-gradient(ellipse 85% 50% at 12% -8%, rgba(14, 165, 233, 0.15), transparent 60%),
          radial-gradient(ellipse 65% 45% at 88% -4%, rgba(245, 158, 11, 0.09), transparent 55%),
          radial-gradient(ellipse 75% 50% at 50% 105%, rgba(37, 99, 235, 0.10), transparent 65%) !important;
        background-attachment: fixed !important;
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif !important;
        color: var(--nx-text-main) !important;
        -webkit-font-smoothing: antialiased;
      }

      /* Acabamento Glassmorphism nos painéis do estúdio */
      section, .card, [class*="panel"], [class*="card"], [class*="box"] {
        border-color: var(--nx-border) !important;
        box-shadow: 0 18px 45px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.04) !important;
      }

      input, select, textarea {
        font-family: 'Plus Jakarta Sans', sans-serif !important;
        transition: border-color 0.2s ease, box-shadow 0.2s ease !important;
      }

      input:focus, select:focus, textarea:focus {
        border-color: rgba(56, 189, 248, 0.6) !important;
        box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.14) !important;
        outline: none !important;
      }

      /* Barra Executiva SaaS encaixada no topo (zero sobreposição) */
      #nxExecTopBar {
        position: sticky !important;
        top: 0 !important;
        left: 0 !important;
        right: 0 !important;
        z-index: 2147483000 !important;
        display: block !important;
        width: 100% !important;
        background: rgba(6, 9, 17, 0.88) !important;
        backdrop-filter: blur(18px) saturate(145%) !important;
        -webkit-backdrop-filter: blur(18px) saturate(145%) !important;
        border-bottom: 1px solid rgba(148, 163, 184, 0.16) !important;
        box-shadow: 0 10px 35px rgba(0, 0, 0, 0.5) !important;
      }

      .nx-exec-inner {
        max-width: 1440px !important;
        margin: 0 auto !important;
        padding: 10px 22px !important;
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 12px !important;
      }

      .nx-exec-left, .nx-exec-right {
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 10px !important;
      }

      .nx-status-dot {
        width: 8px !important;
        height: 8px !important;
        border-radius: 999px !important;
        background: #10b981 !important;
        box-shadow: 0 0 10px #10b981 !important;
        display: inline-block !important;
      }

      .nx-plan-tag {
        display: inline-flex !important;
        align-items: center !important;
        gap: 8px !important;
        padding: 6px 13px !important;
        border-radius: 999px !important;
        font-size: 12px !important;
        font-weight: 700 !important;
        color: #f1f5f9 !important;
        background: rgba(30, 41, 59, 0.62) !important;
        border: 1px solid rgba(148, 163, 184, 0.2) !important;
      }

      .nx-credits-pill {
        display: inline-flex !important;
        align-items: center !important;
        gap: 7px !important;
        padding: 6px 14px !important;
        border-radius: 999px !important;
        font-size: 12.5px !important;
        font-weight: 800 !important;
        color: #fde68a !important;
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(217, 119, 6, 0.1)) !important;
        border: 1px solid rgba(251, 191, 36, 0.42) !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
      }

      .nx-nav-btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        padding: 7px 14px !important;
        border-radius: 10px !important;
        font-size: 12.5px !important;
        font-weight: 700 !important;
        color: #e2e8f0 !important;
        background: rgba(15, 23, 42, 0.8) !important;
        border: 1px solid rgba(148, 163, 184, 0.22) !important;
        cursor: pointer !important;
        transition: all 0.18s ease !important;
      }

      .nx-nav-btn:hover:not(:disabled) {
        background: rgba(30, 41, 59, 0.96) !important;
        border-color: rgba(56, 189, 248, 0.5) !important;
        color: #ffffff !important;
        transform: translateY(-1px) !important;
      }

      .nx-nav-btn:disabled {
        opacity: 0.6 !important;
        cursor: wait !important;
      }

      .nx-nav-btn-primary {
        background: linear-gradient(135deg, #0284c7 0%, #2563eb 100%) !important;
        border: 1px solid rgba(125, 211, 252, 0.4) !important;
        color: #ffffff !important;
        box-shadow: 0 8px 22px rgba(2, 132, 199, 0.35) !important;
      }

      .nx-nav-btn-gold {
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.24), rgba(180, 83, 9, 0.18)) !important;
        border: 1px solid rgba(251, 191, 36, 0.48) !important;
        color: #fde68a !important;
      }

      .nx-user-chip {
        font-size: 12px !important;
        font-weight: 500 !important;
        color: #94a3b8 !important;
        max-width: 200px !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        padding: 0 4px !important;
      }

      /* Modais Executivos Glassmorphism */
      .nx-modal-overlay {
        position: fixed !important;
        inset: 0 !important;
        z-index: 2147483640 !important;
        display: none;
        align-items: center !important;
        justify-content: center !important;
        padding: 20px !important;
        background: rgba(3, 5, 10, 0.84) !important;
        backdrop-filter: blur(12px) !important;
        -webkit-backdrop-filter: blur(12px) !important;
      }

      .nx-modal-overlay.open {
        display: flex !important;
      }

      .nx-modal-card {
        width: 100%;
        max-width: 540px;
        max-height: 88vh;
        overflow-y: auto;
        background: linear-gradient(180deg, rgba(16, 23, 39, 0.97) 0%, rgba(9, 13, 23, 0.99) 100%);
        border: 1px solid rgba(148, 163, 184, 0.24);
        border-radius: 22px;
        padding: 26px;
        color: #f8fafc;
        box-shadow: 0 32px 80px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      }

      .nx-modal-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 8px;
      }

      .nx-modal-title {
        margin: 0;
        font-size: 19px;
        font-weight: 800;
        color: #ffffff;
      }

      .nx-modal-subtitle {
        margin: 0 0 18px 0;
        font-size: 13.5px;
        line-height: 1.5;
        color: #94a3b8;
      }

      .nx-input-luxury {
        width: 100%;
        margin-bottom: 12px;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid rgba(148, 163, 184, 0.24);
        background: rgba(5, 8, 15, 0.88);
        color: #f8fafc;
        font-size: 13.5px;
      }

      .nx-plan-option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 15px 16px;
        border-radius: 16px;
        background: rgba(18, 27, 46, 0.76);
        border: 1px solid rgba(148, 163, 184, 0.18);
        margin-bottom: 10px;
      }

      .nx-plan-option.featured {
        border-color: rgba(251, 191, 36, 0.45);
        background: linear-gradient(135deg, rgba(30, 41, 59, 0.88), rgba(245, 158, 11, 0.1));
      }

      .nx-plan-right {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
        flex-shrink: 0;
      }

      .nx-buy-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 8px 14px;
        border-radius: 10px;
        font-size: 12px;
        font-weight: 800;
        color: #05070c;
        background: linear-gradient(135deg, #fbbf24, #f59e0b);
        border: 1px solid rgba(254, 240, 138, 0.5);
        cursor: pointer;
        transition: all 0.18s ease;
        white-space: nowrap;
      }

      .nx-buy-btn:hover:not(:disabled) {
        filter: brightness(1.08);
        transform: translateY(-1px);
      }

      .nx-buy-btn:disabled {
        opacity: 0.6;
        cursor: wait;
      }

      .nx-alert-err {
        padding: 10px 12px;
        border-radius: 10px;
        background: rgba(239, 68, 68, 0.14);
        border: 1px solid rgba(239, 68, 68, 0.35);
        color: #fca5a5;
        font-size: 12.5px;
        margin-bottom: 12px;
      }

      .nx-alert-ok {
        padding: 10px 12px;
        border-radius: 10px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.35);
        color: #6ee7b7;
        font-size: 12.5px;
        margin-bottom: 12px;
      }

      @media (max-width: 768px) {
        .nx-exec-inner {
          padding: 10px 14px !important;
          justify-content: center !important;
        }
        .nx-user-chip {
          display: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function ensureUi() {
    ensureStyles();
    if (!document.body) return;

    const oldDock = document.getElementById("nxProDock");
    if (oldDock) oldDock.remove();

    if (!document.getElementById("nxExecTopBar")) {
      const bar = document.createElement("div");
      bar.id = "nxExecTopBar";
      bar.innerHTML = `
        <div class="nx-exec-inner">
          <div class="nx-exec-left">
            <span class="nx-plan-tag">
              <span class="nx-status-dot"></span>
              <span id="nxExecPlanText">NEXORA.AI Studio</span>
            </span>
            <span id="nxExecCreditsPill" class="nx-credits-pill">✦ Saldo: -- créditos</span>
          </div>
          <div class="nx-exec-right">
            <span id="nxExecUserEmail" class="nx-user-chip"></span>
            <button id="nxExecBtnPlans" type="button" class="nx-nav-btn nx-nav-btn-gold">Planos e Recarga</button>
            <button id="nxExecBtnLedger" type="button" class="nx-nav-btn">Extrato</button>
            <button id="nxExecBtnAdmin" type="button" class="nx-nav-btn" style="display:none;border-color:rgba(251,191,36,0.55);color:#fde68a;">Painel Admin</button>
            <button id="nxExecBtnAuth" type="button" class="nx-nav-btn nx-nav-btn-primary">Entrar / Criar Conta</button>
          </div>
        </div>
      `;
      document.body.insertBefore(bar, document.body.firstChild);
    }

    if (!document.getElementById("nxExecOverlay")) {
      const overlay = document.createElement("div");
      overlay.id = "nxExecOverlay";
      overlay.className = "nx-modal-overlay";
      overlay.innerHTML = `<div id="nxExecModalCard" class="nx-modal-card"></div>`;
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal();
      });
      document.body.appendChild(overlay);
    }

    document.getElementById("nxExecBtnAuth").onclick = () => {
      if (state.session) handleLogout();
      else openAuthModal("login");
    };
    document.getElementById("nxExecBtnPlans").onclick = openPlansModal;
    document.getElementById("nxExecBtnLedger").onclick = openLedgerModal;
    document.getElementById("nxExecBtnAdmin").onclick = openAdminModal;
  }

  function closeModal() {
    const overlay = document.getElementById("nxExecOverlay");
    if (overlay) { overlay.classList.remove("open"); overlay.classList.remove("nx-auth-full"); overlay.removeAttribute("data-nx-keep"); }
    try { sessionStorage.removeItem("nxLoginOpen"); } catch (_) {} // fechou (Fechar/ESC/login ok): não restaurar ao atualizar
  }

  function openModal(html) {
    ensureUi();
    const overlay = document.getElementById("nxExecOverlay");
    const card = document.getElementById("nxExecModalCard");
    card.innerHTML = html;
    overlay.classList.remove("nx-auth-full"); // só o login/cadastro usa a tela cheia (openAuthModal a reativa)
    overlay.classList.add("open");
  }

  function renderTopBar() {
    ensureUi();
    const planText = document.getElementById("nxExecPlanText");
    const creditsPill = document.getElementById("nxExecCreditsPill");
    const emailEl = document.getElementById("nxExecUserEmail");
    const authBtn = document.getElementById("nxExecBtnAuth");
    const adminBtn = document.getElementById("nxExecBtnAdmin");
    if (!planText || !creditsPill || !authBtn || !adminBtn) return;

    if (state.session && state.user) {
      const c = Number.isFinite(state.credits) ? state.credits : 0;
      planText.textContent = state.planName || "Conta Ativa";
      creditsPill.textContent = `✦ ${c} créditos disponíveis`;
      emailEl.textContent = state.user.email || "";
      authBtn.textContent = "Sair";
      authBtn.className = "nx-nav-btn";
      adminBtn.style.display = state.isAdmin ? "inline-flex" : "none";
    } else {
      planText.textContent = "Estúdio Comercial 9:16";
      creditsPill.textContent = "✦ Entre para ver seu saldo";
      emailEl.textContent = "";
      authBtn.textContent = "Entrar / Criar Conta";
      authBtn.className = "nx-nav-btn nx-nav-btn-primary";
      adminBtn.style.display = "none";
    }
  }

  async function fetchPublicConfig() {
    if (state.publicConfig?.supabaseUrl && state.publicConfig?.supabaseAnonKey) {
      return state.publicConfig;
    }
    try {
      const res = await fetch("/api/me", { method: "GET" });
      const data = await res.json().catch(() => ({}));
      if (data?.publicConfig?.supabaseUrl && data?.publicConfig?.supabaseAnonKey) {
        state.publicConfig = data.publicConfig;
        return state.publicConfig;
      }
    } catch (_) {}
    return null;
  }

  async function initSupabaseClient() {
    if (state.sb) return state.sb;
    await loadScript(SUPABASE_CDN);
    const cfg = await fetchPublicConfig();
    if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey) return null;
    state.sb = window.supabase.createClient(String(cfg.supabaseUrl).trim().replace(/\/+$/, ""), String(cfg.supabaseAnonKey).trim());
    return state.sb;
  }

  async function refreshProfileFromServer() {
    if (logoutInProgress || boundaryReload || !state.session?.access_token) return null;
    const requestSession = state.session;
    const requestToken = requestSession.access_token;
    const res = await fetch("/api/me", {
      method: "GET",
      headers: { Authorization: `Bearer ${requestToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (logoutInProgress || boundaryReload || state.session?.access_token !== requestToken ||
        state.session?.user?.id !== requestSession.user?.id) return null;
    if (!res.ok || !data.user?.id || data.user.id !== requestSession.user?.id) {
      if (res.status === 401 || res.ok) {
        state.session = null;
        const reload = observeMediaSession(null);
        clearProfile();
        purgeStoredSession();
        renderTopBar();
        if (reload) reloadForAccountBoundary(true);
      }
      return null;
    }
    if (mediaBoundary) {
      mediaBoundary.verify(requestSession.user.id, data.user.id);
      if (mediaBoundary.requiresReload()) { reloadForAccountBoundary(false); return null; }
    }
    state.user = data.user;
    state.credits = Number(data.user?.credits ?? 0);
    state.planName = data.user?.plan_name || "Conta Ativa";
    state.isAdmin = Boolean(data.user?.is_admin);
    state.ledger = Array.isArray(data.ledger) ? data.ledger : [];
    state.adminUsers = Array.isArray(data.adminUsers) ? data.adminUsers : [];
    if (data.publicConfig) state.publicConfig = data.publicConfig;
    renderTopBar();
    announceMediaOwner();
    return data;
  }

  async function startCheckout(packageId, triggerBtn, currency) {
    if (!state.session?.access_token) {
      closeModal();
      openAuthModal("login");
      return;
    }

    const fb = document.getElementById("nxExecCheckoutFb");
    const buttons = Array.from(document.querySelectorAll(".nx-buy-btn"));
    buttons.forEach((b) => { b.disabled = true; });
    const oldText = triggerBtn ? triggerBtn.textContent : "";
    if (triggerBtn) triggerBtn.textContent = "Gerando link...";
    if (fb) fb.innerHTML = `<div class="nx-alert-ok">Conectando ao Stripe com segurança...</div>`;

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.session.access_token}`,
        },
        body: JSON.stringify({ packageId, currency, requestId: triggerBtn.dataset.checkoutRequest || (triggerBtn.dataset.checkoutRequest = crypto.randomUUID()) }),
      });
      const data = await res.json().catch(() => ({}));
      const payUrl = safeCheckoutUrl(data?.checkoutUrl || data?.init_point || data?.url);

      if (!res.ok || !payUrl) {
        if (fb) {
          fb.innerHTML = `<div class="nx-alert-err">${escapeHtml(data?.error || "Não foi possível abrir o checkout seguro.")}</div>`;
        }
        buttons.forEach((b) => { b.disabled = false; });
        if (triggerBtn) triggerBtn.textContent = oldText;
        return;
      }

      if (fb) {
        fb.innerHTML = `<div class="nx-alert-ok">Redirecionando para o pagamento seguro do Stripe...</div>`;
      }
      window.location.href = payUrl;
    } catch (err) {
      if (fb) {
        fb.innerHTML = `<div class="nx-alert-err">${escapeHtml(err?.message || "Erro de rede ao iniciar pagamento.")}</div>`;
      }
      buttons.forEach((b) => { b.disabled = false; });
      if (triggerBtn) triggerBtn.textContent = oldText;
    }
  }

  function handlePaymentReturnBanner() {
    try {
      const url = new URL(window.location.href);
      const status = url.searchParams.get("payment") || url.searchParams.get("pagamento");
      if (!status || !["success","cancelled","aprovado","pendente","cancelado"].includes(status)) return;
      url.searchParams.delete("payment");
      url.searchParams.delete("pagamento");
      url.searchParams.delete("session_id");
      window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
      const cancelled = ["cancelled","cancelado"].includes(status);
      openModal(`
        <div class="nx-modal-header">
          <h3 class="nx-modal-title">${cancelled ? "Pagamento não concluído" : "Aguardando confirmação do pagamento"}</h3>
          <button type="button" class="nx-nav-btn" onclick="window.NexoraSaas.closeModal()">Fechar</button>
        </div>
        <div class="${cancelled ? "nx-alert-err" : "nx-alert-ok"}">${cancelled
          ? "O checkout foi interrompido. Nenhuma liberação de créditos é presumida."
          : "A Stripe confirma o pagamento ao servidor. Confira seu saldo e extrato; retornar desta página não comprova pagamento."}</div>
        <button type="button" id="nxPaymentRefresh" class="nx-nav-btn" style="width:100%;padding:12px;">Atualizar saldo</button>
        <p id="nxPaymentBalance" role="status"></p>
      `);
      const refresh = async () => {
        const el = document.getElementById("nxPaymentBalance");
        if (!el) return;
        try {
          const data = await refreshProfileFromServer();
          el.textContent = data?.user ? "Saldo registrado: " + state.credits + " créditos. Consulte seu extrato." : "Entre na conta para conferir o saldo.";
        } catch (_) { el.textContent = "Não foi possível consultar o saldo. Tente novamente."; }
      };
      document.getElementById("nxPaymentRefresh")?.addEventListener("click", refresh);
      void refresh();
    } catch (_) {}
  }

  function paintRecoveryLink() {
    const el = document.getElementById("nxRecoveryLink");
    const lang = window.nxI18n?.lang || document.documentElement.lang.slice(0, 2);
    if (el) el.textContent = ({pt:"Esqueci minha senha",en:"Forgot my password",es:"Olvidé mi contraseña"})[lang] || "Esqueci minha senha";
  }
  window.addEventListener("nx:language-changed", paintRecoveryLink);

  function openAuthModal(mode = "login", switchMode = false) {
    if (logoutInProgress || boundaryReload) return;
    const ovOpen = document.getElementById("nxExecOverlay");
    // Um 401 em segundo plano não pode substituir o cadastro/login aberto nem apagar campos digitados. Somente o botão de alternância muda o modo de um formulário aberto.
    if (ovOpen && ovOpen.classList.contains("open") && ovOpen.classList.contains("nx-auth-full") && document.getElementById("nxExecEmail") && (!switchMode || state.authMode === mode)) return;
    state.authMode = mode;
    const isRegister = mode === "register";
    const parts = Array.from({ length: 16 }, (_, k) => `<i style="--x:${(k * 37 + 11) % 100}%;--s:${3 + (k % 4)}px;--d:${9 + (k * 7) % 11}s;--l:${-(k * 1.7)}s"></i>`).join("");
    openModal(`
      <div class="nxl-wrap">
        <div class="nxl-stage" aria-hidden="true"><div class="nxl-bg"></div><div class="nxl-beam b1"></div><div class="nxl-beam b2"></div><div class="nxl-glow"></div><div class="nxl-streak"></div><div class="nxl-parts">${parts}</div><div class="nxl-vig"></div></div>
        <section class="nxl-left">
          <div class="nxl-copy">
            <h2 class="nxl-title"><span class="nxl-t1">Uma foto.</span><em class="nxl-t2">Uma campanha extraordinária.</em></h2>
            <p class="nxl-sub">Transforme seus produtos em comerciais cinematográficos, criativos publicitários e campanhas com qualidade profissional.</p>
            <ul class="nxl-feat">
              <li><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18v11H3zM3 8l2.2-4.2 3.6.9L6.6 8.9M8.8 4.7l3.6.9L10.2 9.8M12.4 5.6l3.6.9-2.2 4.2M16 6.5l3.2.8-1.9 3.6"/></svg></span><b>Produção cinematográfica</b></li>
              <li><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg></span><b>Inteligência artificial criativa</b></li>
              <li><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/></svg></span><b>Campanhas multiplataforma</b></li>
            </ul>
          </div>
        </section>
        <section class="nxl-right">
          <button type="button" class="nxl-close" onclick="window.NexoraSaas.closeModal()">Fechar</button>
          <div class="nxl-logo" aria-label="NEXORA.AI"><span class="nxl-mark"><i class="nxl-orbit"></i><svg viewBox="0 0 44 44" fill="none" aria-hidden="true"><defs><linearGradient id="nxlG" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop stop-color="#38bdf8"/><stop offset=".55" stop-color="#8b5cf6"/><stop offset="1" stop-color="#f5c451"/></linearGradient></defs><rect x="2" y="2" width="40" height="40" rx="12" fill="#0B1324" stroke="url(#nxlG)" stroke-width="2.2"/><path d="M13 30V14L23.5 26.5V14" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 14l5 8-5 8" stroke="url(#nxlG)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><b>NEXORA<span>.AI</span></b></div>
          <div class="nxl-glass">
            <i class="nxl-sheen" aria-hidden="true"></i>
            <h3 class="nxl-h">${isRegister ? "Criar Conta Profissional" : "Bem-vindo à NEXORA.AI"}</h3>
            <p class="nxl-p">${isRegister
              ? "Crie sua conta agora e receba créditos iniciais para produzir seus primeiros anúncios."
              : "Entre na sua conta e transforme suas ideias em campanhas."}</p>
            <div id="nxExecAuthFb"></div>
            ${isRegister ? '<label class="nxl-f"><input id="nxExecName" type="text" class="nxl-in" placeholder="Seu nome ou nome da loja" autocomplete="name" /></label>' : ""}
            <label class="nxl-f"><span>E-mail</span><input id="nxExecEmail" type="email" class="nxl-in" placeholder="seu@email.com" autocomplete="email" /></label>
            <label class="nxl-f"><span>Senha</span><div class="nxl-pw"><input id="nxExecPass" type="password" class="nxl-in" placeholder="${isRegister ? "Sua senha (mínimo 12 caracteres)" : "Sua senha"}" autocomplete="${isRegister ? "new-password" : "current-password"}" /><button type="button" class="nxl-eye" id="nxExecPassEye" aria-label="Mostrar senha" title="Mostrar senha" aria-pressed="false">&#128065;</button></div></label>
            ${isRegister ? "" : '<a id="nxRecoveryLink" class="nxl-alt" href="/recuperar" hidden style="display:none">Esqueci minha senha</a>'}
            <button id="nxExecAuthSubmit" type="button" class="nxl-go">${isRegister ? "Criar Minha Conta" : "ENTRAR NA NEXORA.AI"}</button>
            <button type="button" class="nxl-alt" onclick="window.NexoraSaas.openAuthModal('${isRegister ? "login" : "register"}', true)">${isRegister ? "Já tenho conta" : "Criar minha conta"}</button>
          </div>
        </section>
      </div>
    `);
    if (!isRegister) {
      const recovery = document.getElementById("nxRecoveryLink");
      paintRecoveryLink();
      void fetchPublicConfig().then(cfg => {
        if (recovery?.isConnected && cfg?.passwordRecoveryEnabled === true) {
          recovery.hidden = false;
          recovery.style.removeProperty("display");
          paintRecoveryLink();
        }
      }).catch(() => {});
    }
    const ov = document.getElementById("nxExecOverlay");
    ov.classList.add("nx-auth-full");
    setTimeout(() => { try { if (ov.classList.contains("open") && ov.classList.contains("nx-auth-full")) sessionStorage.setItem("nxLoginOpen", mode); } catch (_) {} }, 700); // aberto de verdade (não barrado) => sobrevive ao atualizar
    const eye = document.getElementById("nxExecPassEye"), pw = document.getElementById("nxExecPass");
    if (eye && pw) eye.onclick = () => { const show = pw.type === "password"; pw.type = show ? "text" : "password"; eye.setAttribute("aria-pressed", show ? "true" : "false"); eye.classList.toggle("on", show); };
    ["nxExecEmail", "nxExecPass", "nxExecName"].forEach((id) => { const el = document.getElementById(id); if (el) el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); document.getElementById("nxExecAuthSubmit").click(); } }); });
    if (!ov.__nxlBound) {
      ov.__nxlBound = 1;
      let raf = 0, mx = 0, my = 0;
      ov.addEventListener("mousemove", (e) => {
        if (!ov.classList.contains("nx-auth-full") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        mx = e.clientX; my = e.clientY;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const x = mx / innerWidth - 0.5, y = my / innerHeight - 0.5;
          ov.style.setProperty("--px", (x * -26).toFixed(1) + "px"); ov.style.setProperty("--py", (y * -16).toFixed(1) + "px");
          ov.style.setProperty("--rx", (y * -7).toFixed(2) + "deg"); ov.style.setProperty("--ry", (x * 9).toFixed(2) + "deg");
          const g = ov.querySelector(".nxl-glass"); if (g) { const r = g.getBoundingClientRect(); g.style.setProperty("--gx", (((mx - r.left) / r.width) * 100).toFixed(1) + "%"); g.style.setProperty("--gy", (((my - r.top) / r.height) * 100).toFixed(1) + "%"); }
        });
      }, { passive: true });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ov.classList.contains("open") && ov.classList.contains("nx-auth-full")) closeModal(); });
    }
    setTimeout(() => { const em = document.getElementById("nxExecEmail"); if (em && !em.value) { try { em.focus({ preventScroll: true }); } catch (_) {} } }, 60);

    document.getElementById("nxExecAuthSubmit").onclick = async () => {
      const fb = document.getElementById("nxExecAuthFb");
      const email = (document.getElementById("nxExecEmail")?.value || "").trim();
      const password = document.getElementById("nxExecPass")?.value || "";
      const fullName = (document.getElementById("nxExecName")?.value || "").trim();

      if (!email || !password) {
        fb.innerHTML = `<div class="nx-alert-err">Preencha seu e-mail e sua senha.</div>`;
        return;
      }

      if (isRegister && ([...password].length < 12 || new TextEncoder().encode(password).length > 72)) {
        fb.innerHTML = `<div class="nx-alert-err">Use pelo menos 12 caracteres e no máximo 72 bytes na nova senha.</div>`;
        return;
      }

      fb.innerHTML = `<div class="nx-alert-ok">Autenticando com segurança...</div>`;
      try {
        const sb = await initSupabaseClient();
        if (!sb) {
          fb.innerHTML = `<div class="nx-alert-err">Servidor de acesso indisponível no momento.</div>`;
          return;
        }
        const authResp = isRegister
          ? await sb.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
          : await sb.auth.signInWithPassword({ email, password });

        if (authResp.error) {
          fb.innerHTML = `<div class="nx-alert-err">${escapeHtml(authResp.error.message)}</div>`;
          return;
        }
        if (logoutInProgress || boundaryReload) return;
        state.session = authResp.data.session;
        if (observeMediaSession(state.session)) { reloadForAccountBoundary(!state.session); return; }
        if (isRegister && !state.session) {
          fb.textContent = "Confira seu e-mail para confirmar a conta antes de entrar.";
          return;
        }
        if (!await refreshProfileFromServer()) {
          fb.textContent = "Não foi possível confirmar sua sessão. Tente entrar novamente.";
          return;
        }
        closeModal();
        // Explicit login opens the presentation; the Studio entry remains a separate gesture.
        try { sessionStorage.removeItem("nxStudioEntered"); } catch (_) {}
        const presentation = document.querySelector("#nxExecBtnPresentation") || [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Apresentação");
        if (presentation) presentation.click();
      } catch (err) {
        fb.innerHTML = `<div class="nx-alert-err">${escapeHtml(err?.message || "Erro ao acessar conta.")}</div>`;
      }
    };
  }

  // Remove o token persistido do Supabase deste navegador (sb-*-auth-token): sem ele, atualizar a página não reautentica
  function purgeStoredSession() {
    try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (/^sb-.+-auth-token(-code-verifier)?$/.test(k || "")) localStorage.removeItem(k); } } catch (_) {}
    try { sessionStorage.removeItem("nxStudioEntered"); } catch (_) {}
  }

  async function handleLogout() {
    if (logoutInProgress || boundaryReload) return;
    logoutInProgress = true;
    state.session = null;
    observeMediaSession(null);
    clearProfile();
    renderTopBar();
    try {
      const sb = state.sb || (await initSupabaseClient());
      if (sb) await sb.auth.signOut({scope:"local"});
    } catch (_) {}
    purgeStoredSession();
    reloadForAccountBoundary(true);
  }

  async function openPlansModal() {
    openModal(`
      <div class="nx-modal-header">
        <h3 class="nx-modal-title">Planos e Recarga de Créditos</h3>
        <button type="button" class="nx-nav-btn" onclick="window.NexoraSaas.closeModal()">Fechar</button>
      </div>
      <p id="nxExecCheckoutFb" role="status">Consultando valores disponíveis...</p>
      <div id="nxCheckoutPlans"></div>
    `);
    const fb = document.getElementById("nxExecCheckoutFb"), box = document.getElementById("nxCheckoutPlans");
    try {
      const response = await fetch("/api/checkout",{method:"GET",cache:"no-store"});
      const data = await response.json();
      if (!response.ok || !data.available || !Array.isArray(data.plans) || !data.plans.length) {
        fb.textContent = "Recargas em homologação. Nenhuma cobrança disponível no momento.";
        return;
      }
      const plans = data.plans.filter(p => ["brl","usd","eur"].includes(p.currency) && Number.isSafeInteger(p.amountCents) && p.amountCents > 0);
      const currencies = [...new Set(plans.map(p => p.currency))];
      if (!currencies.length) { fb.textContent = "Nenhum plano disponível."; return; }
      fb.textContent = "Escolha a moeda e o pacote. Os meios de pagamento disponíveis aparecem na Stripe.";
      const select = document.createElement("select");
      select.className = "nx-input-luxury";
      select.setAttribute("aria-label","Moeda de cobrança");
      const labels = {brl:"Brasil — BRL",usd:"Estados Unidos — USD",eur:"Europa — EUR"};
      for (const currency of currencies) {
        const o = document.createElement("option"); o.value=currency; o.textContent=labels[currency]; select.append(o);
      }
      const list = document.createElement("div");
      box.append(select,list);
      const render = () => {
        list.replaceChildren();
        for (const p of plans.filter(p=>p.currency===select.value)) {
          const row=document.createElement("div"); row.className="nx-plan-option";
          const info=document.createElement("strong");info.textContent=p.name+" — "+p.credits+" créditos";
          const right=document.createElement("div");right.className="nx-plan-right";
          const price=document.createElement("strong");price.style.color="#fde68a";
          price.textContent=new Intl.NumberFormat(p.currency==="brl"?"pt-BR":p.currency==="eur"?"pt-PT":"en-US",{style:"currency",currency:p.currency.toUpperCase()}).format(p.amountCents/100);
          const buy=document.createElement("button");buy.type="button";buy.className="nx-buy-btn";buy.textContent="Comprar agora";
          buy.addEventListener("click",()=>startCheckout(p.id,buy,p.currency));
          right.append(price,buy);row.append(info,right);list.append(row);
        }
      };
      select.addEventListener("change",render);render();
    } catch (_) { fb.textContent = "Não foi possível consultar os planos. Nenhuma cobrança iniciada."; }
  }

  async function openLedgerModal() {
    if (!state.session) {
      openAuthModal("login");
      return;
    }
    await refreshProfileFromServer();
    const items = state.ledger.length
      ? state.ledger
          .map((item) => {
            const d = Number(item.delta || 0);
            const sign = d > 0 ? `+${d}` : `${d}`;
            const col = d >= 0 ? "#6ee7b7" : "#fca5a5";
            return `
              <div class="nx-plan-option">
                <div>
                  <strong style="color:#f8fafc;">${escapeHtml(item.description || item.task || "Movimentação")}</strong><br/>
                  <span style="font-size:12px;color:#94a3b8;">Saldo após: ${escapeHtml(item.balance_after ?? "--")} créditos</span>
                </div>
                <strong style="font-size:14px;color:${col};">${sign}</strong>
              </div>
            `;
          })
          .join("")
      : `<p class="nx-modal-subtitle">Nenhuma movimentação registrada ainda.</p>`;

    openModal(`
      <div class="nx-modal-header">
        <h3 class="nx-modal-title">Extrato de Créditos</h3>
        <button type="button" class="nx-nav-btn" onclick="window.NexoraSaas.closeModal()">Fechar</button>
      </div>
      <p class="nx-modal-subtitle">Saldo atual: <strong style="color:#fde68a;">${state.credits ?? 0} créditos</strong></p>
      <div style="max-height:55vh;overflow-y:auto;">${items}</div>
    `);
  }

  async function openAdminModal() {
    if (!state.session || !state.isAdmin) return;
    const profile = await refreshProfileFromServer();
    if (!profile?.user?.is_admin || !state.session || !state.isAdmin) return;
    const opts = state.adminUsers
      .map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.email)} — ${escapeHtml(u.credits ?? 0)} créditos (${escapeHtml(u.plan_name || "Plano")})</option>`)
      .join("");

    openModal(`
      <div class="nx-modal-header">
        <h3 class="nx-modal-title">Painel Administrativo</h3>
        <button type="button" class="nx-nav-btn" onclick="window.NexoraSaas.closeModal()">Fechar</button>
      </div>
      <p class="nx-modal-subtitle">Adicione ou ajuste créditos de qualquer cliente instantaneamente.</p>
      <div id="nxExecAdminFb"></div>
      <select id="nxExecAdminUser" class="nx-input-luxury">${opts}</select>
      <input id="nxExecAdminAmt" type="number" class="nx-input-luxury" value="60" placeholder="Quantidade de créditos" />
      <input id="nxExecAdminPlan" type="text" class="nx-input-luxury" placeholder="Nome do plano (ex: Plano Criador Pro)" />
      <button id="nxExecAdminSave" type="button" class="nx-nav-btn nx-nav-btn-primary" style="width:100%;padding:12px;">
        Aplicar Créditos Agora
      </button>
    `);

    const save = document.getElementById("nxExecAdminSave");
    const fields = ["nxExecAdminUser", "nxExecAdminAmt", "nxExecAdminPlan"].map(id => document.getElementById(id));
    const fb = document.getElementById("nxExecAdminFb");
    let pending = null, busy = false;
    // Preserve unresolved operation across modal reopen/reload. No credentials are stored.
    const storageKey = "nxAdminCreditPending:" + state.user.id;
    try {
      pending = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      if (pending) {
        fields[0].value = pending.targetUserId;
        fields[1].value = pending.amount;
        fields[2].value = pending.planName;
        fb.textContent = "Ajuste anterior não confirmado. Reenvie os mesmos dados para consultar sem duplicar.";
      }
    } catch (_) {}
    const lockFields = value => fields.forEach(f => { f.disabled = value; });
    if (pending) lockFields(true);
    save.onclick = async () => {
      if (busy || !state.session?.access_token || !state.isAdmin) return;
      const targetUserId = fields[0].value;
      const amount = Number(fields[1].value);
      const planName = fields[2].value.trim();
      if (!targetUserId || !Number.isSafeInteger(amount) || !amount || Math.abs(amount) > 2147483647 || planName.length > 120) {
        fb.textContent = "Selecione o cliente e informe uma quantidade inteira válida.";
        return;
      }
      if (!pending) {
        pending = { targetUserId, amount, planName, description: "Liberação pelo Painel Administrativo", requestId: crypto.randomUUID() };
        try { sessionStorage.setItem(storageKey, JSON.stringify(pending)); }
        catch (_) { pending = null; fb.textContent = "Armazenamento indisponível. Ajuste não enviado."; return; }
      }
      busy = true; save.disabled = true; lockFields(true);
      fb.textContent = "Atualizando saldo...";
      try {
        const res = await fetch("/api/me", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${state.session.access_token}` },
          body: JSON.stringify(pending),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok === true && Number.isInteger(data.newBalance)) {
          sessionStorage.removeItem(storageKey); pending = null;
          fields[1].value = "";
          fb.textContent = "Ajuste confirmado. Saldo registrado: " + data.newBalance + " créditos.";
          await refreshProfileFromServer().catch(() => {});
        } else if ([400,403,404,409,413].includes(res.status) && typeof data.error === "string") {
          // A definitive rejection means no new mutation occurred. Conflicts require inspection.
          if (res.status !== 409 || !data.error.includes("Identificação")) {
            sessionStorage.removeItem(storageKey); pending = null;
          }
          fb.textContent = data.error;
        } else {
          fb.textContent = "Ajuste ainda não confirmado. Clique novamente sem alterar os dados.";
        }
      } catch (_) {
        fb.textContent = "Ajuste ainda não confirmado. Clique novamente sem alterar os dados.";
      } finally {
        busy = false; save.disabled = false; lockFields(Boolean(pending));
      }
    };
  }

  function installFetchInterceptor() {
    if (window.__nxExecFetchWrapped) return;
    window.__nxExecFetchWrapped = true;
    const origFetch = window.fetch.bind(window);

    window.fetch = async function (input, init = {}) {
      let target;
      try { target = new URL(typeof input === "string" || input instanceof URL ? input : input?.url, window.location.href); } catch (_) {}
      const sameOrigin = target?.origin === window.location.origin;
      const isGen = sameOrigin && target.pathname === "/api/generate";
      const isMe = sameOrigin && target.pathname === "/api/me";
      const isCheckout = sameOrigin && target.pathname === "/api/checkout";

      if ((isGen || isMe || isCheckout) && state.session?.access_token) {
        const headers = new Headers(init.headers ?? (input instanceof Request ? input.headers : undefined));
        if (!headers.has("Authorization")) headers.set("Authorization", `Bearer ${state.session.access_token}`);
        init = { ...init, headers };
      }

      const resp = await origFetch(input, init);
      if (isGen) {
        resp.clone().json().then((payload) => {
          if (payload && typeof payload.credits === "number") {
            state.credits = payload.credits;
            renderTopBar();
          }
          if (resp.status === 401) openAuthModal("login");
          // Modal "Planos e Recarga de Créditos" NUNCA abre automaticamente — apenas quando o usuário clicar em #nxExecBtnPlans!
        }).catch(() => {});
      }
      return resp;
    };
  }

  async function boot() {
    ensureUi();
    renderTopBar();
    installFetchInterceptor();
    try {
      const sb = await initSupabaseClient();
      if (sb) {
        const { data } = await sb.auth.getSession();
        if (data?.session) {
          state.session = data.session;
          observeMediaSession(state.session);
          await refreshProfileFromServer();
        }
        sb.auth.onAuthStateChange((_evt, newSess) => {
          if (logoutInProgress || boundaryReload) return;
          state.session = newSess || null;
          const reload = observeMediaSession(state.session);
          if (reload) {
            clearProfile();
            if (!state.session && _evt === "SIGNED_OUT") purgeStoredSession();
            renderTopBar();
            reloadForAccountBoundary(!state.session);
            return;
          }
          if (state.session) setTimeout(() => { void refreshProfileFromServer().catch(() => {}); }, 0);
          else {
            if (_evt === "SIGNED_OUT") purgeStoredSession();
            clearProfile();
            renderTopBar();
          }
        });
      }
    } catch (_) {}
    handlePaymentReturnBanner();
    state.ready = true;
    try { // atualizar com o login aberto preserva a tela de login (somente deslogado)
      const m = sessionStorage.getItem("nxLoginOpen");
      if ((m === "login" || m === "register") && !state.session) { ensureUi(); document.getElementById("nxExecOverlay").setAttribute("data-nx-keep", "1"); openAuthModal(m); }
      else if (state.session) sessionStorage.removeItem("nxLoginOpen");
    } catch (_) {}
  }

  window.NexoraSaas = {
    openAuthModal,
    openPlansModal,
    openLedgerModal,
    openAdminModal,
    closeModal,
    refreshProfileFromServer,
    getMediaOwner, getMediaToken,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
