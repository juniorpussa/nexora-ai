/* NEXORA — CATÁLOGOS DE VOZ POR IDIOMA (EN-US e ES). As 60 vozes PT-BR existentes NÃO são tocadas (continuam no catálogo/ids atuais).
 * Só entram aqui combinações de provedor/voz DOCUMENTADAS pela fal.ai (consultadas em 2026-12): Kokoro american-english (af_/am_) e spanish (ef_/em_), MiniMax speech-02-hd (language_boost English/Spanish),
 * ElevenLabs multilingual-v2 (language_code). `verified: "docs"` = o provedor documenta o idioma/voz; `audition: true` = naturalidade/sotaque ainda precisa de ESCUTA HUMANA (1 síntese paga por voz).
 * Preços de lista (USD por 1.000 caracteres): Kokoro 0,02 · MiniMax speech-02-hd 0,10 · ElevenLabs multilingual-v2 0,10. Whisper: cobrança por GPU (A100), sem tarifa por minuto publicada. */
(function () {
"use strict";
const PRICE_PER_1K = { kokoro: 0.02, minimax: 0.10, elevenlabs: 0.10 };
const kk = (id, g, label) => ({ id, gender: g, provider: "kokoro", label, verified: "docs", audition: true, native: true });
const CATALOG = {
  en: {
    locale: "en-US", whisper: "en", minimaxBoost: "English", elevenLanguageCode: "en", kokoroEndpoint: "fal-ai/kokoro/american-english",
    voices: [
      kk("af_heart", "female", "Heart (US)"), kk("af_bella", "female", "Bella (US)"), kk("af_nicole", "female", "Nicole (US)"), kk("af_sarah", "female", "Sarah (US)"), kk("af_sky", "female", "Sky (US)"),
      kk("am_adam", "male", "Adam (US)"), kk("am_michael", "male", "Michael (US)"), kk("am_eric", "male", "Eric (US)"), kk("am_liam", "male", "Liam (US)"), kk("am_onyx", "male", "Onyx (US)"),
      { id: "f01_aria_viral", gender: "female", provider: "elevenlabs", label: "Aria (multilingual-v2)", verified: "docs", audition: true, native: true },
      { id: "m01_roger_viral", gender: "male", provider: "elevenlabs", label: "Roger (multilingual-v2)", verified: "docs", audition: true, native: true }
    ]
  },
  es: {
    locale: "es-ES", whisper: "es", minimaxBoost: "Spanish", elevenLanguageCode: "es", kokoroEndpoint: "fal-ai/kokoro/spanish",
    voices: [
      kk("ef_dora", "female", "Dora (ES)"), kk("em_alex", "male", "Alex (ES)"), kk("em_santa", "male", "Santa (ES)"),
      { id: "f01_aria_viral", gender: "female", provider: "elevenlabs", label: "Aria (multilingual-v2, acento a validar)", verified: "docs", audition: true, native: false },
      { id: "m01_roger_viral", gender: "male", provider: "elevenlabs", label: "Roger (multilingual-v2, acento a validar)", verified: "docs", audition: true, native: false }
    ]
  }
};
/* estimativa de custo (USD) de UMA narração de `chars` caracteres com o provedor informado */
const ttsCost = (provider, chars) => Number(((PRICE_PER_1K[provider] || 0) * chars / 1000).toFixed(4));
const API = { CATALOG, PRICE_PER_1K, ttsCost, voicesFor: (lang, gender) => ((CATALOG[lang] || {}).voices || []).filter((v) => !gender || v.gender === gender) };
if (typeof module !== "undefined" && module.exports) module.exports = API; else if (typeof self !== "undefined") self.NX_VOICES_I18N = API;
})();
