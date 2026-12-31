import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRecoveryClient, normalizeEmail, validCode, validPassword} from '../auth-recovery.mjs';
const config={passwordRecoveryEnabled:true,supabaseUrl:'https://project.supabase.co',supabaseAnonKey:'public-anon'};
function mock(statuses) {
 const calls=[];
 const fetch=async (url,options)=>{calls.push({url,...options});const next=statuses.shift();if(next instanceof Error)throw next;return new Response(next[0]===204?null:JSON.stringify(next[1]??{}),{status:next[0]});};
 return {calls,fetch};
}
const session={access_token:'one-time-access',expires_in:900,token_type:'bearer',refresh_token:'never-store'};
test('inactive flag fails closed, rejects foreign and malformed URLs',()=>{
 for(const cfg of [{...config,passwordRecoveryEnabled:false},{...config,passwordRecoveryEnabled:'true'},{...config,supabaseUrl:'https://evil.example'},{...config,supabaseUrl:'http://project.supabase.co'},{...config,supabaseUrl:'https://project.supabase.co/a'},{...config,supabaseUrl:'https://project.supabase.co?bad=1'}])assert.throws(()=>makeRecoveryClient(cfg));
});
test('validates email, exact numeric OTP and password by UTF8 size',()=>{
 assert.equal(normalizeEmail(' user@example.org '),'user@example.org');
 for(const bad of ['', '@example.org','foo bar@example.org','a@b'])assert.equal(normalizeEmail(bad),'');
 assert.equal(validCode('01234567'),true); assert.equal(validCode(12345678),false);
 for(const invalid of ['123456','1234567','123456789','1234567a',' 12345678','12345678 ','１２３４５６７８'])assert.equal(validCode(invalid),false);
 assert.equal(validPassword('strong-password','strong-password'),true);
 assert.equal(validPassword('short','short'),false);assert.equal(validPassword('strong-password','wrong-password'),false);
 assert.equal(validPassword('😀'.repeat(19),'😀'.repeat(19)),false);
});
test('request results intentionally indistinguishable and client cooldown enforced',async()=>{
 for(const status of [[200,{}],[400,{error:'unknown user'}],[429,{}],new Error('offline')]){
  const {fetch,calls}=mock([status]);let time=0;const c=makeRecoveryClient(config,fetch,()=>time);
  assert.equal(await c.request('user@example.org'),undefined);
  await assert.rejects(c.request('other@example.org'));
  assert.equal(calls.length,1);
  assert.match(calls[0].url,/\/auth\/v1\/recover$/);
  assert.deepEqual(JSON.parse(calls[0].body),{email:'user@example.org'});
  assert.equal(calls[0].credentials,'omit');
  assert.equal(calls[0].redirect,'error');
 }
});
test('verified recovery can change only password, then revoke refresh sessions',async()=>{
 const {fetch,calls}=mock([[200,session],[200,{}],[204]]);
 const c=makeRecoveryClient(config,fetch);
 await assert.rejects(c.update('strong-password','strong-password'));
 await c.verify('user@example.org','01234567');
 assert.deepEqual(JSON.parse(calls[0].body),{email:'user@example.org',token:'01234567',type:'recovery'});
 assert.equal(calls[0].headers.Authorization,'Bearer public-anon');
 assert.deepEqual(await c.update('strong-password','strong-password'),{revoked:true});
 assert.equal(calls[1].headers.Authorization,'Bearer one-time-access');
 assert.deepEqual(JSON.parse(calls[1].body),{password:'strong-password'});
 assert.match(calls[2].url,/logout\?scope=global$/);
 await assert.rejects(c.update('strong-password','strong-password'));
 assert.equal(calls.length,3);
});
test('does not falsely confirm other sessions revoked',async()=>{
 const {fetch}=mock([[200,session],[200,{}],[500]]);
 const c=makeRecoveryClient(config,fetch);
 await c.verify('user@example.org','01234567');
 assert.deepEqual(await c.update('strong-password','strong-password'),{revoked:false});
 await assert.rejects(c.update('strong-password','strong-password'));
});
test('incorrect or invalid OTP response cannot authorize password update',async()=>{
 for (const result of [[400,{}],[200,{}],[200,{...session,expires_in:0}]]){
 const {fetch,calls}=mock([result]); const c=makeRecoveryClient(config,fetch);
 await assert.rejects(c.verify('user@example.org','01234567'));
 await assert.rejects(c.update('strong-password','strong-password'));
 assert.equal(calls.length,1);
 }
});
test('five minute local deadline and explicit clear stop updates',async()=>{
 for (const action of ['expire','clear']) {
 let t=0;const {fetch,calls}=mock([[200,session]]);const c=makeRecoveryClient(config,fetch,()=>t);
 await c.verify('user@example.org','01234567');
 if(action==='expire')t=300001;else c.clear();
 await assert.rejects(c.update('strong-password','strong-password'),/expired/);
 assert.equal(calls.length,1);
 }
});
test('password failure does not report success or revoke',async()=>{
 const {fetch,calls}=mock([[200,session],[422,{}]]);const c=makeRecoveryClient(config,fetch);
 await c.verify('user@example.org','01234567');await assert.rejects(c.update('strong-password','strong-password'),/update_failed/);assert.equal(calls.length,2);
});
test('simultaneous verification / requests rejected until current action completes',async()=>{
 let resolve;const c=makeRecoveryClient(config,()=>new Promise(r=>resolve=r));
 const p=c.request('user@example.org');
 await assert.rejects(c.verify('user@example.org','01234567'),/busy/);
 resolve(new Response('{}'));await p;
});
test('server flag requires an explicit true setting, never exposes service key',async()=>{
 const {readFileSync}=await import('node:fs');
 const helper=readFileSync(new URL('../functions/_lib/bounded-body.js',import.meta.url),'utf8');
 const source=readFileSync(new URL('../functions/api/me.js',import.meta.url),'utf8').replace('"../_lib/bounded-body.js"',JSON.stringify('data:text/javascript;base64,'+Buffer.from(helper).toString('base64')));
 const {onRequestGet}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 for(const flag of [undefined,'false','TRUE','true']){
 const result=await onRequestGet({request:new Request('https://example.org/api/me'),env:{SUPABASE_URL:'https://project.supabase.co',SUPABASE_ANON_KEY:'public-anon',SUPABASE_SERVICE_ROLE_KEY:'server-only-secret',PASSWORD_RECOVERY_ENABLED:flag}});
 const {publicConfig}=await result.json();
 assert.equal(publicConfig.passwordRecoveryEnabled,flag==='true');
 assert.equal(JSON.stringify(publicConfig).includes('server-only-secret'),false);
 }
});

test('production OTP UI and all translations agree with the eight-digit validation',async()=>{
 const {readFileSync}=await import('node:fs');
 const html=readFileSync(new URL('../recuperar.html',import.meta.url),'utf8');
 const page=readFileSync(new URL('../auth-recovery-page.mjs',import.meta.url),'utf8');
 const input=html.match(/<input id="code"[^>]*>/)[0];
 assert.match(input,/pattern="\[0-9\]\{8\}"/);
 assert.match(input,/minlength="8"/); assert.match(input,/maxlength="8"/);
 for(const phrase of ['código de oito dígitos','eight-digit code','código de ocho dígitos']) assert.ok(page.includes(phrase));
 assert.equal(validCode('00001234'),true);
 const {fetch,calls}=mock([]); const client=makeRecoveryClient(config,fetch);
 await assert.rejects(client.verify('user@example.org','123456'),/invalid/);
 assert.equal(calls.length,0);
});
