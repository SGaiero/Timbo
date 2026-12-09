-- ============================================================
-- Timbo · 0013 · Alta inmediata con email + contraseña
-- ============================================================
-- El proyecto tiene "Confirm email" activo en Supabase Auth, pero el SMTP
-- integrado está limitado a pocos mails por hora. Para el MVP priorizamos que
-- el registro sea clásico e inmediato: este trigger marca el email como
-- confirmado al crear el usuario.
--
-- GoTrue recarga el usuario después del INSERT (signupNewUser → conn.Reload),
-- así que detecta el email confirmado, no manda mail de confirmación y devuelve
-- sesión en el mismo request.
--
-- Tradeoff deliberado: no se verifica la propiedad del email. Si más adelante
-- se quiere exigir verificación, borrar este trigger y configurar SMTP propio.

create or replace function public.auto_confirm_email_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is not null and new.email_confirmed_at is null then
    new.email_confirmed_at := now();
    new.confirmation_sent_at := null;
    new.confirmation_token := '';
  end if;
  return new;
end;
$$;

drop trigger if exists auto_confirm_email_signup on auth.users;

create trigger auto_confirm_email_signup
before insert on auth.users
for each row execute function public.auto_confirm_email_signup();
