-- The Lounge: initial Supabase/Postgres schema scaffold.
-- This SQL is NOT connected to the local prototype by default.
-- Apply it only to a new Supabase project after reviewing the policies.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 24),
  bio text not null default '' check (char_length(bio) <= 70),
  avatar_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  description text not null default '' check (char_length(description) <= 140),
  owner_id uuid not null references auth.users(id) on delete restrict,
  capacity integer not null default 15 check (capacity between 2 and 30),
  retention_mode text not null default 'weekly' check (retention_mode in ('weekly', 'rolling_7d', 'manual')),
  next_reset_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.circle_members (
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'moderator', 'member')),
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

create table if not exists public.circle_invites (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  token_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  max_uses integer not null default 1 check (max_uses between 1 and 30),
  uses integer not null default 0 check (uses >= 0 and uses <= max_uses),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'chitchat' check (category in ('chitchat', 'goodnews', 'support', 'plans')),
  mood text not null default '😊' check (char_length(mood) <= 8),
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now(),
  expires_at timestamptz
);
create index if not exists posts_circle_created_idx on public.posts (circle_id, created_at desc);
create index if not exists posts_expiry_idx on public.posts (expires_at) where expires_at is not null;

create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  circle_id uuid not null references public.circles(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists replies_post_created_idx on public.replies (post_id, created_at asc);

create table if not exists public.reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction_key text not null check (reaction_key in ('love', 'laugh', 'wow', 'hug')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, reaction_key)
);

create table if not exists public.availability (
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  available_on date not null,
  is_available boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (circle_id, user_id, available_on)
);

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 70),
  content text not null check (char_length(content) <= 500),
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.memory_capsules (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  week_started_at timestamptz not null,
  week_ended_at timestamptz not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  unique (circle_id, week_started_at)
);

-- Security-definer membership helpers avoid recursive RLS evaluation on circle_members.
create or replace function public.is_circle_member(target_circle uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.circle_members cm
    where cm.circle_id = target_circle and cm.user_id = auth.uid()
  );
$$;

create or replace function public.has_circle_role(target_circle uuid, allowed_roles text[])
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.circle_members cm
    where cm.circle_id = target_circle
      and cm.user_id = auth.uid()
      and cm.role = any(allowed_roles)
  );
$$;

revoke all on function public.is_circle_member(uuid) from public;
grant execute on function public.is_circle_member(uuid) to authenticated;
revoke all on function public.has_circle_role(uuid, text[]) from public;
grant execute on function public.has_circle_role(uuid, text[]) to authenticated;

-- New accounts get a blank profile; the client can then collect display name.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), 'New member'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Create a circle and make the creator its owner in one transaction.
create or replace function public.create_circle(p_name text, p_description text default '', p_capacity integer default 15)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare new_circle_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if char_length(trim(p_name)) not between 1 and 40 then raise exception 'Circle name must be 1–40 characters'; end if;
  if p_capacity not between 2 and 30 then raise exception 'Capacity must be between 2 and 30'; end if;
  insert into public.circles (name, description, owner_id, capacity, next_reset_at)
  values (trim(p_name), left(coalesce(p_description, ''), 140), auth.uid(), p_capacity, date_trunc('week', now()) + interval '1 week' - interval '1 second')
  returning id into new_circle_id;
  insert into public.circle_members (circle_id, user_id, role) values (new_circle_id, auth.uid(), 'owner');
  return new_circle_id;
end;
$$;

-- Create a high-entropy invite. Only circle owners/moderators can create one.
-- The plaintext token is returned once; only its SHA-256 hash is stored.
create or replace function public.create_circle_invite(p_circle_id uuid, p_hours integer default 168, p_max_uses integer default 1)
returns text
language plpgsql security definer
set search_path = public, extensions
as $$
declare raw_token text; safe_hours integer; safe_uses integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not public.has_circle_role(p_circle_id, array['owner', 'moderator']) then raise exception 'Not allowed'; end if;
  safe_hours := greatest(1, least(coalesce(p_hours, 168), 720));
  safe_uses := greatest(1, least(coalesce(p_max_uses, 1), 30));
  raw_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.circle_invites (circle_id, token_hash, created_by, expires_at, max_uses)
  values (p_circle_id, encode(extensions.digest(convert_to(raw_token, 'utf8'), 'sha256'), 'hex'), auth.uid(), now() + make_interval(hours => safe_hours), safe_uses);
  return raw_token;
end;
$$;

