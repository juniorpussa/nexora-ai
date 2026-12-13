# Worker permanente • decisão de 13/12/2026

## Decisão

Prioridade 1 é reutilizar uma máquina Linux já custeada, com Docker Compose v2 e saída HTTPS para o Supabase. A instância de desenvolvimento é temporária. Só havia o contexto Docker local, sem destino SSH ou CLI autenticada identificada para os demais provedores. O inventário anterior da Cloudflare encontrou zero scripts Workers e acesso negado ao catálogo de Containers da conta. Não é evidência de ausência de recursos fora desse acesso. Não usei o token exposto nesta rodada.

O worker atual consulta a fila a cada 5 s. Escalar para zero sem mecanismo externo de ativação deixa a fila parada. Para operação contínua, usar a [configuração Compose](../../../ops/compose.yaml) com uma réplica por vaga de renderização. Cada réplica limita a 2 CPUs, 4 GiB de RAM, 1,5 GiB de tmpfs dentro dessa memória e uma tarefa. Para duas vagas, reservar pelo menos 4 CPUs e 8 GiB mais folga para sistema, imagens, cache e logs. Um host menor deve começar com uma vaga. Antes de escalar testar os piores clipes aceitos, inclusive reprodução reversa. A memória de pico não foi medida. Uma única máquina não oferece alta disponibilidade.

Após rotação e autorização do destino, validar o Compose, iniciar com uma vaga, testar a fila e então usar `docker compose -f ops/compose.yaml up -d --scale render=2 --wait` num host dimensionado. Manter Docker no boot. Não publicar portas. Limitar saída ao projeto, montar o segredo apenas no servidor e monitorar também idade da fila, erros, RAM e espaço livre. As reservas duram 15 min, com 3 tentativas. A atualização final exige ID, tentativa e estado correntes. Queda após upload e antes da confirmação pode deixar objeto órfão e exigir novo processamento. Não há garantia de execução física única.

## Comparação

Valores em USD antes de impostos, câmbio, tráfego Supabase e serviços auxiliares. Dimensões recomendadas são para a NEXORA e não indicam franquia do provedor. As páginas indicadas como pendentes são referências para cotação, não fontes verificadas nesta sessão.

