import test from 'node:test';
import assert from 'node:assert/strict';
import { ECONOMICS, LAUNCH_PRICES, minimumPackCents, modeledMargin } from '../functions/_shared/launch-economics.js';
import { onRequestGet, onRequestPost } from '../functions/api/checkout.js';

test('all nine regional package prices meet the current stress-model floor', () => {
  for (const currency of ['brl','usd','eur']) {
    assert.deepEqual(Object.keys(LAUNCH_PRICES[currency]), ['inicial_60','criador_180','escala_450']);
    for (const [id, price] of Object.entries(LAUNCH_PRICES[currency])) {
      const credits = Number(id.split('_')[1]);
      assert.ok(price >= minimumPackCents(credits,currency), currency + ':' + id);
      assert.ok(modeledMargin(credits,currency,price) >= ECONOMICS.marginBps / 10000);
    }
  }
});

test('checkout is intentionally held until regional payment and webhook validation', async () => {
  const result = await onRequestGet();
  assert.equal(result.headers.get('Cache-Control'),'no-store');
  const payload = await result.json();
  assert.equal(payload.available,false);
  assert.deepEqual(payload.plans,[]);
  assert.deepEqual(payload.launchPrices,LAUNCH_PRICES);
  assert.equal(payload.status,'regional_checkout_pending');
});

test('no checkout session can be created during hold, including unknown package or currency', async () => {
  // Network is forbidden in this dry-run; no real Stripe calls or payment.
  const original = globalThis.fetch;
  let count = 0;
  globalThis.fetch = () => { count++; throw new Error('Unexpected network call'); };
  try {
    for (const body of [{packageId:'inicial_60',currency:'brl'},{packageId:'escala_450',currency:'eur'},{packageId:'unknown',currency:'wrong'}]) {
      const response = await onRequestPost({request:new Request('https://example.invalid/api/checkout',{method:'POST',body:JSON.stringify(body)})});
      assert.equal(response.status,503);
      const payload = await response.json();
      assert.equal(payload.checkoutUrl,undefined);
    }
    assert.equal(count,0);
  } finally {globalThis.fetch=original;}
});
