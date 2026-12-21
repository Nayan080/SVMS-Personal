create table public.admin_workspace (
  id integer primary key check (id = 1),
  revision integer not null default 0 check (revision >= 0),
  draft jsonb not null check (jsonb_typeof(draft) = 'object'),
  published jsonb check (jsonb_typeof(published) = 'object'),
  published_at timestamptz,
  published_revision integer,
  updated_by text,
  updated_at timestamptz not null default now(),
  check ((published is null) = (published_at is null)),
  check ((published is null) = (published_revision is null))
);

create table public.admin_publications (
  revision integer primary key,
  content jsonb not null,
  published_by text not null,
  published_at timestamptz not null
);

alter table public.admin_workspace enable row level security;
alter table public.admin_publications enable row level security;
revoke all on public.admin_workspace, public.admin_publications from public, anon, authenticated;
grant select, insert, update on public.admin_workspace to service_role;
grant select, insert on public.admin_publications to service_role;

create function public.record_admin_publication() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.published_revision is distinct from old.published_revision then
    insert into public.admin_publications (revision, content, published_by, published_at)
    values (new.revision, new.published, new.updated_by, new.published_at);
  end if;
  return new;
end;
$$;

revoke all on function public.record_admin_publication() from public, anon, authenticated;
create trigger record_admin_publication after update on public.admin_workspace
for each row execute function public.record_admin_publication();
