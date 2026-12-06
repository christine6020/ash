alter table public.novels
  drop constraint if exists novels_state_check;

alter table public.novels
  add constraint novels_state_check
  check (state in ('pending', 'approved', 'rejected'));
