# Homologação — MINHA BIBLIOTECA v3 (Etapa 4)

**Commit homologado:** `54a1245` (branch `v14-homologacao`)
**Data do registro:** 2026-12-17
**Resultado:** 121/121 testes aprovados (0 reprovados) — aprovado para a etapa.

## Composição dos 121 testes

| Suíte | Ambiente | Resultado |
|---|---|---|
| `tests/v14-library.cjs` | Servidor (`functions/api/library.js`) em PostgreSQL real via PGlite; Storage/CDN simulados | 80/80 |
| `tests/v14-library-ui.cjs` | Interface em Chromium real, rotas simuladas | 16/16 |
| `tools/library-homolog.cjs` | **Supabase de staging real**: Auth, Storage, Postgres e fetch reais | 25/25 |

A homologação real cobriu: autenticação (sem token e token inválido), salvar, recuperar (foto perdida no Storage), reutilizar imagens (mesmo Hero por sha256), isolamento entre usuários, paginação por cursor, cota (413 sem gravar nada) e exclusão com verificação no Storage. Os usuários e produtos de teste foram removidos ao final.

## Defeitos encontrados e corrigidos durante a etapa

- **Repair apagava foto recém-regravada** (conteúdo idêntico ⇒ mesmo caminho content-addressed). Corrigido em `libRepair`.
- **Paginação com cursor quebrava com `+00:00`** (valor do filtro sem codificação). Corrigido em `libList`; detectado na homologação real (2ª página, 502) e reproduzido localmente antes da correção.
- **Roteiro mascarava erros de paginação** (fim silencioso do loop). Corrigido: exige HTTP 200 em cada página.

## Limites conhecidos (não cobertos por esta homologação)

- Concorrência real entre processos não foi testada (o teste local é de sequência intercalada).
- A regra "Hero com alfa e 720×1280" deve ser confirmada contra um Hero real gerado pelo fluxo de produção.
- Migrações SQL aplicadas apenas no staging; **não aplicadas em produção**.
- Nenhuma API paga, geração de imagem/vídeo ou consumo de créditos foi executado.

## Escopo preservado

Não houve alteração em `main`, produção, motor cinematográfico, importador, narração, legendas, trilhas, efeitos ou SEO. Alterações no `index.html` ficaram restritas à Biblioteca (30 linhas, sem remoções funcionais em relação a `bb5b435`).