| Destino | CPU, RAM, disco e transferência | Continuidade e FFmpeg | Custo verificado e decisão |
|---|---|---|---|
| Linux próprio | 2 CPUs e 4 GiB por vaga, tmpfs 1,5 GiB. Banda do host e do Storage | Docker com FFmpeg nativo. Precisa permanecer ligado | Sem nova assinatura se já disponível. Energia e conexão não cotadas. Nenhum host permanente conectado |
| [Cloudflare Containers](https://developers.cloudflare.com/containers/platform/pricing/) | standard-3 2 vCPU, 8 GiB, 16 GB. Tamanho personalizado possível. Disco efêmero. Saída mensal América do Norte/Europa 1 TB e depois US$ 0,025/GB, Oceania/Coreia/Taiwan 500 GB e US$ 0,05/GB, demais 500 GB e US$ 0,04/GB | Aceita imagem Linux. Sujeito a parada por inatividade e eventos de plataforma. Exige controlador e reativação. Pages sozinho não executa o worker | Workers Paid a partir de US$ 5. Sem Containers no Free. Alternativa para demanda intermitente com adaptação |
| [Google Compute Engine](https://cloud.google.com/compute/all-pricing) | Cotar VM E2 de pelo menos 2 vCPU e 4 GiB, disco de boot e saída regional. Não presumir que a VM gratuita atende | Docker em VM Linux serve ao processo contínuo. Evitar Spot para o único consumidor | Só parcela de CPU documentada abaixo. RAM, IP, disco, saída, cota gratuita e suspensão não confirmados |
| [Oracle Cloud](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier.htm) | Conferir capacidade regional de VM Ampere, OCPUs, memória, volume e egress | Em ARM64 reconstruir e validar Node, libx264, AAC e fontes. Confirmar política de recolhimento de VM ociosa | O exemplo oficial usa Always Free. Não há cota ou preço atual confirmado para esta conta. Candidato gratuito condicionado à disponibilidade |
| [Railway](https://docs.railway.com/reference/pricing/plans) | Cotar CPU e memória consumidas, disco efêmero, limites de volume e saída | Docker em serviço contínuo. Não habilitar suspensão automática para consumidor que só consulta a fila | Tarifas, cotas, suspensão por plano e crédito mensal não confirmados. Não contar com crédito inicial como hospedagem permanente |
| [Render](https://render.com/docs/compute-plans) | Background Worker dimensionado para 2 CPUs e 4 GiB ou superior. Confirmar disco e banda compartilhada | Imagem Docker, sem porta Web. Exigir plano de worker sem suspensão | Catálogo oficial distingue worker de serviço Web. Preço, disco, banda e disponibilidade grátis não confirmados |

### Cloudflare

Tabela [oficial](https://github.com/cloudflare/cloudflare-docs/blob/fdfea8b/src/content/docs/containers/platform/pricing.mdx), [tipos](https://github.com/cloudflare/cloudflare-docs/blob/fdfea8b/src/content/partials/containers/instance-types.mdx) e [ciclo de vida](https://github.com/cloudflare/cloudflare-docs/blob/fdfea8b/src/content/docs/containers/faq.mdx). Revisão fdfea8b de 12/12/2026. Memória e disco provisionados enquanto ativo, CPU por uso efetivo. Com toda a franquia disponível, custo mensal estimado para H horas de instância ligada, RAM R em GiB, disco D em GB e C horas de CPU efetiva somadas:

```
5 + max(0, H*R-25)*0.009 + max(0, H*D-200)*0.000252 + max(0, C-6.25)*0.072
```

Para 730 h em standard-3, cerca de US$ 60,23 antes de exceder a franquia de CPU e US$ 164,90 com 2 CPUs continuamente ocupadas. Configuração personalizada hipotética 2 vCPU, 4 GiB e 8 GB custa US$ 32,48 a US$ 137,15 sob as mesmas hipóteses. Não inclui eventuais cobranças de Workers, Durable Objects, registro de imagens, logs e rede. Para uso esporádico, acionar via evento após enfileiramento e reconciliar com agendamento externo. Somente encerrar após esvaziar a fila. Não foi implementado nem contratado esse controlador.

### Google Cloud

O [Google Cloud Region Picker](https://github.com/GoogleCloudPlatform/region-picker/blob/f0e6f29/data/prices.json) usa [preço do núcleo E2](https://github.com/GoogleCloudPlatform/region-picker/blob/f0e6f29/UPDATING.md). Na revisão de 17/09/2026, US$ 0,021811/vCPU-h em us-central1 e US$ 0,034624 em southamerica-east1. Para 2 vCPU por 730 h, apenas a parcela de CPU seria US$ 31,84 ou US$ 50,55. Não são preços totais nem cotação vigente garantida.

### Limites das fontes

A revisão automática recusou a ampliação de rede para vários provedores pelo risco de ampliar a superfície de acesso. A tentativa limitada a três hosts de documentação não foi concluída. Não houve mudança de rede. Consultei repositórios públicos oficiais, inclusive [Oracle](https://github.com/oracle-quickstart/oci-cloudnative/tree/899cf74), [Railway](https://github.com/railwayapp/railway-skills/blob/38dc49f/plugins/railway/skills/use-railway/references/usage.md) e [Render](https://github.com/render-oss/skills/blob/acc90c0/skills/render-deploy/references/compute-plans.md). Não foi possível estabelecer um ranking confiável de preço total dos cinco provedores.

## Credenciais

A [documentação do Supabase](https://github.com/supabase/supabase/blob/6cf74b7/apps/docs/content/_partials/api_keys_deprecation.mdx) indica descontinuação das chaves legadas no início de 2027. Não é uma data de desligamento garantida. O nome da variável do aplicativo pode continuar igual. No cliente usar apenas a publishable e o JWT da sessão. No backend, secret em apikey sem Bearer opaco. O webhook já diferenciava os formatos. Nunca migrar service_role para código entregue ao cliente. Os testes de formato são simulados. Falta validar o novo par na conta após rotação.

Bloqueio operacional antes de qualquer novo deploy, inclusive Preview. Revogar o token comprometido, provisionar substituto restrito, trocar a senha de banco exposta no projeto identificado, revisar consumidores e auditoria, confirmar invalidação dos acessos antigos e só então revisar a migração das chaves API. A senha do Postgres não é a secret da API. Logs da Cloudflare anteriormente negados com HTTP 403 não permitem concluir ausência de uso indevido.
