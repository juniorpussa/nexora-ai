const assert=require("node:assert/strict"), fs=require("node:fs"),p=require("../nexora-voice-pace.js");
for(const sec of [10,15,20,30])assert.deepEqual(p.charRange(sec),{min:21*sec,target:22*sec,max:23*sec});
assert.equal(p.charRange(12).target,264);
const sr=16000, n=sr*11, tone=new Float32Array(n);
for(let i=0;i<n;i++){if(i<sr*4||i>sr*4.6)tone[i]=.2*Math.sin(i*2*Math.PI*220/sr);}
const a=p.calibrate([tone],sr,10);
assert.equal(a.fits,true);assert.ok(a.changed);assert.ok(a.rate>=1.12&&a.rate<=1.18);assert.ok(a.duration<=9.92&&a.duration>8.8);assert.ok(a.pauseRemoved>.3);
assert.ok(a.channels[0].every(Number.isFinite));assert.ok(a.channels[0].every(x=>Math.abs(x)<=.201));
const c=a.channels[0];let crossings=0;for(let i=sr;i<sr*2;i++)if(c[i-1]<0&&c[i]>=0)crossings++;
assert.ok(Math.abs(crossings-220)<5,"pitch changed: "+crossings);
const raw=new Float32Array(sr*15);for(let i=0;i<raw.length;i++)raw[i]=.2*Math.sin(i*2*Math.PI*220/sr);
const skipped=p.calibrate([raw],sr,10);assert.equal(skipped.fits,false);assert.equal(skipped.channels[0],raw);
const normal=p.calibrate([tone.subarray(0,sr*2)],sr,10,{dynamic:false});assert.equal(normal.changed,false);
const b=p.wav(a.channels,sr);assert.equal(new DataView(b).getUint32(40,true),c.length*2);assert.equal(Buffer.from(b).subarray(0,4).toString(),"RIFF");
assert.throws(()=>p.calibrate([tone],sr,0));
if(process.argv[2]){const f=fs.readFileSync(process.argv[2]),samples=new Float32Array(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength)),r=p.calibrate([samples],44100,10);assert.ok(r.fits&&r.changed);assert.ok(r.duration>7.5&&r.duration<8.44);assert.ok(r.rate>=1.12&&r.rate<=1.18);assert.ok(r.channels[0].every(Number.isFinite));console.log("Existing paid sample:",JSON.stringify({before:r.originalDuration,after:r.duration,pauseRemoved:r.pauseRemoved,rate:r.rate}));fs.writeFileSync("/tmp/nexora-pace/sample-calibrated.wav",Buffer.from(p.wav(r.channels,44100)));}
console.log("voice pace tests passed");