-- Redeem an invitation atomically and enforce the circle capacity on the server.
create or replace function public.join_circle_with_invite(p_token text)
returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare invite_row public.circle_invites%rowtype; circle_row public.circles%rowtype; already_member boolean;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_token is null or char_length(p_token) < 24 or char_length(p_token) > 128 then raise exception 'Invalid invite'; end if;
  select * into invite_row
  from public.circle_invites
  where token_hash = encode(extensions.digest(convert_to(p_token, 'utf8'), 'sha256'), 'hex')
  for update;
  if not found or invite_row.revoked_at is not null or invite_row.expires_at <= now() or invite_row.uses >= invite_row.max_uses then
    raise exception 'Invite is invalid or expired';
  end if;
  select * into circle_row from public.circles where id = invite_row.circle_id for update;
  if not found then raise exception 'Circle not found'; end if;
  select exists (select 1 from public.circle_members where circle_id = circle_row.id and user_id = auth.uid()) into already_member;
  if already_member then return circle_row.id; end if;
  if (select count(*) from public.circle_members where circle_id = circle_row.id) >= circle_row.capacity then
    raise exception 'Circle is full';
  end if;
  insert into public.circle_members (circle_id, user_id, role) values (circle_row.id, auth.uid(), 'member');
  update public.circle_invites set uses = uses + 1 where id = invite_row.id;
  return circle_row.id;
end;
$$;

-- Expired posts are hidden immediately by RLS; this function can be scheduled for physical cleanup.
create or replace function public.delete_expired_posts()
returns integer
language plpgsql security definer
set search_path = public
as $$
declare deleted_count integer;
begin
  delete from public.posts where expires_at is not null and expires_at <= now();
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

-- Enable RLS on all user-facing tables.
alter table public.profiles enable row level security;
alter table public.circles enable row level security;
alter table public.circle_members enable row level security;
alter table public.circle_invites enable row level security;
alter table public.posts enable row level security;
alter table public.replies enable row level security;
alter table public.reactions enable row level security;
alter table public.availability enable row level security;
alter table public.notices enable row level security;
alter table public.memory_capsules enable row level security;

-- Profiles: own profile or another profile in a shared circle is visible.
drop policy if exists profiles_read_shared on public.profiles;
create policy profiles_read_shared on public.profiles for select to authenticated
using (id = auth.uid() or exists (
  select 1 from public.circle_members mine
  join public.circle_members theirs on theirs.circle_id = mine.circle_id
  where mine.user_id = auth.uid() and theirs.user_id = profiles.id
));
drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Circles and membership.
drop policy if exists circles_read_members on public.circles;
create policy circles_read_members on public.circles for select to authenticated using (public.is_circle_member(id));
-- Circle creation is RPC-only so a circle and its first owner membership are atomic.
drop policy if exists circles_insert_owner on public.circles;
drop policy if exists circles_update_owner_mod on public.circles;
create policy circles_update_owner_mod on public.circles for update to authenticated using (public.has_circle_role(id, array['owner', 'moderator'])) with check (public.has_circle_role(id, array['owner', 'moderator']));
drop policy if exists members_read_circle on public.circle_members;
create policy members_read_circle on public.circle_members for select to authenticated using (public.is_circle_member(circle_id));
-- Membership insertion is intentionally RPC-only: join_circle_with_invite performs it atomically.
drop policy if exists members_delete_self_or_owner on public.circle_members;
create policy members_delete_self_or_owner on public.circle_members for delete to authenticated
using ((user_id = auth.uid() and role <> 'owner') or (user_id <> auth.uid() and public.has_circle_role(circle_id, array['owner'])));

-- Invite metadata can be read/managed by circle moderators; redemption happens through RPC.
drop policy if exists invites_read_managers on public.circle_invites;
create policy invites_read_managers on public.circle_invites for select to authenticated using (public.has_circle_role(circle_id, array['owner', 'moderator']));
drop policy if exists invites_update_managers on public.circle_invites;
create policy invites_update_managers on public.circle_invites for update to authenticated using (public.has_circle_role(circle_id, array['owner', 'moderator'])) with check (public.has_circle_role(circle_id, array['owner', 'moderator']));

-- Posts, replies, reactions, availability, notices, and archived capsules are circle-scoped.
drop policy if exists posts_read_members on public.posts;
create policy posts_read_members on public.posts for select to authenticated using (public.is_circle_member(circle_id) and (expires_at is null or expires_at > now()));
drop policy if exists posts_insert_member on public.posts;
create policy posts_insert_member on public.posts for insert to authenticated with check (author_id = auth.uid() and public.is_circle_member(circle_id));
drop policy if exists posts_update_author_or_mod on public.posts;
create policy posts_update_author_or_mod on public.posts for update to authenticated using (author_id = auth.uid() or public.has_circle_role(circle_id, array['owner', 'moderator'])) with check (public.is_circle_member(circle_id) and (author_id = auth.uid() or public.has_circle_role(circle_id, array['owner', 'moderator'])));
drop policy if exists posts_delete_author_or_mod on public.posts;
create policy posts_delete_author_or_mod on public.posts for delete to authenticated using (public.is_circle_member(circle_id) and (author_id = auth.uid() or public.has_circle_role(circle_id, array['owner', 'moderator'])));

