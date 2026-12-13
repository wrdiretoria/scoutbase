create table if not exists public.sugestoes_melhorias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  role text not null check (role in ('atleta','responsavel','treinador','scout','clube','escolinha','outro')),
  city text,
  message text not null check (char_length(message) between 8 and 1000),
  status text not null default 'nova' check (status in ('nova','lida','planejada','feita','descartada')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table public.sugestoes_melhorias enable row level security;
revoke all on table public.sugestoes_melhorias from anon, authenticated;

create index if not exists sugestoes_melhorias_status_created_idx
  on public.sugestoes_melhorias (status, created_at desc);
