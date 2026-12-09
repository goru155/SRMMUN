-- Organizer-approved registration rules: non-SRM delegates provide the college name only;
-- allow an event fee to remain undecided until the payment milestone.
alter table public.events alter column fee_paise drop not null;
alter table public.registrations alter column amount_paise drop not null;

alter table public.registrations
  drop constraint if exists registrations_institution_fields;
alter table public.registrations
  add constraint registrations_institution_fields check (
    (institution_type = 'SRM' and college_id_path is null)
    or
    (institution_type = 'NON_SRM' and srm_registration_number is null)
  );
