alter table public.salons
  add column if not exists facebook_url text,
  add column if not exists instagram_url text,
  add column if not exists tiktok_url text,
  add column if not exists youtube_url text;

alter table public.salons
  add constraint salons_facebook_url_https_check
    check (facebook_url is null or facebook_url ~* '^https://([a-z0-9-]+\\.)*(facebook\\.com|fb\\.com)(/|$)'),
  add constraint salons_instagram_url_https_check
    check (instagram_url is null or instagram_url ~* '^https://([a-z0-9-]+\\.)*instagram\\.com(/|$)'),
  add constraint salons_tiktok_url_https_check
    check (tiktok_url is null or tiktok_url ~* '^https://([a-z0-9-]+\\.)*tiktok\\.com(/|$)'),
  add constraint salons_youtube_url_https_check
    check (youtube_url is null or youtube_url ~* '^https://([a-z0-9-]+\\.)*(youtube\\.com|youtu\\.be)(/|$)');
