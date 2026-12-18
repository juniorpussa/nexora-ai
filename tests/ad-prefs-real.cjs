// Isolamento e persistência REAIS das preferências de CTA (projeto de STAGING). Cria 2 contas temporárias e as remove.
// Credenciais só por variável de ambiente (NX_HOMOLOG_*), nunca impressas. Não gera imagens, não usa IA paga.
//   NX_HOMOLOG_CONFIRM=staging node tests/ad-prefs-real.cjs
const crypto = require("crypto");

const SB = (process.env.NX_HOMOLOG_SUPABASE_URL || "").replace(/\/+$/, "");
const ANON = process.env.NX_HOMOLOG_ANON_KEY || "", SRK = process.env.NX_HOMOLOG_SERVICE_ROLE_KEY || "";
const PREVIEW = process.env.NX_PREVIEW || "https://v14-homologacao.nexora-ai-czd.pages.dev";
const die = (m) => { console.log("RECUSADO: " + m); process.exit(2); };
if (!SB || !ANON || !SRK) die("variáveis NX_HOMOLOG_* ausentes (valores não são exibidos)");
if (process.env.NX_HOMOLOG_CONFIRM !== "staging") die("defina NX_HOMOLOG_CONFIRM=staging");
if (!/^https:\/\/[a-z0-9]{10,40}\.supabase\.co$/.test(SB)) die("URL inválida");
if (process.env.NX_HOMOLOG_PROD_REF && SB.includes(process.env.NX_HOMOLOG_PROD_REF)) die("alvo é o projeto de produção");

const admin = (p, init = {}) => fetch(SB + p, { ...init, headers: { apikey: SRK, authorization: "Bearer " + SRK, "content-type": "application/json", ...(init.headers || {}) } });
const rest = (method, qs, token, body, prefer) => fetch(SB + "/rest/v1/nx_ad_cta_prefs" + qs, {
  method, headers: { apikey: ANON, authorization: "Bearer " + token, "content-type": "application/json", ...(prefer ? { Prefer: prefer } : {}) }, body: body ? JSON.stringify(body) : undefined
}).then(async (r) => ({ s: r.status, t: await r.text() }));
const api = (method, token, body) => fetch(PREVIEW + "/api/ad-prefs", {
  method, headers: { authorization: token ? "Bearer " + token : "", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined
}).then(async (r) => ({ s: r.status, j: await r.json().catch(() => ({})) }));

async function makeUser(tag) {
  const email = `nx-cta-${tag}-${Date.now()}@example.invalid`, password = crypto.randomBytes(18).toString("base64url");
  const r = await admin("/auth/v1/admin/users", { method: "POST", body: JSON.stringify({ email, password, email_confirm: true }) });
  if (!r.ok) throw new Error("criar conta temporária falhou (status " + r.status + ")");
  return { id: (await r.json()).id, email, password };
}
async function login(u) {
  const t = await fetch(SB + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: u.email, password: u.password }) });
  if (!t.ok) throw new Error("login falhou (status " + t.status + ")");
  return (await t.json()).access_token;
}

const results = [];
const check = (name, cond, detail = "") => { results.push({ name, ok: !!cond }); console.log((cond ? "  ok  " : "  FALHOU ") + name + (cond ? "" : " :: " + detail)); };

