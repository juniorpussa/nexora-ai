# Nexora V14 • homologação parcial

A base de trabalho é juniorpussa/nexora-ai, branch local v14-homologacao criada no checkpoint-v14-3b4f265, commit 3b4f265d2d473ff5550ce09141e46185e4c5044a. Main remota observada em 308fb5c. Sem push, deploy, migração remota, geração cinematográfica ou gastos. O teto único concedido pelo proprietário é US$ 10 exclusivamente para homologar a Creatina com o filme aprovado.

## Execução e limites

No servidor privado, usar Node 22 ou superior, dependências de v14/package.json e FFmpeg com libass, libx264, AAC e ffprobe. Executar node v14/server.cjs a partir da raiz. Usar uma única instância e NX14_ROOT privado persistente fora do diretório publicado. A porta 3000 depende de acesso restrito ao proprietário. O cliente usa o navegador. A importação aceita até oito imagens, MP4 9:16 com áudio e até 200 MiB somados. A URL identifica a fonte. O painel independente não busca páginas externas. Incluir os prints e o conteúdo do anúncio. A ponte em nexora-132.js envia a captura concluída quando os serviços compartilham origem. Essa montagem com o site e as contas do Supabase ainda requer validação.

Sessão aleatória assinada por navegador, válida 30 dias. Perder os cookies exige recuperação administrativa. Não expor como serviço público. A prévia autenticada fornece bytes de mídia ao revisor, que pode copiá-los mesmo antes da liberação formal. O bloqueio controla a rota de entrega. O projeto usa imagens normalizadas para análise e conserva o hash original. O vídeo original permanece intacto. A amostragem de quadros e caixas não exclui oclusões entre amostras. É indispensável assistir a toda a prévia no celular. Novo produto requer importação separada. Não há geração de vídeo no servidor.

A análise multimodal recebe fotos reais e depois quadros com tempos. A pessoa revisora seleciona evidências e confirma o destino. Divergências estruturadas bloqueiam a consolidação. Cada escritor recebe o mesmo contexto. O auditor Opus recebe candidatos sem autoria, com 12 notas e justificativas. É um modelo diferente, da mesma família de um candidato. A ordenação dá prioridade aos elegíveis. Até três rodadas de texto, com feedback. A saída de voz é decodificada em PCM sem mudar o ritmo. Whisper deve devolver tempos por palavra compatíveis com o áudio e o texto, incluindo CTA. O exportador V13.2/V13.4 posiciona uma camada ASS e mistura a voz com a base existente. A prévia só passa a liberada se cada uma das 14 notas humanas alcançar 8.

## Auditoria técnica

- Frontend e APIs. A captura anterior passava contagens e referências. A ponte transporta campos adicionais, prints disponíveis e arquivo aprovado. O serviço V14 aceita apenas transições válidas a partir do estado persistido. Rotas antigas não emitem aprovações V14. O Worker de Pages compilou localmente. Nenhuma rota foi publicada.
- Banco. PGlite local com backup inicial gzip antes do DDL, migrações 134 e 140 transacionais, isolamento por proprietário, RLS e revisões com histórico. O teste reabriu a base, bloqueou acesso de outra sessão e papel authenticated, rejeitou revisão obsoleta e confirmou os dados após rollback. Não há evidência de migração ou compatibilidade remota com contas, créditos e arquivos existentes. Não usar os créditos de produção aqui.
- Custos. Configurar no servidor NX14_PROJECT com o UUID do projeto autorizado, NX14_BUDGET_USD até 10, OPENROUTER_API_KEY, FAL_KEY e NX14_VERIFIED_CAPS com mapa JSON de limites superiores por operação em USD para cada identificador em providers.cjs. Confirmar preços e limites do fornecedor antes de habilitar. A trava reserva antes da chamada. O custo informado pelo OpenRouter substitui a reserva. A fal mantém a reserva até conciliação. Falhas ambíguas exigem conferência da fatura antes de qualquer reenvio. Não zerar o banco nem criar outro orçamento após reinício. Um limite local depende da exatidão dos tetos externos. Não equivale a um limite imposto pelo provedor.
- Segurança. Não há chaves no cliente. Acesso de rede aos catálogos oficiais retornou 403 e a configuração publicada recusou ampliar a lista. Confirmar openrouter.ai, api.fal.ai, fal.run e hosts de mídia fal.media efetivamente usados. Validar contratos JSON, disponibilidade, preços e autorização de envio antes do ensaio real. O banco contém evidências privadas e pode conter URL temporária do áudio. Restringir acesso, retenção e backups.
- Recuperação. Reabrir o projeto na mesma sessão. O cache por hash é por usuário e projeto. Respostas concluídas podem ser reaproveitadas após interrupção. Tarefas pendentes ou incertas ficam bloqueadas. Resta validar recuperação de links expirados, correção seletiva de voz e cenas, revisão de erro de fornecedor e reconciliação financeira real. A automação para clientes depende da homologação humana.
- Escala. FFmpeg síncrono ocupa a instância durante a composição. Antes de ampliar, separar fila e trabalhadores isolados, limitar CPU, memória e armazenamento por conta, aplicar expiração de mídias, testar cancelamento, concorrência e URLs privadas. Não há medição de carga de produção.

