-- =====================================================================
-- Salas · 0003 · Funcionalidades
-- Carga masiva atómica de personas y reporte de ocupación con
-- umbral de privacidad.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Auxiliares privadas
-- ---------------------------------------------------------------------

-- Umbral de privacidad del reporte. Un único lugar donde se define.
create or replace function private.report_min_group_size() returns int
language sql immutable as $$ select 5 $$;

-- ¿Existe ya este correo en CUALQUIER empresa? El correo es único global
-- (como el login), así que se informa por fila en la carga CSV.
create or replace function private.email_taken(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where email = lower(trim(p_email)))
$$;

revoke all     on function private.report_min_group_size() from public, anon;
revoke all     on function private.email_taken(text)       from public, anon;
grant  execute on function private.report_min_group_size() to authenticated, service_role;
grant  execute on function private.email_taken(text)       to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Carga masiva de personas
-- Una función = una transacción: se insertan TODAS las filas o NINGUNA.
-- SECURITY INVOKER: corre con los permisos y la RLS del admin que la llama.
-- Devuelve {ok:true, inserted} o {ok:false, errors:[{row, message}]}.
-- ---------------------------------------------------------------------
create or replace function public.import_members(p_rows jsonb)
returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  max_rows constant int := 1000;
  max_name constant int := 120;   -- igual que el check de members.full_name
  max_area constant int := 80;    -- igual que el check de members.area

  v_errors   jsonb  := '[]'::jsonb;
  v_row      jsonb;
  v_i        int    := 0;
  v_name     text;
  v_email    text;
  v_area     text;
  v_seen     text[] := '{}';
  v_inserted int;
begin
  if not private.is_admin() then
    raise exception 'Solo un administrador puede cargar usuarios' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    return jsonb_build_object('ok', false, 'errors',
      jsonb_build_array(jsonb_build_object('row', null, 'message', 'El archivo no tiene filas')));
  end if;
  if jsonb_array_length(p_rows) > max_rows then
    return jsonb_build_object('ok', false, 'errors',
      jsonb_build_array(jsonb_build_object('row', null,
        'message', format('Máximo %s filas por carga', max_rows))));
  end if;

  -- 1) Validar todas las filas y juntar los errores.
  for v_row in select * from jsonb_array_elements(p_rows) loop
    v_i     := v_i + 1;
    v_name  := trim(coalesce(v_row ->> 'nombre', ''));
    v_email := lower(trim(coalesce(v_row ->> 'correo', '')));
    v_area  := trim(coalesce(v_row ->> 'area', ''));

    if v_name = '' or length(v_name) > max_name then
      v_errors := v_errors || jsonb_build_object('row', v_i, 'message', 'Nombre vacío o demasiado largo');
    end if;
    if not private.is_valid_email(v_email) then
      v_errors := v_errors || jsonb_build_object('row', v_i, 'message', 'Correo inválido');
    elsif v_email = any (v_seen) then
      v_errors := v_errors || jsonb_build_object('row', v_i, 'message', 'Correo repetido en el archivo');
    elsif private.email_taken(v_email) then
      v_errors := v_errors || jsonb_build_object('row', v_i, 'message', 'El correo ya está registrado');
    end if;
    if v_area = '' or length(v_area) > max_area then
      v_errors := v_errors || jsonb_build_object('row', v_i, 'message', 'Área vacía o demasiado larga');
    end if;
    v_seen := v_seen || v_email;
  end loop;

  if jsonb_array_length(v_errors) > 0 then
    return jsonb_build_object('ok', false, 'errors', v_errors);
  end if;

  -- 2) Insertar todo en una sola sentencia. Si algo falla igual (p. ej. otra
  --    carga simultánea con el mismo correo), la excepción revierte todo.
  insert into public.members (full_name, email, area)
  select trim(r ->> 'nombre'), lower(trim(r ->> 'correo')), trim(r ->> 'area')
    from jsonb_array_elements(p_rows) as r;
  get diagnostics v_inserted = row_count;

  return jsonb_build_object('ok', true, 'inserted', v_inserted);
end $$;

-- ---------------------------------------------------------------------
-- Reporte de ocupación por área y mes
-- Áreas con menos de 5 personas -> se suman en «Otras áreas».
-- is_grouped indica esa fila, así la app no repite la etiqueta.
-- SECURITY INVOKER: la RLS del admin limita todo a su empresa.
-- ---------------------------------------------------------------------
create or replace function public.occupancy_report()
returns table (month date, area text, people bigint, bookings bigint, hours numeric, is_grouped boolean)
language plpgsql stable security invoker set search_path = '' as $$
#variable_conflict use_column
declare
  min_group   constant int  := private.report_min_group_size();
  other_label constant text := 'Otras áreas';
begin
  if not private.is_admin() then
    raise exception 'Solo un administrador puede ver el reporte' using errcode = '42501';
  end if;

  return query
  with area_sizes as (
    select m.area, count(*) as n
      from public.members m
     where m.company_id = private.my_company_id()
     group by m.area
  ),
  area_groups as (
    select s.area,
           case when s.n >= min_group then s.area else other_label end as grp
      from area_sizes s
  ),
  group_sizes as (
    select g.grp, sum(s.n)::bigint as people
      from area_sizes s join area_groups g on g.area = s.area
     group by g.grp
  ),
  used as (
    select date_trunc('month', b.starts_at at time zone c.timezone)::date as month,
           g.grp,
           extract(epoch from b.ends_at - b.starts_at) / 3600.0 as h
      from public.bookings b
      join public.members m   on m.id = b.member_id
      join public.companies c on c.id = b.company_id
      join area_groups g      on g.area = m.area
     where b.status = 'active'
       and b.company_id = private.my_company_id()
  )
  select u.month,
         u.grp,
         gs.people,
         count(*),
         round(sum(u.h)::numeric, 1),
         u.grp = other_label
    from used u
    join group_sizes gs on gs.grp = u.grp
   group by u.month, u.grp, gs.people
   order by u.month desc, (u.grp = other_label), u.grp;
end $$;

-- Postgres da EXECUTE a todos por defecto: se quita y se da solo a authenticated.
revoke all     on function public.import_members(jsonb) from public, anon;
revoke all     on function public.occupancy_report()    from public, anon;
grant  execute on function public.import_members(jsonb) to authenticated;
grant  execute on function public.occupancy_report()    to authenticated;