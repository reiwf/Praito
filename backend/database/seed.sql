-- Raito — sample data so the guest site & console have content to show.
-- Safe to run multiple times (uses stable slugs / labels with upserts where possible).

-- Vehicles
insert into vehicles (label, vehicle_type, make, model, year, plate, color, capacity_pax, capacity_luggage, status)
values
  ('Toyota Alphard — Black', 'van',    'Toyota', 'Alphard', 2023, 'Tokyo 300 A-1234', 'Black', 6, 4, 'active'),
  ('Toyota Crown — White',   'sedan',  'Toyota', 'Crown',   2022, 'Tokyo 500 B-5678', 'White', 3, 2, 'active'),
  ('Hiace Grand Cabin',      'minibus','Toyota', 'Hiace',   2021, 'Tokyo 800 C-9012', 'Silver', 9, 8, 'active')
on conflict do nothing;

-- Drivers (no login accounts yet; admin can link profiles later)
insert into drivers (full_name, email, phone, license_no, languages, status, bio)
values
  ('Kenji Tanaka', 'kenji@example.com', '+81-90-1111-2222', 'JP-LIC-0001', '{ja,en}',    'active', 'Friendly Tokyo guide-driver, 10+ years.'),
  ('Maria Santos',  'maria@example.com', '+81-90-3333-4444', 'JP-LIC-0002', '{en,es,ja}', 'active', 'Multilingual driver, specialises in day tours.')
on conflict do nothing;

-- Services (published so they appear on the guest site)
insert into services (slug, title, summary, description, service_type, pricing_unit, base_price, currency, min_duration, max_pax, region, is_published, sort_order, itinerary)
values
  ('tokyo-hourly-hire',
   'Private Driver — Hourly Hire (Tokyo)',
   'Your own driver & vehicle, by the hour. Go anywhere, change plans freely.',
   'Book a private driver and vehicle for as long as you need. Perfect for shopping, business, or exploring the city at your own pace. Minimum 3 hours.',
   'hourly', 'per_hour', 6000, 'JPY', 3, 6, 'Tokyo', true, 1, null),

  ('mt-fuji-day-tour',
   'Mt. Fuji Full-Day Private Tour',
   'A full day to Mt. Fuji & the Five Lakes with a private driver.',
   'A relaxed full-day charter to Mt. Fuji, Lake Kawaguchi, and the surrounding area. Itinerary flexible to your interests.',
   'tour', 'per_day', 60000, 'JPY', 1, 6, 'Tokyo / Yamanashi', true, 2,
   '[{"time":"08:00","title":"Hotel pickup","description":"Pickup from your Tokyo hotel"},
     {"time":"10:30","title":"Mt. Fuji 5th Station","description":"Views and photo stop"},
     {"time":"12:30","title":"Lake Kawaguchi lunch","description":"Local lunch by the lake"},
     {"time":"15:00","title":"Oshino Hakkai","description":"Spring-water village walk"},
     {"time":"18:00","title":"Return to Tokyo","description":"Drop-off at your hotel"}]'::jsonb)
on conflict (slug) do nothing;
