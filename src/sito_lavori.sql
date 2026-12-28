-- Galleria "Lavori" del sito: tabella, spazio foto e permessi.
-- Da eseguire una sola volta nel SQL Editor di Supabase.

-- chi puo' caricare e cancellare
create table if not exists public.sito_admin (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.sito_admin enable row level security;
drop policy if exists sito_admin_me on public.sito_admin;
create policy sito_admin_me on public.sito_admin for select to authenticated using (user_id = auth.uid());

create table if not exists public.sito_lavori (
  id uuid primary key default gen_random_uuid(),
  file text not null,
  mini text not null,
  didascalia text not null default '' check (char_length(didascalia) <= 120),
  categoria text not null default '' check (categoria in ('','Elettrico','Idraulico','Climatizzazione','Caldaie')),
  ordine bigint not null default (extract(epoch from now())*1000)::bigint,
  creato_il timestamptz not null default now()
);
alter table public.sito_lavori enable row level security;
drop policy if exists sito_lavori_leggi on public.sito_lavori;
create policy sito_lavori_leggi on public.sito_lavori for select to anon, authenticated using (true);
drop policy if exists sito_lavori_aggiungi on public.sito_lavori;
create policy sito_lavori_aggiungi on public.sito_lavori for insert to authenticated
  with check (exists (select 1 from public.sito_admin a where a.user_id = auth.uid()));
drop policy if exists sito_lavori_togli on public.sito_lavori;
create policy sito_lavori_togli on public.sito_lavori for delete to authenticated
  using (exists (select 1 from public.sito_admin a where a.user_id = auth.uid()));
drop policy if exists sito_lavori_modifica on public.sito_lavori;
create policy sito_lavori_modifica on public.sito_lavori for update to authenticated
  using (exists (select 1 from public.sito_admin a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.sito_admin a where a.user_id = auth.uid()));
grant select on public.sito_lavori to anon, authenticated;
grant insert, update, delete on public.sito_lavori to authenticated;
grant select on public.sito_admin to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sito-lavori', 'sito-lavori', true, 2097152, array['image/webp','image/jpeg'])
on conflict (id) do nothing;

drop policy if exists sito_foto_admin on storage.objects;
create policy sito_foto_admin on storage.objects for all to authenticated
  using (bucket_id = 'sito-lavori' and exists (select 1 from public.sito_admin a where a.user_id = auth.uid()))
  with check (bucket_id = 'sito-lavori' and exists (select 1 from public.sito_admin a where a.user_id = auth.uid()));

-- autorizza gli utenti gia' esistenti, poi CONTROLLARE l'elenco qui sotto
insert into public.sito_admin (user_id) select id from auth.users where email_confirmed_at is not null
on conflict do nothing;
select u.email, u.created_at, u.last_sign_in_at from public.sito_admin a join auth.users u on u.id = a.user_id order by u.created_at;

-- categorie libere, foto "grande"
alter table public.sito_lavori drop constraint if exists sito_lavori_categoria_check;
alter table public.sito_lavori add column if not exists grande boolean not null default false;
create table if not exists public.sito_categorie (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (char_length(nome) between 1 and 30),
  ordine int not null default 0
);
alter table public.sito_categorie enable row level security;
create policy sito_categorie_leggi on public.sito_categorie for select to anon, authenticated using (true);
create policy sito_categorie_admin on public.sito_categorie for all to authenticated
  using (exists (select 1 from public.sito_admin a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.sito_admin a where a.user_id = auth.uid()));
grant select on public.sito_categorie to anon, authenticated;
grant insert, update, delete on public.sito_categorie to authenticated;
insert into public.sito_categorie (nome, ordine) values ('Elettrico',1),('Idraulico',2),('Climatizzazione',3),('Caldaie',4) on conflict (nome) do nothing;
