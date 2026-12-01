-- بیلبوردهای تبلیغاتی افغان‌بازار — در Supabase SQL Editor اجرا کنید (قابل اجرای دوباره)
-- خواندن: همه (مهمان‌ها هم)  |  نوشتن/حذف: فقط کسی که در public.admins است

create table if not exists public.billboards (
  slot        text primary key check (slot in ('r-top','r-feed','r-bottom','w-top','w-feed','m-top','m-feed')),
  active      boolean     not null default false,
  img_url     text        check (img_url  is null or img_url  ~ '^https://[a-z0-9.-]+\.supabase\.co/storage/v1/object/public/ad-images/[A-Za-z0-9_./-]+$'),
  link_url    text        check (link_url is null or (char_length(link_url) <= 300 and link_url ~* '^(https?://[^[:space:]"''<>]+|tel:\+?[0-9]{6,15})$')),
  title       text        check (title is null or char_length(title) <= 80),
  body        text        check (body  is null or char_length(body)  <= 160),
  updated_at  timestamptz not null default now(),
  updated_by  uuid        references auth.users(id) on delete set null
);

alter table public.billboards enable row level security;

drop policy if exists billboards_read       on public.billboards;
drop policy if exists billboards_admin_ins  on public.billboards;
drop policy if exists billboards_admin_upd  on public.billboards;
drop policy if exists billboards_admin_del  on public.billboards;

create policy billboards_read on public.billboards
  for select to anon, authenticated using (true);

create policy billboards_admin_ins on public.billboards
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

create policy billboards_admin_upd on public.billboards
  for update to authenticated
  using      (exists (select 1 from public.admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

create policy billboards_admin_del on public.billboards
  for delete to authenticated
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

grant select on public.billboards to anon, authenticated;
grant insert, update, delete on public.billboards to authenticated;
