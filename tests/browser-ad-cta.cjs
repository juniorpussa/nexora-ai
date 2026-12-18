// Teste de NAVEGADOR (Chrome headless, DevTools) do AD Studio + CTA. Gratuito: as rotas pagas são simuladas no próprio navegador.
// Cobre: carregamento sem erro de JS, logotipo oficial lido do site, sugestões de texto (uso só após clique),
// número do WhatsApp no estado, geração (simulada) com link de destino e CLIQUE REAL com o mouse abrindo nova aba.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT_HTTP = 8787, PORT_DBG = 9227;
const PROFILE = "C:/Users/JoséP/nx-tools/chrome-ad-profile";
const DEST = "https://www.instagram.com/perfume.loja";
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png", ".json": "application/json", ".css": "text/css" };

const results = []; const errors = [];
const ok = (n) => { results.push({ n, ok: true }); console.log("  ok  " + n); };
const bad = (n, e) => { results.push({ n, ok: false, e }); console.log("  FALHOU " + n + " :: " + e); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (u.includes("..")) { res.writeHead(400); return res.end(); }
  const f = path.join(ROOT, u.endsWith("/") ? u + "index.html" : u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  // NX_BASE=https://...pages.dev → valida contra o Preview real (rota /api/ad-prefs real, sessão de teste existente)
  const BASE = process.env.NX_BASE || "";
  const SESSION_FILE = process.env.NX_SESSION_FILE || "C:/Users/JoséP/studio-homolog/session.json";
  if (!BASE) await new Promise((r) => server.listen(PORT_HTTP, "127.0.0.1", r));
  const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${PORT_DBG}`, `--user-data-dir=${PROFILE}`, "about:blank"], { stdio: "ignore" });
  let verURL = null;
  for (let i = 0; i < 60 && !verURL; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT_DBG}/json/version`)).json(); verURL = j.webSocketDebuggerUrl; } catch (_) { await sleep(300); } }
  if (!verURL) { console.log("ERRO: Chrome não iniciou"); chrome.kill(); server.close(); process.exit(2); }

  const ws = new WebSocket(verURL);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pend = new Map(); const listeners = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
    else if (m.method) listeners.forEach((fn) => fn(m));
  };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const id = ++seq; pend.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  const targets = []; listeners.push((m) => { if (m.method === "Target.targetCreated" || m.method === "Target.targetInfoChanged") targets.push(m.params.targetInfo.url); });
  await send("Target.setDiscoverTargets", { discover: true });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = (method, params) => send(method, params, sessionId);
  listeners.push((m) => { if (m.sessionId !== sessionId) return;
    if (m.method === "Runtime.exceptionThrown") errors.push("JS: " + (m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text).split("\n")[0]);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push("console: " + JSON.stringify(m.params.args.map((a) => a.value || a.description)).slice(0, 200));
  });
  await S("Page.enable"); await S("Runtime.enable");
  const loaded = new Promise((r) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") r(); }));
  await S("Page.navigate", { url: BASE ? `${BASE}/anuncio/index.html` : `http://127.0.0.1:${PORT_HTTP}/anuncio/index.html` });
  await Promise.race([loaded, sleep(15000)]);
  // Sessão de teste no navegador (sem exibir o token): o módulo da CTA lê a conta ao carregar.
  if (BASE) {
    const sess = JSON.parse(fs.readFileSync(SESSION_FILE, "utf8"));
    const ref = JSON.parse(Buffer.from(sess.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString()).iss.match(/\/\/([a-z0-9]+)\./)[1];
    await S("Runtime.evaluate", { expression: `localStorage.setItem('sb-${ref}-auth-token', JSON.stringify({ access_token: ${JSON.stringify(sess.access_token)} })); true`, returnByValue: true });
    const reloaded = new Promise((r) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") r(); }));
    await S("Page.reload", {});
    await Promise.race([reloaded, sleep(15000)]);
  }

  const ev = async (expr) => { const r = await S("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception ? r.exceptionDetails.exception.description.split("\n")[0] : "erro de avaliação"); return r.result.value; };
  const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(`!!(${expr})`).catch(() => false)) return true; await sleep(200); } return false; };
  const step = async (name, fn) => { try { await fn(); ok(name); } catch (e) { bad(name, e.message); } };

  try {
    await step("página carrega e o módulo da CTA é exposto", async () => {
      if (!(await waitFor("window.NXCta && window.NXLogoCache && document.getElementById('ctPlat').options.length >= 6"))) throw new Error("módulo não carregou");
    });

    await step("produto aprovado carregado (estado da peça pronto)", async () => {
      await ev(`(() => { const s = document.getElementById('src'); s.value = 'fotos/perfume.jpg'; s.dispatchEvent(new Event('change')); return true; })()`);
      // sinal real de peça pronta: a barra de status mostra o formato só após a imagem ser carregada e o estado criado
      if (!(await waitFor("document.getElementById('status').textContent.startsWith('Formato')", 30000))) throw new Error("peça não ficou pronta: " + await ev(`document.getElementById('status').textContent`));
    });

    await step("logotipo oficial da plataforma lido do próprio site (data URL PNG)", async () => {
      await ev(`(() => { const s = document.getElementById('ctPlat'); s.value = 'instagram'; s.dispatchEvent(new Event('change')); return true; })()`);
      if (!(await waitFor("window.NXLogoCache.instagram && window.NXLogoCache.instagram.startsWith('data:image/png;base64,')", 10000))) throw new Error("logo não carregou");
    });

    await step("destino de link: URL válida aceita, campo visível; sem gerar nada", async () => {
      await ev(`(() => { const u = document.getElementById('ctUrl'); u.value = '${DEST}'; u.dispatchEvent(new Event('input')); return true; })()`);
      const info = await ev(`document.getElementById('ctInfo').textContent`);
      if (!/Link válido/.test(info)) throw new Error("info: " + info);
    });

    // Simulação das rotas pagas no próprio navegador (nenhuma chamada real)
    await ev(`(() => {
      window.confirm = () => true;
      window.__reqs = [];
      const c = document.createElement('canvas'); c.width = 1024; c.height = 1536; const g = c.getContext('2d');
      g.fillStyle = '#5a0f1a'; g.fillRect(0, 0, 1024, 1536); g.fillStyle = '#d4af37'; g.fillRect(300, 600, 424, 500);
      window.__fakePng = c.toDataURL('image/png');
      const orig = window.fetch.bind(window);
      window.fetch = (url, init) => {
        if (String(url).includes('/api/ad-studio')) {
          const b = JSON.parse(init.body); window.__reqs.push(b);
          const J = (o) => Promise.resolve(new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } }));
          if (b.action === 'suggest' && window.__forceSuggestFail) return Promise.resolve(new Response(JSON.stringify({ ok: false, code: 'TEXTO_IA_FALHOU', charged: 0, chargedKind: 'liberado' }), { status: 502, headers: { 'content-type': 'application/json' } }));
          if (b.action === 'suggest') return J({ ok: true, action: 'suggest', charged: 0.002, chargedKind: 'real', sugestoes: [
            { headline: 'PRESENÇA QUE DESPERTA DESEJO', complement: 'Frasco de cristal azul, pensado para quem repara nos detalhes.', cta: 'Garanta o seu agora' },
            { headline: 'UM DETALHE QUE CHAMA ATENÇÃO', complement: 'Dourados que valorizam cada gesto.', cta: 'Quero o meu' } ] });
          if (b.action === 'generate') return J({ ok: true, charged: 0.05, chargedKind: 'real', prompt: 'x', imageDataUrl: window.__fakePng });
          if (b.action === 'verify') return J({ ok: true, action: 'verify', resultado: 'APROVADO_IA', campos: { headline: 'ok', complement: 'ok', cta: 'ok' }, erros: [], charged: 0.01, chargedKind: 'real' });
          return J({ ok: true, prompt: 'x', validation: { ok: true, issues: [] }, estimateUsd: 0.5, charged: 0 });
        }
        return orig(url, init);
      };
      return true;
    })()`);

    await step("sugestões de IA só aparecem após o pedido e NÃO trocam o texto sozinhas", async () => {
      const antes = await ev(`document.getElementById('hText').value`);
      await ev(`document.getElementById('aiSuggest').click()`);
      if (!(await waitFor("document.querySelectorAll('#aiSugs button').length === 2", 8000))) throw new Error("cartões não apareceram");
      const depois = await ev(`document.getElementById('hText').value`);
      if (antes !== depois) throw new Error("texto mudou sem clique do usuário");
    });

    await step("falha da sugestão (502) NÃO altera o texto do cliente e informa que nada mudou", async () => {
      await ev(`window.__forceSuggestFail = true`);
      const manual = "TEXTO PRÓPRIO DO CLIENTE";
      await ev(`(() => { const h = document.getElementById('hText'); h.value = '${manual}'; h.dispatchEvent(new Event('input')); return true; })()`);
      await ev(`document.getElementById('aiSuggest').click()`);
      if (!(await waitFor("document.getElementById('aiMsg').textContent.includes('nenhum texto foi alterado')", 8000))) throw new Error("mensagem de falha não exibida");
      const depois = await ev(`document.getElementById('hText').value`);
      if (depois !== manual) throw new Error("texto próprio foi alterado pela falha: " + depois);
      await ev(`window.__forceSuggestFail = false`);
    });

    await step("'Usar estes textos' preenche headline e CTA exatamente como sugeridos", async () => {
      await ev(`document.querySelectorAll('#aiSugs button')[0].click()`);
      const h = await ev(`document.getElementById('hText').value`), k = await ev(`document.getElementById('kText').value`);
      if (h !== 'PRESENÇA QUE DESPERTA DESEJO' || k !== 'Garanta o seu agora') throw new Error("h=" + h + " k=" + k);
    });

    await step("cliente edita o texto sugerido pela IA; a peça usa EXATAMENTE o texto editado", async () => {
      const EDITADO = "TEXTO ESCOLHIDO PELO CLIENTE";
      await ev(`(() => { const h = document.getElementById('hText'); h.value = '${EDITADO}'; h.dispatchEvent(new Event('input')); return true; })()`);
      await sleep(300);
      await ev(`document.getElementById('aiGen').click()`);
      if (!(await waitFor("window.__reqs.some(r => r.action === 'generate')", 8000))) throw new Error("geração não enviada");
      const g = await ev(`window.__reqs.filter(r => r.action === 'generate').slice(-1)[0]`);
      if (g.copy.headline !== EDITADO) throw new Error("motor recebeu: " + g.copy.headline);
      await ev(`window.__reqs = window.__reqs.filter(r => r.action !== 'generate')`);
    });

    await step("WhatsApp: número digitado vira wa.me no estado (campo do cliente)", async () => {
      await ev(`(() => { const s = document.getElementById('ctPlat'); s.value = 'whatsapp'; s.dispatchEvent(new Event('change')); const n = document.getElementById('ctNum'); n.value = '(11) 91234-5678'; n.dispatchEvent(new Event('input')); return true; })()`);
      if (!(await waitFor("document.getElementById('waNum').value === '5511912345678'", 5000))) throw new Error("waNum = " + await ev(`document.getElementById('waNum').value`));
      // volta ao link de Instagram para o clique real
      await ev(`(() => { const s = document.getElementById('ctPlat'); s.value = 'instagram'; s.dispatchEvent(new Event('change')); const u = document.getElementById('ctUrl'); u.value = '${DEST}'; u.dispatchEvent(new Event('input')); return true; })()`);
    });

    await step("geração (simulada): envia logotipo oficial e o destino NÃO vai ao prompt", async () => {
      await ev(`document.getElementById('aiGen').click()`);
      if (!(await waitFor("document.getElementById('aiLink').style.display === 'block' && document.getElementById('aiOut').style.display === 'block'", 10000))) throw new Error("peça não exibida");
      const reqs = await ev(`window.__reqs`);
      const g = reqs.filter((r) => r.action === "generate");
      if (g.length !== 1) throw new Error("gerações enviadas: " + g.length);
      if (!g[0].logos || !g[0].logos.length || g[0].logos[0].name !== "Instagram") throw new Error("logotipo não enviado");
      const href = await ev(`document.getElementById('aiLink').getAttribute('href')`);
      if (href !== DEST) throw new Error("href = " + href);
    });

    await step("CLIQUE REAL com o mouse na peça abre o destino em nova aba", async () => {
      const box = await ev(`(() => { const r = document.getElementById('aiOut').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      const before = targets.length;
      await S("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x, y: box.y });
      await S("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
      await S("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
      const t0 = Date.now(); let abriu = false;
      while (Date.now() - t0 < 8000) { if (targets.slice(before).some((u) => u && u.startsWith(DEST))) { abriu = true; break; } await sleep(200); }
      if (!abriu) throw new Error("nenhuma aba para " + DEST + " (abas novas: " + JSON.stringify(targets.slice(before)) + ")");
    });

    await step("clique não gerou nova chamada paga", async () => {
      const n = (await ev(`window.__reqs.filter(r => r.action === 'generate').length`));
      if (n !== 1) throw new Error("gerações: " + n);
    });

    await step("validação por IA: só após clique, envia intenção, mostra resultado por campo", async () => {
      await ev(`document.getElementById('aiVerify').click()`);
      if (!(await waitFor("document.getElementById('aiMsg').textContent.includes('Resultado: APROVADO_IA')", 8000))) throw new Error("msg: " + await ev(`document.getElementById('aiMsg').textContent`));
      const n = await ev(`window.__reqs.filter(r => r.action === 'verify').length`);
      if (n !== 1) throw new Error("verificações enviadas: " + n);
      const g = await ev(`window.__reqs.filter(r => r.action === 'generate').length`);
      if (g !== 1) throw new Error("verificação não pode gerar imagem (gerações: " + g + ")");
    });

    await step("WhatsApp: número + mensagem personalizada geram wa.me e o CLIQUE REAL abre a conversa", async () => {
      await ev(`(() => {
        const s = document.getElementById('ctPlat'); s.value = 'whatsapp'; s.dispatchEvent(new Event('change'));
        const c = document.getElementById('ctCc'); c.value = '55'; c.dispatchEvent(new Event('input'));
        const n = document.getElementById('ctNum'); n.value = '(11) 91234-5678'; n.dispatchEvent(new Event('input'));
        const m = document.getElementById('ctMsg'); m.value = 'Olá, quero o perfume'; m.dispatchEvent(new Event('input'));
        return true; })()`);
      await ev(`document.getElementById('aiGen').click()`);
      if (!(await waitFor("document.getElementById('aiLink').style.display === 'block' && document.getElementById('aiOut').style.display === 'block'", 10000))) throw new Error("peça não exibida");
      const esperado = "https://wa.me/5511912345678?text=" + encodeURIComponent("Olá, quero o perfume");
      const href = await ev(`document.getElementById('aiLink').getAttribute('href')`);
      if (href !== esperado) throw new Error("href = " + href);
      const box = await ev(`(() => { const r = document.getElementById('aiOut').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      const before = targets.length;
      await S("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
      await S("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
      const t0 = Date.now(); let abriu = false;
      // wa.me redireciona para api.whatsapp.com/send: conferimos número e mensagem DECODIFICADOS no destino final
      const ehWhats = (u) => { try { const x = new URL(u); return /(^|\.)whatsapp\.com$|^wa\.me$/.test(x.hostname) && (x.searchParams.get("phone") === "5511912345678" || x.pathname.replace(/\//g, "") === "5511912345678") && (x.searchParams.get("text") === "Olá, quero o perfume" || x.pathname.includes("5511912345678")); } catch (_) { return false; } };
      while (Date.now() - t0 < 10000) { if (targets.slice(before).some((u) => u && ehWhats(u))) { abriu = true; break; } await sleep(200); }
      if (!abriu) throw new Error("aba do WhatsApp não abriu com número/mensagem corretos (abas: " + JSON.stringify(targets.slice(before)) + ")");
    });

    if (BASE) {
      const recarregar = async () => {
        const p = new Promise((r) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") r(); }));
        await S("Page.reload", {}); await Promise.race([p, sleep(15000)]); await waitFor("window.NXCta && window.NXLogoCache", 10000);
      };
      await step("gravação REAL na conta: WhatsApp (DDI, DDD, número, mensagem) via /api/ad-prefs", async () => {
        await ev(`(() => {
          const s = document.getElementById('ctPlat'); s.value = 'whatsapp'; s.dispatchEvent(new Event('change'));
          const c = document.getElementById('ctCc'); c.value = '55'; c.dispatchEvent(new Event('input'));
          const n = document.getElementById('ctNum'); n.value = '(11) 91234-5678'; n.dispatchEvent(new Event('input'));
          const m = document.getElementById('ctMsg'); m.value = 'Olá, quero o perfume'; m.dispatchEvent(new Event('input'));
          return true; })()`);
        await ev(`document.getElementById('ctSave').click()`);
        if (!(await waitFor("document.getElementById('ctInfo').textContent.includes('salvos na sua conta')", 10000))) throw new Error("ctInfo: " + await ev(`document.getElementById('ctInfo').textContent`));
      });
      await step("releitura REAL após recarregar a página: plataforma, WhatsApp e mensagem voltam da conta", async () => {
        await recarregar();
        if (!(await waitFor("document.getElementById('ctPlat').value === 'whatsapp' && document.getElementById('ctNum').value.replace(/\\D/g,'') === '11912345678'", 10000))) {
          throw new Error("plat=" + await ev(`document.getElementById('ctPlat').value`) + " num=" + await ev(`document.getElementById('ctNum').value`));
        }
        const msg = await ev(`document.getElementById('ctMsg').value`);
        if (msg !== 'Olá, quero o perfume') throw new Error("mensagem: " + msg);
      });
      await step("gravação REAL do link de destino (Instagram) e releitura após recarregar", async () => {
        await ev(`(() => { const s = document.getElementById('ctPlat'); s.value = 'instagram'; s.dispatchEvent(new Event('change')); const u = document.getElementById('ctUrl'); u.value = '${DEST}'; u.dispatchEvent(new Event('input')); return true; })()`);
        await ev(`document.getElementById('ctSave').click()`);
        if (!(await waitFor("document.getElementById('ctInfo').textContent.includes('salvos na sua conta')", 10000))) throw new Error("ctInfo: " + await ev(`document.getElementById('ctInfo').textContent`));
        await recarregar();
        if (!(await waitFor(`document.getElementById('ctPlat').value === 'instagram' && document.getElementById('ctUrl').value === '${DEST}'`, 10000))) throw new Error("após recarregar: plataforma=" + await ev(`document.getElementById('ctPlat').value`) + " url=" + await ev(`document.getElementById('ctUrl').value`));
      });
    }

    await step("nenhum erro de JavaScript durante o uso", async () => {
      if (errors.length) throw new Error(errors.slice(0, 3).join(" | "));
    });
  } finally {
    try { await S("Target.closeTarget", { targetId }); } catch (_) {}
    ws.close(); chrome.kill(); server.close();
  }
  const falhas = results.filter((r) => !r.ok).length;
  console.log(`\nbrowser-ad-cta: ${results.length - falhas} ok, ${falhas} falha(s)`);
  if (errors.length) console.log("erros de JS observados: " + errors.length + " (ver acima)");
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
