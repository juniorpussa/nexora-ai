const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname,'..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const manifest = JSON.parse(read('showcase/manifest.json').replace(/^\uFEFF/, ''));
const css = read('nexora-landing-premium.css');
const skin = read('nexora-cinema-skin.js');

test('one illustrative perfume pair, complete matching 9:16 WEBP assets, gallery untouched', () => {
  assert.equal(manifest.length, 1);
  const p = manifest[0];
  assert.equal(p.illustrative, true);
  for (const key of ['before','after']) {
    assert.match(p[key], /^\.\/showcase\/perfume-(antes|depois)\.webp$/);
    const data = fs.readFileSync(path.join(root,p[key]));
    assert.equal(data.toString('ascii',8,12),'WEBP');
    assert.ok(data.length < 150000);
    assert.ok(p[key+'Alt'].includes('perfume') || p[key+'Alt'].includes('Perfume'));
  }
  for (const name of ['bg-watch.webp','bg-headphone.webp','bg-styler.webp']) assert.ok(skin.includes(name));
});

test('size scoped to presentation comparator and stacks at small widths', () => {
  assert.match(css, /#nxLanding #nxCmpSection\s*\{[^}]*max-width: 1140px/);
  assert.match(css, /#nxLanding \.nx-ba-left \.nx-cmp\s*\{[^}]*max-width: 320px !important/);
  assert.match(css, /@media \(max-width: 760px\)\s*\{\s*#nxLanding \.nx-ba\s*\{ grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(read('nexora-cinema-skin.css'), /\.nx-cmp\s*\{ aspect-ratio: 9 \/ 16 !important/);
});

test('manifest rendered with correct image layers and honest note, no single-choice chip', async () => {
  const create = () => ({children:[], classList:{toggle(){}}, appendChild(el){this.children.push(el)}, replaceChildren(el){this.children=[el]}, setAttribute(){}, addEventListener(){}});
  const layers = [create(),create()];
  const note = {hidden:false,textContent:'Ilustração demonstrativa.'};
  let inserted = false;
  const box = {querySelectorAll:()=>layers, parentNode:{insertBefore(){inserted=true}}};
  const L = {querySelector:s => s==='.nx-cmp'? box : note};
  const source = skin.slice(skin.indexOf('  function showcase(L)'),skin.indexOf('  // ---- Atalhos de teclado'));
  vm.runInNewContext(source+'\nshowcase(L)', {L,doc:{createElement:create},window:{fetch:true},fetch:async()=>({ok:true,json:async()=>manifest}),encodeURI});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(layers[0].children[0].src,manifest[0].before);
  assert.equal(layers[1].children[0].src,manifest[0].after);
  assert.equal(note.hidden,false);
  assert.equal(note.textContent,'Exemplo ilustrativo gerado por IA.');
  assert.equal(inserted,false);
  assert.ok(read('i18n.js').includes('AI-generated illustrative example.'));
});
