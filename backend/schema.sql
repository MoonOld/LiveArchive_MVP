create table if not exists media_assets (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
storage_key uuid unique not null,mime_type text not null,size bigint not null,sha256 text not null,original_name text not null);
create table if not exists live_events (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
title text not null check(trim(title)<>''),project text default '',poster_asset_id uuid references media_assets,description text default '');
create table if not exists boards (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
year int unique not null check(year between 1900 and 2200),title text not null,settings jsonb default '{}',revision bigint not null default 0,unique(id,year));
create table if not exists live_sessions (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
event_id uuid not null references live_events on delete cascade,day_label text default '', event_date date not null,year int generated always as (extract(year from event_date)::int) stored,
venue text default '', city text default '',country text default '',performers jsonb default '[]',source_url text default '',source_event_id text unique, notes text default '',setlist_text text default '',unique(id,event_id,year));
create table if not exists tiers (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
board_id uuid not null references boards on delete cascade,label text not null check(trim(label)<>''),color text not null check(color ~ '^#[0-9a-fA-F]{6}$'),position int not null,unique(id,board_id));
create table if not exists tier_entries (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
board_id uuid not null references boards on delete cascade,tier_id uuid,event_id uuid not null references live_events on delete cascade,position int not null,custom_poster_asset_id uuid references media_assets,unique(id,board_id,event_id),foreign key(tier_id,board_id) references tiers(id,board_id));
create table if not exists tier_entry_sessions (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
entry_id uuid not null,session_id uuid not null,board_id uuid not null,event_id uuid not null,year int not null,unique(board_id,session_id),
foreign key(board_id,year) references boards(id,year),
foreign key(session_id,event_id,year) references live_sessions(id,event_id,year) on delete cascade,
foreign key(entry_id,board_id,event_id) references tier_entries(id,board_id,event_id) on delete cascade);
create table if not exists session_media (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
session_id uuid not null references live_sessions on delete cascade,kind text not null,asset_id uuid references media_assets,url text,title text default '',provider text default '',category text default '',notes text default '',position int not null,
check((kind='video' and url is not null and asset_id is null) or (kind='setlist_image' and asset_id is not null)));
create index if not exists live_events_poster_asset_id on live_events(poster_asset_id);
create index if not exists live_sessions_event_id on live_sessions(event_id);
create index if not exists live_sessions_event_date on live_sessions(event_date);
create index if not exists tiers_board_id on tiers(board_id,position);
create index if not exists tier_entries_board_id on tier_entries(board_id,tier_id,position);
create index if not exists tier_entries_event_id on tier_entries(event_id);
create index if not exists tier_entries_custom_poster_asset_id on tier_entries(custom_poster_asset_id);
create index if not exists tier_entry_sessions_session_id on tier_entry_sessions(session_id);
create index if not exists tier_entry_sessions_entry_id on tier_entry_sessions(entry_id);
create index if not exists session_media_session_id on session_media(session_id,position);
create index if not exists session_media_asset_id on session_media(asset_id);
alter table live_sessions add column if not exists original_title text;
alter table live_sessions add column if not exists rating jsonb;
alter table live_sessions add column if not exists original_poster uuid references media_assets;
create index if not exists live_sessions_original_poster on live_sessions(original_poster);
