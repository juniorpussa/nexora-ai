// Reuse the same Supabase project and auth SDK as the main NEXORA studio.
// No password is sent to the creative route or stored by this module.
export function createNexoraAuth({fetchImpl, loadSdk}) {
  let clientPromise=null;
  function client() {
    if(!clientPromise)clientPromise=(async()=>{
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
      return sdk.createClient(url.href.replace(/\/+$/,""),String(config.supabaseAnonKey).trim(),
        {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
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
      if(error)throw Error("Não foi possível entrar. Confira o e-mail e a senha ou tente novamente mais tarde.");
      if(!data?.session?.access_token)throw Error("A conta não retornou uma sessão válida.");
      return true;
    }
  };
}
