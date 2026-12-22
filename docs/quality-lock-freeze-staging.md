# NEXORA.AI — Quality Lock: congelamentos (homologação local)
Status: Pendente de implantação.

## Decisão e evidência
O teste UGC anterior fabricava um congelamento via trim + tpad stop_duration. No FFmpeg 7.1, esse encadeamento produziu apenas o trecho de movimento, com quadros descartados ou sem timestamps válidos. O áudio permaneceu maior que o vídeo. A correção do fixture usa número inteiro de quadros e recalcula PTS (306 quadros em movimento + 54 clonados, 30 fps, 12 s); verifica contagem e sincronização além da reprovação por congelamento.

A auditoria geral buscava exclusivamente freeze_duration: o FFmpeg não produz esse metadado se o congelamento continua até o EOF, logo retornava falso negativo.

## Implementação
- `tools/lib-freeze.cjs`: detector único, mantém o limiar -60 dB e duração mínima 0,4 s. Mede primeira faixa de vídeo, PTS normalizado, sem áudio. Processa os eventos freeze_start/end e fecha intervalo pendente com o último tempo de vídeo decodificado. Esse fim tem precisão de aproximadamente um quadro, não a duração do contêiner.
- Falha de decode, ausência de progresso final, menos de 2 quadros, evento inválido ou fora da duração: inconclusivo, bloqueia aprovação.
- UGC: mantém trava dos 1,6 s finais e bloqueia também trechos congelados internos; não muda trilha, locução, montagem ou geração.
- Modular, auditoria geral e homologação MP4 (via auditoria): reaproveitam o detector, sem duplicar o algoritmo.
- `tests/freeze-quality.cjs`: fixtures reais locais, falhas simuladas e cinco demos existentes; inserido na suíte padrão.

## Escopo e limitações
Não altera o detector do navegador do motor V5, que tem outro fluxo de amostragem. Esta etapa afeta as ferramentas locais de montagem e auditoria de MP4. Não há deploy, geração ou contratação de API. O limiar analisa diferenças de pixels, portanto não identifica sozinho movimento corporal real, deformação, fidelidade ao produto ou potencial de conversão; as regras de revisão visual humana continuam necessárias. Pausas menores que 0,4 s são toleradas pelo critério atual. Compressão fortemente variável ou movimento imperceptível podem exigir revisão adicional.

## Reprodução
`node tests/freeze-quality.cjs`
`node tests/run.js` (FFmpeg/FFprobe e dependência PostgreSQL de teste local conforme documentação do projeto)

A mudança é independente do Budget Guard e pode ser revertida revertendo o patch específico, sem tocar as reservas financeiras.
