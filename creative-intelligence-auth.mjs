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

