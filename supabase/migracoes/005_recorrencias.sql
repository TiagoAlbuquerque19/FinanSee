-- =============================================================
-- FinanSee: transações recorrentes (salário, aluguel, assinaturas...)
-- Para quem já rodou os arquivos anteriores: rode SÓ este arquivo
-- no "SQL Editor" do Supabase.
-- =============================================================

-- Cada recorrência é um "molde": todo mês, no dia escolhido, o app
-- lança uma transação igual a ele.
create table public.recorrencias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  descricao text not null,
  valor numeric(12, 2) not null check (valor > 0),
  tipo text not null check (tipo in ('receita', 'despesa')),
  categoria text not null,
  -- Dia do mês (1 a 31). Em meses mais curtos, vale o último dia
  dia smallint not null check (dia between 1 and 31),
  -- A partir de qual mês lançar, no formato "AAAA-MM"
  inicio text not null check (inicio ~ '^\d{4}-\d{2}$'),
  -- false = pausada (não lança nada até retomar)
  ativa boolean not null default true,
  -- Meses já lançados ("AAAA-MM"). Assim, se você apagar um lançamento,
  -- o app não lança de novo
  meses_lancados text[] not null default '{}',
  criado_em timestamptz not null default now()
);

-- Cada transação lançada pela recorrência guarda de qual ela veio.
-- "on delete set null": excluir a recorrência mantém as transações
alter table public.transacoes
  add column recorrencia_id uuid references public.recorrencias (id) on delete set null;

create index on public.recorrencias (user_id);

alter table public.recorrencias enable row level security;

create policy "Cada usuario acessa so as proprias recorrencias"
  on public.recorrencias for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.recorrencias to authenticated;