(async () => {
  console.log("ad-prefs-real (staging, contas temporárias):");
  const created = [];
  try {
    const A = await makeUser("a"); created.push(A);
    const B = await makeUser("b"); created.push(B);
    const tokA1 = await login(A), tokA2 = await login(A), tokB = await login(B); // A em dois dispositivos; B separado

    // 1. persistência entre sessões/dispositivos
    const g0 = await api("GET", tokA1);
    check("GET autenticado retorna 200 (conta nova, prefs vazias)", g0.s === 200 && JSON.stringify(g0.j.prefs) === "{}", JSON.stringify(g0));
    const p1 = await api("PUT", tokA1, { plataforma: "whatsapp", cc: "55", national: "(11) 91234-5678", mensagem: "Olá, quero o perfume" });
    check("PUT (dispositivo 1) 200", p1.s === 200, JSON.stringify(p1));
    const g1 = await api("GET", tokA2);
    check("GET no dispositivo 2 devolve o que o dispositivo 1 gravou", g1.s === 200 && g1.j.prefs.plataforma === "whatsapp" && g1.j.prefs.national === "11912345678" && g1.j.prefs.mensagem === "Olá, quero o perfume" && g1.j.prefs.cc === "55", JSON.stringify(g1));
    const p2 = await api("PUT", tokA2, { plataforma: "instagram", cc: "55", national: "(21) 98765-4321", url: "https://www.instagram.com/perfume.loja" });
    const g2 = await api("GET", tokA1);
    check("atualização no dispositivo 2 aparece no dispositivo 1", p2.s === 200 && g2.j.prefs.plataforma === "instagram" && g2.j.prefs.url === "https://www.instagram.com/perfume.loja", JSON.stringify(g2));

    // 2. segurança e isolamento
    const gb0 = await api("GET", tokB);
    check("cliente B não vê preferências do cliente A", gb0.s === 200 && JSON.stringify(gb0.j.prefs) === "{}", JSON.stringify(gb0));
    await api("PUT", tokB, { plataforma: "youtube", url: "https://youtube.com/@loja" });
    const ga1 = await api("GET", tokA1);
    check("gravação de B não altera a conta de A", ga1.j.prefs.plataforma === "instagram", JSON.stringify(ga1));
    await api("PUT", tokB, { user_id: A.id, plataforma: "tiktok_shop", url: "https://tiktok.com/@invasor" });
    const ga2 = await api("GET", tokA1);
    check("corpo com user_id de A (enviado por B) não sobrescreve A", ga2.j.prefs.plataforma === "instagram" && ga2.j.prefs.url === "https://www.instagram.com/perfume.loja", JSON.stringify(ga2));
    const gb1 = await api("GET", tokB);
    check("o corpo forjado foi gravado somente na conta de B", gb1.j.prefs.plataforma === "tiktok_shop" && gb1.j.prefs.url === "https://tiktok.com/@invasor", JSON.stringify(gb1));
    check("sem token: 401 na leitura e na gravação", (await api("GET", null)).s === 401 && (await api("PUT", null, {})).s === 401);
    check("token inválido: 401", (await api("GET", "x.y.z")).s === 401);

    // 3. acesso cruzado DIRETO ao banco com a chave do cliente B (RLS)
    const lerA = await rest("GET", `?user_id=eq.${A.id}&select=user_id,data`, tokB);
    check("RLS: B não consegue LER a linha de A (resultado vazio)", lerA.s === 200 && lerA.t === "[]", lerA.s + " " + lerA.t.slice(0, 120));
    const atualizaA = await rest("PATCH", `?user_id=eq.${A.id}`, tokB, { data: { plataforma: "youtube" } }, "return=representation");
    const ga3 = await api("GET", tokA1);
    check("RLS: B não consegue ALTERAR a linha de A", ga3.j.prefs.plataforma === "instagram", "PATCH " + atualizaA.s + " " + atualizaA.t.slice(0, 120));
    const apagaA = await rest("DELETE", `?user_id=eq.${A.id}`, tokB, null, "return=representation");
    const ga4 = await api("GET", tokA1);
    check("RLS: B não consegue APAGAR a linha de A", ga4.j.prefs.plataforma === "instagram", "DELETE " + apagaA.s + " " + apagaA.t.slice(0, 120));
    const insereComoA = await rest("POST", "", tokB, { user_id: A.id, data: { plataforma: "youtube" } });
    check("RLS: B não consegue INSERIR linha em nome de A", insereComoA.s >= 400, "POST " + insereComoA.s);
    const anonimo = await fetch(SB + "/rest/v1/nx_ad_cta_prefs?select=user_id", { headers: { apikey: ANON } });
    check("sem login (chave anônima): tabela inacessível", anonimo.status >= 400 || (await anonimo.text()) === "[]", "HTTP " + anonimo.status);
  } catch (e) {
    check("execução completa sem exceção", false, e.message);
  } finally {
    // limpeza: remove SOMENTE as contas temporárias criadas por este teste (linhas caem em cascata)
    for (const u of created) {
      await admin("/auth/v1/admin/users/" + u.id, { method: "DELETE" }).catch(() => {});
      const conf = await admin("/auth/v1/admin/users/" + u.id);
      check("conta temporária removida (" + u.id.slice(0, 8) + "…)", conf.status === 404, "status " + conf.status);
      const linhas = await admin("/rest/v1/nx_ad_cta_prefs?user_id=eq." + u.id + "&select=user_id");
      check("dados temporários removidos (" + u.id.slice(0, 8) + "…)", linhas.ok && (await linhas.text()) === "[]");
    }
  }
  const falhas = results.filter((r) => !r.ok).length;
  console.log(`\nad-prefs-real: ${results.length - falhas} ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
