import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../nexora-cinema-skin.js', import.meta.url), 'utf8');
const marker = '// Cliques da Apresentação por delegação';
const from = source.indexOf(marker);
const to = source.indexOf('    compare(L);', from);
assert.ok(from >= 0 && to > from);
const delegatedClicks = source.slice(from, to);

function fixture(logged) {
  const attrs = new Map();
  const cta = { id:'nxLandFinal', getAttribute:k=>attrs.get(k) || null,
    setAttribute:(k,v)=>attrs.set(k,v), removeAttribute:k=>attrs.delete(k) };
  let click, opens=0;
  const timers=[];
  vm.runInNewContext(delegatedClicks, {
    doc:{addEventListener:(kind,fn)=>{assert.equal(kind,'click');click=fn;}},
    logged, openStudio(){opens++;}, setTimeout(fn){timers.push(fn);}
  });
  return { tap(){click({target:{closest:()=>cta}});}, attrs,
    get opens(){return opens;}, flush(){timers.splice(0).forEach(f=>f());} };
}

test('visitor can re-open login immediately without waiting for a cosmetic CTA timer', () => {
  const f=fixture(false);
  f.tap(); // Login opened synchronously
  f.tap(); // User closes the modal and taps again before any timer
  assert.equal(f.opens, 2);
  assert.equal(f.attrs.has('data-state'), false);
  assert.equal(f.attrs.has('aria-busy'), false);
});
test('authenticated studio transition retains duplicate click protection', () => {
  const f=fixture(true);
  f.tap();
  f.tap();
  assert.equal(f.opens, 1);
  assert.equal(f.attrs.get('aria-busy'), 'true');
  f.flush();
  f.tap();
  assert.equal(f.opens, 2);
});
