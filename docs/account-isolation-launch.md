# Isolamento da biblioteca — 30/12/2026

- O cofre de produtos local usava IndexedDB único, sem identificação de proprietário.
- A partir desta versão somente o usuário cuja sessão coincide com o perfil retornado de /api/me pode abrir seu cofre local, em banco individual por UUID. As operações assíncronas validam novamente o proprietário antes de usar os resultados. A sessão anterior não pode adotar outro usuário; saída ou troca de identidade recarrega a página.
- Banco legado v1 preservado. Nenhuma leitura, exclusão, atribuição ou migração automática: seus registros não têm proprietário verificável. Produtos exclusivamente locais antigos precisarão de recuperação/reimportação controlada. Biblioteca privada na nuvem permanece no servidor, sem migração de dados.
- Captura da biblioteca na nuvem usa o token da sessão verificada, não o primeiro token encontrado no armazenamento. A mudança de proprietário elimina caches visíveis e bloqueia as capturas pendentes de outro usuário.
- Não se trata de criptografia de disco/IndexedDB: isolamento na aplicação, não defesa contra acesso ao perfil do navegador, extensões maliciosas ou XSS. Outros caches e módulos ainda exigem auditoria.
- Evidência gratuita: 9 novos testes (cofre real com IndexedDB simulado, autenticação de escopo e captura real com sessão simulada); suíte de 110 testes Node aprovada. Nenhuma geração paga. Testes reais de troca entre duas contas, dispositivos e recuperação de legados ainda pendentes; não declarar segurança integral.
