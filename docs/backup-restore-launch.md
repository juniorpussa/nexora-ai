# Backup e restauração — NEXORA.AI

## Estado e limites
Rotina versionada, não ativada na produção. O teste usa SQL e objetos fictícios, mas criptografia, descriptografia, verificação SHA-256 e rejeição de corrupção reais. O plano gratuito do Supabase não oferece backups diários automáticos: cópias lógicas independentes são necessárias. Os objetos de Storage não estão no dump SQL. O utilitário copia todos os buckets acessíveis, exige os buckets NEXORA conhecidos e confere o inventário antes/depois e os bytes remotamente. Não chama nenhuma função de escrita/restauração remota. O backup contém dados sensíveis (inclusive usuários, mídia e possíveis credenciais persistidas); **jamais** colocar dumps em Git, Pages, Library, chat ou artefatos públicos.

## Pré-requisitos operacionais
- Host Linux/WSL confiável, com volume criptografado e acesso à rede oficial Supabase; Python >=3.10, Supabase CLI v3 compatível com `db dump --remote=<project-ref>` e seus pré-requisitos, rclone, OpenSSL 3.x.
- Configurar o acesso ao projeto de produção já existente (ref do Dashboard). CLI: token Supabase em `SUPABASE_ACCESS_TOKEN`, senha daquele banco em `SUPABASE_DB_PASSWORD`; nunca enviar essas credenciais por chat. Usar ambiente seguro/gerenciador de segredos, não gravar em script ou repositório. Se a CLI requerer projeto vinculado, vincular separadamente no ambiente privado e conferir o ref antes de executar.
- Gerar uma credencial S3 dedicada nas configurações de Storage do mesmo projeto, manter apenas em ambiente protegido (`NEXORA_BACKUP_S3_ACCESS_KEY`, `NEXORA_BACKUP_S3_SECRET_KEY`, `NEXORA_BACKUP_S3_REGION`). Essas chaves dão acesso amplo a objetos e ignoram RLS; restritas ao host de backup, revogar/rotacionar de forma controlada. O endpoint será construído com o ref explicitamente fornecido, não outro remote rclone.
- Certificado RSA exclusivo para criptografia de backup e chave privada PKCS#8 criptografada com senha forte única, armazenada com modo 0600. Guardar cópia protegida da chave em local separado do backup; sem a chave e senha não há restauração. Não enviar a chave ao GitHub nem à hospedagem. Uso da senha por variável `NEXORA_BACKUP_KEY_PASSPHRASE` exclusivamente no host confiável. Obter a impressão digital SHA-256 do certificado e conferir fora do canal. Certificado expirado impede nova cópia, preservar chave antiga para recuperação.
- Destino existente, fora do repositório, diretório 0700 em volume criptografado. Reservar espaço suficiente para objetos + SQL + arquivo cifrado. A rotina usa temporários privativos e remove após execução, mas exclusão convencional não garante apagamento físico em SSD. O diretório não pode estar publicado pelo site. Avaliar quota de egress: a verificação de bytes lê os objetos novamente e pode consumir transferência.

## Execução
Com acesso e chave já configurados no ambiente do host, executar primeiro o mesmo comando abaixo substituindo `create` por `preflight`. O preflight é exclusivamente local: confere dependências, variáveis necessárias, destino privado, fingerprint, validade do certificado e a correspondência da chave pública com a chave privada protegida. Não chama o Supabase ou S3, não cria arquivos de backup e não demonstra conectividade, consistência nem restauração. Só prosseguir para `create` após o preflight passar; ambos exigem os mesmos argumentos.