## Exportação e alternativas

| Opção | Qualidade, compatibilidade e tempo | Recursos, segurança e manutenção | Economia |
|---|---|---|---|
| WebCodecs com muxer MP4 | Aceleração variável. AAC e PTS exigem testes por dispositivo. O muxer só empacota | Memória e mídia no cliente. Manter matriz de navegadores | Sem tarifa de render remoto |
| WASM e FFmpeg WASM | Possível paridade com os filtros compilados. Risco de lentidão móvel | Memória alta, isolamento entre origens para threads, manter binários | Sem tarifa direta, distribuição do binário |
| Pages e Workers | Adequados à orquestração. Não executam o binário nativo usado | Limites de CPU e memória. Credenciais no servidor | Depende do plano e requisições |
| Node e FFmpeg nativo em container ou VPS | Formato e PTS verificados localmente. Cliente independente do codec de exportação | Volume privado, atualizações, fila e isolamento por tarefa | US$ 0 adicional no ensaio. VPS de valor mensal M custa M/N por vídeo mais tráfego |
| Contêiner sob demanda ou render especializado | Benchmark necessário com ASS e PTS variáveis. Inclui inicialização e upload | Escala por fila, dados saem do ambiente, contrato e descarte a validar | Tempo faturável × tarifa mais armazenamento e saída. Multiplicar pelo volume mensal |

Escolha de homologação baseada em previsibilidade de formato. Lanczos preserva enquadramento e evita reconstrução generativa. Não recupera detalhe nativo. Não há benchmark comparativo de latência nem cotação confirmada de infraestrutura externa.

## Orçamento em USD

Fonte indicativa [LiteLLM](https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json). Reproduzir com node v14/costs.cjs. Hipóteses de quatro imagens, 800 tokens por imagem ou quadro, 4 mil tokens textuais e 3.200 de saída somando as análises, 4.000/500 por escritor e 4.500/900 por auditoria. Voz estimada com 15 caracteres/s a 0,00008 por caractere e transcrição a 0,0001/s. Para MiniMax usou-se a mesma referência de ElevenLabs por falta de cotação. Exclui impostos, créditos mínimos, retries, armazenamento e tráfego. Não é proposta comercial.

A usa Flash 2.5 e auditor GPT-5.4 mini. B usa visão Gemini 2.5 Pro, GPT-5.4 e auditor Sonnet 4.6. C adiciona Sonnet 4.6 e Gemini 3.1 Pro Preview à competição, auditor Opus 4.6 e duas vozes. A e B são cenários de planejamento com uma voz. C é a bateria proposta. B é a hipótese sustentável se alcançar todos os mínimos em comparação real.

