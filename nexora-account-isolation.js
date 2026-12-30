(function (root) {
  'use strict';
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function accountId(value) {
    return typeof value === 'string' && uuid.test(value) ? value.toLowerCase() : '';
  }
  function vaultDbName(value) {
    const id = accountId(value);
    if (!id) throw new Error('Conta não verificada.');
    return 'nexora_product_vault_v2_' + id;
  }
  // The first server-verified account owns this page's in-memory workspace.
  // After logout or an account switch the old page must not adopt another account.
  function createBoundary() {
    let first = '';
    let active = '';
    let blocked = false;
    function observeSession(sessionUserId) {
      const id = accountId(sessionUserId);
      if (first && id !== first) blocked = true;
      if (blocked || active !== id) active = '';
      return blocked;
    }
    function verify(sessionUserId, profileUserId) {
      const id = accountId(sessionUserId);
      observeSession(id);
      if (blocked || !id || id !== accountId(profileUserId)) {
        active = '';
        return '';
      }
      first = first || id;
      active = id;
      return active;
    }
    return Object.freeze({
      observeSession, verify,
      owner: () => blocked ? '' : active,
      requiresReload: () => blocked,
    });
  }
  const api = Object.freeze({ accountId, vaultDbName, createBoundary });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NXAccountIsolation = api;
})(typeof window !== 'undefined' ? window : globalThis);
