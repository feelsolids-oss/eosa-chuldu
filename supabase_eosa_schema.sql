-- 『어사출두 - 제1장 진안고원』 Supabase 클라우드 세이브 & 서열 보드 스키마 (50인+ 운영 최적화)
-- Supabase SQL Editor에 그대로 붙여넣어 실행하면 sync_eosa_player, restore_eosa_player, eosa_leaderboard가 즉시 활성화됩니다.

create table if not exists public.eosa_players (
  nickname text primary key check (char_length(nickname) between 2 and 16),
  pin_hash text not null check (char_length(pin_hash) = 64),
  region text not null default '진안읍',
  level integer not null default 1 check (level between 1 and 999),
  mapae_tier integer not null default 1 check (mapae_tier between 1 and 5),
  best_stage text not null default '1-1',
  best_stage_index integer not null default 0 check (best_stage_index between 0 and 10),
  combat_power bigint not null default 0 check (combat_power between 0 and 50000000),
  save_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_eosa_players_cp_desc on public.eosa_players (combat_power desc);
create index if not exists idx_eosa_players_region_cp on public.eosa_players (region, combat_power desc);

alter table public.eosa_players enable row level security;

-- 민감 컬럼(pin_hash, save_data)을 제외한 공개 서열 조회 전용 뷰
create or replace view public.eosa_leaderboard as
select
  nickname,
  region,
  level,
  mapae_tier,
  best_stage,
  best_stage_index,
  combat_power,
  updated_at
from public.eosa_players
order by combat_power desc, updated_at asc;

grant select on public.eosa_leaderboard to anon, authenticated;

-- 1. 호패 신규 등록 또는 PIN 일치 시 세이브 & 전투력 동기화 RPC
create or replace function public.sync_eosa_player(
  p_nickname text,
  p_pin_hash text,
  p_region text,
  p_level integer,
  p_mapae_tier integer,
  p_best_stage text,
  p_best_stage_index integer,
  p_combat_power bigint,
  p_save_data jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing_hash text;
  v_clamped_cp bigint := greatest(0, least(50000000, coalesce(p_combat_power, 0)));
begin
  select pin_hash into v_existing_hash
  from public.eosa_players
  where nickname = p_nickname;

  if v_existing_hash is not null and v_existing_hash <> p_pin_hash then
    return jsonb_build_object('ok', false, 'error', 'PIN_MISMATCH', 'message', '이미 등록된 어사 호칭이거나 보안 PIN이 일치하지 않습니다.');
  end if;

  insert into public.eosa_players (
    nickname, pin_hash, region, level, mapae_tier,
    best_stage, best_stage_index, combat_power, save_data, updated_at
  )
  values (
    p_nickname, p_pin_hash, coalesce(p_region, '진안읍'),
    greatest(1, coalesce(p_level, 1)),
    greatest(1, least(5, coalesce(p_mapae_tier, 1))),
    coalesce(p_best_stage, '1-1'),
    greatest(0, coalesce(p_best_stage_index, 0)),
    v_clamped_cp,
    coalesce(p_save_data, '{}'::jsonb),
    now()
  )
  on conflict (nickname) do update set
    region = excluded.region,
    level = excluded.level,
    mapae_tier = excluded.mapae_tier,
    best_stage = excluded.best_stage,
    best_stage_index = excluded.best_stage_index,
    combat_power = excluded.combat_power,
    save_data = excluded.save_data,
    updated_at = now();

  return jsonb_build_object('ok', true, 'combat_power', v_clamped_cp, 'synced_at', now());
end;
$$;

grant execute on function public.sync_eosa_player(text, text, text, integer, integer, text, integer, bigint, jsonb) to anon, authenticated;

-- 2. 다른 기기에서 호칭 + PIN 해시로 세이브 복원 RPC
create or replace function public.restore_eosa_player(
  p_nickname text,
  p_pin_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.eosa_players%rowtype;
begin
  select * into v_row
  from public.eosa_players
  where nickname = p_nickname;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND', 'message', '해당 어사 호칭으로 등록된 호패 기록을 찾을 수 없습니다.');
  end if;

  if v_row.pin_hash <> p_pin_hash then
    return jsonb_build_object('ok', false, 'error', 'PIN_MISMATCH', 'message', '보안 PIN 4자리가 일치하지 않습니다.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'nickname', v_row.nickname,
    'region', v_row.region,
    'level', v_row.level,
    'mapae_tier', v_row.mapae_tier,
    'combat_power', v_row.combat_power,
    'save_data', v_row.save_data,
    'updated_at', v_row.updated_at
  );
end;
$$;

grant execute on function public.restore_eosa_player(text, text) to anon, authenticated;
