import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { File } from 'node:buffer';
const { attach } = createRequire(import.meta.url)('../nexora-file-share.js');
const fixture = ({supported = true, reject, mime = 'video/mp4', lang = 'pt-BR'} = {}) => {
  const children = [];
  const calls = [];
  const parent = { querySelector: () => children.find(x => x.attrs['data-nx-file-share'] === '') };
  function element() {
    return { attrs: {}, style: {}, parentNode: parent, listeners: {},
      setAttribute(k,v) { this.attrs[k]=v; },
      addEventListener(k,v) { this.listeners[k]=v; },
      insertAdjacentElement(_,el) { children.splice(children.indexOf(this)+1,0,el); }
    };
  }
  const download = element(); children.push(download);
  const env = { File, document: { documentElement: {lang}, createElement: element },
    navigator: { canShare: () => supported, share: async p => { calls.push(p); if (reject) throw Object.assign(new Error(reject),{name:reject}); } } };
  const blob = new Blob(['mp4-test-data'],{type:mime});
  return { children, download, env, blob, calls };
};
test('creates an optional action without altering the original download; shares exact rendered bytes only on tap', async () => {
  const f=fixture();
  const b=attach(f.download,f.blob,'nexora.mp4',f.env);
  assert.equal(f.children[0],f.download);
  assert.equal(f.calls.length,0);
  assert.equal(b.textContent,'Salvar / compartilhar vídeo');
  await b.listeners.click();
  assert.equal(f.calls.length,1);
  assert.equal(f.calls[0].files[0].name,'nexora.mp4');
  assert.equal(await f.calls[0].files[0].text(),'mp4-test-data');
  assert.equal(b.disabled,false);
});
test('unsupported, missing share or invalid format preserves download only', () => {
  for (const f of [fixture({supported:false}),fixture({mime:'video/webm'}),fixture()]) {
    if (f.blob.type==='video/mp4' && f.env.navigator.canShare()===true) delete f.env.navigator.share;
    assert.equal(attach(f.download,f.blob,'nexora.mp4',f.env),null);
    assert.equal(f.children.length,1);
  }
});
test('empty/non-MP4 results never get share action',()=>{
  const f=fixture();
  assert.equal(attach(f.download,new Blob([]),'nexora.mp4',f.env),null);
  assert.equal(attach(f.download,f.blob,'nexora.webm',f.env),null);
});
test('error offers existing download, no secondary download or share automatically', async()=>{
  const f=fixture({reject:'NotAllowedError',lang:'en-US'});
  const b=attach(f.download,f.blob,'nexora.mp4',f.env);
  assert.equal(b.textContent,'Save / share video');
  await b.listeners.click();
  assert.equal(f.children[2].hidden,false);
  assert.match(f.children[2].textContent,/download/);
  assert.equal(f.calls.length,1);
});
test('cancel does not trigger download or error; Spanish localization',async()=>{
  const f=fixture({reject:'AbortError',lang:'es-ES'});
  const b=attach(f.download,f.blob,'nexora.mp4',f.env);
  assert.equal(b.textContent,'Guardar / compartir vídeo');
  await b.listeners.click();
  assert.equal(f.children[2].hidden,true);
  assert.equal(b.disabled,false);
});
test('prevents duplicate share actions',()=>{
  const f=fixture();
  assert.ok(attach(f.download,f.blob,'nexora.mp4',f.env));
  assert.equal(attach(f.download,f.blob,'nexora.mp4',f.env),null);
});
test('rapid taps cannot initiate concurrent shares',async()=>{
  const f=fixture();
  const b=attach(f.download,f.blob,'nexora.mp4',f.env);
  let finish;
  f.env.navigator.share=()=>{f.calls.push(1);return new Promise(r=>{finish=r;});};
  const p=b.listeners.click();
  await b.listeners.click();
  assert.equal(f.calls.length,1);
  finish();
  await p;
  assert.equal(b.disabled,false);
});
