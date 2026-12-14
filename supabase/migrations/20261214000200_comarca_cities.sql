-- ============================================================
-- Timbo · Catálogo geográfico: Bariloche + Comarca Andina
-- Deja activas únicamente San Carlos de Bariloche y las
-- localidades de la Comarca Andina del Paralelo 42°.
-- ============================================================

begin;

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

do $$
declare
  v_bariloche_id bigint;
  v_allowed_ids  bigint[];
begin
  select c.id
  into v_bariloche_id
  from public.cities c
  join public.provinces p on p.id = c.province_id
  where p.name = 'Río Negro'
    and c.name = 'San Carlos de Bariloche'
  limit 1;

  select array_agg(c.id)
  into v_allowed_ids
  from public.cities c
  join public.provinces p on p.id = c.province_id
  where (p.name, c.name) in (
    ('Río Negro', 'San Carlos de Bariloche'),
    ('Río Negro', 'El Bolsón'),
    ('Chubut', 'Lago Puelo'),
    ('Chubut', 'El Hoyo'),
    ('Chubut', 'Epuyén'),
    ('Chubut', 'Cholila'),
    ('Chubut', 'El Maitén')
  );

  -- Reasignar o limpiar referencias existentes antes de eliminar ciudades
  update public.profiles
  set city_id = null
  where city_id is not null
    and not (city_id = any(v_allowed_ids));

  update public.teams
  set city_id = v_bariloche_id
  where not (city_id = any(v_allowed_ids));

  update public.venues
  set city_id = v_bariloche_id
  where not (city_id = any(v_allowed_ids));

  update public.challenges
  set city_id = v_bariloche_id
  where not (city_id = any(v_allowed_ids));

  delete from public.cities
  where not (id = any(v_allowed_ids));

  delete from public.provinces
  where name not in ('Río Negro', 'Chubut');
end $$;

commit;
