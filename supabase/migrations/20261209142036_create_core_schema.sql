-- Core multi-user trading journal schema.
-- Monetary P&L is entered by the trader. No instrument-value assumptions are used.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (
    display_name is null or char_length(display_name) <= 100
  )
);

create table public.trading_pairs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  symbol text not null,
  created_at timestamptz not null default now(),
  constraint trading_pairs_symbol_not_blank check (char_length(btrim(symbol)) > 0),
  constraint trading_pairs_symbol_length check (char_length(symbol) <= 32),
  constraint trading_pairs_id_user_unique unique (id, user_id)
);

create unique index trading_pairs_user_symbol_unique
  on public.trading_pairs (user_id, lower(symbol));

create table public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  trading_pair_id uuid not null,
  direction text not null,
  opened_at timestamptz,
  closed_at timestamptz not null,
  trading_date date not null,
  timezone_at_close text not null default 'UTC',
  realized_pnl numeric(20, 8) not null,
  pnl_currency text not null,
  entry_price numeric(24, 10),
  stop_loss numeric(24, 10),
  take_profit numeric(24, 10),
  exit_price numeric(24, 10),
  position_size numeric(24, 10),
  risk_amount numeric(20, 8),
  setup text,
  notes text,
  emotion text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trades_pair_owner_fk foreign key (trading_pair_id, user_id)
    references public.trading_pairs (id, user_id) on delete restrict,
  constraint trades_direction_check check (direction in ('long', 'short')),
  constraint trades_closed_after_opened_check check (
    opened_at is null or closed_at >= opened_at
  ),
  constraint trades_timezone_not_blank check (char_length(btrim(timezone_at_close)) > 0),
  constraint trades_currency_code_check check (pnl_currency ~ '^[A-Z]{3}$'),
  constraint trades_risk_nonnegative_check check (risk_amount is null or risk_amount >= 0),
  constraint trades_position_size_nonnegative_check check (
    position_size is null or position_size >= 0
  ),
  constraint trades_id_user_unique unique (id, user_id)
);

create index trades_user_date_idx
  on public.trades (user_id, trading_date desc, closed_at desc);

create index trades_user_pair_idx
  on public.trades (user_id, trading_pair_id);

create table public.trade_screenshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  trade_id uuid not null,
  storage_path text not null unique,
  original_filename text,
  caption text,
  created_at timestamptz not null default now(),
  constraint trade_screenshots_trade_owner_fk foreign key (trade_id, user_id)
    references public.trades (id, user_id) on delete cascade,
  constraint trade_screenshots_path_owner_check check (
    storage_path like user_id::text || '/' || trade_id::text || '/%'
  ),
  constraint trade_screenshots_filename_length check (
    original_filename is null or char_length(original_filename) <= 255
  )
);

create index trade_screenshots_trade_idx
  on public.trade_screenshots (user_id, trade_id);

-- Keep grants explicit. RLS determines which rows each authenticated user owns.
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.trading_pairs to authenticated;
grant select, insert, update, delete on public.trades to authenticated;
grant select, insert, update, delete on public.trade_screenshots to authenticated;

alter table public.profiles enable row level security;
alter table public.trading_pairs enable row level security;
alter table public.trades enable row level security;
alter table public.trade_screenshots enable row level security;

create policy "Users can read their profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users can create their profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update their profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can manage their trading pairs"
  on public.trading_pairs for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage their trades"
  on public.trades for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage their screenshot records"
  on public.trade_screenshots for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Private screenshots are stored at <user-id>/<trade-id>/<unique-filename>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'trade-screenshots',
  'trade-screenshots',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Users can read screenshots for their trades"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.trades t
      where t.id::text = (storage.foldername(name))[2]
        and t.user_id = (select auth.uid())
    )
  );

create policy "Users can upload screenshots to their trades"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.trades t
      where t.id::text = (storage.foldername(name))[2]
        and t.user_id = (select auth.uid())
    )
  );

create policy "Users can delete screenshots from their trades"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.trades t
      where t.id::text = (storage.foldername(name))[2]
        and t.user_id = (select auth.uid())
    )
  );