drop policy if exists replies_read_members on public.replies;
create policy replies_read_members on public.replies for select to authenticated using (public.is_circle_member(circle_id) and exists (select 1 from public.posts p where p.id = public.replies.post_id and p.circle_id = public.replies.circle_id and (p.expires_at is null or p.expires_at > now())));
drop policy if exists replies_insert_members on public.replies;
create policy replies_insert_members on public.replies for insert to authenticated with check (author_id = auth.uid() and public.is_circle_member(circle_id) and exists (select 1 from public.posts p where p.id = public.replies.post_id and p.circle_id = public.replies.circle_id and (p.expires_at is null or p.expires_at > now())));
drop policy if exists replies_delete_author_or_mod on public.replies;
create policy replies_delete_author_or_mod on public.replies for delete to authenticated using (public.is_circle_member(circle_id) and (author_id = auth.uid() or public.has_circle_role(circle_id, array['owner', 'moderator'])));

drop policy if exists reactions_read_members on public.reactions;
create policy reactions_read_members on public.reactions for select to authenticated using (public.is_circle_member(circle_id) and exists (select 1 from public.posts p where p.id = public.reactions.post_id and p.circle_id = public.reactions.circle_id and (p.expires_at is null or p.expires_at > now())));
drop policy if exists reactions_insert_self on public.reactions;
create policy reactions_insert_self on public.reactions for insert to authenticated with check (user_id = auth.uid() and public.is_circle_member(circle_id) and exists (select 1 from public.posts p where p.id = public.reactions.post_id and p.circle_id = public.reactions.circle_id and (p.expires_at is null or p.expires_at > now())));
drop policy if exists reactions_delete_self on public.reactions;
create policy reactions_delete_self on public.reactions for delete to authenticated using (user_id = auth.uid() and public.is_circle_member(circle_id));

drop policy if exists availability_read_members on public.availability;
create policy availability_read_members on public.availability for select to authenticated using (public.is_circle_member(circle_id));
drop policy if exists availability_write_self on public.availability;
create policy availability_write_self on public.availability for all to authenticated using (user_id = auth.uid() and public.is_circle_member(circle_id)) with check (user_id = auth.uid() and public.is_circle_member(circle_id));

drop policy if exists notices_read_members on public.notices;
create policy notices_read_members on public.notices for select to authenticated using (public.is_circle_member(circle_id));
drop policy if exists notices_insert_members on public.notices;
create policy notices_insert_members on public.notices for insert to authenticated with check (author_id = auth.uid() and public.is_circle_member(circle_id));
drop policy if exists notices_update_author_or_mod on public.notices;
create policy notices_update_author_or_mod on public.notices for update to authenticated using (author_id = auth.uid() or public.has_circle_role(circle_id, array['owner', 'moderator'])) with check (public.is_circle_member(circle_id) and (author_id = auth.uid() or public.has_circle_role(circle_id, array['owner', 'moderator'])));
drop policy if exists notices_delete_author_or_mod on public.notices;
create policy notices_delete_author_or_mod on public.notices for delete to authenticated using (public.is_circle_member(circle_id) and (author_id = auth.uid() or public.has_circle_role(circle_id, array['owner', 'moderator'])));

drop policy if exists capsules_read_members on public.memory_capsules;
create policy capsules_read_members on public.memory_capsules for select to authenticated using (public.is_circle_member(circle_id));
drop policy if exists capsules_insert_managers on public.memory_capsules;
create policy capsules_insert_managers on public.memory_capsules for insert to authenticated with check (public.has_circle_role(circle_id, array['owner', 'moderator']));

-- Grant only the operations used by the authenticated client; RLS remains the access boundary.
grant select, insert, update on public.profiles to authenticated;
grant select on public.circles to authenticated;
revoke update on public.circles from authenticated;
grant update (name, description, capacity, retention_mode, next_reset_at) on public.circles to authenticated;
grant select, delete on public.circle_members to authenticated;
grant select on public.circle_invites to authenticated;
revoke update on public.circle_invites from authenticated;
grant update (revoked_at) on public.circle_invites to authenticated;
grant select, insert, update, delete on public.posts to authenticated;
grant select, insert, delete on public.replies to authenticated;
grant select, insert, delete on public.reactions to authenticated;
grant select, insert, update, delete on public.availability to authenticated;
grant select, insert, update, delete on public.notices to authenticated;
grant select, insert on public.memory_capsules to authenticated;

-- Limit function execution surfaces. RPCs require an authenticated user and perform their own checks.
revoke all on function public.create_circle(text, text, integer) from public;
grant execute on function public.create_circle(text, text, integer) to authenticated;
revoke all on function public.create_circle_invite(uuid, integer, integer) from public;
grant execute on function public.create_circle_invite(uuid, integer, integer) to authenticated;
revoke all on function public.join_circle_with_invite(text) from public;
grant execute on function public.join_circle_with_invite(text) to authenticated;
revoke all on function public.delete_expired_posts() from public;
grant execute on function public.delete_expired_posts() to service_role;
-- Schedule delete_expired_posts with a trusted Supabase Cron job; never call it from a client.
