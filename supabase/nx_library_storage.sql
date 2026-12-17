-- NEXORA.AI — MINHA BIBLIOTECA: bucket PRIVADO de imagens. NÃO APLICADO EM PRODUÇÃO: aplicar manualmente no SQL Editor.
-- Bucket privado (public = false), limite de 8 MB por objeto (o servidor impõe 8 MB por imagem e 3 MB por imagem remota).
-- Sem policies em storage.objects para anon/authenticated: o acesso é só pela service role (a rota /api/library),
-- que gera URLs assinadas de curta duração (600 s) para o dono do registro.
insert into storage.buckets (id, name, public, file_size_limit)
values ('nx-library-private', 'nx-library-private', false, 8388608)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

-- Verificação: select id, public, file_size_limit from storage.buckets where id = 'nx-library-private';   -- public = false
-- Opcional (se o nome do bucket mudar): definir a env NX_LIBRARY_BUCKET no Cloudflare Pages.
