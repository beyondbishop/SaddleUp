-- Add Collegiate as an approved saddle brand. Keep in sync with src/lib/saddle-catalog.ts.
-- Already applied to production on 2026-12-14. Safe to run twice.
insert into brands (name, slug, approved) values ('Collegiate', 'collegiate', true)
on conflict do nothing;
