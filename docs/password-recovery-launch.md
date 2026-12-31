# Homologação de recuperação de senha — NEXORA.AI
## Estado inicial
A recuperação por código está implementada, mas desligada por padrão. O fluxo não requer um novo laboratório, usuário pago, nem nova geração audiovisual. SMTP real e confirmação de cadastro verificados em 31/12/2026 (ver atualização ao final). A opção de login aparece exclusivamente com PASSWORD_RECOVERY_ENABLED=true na configuração Pages, e a própria tela respeita essa flag. A API de Auth pública do Supabase tem suas próprias políticas; esta flag controla apenas a disponibilidade do fluxo na NEXORA.
## E-mail transacional
O SMTP padrão do Supabase só envia aos endereços autorizados do projeto e não serve ao público. Resend Free configurado (limites publicados de 3.000 mensagens/mês e 100/dia em 30/12/2026). Subdomínio remetente exclusivo e verificado `envios.jcaatacadista.com.br`. Não alterar MX/SPF existentes do domínio principal, não presumir valores DNS e não alterar o catálogo em nexora.jcaatacadista.com.br. Verificar domínio e somente os registros que o provedor realmente gerar. Usar credencial SMTP dedicada, mantida exclusivamente via configurações Supabase, nunca no Git, browser ou chat. Consultar limites de envio e habilitar proteções contra abuso apropriadas antes de abrir ao público.
## Template Supabase: Reset password
Assunto: NEXORA.AI | Código de recuperação / Recovery code / Código de recuperación
Corpo HTML (configurar somente depois do SMTP e teste controlado):
```html
<h2>NEXORA.AI</h2>
<p>Seu código de recuperação / Your recovery code / Tu código de recuperación:</p>
<p><strong>{{ .Token }}</strong></p>
<p>Informe este código de oito dígitos na tela de recuperação da NEXORA.AI. Não o compartilhe.</p>
<p>Enter this eight-digit code on the NEXORA.AI recovery page. Do not share it.</p>
<p>Introduce este código de ocho dígitos en la página de recuperación de NEXORA.AI. No lo compartas.</p>
<p>Se não solicitou a recuperação, ignore este e-mail. / If you did not request recovery, ignore this email. / Si no solicitaste la recuperación, ignora este correo.</p>
```
Não usar ConfirmationURL/links que possam ser consumidos por robôs de segurança. Não habilitar rastreamento de links de autenticação. Manter OTP de oito dígitos (configuração real do Supabase observada em 31/12/2026); o Studio e os testes devem acompanhar esse comprimento. Expiração observada: 3.600 segundos, compartilhada também com outros links/códigos de autenticação. Configurar expiração curta compatível com entrega e validar limitação de tentativas conforme Supabase. Não afrouxar políticas de senha, reautenticação ou segurança para fazer o teste passar.
## Ativação e validação real
1. Confirmar controle do domínio remetente e SMTP com destinatário de teste externo ao projeto; verificar SPF/DKIM e recebimento.
2. Configurar template acima. Testar requisição e OTP com conta isolada, sem mexer na conta titular, créditos, vídeos ou redes sociais.
3. Validar fluxo com código certo, incorreto, expirado, reusado e endereço não cadastrado; validar nova senha, rejeição da anterior e encerramento de refresh sessions. JWTs de acesso já emitidos podem continuar válidos até expirarem.
4. Ativar flag no ambiente correto para teste e realizar acesso desktop + celular (PT/EN/ES). Se falhar, remover flag e manter botão oculto. Não declarar a função operacional até comprovar recebimento e alteração usando conta de teste real.
5. Avaliar ativação da confirmação de cadastro separadamente após homologação SMTP, inclusive usuários existentes.
## Referências
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/auth/auth-email-templates
- https://supabase.com/docs/reference/javascript/auth-verifyotp
- https://resend.com/pricing

## Atualização 31/12/2026
- Domínio do Studio com HTTPS validado e URL adicionada às redireções autorizadas de Auth. SMTP Resend dedicado configurado no domínio verificado de envios. Convite de teste entregue e encontrado na caixa de entrada do Gmail; modelos de convite e confirmação de cadastro atualizados em PT/EN/ES.
- Provedor de e-mail observado com OTP de 8 dígitos, expiração 3.600 segundos, confirmação de cadastro ativada após entrega verificada. A divergência de comprimento foi corrigida sem reduzir a segurança do provedor. Não ativar recuperação no Studio até homologar o fluxo real e a configuração Pages.

- PR #37 integrado (35cd1c5eb244d71bd4c9b2dbedd18514efa9bc73). 11 testes passaram. O DOM publicado em https://studio.jcaatacadista.com.br/recuperar confirmou `maxlength=8` e `pattern=[0-9]{8}`; disponibilidade ainda desativada. O template de recuperação com `{{ .Token }}` foi salvo e sua prévia validada nos três idiomas.
- Confirm email ativado; após recarregar o painel, a configuração permaneceu ativa. O envio real de confirmação e recuperação à conta QA isolada teve status Delivered no Resend e presença independente na caixa de entrada Gmail. Não registrar links de autenticação, códigos, credenciais ou dados privados no Git. Não houve alteração de senha, confirmação do e-mail via link ou login real da conta QA nesta etapa.
- Limites observados e preservados: 30 e-mails/hora, intervalo de 60 segundos por usuário, 30 verificações de token e 30 requisições de cadastro/recuperação por 5 minutos/IP (por endpoint). CAPTCHA não está homologado; proteção contra senhas vazadas exige plano superior. Não declarar autenticação completamente homologada antes de validar o fluxo integral e a proteção contra abuso.
- Próximo passo específico: configurar flag Pages com acesso autorizado e validar recuperação por OTP da conta QA, código errado/expirado/reutilizado, troca e login, logout/sessões; reverter flag em caso de falha. Não alterar a conta titular nem abrir cobranças.
