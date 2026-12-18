-- No implicit publication of a clinical result, including older records.
create table public.hc_clinical_report_permissions (
  institution_id text not null references public.hc_auth_institutions(id),
  patient_id text not null,
  field text not null check(field in ('labResults','imageResults')),
  result_id text not null,
  author text not null,
  digest text not null check(length(digest)=64),
  published boolean not null default false,
  changed_at timestamptz not null default now(),
  primary key(institution_id,patient_id,field,result_id)
);
alter table public.hc_clinical_report_permissions enable row level security;
revoke all on public.hc_clinical_report_permissions from public, anon, authenticated;
grant select,insert,update on public.hc_clinical_report_permissions to service_role;
