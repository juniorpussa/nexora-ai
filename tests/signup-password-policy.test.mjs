import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { validPassword } from '../auth-recovery.mjs';

const source = readFileSync(new URL('../nexora-saas.js', import.meta.url), 'utf8');
const start = source.indexOf('document.getElementById("nxExecAuthSubmit").onclick = async () => {');
assert.ok(start >= 0);
const end = source.indexOf('const sb = await initSupabaseClient();', start);
assert.ok(end > start);
const handler = source.slice(start, end) + ' reached = true; } catch (e) { throw e; } };';
async function submit(isRegister, password) {
  const fields = {nxExecAuthSubmit: {}, nxExecAuthFb: {}, nxExecEmail: {value:'qa@example.invalid'}, nxExecPass:{value:password}, nxExecName:{value:'QA'}};
  const context = {isRegister, TextEncoder, reached:false, document:{getElementById: id => fields[id]}};
  runInNewContext(handler, context);
  await fields.nxExecAuthSubmit.onclick();
  return {reached: context.reached, message: fields.nxExecAuthFb.innerHTML};
}
test('signup policy matches recovery for ASCII and UTF-8 boundaries', async () => {
  for (const password of ['a'.repeat(11), 'a'.repeat(12), 'a'.repeat(72), 'a'.repeat(73), 'é'.repeat(36), 'é'.repeat(37), '😀'.repeat(11), '😀'.repeat(12), '😀'.repeat(18), '😀'.repeat(19)]) {
    assert.equal((await submit(true, password)).reached, validPassword(password,password));
  }
});
test('short existing password remains valid for submission to sign-in provider', async () => {
  assert.equal((await submit(false, 'a'.repeat(6))).reached, true);
});
test('new password guidance appears only for registration', () => {
  assert.ok(source.includes('placeholder="${isRegister ? "Sua senha (mínimo 12 caracteres)" : "Sua senha"}"'));
  assert.ok(!source.includes('Sua senha (mínimo 6 caracteres)'));
});