Executar:
```bash
python tools/nexora-backup.py create \
  --project REF_REAL_DO_PROJETO \
  --output /caminho/privado/backups \
  --certificate /caminho/privado/backup-cert.pem \
  --private-key /caminho/privado/backup-key.pem \
  --fingerprint IMPRESSAO_SHA256_SEM_DOIS_PONTOS
```
O programa exige as credenciais, valida o certificado, gera dumps de roles/schema/dados conforme procedimento Supabase, baixa todos os objetos, valida inventários e conteúdo, cifra em CMS AES-256-GCM por chave pública (sem criar tar plaintext), e verifica a cópia após descriptografia. Resultado: `.tar.gz.cms` certificado e sidecar SHA-256. Falha ou inventário divergente não é sucesso. O JSON de saída inclui quantidade de arquivos/buckets e `restore_database_tested: false`; a verificação local **não** é restore SQL. Não há upload automático ou agendamento habilitado.

Conferir posteriormente em host privado com a mesma chave e senha. O comando exige o projeto esperado, rejeitando um arquivo de outro projeto, mesmo se criptografado com chave válida:
```bash
sha256sum -c nexora-ARQUIVO.tar.gz.cms.sha256
python tools/nexora-backup.py verify nexora-ARQUIVO.tar.gz.cms \
  --project REF_REAL_DO_PROJETO \
  --certificate /caminho/privado/backup-cert.pem \
  --private-key /caminho/privado/backup-key.pem \
  --fingerprint IMPRESSAO_SHA256_SEM_DOIS_PONTOS
```
A impressão digital é a SHA-256 do DER do certificado. Não executar ou extrair SQL a partir de arquivos não verificados. Manter uma segunda cópia **já criptografada**, em armazenamento independente e privado, com acesso e retenção aprovados. A chave/senha devem estar preservadas separadamente. Só agendar após a primeira execução real e a recuperação ensaiada; monitorar idade do último backup e falhas, não excluir a última cópia íntegra.

## Ensaio de recuperação — nunca no projeto ativo
1. Confirmar identidade do backup, integridade, chave e manifesto. Definir janela sem gravações ou gerar snapshot consistente: os dumps separados e cópia S3 não constituem snapshot atômico de todo o sistema, mesmo com inventários iguais. Registrar hora inicial e final e mudanças concorrentes.
2. Preparar um destino **isolado**, sem clientes, cobranças, webhooks, OAuth ou agendadores ativos, com identidade e URLs diferentes da produção. Não apontar a aplicação pública para ele. Não substituir o banco ativo. Não criar projeto pago sem decisão de custo.
3. Seguir restauração oficial usando roles, schema e data com parada em erro, preservar grants/RLS e ownership; conferir se as tabelas excluídas de vetores existem/contêm dados. Capturar e restaurar histórico de migrations, customizações gerenciadas de auth/storage, extensões e publicações separadamente conforme a documentação; manter migrações versionadas. Não considerar a rotina completa para todos os recursos gerenciados até validar essas dependências. Chaves raiz de Vault/pgsodium, secrets/Edge Functions externos, configuração de e-mail, credenciais OAuth, DNS/Cloudflare, pagamentos e demais itens do plano operacional precisam de inventário e cópia segura separados. Não copiar chaves de produção para ambiente com integrações ativas.
4. Recriar buckets com a privacidade esperada; restaurar objetos por S3/Storage somente depois de restaurar/verificar metadados. Confirmar tamanho e hash dos objetos e proprietário de cada mídia, sem transformar arquivos privados em públicos.
5. Conferir contagem de perfis, saldo e movimentos no credit_ledger, mídia, fila, vínculos e funções de crédito; testar conta isolada, RLS, assinaturas, leitura e exportação. Manter todos os jobs externos bloqueados durante o ensaio para não duplicar publicações ou cobranças. Só então registrar RPO/RTO observados e liberação operacional.

Referências oficiais:
- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
- https://supabase.com/docs/guides/storage/s3/authentication
- https://supabase.com/docs/guides/storage/management/download-objects

Em 30/12/2026: credenciais diretas, Supabase CLI e destino independente protegido não disponíveis neste executor; nenhuma cópia ou restauração de dados reais realizada.
