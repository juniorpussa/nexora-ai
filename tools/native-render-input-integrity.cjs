// Trusted coordinator only. No network, credentials, media processing or billing.
// Hash exact staged input bytes and the deployed renderer revision before queueing.
// A private directory owned exclusively by the worker is a required precondition;
// digest checks do not defend against a malicious concurrent writer.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {validatePrepare}=require('./native-render-asr.cjs');
const LIMIT = 100 * 1024 * 1024;
const REVISION = '077347d7f78f4385e8807ddfae1f77991fd2359a';
const HEX = /^[0-9a-f]{64}$/;
const fail = () => { throw new Error('Invalid or changed staged native render inputs'); };
function digestFile(dir, name, max, capture = false) {
  const fd = fs.openSync(path.join(dir, name), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try {
    const before = fs.fstatSync(fd, {bigint:true});
    if (!before.isFile() || before.nlink !== 1n || before.size < 1n || before.size > BigInt(max) ||
        before.uid !== BigInt(process.getuid()) || (before.mode & 0o077n)) fail();
    const hash = crypto.createHash('sha256');
    const buffer = Buffer.alloc(65536);
    let size=0;
    const chunks=[];
    while (true) {
      const n=fs.readSync(fd,buffer,0,buffer.length,null);
      if (!n) break;
      size+=n;
      if (size>max || BigInt(size)>before.size) fail();
      hash.update(buffer.subarray(0,n));
      if(capture) chunks.push(Buffer.from(buffer.subarray(0,n)));
    }
    const after=fs.fstatSync(fd,{bigint:true});
    if (BigInt(size)!==before.size || before.size!==after.size || before.mtimeNs!==after.mtimeNs ||
        before.ctimeNs!==after.ctimeNs || before.ino!==after.ino || before.dev!==after.dev) fail();
    return {name,bytes:size,sha256:hash.digest('hex'),...(capture?{data:Buffer.concat(chunks)}:{})};
  } finally { fs.closeSync(fd); }
}
function sealInputs(directory) {
  if (typeof process.getuid!=='function' || !fs.constants.O_NOFOLLOW) fail();
  const dir=path.resolve(directory);
  const stat=fs.lstatSync(dir);
  if(!stat.isDirectory() || stat.isSymbolicLink() || fs.realpathSync(dir)!==dir ||
      stat.uid!==process.getuid() || (stat.mode & 0o077)) fail();
  const {data,...manifest}=digestFile(dir,'manifest.json',65536,true);
  const m=JSON.parse(data.toString('utf8'));
  if(!m || ![1,2].includes(m.version) || !['pt','en','es'].includes(m.language) ||
      !['none','standard','premium'].includes(m.music) || m.style!=='viral_yellow') fail();
  if(m.version===2)validatePrepare(m);
  const names=['manifest.json','base.mp4','voice.audio',...(m.music==='none'?[]:['music.audio'])];
  if(JSON.stringify(fs.readdirSync(dir).sort())!==JSON.stringify([...names].sort())) fail();
  const files=[manifest,...names.slice(1).map(n=>digestFile(dir,n,LIMIT))];
  const identity={schema:'nexora-native-input-v'+m.version,revision:REVISION,files};
  const sha256=crypto.createHash('sha256').update(JSON.stringify(identity),'utf8').digest('hex');
  return {...identity,sha256};
}
function verifyInputs(directory,expected) {
  if(typeof expected!=='string'||!HEX.test(expected)) fail();
  const actual=sealInputs(directory);
  if(!crypto.timingSafeEqual(Buffer.from(actual.sha256,'hex'),Buffer.from(expected,'hex'))) fail();
  return actual;
}
module.exports={sealInputs,verifyInputs,REVISION};
