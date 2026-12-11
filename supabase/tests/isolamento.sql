-- Teste de isolamento: simula a Ana logada e tenta ver/alterar dados do Bruno.
-- Roda numa transação e desfaz tudo no final. Cada linha do resultado deve
-- ter ok = true.
begin;

create temp table resultado (teste text, ok boolean) on commit drop;
grant all on resultado to authenticated, anon;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';

insert into resultado
select 'Ana vê só os próprios 4 clientes',
       (select count(*) from public.clientes) = 4;

insert into resultado
select 'Ana não vê o cliente do Bruno',
       not exists (select 1 from public.clientes where id = '00000000-0000-4000-b000-000000000005');

insert into resultado
select 'Ana não vê atendimentos do Bruno',
       not exists (select 1 from public.atendimentos where profissional_id = '00000000-0000-4000-a000-00000000000b');

insert into resultado
select 'Ana só vê o próprio perfil de profissional',
       (select count(*) from public.profissionais) = 1;

-- Tentativa de alterar cliente do Bruno: deve afetar 0 linhas.
with alterado as (
  update public.clientes set nome = 'hackeado'
   where id = '00000000-0000-4000-b000-000000000005' returning 1
)
insert into resultado select 'Ana não altera cliente do Bruno', (select count(*) from alterado) = 0;

-- Tentativa de apagar cliente do Bruno: deve afetar 0 linhas.
with apagado as (
  delete from public.clientes where id = '00000000-0000-4000-b000-000000000005' returning 1
)
insert into resultado select 'Ana não apaga cliente do Bruno', (select count(*) from apagado) = 0;

-- Tentativa de criar cliente em nome do Bruno: deve falhar no RLS.
do $$
begin
  begin
    insert into public.clientes (profissional_id, nome)
    values ('00000000-0000-4000-a000-00000000000b', 'intruso');
    insert into resultado values ('Ana não cria cliente em nome do Bruno', false);
  exception when insufficient_privilege or check_violation then
    insert into resultado values ('Ana não cria cliente em nome do Bruno', true);
  end;
end $$;

-- Tentativa de anexar atendimento ao cliente do Bruno: deve falhar (FK composta).
do $$
begin
  begin
    insert into public.atendimentos (cliente_id, resumo)
    values ('00000000-0000-4000-b000-000000000005', 'intruso');
    insert into resultado values ('Ana não anexa atendimento a cliente do Bruno', false);
  exception when foreign_key_violation or insufficient_privilege then
    insert into resultado values ('Ana não anexa atendimento a cliente do Bruno', true);
  end;
end $$;

-- Ana não consegue se dar acesso nem mudar o próprio acesso.
do $$
begin
  begin
    insert into public.acessos (profissional_id, plataforma_id)
    select '00000000-0000-4000-a000-00000000000a', id from public.plataformas limit 1;
    insert into resultado values ('Ana não cria acesso pelo app', false);
  exception when insufficient_privilege then
    insert into resultado values ('Ana não cria acesso pelo app', true);
  end;
end $$;

do $$
begin
  begin
    update public.acessos set valido_ate = now() + interval '100 years';
    insert into resultado values ('Ana não altera o próprio acesso', false);
  exception when insufficient_privilege then
    insert into resultado values ('Ana não altera o próprio acesso', true);
  end;
end $$;

do $$
begin
  begin
    perform privado.conceder_acesso('x@example.com', 'piloto-nutricao');
    insert into resultado values ('Ana não chama a função de liberar acesso', false);
  exception when insufficient_privilege then
    insert into resultado values ('Ana não chama a função de liberar acesso', true);
  end;
end $$;

-- Carla: tem conta e cliente cadastrado, mas sem acesso ativo → não vê nada.
set local request.jwt.claims = '{"sub":"00000000-0000-4000-a000-00000000000c","role":"authenticated"}';

insert into resultado
select 'Carla (sem acesso) não vê nem o próprio cliente',
       (select count(*) from public.clientes) = 0;

do $$
begin
  begin
    insert into public.clientes (nome) values ('tentativa sem acesso');
    insert into resultado values ('Carla (sem acesso) não cadastra cliente', false);
  exception when insufficient_privilege or check_violation then
    insert into resultado values ('Carla (sem acesso) não cadastra cliente', true);
  end;
end $$;

-- Visitante não logado (anon) não vê nada.
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform 1 from public.clientes limit 1;
    insert into resultado values ('Visitante sem login não lê clientes', false);
  exception when insufficient_privilege then
    insert into resultado values ('Visitante sem login não lê clientes', true);
  end;
end $$;

reset role;
select teste, ok from resultado;
rollback;
