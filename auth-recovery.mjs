// Isolated password recovery. No browser storage, no redirect tokens, no third-party scripts.
export function normalizeEmail(value) {
  const email = String(value || '').trim();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
}
export function validCode(value) {
  return typeof value === 'string' && /^\d{6}$/.test(value);
}
export function validPassword(password, confirmation) {
  return typeof password === 'string' && [...password].length >= 12 &&
    new TextEncoder().encode(password).length <= 72 && password === confirmation;
}
export function makeRecoveryClient(config, fetcher = globalThis.fetch, now = Date.now) {
  if (config?.passwordRecoveryEnabled !== true) throw new Error('disabled');
  let url;
  try { url = new URL(config.supabaseUrl); } catch { throw new Error('disabled'); }
  if (url.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) ||
      url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash ||
      typeof config.supabaseAnonKey !== 'string' || !config.supabaseAnonKey.trim()) throw new Error('disabled');
  const anon = config.supabaseAnonKey.trim();
  let token = '', expiry = 0, busy = false, nextRequest = 0;
  const clear = () => { token = ''; expiry = 0; };
  const api = async (path, method, body, accessToken = '') => {
    const response = await fetcher(url.origin + '/auth/v1/' + path, {
      method, cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
      headers: { apikey: anon, Authorization: 'Bearer ' + (accessToken || anon), 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(20000)
    });
    return response;
  };
  const guarded = async (fn) => {
    if (busy) throw new Error('busy');
    busy = true; try { return await fn(); } finally { busy = false; }
  };
  return {
    request(email) { return guarded(async () => {
      email = normalizeEmail(email);
      if (!email || now() < nextRequest) throw new Error('invalid');
      clear(); nextRequest = now() + 60000;
      // Identical public result for known/unknown addresses, rate limits and provider errors.
      // The provider enforces its own rate limits. Never expose its account-specific messages.
      try { await api('recover', 'POST', { email }); } catch { /* intentionally generic */ }
    }); },
    verify(email, code) { return guarded(async () => {
      email = normalizeEmail(email);
      if (!email || !validCode(code)) throw new Error('invalid');
      clear();
      const res = await api('verify', 'POST', { email, token: code, type: 'recovery' });
      if (!res.ok) throw new Error('invalid');
      const data = await res.json();
      if (typeof data.access_token !== 'string' || !data.access_token || !Number.isFinite(data.expires_in) ||
          data.expires_in <= 0 || data.token_type?.toLowerCase() !== 'bearer') throw new Error('invalid');
      token = data.access_token; expiry = now() + Math.min(data.expires_in * 1000, 300000);
    }); },
    update(password, confirmation) { return guarded(async () => {
      if (!validPassword(password, confirmation)) throw new Error('invalid');
      if (!token || now() >= expiry) { clear(); throw new Error('expired'); }
      const res = await api('user', 'PUT', { password }, token);
      if (!res.ok) {
        if ([401, 403].includes(res.status)) { clear(); throw new Error('expired'); }
        throw new Error('update_failed');
      }
      let revoked = false;
      try { revoked = (await api('logout?scope=global', 'POST', undefined, token)).ok; }
      catch { /* password already changed; do not claim revocation */ }
      finally { clear(); }
      return { revoked };
    }); },
    clear
  };
}
