# NEXORA CINEMATIC CORE V1.0 — padrão protegido

Motor cinematográfico congelado que gerou as imagens V7 e V8 aprovadas visualmente (média informada **9,49/10**).

**Regra permanente:** é proibido modificar, reescrever, refatorar, substituir ou otimizar o conteúdo deste núcleo sem autorização expressa do proprietário. Novas funcionalidades ficam fora desta pasta.

## Commits de origem

| Versão | Motor (`studio-engine.js`) | Servidor (`creative-studio.js`) | Homologação |
|---|---|---|---|
| V7 | `f865c15` (blob `7f1eedf`; idêntico a `ed4f0c1`) | `08772a1` | `ed4f0c1` (6 imagens) |
| V8 | `852f138` (blob `828b23f`; motor inalterado desde `65bd87c`) | `08772a1` (idêntico em `f865c15` e `852f138`) | `852f138` (3 imagens) |

V7 e V8 são arquivos diferentes em pastas separadas. Não há mistura de configurações.

## Layout (v1.0.1)

- `v7/studio-engine.js`, `v8/studio-engine.js`: motores.
- `v7/functions/api/creative-studio.js`, `v8/functions/api/creative-studio.js`: servidores. O `import "../../studio-engine.js"` resolve para o motor **da mesma versão**. Na v1.0 este caminho apontava para o motor da raiz (divergente); a correção foi só de posição de arquivo, sem mudar bytes.
- `drivers/run-v7.cjs`, `drivers/run-biquini-v8.cjs`: scripts de referência. Mudanças em relação aos originais de `studio-homolog/geracao`: (1) `require` aponta para o motor do núcleo; (2) `BASE` aponta para a rota `/api/cinematic-core/vX`.
- `golden/*.txt`: prompts de referência gerados a partir do núcleo.
- `references/v7/` (6) e `references/v8/` (3): referências aprovadas.
- `references/hibrido-reprovado/` (2): imagens do motor híbrido **reprovadas**, isoladas do núcleo.
- `MANIFEST.json`: SHA-256, tamanho, commit de origem, blob do Git e registro de aprovação.
- `test-integridade.cjs`: 40 verificações offline.
- `.gitattributes` (`* -text`): impede conversão de fim de linha, que mudaria os hashes.

## Integração com o Creative Studio (implementada)

1. **Rotas exclusivas** (`functions/api/cinematic-core/v7.js` e `v8.js`): só reexportam `onRequestOptions` e `onRequestPost` do núcleo. Continuam sob o middleware de `/api/*` (guarda de workflow existente).
2. **Interface** (`studio-ui.js`): `API = "/api/cinematic-core/v8"`. Todas as ações (quote, ad, vision, cutout) passam pela rota do núcleo.
3. **Híbrido desligado** (`HYBRID_ENABLED = false`): código preservado, nunca usado automaticamente.
4. **Imagem pura** (`CORE_PURE = true`): `composeAi` devolve só o cenário, com recorte central 9:16 e ampliação para 1080×1920. Nenhum texto, CTA, botão ou selo é desenhado.
5. **Bloqueio público** (`functions/_middleware.js`, central): qualquer caminho do núcleo responde 404 `no-store`, junto com os demais arquivos internos do repositório (SQL, amostras, testes, ferramentas, referências privadas, motores ocultos de prompt). Caminhos com travessia ou codificação são normalizados antes da checagem.

## Testes (offline, sem rede e sem chamadas pagas)

| Suíte | Resultado |
|---|---|
| `nexora-cinematic-core/test-integridade.cjs` | 40 aprovados, 0 reprovados |
| `tests/cinematic-core-integration.cjs` (simulação com fetch substituído) | 25 aprovados, 0 reprovados |
| `tests/studio.cjs` (motor e rota, regressão) | 280 aprovados, 0 reprovados |
| `tests/studio-browser.cjs` (interface real, API simulada) | 24 aprovados, 0 reprovados |
| `tests/studio-hybrid-browser.cjs` | 8 reprovados, **esperado**: híbrido desligado |

A integração simulada comprova: o prompt enviado ao modelo é byte a byte igual ao golden aprovado; o modelo, o tamanho (1024×1536) e n=1 são os aprovados; o motor da raiz (HEAD) diverge do golden e não é usado; sem `x-nx-intent` há 412 sem chamada; sem interruptor há 403; sem orçamento há 402 (fail-closed); cenário inválido é barrado antes da cobrança.

## Limitações abertas

1. **Décima imagem não identificada.** O proprietário mencionou 10 imagens V7/V8. O repositório tem 9 finais V7/V8. A rodada A/B/C tem 3 finais candidatas, sem registro de qual foi aprovada. Nenhuma foi incluída. Precisa de decisão do proprietário.
2. **Identificação das híbridas reprovadas é presumida:** `perfume-final-real-9x16.png` e `hibrido-preview-9x16.png` (perfume). Confirmar.
3. **Processamento 1080×1920:** o recorte central 9:16 com ampliação está na interface, não no núcleo. A página V8 documenta esse método; o método do lote V7 não está documentado no repositório.
4. **Publicação não verificada:** o deploy não foi testado. Pontos a confirmar no Cloudflare Pages: (a) a rota importa código de fora de `functions/`; (b) a função de bloqueio de `nexora-cinematic-core/` tem precedência sobre os arquivos estáticos.
5. **CTA "Clique no link da bio"** (driver V8): CLAUDE.md proíbe "link na bio" em referências comerciais. Decisão do proprietário.
6. **Defeitos já documentados no lote aprovado:** deformação do texto do mostrador (relógio), bico reinterpretado (perfume-2), posições não seguidas (relogio-3, perfume-3, biquini-2), flores acrescentadas (perfume-3).
7. **Teste real não realizado.** Não há homologação operacional definitiva sem uma geração real autorizada.

## Como verificar

```
node nexora-cinematic-core/test-integridade.cjs
node tests/cinematic-core-integration.cjs
```

Qualquer alteração de arquivo protegido, inclusão não registrada ou divergência de prompt falha com código 1.

Atualizar qualquer item protegido exige autorização expressa do proprietário e um novo `MANIFEST.json` aprovado.

## Custo

Nenhuma chamada de API foi feita nesta etapa. Custo efetivo: **US$ 0,00**.
