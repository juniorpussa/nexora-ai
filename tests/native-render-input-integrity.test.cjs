'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {sealInputs,verifyInputs,REVISION}=require('../tools/native-render-input-integrity.cjs');
function fixture(t,music='none'){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nx-integrity-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const put=(n,v)=>fs.writeFileSync(path.join(dir,n),v,{mode:0o600});
  put('manifest.json',JSON.stringify({version:1,language:'pt',style:'viral_yellow',music,script:'fixture',chunks:[]}));
  put('base.mp4','synthetic base bytes');put('voice.audio','synthetic voice bytes');
  if(music!=='none') put('music.audio','synthetic music bytes');
  return {dir,put};
}
test('canonical identity ignores staging directory but is revision bound',t=>{
  const a=fixture(t),b=fixture(t);
  const x=sealInputs(a.dir);
  assert.equal(x.revision,REVISION);
  assert.equal(x.sha256,sealInputs(b.dir).sha256);
  assert.deepEqual(verifyInputs(a.dir,x.sha256),x);
  assert.equal(x.files.length,3);
  assert.throws(()=>verifyInputs(a.dir,'x'));
});
for(const asset of ['base.mp4','voice.audio','manifest.json','music.audio']){
  test('changed '+asset+' invalidates queued fingerprint',t=>{
    const a=fixture(t,'standard'),x=sealInputs(a.dir);
    if(asset==='manifest.json') {
      const m=JSON.parse(fs.readFileSync(path.join(a.dir,asset),'utf8'));
      m.language='es';a.put(asset,JSON.stringify(m));
    } else a.put(asset,'tampered synthetic bytes');
    assert.notEqual(sealInputs(a.dir).sha256,x.sha256);
    assert.throws(()=>verifyInputs(a.dir,x.sha256));
  });
}
test('reject extra files, missing music and unexpected music',t=>{
  const a=fixture(t);a.put('music.audio','unexpected');assert.throws(()=>sealInputs(a.dir));
  fs.unlinkSync(path.join(a.dir,'music.audio'));a.put('unrelated.txt','x');assert.throws(()=>sealInputs(a.dir));
  fs.unlinkSync(path.join(a.dir,'unrelated.txt'));
  const b=fixture(t,'premium');fs.unlinkSync(path.join(b.dir,'music.audio'));assert.throws(()=>sealInputs(b.dir));
});
test('reject symlinks and hard links',t=>{
  const a=fixture(t),b=fixture(t);
  fs.unlinkSync(path.join(a.dir,'base.mp4'));
  fs.symlinkSync(path.join(b.dir,'base.mp4'),path.join(a.dir,'base.mp4'));assert.throws(()=>sealInputs(a.dir));
  fs.unlinkSync(path.join(a.dir,'base.mp4'));
  fs.linkSync(path.join(b.dir,'base.mp4'),path.join(a.dir,'base.mp4'));assert.throws(()=>sealInputs(a.dir));
});
test('reject oversized, empty and nonprivate inputs',t=>{
  const a=fixture(t);
  fs.truncateSync(path.join(a.dir,'voice.audio'),100*1024*1024+1);assert.throws(()=>sealInputs(a.dir));
  a.put('voice.audio','');assert.throws(()=>sealInputs(a.dir));
  a.put('voice.audio','valid bytes');fs.chmodSync(path.join(a.dir,'voice.audio'),0o644);assert.throws(()=>sealInputs(a.dir));
  fs.chmodSync(path.join(a.dir,'voice.audio'),0o600);fs.chmodSync(a.dir,0o755);assert.throws(()=>sealInputs(a.dir));
});
