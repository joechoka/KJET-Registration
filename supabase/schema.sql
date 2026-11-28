create table if not exists public.member_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 160),
  position text not null default '' check (char_length(position) <= 120),
  national_id text not null check (char_length(btrim(national_id)) between 1 and 40),
  gender text check (gender is null or gender in ('Male', 'Female', 'Other')),
  date_of_birth date,
  phone_number text not null check (char_length(btrim(phone_number)) between 1 and 40),
  contact_email text check (contact_email is null or char_length(contact_email) <= 254),
  county text not null default '' check (char_length(county) <= 120),
  sub_county text not null default '' check (char_length(sub_county) <= 120),
  ward text not null default '' check (char_length(ward) <= 120),
  landmark text not null default '' check (char_length(landmark) <= 200),
  postal_address text not null default '' check (char_length(postal_address) <= 120),
  postal_code text not null default '' check (char_length(postal_code) <= 20),
  business_type text not null default '' check (char_length(business_type) <= 160),
  main_activity text not null default '' check (char_length(main_activity) <= 200),
  annual_turnover numeric(14, 2) check (annual_turnover is null or annual_turnover >= 0),
  projected_turnover numeric(14, 2) check (projected_turnover is null or projected_turnover >= 0),
  current_employees integer check (current_employees is null or current_employees >= 0),
  projected_employees integer check (projected_employees is null or projected_employees >= 0),
  consent boolean not null check (consent)
);

create unique index if not exists member_submissions_national_id_unique
  on public.member_submissions (lower(btrim(national_id)));

alter table public.member_submissions enable row level security;

revoke all on table public.member_submissions from anon, authenticated;
grant insert on table public.member_submissions to anon, authenticated;

drop policy if exists "Public can submit member registration" on public.member_submissions;
create policy "Public can submit member registration"
  on public.member_submissions
  for insert
  to anon, authenticated
  with check (
    consent is true
    and char_length(btrim(full_name)) between 1 and 160
    and char_length(btrim(national_id)) between 1 and 40
    and char_length(btrim(phone_number)) between 1 and 40
  );
