-- ============================================================
--  FindTheWay — O'QUVCHI PRO REJASI (30 000 so'm/oy)
--  Supabase → SQL Editor → New query → shu faylni to'liq
--  nusxalab qo'ying va RUN bosing.
--
--  ⚠️ MUHIM: avval `supabase_setup.sql` (profiles uchun) va
--  `supabase_biznes.sql` (subscriptions/receipt bucket uchun)
--  ishga tushirilgan bo'lishi kerak.
--
--  Pro o'quvchiga nima beradi?
--   • Cheksiz arizalar (bepulda faol ariza limiti — 3 ta)
--   • Cheksiz saqlanganlar (bepulda limit — 10 ta)
--   • Arizalarida PRO belgisi (markazlar birinchi ko'radi)
--   • Kelajakda reklamasiz rejim
--
--  To'lov hozircha chek (rasm) yuklash orqali, admin tasdiqlaydi.
--  Fayl xavfsiz: qayta ishga tushirsangiz ham xato bermaydi.
-- ============================================================


-- ------------------------------------------------------------
-- 1) is_admin() funksiyasi (mustaqil ishlash uchun)
-- ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;


-- ------------------------------------------------------------
-- 2) student_plans — o'quvchi tarifi
--    status: free = bepul, pending = chek tekshirilmoqda,
--            active = Pro faol
-- ------------------------------------------------------------
create table if not exists public.student_plans (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null unique references public.profiles (id) on delete cascade,
  tier        text not null default 'free' check (tier in ('free', 'pro')),
  status      text not null default 'free' check (status in ('free', 'pending', 'active')),
  paid_until  timestamptz,
  receipt_url text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists student_plans_status_idx on public.student_plans (status);

alter table public.student_plans enable row level security;

-- O'quvchi o'z rejasini ko'radi, admin hammasini
drop policy if exists "student_plans_select" on public.student_plans;
create policy "student_plans_select"
  on public.student_plans for select
  using (student_id = auth.uid() or public.is_admin());

-- O'quvchi o'z rejasini yaratadi
drop policy if exists "student_plans_insert" on public.student_plans;
create policy "student_plans_insert"
  on public.student_plans for insert
  with check (student_id = auth.uid());

-- O'quvchi chek yuklashi mumkin, lekin o'zini active qila olmaydi
drop policy if exists "student_plans_update" on public.student_plans;
create policy "student_plans_update"
  on public.student_plans for update
  using (student_id = auth.uid())
  with check (
    student_id = auth.uid()
    and status in ('free', 'pending')
    and tier = 'free'
  );

-- Admin hamma narsani qila oladi
drop policy if exists "student_plans_admin_all" on public.student_plans;
create policy "student_plans_admin_all"
  on public.student_plans for all
  using (public.is_admin())
  with check (public.is_admin());


-- ------------------------------------------------------------
-- 3) applications ga PRO belgisi (yuborilgan paytdagi holat)
-- ------------------------------------------------------------
alter table public.applications add column if not exists student_is_pro boolean not null default false;

create index if not exists applications_student_is_pro_idx
  on public.applications (student_is_pro, status);


-- ------------------------------------------------------------
-- 4) Realtime (agar kerak bo'lsa) — student_plans uchun
-- ------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.student_plans;
exception
  when duplicate_object then null;
end;
$$;

-- ============================================================
--  Tayyor. Frontend (App: Profil sahifasi, Admin: To'lovlar
--  → O'quvchi Pro yorlig'i) bu jadval bilan ishlaydi.
-- ============================================================
