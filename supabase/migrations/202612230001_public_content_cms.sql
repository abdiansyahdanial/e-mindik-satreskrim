-- CMS konten publik Satreskrim. Jalankan manual melalui Supabase SQL Editor.
-- Tidak mengubah tabel, bucket, atau kebijakan modul internal yang telah ada.

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'super_admin' and status = 'active'
  );
$$;

revoke all on function public.is_super_admin() from public;
grant execute on function public.is_super_admin() to anon, authenticated;

create table if not exists public.public_gallery (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 160),
  description text,
  activity_date date not null default current_date,
  image_path text not null,
  alt_text text not null default '',
  display_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden')),
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table if not exists public.public_news (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('internal', 'external')),
  title text not null check (char_length(title) <= 220),
  slug text unique,
  excerpt text not null,
  content text,
  external_url text,
  source_name text,
  cover_image_path text,
  cover_alt text not null default '',
  published_date date not null default current_date,
  featured boolean not null default false,
  display_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden')),
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  constraint public_news_internal_fields check (type <> 'internal' or (content is not null and length(trim(content)) > 0)),
  constraint public_news_external_https check (type <> 'external' or external_url ~* '^https://[^[:space:]]+$')
);

create table if not exists public.public_organization_units (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null check (char_length(name) <= 80),
  group_type text not null check (group_type in ('supporting', 'operational')),
  logo_path text,
  display_order integer not null default 0,
  status text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid not null default auth.uid() references auth.users(id)
);

-- Compatible with an earlier partial execution of this isolated migration.
alter table public.public_gallery add column if not exists updated_by uuid references auth.users(id);
alter table public.public_news add column if not exists updated_by uuid references auth.users(id);
alter table public.public_organization_units add column if not exists updated_by uuid references auth.users(id);
-- Seeds run through SQL Editor have no auth context; application writes are still
-- stamped by the trigger below whenever auth.uid() is available.
alter table public.public_organization_units alter column updated_by drop not null;

create or replace function public.set_public_content_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  else
    new.created_by := old.created_by;
  end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.set_public_unit_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is not null then
    new.updated_by := auth.uid();
  else
    new.updated_by := null;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists public_gallery_audit_fields on public.public_gallery;
create trigger public_gallery_audit_fields before insert or update on public.public_gallery for each row execute function public.set_public_content_audit_fields();
drop trigger if exists public_news_audit_fields on public.public_news;
create trigger public_news_audit_fields before insert or update on public.public_news for each row execute function public.set_public_content_audit_fields();
drop trigger if exists public_organization_units_audit_fields on public.public_organization_units;
create trigger public_organization_units_audit_fields before insert or update on public.public_organization_units for each row execute function public.set_public_unit_audit_fields();

insert into public.public_organization_units (code, name, group_type, display_order, status)
values
 ('URBIN_OPS','URBIN OPS','supporting',1,'published'), ('URIDENT','URIDENT','supporting',2,'published'), ('URMIN','URMIN','supporting',3,'published'),
 ('PIDUM','PIDUM','operational',1,'published'), ('TIPIDTER','TIPIDTER','operational',2,'published'), ('TIPIDKOR','TIPIDKOR','operational',3,'published'), ('PPA','PPA','operational',4,'published')
on conflict (code) do nothing;

alter table public.public_gallery enable row level security;
alter table public.public_news enable row level security;
alter table public.public_organization_units enable row level security;

drop policy if exists "Public reads published gallery" on public.public_gallery;
drop policy if exists "Admins manage gallery" on public.public_gallery;
create policy "Public reads published gallery" on public.public_gallery for select using (status = 'published' or public.is_super_admin());
create policy "Admins manage gallery" on public.public_gallery for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists "Public reads published news" on public.public_news;
drop policy if exists "Admins manage news" on public.public_news;
create policy "Public reads published news" on public.public_news for select using (status = 'published' or public.is_super_admin());
create policy "Admins manage news" on public.public_news for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists "Public reads published units" on public.public_organization_units;
drop policy if exists "Admins manage units" on public.public_organization_units;
create policy "Public reads published units" on public.public_organization_units for select using (status = 'published' or public.is_super_admin());
create policy "Admins manage units" on public.public_organization_units for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

insert into storage.buckets (id, name, public) values ('public-content', 'public-content', false)
on conflict (id) do update set public = false;
drop policy if exists "Public reads public content" on storage.objects;
drop policy if exists "Published public content is readable" on storage.objects;
drop policy if exists "Super admins insert public content" on storage.objects;
drop policy if exists "Super admins update public content" on storage.objects;
drop policy if exists "Super admins delete public content" on storage.objects;
create policy "Published public content is readable" on storage.objects for select using (
  bucket_id = 'public-content' and (
    public.is_super_admin()
    or exists (select 1 from public.public_gallery where image_path = name and status = 'published')
    or exists (select 1 from public.public_news where cover_image_path = name and status = 'published')
    or exists (select 1 from public.public_organization_units where logo_path = name and status = 'published')
  )
);
create policy "Super admins insert public content" on storage.objects for insert to authenticated with check (bucket_id = 'public-content' and public.is_super_admin());
create policy "Super admins update public content" on storage.objects for update to authenticated using (bucket_id = 'public-content' and public.is_super_admin()) with check (bucket_id = 'public-content' and public.is_super_admin());
create policy "Super admins delete public content" on storage.objects for delete to authenticated using (bucket_id = 'public-content' and public.is_super_admin());
