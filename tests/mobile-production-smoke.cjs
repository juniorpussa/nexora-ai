/* Public production smoke: no account, payment, generation, posting or credentials. */
const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');
const BASE = 'https://nexoramotion.com';
const profiles = [
  ['Android / Chromium', chromium, 'Pixel 7'],
  ['iOS / WebKit', webkit, 'iPhone 13'],
  ['Small iOS / WebKit', webkit, 'iPhone SE (3rd gen)'],
];
const strings = [
  ['en', 'en', 'ACCESS STUDIO', 'SIGN IN TO NEXORA.AI'],
  ['es', 'es', 'ACCEDER AL STUDIO', 'ENTRAR EN NEXORA.AI'],
  ['pt', 'pt-BR', 'ACESSAR STUDIO', 'ENTRAR NA NEXORA.AI'],
];
async function waitForText(page, selector, expected) {
  await page.waitForFunction(({ selector, expected }) =>
    document.querySelector(selector)?.textContent.trim() === expected,
    { selector, expected }, { timeout: 15000 });
}
async function usable(locator, page) {
  await locator.waitFor({ state: 'visible', timeout: 20000 });
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  assert.ok(b && b.width > 0 && b.x >= -2 && b.x + b.width <= width + 2,
    'Control is outside the horizontal viewport: ' + locator);
}
async function run([name, engine, deviceName]) {
  const { defaultBrowserType, ...device } = devices[deviceName];
  const browser = await engine.launch({ headless: true });
  try {
    const context = await browser.newContext({ ...device, serviceWorkers:'block',
      locale: 'pt-BR', reducedMotion:'reduce' });
    // Allow only reads. The public catalog has a legacy, read-only POST alias.
    await context.route('**/*', async route => {
      const req = route.request();
      if (['GET','HEAD','OPTIONS'].includes(req.method())) return route.continue();
      if (req.method() === 'POST') {
        const u = new URL(req.url());
        if (u.origin === BASE && u.pathname === '/api/generate') {
          try {
            const body = req.postDataJSON();
            if (body?.action === 'get_options') return route.continue();
          } catch {}
        }
      }
      return route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    const response = await page.goto(BASE + '/', { waitUntil:'domcontentloaded', timeout: 45000 });
    assert.ok(response?.ok(), 'Public page failed');
    assert.equal(new URL(page.url()).origin, BASE, 'Public smoke left the official domain');
    await page.locator('#nxLanding').waitFor({ state:'visible', timeout:30000 });
    await page.locator('#nxLangSwitch').waitFor({ state:'visible', timeout:30000 });
    const initialWidth = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth
    }));
    assert.ok(initialWidth.scroll <= initialWidth.client + 2, 'Horizontal page overflow');
    const cta = page.locator('#nxLandFinal');
    const overlay = page.locator('#nxExecOverlay.open.nx-auth-full');
    for (const [lang, locale, ctaText, loginText] of strings) {
      await page.evaluate(() => window.scrollTo(0, 0));
      const option = page.locator('#nxLangSwitch button[data-lang="' + lang + '"]');
      await usable(option, page);
      await option.tap();
      await page.waitForFunction(locale => document.documentElement.lang === locale, locale);
      assert.equal(await option.getAttribute('aria-pressed'), 'true');
      await waitForText(page, '#nxLandFinal .lb', ctaText);
      await usable(cta, page);
      await cta.tap();
      await overlay.waitFor({ state: 'visible', timeout: 20000 });
      await waitForText(page, '#nxExecAuthSubmit', loginText);
      for (const id of ['nxExecEmail', 'nxExecPass', 'nxExecAuthSubmit', 'nxExecPassEye']) {
        await usable(page.locator('#' + id), page);
      }
      const eye = page.locator('#nxExecPassEye');
      await eye.tap();
      assert.equal(await page.locator('#nxExecPass').getAttribute('type'), 'text');
      await eye.tap();
      assert.equal(await page.locator('#nxExecPass').getAttribute('type'), 'password');
      // Switch to the actual registration form, but never submit or enter information.
      await overlay.locator('button.nxl-alt').tap();
      await usable(page.locator('#nxExecName'), page);
      await usable(page.locator('#nxExecAuthSubmit'), page);
      await overlay.locator('button.nxl-close').tap();
      await overlay.waitFor({ state: 'hidden', timeout: 15000 });
      // A visitor must be able to reopen immediately after dismissing the modal.
      // The studio's authenticated transition throttle must not apply to login.
      assert.equal(await cta.getAttribute('aria-busy'), null, 'Visitor CTA still busy after login close');
      await cta.tap();
      await overlay.waitFor({ state:'visible', timeout:20000 });
      await waitForText(page, '#nxExecAuthSubmit', loginText);
      await overlay.locator('button.nxl-close').tap();
      await overlay.waitFor({ state:'hidden', timeout:15000 });
      console.log('PASS ' + name + ' / ' + lang + ': public landing, real language switch, login and registration');
    }
    await context.close();
  } finally { await browser.close(); }
}
async function catalog() {
  const response = await fetch(BASE + '/api/generate?action=get_options', {signal:AbortSignal.timeout(15000), redirect:'error'});
  assert.equal(response.status, 200);
  const data = await response.json();
  const b = data.clipBudget;
  assert.equal(b.videoCapUsd, 0.40);
  assert.equal(b.voiceCapUsd, 0.06);
  assert.equal(b.totalCapUsd, 0.46);
  assert.equal(b.enforceBudget, true);
  assert.equal(b.requiresAccountQuote, true);
  assert.deepEqual(data.clipModels, ['minimax/h3-max-turbo/image-to-video']);
  assert.ok(b.perDuration['10s'].supported);
  assert.ok(!b.perDuration['30s'].supported);
  const checkout = await fetch(BASE + '/api/checkout', {signal:AbortSignal.timeout(15000), redirect:'error'});
  assert.equal(checkout.status, 200);
  assert.equal((await checkout.json()).available, false);
  console.log('PASS production catalog: 10s, USD 0.40 video + USD 0.06 voice, checkout held');
}
(async () => {
  let failed = false;
  for (const [name, fn] of [
    ['Production catalog',catalog],
    ...profiles.map(p => [p[0], () => run(p)])
  ]) {
    try { await fn(); }
    catch (error) { console.error('FAIL ' + name + ': ' + error.message); failed = true; }
  }
  if (failed) process.exitCode = 1;
})();
