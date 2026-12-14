# V10.1 • Homologação isolada

Use um checkout limpo do PR. Não vincule o projeto Pages de produção. Não crie recursos pagos. Verifique espaço e transferência disponíveis no plano gratuito antes de baixar objetos. Se não houver outro projeto Supabase disponível, mantenha o ensaio local.

## Cópia privada

1. Identifique a referência do projeto existente em NX_PROD_REF. Em máquina confiável com cliente PostgreSQL compatível, configure PGHOST direto ou pooler de sessão, PGPORT=5432, PGUSER, PGPASSFILE privado, PGSSLMODE=verify-full e PGSSLROOTCERT. Não redefina a senha. Use NX_BACKUP_DIR em volume privado persistente fora do Git e NX_GPG_FINGERPRINT da chave pública verificada do responsável pela restauração. Mantenha a chave privada separada.
2. Confira o inventário de schemas, extensões, políticas e permissões da conta de backup. Registre separadamente configurações de Auth, SMTP, redirects, provedores, funções e referências no cofre. Pause gravações durante a cópia consistente entre banco e objetos. Não interrompa produções ativas. Forneça NX_STORAGE_KEY do projeto pelo cofre para baixar arquivos privados. Execute `timeout 3600 ops/backup.sh`. Erros ou ausência de SHA256SUMS invalidam a cópia. O dump inclui os schemas acessíveis, inclusive dados de Auth. A exportação de roles exclui senhas. Objetos atuais são gravados sequencialmente em tar com metadados e hashes, sem histórico de versões.
3. No diretório gerado execute `sha256sum -c SHA256SUMS`. Em máquina isolada, use `set -o pipefail` e `gpg -d postgres.dump.gpg | pg_restore -l`. Confira auth.users, auth.identities, profiles, credit_ledger e tabelas de produções existentes. Restaure em instância descartável compatível com as extensões e roles de origem, com serviços externos desativados. Use `gpg -d postgres.dump.gpg | pg_restore -1 -d banco_descartavel` somente após conferir o destino. Nunca sobreponha schemas gerenciados no serviço ativo. Compare contagens, saldos individuais, lançamentos, hashes de linhas e estados da fila com a origem. Compare cada par .json/.bin no tar decifrado com objects.jsonl e SHA-256. Guarde segunda cópia criptografada. Não leve dados reais para o Preview.

## Ensaio e staging

- Execute `timeout 150 ops/rehearse.sh` e `python3 -B ops/test_storage.py`. O primeiro cria um PostgreSQL 17 descartável sem rede com dados fictícios. As duas mensagens ERROR esperadas exercitam conflito de função e reaplicação.
- Para o projeto vazio nexora-v101-staging, confira a referência **sslzzblmyiggkyavuxrm** no SQL Editor. Execute uma única vez o arquivo inteiro [staging_v101.sql](../supabase/staging_v101.sql) como postgres. Aguarde “V10.1 staging OK”. O SQL não identifica a referência do projeto por conta própria. Recusa usuários, tabelas públicas, buckets ou políticas de objetos preexistentes. Se houver conflito, pare e investigue sem apagar dados. Não combine com migration.sh ou migrações avulsas. O script antigo atende instalações anteriores.
- O perfil nasce na primeira chamada autenticada a GET /api/me com quatro créditos de teste. A biblioteca usa versões JSON no bucket privado nx-private em <uid>/products/. A fila usa <uid>/input/ e <uid>/output/. O banco não executa FFmpeg. Rode `timeout 100 ops/test-staging.sh` para validar o arquivo em PostgreSQL 17 descartável com interfaces Auth e Storage simuladas.
- Em Linux persistente injete NX_STAGE_KEY (service role exclusiva de staging) via cofre. Execute `docker compose -f ops/compose.yaml up -d --build` e `docker compose -f ops/compose.yaml logs -f render`. Não exponha o daemon Docker. Comece com um trabalho simultâneo.
- No Pages use projeto Direct Upload separado nexora-v101-staging com Cloudflare Access restringindo previews aos testadores. Configure no Preview SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY apenas de staging. Não cadastre chaves pagas. Com Wrangler 4, Node 24, CLOUDFLARE_ACCOUNT_ID e CLOUDFLARE_API_TOKEN de Pages, execute `ops/stage.sh preview`. O script local padrão usa chaves fictícias. O Compose e a prévia apontam exclusivamente para sslzzblmyiggkyavuxrm. A prévia inclui só GET /api/me e arquivos públicos. Autorize apenas a URL exata de teste em Auth. Confira login, isolamento entre duas contas sintéticas, biblioteca, retomada e render com mídia de teste. A geração remota paga está excluída.
- Em falha restrinja o Preview, aguarde trabalhos ativos e pare o worker com `docker compose -f ops/compose.yaml stop`. Preserve fila, bucket e registros para reconciliação. Não use scripts de exclusão. Nenhuma etapa promove para main ou migra produção.

## Evidência local • 13/12/2026

