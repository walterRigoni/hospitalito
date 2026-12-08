create table if not exists public.hc_institution_study_reports (
  id uuid primary key,
  institution_id text not null references public.hc_auth_institutions(id),
  patient_id text not null,
  title text not null check (length(title) between 1 and 160),
  report text not null default '' check (length(report) <= 15000),
  attachment jsonb,
  created_by text not null,
  author_name text not null default '',
  created_at timestamptz not null default now(),
  published_at timestamptz,
  check (length(report) > 0 or attachment is not null)
);
alter table public.hc_institution_study_reports enable row level security;
revoke all on table public.hc_institution_study_reports from public, anon, authenticated;
grant select, insert, update on table public.hc_institution_study_reports to service_role;
create index if not exists hc_institution_study_reports_patient
  on public.hc_institution_study_reports (institution_id, patient_id, created_at desc);
create index if not exists hc_institution_study_reports_published
  on public.hc_institution_study_reports (institution_id, patient_id, created_at desc)
  where published_at is not null;
