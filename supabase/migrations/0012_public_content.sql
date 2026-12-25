-- 0012: what the public pages of Phase 5 need.
-- Safe to run more than once. No rule is changed: visitors still read published rows only.

-- How long a service usually takes, in the owner's words ("2-3 days", "Ongoing"). No prices.
alter table public.services add column if not exists duration text
  check (char_length(duration) <= 80);
