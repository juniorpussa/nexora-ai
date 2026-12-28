-- Stores the user's explicit TikTok posting choices for scheduled dispatch.
-- No tokens, media or existing rows are modified. Existing RLS/grants stay intact.
alter table public.scheduled_posts add column if not exists tiktok_options jsonb;
