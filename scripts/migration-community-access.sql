-- Reviewed production migration. No conversation history is removed.
create schema if not exists messaging_security;
revoke all on schema messaging_security from public, anon, authenticated;
grant usage on schema messaging_security to authenticated;
create table messaging_security.birth_dates (
  user_id uuid primary key references auth.users(id) on delete cascade,
  birth_date date not null check (birth_date >= date '1900-01-01' and birth_date <= current_date)
);
alter table messaging_security.birth_dates enable row level security;
revoke all on messaging_security.birth_dates from public, anon, authenticated;
insert into messaging_security.birth_dates(user_id,birth_date)
select id,data_nascimento from public.profiles
where data_nascimento between date '1900-01-01' and current_date;

create function messaging_security.capture_birth_date() returns trigger
language plpgsql security definer set search_path = '' as $$
declare original date;
begin
  select birth_date into original from messaging_security.birth_dates where user_id=new.id;
  if original is not null and new.data_nascimento is distinct from original then
    raise exception 'Data de nascimento já registrada. Solicite correção ao suporte.' using errcode='23514';
  end if;
  if new.data_nascimento is not null then
    insert into messaging_security.birth_dates values(new.id,new.data_nascimento) on conflict(user_id) do nothing;
    select birth_date into original from messaging_security.birth_dates where user_id=new.id;
    if original is distinct from new.data_nascimento then raise exception 'Data de nascimento divergente.' using errcode='23514'; end if;
  end if;
  return new;
end $$;
revoke all on function messaging_security.capture_birth_date() from public, anon, authenticated;
create trigger protect_messaging_birth_date before insert or update of data_nascimento on public.profiles
for each row execute function messaging_security.capture_birth_date();

create function messaging_security.can_access_conversation(conversation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select auth.uid() is not null
 and exists(select 1 from public.conversation_participants p where p.conversation_id=conversation and p.user_id=auth.uid())
 and (select count(*)=2 and bool_and(coalesce(b.birth_date <= (timezone('America/Sao_Paulo',now())::date-interval '18 years')::date,false))
      from public.conversation_participants p left join messaging_security.birth_dates b on b.user_id=p.user_id
      where p.conversation_id=conversation)
$$;
revoke all on function messaging_security.can_access_conversation(uuid) from public, anon;
grant execute on function messaging_security.can_access_conversation(uuid) to authenticated;

create function public.messaging_age_status(user_ids uuid[])
returns table(user_id uuid,has_birth_date boolean,eligible boolean)
language sql stable security definer set search_path = '' as $$
 select u.id,b.birth_date is not null,coalesce(b.birth_date <= (timezone('America/Sao_Paulo',now())::date-interval '18 years')::date,false)
 from auth.users u left join messaging_security.birth_dates b on b.user_id=u.id where u.id=any(user_ids)
$$;
revoke all on function public.messaging_age_status(uuid[]) from public, anon, authenticated;
grant execute on function public.messaging_age_status(uuid[]) to service_role;

create function public.register_messaging_birth_date(subject uuid,birth_date date) returns void
language plpgsql security definer set search_path = '' as $$
begin
 if birth_date is null or birth_date < date '1900-01-01' or birth_date > current_date then raise exception 'Data inválida.' using errcode='22007'; end if;
 update public.profiles set data_nascimento=birth_date where id=subject;
 if not found then raise exception 'Perfil não encontrado.'; end if;
end $$;
revoke all on function public.register_messaging_birth_date(uuid,date) from public, anon, authenticated;
grant execute on function public.register_messaging_birth_date(uuid,date) to service_role;

drop policy "conversation_participants insertable by existing participants" on public.conversation_participants;
drop policy "conversation_participants visible to fellow participants" on public.conversation_participants;
drop policy "conversations insertable by authenticated users" on public.conversations;
drop policy "conversations visible to participants" on public.conversations;
drop policy "messages insertable by participants" on public.messages;
drop policy "messages visible to participants" on public.messages;
revoke insert,update,delete on public.conversations,public.conversation_participants from anon,authenticated;
revoke update,delete on public.messages from anon,authenticated;
create policy "adult participants read conversations" on public.conversations for select to authenticated using(messaging_security.can_access_conversation(id));
create policy "adult participants read membership" on public.conversation_participants for select to authenticated using(messaging_security.can_access_conversation(conversation_id));
create policy "adult participants read messages" on public.messages for select to authenticated using(messaging_security.can_access_conversation(conversation_id));
create policy "adult participants send messages" on public.messages for insert to authenticated with check(sender_id=(select auth.uid()) and messaging_security.can_access_conversation(conversation_id));

create index if not exists feed_posts_created_id_idx on public.feed_posts(created_at desc,id desc);
create index if not exists feed_posts_type_created_id_idx on public.feed_posts(author_type,created_at desc,id desc);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id,created_at desc,id desc);

-- Counts are aggregated in the database; never expose individual reaction rows.
create function public.feed_interaction_counts(post_ids uuid[])
returns table(post_id uuid,reactions bigint,comments bigint)
language sql stable security invoker set search_path = '' as $$
 select p.id,(select count(*) from public.feed_reactions r where r.post_id=p.id),
 (select count(*) from public.feed_comments c where c.post_id=p.id)
 from public.feed_posts p where p.id=any(post_ids) limit 30
$$;
revoke all on function public.feed_interaction_counts(uuid[]) from public,anon;
grant execute on function public.feed_interaction_counts(uuid[]) to authenticated,service_role;

create function public.discovery_talents(city_filter text default null,result_limit integer default 12)
returns table(id uuid,nome text,posicao text,cidade text,categoria text,foto text,created_at timestamptz)
language sql stable security definer set search_path = '' as $$
 select p.id,p.nome,coalesce(u.raw_user_meta_data->>'posicao','Atleta'),coalesce(u.raw_user_meta_data->>'cidade',''),
 case when p.data_nascimento is null then null
 when extract(year from current_date)-extract(year from p.data_nascimento)>20 then 'Adulto'
 else 'Sub-'||(extract(year from current_date)-extract(year from p.data_nascimento))::text end,
 coalesce(p.avatar_url,p.fotos->>0),p.criado_em
 from public.profiles p join auth.users u on u.id=p.id
 where u.raw_user_meta_data->>'tipo'='atleta' and p.nome is not null and p.nome<>''
 and p.athlete_id is not null
 and (city_filter is null or lower(trim(u.raw_user_meta_data->>'cidade'))=lower(trim(city_filter)))
 order by p.criado_em desc nulls last,p.id desc limit least(greatest(result_limit,1),12)
$$;
revoke all on function public.discovery_talents(text,integer) from public,anon,authenticated;
grant execute on function public.discovery_talents(text,integer) to service_role;
