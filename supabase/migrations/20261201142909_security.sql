-- =====================================================================
-- Salas · 0002 · Seguridad
-- Funciones de sesión, triggers, permisos (GRANT) y políticas RLS.
-- Dos capas: GRANT decide qué TABLAS/COLUMNAS se tocan; RLS, qué FILAS.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Funciones de sesión
-- SECURITY DEFINER: leen members sin pasar por su RLS (evita recursión).
-- search_path vacío: evita que se resuelvan nombres en otro esquema.
-- ---------------------------------------------------------------------
create or replace function private.my_member_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.members where user_id = auth.uid()
$$;

create or replace function private.my_company_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select company_id from public.members where user_id = auth.uid()
$$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.members where user_id = auth.uid()), false)
$$;

-- La empresa y la persona salen de la sesión, nunca del cliente.
alter table public.members  alter column company_id set default private.my_company_id();
alter table public.rooms    alter column company_id set default private.my_company_id();
alter table public.bookings alter column company_id set default private.my_company_id();
alter table public.bookings alter column member_id  set default private.my_member_id();

-- ---------------------------------------------------------------------
-- 2. Triggers
-- ---------------------------------------------------------------------

-- Historia de una reserva: una cancelada no se modifica ni se reactiva,
-- y la fecha de cancelación la pone el servidor.
create or replace function private.bookings_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status = 'cancelled' then
    raise exception 'Una reserva cancelada no se puede modificar' using errcode = 'P0001';
  end if;
  if new.status = 'cancelled' then
    new.cancelled_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists bookings_before_update on public.bookings;
create trigger bookings_before_update
  before update on public.bookings
  for each row execute function private.bookings_before_update();

-- Al crear una cuenta en Supabase Auth, se enlaza con la persona que tiene
-- ese correo. Una cuenta sin persona no pertenece a ninguna empresa y no ve nada.
create or replace function private.link_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.members
     set user_id = new.id
   where email = lower(new.email) and user_id is null;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.link_auth_user();

-- ---------------------------------------------------------------------
-- 3. Permisos: primero se quita todo, después se da lo mínimo.
-- ---------------------------------------------------------------------
revoke all on all tables    in schema public  from anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

grant usage   on schema private                  to authenticated, service_role;
grant execute on all functions in schema private to authenticated, service_role;

grant select                                       on public.companies to authenticated;
grant select                                       on public.members   to authenticated;
grant insert (full_name, email, area)              on public.members   to authenticated;
grant select                                       on public.rooms     to authenticated;
grant insert (name, capacity)                      on public.rooms     to authenticated;
grant update (name, capacity)                      on public.rooms     to authenticated;
grant select                                       on public.bookings  to authenticated;
grant insert (room_id, starts_at, ends_at)         on public.bookings  to authenticated;
grant update (room_id, starts_at, ends_at, status) on public.bookings  to authenticated;
-- Sin DELETE en ninguna tabla: la historia no se borra.

-- service_role (solo servidor: seed) ignora RLS.
grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------
-- 4. Row Level Security. Regla base: company_id = empresa de la sesión.
-- (select f()) hace que Postgres evalúe la función una vez por consulta.
-- ---------------------------------------------------------------------
alter table public.companies enable row level security;
alter table public.members   enable row level security;
alter table public.rooms     enable row level security;
alter table public.bookings  enable row level security;

drop policy if exists companies_select on public.companies;
create policy companies_select on public.companies for select to authenticated
  using (id = (select private.my_company_id()));

-- Personas: el admin ve a toda su empresa; el colaborador solo a sí mismo.
drop policy if exists members_select on public.members;
create policy members_select on public.members for select to authenticated
  using (
    company_id = (select private.my_company_id())
    and ((select private.is_admin()) or user_id = (select auth.uid()))
  );

-- Solo el admin da de alta personas, y en su empresa. Siempre como
-- colaborador: la columna role no tiene GRANT de inserción.
drop policy if exists members_insert on public.members;
create policy members_insert on public.members for insert to authenticated
  with check ((select private.is_admin()) and company_id = (select private.my_company_id()));

drop policy if exists rooms_select on public.rooms;
create policy rooms_select on public.rooms for select to authenticated
  using (company_id = (select private.my_company_id()));

drop policy if exists rooms_insert on public.rooms;
create policy rooms_insert on public.rooms for insert to authenticated
  with check ((select private.is_admin()) and company_id = (select private.my_company_id()));

drop policy if exists rooms_update on public.rooms;
create policy rooms_update on public.rooms for update to authenticated
  using      ((select private.is_admin()) and company_id = (select private.my_company_id()))
  with check ((select private.is_admin()) and company_id = (select private.my_company_id()));

-- Reservas: el admin ve y gestiona todas las de su empresa; el colaborador, las suyas.
drop policy if exists bookings_select on public.bookings;
create policy bookings_select on public.bookings for select to authenticated
  using (
    company_id = (select private.my_company_id())
    and ((select private.is_admin()) or member_id = (select private.my_member_id()))
  );

-- Cada usuario reserva a su nombre (member_id sale del default, no del cliente).
drop policy if exists bookings_insert on public.bookings;
create policy bookings_insert on public.bookings for insert to authenticated
  with check (
    company_id = (select private.my_company_id())
    and member_id = (select private.my_member_id())
    and status = 'active'
  );

drop policy if exists bookings_update on public.bookings;
create policy bookings_update on public.bookings for update to authenticated
  using (
    company_id = (select private.my_company_id())
    and ((select private.is_admin()) or member_id = (select private.my_member_id()))
  )
  with check (
    company_id = (select private.my_company_id())
    and ((select private.is_admin()) or member_id = (select private.my_member_id()))
  );
