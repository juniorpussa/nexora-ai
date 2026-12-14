# Auditoria de continuidade • 13/12/2026

Origem 64f881d. [Resultado completo por suíte e tempos do checkpoint](../preview-2026-12-13.md). Os 21 comandos terminaram com código zero naquela execução. Foram contabilizadas 809 verificações dos conjuntos com contadores, sem somar novamente RLS e FASHN. Não houve falhas finais registradas. run.js informou 460 aprovadas e zero puladas. Nenhuma outra suíte indicou descarte nos resultados examinados. Os conjuntos que só emitem OK não fornecem contadores de descarte.

A rodada atual se limitou a testes das mudanças e verificações offline. Nenhuma implantação, geração audiovisual paga ou inicialização de projeto Supabase foi realizada.

| Teste | Resultado desta rodada |
|---|---|
| tests/worker-restart.mjs | A primeira instância foi encerrada com SIGKILL após a reserva. Outra reserva antes da expiração não trouxe trabalho. Após expiração induzida, o processo novo concluiu A na segunda tentativa em 18.545 ms e B na primeira em 18.636 ms. Pico de duas reservas e somente dois uploads finais, A-2 e B-1 |
| tests/dedupe.mjs | Dois envios concorrentes com o mesmo conteúdo convergiram para uma linha. Reabertura, troca do CTA, troca de conta e recuperação após falha terminal passaram |
| tests/supabase-keys.mjs | Contratos de cabeçalhos para formatos novos e antigos, JWT do usuário e resposta pública passaram com credenciais fictícias |
| tests/cloud-browser.cjs | Biblioteca, recuperação, enfileiramento, fechamento do Chromium, FFmpeg e FFprobe aprovados. Montagem local em 11.804 ms |
| tests/integration-plan.cjs | 32 passaram, zero falhas |
| tests/auth.cjs | Sessão, escopo do token e logout aprovados |
| ops/plan15.cjs | 9 clipes, 16 planos, 450 quadros, 351 previstos com produto, 7 acentos de whoosh e hero final |
| Segurança de implantação | Sem confirmação de rotação, stage.sh encerrou com 3 antes de acessar a rede. Compose recusou a configuração sem a variável e validou a sintaxe com dados fictícios, sem iniciar serviço |

Falha intermediária registrada em dedupe.mjs. O simulador não devolvia o id da linha na leitura completa. O teste comparou um caminho contendo undefined com o caminho da montagem salva. Corrigido o simulador para devolver o ID inserido sem remover a asserção. Nova execução aprovada. Nenhum teste direcionado foi pulado.

O ensaio de reinicialização usa a função de reserva SQL do repositório em um PostgreSQL em memória independente dos processos filhos. Storage e transporte são simulados. FFmpeg e FFprobe são reais. Não testa reinicialização de host ou persistência física do banco. O ensaio de duplicidade usa navegador simulado e consulta pela chave primária. A identificação considera usuário, versão do algoritmo, clipes, PCM, movimentos, legendas e cortes. Mudanças nesses bytes produzem nova entrada. Uma falha terminal permite outra tentativa. A proteção de envio não garante cobrança idempotente em provedores externos.

## Reprodução sem rede de fornecedores

Com Node 24, Chromium, FFmpeg e dependências já instaladas, configure NX_PW para o diretório node_modules do Playwright, NX_CHROME para o executável e NX_PG para o diretório que contém node_modules/@electric-sql/pglite. A partir da raiz:

```sh
timeout 180 node tests/worker-restart.mjs
timeout 30 node tests/dedupe.mjs
timeout 30 node tests/supabase-keys.mjs
timeout 540 node tests/cloud-browser.cjs
timeout 540 node tests/integration-plan.cjs
timeout 540 node tests/auth.cjs
timeout 45 node ops/plan15.cjs
```

Não foram repetidos os 21 comandos completos do checkpoint nem os testes reais de staging que dependem de nova publicação. A compatibilidade com chaves novas ainda requer teste ponta a ponta após rotação. O worker temporário continua na versão anterior.
