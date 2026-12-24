# NEXORA.AI — Action Quality (homologação local)
Status: Pendente de implantação. Não ativar por padrão antes de homologação no navegador com mídia representativa.

## O que foi corrigido
A auditoria anterior comparava 3 aHashes com o mínimo entre todos os pares: uma coincidência isolada gerava uma retentativa. A análise de movimento tratava ausência de amostras/erro como ok e a compensação inteira de deslocamento confundia fotos com pan/zoom e movimento independente. A experiência não substitui motores aprovados.

## Novo controle
- Apenas os blocos de ação b2 e UGC; preserva cenas Hero/produto e o fluxo de geração aprovado.
- Amostra 5 quadros distribuídos e 5 pares de 0,2s. Identidade exata com SHA-256 quando disponível (arquivos até 64MB), comparação de luminância texturizada e alinhamento monotônico de sequência. Só marca duplicata provável com pelo menos 3 correspondências e 2 mudanças temporais correlacionadas. Coincidência isolada é suspeita, não duplicata. Sem reconhecimento de identidade de pessoa ou ação semântica.
- Movimento: reutiliza flowPair, rejeita pares sem textura ou com grande alteração/corte, ajusta translação e zoom global em subpixels, exige 4 janelas válidas e 3 positivas com resíduo mínimo após compensação. Marca suspeita ou inconclusivo quando não há evidência suficiente. Limiar empírico, não certificado.
- Modo somente de homologação: `window.NX_ACTION_AUDIT_STAGING = true` em uma sessão de teste. Desligado por padrão. Quando ativado, os antigos retries de atividade, aHash e movimento corporal são substituídos por relatório consultivo. Preserva todos os clipes e não dispara novas solicitações em consequência desta análise. Outras auditorias (produto, mão, validação progressiva etc.) não foram alteradas e podem ter políticas de retentativa próprias.
- Relatório no painel de auditoria existente por `NX_V5.actionQuality()`. Suspeitas e leitura indisponível geram alerta para revisão, NÃO bloqueiam o download nesta versão. Não aprovar qualidade artística ou comercial só por ausência de indícios.

## Evidências
`node tests/action-audit.cjs`: 19 verificações, incluindo MP4 de demonstração existente, recodificação, outros clipes, fotos com pan/zoom sintético, padrão independente e falhas de leitura. Decodificação FFmpeg real; adaptador DOM simulado testa eventos de leitura/seek e limpeza de URL. Nenhuma chamada paga. O Chromium local falhou ao iniciar (binário ausente), portanto o HTMLVideoElement e a integração do fluxo real do Studio ainda precisam ser homologados em navegador funcional. Não usar a nota técnica como validação da qualidade final.

## Limites
Comparação esparsa pode perder duplicatas cortadas/retemporizadas, grandes crops ou revestimentos, e movimento real discreto ou parallax pode ser inconclusivo. Registro global não prova anatomia nem isola movimento corporal de objetos, transições ou câmera complexa. Não identifica automaticamente se a mesma pessoa aparece em poses diferentes. Testes incluem amostras limitadas; revisão visual continua necessária. Sem implantação, sem alteração de preço/vozes/geradores, sem novas APIs.

## Aplicação
Patch incremental sobre a base que já recebeu NEXORA-QualityLock-Freeze-Staging.patch. Independente da mudança de orçamento. Aplicar somente na branch de teste; verificar com `git apply --check`. A variante desativada preserva comportamento anterior. Para testar sem gerar, reutilizar MP4 existentes e executar `node tests/action-audit.cjs`; nova auditoria no Studio deve ser homologada com blobs pré-existentes e chamadas de geração simuladas.
