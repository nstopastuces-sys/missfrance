begin;

create table public.game_state (
  id smallint primary key check (id = 1),
  version integer not null default 0 check (version >= 0),
  state jsonb not null check (
    jsonb_typeof(state) = 'object'
    and state ?& array['round', 'phase', 'candidates', 'players', 'predictions', 'finalists', 'pendingResult', 'result']
  )
);

alter table public.game_state enable row level security;
revoke all on table public.game_state from public, anon, authenticated, service_role;
grant select, insert, update on table public.game_state to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('candidate-portraits', 'candidate-portraits', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

commit;
