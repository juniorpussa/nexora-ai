import {createNexoraRecovery} from "./creative-intelligence-auth.mjs";
const $=id=>document.getElementById(id);
const msg=(value,kind="")=>{$("status").textContent=value;$("status").className=kind;};
let sent=false,busy=false,recovered=false,completed=false;
// The recovery SDK handles the link. We do not read, copy, send or log its tokens.
const isCallback=location.hash.includes("type=recovery")||location.hash.includes("access_token=")||location.hash.includes("error=")||new URLSearchParams(location.search).has("code")||new URLSearchParams(location.search).has("error");
function loadSdk(){
  return new Promise((resolve,reject)=>{
    if(window.supabase?.createClient){resolve(window.supabase);return;}
    const script=document.createElement("script");
    script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    script.async=true;script.referrerPolicy="no-referrer";
    const timer=setTimeout(()=>{script.remove();reject(Error("Serviço de acesso indisponível."));},15000);
    script.onload=()=>{clearTimeout(timer);if(window.supabase?.createClient)resolve(window.supabase);else reject(Error("Serviço de acesso indisponível."));};
    script.onerror=()=>{clearTimeout(timer);reject(Error("Serviço de acesso indisponível."));};
    document.head.append(script);
  });
}
const recovery=createNexoraRecovery({fetchImpl:(...args)=>fetch(...args),loadSdk,origin:location.origin,onRecovery:valid=>{
  if(completed)return;
  recovered=valid;
  $("requestForm").hidden=valid;
  $("updateForm").hidden=!valid;
  if(valid){
    $("title").textContent="Defina sua nova senha";
    $("intro").textContent="O link foi validado pelo serviço de autenticação. Digite sua nova senha somente nesta página.";
    msg("Link validado.","ok");
  }else{
    $("title").textContent="Recuperar minha senha";
    $("intro").textContent="Solicite um link para o e-mail cadastrado na NEXORA.";
    $("send").disabled=sent;
    msg("Sessão de recuperação encerrada. Solicite um novo link se necessário.","error");
  }
}});
if(isCallback){$("requestForm").hidden=true;msg("Validando o link de recuperação…");}
$("requestForm").addEventListener("submit",async e=>{
  e.preventDefault();if(sent||busy||recovered)return;
  busy=true;$("send").disabled=true;msg("Solicitando o link de recuperação…");
  try{
    await recovery.send($("email").value);
    sent=true;msg("Solicitação aceita. Se o endereço estiver cadastrado, o link chegará por e-mail. Confira a caixa de entrada e o spam.","ok");
  }catch(error){msg(error.message,"error");}
  finally{busy=false;$("send").disabled=sent;}
});
$("updateForm").addEventListener("submit",async e=>{
  e.preventDefault();if(busy||!recovered||completed)return;
  busy=true;$("update").disabled=true;
  try{
    await recovery.update($("password").value,$("confirmation").value);
    completed=true;$("title").textContent="Senha alterada";$("intro").textContent="Sua conta continua a mesma.";
    $("updateForm").hidden=true;$("requestForm").hidden=true;
    msg("Senha atualizada com sucesso. Volte aos criativos para continuar.","ok");
  }catch(error){msg(error.message,"error");}
  finally{$("password").value="";$("confirmation").value="";busy=false;$("update").disabled=completed;}
});
try{
  await recovery.prepare();
  if(!isCallback){$("send").disabled=false;msg("");}
  else if(!recovered){
    setTimeout(()=>{
      if(!recovered&&!completed){$("requestForm").hidden=false;$("send").disabled=false;msg("O link não foi validado. Pode estar vencido ou ter sido redirecionado incorretamente. Solicite outro apenas se necessário.","error");}
    },5000);
  }
}catch(error){msg(error.message,"error");}
