alter table public.salons
  add column if not exists brand_primary text,
  add column if not exists brand_secondary text,
  add column if not exists brand_accent text,
  add column if not exists brand_surface text,
  add column if not exists brand_style text not null default 'classic',
  add column if not exists brand_layout text not null default 'standard';

alter table public.salons
  add constraint salons_brand_primary_hex_check check (brand_primary is null or brand_primary ~ '^#[0-9A-Fa-f]{6}$'),
  add constraint salons_brand_secondary_hex_check check (brand_secondary is null or brand_secondary ~ '^#[0-9A-Fa-f]{6}$'),
  add constraint salons_brand_accent_hex_check check (brand_accent is null or brand_accent ~ '^#[0-9A-Fa-f]{6}$'),
  add constraint salons_brand_surface_hex_check check (brand_surface is null or brand_surface ~ '^#[0-9A-Fa-f]{6}$'),
  add constraint salons_brand_style_check check (brand_style in ('classic','minimal','bold')),
  add constraint salons_brand_layout_check check (brand_layout in ('standard','compact','editorial'));
