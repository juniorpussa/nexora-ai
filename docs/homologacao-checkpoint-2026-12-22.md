# NEXORA — checkpoint de homologação (22/12/2026)

- Preview do commit 70ae13b implantado e validado visualmente: apresentação, demo 10 s, botão Studio e resposta NX_RELEASE_LOCKED com charged=0.
- Projeto Supabase de staging existente no plano gratuito, distinto de produção. Perfis, créditos e jobs presentes; migração Budget Guard aplicada exclusivamente no staging pelo proprietário.
- Resultado SQL: reserva com teto zero recusada por budget; pool_cents=0, run_cents=0, unparsed=0; anon sem EXECUTE e service_role com EXECUTE. Nenhuma geração externa realizada.
- Proprietário informou ter substituído as três variáveis Supabase apenas em Preview. URL imutável da implantação anterior ainda apontava ao banco antigo. Nova implantação deve ser verificada antes de autenticar ou liberar operação; não reutilizar URL anterior.
- Manter NEXORA_RELEASE_MODE locked até conferir isolamento e preparar o usuário piloto. Confirmar tarifas e teto antes de qualquer API paga.
- Pendência pré-lançamento: migrar compatibilidade de API keys Supabase para publishable/secret (legadas previstas para descontinuação no início de 2027), sem desativar chaves de produção antes de homologar.
