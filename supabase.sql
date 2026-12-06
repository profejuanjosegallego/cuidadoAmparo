-- =========================================================
-- Cuidado de Amparo — estructura de la base de datos
-- Pegar completo en Supabase → SQL Editor → Run
-- =========================================================

-- Tabla única clave/valor (turnos, ficha, medicinas, novedades)
create table if not exists public.kv (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- PIN de la familia (nadie lo puede leer desde la app)
create table if not exists public.app_secret (
  id  int primary key default 1 check (id = 1),
  pin text not null
);

-- Seguridad: nadie entra directo a las tablas; solo por las funciones con PIN
alter table public.kv enable row level security;
alter table public.app_secret enable row level security;
revoke all on public.kv, public.app_secret from anon, authenticated;

create or replace function public._check_pin(p_pin text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from app_secret where id = 1 and pin = p_pin) then
    raise exception 'PIN incorrecto' using errcode = '28000';
  end if;
end $$;

create or replace function public.kv_list(p_pin text, p_prefix text)
returns table (key text, value jsonb, updated_at timestamptz, updated_by text)
language plpgsql security definer set search_path = public as $$
begin
  perform _check_pin(p_pin);
  return query
    select k.key, k.value, k.updated_at, k.updated_by
    from kv k
    where k.key like coalesce(p_prefix, '') || '%'
    order by k.key;
end $$;

create or replace function public.kv_set(p_pin text, p_key text, p_value jsonb, p_by text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _check_pin(p_pin);
  if p_value is null then
    delete from kv where kv.key = p_key;
  else
    insert into kv (key, value, updated_at, updated_by)
    values (p_key, p_value, now(), p_by)
    on conflict on constraint kv_pkey
    do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by;
  end if;
end $$;

revoke all on function public._check_pin(text) from public, anon, authenticated;
revoke all on function public.kv_list(text, text) from public;
revoke all on function public.kv_set(text, text, jsonb, text) from public;
grant execute on function public.kv_list(text, text) to anon, authenticated;
grant execute on function public.kv_set(text, text, jsonb, text) to anon, authenticated;

-- PIN de la familia (cámbialo aquí y vuelve a ejecutar solo esta línea cuando quieras)
insert into public.app_secret (id, pin) values (1, 'CAMBIA-ESTE-PIN')
on conflict (id) do update set pin = excluded.pin;
