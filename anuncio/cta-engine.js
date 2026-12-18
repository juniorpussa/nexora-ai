// NEXORA — CTA inteligente com redirecionamento. Funções PURAS (sem rede, sem IA paga).
// A URL e o contato NUNCA vão ao motor de imagem: ficam em metadados separados da imagem publicitária.
// Destino e link podem ser alterados sem nova geração.

export const PLATAFORMAS = [
  { id: "whatsapp", nome: "WhatsApp", logo: "/studio-assets/icons/whatsapp.png", modo: "whatsapp", dominios: ["wa.me", "whatsapp.com"] },
  { id: "instagram", nome: "Instagram", logo: "/studio-assets/icons/instagram.png", modo: "link", dominios: ["instagram.com", "instagr.am"] },
  { id: "facebook", nome: "Facebook", logo: "/studio-assets/icons/facebook.png", modo: "link", dominios: ["facebook.com", "fb.com", "fb.me", "m.me"] },
  { id: "tiktok_shop", nome: "TikTok Shop", logo: "/studio-assets/icons/tiktok.png", modo: "link", dominios: ["tiktok.com"] },
  { id: "youtube", nome: "YouTube", logo: "/studio-assets/icons/youtube.png", modo: "link", dominios: ["youtube.com", "youtu.be"] },
  { id: "outra", nome: "Outra plataforma ou site", logo: null, modo: "link", dominios: [] }
];

const PREF_KEY = "nxCtaPrefs";
const clean = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

// DDI: 1 a 3 dígitos. Padrão editável "55".
export function normalizeCountry(v) {
  const d = String(v == null ? "" : v).replace(/\D/g, "");
  if (d.length < 1 || d.length > 3) return { ok: false, erro: "código do país inválido" };
  return { ok: true, digits: d };
}

// Número nacional com DDD: 10 (fixo) ou 11 (celular) dígitos. Aceita "+55" digitado no início.
export function normalizeNational(v, cc = "55") {
  let d = String(v == null ? "" : v).replace(/\D/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith(String(cc).replace(/\D/g, ""))) d = d.slice(String(cc).replace(/\D/g, "").length);
  if (d.length !== 10 && d.length !== 11) return { ok: false, erro: "informe DDD + número (10 ou 11 dígitos)" };
  if (!/^[1-9][1-9]/.test(d)) return { ok: false, erro: "DDD inválido" };
  return { ok: true, digits: d };
}

export function formatNational(d) {
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

// Gera o endereço wa.me com DDI + DDD + número e mensagem inicial opcional (máx. 500 caracteres).
export function buildWaUrl({ cc = "55", national = "", message = "" } = {}) {
  const c = normalizeCountry(cc); if (!c.ok) return { ok: false, erro: c.erro };
  const n = normalizeNational(national, c.digits); if (!n.ok) return { ok: false, erro: n.erro };
  const full = c.digits + n.digits;
  if (full.length < 10 || full.length > 15) return { ok: false, erro: "número completo fora do padrão internacional" };
  const msg = clean(message).slice(0, 500);
  return {
    ok: true, numero: full, exibicao: "+" + c.digits + " " + formatNational(n.digits),
    url: "https://wa.me/" + full + (msg ? "?text=" + encodeURIComponent(msg) : ""), mensagem: msg
  };
}

// Valida o link de destino (Instagram, Facebook, TikTok Shop, YouTube ou outro). Sem esquema → https.
export function validateLink(raw, platformId = "outra") {
  let s = String(raw == null ? "" : raw).trim();
  if (!s) return { ok: false, erro: "link vazio" };
  if (/\s/.test(s)) return { ok: false, erro: "o link não pode conter espaços" };
  if (s.length > 2048) return { ok: false, erro: "link longo demais" };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s;
  let u;
  try { u = new URL(s); } catch (_) { return { ok: false, erro: "endereço inválido" }; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, erro: "somente links http ou https" };
  if (u.username || u.password) return { ok: false, erro: "link com credenciais não é permitido" };
  if (!u.hostname.includes(".")) return { ok: false, erro: "domínio inválido" };
  const p = PLATAFORMAS.find((x) => x.id === platformId) || PLATAFORMAS[PLATAFORMAS.length - 1];
  const dominioOk = !p.dominios.length || p.dominios.some((d) => u.hostname === d || u.hostname.endsWith("." + d));
  return { ok: true, url: u.toString(), aviso: dominioOk ? null : "o link não parece ser da plataforma " + p.nome + " (confira antes de publicar)" };
}

// Texto da CTA com o número, SOMENTE quando o cliente autorizou. Sem autorização o texto aprovado fica intacto.
export function ctaWithNumber(baseText, exibicao, autorizado) {
  const base = clean(baseText);
  if (!autorizado) return { ok: true, texto: base };
  const t = base + " · " + exibicao;
  if (t.length > 42) return { ok: false, texto: base, erro: "com o número a CTA passa de 42 caracteres; mantida sem número" };
  return { ok: true, texto: t };
}

// Metadados publicados SEPARADAMENTE da imagem (plataforma, texto, logotipo, contato e URL).
export function buildCtaMeta({ platformId, texto, contato = null, url = null, modo = "link" } = {}) {
  const p = PLATAFORMAS.find((x) => x.id === platformId) || PLATAFORMAS[PLATAFORMAS.length - 1];
  return {
    versao: 1,
    plataforma: p.id,
    nomePlataforma: p.nome,
    texto: clean(texto),
    logotipo: p.logo,
    modo,
    contato: contato || null,
    url: url || null
  };
}

// Preferências do cliente: somente dados já validados. Nunca grava texto inválido nem credenciais.
export function sanitizePrefs(p = {}) {
  const out = {};
  if (PLATAFORMAS.some((x) => x.id === p.plataforma)) out.plataforma = p.plataforma;
  const cc = normalizeCountry(p.cc); if (cc.ok) out.cc = cc.digits;
  const nat = normalizeNational(p.national, out.cc || "55"); if (nat.ok) out.national = nat.digits;
  const msg = clean(p.mensagem).slice(0, 500); if (msg) out.mensagem = msg;
  if (p.url) { const v = validateLink(p.url, out.plataforma || "outra"); if (v.ok) out.url = v.url; }
  return out;
}
export function loadPrefs(storage) {
  try { return sanitizePrefs(JSON.parse((storage && storage.getItem(PREF_KEY)) || "{}")); } catch (_) { return {}; }
}
export function savePrefs(storage, p) {
  const limpo = sanitizePrefs(p);
  storage.setItem(PREF_KEY, JSON.stringify(limpo));
  return limpo;
}
