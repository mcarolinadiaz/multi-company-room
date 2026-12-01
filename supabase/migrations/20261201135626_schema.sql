-- =====================================================================
-- Salas · 0001 · Esquema
-- Tablas, tipos, restricciones e índices. Sin seguridad: los permisos,
-- la RLS y las funciones de sesión están en la migración de seguridad.
-- =====================================================================

-- Permite combinar "=" sobre uuid con "&&" sobre rangos en un mismo índice GiST,
-- que es lo que necesita la restricción EXCLUDE de bookings.
-- Va en el esquema "extensions" (convención de Supabase), no en public.
create extension if not exists btree_gist with schema extensions;

-- Esquema privado: no lo expone la Data API (no se puede llamar como RPC).
create schema if not exists private;

-- Formato de correo. Un único lugar: lo usan el check de members y la carga CSV.
create or replace function private.is_valid_email(p_email text) returns boolean
language sql immutable set search_path = '' as $$
  select p_email = lower(p_email) and p_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
$$;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
do $$ begin
  create type public.member_role as enum ('admin', 'collaborator');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum ('active', 'cancelled');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Empresas (tenants)
-- ---------------------------------------------------------------------
create table if not exists public.companies (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (length(trim(name)) between 1 and 120),
  timezone   text not null default 'America/Guayaquil',  -- define el "mes" del reporte
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Personas. Cada persona pertenece a UNA sola empresa.
-- user_id enlaza con la cuenta de Supabase Auth; es nulo para las
-- personas cargadas por CSV que todavía no tienen acceso.
-- ---------------------------------------------------------------------
create table if not exists public.members (
  id         uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete restrict,
  user_id    uuid unique references auth.users (id) on delete set null,
  full_name  text not null check (length(trim(full_name)) between 1 and 120),
  email      text not null unique check (private.is_valid_email(email)),
  area       text not null check (length(trim(area)) between 1 and 80),
  role       public.member_role not null default 'collaborator',
  created_at timestamptz not null default now(),
  unique (id, company_id)  -- destino de la FK compuesta de bookings
);
create index if not exists members_company_area_idx on public.members (company_id, area);

-- ---------------------------------------------------------------------
-- Salas de reunión
-- ---------------------------------------------------------------------
create table if not exists public.rooms (
  id         uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete restrict,
  name       text not null check (length(trim(name)) between 1 and 80),
  capacity   int  not null check (capacity between 1 and 500),
  created_at timestamptz not null default now(),
  unique (company_id, name),
  unique (id, company_id)  -- destino de la FK compuesta de bookings
);

-- ---------------------------------------------------------------------
-- Reservas. Nunca se borran: cancelar cambia status y guarda cancelled_at.
-- ---------------------------------------------------------------------
create table if not exists public.bookings (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null,
  room_id      uuid not null,
  member_id    uuid not null,
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  status       public.booking_status not null default 'active',
  cancelled_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  -- La sala y la persona tienen que ser de la MISMA empresa que la reserva.
  foreign key (room_id, company_id)   references public.rooms (id, company_id)   on delete restrict,
  foreign key (member_id, company_id) references public.members (id, company_id) on delete restrict,

  constraint bookings_valid_range
    check (ends_at > starts_at and ends_at - starts_at <= interval '12 hours'),

  -- Cancelada <=> tiene fecha de cancelación.
  constraint bookings_cancel_consistency
    check ((status = 'cancelled') = (cancelled_at is not null)),

  -- Dos reservas ACTIVAS de la misma sala no pueden solaparse, ni siquiera
  -- con solicitudes simultáneas: el índice GiST hace esperar y rechaza a la segunda.
  -- '[)' = semiabierto: 10:00–11:00 y 11:00–12:00 no chocan.
  constraint bookings_no_overlap exclude using gist (
    room_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status = 'active')
);
create index if not exists bookings_company_starts_idx on public.bookings (company_id, starts_at);
create index if not exists bookings_member_idx         on public.bookings (member_id);
