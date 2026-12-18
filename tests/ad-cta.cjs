// Testes gratuitos do CTA inteligente (anuncio/cta-engine.js + controles de anuncio/index.html).
// Sem rede, sem chamadas pagas. A URL nunca pode chegar ao prompt do motor de imagem.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log("  ok  " + name); } catch (e) { fail++; console.log("  FALHOU " + name + " :: " + e.message); } }

const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  if (String(url).includes("/auth/v1/user")) return new Response(JSON.stringify({ id: "11111111-2222-3333-4444-555555555555" }), { status: 200 });
  return new Response("", { status: 599 });
};

const memStorage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m }; };

(async () => {
  const C = await import(pathToFileURL(path.join(ROOT, "anuncio", "cta-engine.js")).href);
  const H = await import(pathToFileURL(path.join(ROOT, "functions", "api", "ad-studio.js")).href);
  const html = fs.readFileSync(path.join(ROOT, "anuncio", "index.html"), "utf8");
  console.log("ad-cta (CTA inteligente, gratuito):");

  await t("WhatsApp: DDI padrão 55 + DDD + celular gera wa.me correto", () => {
    const w = C.buildWaUrl({ cc: "55", national: "(11) 91234-5678" });
    assert.ok(w.ok); assert.strictEqual(w.numero, "5511912345678");
    assert.strictEqual(w.url, "https://wa.me/5511912345678");
    assert.strictEqual(w.exibicao, "+55 (11) 91234-5678");
  });

  await t("WhatsApp: mensagem inicial é codificada e opcional (máx. 500)", () => {
    const w = C.buildWaUrl({ cc: "55", national: "1134567890", message: "Olá, quero o perfume & mais" });
    assert.strictEqual(w.url, "https://wa.me/551134567890?text=" + encodeURIComponent("Olá, quero o perfume & mais"));
    const longa = C.buildWaUrl({ cc: "55", national: "1134567890", message: "x".repeat(900) });
    assert.ok(longa.url.length < 700 + 40, "mensagem não limitada");
  });

  await t("WhatsApp: DDI editável (ex.: 351 Portugal) e número com +DDI digitado é aceito", () => {
    assert.strictEqual(C.buildWaUrl({ cc: "351", national: "912345678" }).ok, false, "celular PT com 9 dígitos deve ser recusado no formato BR");
    const w = C.buildWaUrl({ cc: "55", national: "+55 11 91234-5678" });
    assert.strictEqual(w.numero, "5511912345678");
  });

  await t("WhatsApp: números inválidos são recusados (curto, DDD zero, DDI com letras)", () => {
    assert.strictEqual(C.buildWaUrl({ cc: "55", national: "1123456" }).ok, false, "curto");
    assert.strictEqual(C.buildWaUrl({ cc: "55", national: "01191234567" }).ok, false, "DDD 01");
    assert.strictEqual(C.buildWaUrl({ cc: "", national: "11912345678" }).ok, false, "sem DDI");
    assert.strictEqual(C.buildWaUrl({ cc: "5555555", national: "11912345678" }).ok, false, "DDI longo");
  });

  await t("link: aceita https válido e completa esquema quando ausente", () => {
    assert.strictEqual(C.validateLink("https://www.instagram.com/loja", "instagram").url, "https://www.instagram.com/loja");
    assert.strictEqual(C.validateLink("instagram.com/loja", "instagram").url, "https://instagram.com/loja");
    assert.strictEqual(C.validateLink("https://site.com.br/p?x=1", "outra").aviso, null);
  });

  await t("link: recusa javascript:, data:, ftp:, credenciais, espaços, domínio inválido e vazio", () => {
    for (const ruim of ["javascript:alert(1)", "data:text/html,oi", "ftp://x.com", "https://user:senha@site.com", "https://ex ample.com", "https://localhost", "", "   "]) {
      assert.strictEqual(C.validateLink(ruim, "outra").ok, false, "aceitou: " + ruim);
    }
  });

  await t("link: domínio que não parece da plataforma gera AVISO (não bloqueia)", () => {
    const v = C.validateLink("https://site-qualquer.com/x", "instagram");
    assert.strictEqual(v.ok, true); assert.ok(v.aviso && /Instagram/.test(v.aviso));
  });

  await t("CTA com número só quando autorizado; sem autorização o texto aprovado é idêntico", () => {
    assert.strictEqual(C.ctaWithNumber("Garanta o seu agora", "+55 (11) 91234-5678", false).texto, "Garanta o seu agora");
    const c = C.ctaWithNumber("Chame no WhatsApp", "+55 (11) 91234-5678", true);
    assert.strictEqual(c.texto, "Chame no WhatsApp · +55 (11) 91234-5678");
    const longo = C.ctaWithNumber("Peça o seu agora pelo WhatsApp com desconto", "+55 (11) 91234-5678", true);
    assert.strictEqual(longo.ok, false); assert.strictEqual(longo.texto, "Peça o seu agora pelo WhatsApp com desconto", "não mantém o texto aprovado");
  });

  await t("metadados são separados da imagem: plataforma, texto, logotipo, contato e URL", () => {
    const m = C.buildCtaMeta({ platformId: "whatsapp", texto: "Chame no WhatsApp", contato: { numero: "5511912345678" }, url: "https://wa.me/5511912345678", modo: "whatsapp" });
    assert.strictEqual(m.plataforma, "whatsapp"); assert.strictEqual(m.logotipo, "/studio-assets/icons/whatsapp.png");
    assert.strictEqual(m.url, "https://wa.me/5511912345678"); assert.strictEqual(m.contato.numero, "5511912345678");
    assert.strictEqual(m.texto, "Chame no WhatsApp");
  });

  await t("logotipos reutilizados existem no projeto (studio-assets/icons)", () => {
    for (const p of C.PLATAFORMAS.filter((x) => x.logo)) {
      assert.ok(fs.existsSync(path.join(ROOT, p.logo.replace(/^\//, ""))), "ausente: " + p.logo);
    }
  });

  await t("preferências: salvam só dados válidos e recarregam sem credenciais", () => {
    const st = memStorage();
    const saved = C.savePrefs(st, { plataforma: "instagram", cc: "55", national: "11912345678", mensagem: "Oi", url: "https://instagram.com/loja", token: "sb-segredo", lixo: "x" });
    assert.deepStrictEqual(saved, { plataforma: "instagram", cc: "55", national: "11912345678", mensagem: "Oi", url: "https://instagram.com/loja" });
    const lido = C.loadPrefs(st);
    assert.deepStrictEqual(lido, saved);
    assert.ok(!st._m.get("nxCtaPrefs").includes("segredo"), "gravou credencial");
  });

  await t("preferências: link inválido não é salvo; JSON corrompido não quebra", () => {
    const st = memStorage();
    const saved = C.savePrefs(st, { plataforma: "tiktok_shop", url: "javascript:alert(1)" });
    assert.strictEqual(saved.url, undefined);
    st.setItem("nxCtaPrefs", "{nao-é-json");
    assert.deepStrictEqual(C.loadPrefs(st), {});
  });

  await t("motor de imagem NÃO recebe a URL nem o wa.me (plan do servidor)", async () => {
    const body = {
      action: "plan", fmt: "9:16", platform: "instagram", destination: "link",
      productName: "Perfume", benefits: ["Frasco de cristal azul"], niche: "perfume", highlights: ["cristal"],
      copy: { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Frasco de cristal azul, pensado para quem repara nos detalhes.", cta: "Garanta o seu agora" }
    };
    const res = await H.onRequestPost({ request: new Request("https://x.test/api/ad-studio", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer t" }, body: JSON.stringify(body) }), env: { AD_STUDIO_ENABLED: "1", SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "a" } });
    const j = await res.json();
    assert.strictEqual(res.status, 200);
    assert.ok(!/wa\.me|https?:\/\/|instagram\.com/i.test(j.prompt), "prompt contém URL");
  });

  await t("com número autorizado, só o TEXTO da CTA muda (número visível), URL continua fora do prompt", async () => {
    const cta = C.ctaWithNumber("Chame no WhatsApp", "+55 (11) 91234-5678", true).texto;
    const body = {
      action: "plan", fmt: "9:16", platform: "instagram", destination: "whatsapp", whatsapp: "5511912345678",
      productName: "Perfume", benefits: ["Frasco de cristal azul"], niche: "perfume", highlights: [],
      copy: { headline: "PRESENÇA QUE DESPERTA DESEJO", complement: "Frasco de cristal azul, pensado para quem repara nos detalhes.", cta }
    };
    const res = await H.onRequestPost({ request: new Request("https://x.test/api/ad-studio", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer t" }, body: JSON.stringify(body) }), env: { AD_STUDIO_ENABLED: "1", SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "a" } });
    const j = await res.json();
    assert.strictEqual(res.status, 200, JSON.stringify(j.validation && j.validation.issues));
    assert.ok(j.prompt.includes('"Chame no WhatsApp · +55 (11) 91234-5678"'));
    assert.ok(!/wa\.me/.test(j.prompt));
  });

  await t("áreas de destino não disparam rede nem geração (handlers da CTA)", () => {
    const i = html.indexOf("CTA inteligente (destino comercial)"), f = html.indexOf("Validação do texto renderizado por IA");
    assert.ok(i > 0 && f > i, "bloco CTA não localizado");
    const bloco = html.slice(i, f);
    // Único destino de rede permitido no bloco: a conta de preferências (/api/ad-prefs). Nunca geração (aiCall).
    assert.ok(!/aiCall/.test(bloco), "bloco da CTA chama geração/sugestão");
    assert.ok(!/fetch\((?!"\/api\/ad-prefs")/.test(bloco), "bloco da CTA chama rede além das preferências");
    assert.ok(bloco.includes('window.open(url, "_blank", "noopener")'), "teste de link deve abrir em nova aba");
  });

  await t("scripts inline e o módulo da CTA têm sintaxe válida", () => {
    const re = /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g; let m, n = 0;
    while ((m = re.exec(html))) { n++; const code = m[1].replace(/^\s*import\s+\*\s+as\s+\w+\s+from\s+"[^"]+";/m, ""); new vm.Script(code); }
    assert.ok(n >= 6, "scripts a menos: " + n);
  });

  globalThis.fetch = realFetch;
  console.log(`\nad-cta: ${pass} ok, ${fail} falha(s)`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { globalThis.fetch = realFetch; console.log("ERRO: " + (e.stack || e.message)); process.exit(1); });
