-- Jalankan sekali di Supabase: SQL Editor > New query > Run
create table if not exists portfolios (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz default now()
);
alter table portfolios enable row level security;
drop policy if exists "baris milik sendiri" on portfolios;
create policy "baris milik sendiri" on portfolios for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Tabel kode pemulihan kata sandi untuk akun username (hanya diakses server lewat service_role key)
create table if not exists recovery (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  salt text not null,
  code_hash text not null,
  gagal int not null default 0,
  terkunci_sampai timestamptz,
  dibuat timestamptz default now()
);
alter table recovery enable row level security;-- Jalankan sekali di Supabase: SQL Editor > New query > Run
create table portfolios (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz default now()
);
alter table portfolios enable row level security;
create policy "baris milik sendiri" on portfolios for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
