-- ============================================================
-- Timbo · Seed de catálogos (provincias y ciudades)
-- ============================================================

insert into public.provinces (name) values
  ('Ciudad Autónoma de Buenos Aires'),
  ('Buenos Aires'),
  ('Catamarca'),
  ('Chaco'),
  ('Chubut'),
  ('Córdoba'),
  ('Corrientes'),
  ('Entre Ríos'),
  ('Formosa'),
  ('Jujuy'),
  ('La Pampa'),
  ('La Rioja'),
  ('Mendoza'),
  ('Misiones'),
  ('Neuquén'),
  ('Río Negro'),
  ('Salta'),
  ('San Juan'),
  ('San Luis'),
  ('Santa Cruz'),
  ('Santa Fe'),
  ('Santiago del Estero'),
  ('Tierra del Fuego'),
  ('Tucumán')
on conflict (name) do nothing;

insert into public.cities (province_id, name)
select p.id, v.city
from public.provinces p
join (values
  ('Ciudad Autónoma de Buenos Aires', 'Ciudad Autónoma de Buenos Aires'),
  ('Buenos Aires', 'La Plata'),
  ('Buenos Aires', 'Mar del Plata'),
  ('Buenos Aires', 'Bahía Blanca'),
  ('Buenos Aires', 'Tandil'),
  ('Buenos Aires', 'Quilmes'),
  ('Buenos Aires', 'San Isidro'),
  ('Buenos Aires', 'Morón'),
  ('Buenos Aires', 'Lomas de Zamora'),
  ('Buenos Aires', 'Avellaneda'),
  ('Buenos Aires', 'Tigre'),
  ('Buenos Aires', 'Pilar'),
  ('Buenos Aires', 'Vicente López'),
  ('Córdoba', 'Córdoba'),
  ('Córdoba', 'Villa Carlos Paz'),
  ('Córdoba', 'Río Cuarto'),
  ('Santa Fe', 'Rosario'),
  ('Santa Fe', 'Santa Fe'),
  ('Santa Fe', 'Rafaela'),
  ('Mendoza', 'Mendoza'),
  ('Mendoza', 'San Rafael'),
  ('Tucumán', 'San Miguel de Tucumán'),
  ('Salta', 'Salta'),
  ('Neuquén', 'Neuquén'),
  ('Río Negro', 'San Carlos de Bariloche'),
  ('Misiones', 'Posadas'),
  ('Chaco', 'Resistencia'),
  ('Corrientes', 'Corrientes'),
  ('Entre Ríos', 'Paraná'),
  ('Jujuy', 'San Salvador de Jujuy'),
  ('San Juan', 'San Juan'),
  ('San Luis', 'San Luis'),
  ('La Pampa', 'Santa Rosa'),
  ('Chubut', 'Comodoro Rivadavia'),
  ('Santa Cruz', 'Río Gallegos'),
  ('Tierra del Fuego', 'Ushuaia'),
  ('Catamarca', 'San Fernando del Valle de Catamarca'),
  ('La Rioja', 'La Rioja'),
  ('Formosa', 'Formosa'),
  ('Santiago del Estero', 'Santiago del Estero')
) as v(province, city)
  on v.province = p.name
on conflict (province_id, name) do nothing;
