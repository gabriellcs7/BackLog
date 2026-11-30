-- One automatic welcome tour per newly created account, across tabs and devices.
begin;

create table if not exists public.product_tour_receipts (
    user_id uuid primary key references auth.users(id) on delete cascade,
    started_at timestamptz not null default now()
);
alter table public.product_tour_receipts enable row level security;
revoke all on table public.product_tour_receipts from public, anon, authenticated;

create or replace function public.claim_product_tour()
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
    owner_id uuid := auth.uid();
    inserted_count integer;
begin
    if owner_id is null then
        raise exception 'Sign in first';
    end if;
    -- Existing accounts do not receive an unexpected automatic tour.
    if not exists (
        select 1 from auth.users u
        where u.id = owner_id
          and u.raw_user_meta_data @> '{"backlog_tour_version":1}'::jsonb
    ) then
        return false;
    end if;
    -- The primary key arbitrates simultaneous requests atomically.
    insert into public.product_tour_receipts(user_id) values(owner_id)
    on conflict (user_id) do nothing;
    get diagnostics inserted_count = row_count;
    return inserted_count = 1;
end;
$$;
revoke all on function public.claim_product_tour() from public, anon, authenticated;
grant execute on function public.claim_product_tour() to authenticated;
notify pgrst, 'reload schema';
commit;