Perfil | s | Visão | Texto | Auditoria | Voz | Alinhamento | Total | 100/mês | 1.000/mês
---|---|---|---|---|---|---|---|---|---
A | 10 | 0.0121 | 0.0024 | 0.0074 | 0.0120 | 0.0010 | 0.0350 | 3.4955 | 34.9550
B | 10 | 0.0490 | 0.0175 | 0.0270 | 0.0120 | 0.0010 | 0.1065 | 10.6500 | 106.5000
C | 10 | 0.0490 | 0.0510 | 0.1350 | 0.0240 | 0.0020 | 0.2610 | 26.1000 | 261.0000
A | 15 | 0.0128 | 0.0024 | 0.0074 | 0.0180 | 0.0015 | 0.0422 | 4.2175 | 42.1750
B | 15 | 0.0520 | 0.0175 | 0.0270 | 0.0180 | 0.0015 | 0.1160 | 11.6000 | 116.0000
C | 15 | 0.0520 | 0.0510 | 0.1350 | 0.0360 | 0.0030 | 0.2770 | 27.7000 | 277.0000
A | 20 | 0.0135 | 0.0024 | 0.0074 | 0.0240 | 0.0020 | 0.0494 | 4.9395 | 49.3950
B | 20 | 0.0550 | 0.0175 | 0.0270 | 0.0240 | 0.0020 | 0.1255 | 12.5500 | 125.5000
C | 20 | 0.0550 | 0.0510 | 0.1350 | 0.0480 | 0.0040 | 0.2930 | 29.3000 | 293.0000
A | 30 | 0.0150 | 0.0024 | 0.0074 | 0.0360 | 0.0030 | 0.0638 | 6.3835 | 63.8350
B | 30 | 0.0610 | 0.0175 | 0.0270 | 0.0360 | 0.0030 | 0.1445 | 14.4500 | 144.5000
C | 30 | 0.0610 | 0.0510 | 0.1350 | 0.0720 | 0.0060 | 0.3250 | 32.5000 | 325.0000

Em todas as durações, reutilizar o cinema custa US$ 0 adicional. Legendas e exportação locais têm tarifa incremental zero neste ambiente. O custo histórico de criação requer fatura. A referência de créditos internos do piloto não comprova preço em dólares. Nenhuma cena nova foi orçada ou autorizada. A reserva total é única e inclui eventuais correções da homologação.

## Evidências e reversão

Na raiz, sha256sum -c --quiet v14/frozen.sha256 validou os 319 arquivos em etapas sucessivas. Os quatro test-hidden passaram com 75, 51, 32 e 39 verificações. As suítes tests/v13.cjs, v132.cjs e v134.cjs passaram com 35, 19 e 30 casos. Também passaram v134-browser, v134-store, v132-media e v134-media.

O teste node tests/v140.cjs usa Playwright Core e Chromium, PGlite, sinais sintéticos e respostas simuladas. Verifica envio no navegador, persistência, concorrência de reserva, bloqueio de operação incerta, contexto idêntico, falha de aprovação vocal, bloqueio de download e cada nota 7,9 isoladamente. O teste injeta respostas na camada de fluxo. A aprovação final e o download usam o navegador. Não há aprovação humana implícita.

Entrada sintética 360×640, saída 1080×1920 H.264 yuv420p AAC, 240 quadros a 24000/1001 fps, 10,010 s, tolerância por PTS de 2 microssegundos. Mix do sinal de teste −20 LUFS, pico verdadeiro −12,7 dBTP. SHA-256 conferido após o download 6496bdcee55678ef431ed854db08c0d1482dfb340bc8438d69ae0ffa39c8ca25. Nenhuma nota foi atribuída ao produto real.

Para reverter, interromper o serviço, preservar o volume completo com banco, chave de sessão e mídia e voltar ao checkpoint-v14-3b4f265. O SQL nx_commercial_140_rollback renomeia as três tabelas sem apagar dados. Não reiniciar o migrador antes de restaurar os nomes ou o volume consistente. O backup inicial não inclui mídia posterior. Antes de produção, exigir backup remoto restaurável, teste em cópia, validação do proprietário e autorização separada de migração e publicação.

Pendentes o anúncio verdadeiro, o vídeo aprovado, análises e comparações reais, avaliação humana integral, testes universais posteriores, integração remota e validação publicada.
