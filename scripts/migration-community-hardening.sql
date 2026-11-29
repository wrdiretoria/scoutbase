-- Trigger invocation does not require granting clients EXECUTE on the function.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id,nome,email)
 values(new.id,coalesce(new.raw_user_meta_data->>'nome',split_part(new.email,'@',1)),new.email);
 return new;
end $$;
revoke all on function public.handle_new_user() from public,anon,authenticated;
revoke all on function public.is_conversation_participant(uuid,uuid) from public,anon,authenticated;
revoke all on function public.is_escolinha_owner(uuid,uuid),public.is_escolinha_treinador_aceito(uuid,uuid) from public,anon;
grant execute on function public.is_escolinha_owner(uuid,uuid),public.is_escolinha_treinador_aceito(uuid,uuid) to authenticated;

create or replace function public.discovery_talents(city_filter text default null,result_limit integer default 12)
returns table(id uuid,nome text,posicao text,cidade text,categoria text,foto text,created_at timestamptz)
language sql stable security definer set search_path = '' as $$
 select p.id,p.nome,coalesce(u.raw_user_meta_data->>'posicao','Atleta'),coalesce(u.raw_user_meta_data->>'cidade',''),
 case when p.data_nascimento is null or p.data_nascimento>current_date
 or extract(year from current_date)-extract(year from p.data_nascimento)<1 then null
 when extract(year from current_date)-extract(year from p.data_nascimento)>20 then 'Adulto'
 else 'Sub-'||(extract(year from current_date)-extract(year from p.data_nascimento))::text end,
 coalesce(p.avatar_url,p.fotos->>0),p.criado_em
 from public.profiles p join auth.users u on u.id=p.id
 where u.raw_user_meta_data->>'tipo'='atleta' and p.nome is not null and p.nome<>''
 and p.athlete_id is not null
 and (city_filter is null or lower(trim(u.raw_user_meta_data->>'cidade'))=lower(trim(city_filter)))
 order by p.criado_em desc nulls last,p.id desc limit least(greatest(result_limit,1),12)
$$;
