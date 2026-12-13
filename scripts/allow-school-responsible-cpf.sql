-- Clube usa CNPJ. Escolinha pode usar CNPJ ou CPF do responsável.
-- O CPF completo não é armazenado: apenas hash (unicidade) e últimos 4 dígitos.
alter table public.institutional_profiles
  add column if not exists responsavel_cpf_hash text,
  add column if not exists responsavel_cpf_last4 text;

create unique index if not exists institutional_profiles_responsavel_cpf_hash_key
  on public.institutional_profiles (responsavel_cpf_hash)
  where responsavel_cpf_hash is not null;

alter table public.institutional_profiles
  drop constraint if exists institutional_profiles_cnpj_required,
  drop constraint if exists institutional_profiles_document_required,
  add constraint institutional_profiles_document_required check (
    (kind = 'clube' and cnpj is not null and responsavel_cpf_hash is null and responsavel_cpf_last4 is null)
    or (
      kind = 'escolinha'
      and (
        (cnpj is not null and responsavel_cpf_hash is null and responsavel_cpf_last4 is null)
        or (
          cnpj is null
          and responsavel_cpf_hash ~ '^[0-9a-f]{64}$'
          and responsavel_cpf_last4 ~ '^[0-9]{4}$'
        )
        -- Cadastros antigos de escolinha independente: podem continuar
        -- pendentes até informarem CNPJ ou CPF; não podem ser verificados assim.
        or (cnpj is null and responsavel_cpf_hash is null and responsavel_cpf_last4 is null and verification_status = 'pending')
      )
    )
  );

-- Trocar documento/dados institucionais reinicia a verificação.
create or replace function public.sync_institutional_profile()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if TG_OP = 'UPDATE' then
    if row(new.kind, new.nome, new.cnpj, new.responsavel_cpf_hash, new.responsavel_cpf_last4, new.cidade, new.responsavel_nome, new.responsavel_cargo)
       is not distinct from
       row(old.kind, old.nome, old.cnpj, old.responsavel_cpf_hash, old.responsavel_cpf_last4, old.cidade, old.responsavel_nome, old.responsavel_cargo) then
      return new;
    end if;
  end if;
  new.updated_at := now();
  if TG_OP = 'UPDATE' then
    new.verification_status := 'pending';
  end if;
  update public.profiles set nome = new.nome where id = new.owner_id;
  insert into public.feed_posts (author_id, author_type, type, body)
  values (new.owner_id, 'clube', 'update',
    case when TG_OP = 'INSERT' then 'Criou o perfil institucional.' else 'Atualizou o perfil institucional.' end);
  return new;
end;
$$;
revoke all on function public.sync_institutional_profile() from public;
grant execute on function public.sync_institutional_profile() to service_role;
