(() => {
  'use strict';
  const locales={pt:'pt-BR',en:'en',es:'es'};
  const buttons=[...document.querySelectorAll('button[data-lang]')];
  const valid=l=>Object.prototype.hasOwnProperty.call(locales,l);
  function setLanguage(l) {
    if (!valid(l)) l='pt';
    const active=document.getElementById('legal-'+l);
    if (!active) return;
    for (const key of Object.keys(locales)) {
      const article=document.getElementById('legal-'+key);
      if (article) article.hidden=key!==l;
    }
    for (const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.lang===l));
    document.documentElement.lang=locales[l];
    document.title=active.querySelector('h1').textContent;
    try { localStorage.setItem('nx_lang',l); } catch {}
  }
  let saved;
  try { saved=localStorage.getItem('nx_lang'); } catch {}
  const requested=new URLSearchParams(location.search).get('lang');
  setLanguage(valid(requested)?requested:valid(saved)?saved:'pt');
  for (const button of buttons) button.addEventListener('click',()=>setLanguage(button.dataset.lang));
})();
