// Reuse the same Supabase project and auth SDK as the main NEXORA studio.
// Passwords are sent only to the authentication provider via its official SDK.
async function loadConfigAndSdk(fetchImpl,loadSdk){
      const response=await fetchImpl("/api/me",{method:"GET",cache:"no-store"});
      const body=await response.json().catch(()=>null);
      if(!response.ok||!body?.publicConfig?.supabaseUrl||!body?.publicConfig?.supabaseAnonKey)
        throw Error("A configuração de acesso não está disponível neste ambiente.");
      const config=body.publicConfig;
      const url=new URL(String(config.supabaseUrl).trim());
      if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash)
        throw Error("Configuração de acesso inválida.");
      const sdk=await loadSdk();
      if(typeof sdk?.createClient!=="function")throw Error("Não foi possível carregar a autenticação.");
      return {sdk,url:url.href.replace(/\/+$/,""),key:String(config.supabaseAnonKey).trim()};
}

export function createNexoraAuth({fetchImpl, loadSdk}) {
  let clientPromise=null;
  function client() {
    if(!clientPromise)clientPromise=(async()=>{
      const {sdk,url,key}=await loadConfigAndSdk(fetchImpl,loadSdk);
      return sdk.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
    })().catch(error=>{clientPromise=null;throw error;});
    return clientPromise;
  }
  return {
    async getAccessToken(){
      const sb=await client();
      const {data,error}=await sb.auth.getSession();
      if(error)throw Error("Sua sessão não pôde ser recuperada. Entre novamente.");
      return data?.session?.access_token||"";
    },
    async signIn(email,password){
      const sb=await client();
      const {data,error}=await sb.auth.signInWithPassword({email,password});
      if(error){
        // Classify only allowlisted provider codes; never display raw auth text or credentials.
        const code=String(error.code||"");
        const status=Number(error.status||0);
        if(code==="invalid_credentials")throw Error("E-mail ou senha não reconhecidos pela NEXORA. Use as credenciais da sua conta NEXORA, não necessariamente as do e-mail.");
        if(code==="email_not_confirmed")throw Error("O e-mail da conta NEXORA ainda precisa ser confirmado.");
        if(code==="over_request_rate_limit"||status===429)throw Error("Limite de tentativas de acesso atingido. Aguarde antes de tentar novamente.");
        if(error.name==="AuthRetryableFetchError"||status>=500)throw Error("O serviço de autenticação está temporariamente indisponível. Nenhuma imagem foi gerada.");
        throw Error("Não foi possível entrar. O serviço de autenticação não identificou a causa. Nenhuma imagem foi gerada.");
      }
      if(!data?.session?.access_token)throw Error("A conta não retornou uma sessão válida.");
      return true;
    }
  };
}

// Isolated recovery flow. Only the provider's verified PASSWORD_RECOVERY event
// opens the password form, never a normal login or a query-string flag.
export function createNexoraRecovery({fetchImpl,loadSdk,origin,onRecovery}){
  const redirectTo=new URL("/nexora-password-recovery",origin).href;
  let clientPromise=null,recoveryUser=null;
  function client(){
    if(!clientPromise)clientPromise=(async()=>{
      const {sdk,url,key}=await loadConfigAndSdk(fetchImpl,loadSdk);
      // Implicit recovery links can be opened in the user's normal browser,
      // even when the request originated in a different browser.
      const sb=sdk.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"implicit"}});
      sb.auth.onAuthStateChange((event,session)=>{
        if(event==="PASSWORD_RECOVERY"&&session?.user?.id&&session?.access_token){
          recoveryUser=session.user.id;onRecovery?.(true);
        }else if(event==="SIGNED_OUT"||(recoveryUser&&session?.user?.id!==recoveryUser)){
          recoveryUser=null;onRecovery?.(false);
        }
        // No asynchronous provider call from inside the auth callback.
      });
      return sb;
    })().catch(error=>{clientPromise=null;throw error;});
    return clientPromise;
  }
  return {
    async prepare(){await client();},
    async send(email){
      const sb=await client();
      const {error}=await sb.auth.resetPasswordForEmail(email.trim(),{redirectTo});
      if(error){
        if(error.status===429||error.code==="over_email_send_rate_limit"||error.code==="over_request_rate_limit")
          throw Error("Limite de envios atingido. Aguarde; não haverá novo envio automático.");
        throw Error("O serviço de autenticação não confirmou o envio. Nenhuma nova tentativa será feita automaticamente.");
      }
      return true; // Provider acceptance does not establish account existence or mail delivery.
    },
    async update(password,confirmation){
      if(!recoveryUser)throw Error("Abra o link válido de recuperação recebido por e-mail.");
      if(password!==confirmation||password.length<12)throw Error("Escolha uma nova senha de pelo menos 12 caracteres e confirme-a.");
      const sb=await client();
      const {data,error:sessionError}=await sb.auth.getSession();
      if(sessionError||data?.session?.user?.id!==recoveryUser||!data.session.access_token)
        throw Error("Link de recuperação inválido ou sessão expirada. Não foi alterada nenhuma senha.");
      const {error}=await sb.auth.updateUser({password});
      if(error)throw Error("A nova senha não foi confirmada. Confira os requisitos ou obtenha um novo link.");
      recoveryUser=null;
      return true;
    }
  };
}
