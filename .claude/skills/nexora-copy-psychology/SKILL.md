---
name: nexora-copy-psychology
description: Gatilhos de Marketing Psychology para roteiros PT-BR de vídeos TikTok Shop da NEXORA.AI, mais legenda SEO, exatamente 3 hashtags e comentário fixado. Use ao escrever ou revisar roteiros, legendas e SEO.
---

# NEXORA Copy Psychology

## Roteiro PT-BR (narração)
1. **Gancho magnético (0–2s):** pergunta, dor reconhecível ou fato surpreendente, sem enrolação.
2. **Contraste dor × alívio:** mostre o problema do dia a dia e o produto como alívio imediato.
3. **Prova de ergonomia/praticidade:** só o que o produto realmente tem (material, encaixe, tamanho, facilidade de uso) — nunca inventar característica.
4. **CTA direto:** mande tocar no carrinho laranja.
5. Tamanho proporcional à duração (10s ≈ 205 caracteres, 15s ≈ 308, 20s ≈ 410, 30s ≈ 615).

## Proibido
- QUALQUER menção a preço, desconto, frete ou moeda.
- Promessas enganosas, escassez falsa ("últimas unidades"), cura/resultado garantido, marcas registradas.

## Kit de publicação
- **Legenda SEO:** palavra-chave no início, benefício concreto, sem emojis em excesso, sem preço.
- **Exatamente 3 hashtags**, em ordem crescente de volume de busca (nicho → categoria → ampla). Sem spam (#fyp, #viral).
- **Comentário fixado:** 1 frase curta que repete o benefício principal e manda tocar no carrinho laranja.

## Motor combinatório (zero repetição)
- Cada geração usa uma semente `crypto.randomUUID()`: roteiro, legenda SEO e vídeo NUNCA repetem. Vídeo/diretor usam a semente da geração (cenário e luz travados entre as tomadas do mesmo vídeo; ângulo e movimento mudam a cada tomada); roteiro e SEO ganham UUID novo a cada chamada.
- Gancho e CTA sorteados do banco (`GANCHOS_PTBR`, `CTAS_PTBR` em `prompts-database.js`) e combinados com o ângulo de copy; sempre CTA para o carrinho laranja, sem preço.
- A visão (`google/gemini-2.5-flash`) lê a imagem limpa de 1 unidade e monta cenário/identidade sob medida — o banco só inspira, não engessa.
- Os 14 nichos (13 + Universal) × 10 durações de luz/ângulo/movimento geram centenas de milhares de combinações por nicho.