- PostgreSQL 17 Alpine em Docker, pg_dump e pg_restore reais. Impressões digitais iguais antes e depois nas cinco tabelas sintéticas. Rollback padrão, falha deliberada com reversão da permissão e do bucket, commit e bloqueio da segunda aplicação passaram.
- Dois testes Python passaram para cópia simulada de Storage, incluindo hash, tamanho e caminhos.
- Wrangler 4.173.1 local respondeu 200 em / e /api/me e 403 em POST generate, checkout e webhook.
- Docker Compose validado com valores fictícios. Worker em Docker sem rede com 2 CPUs e 4 GiB concluiu a reserva, render FFmpeg, FFprobe, upload e conclusão em 11.400 ms com Storage e PostgREST simulados. Esse tempo cobre apenas o teste do worker.
- Sem acesso ao banco remoto, à conta Pages ou a um host persistente. O backup criptografado real e a homologação externa seguem pendentes.

## Piloto técnico no Preview

Após ativar o Preview e o worker, use Node 24 e FFmpeg em máquina autorizada. Execute fora do checkout para manter a mídia privada. Use uma conta sintética confirmada de staging com NX_TEST_EMAIL e NX_TEST_PASSWORD no cofre. Se o Cloudflare Access exigir autenticação de serviço, configure NX_ACCESS_ID e NX_ACCESS_SECRET de uma política limitada ao Preview. O piloto não precisa da service role.

```sh
timeout 1500 node /caminho/nexora-ai/ops/pilot.mjs /caminho/clip-aprovado.mp4
```

Use um MP4 vertical 9:16 de 10 segundos com áudio, até 50 MiB. O primeiro GET valida a URL pública do Supabase antes do login. O piloto confere a identidade pelo Pages, envia o vídeo, áudio e plano, enfileira uma vez, acompanha o trabalho, baixa o MP4, confere codecs, resolução, duração e FPS e encerra a sessão local. Os objetos ficam disponíveis na conta de teste e consomem cota de Storage. Em interrupção consulte o ID antes de iniciar outro piloto. Esta verificação técnica não gera um comercial novo.

Validação sem rede no repositório: `timeout 25 node tests/pilot.mjs` usa HTTP simulado e FFmpeg/FFprobe reais. A opção `--local` após o caminho de entrada em pilot.mjs verifica apenas o arquivo e a preparação de áudio, exigindo o formato final.

## Operação do worker de homologação

O worker consulta a fila via HTTPS de saída. Não necessita domínio ou porta de entrada. O processo no ambiente Codex atende testes enquanto a instância e o proxy estão ativos. Não há garantia de que a instância permaneça disponível. Pages Functions não executa este binário FFmpeg e um job de CI por tempo limitado não é um daemon.

A alternativa sem nova mensalidade é reutilizar uma máquina Linux ligada continuamente, com Docker Compose v2 recente e acesso HTTPS a sslzzblmyiggkyavuxrm.supabase.co. A configuração limita o contêiner a 2 CPUs, 4 GiB e uma renderização simultânea. Reserve memória para o sistema além desse limite. Energia e tráfego dependem da infraestrutura. Nenhum host permanente já autorizado foi identificado nesta instância.

1. No host controlado, use o checkout revisado da branch do PR. Injete NX_STAGE_KEY via cofre no processo Compose, sem colocar o valor no terminal, Git, imagem ou logs. O segredo HTTP vinculado ao proxy do Codex não é uma chave portátil. O Compose fornece a chave como arquivo e o worker limita o ambiente de FFmpeg e FFprobe.
2. Verifique `docker compose -f ops/compose.yaml config -q` e execute `docker compose -f ops/compose.yaml up -d --build --wait --wait-timeout 150`. Confirme que o daemon Docker inicia no boot. A política unless-stopped reinicia processos que saem. Um contêiner unhealthy por si só não é reiniciado pelo Docker.
3. Confira `docker compose -f ops/compose.yaml ps`. O monitor testa a última consulta bem-sucedida da fila. Após 90 s ocioso sem consulta ou 15 min ocupado sem nova consulta o teste falha. Em falha, examine conexão, espaço e fila antes de reiniciar. A fila retoma uma reserva vencida até a terceira tentativa. Não reenvie entradas só porque o navegador foi fechado.
4. Valide com uma conta de teste, confira o arquivo com FFprobe e mantenha um único worker ativo após a transição. Para trocar a chave, espere a fila esvaziar e recrie o contêiner com o novo segredo. Revogue o acesso anterior após verificar a troca.

## Segurança do Preview

Execute `node ops/audit-preview.mjs` com acesso à API Cloudflare do projeto e ao alias de Preview. O script verifica a configuração, a primeira página do histórico e indicadores de credenciais em arquivos públicos. A varredura não substitui os logs de auditoria da conta.

Antes da homologação final, substituir o token exposto por um token limitado a Pages na conta de teste, revogar o anterior e trocar a senha exposta no projeto afetado, atualizando os consumidores autorizados. Identificar o projeto antes de qualquer troca. Não executar alterações de produção neste fluxo. Revisar os eventos desde a primeira exposição, incluindo criação de tokens, alterações de permissões, variáveis, deployments e acessos ao banco. A ausência de acesso aos logs não comprova ausência de uso indevido.

**Bloqueio atual.** Antes de iniciar o Compose ou publicar uma nova prévia, confirmar a rotação de ambas as credenciais expostas e a invalidação das antigas. Somente após essa revisão, na sessão de operação, definir NX_ROTATION_CONFIRMED com o valor `cloudflare-and-db`. O bloqueio do script de Preview é uma declaração operacional explícita, não uma prova criptográfica de revogação. O worker já em execução não foi atualizado nesta rodada.
