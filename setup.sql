-- 1) TROQUE o e-mail abaixo pelo SEU e-mail do Google (em minúsculas). Depois rode tudo no SQL Editor.
create or replace function public.admin_email() returns text language sql immutable as
$$ select 'SEU_EMAIL@gmail.com'::text $$;

create or replace function public.com_google() returns boolean language sql stable as
$$ select coalesce((auth.jwt()->'app_metadata'->'providers') ? 'google', false) $$;
create or replace function public.is_admin() returns boolean language sql stable as
$$ select public.com_google() and coalesce(lower(auth.jwt()->>'email') = public.admin_email(), false) $$;

create table public.envios(
  id bigint generated always as identity primary key,
  lote uuid not null,
  user_id uuid not null,
  titulo text not null check (char_length(titulo) between 1 and 120),
  compositor text not null check (char_length(compositor) between 1 and 80),
  nivel int not null check (nivel between 0 and 2),
  path text not null unique,
  midi_path text,
  status text not null default 'pendente' check (status in ('pendente','aprovada','recusada')),
  criado timestamptz not null default now());
create table public.envios_autor(envio_id bigint primary key references public.envios on delete cascade, email text);
create table public.espera(user_id uuid primary key, ultimo timestamptz not null);

alter table public.envios enable row level security;
alter table public.envios_autor enable row level security;
alter table public.espera enable row level security;
grant select on public.envios to anon, authenticated;
grant update, delete on public.envios to authenticated;
grant select on public.envios_autor to authenticated;
create policy ver on public.envios for select using (status='aprovada' or user_id=auth.uid() or public.is_admin());
create policy editar on public.envios for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy apagar on public.envios for delete to authenticated using (public.is_admin());
create policy autor on public.envios_autor for select to authenticated using (public.is_admin());

-- segundos que faltam para a pessoa poder enviar de novo
create or replace function public.falta() returns int language sql stable security definer set search_path = '' as
$$ select coalesce((select greatest(0, ceil(extract(epoch from (ultimo + interval '5 minutes' - now()))))::int
                    from public.espera where user_id = auth.uid()), 0) $$;

create or replace function public.pode_subir() returns boolean language sql stable security definer set search_path = '' as
$$ select public.falta() = 0 and (select count(*) from storage.objects
     where bucket_id='partituras' and (storage.foldername(name))[1] = auth.uid()::text
       and created_at > now() - interval '5 minutes') < 40 $$;

create or replace function public.enviar(itens jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare i jsonb; l uuid := gen_random_uuid(); novo bigint; u uuid := auth.uid();
begin
  if u is null or not public.com_google() then raise exception 'Entre com o Google'; end if;
  if jsonb_typeof(itens) <> 'array' or jsonb_array_length(itens) not between 1 and 20 then raise exception 'Envie de 1 a 20 partituras'; end if;
  insert into public.espera as e values (u, now())
    on conflict (user_id) do update set ultimo = now() where e.ultimo <= now() - interval '5 minutes';
  if not found then raise exception 'Espere o tempo acabar para enviar de novo'; end if;
  for i in select * from jsonb_array_elements(itens) loop
    if not exists(select 1 from storage.objects o where o.bucket_id='partituras' and o.name = i->>'path'
                  and (storage.foldername(o.name))[1] = u::text) then raise exception 'Arquivo inválido'; end if;
    if i->>'midi_path' is not null and not exists(select 1 from storage.objects o where o.bucket_id='partituras'
                  and o.name = i->>'midi_path' and (storage.foldername(o.name))[1] = u::text) then raise exception 'MIDI inválido'; end if;
    insert into public.envios(lote,user_id,titulo,compositor,nivel,path,midi_path)
      values (l, u, trim(i->>'titulo'), trim(i->>'compositor'), (i->>'nivel')::int, i->>'path', i->>'midi_path')
      returning id into novo;
    insert into public.envios_autor values (novo, auth.jwt()->>'email');
  end loop;
end $$;
revoke execute on function public.enviar(jsonb) from public, anon;
grant execute on function public.enviar(jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('partituras','partituras',false,15728640,array['application/pdf','image/png','image/jpeg','audio/midi']);
create policy subir on storage.objects for insert to authenticated with check (
  bucket_id='partituras' and (public.is_admin() or (public.com_google()
  and (storage.foldername(name))[1] = auth.uid()::text and public.pode_subir())));
create policy baixar on storage.objects for select using (
  bucket_id='partituras' and (public.is_admin() or (storage.foldername(name))[1] = auth.uid()::text
  or exists(select 1 from public.envios e where e.status='aprovada' and (e.path = objects.name or e.midi_path = objects.name))));
create policy remover on storage.objects for delete to authenticated using (bucket_id='partituras' and public.is_admin());
