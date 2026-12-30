# Homologação de recuperação de senha — NEXORA.AI
## Estado inicial
A recuperação por código está implementada, mas desligada por padrão. O fluxo não requer um novo laboratório, usuário pago, nem nova geração audiovisual. Nenhuma configuração SMTP real é presumida. Não ligar confirmação de cadastro antes de validar a entrega. A opção de login aparece exclusivamente com PASSWORD_RECOVERY_ENABLED=true na configuração Pages, e a própria tela respeita essa flag. A API de Auth pública do Supabase tem suas próprias políticas; esta flag controla apenas a disponibilidade do fluxo na NEXORA.
## E-mail transacional
O SMTP padrão do Supabase só envia aos endereços autorizados do projeto e não serve ao público. Opção inicial a avaliar: Resend Free (limites publicados de 3.000 mensagens/mês e 100/dia em 30/12/2026). Usar um subdomínio remetente exclusivo e autorizado, como notifications.jcaatacadista.com.br caso disponível. Não alterar MX/SPF existentes do domínio principal, não presumir valores DNS e não alterar o catálogo em nexora.jcaatacadista.com.br. Verificar domínio e somente os registros que o provedor realmente gerar. Usar credencial SMTP dedicada, mantida exclusivamente via configurações Supabase, nunca no Git, browser ou chat. Consultar limites de envio e habilitar proteções contra abuso apropriadas antes de abrir ao público.
## Template Supabase: Reset password
Assunto: NEXORA.AI | Código de recuperação / Recovery code / Código de recuperación
Corpo HTML (configurar somente depois do SMTP e teste controlado):
```html
<h2>NEXORA.AI</h2>
<p>Seu código de recuperação / Your recovery code / Tu código de recuperación:</p>
<p><strong>{{ .Token }}</strong></p>
<p>Informe este código na tela de recuperação da NEXORA.AI. Não o compartilhe.</p>
<p>Enter this code on the NEXORA.AI recovery page. Do not share it.</p>
<p>Introduce este código en la página de recuperación de NEXORA.AI. No lo compartas.</p>
<p>Se não solicitou a recuperação, ignore este e-mail. / If you did not request recovery, ignore this email. / Si no solicitaste la recuperación, ignora este correo.</p>
```
Não usar ConfirmationURL/links que possam ser consumidos por robôs de segurança. Não habilitar rastreamento de links de autenticação. Manter OTP de seis dígitos, configurar expiração curta compatível com entrega e validar limitação de tentativas conforme Supabase. Não afrouxar políticas de senha, reautenticação ou segurança para fazer o teste passar.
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
