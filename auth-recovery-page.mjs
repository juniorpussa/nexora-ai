import { makeRecoveryClient, normalizeEmail, validCode, validPassword } from './auth-recovery.mjs';
const words = {
 pt:['Recuperar acesso','Digite o e-mail da sua conta.','E-mail da conta','Enviar código','Código do e-mail','Verificar código','Nova senha','Confirme a nova senha','Use pelo menos 12 caracteres, até 72 bytes, e uma senha exclusiva.','Salvar nova senha','Começar novamente','Voltar para a NEXORA.AI','Idioma','Se o endereço puder receber a mensagem, você receberá um código. Confira também o spam.','Código incorreto ou expirado. Confira ou solicite outro.','Informe a nova senha.','As senhas devem coincidir e respeitar os limites informados.','Não foi possível atualizar a senha. Tente novamente ou solicite um novo código.','Senha atualizada. Entre novamente com a nova senha.','Senha atualizada. Não foi possível confirmar o encerramento das outras sessões.','Recuperação temporariamente indisponível.','Verificando disponibilidade…','Aguarde…','A sessão de recuperação expirou. Solicite outro código.','Digite o código de oito dígitos recebido por e-mail.'],
 en:['Recover access','Enter your account email.','Account email','Send code','Email code','Verify code','New password','Confirm new password','Use a unique password with at least 12 characters and no more than 72 bytes.','Save new password','Start again','Back to NEXORA.AI','Language','If the address can receive the message, you will receive a code. Check spam too.','Incorrect or expired code. Check it or request another.','Enter your new password.','Passwords must match and meet the stated limits.','Unable to update your password. Try again or request a new code.','Password updated. Sign in again with your new password.','Password updated. We could not confirm that other sessions were signed out.','Password recovery is temporarily unavailable.','Checking availability…','Please wait…','The recovery session expired. Request another code.','Enter the eight-digit code sent to your email.'],
 es:['Recuperar acceso','Introduce el correo de tu cuenta.','Correo de la cuenta','Enviar código','Código del correo','Verificar código','Nueva contraseña','Confirma la nueva contraseña','Usa una contraseña única de al menos 12 caracteres y hasta 72 bytes.','Guardar nueva contraseña','Empezar de nuevo','Volver a NEXORA.AI','Idioma','Si la dirección puede recibir el mensaje, recibirás un código. Revisa también el correo no deseado.','Código incorrecto o caducado. Revísalo o solicita otro.','Introduce la nueva contraseña.','Las contraseñas deben coincidir y respetar los límites indicados.','No se pudo actualizar la contraseña. Inténtalo de nuevo o solicita otro código.','Contraseña actualizada. Inicia sesión con la nueva contraseña.','Contraseña actualizada. No se pudo confirmar el cierre de las otras sesiones.','La recuperación no está disponible temporalmente.','Comprobando disponibilidad…','Espera…','La sesión de recuperación caducó. Solicita otro código.','Introduce el código de ocho dígitos recibido por correo.']
};
const $ = id => document.getElementById(id);
let lang = 'pt'; try { const saved = localStorage.getItem('nx_lang'); if (words[saved]) lang = saved; else if (/^en|^es/.test(navigator.language)) lang = navigator.language.slice(0,2); } catch {}
let stage = 'loading', msg = null, busy = false, client, email = '', resendAt = 0;
const fixed = {heading:0,emailLabel:2,send:3,codeLabel:4,verifyButton:5,passwordLabel:6,confirmLabel:7,passwordHint:8,save:9,restart:10,back:11,languageLabel:12};
function render() {
 const w=words[lang];
 document.documentElement.lang = {pt:'pt-BR',en:'en',es:'es'}[lang]; document.title='NEXORA.AI — '+w[0]; $('language').value=lang;
 for (const [id,i] of Object.entries(fixed)) $(id).textContent=w[i];
 $('intro').textContent=stage==='done'?'':w[{loading:21,off:20,request:1,verify:24,reset:15}[stage]];
 for (const id of ['request','verify','reset']) $(id).hidden=stage!==id;
 $('restart').hidden=!['verify','reset'].includes(stage);
 for (const id of ['send','verifyButton','save','restart']) $(id).disabled=busy || (id==='send' && Date.now()<resendAt);
 $('status').textContent=busy?w[22]:msg===null?'':w[msg];
}
function wipe() { for(const id of ['code','password','confirmation']) $(id).value=''; client?.clear(); email=''; }
function changeStage(next, message=null) { stage=next; msg=message; render(); }
async function run(fn) { if(busy)return; busy=true; render(); try{await fn();}finally{busy=false;render();} }
$('language').addEventListener('change',()=>{lang=words[$('language').value]?$('language').value:'pt';render();});
$('request').addEventListener('submit', e=>{ e.preventDefault(); if(stage!=='request'||!client)return; void run(async()=>{
 const value=normalizeEmail($('email').value); if(!value)return;
 try { await client.request(value); email=value; resendAt=Date.now()+60000; setTimeout(render,60010); changeStage('verify',13); }
 catch { msg=13; }
});});
$('verify').addEventListener('submit', e=>{ e.preventDefault(); if(stage!=='verify'||!client)return; void run(async()=>{
 const code=$('code').value; $('code').value=''; if(!validCode(code)){msg=14;return;}
 try { await client.verify(email,code); changeStage('reset'); } catch {msg=14;}
});});
$('reset').addEventListener('submit', e=>{e.preventDefault();if(stage!=='reset'||!client)return;void run(async()=>{
 const pass=$('password').value, confirmation=$('confirmation').value;
 if(!validPassword(pass,confirmation)){msg=16;return;}
 $('password').value=$('confirmation').value='';
 try { const result=await client.update(pass,confirmation); wipe(); $('email').value=''; changeStage('done',result.revoked?18:19); }
 catch(error){if(error.message==='expired'){wipe();changeStage('request',23);}else msg=17;}
});});
$('restart').addEventListener('click',()=>{if(busy)return;wipe();changeStage('request');});
window.addEventListener('pagehide',wipe);
window.addEventListener('pageshow',e=>{if(e.persisted){wipe();changeStage(client?'request':'off');}});
render();
try {
 const res=await fetch('/api/me',{method:'GET',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw new Error('unavailable');
 client=makeRecoveryClient((await res.json()).publicConfig);
 changeStage('request');
} catch {changeStage('off');}
