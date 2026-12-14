-- ============================================================
-- Timbo · Seed de catálogos (provincias y ciudades)
-- ============================================================

insert into public.provinces (name) values
  ('Río Negro'),
  ('Chubut')
on conflict (name) do nothing;

insert into public.cities (province_id, name)
select p.id, v.city
from public.provinces p
join (values
  ('Río Negro', 'San Carlos de Bariloche'),
  ('Río Negro', 'El Bolsón'),
  ('Chubut', 'Lago Puelo'),
  ('Chubut', 'El Hoyo'),
  ('Chubut', 'Epuyén'),
  ('Chubut', 'Cholila'),
  ('Chubut', 'El Maitén')
) as v(province, city)
  on v.province = p.name
on conflict (province_id, name) do nothing;
