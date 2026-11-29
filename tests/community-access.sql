-- All fixtures are rolled back. No test account survives this transaction.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); minor uuid:=gen_random_uuid(); missing uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid();
 adult_conversation uuid:=gen_random_uuid(); minor_conversation uuid:=gen_random_uuid(); missing_conversation uuid:=gen_random_uuid(); n integer;
begin
 insert into auth.users(id,email,raw_user_meta_data) select id,'qa-'||id||'@example.invalid','{"tipo":"atleta","nome":"QA rollback"}'::jsonb from unnest(array[a,b,minor,missing,outsider]) id;
 update public.profiles set data_nascimento=date '1990-01-01' where id in(a,b,outsider);
 update public.profiles set data_nascimento=date '2019-08-29' where id=minor;
 insert into public.conversations(id) values(adult_conversation),(minor_conversation),(missing_conversation);
 insert into public.conversation_participants values(adult_conversation,a),(adult_conversation,b),(minor_conversation,a),(minor_conversation,minor),(missing_conversation,a),(missing_conversation,missing);
 perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 if not messaging_security.can_access_conversation(adult_conversation) then raise exception 'Adult pair denied'; end if;
 if messaging_security.can_access_conversation(minor_conversation) then raise exception 'Minor pair allowed'; end if;
 if messaging_security.can_access_conversation(missing_conversation) then raise exception 'Missing DOB allowed'; end if;
 insert into public.messages(conversation_id,sender_id,body) values(adult_conversation,a,'rollback regression');
 select count(*) into n from public.messages where conversation_id=adult_conversation;
 if n<>1 then raise exception 'Adult message invisible'; end if;
 begin
   insert into public.messages(conversation_id,sender_id,body) values(minor_conversation,a,'must fail');
   raise exception 'Minor message inserted';
 exception when insufficient_privilege then null; end;
 begin
   update public.profiles set data_nascimento=date '1980-01-01' where id=a;
   raise exception 'DOB changed';
 exception when check_violation then null; end;
 execute 'reset role';
 update auth.users set raw_user_meta_data='{"tipo":"treinador"}'::jsonb where id=minor;
 perform set_config('request.jwt.claims',json_build_object('sub',minor,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 if messaging_security.can_access_conversation(minor_conversation) then raise exception 'Role change bypassed age'; end if;
 execute 'reset role';
 perform set_config('request.jwt.claims',json_build_object('sub',outsider,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select count(*) into n from public.messages where conversation_id=adult_conversation;
 if n<>0 then raise exception 'Outsider read messages'; end if;
 select count(*) into n from public.conversation_participants where conversation_id=adult_conversation;
 if n<>0 then raise exception 'Outsider read participants'; end if;
 begin
   insert into public.conversation_participants values(adult_conversation,outsider);
   raise exception 'Outsider joined';
 exception when insufficient_privilege then null; end;
 begin
   perform public.messaging_age_status(array[a]);
   raise exception 'Private age lookup exposed';
 exception when insufficient_privilege then null; end;
 execute 'reset role';
end $$;
rollback;
select 'Database authorization regression passed; all fixtures rolled back' as result;
