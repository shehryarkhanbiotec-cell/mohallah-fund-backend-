-- Mohalla Fund — Migration 003: Repeatable Fictional Demo Seed (Model Town, Blocks A-D)
-- CLEARLY LABELED DEMO DATA. No real residents, addresses, phone numbers, or money.

-- Fixed deterministic UUIDs for repeatable fixtures and tests
-- Blocks A-D
insert into public.blocks (id, code, name, description, is_demo_data)
values
  ('10000000-0000-0000-0000-000000000001', 'A', 'Block A', '[DEMO DATA] Model Town Block A — North Park Sector', true),
  ('10000000-0000-0000-0000-000000000002', 'B', 'Block B', '[DEMO DATA] Model Town Block B — Central Market Street', true),
  ('10000000-0000-0000-0000-000000000003', 'C', 'Block C', '[DEMO DATA] Model Town Block C — School Lane', true),
  ('10000000-0000-0000-0000-000000000004', 'D', 'Block D', '[DEMO DATA] Model Town Block D — Canal Road Edge', true)
on conflict (code) do nothing;

-- Fictional Households (private fields never returned by public endpoints)
insert into public.households (id, block_id, household_name, private_address, private_phone, verification_status, is_demo_data)
values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', '[DEMO] Ayesha Household (B-14)', 'House 14, Street 3, Model Town B (fictional)', '+92-300-0000014', 'verified', true),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', '[DEMO] Farhan Household (B-18)', 'House 18, Street 3, Model Town B (fictional)', '+92-300-0000018', 'verified', true),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', '[DEMO] Nadia Household (B-22)', 'House 22, Street 4, Model Town B (fictional)', '+92-300-0000022', 'verified', true),
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', '[DEMO] Imran Household (A-07)', 'House 7, Street 1, Model Town A (fictional)', '+92-300-0000007', 'verified', true),
  ('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000003', '[DEMO] Zubair Household (C-11)', 'House 11, Street 2, Model Town C (fictional)', '+92-300-0000011', 'verified', true),
  ('20000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000004', '[DEMO] Hina Household (D-05)', 'House 5, Street 6, Model Town D (fictional)', '+92-300-0000005', 'verified', true),
  ('20000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000001', '[DEMO] Bilal Captain Household (A-02)', 'House 2, Park Ave, Model Town A (fictional)', '+92-300-0000002', 'verified', true),
  ('20000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000003', '[DEMO] Sana Captain Household (C-03)', 'House 3, School Ln, Model Town C (fictional)', '+92-300-0000003', 'verified', true),
  ('20000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000004', '[DEMO] Raza Captain Household (D-09)', 'House 9, Canal Rd, Model Town D (fictional)', '+92-300-0000009', 'verified', true),
  ('20000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000002', '[DEMO] Unverified Household (B-99)', 'House 99, Street 9, Model Town B (fictional)', '+92-300-0000099', 'pending', true)
on conflict (id) do nothing;

-- NOTE: Create matching Supabase Auth users first (via Admin API or local seed script)
-- before inserting into public.profiles, because profiles.id references auth.users(id).
-- Profile UUID mapping expected by backend seed script:
--   30000000-0000-0000-0000-000000000001 -> Ayesha (resident, Block B)
--   30000000-0000-0000-0000-000000000002 -> Bilal (captain, Block A)
--   30000000-0000-0000-0000-000000000003 -> Sana (captain, Block C)
--   30000000-0000-0000-0000-000000000004 -> Raza (captain, Block D)
--   30000000-0000-0000-0000-000000000005 -> Tariq (vendor, CivicFlow Works)
--   30000000-0000-0000-0000-000000000006 -> Zara (vendor, GreenLine Civil)
--   30000000-0000-0000-0000-000000000007 -> Admin (admin)
--
-- Once auth.users rows exist, run the block below via `seed_demo_auth.py` or Supabase SQL Editor:
/*
insert into public.issues (id, block_id, reporter_profile_id, reporter_household_id, title, description, category, severity, latitude, longitude, status, photo_storage_path, safety_exception_logged, is_demo_data)
values
  ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '[DEMO DATA] Main Street Sewerage Overflow', 'Sewerage water is collecting along Block B Central Market Street after rain.', 'sewerage', 'high', 34.456100, 73.247200, 'reported', 'block-b/sewerage-demo.jpg', false, true),
  ('40000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000004', '[DEMO DATA] Broken Streetlight Near North Park', 'Three consecutive LED poles are dark near Block A North Park walkway.', 'streetlight', 'medium', 34.457800, 73.246100, 'under_review', null, false, true),
  ('40000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000005', '[DEMO DATA] Exposed Low-Hanging Power Cable', 'Safety-critical low-hanging wire above School Lane crossing after storm.', 'safety', 'safety_critical', 34.455200, 73.249000, 'under_review', null, true, true),
  ('40000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000006', '[DEMO DATA] Uncollected Corner Waste Bin', 'Overflowing garbage collection point on Canal Road Edge corner.', 'garbage', 'low', 34.454300, 73.250400, 'reported', null, false, true)
on conflict (id) do nothing;
*/
