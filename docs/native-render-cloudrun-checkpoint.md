# Cloud Run — checkpoint técnico e contrato da próxima etapa (2027-01-01)

## Evidência técnica — implantada e homologada somente para a tarefa sintética

Projeto `nexora-motion`, região `us-central1`, job privado temporário `nexora-render-check`, revisão do renderizador `077347d7f78f4385e8807ddfae1f77991fd2359a`. Uma execução, sem tentativas automáticas, 2 vCPU e 4 GiB. O registro apresentado pelo titular indica `NEXORA_CLOUD_RUN_EXECUTION_OK`, `NATIVE_FINISH_RESULT`:

- 10 s, 1080 × 1920, 300 quadros a 30 FPS, AAC estéreo 48 kHz, 295526 bytes.
- Cinco posições de whoosh (1,5; 3; 4,5; 6; 7,5 s), 4 blocos de legenda, PT, perfil nexora-av-v2.
- AAC codificado: -16,22 LUFS-I / -11,07 dBTP. Dados artificiais, não prova de qualidade de voz, música, cenas, fidelidade ou paridade comercial. Os ativos do teste não são ativos de produção.
- A captura mostra início da execução em 59,5 s (provisionamento, não tempo total de render). O job terminou; não há servidor continuamente processando.
- Conta de avaliação: painel mostrou R$ 1.940,88 de crédito e 90 dias, com expiração em 02/04/2027. Não implica custo zero permanente. Não houve upgrade autorizado. Compute por execução, imagem armazenada e tráfego podem consumir créditos/cota; conferir faturamento. Manter repositório de verificação somente até a próxima implantação planejada ou remover sua imagem/ tarefa específica após guardar evidências. Nunca excluir projeto, dados de produção ou credenciais de outros serviços.
- O job não é endpoint de cliente, não contém dados reais, chave Supabase ou integração com o Studio. Nenhuma API de geração paga utilizada.

## Fila privada — validação isolada aprovada; implantação pendente

A proposta SQL `supabase/migrations/20270101123000_native_render_queue.sql` é aditiva; não altera créditos, outras tabelas, buckets privados, frontend, endpoints ou workers atuais. Ela depende da tabela real public.profiles, já usada no mecanismo de créditos e nas auditorias anteriores. Não é um serviço completo.

- Apenas RPCs de servidor, nenhuma permissão de cliente (anon/authenticated); tabela com RLS, nenhuma política de cliente. A API futura deve obter o proprietário exclusivamente do JWT verificado; jamais confiar em owner_id do corpo/URL. As funções SQL são chamadas por um coordenador de confiança, não por cliente ou processo FFmpeg.
- Identidade por proprietário + SHA-256 dos bytes exatos do manifesto, vídeo base, voz, música quando existente e revisão de render. O helper de integridade em `tools/native-render-input-integrity.cjs` usa nomes fixos, limites de tamanho, diretório privado, recusa links e compara os hashes. Foi testado localmente (8/8 testes de contrato). O checksum garante identidade dos bytes, não comprova autoria, licença, fidelidade, existência da transcrição ASR nem proteção contra escritor concorrente: o coordenador precisa validar tudo e manter diretório exclusivo. A revisão fixa inclui os ativos de código da versão; o pacote real deverá confirmar seus hashes, inclusive efeito e fonte aprovados.
- Uma tarefa ativa por proprietário, chamada idempotente para os mesmos bytes; até dois leases globais ativos, validade de 10 minutos. Uma única tentativa, sem nova cobrança e sem retry automático. Tarefas expiradas são marcadas como falhas pelo reconciliador, não redisparadas. Idempotência cobre a fila, não garante uma única chamada Cloud Run; disparos duplicados devem sair antes de acessar mídia se não adquirirem o lease. Não usar lease expirado como autorização; confirmar execução física terminou antes de liberar capacidade de compute. Timeout do Cloud Run e reconciliação são dependências da implantação.
- O resultado deve ser carregado em private media com criação exclusiva no caminho derivado servidor/proprietário/job/lease e verificado antes de marcar sucesso. O banco não verifica a existência do objeto; o controlador precisa fazê-lo, sem confiar na URL do cliente. O caminho da saída é `<owner UUID>/native-render/<job UUID>/<lease UUID>.mp4` dentro de nexora-private-media (subprefixo proposto, não provisionado). Nenhum link público persistente.
- A função de status exige proprietário e ID da tarefa; não retorna lease token. Se a resposta de conclusão for perdida, consultar estado autorizado antes de tentar novamente. Não substituir resultado de outra execução; limpar órfãos apenas após reconciliação comprovada, sem tocar biblioteca existente.
- 01/01/2027, 12:36 BRT: titular executou `tests/validate-native-render-queue.sh` no Cloud Shell contra PostgreSQL 16 Alpine descartável. Captura comprova `COMMIT` da migração nesse banco, `NATIVE_RENDER_QUEUE_SQL_OK`, `ROLLBACK` dos fixtures e `NEXORA_NATIVE_QUEUE_POSTGRES_OK` (inclui idempotência concorrente e limite de dois claims). Aviso de locale é do ambiente Alpine isolado, não falha. Produção Supabase não foi alterada. Aprovação técnica para incorporar arquivos inativos; migração real, dispatch e ativação permanecem bloqueados até preflight e integração.

## Próxima integração, preservando produção

1. SQL/permissões/concorrência validados em PostgreSQL isolado; ainda conferir schema e privilégios reais sem alterar produção, amarrar o manifesto gerado do servidor a objetos privados comprovadamente do mesmo proprietário. Não aproveitar fila/buckets antigos.
2. Implementar controlador autenticado que persiste job, dispara tarefa privada via IAM com escopo mínimo, mantém limite de chamadas e reconcilia falha/timeout sem novo débito. Escolher credencial de curta duração; nenhuma chave de serviço Google/Supabase ou lease em frontend. Implementar worker com separação de processo de mídia e coordenação; comprovar proteção do subprocesso e egress. O Cloud Run de teste não prova sandbox real.
3. Implementar ASR independente do navegador, vinculado aos bytes da narração e timestamps reais; validar mismatch e idiomas. Reusar ativos aprovados PT/EN/ES, sem geração paga não autorizada.
4. Upload privado, status e download autorizados, retomada após fechar aba, interrupção e estorno idempotente. Validar que render sem mais geração não consome créditos adicionais. Preservar fallback atual.
5. Homologar paridade técnica/visual/sonora dos ativos reais aprovados, custo por saída (compute + armazenamento + tráfego + provedores autorizados), mobile autenticado físico, fila, isolamento e rollback; somente depois opt-in limitado e monitoramento. Não liberar checkout nesta etapa.

## Outras pendências registradas no lançamento

Ver `docs/launch-2027-01-01.md` para evidência por área: segurança HTTP/contas e recuperação negativa, backup/restauração, DMARC e callbacks/canonical, publicação e confirmação real nas quatro redes, PT/EN/ES, mobile físico, custo/margem e checkout internacional por último. O domínio já tem site publicado, mas ainda não equivale a liberação comercial.

