(function (root) {
  'use strict';
  const messages = {
    pt: ['Salvar / compartilhar vídeo', 'Não foi possível compartilhar. Use o botão de download.'],
    en: ['Save / share video', 'Sharing unavailable. Use the download button.'],
    es: ['Guardar / compartir vídeo', 'No se pudo compartir. Usa el botón de descarga.']
  };
  function strings(doc) {
    return messages[String(doc.documentElement.lang || 'pt').toLowerCase().slice(0, 2)] || messages.pt;
  }
  function attach(downloadButton, blob, filename, env = root) {
    const nav = env.navigator;
    const doc = env.document;
    // Download remains available unchanged on unsupported browsers.
    if (!downloadButton?.parentNode || !doc || !nav || typeof nav.share !== 'function' ||
        typeof nav.canShare !== 'function' || typeof env.File !== 'function' ||
        !blob || !Number.isFinite(blob.size) || blob.size <= 0 || !/\.mp4$/i.test(filename) ||
        (blob.type && blob.type.split(';')[0].toLowerCase() !== 'video/mp4')) return null;
    if (downloadButton.parentNode.querySelector('[data-nx-file-share]')) return null;
    let file;
    let payload;
    try {
      // Preserve the already rendered MP4. No network, conversion, or new charge.
      file = new env.File([blob], filename.replace(/[\\/]/g, '_'), { type: 'video/mp4' });
      payload = { files: [file] };
      if (!nav.canShare(payload)) return null;
    } catch { return null; }
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'dl-btn';
    button.setAttribute('data-nx-file-share', '');
    button.style.gridColumn = 'span 2';
    button.textContent = strings(doc)[0];
    const status = doc.createElement('div');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.style.gridColumn = 'span 2';
    status.hidden = true;
    downloadButton.insertAdjacentElement('afterend', button);
    button.insertAdjacentElement('afterend', status);
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      button.disabled = true;
      status.hidden = true;
      status.textContent = '';
      try {
        // Invoke directly within the click's transient user activation.
        await nav.share(payload);
      } catch (err) {
        if (err?.name !== 'AbortError') {
          status.textContent = strings(doc)[1];
          status.hidden = false;
        }
      } finally { button.disabled = false; }
    });
    return button;
  }
  const api = { attach };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NXFileShare = api;
})(typeof window !== 'undefined' ? window : globalThis);
