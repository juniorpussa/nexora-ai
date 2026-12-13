# Publicação em staging

A origem é a main em f3a0e8c. O PR mantém a montagem local por padrão. A opção de servidor precisa de um processo Linux persistente. Pages Functions continua atendendo a API.

1. Siga [o roteiro de backup e ensaio](../../ops/README.md). Interrompa se qualquer verificação falhar.
2. Inicie o worker isolado com o Compose do roteiro.
3. Use apenas a prévia restrita de staging descrita no roteiro. A geração paga permanece bloqueada.
4. Com duas contas de teste, confira login após recarregar, logout, isolamento da biblioteca e das exportações. Use **Biblioteca de produtos → Salvar produto atual** após a aprovação. Cada salvamento cria uma versão. A biblioteca privada usa objetos JSON com imagens incorporadas, até 50 MiB por versão. A consulta lista apenas os nomes e baixa o registro selecionado.
5. Selecione uma produção completa já paga, ative **Montagem FFmpeg no servidor** e finalize sem solicitar nova locução. Aguarde a mensagem de entrada na fila antes de fechar a aba. Abra **Minhas exportações** para baixar o MP4. Sem worker ativo, desmarque a opção antes de iniciar. A montagem remota aceita clipes MP4 e a mixagem estéreo de 48 kHz. A preparação, geração externa, auditoria, mixagem e envio ainda precisam da página aberta.
6. Inspecione o resultado e o custo antes de promover a main. Para reverter, restaure o deploy anterior e pare o worker. Preserve os arquivos e as tabelas para conciliação. Não apague reservas ou reapresente um envio em estado incerto sem verificar o extrato do fornecedor.

## Operação

- A fila usa reserva de 15 minutos e até três tentativas. O processo aceita de um a três trabalhos simultâneos por instância. Ajuste CPU e memória conforme a carga. Cada arquivo de entrada aceita até 50 MiB e o trabalho até 500 MB. Defina retenção para input e output e cotas de armazenamento por conta antes de abrir para tráfego público. Preserve products.
- Uma chave de envio sem resultado pede conciliação. Compare usuário, produção, passo e horário com o painel do fornecedor antes de intervir. A proteção cobre os passos V5 com identificação da produção. Outros serviços, como TTS, têm fluxos próprios.
- Em produções anteriores à migração, done registra conclusão do fornecedor sem histórico completo da auditoria. Revise essas produções. Na versão nova, o cliente só publica o clipe concluído após as verificações. A autenticação da API continua necessária.
- Para um piloto de 15 segundos, a função fullCost calcula US$ 5,54 de geração com contingência, US$ 0,17 de voz e US$ 0,14 de análise e roteiro. Total estimado de US$ 5,85. Preços reais, verificações visuais adicionais, infraestrutura e armazenamento precisam ser conferidos antes da autorização única. Não houve geração paga.
