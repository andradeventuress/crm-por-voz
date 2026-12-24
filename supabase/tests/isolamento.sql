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

-- Salvar atendimento revisado: funciona no próprio cliente, nunca no do Bruno.
do $$
begin
  begin
    perform public.registrar_atendimento('00000000-0000-4000-b000-000000000005', 't', 'intruso',
      '{}', '{"peso_kg": 1}', null, '{}', null, true);
    insert into resultado values ('Ana não registra atendimento em cliente do Bruno', false);
  exception when no_data_found then
    insert into resultado values ('Ana não registra atendimento em cliente do Bruno', true);
  end;
end $$;

select public.registrar_atendimento('00000000-0000-4000-b000-000000000002', 'transcrição', 'Resumo de teste',
  '{}', '{"peso_kg": 80.5}', 'Novo objetivo', array['Ponto novo'], '2030-01-15', true);

insert into resultado
select 'Ana registra atendimento no próprio cliente e atualiza o perfil',
       (select (dados->>'peso_kg')::numeric = 80.5 and objetivo = 'Novo objetivo'
               and pontos_de_atencao = array['Ponto novo'] and proximo_contato_em = '2030-01-15'
          from public.clientes where id = '00000000-0000-4000-b000-000000000002')
   and exists (select 1 from public.atendimentos
                where cliente_id = '00000000-0000-4000-b000-000000000002'
                  and resumo = 'Resumo de teste' and confirmado);

-- Horário da próxima consulta: grava quando vem e some quando a data sai.
select public.registrar_atendimento('00000000-0000-4000-b000-000000000002', 't', 'Com horário',
  '{}', '{}', null, '{}', '2030-01-20', false, '14:30');
insert into resultado
select 'Horário da próxima consulta é gravado',
       (select proximo_contato_hora = '14:30' from public.clientes where id = '00000000-0000-4000-b000-000000000002');

select public.registrar_atendimento('00000000-0000-4000-b000-000000000002', 't', 'Sem data',
  '{}', '{}', null, '{}', null, false, '14:30');
insert into resultado
select 'Sem data, o horário é limpo',
       (select proximo_contato_hora is null from public.clientes where id = '00000000-0000-4000-b000-000000000002');

-- Envio de mensagem: só para cliente próprio.
insert into public.mensagens_sugeridas (cliente_id, tipo, texto, referencia, enviada_em)
values ('00000000-0000-4000-b000-000000000002', 'lembrete_dia', 'teste', '2030-01-20', now());
insert into resultado
select 'Ana registra envio para o próprio cliente',
       exists (select 1 from public.mensagens_sugeridas where tipo = 'lembrete_dia' and referencia = '2030-01-20');

do $$
begin
  begin
    insert into public.mensagens_sugeridas (cliente_id, tipo, texto, enviada_em)
    values ('00000000-0000-4000-b000-000000000005', 'lembrete_dia', 'intruso', now());
    insert into resultado values ('Ana não registra envio para cliente do Bruno', false);
  exception when foreign_key_violation or insufficient_privilege then
    insert into resultado values ('Ana não registra envio para cliente do Bruno', true);
  end;
end $$;

-- Carla: tem conta e cliente cadastrado, mas sem acesso ativo → não vê nada.
set local request.jwt.claims = '{"sub":"00000000-0000-4000-a000-00000000000c","role":"authenticated"}';

insert into resultado
select 'Carla (sem acesso) não vê mensagens',
       (select count(*) from public.mensagens_sugeridas) = 0;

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

do $$
begin
  begin
    perform public.registrar_atendimento('00000000-0000-4000-b000-000000000006', 't', 'sem acesso',
      '{}', '{}', null, '{}', null, false);
    insert into resultado values ('Carla (sem acesso) não registra atendimento', false);
  exception when no_data_found then
    insert into resultado values ('Carla (sem acesso) não registra atendimento', true);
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
