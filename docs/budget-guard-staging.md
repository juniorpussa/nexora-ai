# NEXORA — Budget Guard V5, integração de homologação
22/12/2026 | base 7905b838ba37d2eff32a08099111482a00ae2d19 | branch de teste `nexora-budget-guard-staging`.
**Status: Pendente de implantação.** Nenhum deploy, alteração de produção, migração remota, geração paga ou troca dos modelos aprovados.
## Achados
- O motor V5 já grava reservas em `nx_v5_jobs`; o modo anterior usa soma em lista REST e admite configurações desligadas, além de permitir bypass do teto ao administrador.
- Uma lista REST pode ser truncada pelo limite de linhas do PostgREST. A função nova agrega no banco e aplica um lock transacional global antes de verificar e inserir a reserva. Mantém as linhas já existentes.
- HTTP 429/5xx e respostas de rede ambíguas podem ocultar um envio aceito. Modo novo mantém a reserva e evita a retentativa HTTP automática. Solicita estorno de créditos no fluxo existente, mas não afirma que o estorno foi confirmado.
## Integração proposta
- Executar migração SQL apenas num banco de homologação que já tenha `nx_v5_jobs.sql`. RPCs são SECURITY INVOKER, disponíveis apenas a service_role. A função de rollback remove somente as duas RPCs e conserva contabilidade.
- Sem `V5_BUDGET_GUARD_STRICT=1`, as rotas existentes mantêm comportamento anterior. Não ativar em produção ainda.
- Com a flag: informar explicitamente `V5_USD_BUDGET`, `V5_USD_PER_RUN` (USD, centavos; zero significa bloqueio de gastos externos), e `V5_BUDGET_RATES_JSON` no servidor. Estrutura: `{"confirmed":true,"validUntil":"(ISO-8601 futura, validade autorizada)","stepUsd":{"video_b2":"(valor autorizado com até 2 casas)"}}`. Apenas etapas com custo conhecido, positivo e confirmado são elegíveis; mockup FLUX requer chave "mockup:flux2". Não preencher com valores fictícios.
- O responsável deve validar upper bounds por etapa, incluindo carga/armazenamento e valores de resolução/duração, antes da ativação. A tabela antiga não constitui cotação atual. Flag estrita não ignora o teto do admin, nem permite preço desconhecido/vencido.
- Preservar prompts, modelos, vozes, trilhas, interface, cache e política de créditos. O servidor só regula autorização para o passo V5 já selecionado, sem alterar qualidade ou selecionar um modelo diferente.
## Testes
`node tests/v5-budget-guard-sql.cjs` e `node tests/v5-budget-guard-server.cjs`, com PGlite local (`npm install --prefix /tmp/nexora-budget-pg @electric-sql/pglite@0.3.15`; ou NX_PG apontando para a instalação). Sem credenciais e sem rede nas verificações. Teste do handler intercepta TODO fetch e usa PostgreSQL local para RPCs do guard. Testes de papel e agregação reais, fornecedor/banco de créditos simulados. `node tests/run.js` para regressão existente.
## Limites e próximos passos
- Proteção restrita ao caminho V5, não a todos os endpoints pagos (narração, avulsos, motor legado, creative studio etc.).
- Limite por produção é por ID de sessão assinado (prefixo de 8 caracteres, estrutura legada): nova sessão pode reiniciar esse limite, mas não o pool global. Não declarar garantia de produção única entre sessões.
- O teto trata estimativas/reservas, não fatura efetiva do provedor. Falhas incertas exigem conciliação manual da reserva; sessões duplicadas/retentativas manuais não são idempotência end-to-end; o estorno existente também não tem confirmação transacional. Precisamos ledger de cobrança real, reconciliação e chave idempotente do fornecedor antes da liberação comercial.
- O lock está no Postgres, mas testes em memória não reproduzem servidores/conexões concorrentes independentes. Validar concorrência em homologação isolada e suspender todas rotas/versões que ainda escrevem no ledger sem esse lock ao ativar estrito. O cliente atual usa concorrência adaptativa própria; não alterada aqui.
- Antes de publicar, validar acesso RPC via PostgREST, ambiente/flags, qualidade de todos os fluxos, reconciliação, e o orçamento real aprovado. Não fazer renders pagos sem autorização expressa.
