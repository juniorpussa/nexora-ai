# NEXORA — homologação de recorte local (23/12/2026)

Escopo: somente candidata de release. Não alterar main nem produção. Não acionar APIs pagas.
Modelo: BiRefNet-General-Lite, 224005088 bytes, SHA-256 5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333. Distribuição oficial rembg. Não redistribuímos os pesos no ZIP.
A tela de melhoria local contém atalho para /pilot-background.html. Essa página é instalador/ponte para o servidor HTTP exclusivamente de loopback; não envia imagens da nuvem ao notebook e não tem CORS aberto. Instalação inicial deliberada em Windows + Python 3.12 x64. Sem API paga; consumo de CPU, memória, energia e download do próprio dispositivo. Ainda não é solução SaaS sem instalação.

Teste real Linux, Python 3.12, NumPy 2.5.5, ORT 1.32.0, Pillow 13.0.0, CPU 6 threads, mesmo processo HTTP:
- referência aprovada relógio depois 720×1279: 7331 ms; diferença absoluta média alfa em relação à máscara aprovada = 0.0;
- relógio original 1089×1920: 6931 ms;
- fone 1280×720: 7244 ms.
- Os três mantiveram todos os valores RGB da imagem decodificada (após orientação EXIF), dimensões e PNG alfa. A máscara é aproximada; vazados/detalhes exigem inspeção.
- Testes de Host externo, Origin externo, falta de token, imagem inválida, MIME inválido, tamanho acima de 5 MiB: bloqueados corretamente. Não há armazenamento persistente das fotos no motor.
- A primeira versão foi encerrada por falta de memória após o 1º recorte. Desativando o CPU memory arena e memory pattern do ONNX Runtime, os 3 recortes consecutivos passaram. Não garante compatibilidade com todos os notebooks; testar Windows do usuário.
- Próxima etapa: validação no notebook do proprietário e, antes da abertura comercial, decidir arquitetura sem instalação para clientes. A versão online atual não foi alterada; não substituir motor anterior automaticamente.
