-- CRM exclusivo: só usa quem tem acesso ATIVO a uma plataforma sua.
-- Não existe cadastro aberto. O acesso nasce de uma compra (no futuro, via
-- integração com a plataforma) ou é liberado manualmente pelo dono.

-- Esquema privado: não é exposto pela API do Supabase.
create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

-- ---------------------------------------------------------------------------
-- Plataformas (seus produtos)
-- ---------------------------------------------------------------------------
create table public.plataformas (
  id        uuid primary key default gen_random_uuid(),
  slug      text not null unique check (slug ~ '^[a-z0-9-]+$'),
  nome      text not null,
  profissao text not null default 'nutricionista',
  criada_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Acessos: quem comprou qual plataforma
-- ---------------------------------------------------------------------------
create table public.acessos (
  id                 uuid primary key default gen_random_uuid(),
  profissional_id    uuid not null references public.profissionais (id) on delete cascade,
  plataforma_id      uuid not null references public.plataformas (id) on delete restrict,
  status             text not null default 'ativo' check (status in ('ativo', 'suspenso', 'cancelado')),
  valido_ate         timestamptz,              -- null = sem prazo
  origem             text not null default 'manual' check (origem in ('manual', 'compra')),
  referencia_externa text,                     -- id da compra/assinatura na plataforma
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),
  unique (profissional_id, plataforma_id)
);
create index acessos_profissional_idx on public.acessos (profissional_id);

alter table public.plataformas enable row level security;
alter table public.acessos     enable row level security;

-- O profissional só enxerga os próprios acessos e as plataformas que comprou.
-- Ninguém altera acesso pelo app: só o dono (SQL / servidor com chave secreta).
create policy "ve os proprios acessos" on public.acessos
  for select to authenticated using (profissional_id = (select auth.uid()));

create policy "ve plataformas que comprou" on public.plataformas
  for select to authenticated
  using (exists (select 1 from public.acessos a
                  where a.plataforma_id = plataformas.id and a.profissional_id = (select auth.uid())));

revoke all on public.plataformas, public.acessos from anon;
revoke insert, update, delete on public.plataformas, public.acessos from authenticated;

-- ---------------------------------------------------------------------------
-- Tem acesso ativo agora?
-- ---------------------------------------------------------------------------
create function privado.tem_acesso_ativo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.acessos
     where profissional_id = (select auth.uid())
       and status = 'ativo'
       and (valido_ate is null or valido_ate > now())
  );
$$;
revoke execute on function privado.tem_acesso_ativo() from public, anon;
grant execute on function privado.tem_acesso_ativo() to authenticated;

-- ---------------------------------------------------------------------------
-- Regras de dados: além de ser o dono, precisa ter acesso ativo.
-- ---------------------------------------------------------------------------
drop policy "clientes do profissional" on public.clientes;
create policy "clientes do profissional com acesso" on public.clientes
  for all to authenticated
  using (profissional_id = (select auth.uid()) and (select privado.tem_acesso_ativo()))
  with check (profissional_id = (select auth.uid()) and (select privado.tem_acesso_ativo()));

drop policy "atendimentos do profissional" on public.atendimentos;
create policy "atendimentos do profissional com acesso" on public.atendimentos
  for all to authenticated
  using (profissional_id = (select auth.uid()) and (select privado.tem_acesso_ativo()))
  with check (profissional_id = (select auth.uid()) and (select privado.tem_acesso_ativo()));

drop policy "mensagens do profissional" on public.mensagens_sugeridas;
create policy "mensagens do profissional com acesso" on public.mensagens_sugeridas
  for all to authenticated
  using (profissional_id = (select auth.uid()) and (select privado.tem_acesso_ativo()))
  with check (profissional_id = (select auth.uid()) and (select privado.tem_acesso_ativo()));

-- ---------------------------------------------------------------------------
-- Liberar acesso (só o dono: SQL Editor ou servidor com chave secreta).
-- Cria a conta do profissional se ainda não existir; ele entra pelo link
-- mágico no e-mail. Uso:
--   select privado.conceder_acesso('pessoa@email.com', 'piloto-nutricao', 'Nome da Pessoa');
-- ---------------------------------------------------------------------------
create function privado.conceder_acesso(
  p_email text,
  p_plataforma_slug text,
  p_nome text default '',
  p_valido_ate timestamptz default null,
  p_origem text default 'manual',
  p_referencia_externa text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
  v_usuario uuid;
  v_plataforma uuid;
begin
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'e-mail inválido';
  end if;

  select id into v_plataforma from public.plataformas where slug = p_plataforma_slug;
  if v_plataforma is null then
    raise exception 'plataforma % não existe', p_plataforma_slug;
  end if;

  select id into v_usuario from auth.users where lower(email) = v_email;

  if v_usuario is null then
    v_usuario := gen_random_uuid();
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      v_usuario, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      v_email, '', now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('nome', coalesce(p_nome, '')),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
    values (v_usuario::text, v_usuario,
            jsonb_build_object('sub', v_usuario::text, 'email', v_email, 'email_verified', true),
            'email', now(), now());
  end if;

  -- O trigger já cria o profissional; garante caso a conta seja antiga.
  insert into public.profissionais (id, nome)
  values (v_usuario, coalesce(p_nome, ''))
  on conflict (id) do nothing;

  insert into public.acessos (profissional_id, plataforma_id, status, valido_ate, origem, referencia_externa)
  values (v_usuario, v_plataforma, 'ativo', p_valido_ate, p_origem, p_referencia_externa)
  on conflict (profissional_id, plataforma_id) do update
     set status = 'ativo',
         valido_ate = excluded.valido_ate,
         origem = excluded.origem,
         referencia_externa = coalesce(excluded.referencia_externa, public.acessos.referencia_externa),
         atualizado_em = now();

  return v_usuario;
end;
$$;
revoke execute on function privado.conceder_acesso(text, text, text, timestamptz, text, text) from public, anon, authenticated;

-- Suspender/cancelar (ex.: compra estornada ou plano não renovado).
create function privado.alterar_acesso(p_email text, p_plataforma_slug text, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('ativo', 'suspenso', 'cancelado') then
    raise exception 'status inválido: %', p_status;
  end if;
  update public.acessos a
     set status = p_status, atualizado_em = now()
    from auth.users u, public.plataformas p
   where a.profissional_id = u.id and a.plataforma_id = p.id
     and lower(u.email) = lower(trim(p_email)) and p.slug = p_plataforma_slug;
  if not found then
    raise exception 'acesso não encontrado';
  end if;
end;
$$;
revoke execute on function privado.alterar_acesso(text, text, text) from public, anon, authenticated;

-- Primeira plataforma (piloto).
insert into public.plataformas (slug, nome, profissao)
values ('piloto-nutricao', 'Plataforma Nutrição (piloto)', 'nutricionista');
