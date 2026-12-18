# NEXORA CINEMATIC CORE V1.0 — padrão protegido

Referência congelada do motor cinematográfico que gerou as imagens V7 e V8 aprovadas visualmente.

**Regra permanente:** é proibido modificar, reescrever, refatorar, substituir ou otimizar o conteúdo deste núcleo sem autorização expressa do proprietário. Qualquer nova funcionalidade deve ser desenvolvida fora desta pasta.

## Commits de origem

| Versão | Commit do motor (`studio-engine.js`) | Commit do servidor (`creative-studio.js`) | Homologação |
|---|---|---|---|
| V7 | `f865c15` (blob `7f1eedf`; idêntico a `ed4f0c1`) | `08772a1` | `ed4f0c1` (6 imagens) |
| V8 | `852f138` (blob `828b23f`; motor inalterado desde `65bd87c`) | `08772a1` (idêntico ao de `f865c15`) | `852f138` (3 imagens) |

O motor V7 e o motor V8 **são arquivos diferentes** e ficam em pastas separadas (`v7/` e `v8/`). Não há mistura de configurações entre elas.

## Conteúdo

- `v7/studio-engine.js`, `v7/creative-studio.js`: núcleo V7 (cópias byte a byte dos commits).
- `v8/studio-engine.js`, `v8/creative-studio.js`: núcleo V8 (idem).
- `drivers/run-v7.cjs`, `drivers/run-biquini-v8.cjs`: scripts de referência das gerações. A única alteração em relação aos originais de `studio-homolog/geracao` é a linha `require` do motor, que agora aponta para o núcleo correspondente, em vez de `studio-engine.js` da árvore de trabalho.
- `golden/*.txt`: prompts de referência gerados a partir do núcleo. A regressão compara byte a byte.
- `references/v7/` (6 imagens) e `references/v8/` (3 imagens): referências oficiais de qualidade, aprovadas visualmente.
- `MANIFEST.json`: SHA-256 de cada arquivo protegido, tamanho, commit de origem, blob do Git e registro da aprovação.
- `test-integridade.cjs`: testes de integridade e regressão (offline).
- `.gitattributes` (`* -text`): impede conversão de fim de linha, que mudaria os hashes.

## Aprovação registrada

- Declaração do proprietário: média estética **9,49/10**.
- O repositório contém **9** finais V7/V8 (6 V7 + 3 V8). O proprietário mencionou 10 imagens. A décima não foi identificada e **não foi incluída**. Não há nota individual registrada no repositório.
- As duas imagens do motor híbrido foram **reprovadas**. Elas não fazem parte deste núcleo.

## Limitações conhecidas (registradas, não corrigidas)

1. **Fluxo principal diverge do núcleo.** O `studio-engine.js` atual (HEAD) gera um prompt diferente do aprovado em três blocos (categoria, cena/direção artística e composição). A diferença veio do commit `c3cc6a3` (V9). O núcleo corrige isso sem alterar o HEAD.
2. **Os drivers ainda chamam o endpoint ao vivo**, que usa o `creative-studio.js` do HEAD. Assim, rodá-los agora produz prompt do HEAD, não do núcleo. O uso correto exige um endpoint que execute o núcleo (ver “Acesso” abaixo). Os drivers não foram executados.
3. **Texto de CTA nos drivers:** o driver V8 envia `ctaText: "Clique no link da bio"`. O CLAUDE.md proíbe “link na bio” em referências comerciais. Essa decisão depende do proprietário.
4. **Defeitos já documentados no lote aprovado** (anotações de `studio-samples`): deformação do texto do mostrador (relógio), reinterpretação do bico (perfume-2), posição não seguida (relogio-3 e perfume-3, saíram frontais), flores e cristais adicionados (perfume-3), cenário e pose não seguidos (biquini-2).
5. **Publicação:** o Cloudflare Pages serve os arquivos da raiz do repositório. Se este diretório for publicado com a raiz, o código do núcleo e as referências ficarão acessíveis publicamente. Antes de qualquer merge em `main` ou deploy, é preciso decidir a exclusão desta pasta da publicação. Nada foi enviado ao remoto.
6. **Modelo de imagem:** `gpt-image-2.6-sunburst` não foi verificado contra a API. Nenhuma chamada foi feita nesta etapa.

## Acesso pelo Creative Studio (a implementar depois, sem alterar o fluxo atual)

Caminho proposto, a ser aprovado antes da implementação:
1. Criar uma rota de servidor **separada** (por exemplo, `/api/cinematic-core/ad`) que importe `v8/studio-engine.js` e `v8/creative-studio.js` do núcleo, e não o motor da raiz.
2. No `studio-ui.js`, uma escolha explícita de “núcleo aprovado V8” (ou V7) que aponte para essa rota. O fluxo padrão e o híbrido continuam como estão.
3. Qualquer ajuste de prompt, modelo ou parâmetro fica fora do núcleo, em uma camada externa, nunca dentro de `v7/` ou `v8/`.

## Como verificar

```
node nexora-cinematic-core/test-integridade.cjs
```

Código de saída `0` = núcleo íntegro. Qualquer alteração de arquivo protegido, inclusão de arquivo não registrado ou divergência de prompt faz o teste falhar com código `1`.

Para atualizar qualquer item protegido, é necessário autorização expressa do proprietário e um novo `MANIFEST.json` aprovado.

## Custo

Nenhuma chamada de API foi feita para criar este núcleo. Custo efetivo: **US$ 0,00**.
