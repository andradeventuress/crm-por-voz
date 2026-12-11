-- CRM por voz: schema inicial (MVP nutricionista)
-- Princípio: todo dado pertence a um profissional (profissional_id) e o RLS
-- garante que cada profissional só enxerga o que é seu.
-- `plataforma_id` fica reservado para quando o CRM entrar nas plataformas.

-- ---------------------------------------------------------------------------
-- Profissionais (1:1 com auth.users)
-- ---------------------------------------------------------------------------
create table public.profissionais (
  id            uuid primary key references auth.users (id) on delete cascade,
  nome          text not null default '',
  profissao     text not null default 'nutricionista',
  tom_de_voz    text not null default '',
  plataforma_id uuid,
  criado_em     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------------------------
create table public.clientes (
  id                      uuid primary key default gen_random_uuid(),
  profissional_id         uuid not null default auth.uid()
                          references public.profissionais (id) on delete cascade,
  nome                    text not null,
  telefone                text,
  objetivo                text,
  dados                   jsonb not null default '{}'::jsonb,
  pontos_de_atencao       text[] not null default '{}',
  -- Pacote: pode ser por nº de consultas, por período, ou os dois.
  pacote_consultas_total  integer check (pacote_consultas_total is null or pacote_consultas_total > 0),
  pacote_consultas_usadas integer not null default 0 check (pacote_consultas_usadas >= 0),
  pacote_inicio           date,
  pacote_fim              date,
  -- LGPD: quando o profissional declarou que o cliente autorizou o registro.
  consentimento_em        timestamptz,
  ultimo_contato_em       timestamptz,
  proximo_contato_em      date,
  criado_em               timestamptz not null default now(),
  constraint clientes_id_profissional_unq unique (id, profissional_id),
  constraint pacote_periodo_valido check (pacote_fim is null or pacote_inicio is null or pacote_fim >= pacote_inicio)
);
create index clientes_profissional_idx on public.clientes (profissional_id);

-- ---------------------------------------------------------------------------
-- Atendimentos (linha do tempo)
-- A FK composta impede ligar um atendimento a cliente de outro profissional.
-- ---------------------------------------------------------------------------
create table public.atendimentos (
  id              uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid(),
  cliente_id      uuid not null,
  data            timestamptz not null default now(),
  transcricao     text,
  resumo          text,
  extracao_json   jsonb,
  confirmado      boolean not null default false,
  criado_em       timestamptz not null default now(),
  foreign key (cliente_id, profissional_id)
    references public.clientes (id, profissional_id) on delete cascade
);
create index atendimentos_cliente_idx on public.atendimentos (cliente_id, data desc);
create index atendimentos_profissional_idx on public.atendimentos (profissional_id);

-- ---------------------------------------------------------------------------
-- Mensagens sugeridas
-- ---------------------------------------------------------------------------
create table public.mensagens_sugeridas (
  id              uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid(),
  cliente_id      uuid not null,
  tipo            text not null check (tipo in ('follow_up', 'retorno', 'cliente_sumido', 'conquista')),
  texto           text not null,
  usada           boolean not null default false,
  criada_em       timestamptz not null default now(),
  foreign key (cliente_id, profissional_id)
    references public.clientes (id, profissional_id) on delete cascade
);
create index mensagens_cliente_idx on public.mensagens_sugeridas (cliente_id, criada_em desc);
create index mensagens_profissional_idx on public.mensagens_sugeridas (profissional_id);

-- ---------------------------------------------------------------------------
-- RLS: cada profissional só acessa as próprias linhas.
-- ---------------------------------------------------------------------------
alter table public.profissionais       enable row level security;
alter table public.clientes            enable row level security;
alter table public.atendimentos        enable row level security;
alter table public.mensagens_sugeridas enable row level security;

create policy "profissional ve o proprio perfil" on public.profissionais
  for select to authenticated using (id = (select auth.uid()));
create policy "profissional edita o proprio perfil" on public.profissionais
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "clientes do profissional" on public.clientes
  for all to authenticated
  using (profissional_id = (select auth.uid()))
  with check (profissional_id = (select auth.uid()));

create policy "atendimentos do profissional" on public.atendimentos
  for all to authenticated
  using (profissional_id = (select auth.uid()))
  with check (profissional_id = (select auth.uid()));

create policy "mensagens do profissional" on public.mensagens_sugeridas
  for all to authenticated
  using (profissional_id = (select auth.uid()))
  with check (profissional_id = (select auth.uid()));

-- Visitantes não logados não têm acesso a nada.
revoke all on public.profissionais, public.clientes, public.atendimentos, public.mensagens_sugeridas from anon;

-- ---------------------------------------------------------------------------
-- Ao criar usuário no Auth, cria o registro de profissional.
-- ---------------------------------------------------------------------------
create function public.criar_profissional_para_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profissionais (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', ''));
  return new;
end;
$$;
revoke execute on function public.criar_profissional_para_usuario() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.criar_profissional_para_usuario();

-- ---------------------------------------------------------------------------
-- Atendimento confirmado atualiza "último contato" do cliente.
-- ---------------------------------------------------------------------------
create function public.atualizar_ultimo_contato()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.confirmado then
    update public.clientes
       set ultimo_contato_em = greatest(coalesce(ultimo_contato_em, new.data), new.data)
     where id = new.cliente_id;
  end if;
  return new;
end;
$$;

create trigger atendimento_confirmado_atualiza_contato
  after insert or update of confirmado, data on public.atendimentos
  for each row execute function public.atualizar_ultimo_contato();
