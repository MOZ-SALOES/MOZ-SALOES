-- Não expor UUID interno do proprietário nem metadados de revisão através da API pública.
revoke select on public.beauty_marketplace_listings from anon, authenticated, public;

grant select (
 id, salon_id, title, brand, category, description, price_mzn,
 image_path, province, district, neighborhood, address, latitude,
 longitude, status, created_at, updated_at
) on public.beauty_marketplace_listings to anon;

grant select (
 id, salon_id, title, brand, category, description, price_mzn,
 image_path, province, district, neighborhood, address, latitude,
 longitude, status, moderation_note, created_at, updated_at
) on public.beauty_marketplace_listings to authenticated;
