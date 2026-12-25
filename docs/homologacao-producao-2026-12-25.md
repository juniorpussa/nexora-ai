# Homologação incremental no site oficial — 25/12/2026

## Escopo
A partir de 25/12, o proprietário autorizou as atualizações pontuais e a
homologação diretamente no site oficial. Base de produção:
`820ede16fc3772381fa8339029b5474833299145`.
A candidata técnica/PR #2 permanece separada e não foi mesclada em bloco.
A mudança desta entrega não toca em geração paga, catálogo e provedores de voz,
autenticação, checkout, Supabase, fila social, configuração ou layout público.

## Entrega
Transporte seletivo da exportação local de vídeo-base de 10 segundos já
homologada na candidata. O Studio importa o vídeo vertical existente, permite
exportar H.264/AAC 1080×1920, 30 FPS, 300 quadros, exige áudio original e
duração válida; preserva a faixa de origem, sem chamada de IA ou consumo de
créditos. A ação não é comercial final narrado. O caminho legado de narração
e legendas fica inalterado. Não promete suporte de codificação em navegadores
sem WebCodecs H.264/AAC. Reuso do módulo da candidata com guarda de leitura de
arquivo e metadados para evitar usar o arquivo anterior.

## Verificação antes da publicação
- Navegação real no site oficial em desktop: página pública abriu; demonstração
  trocou de vídeo, com reprodução e estado de som não silenciado confirmado
  no DOM; não representa teste auditivo humano de todos os vídeos.
- Teste lógico `node tests/import-10s.cjs`: aprovado (300 timestamps,
  10.000.000 µs contínuos, duração e validação de saída/legenda, contrato
  de ausência de API no handler gratuito).
- `node --check`: módulo e todos os 21 scripts inline do HTML sem erros.
- Nenhuma nova narração, chamada paga, publicação social, alteração de
  orçamento ou operação de banco. O teste lógico não substitui a execução
  WebCodecs real no site oficial; precisa validar na sessão autenticada.

## Próxima ação exata
Confirmar deploy efetivo no endereço oficial, autenticar conta autorizada
no Studio e verificar a nova ação de importação. O incidente 409 da única
síntese Roger continua pendente de conciliação com fornecedor e staging;
não reenviar, renovar grant ou ajustar saldo. Depois transportar pós-produção
e legenda local, homologar a composição com locução existente, corrigir
demais bloqueadores com atualização incremental e validar segurança, biblioteca,
agendamentos, dispositivos/custo/checkout. Não liberar comercialmente sem
evidência real.
