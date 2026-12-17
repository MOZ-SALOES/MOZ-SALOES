-- Index the moderator foreign key to avoid slow profile deletes/updates on job listings.
create index if not exists beauty_job_listings_reviewed_by_idx
  on public.beauty_job_listings (reviewed_by);
