-- Enforce the privacy and validity rules for exact provider coordinates at the database boundary.
-- Public UI filtering is not a security boundary: owners and API clients must not be
-- able to persist an exact location for independent professionals who only visit homes.
ALTER TABLE public.salons
  ADD CONSTRAINT salons_coordinate_privacy_and_range_check
  CHECK (
    (latitude IS NULL AND longitude IS NULL)
    OR (
      latitude IS NOT NULL
      AND longitude IS NOT NULL
      AND latitude BETWEEN -90 AND 90
      AND longitude BETWEEN -180 AND 180
      AND NOT (provider_type = 'independent' AND service_mode = 'home')
    )
  );

-- Salon creation and management require authentication; anonymous visitors only
-- need read access to rows permitted by the existing public-read RLS policy.
REVOKE ALL PRIVILEGES ON TABLE public.salons FROM anon;
GRANT SELECT ON TABLE public.salons TO anon;

-- Keep authenticated owner/admin CRUD while removing unnecessary table-level
-- privileges such as TRUNCATE, TRIGGER and REFERENCES.
REVOKE ALL PRIVILEGES ON TABLE public.salons FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.salons TO authenticated;
