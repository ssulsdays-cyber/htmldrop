-- htmldrop: Supabase SQL Editor에 그대로 붙여 넣고 Run 하세요. (한 번만)
create table if not exists public.pages (
  id text primary key check (id ~ '^[a-z0-9]{6,12}$'),
  name text not null check (char_length(name) between 1 and 60),
  html text not null check (char_length(html) between 1 and 500000),
  created_at timestamptz not null default now()
);

alter table public.pages enable row level security;

-- 누구나 읽기와 새로 올리기만 가능. 수정과 삭제는 불가(관리자는 대시보드에서 삭제).
drop policy if exists "anyone can read" on public.pages;
drop policy if exists "anyone can add" on public.pages;
create policy "anyone can read" on public.pages for select to anon using (true);
create policy "anyone can add" on public.pages for insert to anon with check (true);

revoke all on public.pages from anon;
grant select on public.pages to anon;
grant insert (id, name, html) on public.pages to anon;
