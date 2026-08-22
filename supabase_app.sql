-- ============================================================
--  FindTheWay_App  ·  Supabase qo'shimcha sozlamalari
--  Bu faylni Supabase → SQL Editor da BIR MARTA ishga tushiring.
--  supabase_setup.sql dan KEYIN ishlatiladi (uni almashtirmaydi).
--  Fayl xavfsiz: qayta ishga tushirsangiz ham xato bermaydi.
-- ============================================================

-- ------------------------------------------------------------
-- 1) centers ga yetishmayotgan ustunlar
--    `category` — o'quvchilar ilovasidagi yo'nalish filtri uchun
--    `website`  — markaz sahifasidagi "Veb-sayt" qatori uchun
-- ------------------------------------------------------------
alter table public.centers add column if not exists category text;
alter table public.centers add column if not exists website  text;

-- Yo'nalish faqat ilovadagi ro'yxatdan bo'lishi kerak
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'centers_category_check'
  ) then
    alter table public.centers
      add constraint centers_category_check
      check (category is null or category in
        ('language','it','math','exam','design','business','music','sport'));
  end if;
end $$;

create index if not exists centers_category_idx on public.centers (category);
create index if not exists centers_district_idx on public.centers (district);

-- ------------------------------------------------------------
-- 2) MUHIM: markazlarni hammaga ko'rsatish
--    Eski qoida `is_verified = true` bo'lgan markazlarnigina
--    ko'rsatardi. Yangi markaz esa is_verified = false bilan
--    yaratiladi — natijada o'quvchi ilovasida ro'yxat BO'SH
--    ko'rinardi. Endi barcha markazlar ko'rinadi, "Tasdiqlangan"
--    nishoni esa is_verified orqali ajratib turadi.
-- ------------------------------------------------------------
drop policy if exists "centers_select_public" on public.centers;
create policy "centers_select_public"
  on public.centers for select
  using (true);

-- Kurslar ham hammaga ochiq bo'lsin (markaz sahifasidagi ro'yxat)
drop policy if exists "courses_select_public" on public.courses;
create policy "courses_select_public"
  on public.courses for select
  using (true);

-- ------------------------------------------------------------
-- 3) favorites — o'quvchi saqlagan markazlar
-- ------------------------------------------------------------
create table if not exists public.favorites (
  student_id uuid not null references public.profiles (id) on delete cascade,
  center_id  uuid not null references public.centers  (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, center_id)
);

create index if not exists favorites_student_idx on public.favorites (student_id);

alter table public.favorites enable row level security;

-- Har kim faqat o'zining saqlanganlarini ko'radi va boshqaradi
drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own"
  on public.favorites for select
  using (auth.uid() = student_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own"
  on public.favorites for insert
  with check (auth.uid() = student_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own"
  on public.favorites for delete
  using (auth.uid() = student_id);

-- ------------------------------------------------------------
-- 4) applications — o'quvchi tomonidan yuborilgan arizalar
--    Biznes paneli bu jadvalni markaz egasi sifatida o'qiydi,
--    ilova esa o'quvchi sifatida yozadi va o'z arizalarini ko'radi.
-- ------------------------------------------------------------
alter table public.applications add column if not exists student_id    uuid references public.profiles (id) on delete set null;
alter table public.applications add column if not exists student_email text;
alter table public.applications add column if not exists course_name   text;

create index if not exists applications_student_idx on public.applications (student_id);

-- To'liq profil faqat egasiga tegishli; ommaviy lookup uchun view ishlatiladi.
drop policy if exists "profiles_select_all" on public.profiles;
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create or replace view public.public_profiles as
select id, full_name, center_name, avatar_url
from public.profiles;

grant select on public.public_profiles to anon, authenticated;

-- O'quvchi o'z arizasini ko'radi
drop policy if exists "applications_select_student" on public.applications;
create policy "applications_select_student"
  on public.applications for select
  using (auth.uid() = student_id);

-- O'quvchi faqat o'z nomidan ariza yubora oladi
drop policy if exists "applications_insert_student" on public.applications;
create policy "applications_insert_student"
  on public.applications for insert
  with check (auth.uid() = student_id);

-- O'quvchi arizasini o'zi bekor qila oladi
drop policy if exists "applications_delete_student" on public.applications;
create policy "applications_delete_student"
  on public.applications for delete
  using (auth.uid() = student_id);

-- ============================================================
--  Tayyor. Endi FindTheWay_App ishga tushishga tayyor.
-- ============================================================
