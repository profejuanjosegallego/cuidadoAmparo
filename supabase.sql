-- =========================================================
-- Cuidado de Amparo — estructura de la base de datos (acceso abierto, sin PIN)
-- Pegar completo en Supabase → SQL Editor → Run
-- =========================================================

create table if not exists public.kv (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- Nadie entra directo a la tabla; solo por las dos funciones de abajo
alter table public.kv enable row level security;
revoke all on public.kv from anon, authenticated;

-- Limpieza de la versión anterior con PIN
drop function if exists public.kv_list(text, text);
drop function if exists public.kv_set(text, text, jsonb, text);
drop function if exists public._check_pin(text);
drop table if exists public.app_secret;

create or replace function public.kv_list(p_prefix text default '')
returns table (key text, value jsonb, updated_at timestamptz, updated_by text)
language sql security definer set search_path = public as $$
  select k.key, k.value, k.updated_at, k.updated_by
  from kv k
  where k.key like coalesce(p_prefix, '') || '%'
  order by k.key;
$$;

create or replace function public.kv_set(p_key text, p_value jsonb, p_by text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_value is null then
    delete from kv where kv.key = p_key;
  else
    insert into kv (key, value, updated_at, updated_by)
    values (p_key, p_value, now(), p_by)
    on conflict on constraint kv_pkey
    do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by;
  end if;
end $$;

grant execute on function public.kv_list(text) to anon, authenticated;
grant execute on function public.kv_set(text, jsonb, text) to anon, authenticated;
