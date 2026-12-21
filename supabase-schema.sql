-- Diamond Cupid Kitchen & Events Service — Supabase PostgreSQL Schema
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> Run.
-- All reads/writes go through your Express server using SUPABASE_SERVICE_ROLE_KEY,
-- so Row Level Security (RLS) is enabled with no public browser policies.

create table if not exists stand_config (
  id text primary key,
  stand_name text not null,
  campus_location text not null,
  is_open boolean not null default true,
  prep_time_minutes integer not null default 15,
  bank_name text not null,
  account_number text not null,
  account_name text not null,
  use_external_booking_link boolean not null default false,
  external_booking_url text not null default '',
  owner_uid text not null default 'vendor',
  updated_at timestamptz not null default now()
);

create table if not exists orders (
  order_code text primary key,
  stand_owner_uid text not null default 'vendor',
  fulfillment_type text not null check (fulfillment_type in ('pickup', 'delivery')),
  campus_spot text not null,
  pickup_window text not null,
  items_summary jsonb not null default '[]'::jsonb,
  total_amount_naira numeric not null check (total_amount_naira >= 100 and total_amount_naira <= 500000),
  status text not null default 'pending_transfer' check (status in ('pending_transfer', 'confirmed', 'cooking', 'ready', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_orders_created_at on orders (created_at desc);

create table if not exists order_contacts (
  order_code text primary key references orders(order_code) on delete cascade,
  stand_owner_uid text not null default 'vendor',
  customer_name text not null,
  customer_phone text not null,
  transfer_sender_name text not null,
  transfer_note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists order_status (
  order_code text primary key references orders(order_code) on delete cascade,
  stand_owner_uid text not null default 'vendor',
  status text not null check (status in ('pending_transfer', 'confirmed', 'cooking', 'ready', 'completed', 'cancelled')),
  total_amount_naira numeric not null,
  item_count integer not null,
  fulfillment_type text not null check (fulfillment_type in ('pickup', 'delivery')),
  pickup_window text not null,
  updated_at timestamptz not null default now()
);

create table if not exists specials (
  id text primary key,
  title text not null,
  description text not null,
  tag text not null,
  price_naira numeric not null check (price_naira >= 50 and price_naira <= 50000),
  is_active boolean not null default true,
  owner_uid text not null default 'vendor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists daily_specials (
  id text primary key,
  day_of_week integer not null check (day_of_week >= 0 and day_of_week <= 6),
  day_label text not null,
  title text not null,
  subtitle text not null default '',
  description text not null,
  badge text not null,
  price_naira numeric not null check (price_naira >= 50 and price_naira <= 200000),
  original_price_naira numeric not null default 0,
  image_url text not null default '',
  is_active boolean not null default true,
  owner_uid text not null default 'vendor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vendor_menus (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  owner_uid text not null default 'vendor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vendor_menu_items (
  id text primary key,
  menu_id text not null references vendor_menus(id) on delete cascade,
  name text not null,
  description text not null default '',
  portion_label text not null default '',
  price_naira numeric not null check (price_naira >= 50 and price_naira <= 200000),
  is_active boolean not null default true,
  owner_uid text not null default 'vendor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists referrals (
  referral_code text primary key,
  stand_owner_uid text not null default 'vendor',
  completed_referrals_count integer not null default 0,
  bonus_points integer not null default 0,
  last_completed_order_code text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists referral_claims (
  order_code text primary key references orders(order_code) on delete cascade,
  referral_code text not null,
  stand_owner_uid text not null default 'vendor',
  bonus_points integer not null default 50,
  status text not null default 'pending' check (status in ('pending', 'awarded', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists group_orders (
  group_id text primary key,
  stand_owner_uid text not null default 'vendor',
  host_name text not null,
  status text not null default 'open' check (status in ('open', 'checked_out')),
  checkout_order_code text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists group_order_items (
  id text primary key,
  group_id text not null references group_orders(group_id) on delete cascade,
  title text not null,
  summary text not null,
  unit_price_naira numeric not null check (unit_price_naira >= 100 and unit_price_naira <= 200000),
  quantity integer not null check (quantity >= 1 and quantity <= 20),
  kind text not null check (kind in ('combo', 'custom')),
  added_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_ratings (
  order_code text primary key references orders(order_code) on delete cascade,
  stand_owner_uid text not null default 'vendor',
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null default '',
  items_summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists site_visits (
  session_id text primary key,
  stand_owner_uid text not null default 'vendor',
  date_key text not null,
  has_ordered boolean not null default false,
  order_code text not null default '',
  entry_route text not null default 'landing',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security with no public anon policies (server-only via service_role key)
alter table stand_config enable row level security;
alter table orders enable row level security;
alter table order_contacts enable row level security;
alter table order_status enable row level security;
alter table specials enable row level security;
alter table daily_specials enable row level security;
alter table vendor_menus enable row level security;
alter table vendor_menu_items enable row level security;
alter table referrals enable row level security;
alter table referral_claims enable row level security;
alter table group_orders enable row level security;
alter table group_order_items enable row level security;
alter table order_ratings enable row level security;
alter table site_visits enable row level security;
