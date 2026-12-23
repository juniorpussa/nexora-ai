# NEXORA — checkpoint de homologação (22/12/2026)

- Preview do commit 70ae13b implantado e validado visualmente: apresentação, demo 10 s, botão Studio e resposta NX_RELEASE_LOCKED com charged=0.
- Projeto Supabase de staging existente no plano gratuito, distinto de produção. Perfis, créditos e jobs presentes; migração Budget Guard aplicada exclusivamente no staging pelo proprietário.
- Resultado SQL: reserva com teto zero recusada por budget; pool_cents=0, run_cents=0, unparsed=0; anon sem EXECUTE e service_role com EXECUTE. Nenhuma geração externa realizada.
- Proprietário informou ter substituído as três variáveis Supabase apenas em Preview. URL imutável da implantação anterior ainda apontava ao banco antigo. Nova implantação deve ser verificada antes de autenticar ou liberar operação; não reutilizar URL anterior.
- Manter NEXORA_RELEASE_MODE locked até conferir isolamento e preparar o usuário piloto. Confirmar tarifas e teto antes de qualquer API paga.
- Pendência pré-lançamento: migrar compatibilidade de API keys Supabase para publishable/secret (legadas previstas para descontinuação no início de 2027), sem desativar chaves de produção antes de homologar.

## Isolamento confirmado e piloto zero
- Deploy 925a32d: configuração pública do preview confirma o banco de staging; produção permanece em outro projeto. Rota de geração respondeu NX_RELEASE_LOCKED, charged=0.
- Alias estável confirmado por navegação e configuração pública: o Cloudflare encurtou a branch para nexora-release-candidate-202. Usar o alias exibido no painel, não o hash imutável, para a configuração de host do piloto.
- Conta de homologação exclusiva criada pelo proprietário no staging. UID cadastrado apenas nas variáveis de ambiente, nunca neste documento.
- Proprietário informou ter salvo as sete variáveis do piloto; orçamento global e por execução iguais a zero; nenhum passo de geração permitido; sem tarifa confirmada. Verificar acesso autenticado, recusa de terceiros e bloqueio de custo na nova implantação antes de qualquer alteração de limite.
