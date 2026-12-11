-- Dados FICTÍCIOS para teste. Nenhum dado real.
-- Dois profissionais de exemplo (sem senha: não fazem login, servem para o
-- teste de isolamento) e clientes de nutrição com histórico.
-- Pode rodar de novo: apaga e recria os exemplos.

delete from auth.users where id in (
  '00000000-0000-4000-a000-00000000000a',
  '00000000-0000-4000-a000-00000000000b',
  '00000000-0000-4000-a000-00000000000c'
);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'ana.exemplo@example.com', '', now(),
   '{"provider":"email","providers":["email"]}', '{"nome":"Ana Exemplo"}', now(), now(), '', '', '', ''),
  ('00000000-0000-4000-a000-00000000000b', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'bruno.exemplo@example.com', '', now(),
   '{"provider":"email","providers":["email"]}', '{"nome":"Bruno Exemplo"}', now(), now(), '', '', '', '');

update public.profissionais
   set tom_de_voz = 'Próxima e animada, trata o cliente pelo primeiro nome, frases curtas, '
                 || 'usa no máximo um emoji, nunca dá bronca. Gosta de lembrar pequenas vitórias.'
 where id = '00000000-0000-4000-a000-00000000000a';

update public.profissionais
   set tom_de_voz = 'Direto e objetivo, educado, sem emojis.'
 where id = '00000000-0000-4000-a000-00000000000b';

-- ---------------------------------------------------------------------------
-- Clientes da Ana (4)
-- ---------------------------------------------------------------------------
insert into public.clientes (id, profissional_id, nome, telefone, objetivo, dados, pontos_de_atencao,
  pacote_consultas_total, pacote_consultas_usadas, pacote_inicio, pacote_fim, consentimento_em, proximo_contato_em)
values
  -- Sumida há ~45 dias
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-00000000000a',
   'Mariana Costa', '+55 11 90000-0001', 'Perder 6 kg até o casamento da irmã, em março',
   '{"peso_kg": 74.2, "altura_cm": 165, "cintura_cm": 82, "restricoes_alimentares": ["lactose"]}',
   array['Belisca doces à noite quando está ansiosa', 'Trabalha em turnos no hospital'],
   6, 3, current_date - 90, current_date + 90, now() - interval '120 days', current_date - 15),
  -- Pacote por consultas quase no fim (5 de 6)
  ('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-00000000000a',
   'Rafael Souza', '+55 11 90000-0002', 'Ganhar massa magra para voltar a jogar futebol',
   '{"peso_kg": 68.0, "altura_cm": 178, "percentual_gordura": 14}',
   array['Esquece de comer antes do treino', 'Viaja a trabalho toda semana'],
   6, 5, current_date - 150, null, now() - interval '160 days', current_date + 7),
  -- Conquista recente
  ('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-00000000000a',
   'Lúcia Ferreira', '+55 11 90000-0003', 'Controlar a glicemia e reduzir a dose do remédio',
   '{"peso_kg": 81.5, "altura_cm": 158, "restricoes_alimentares": ["açúcar refinado"], "condicoes": ["pré-diabetes"]}',
   array['Mora sozinha e cozinha pouco', 'Neta ajuda com as compras aos sábados'],
   null, 0, current_date - 60, current_date + 10, now() - interval '70 days', current_date + 20),
  -- Em dia, pacote por período longe do fim
  ('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-00000000000a',
   'Pedro Almeida', '+55 11 90000-0004', 'Melhorar a disposição e parar de pular o café da manhã',
   '{"peso_kg": 90.0, "altura_cm": 182, "restricoes_alimentares": ["glúten"]}',
   array['Rotina corrida com dois filhos pequenos'],
   12, 2, current_date - 20, current_date + 160, now() - interval '25 days', current_date + 12);

-- Cliente do Bruno (1): a Ana NUNCA pode ver este.
insert into public.clientes (id, profissional_id, nome, telefone, objetivo, consentimento_em)
values ('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-00000000000b',
        'Cliente Secreto do Bruno', '+55 11 90000-0005', 'Teste de isolamento', now());

-- ---------------------------------------------------------------------------
-- Linha do tempo (atendimentos confirmados atualizam "último contato")
-- ---------------------------------------------------------------------------
insert into public.atendimentos (profissional_id, cliente_id, data, resumo, confirmado, extracao_json) values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-b000-000000000001', now() - interval '90 days',
   'Primeira consulta. Objetivo: casamento da irmã em março. Relatou ansiedade e doces à noite.', true, null),
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-b000-000000000001', now() - interval '45 days',
   'Perdeu 1,8 kg. Plantões noturnos dificultam horários; combinamos lanches prontos.', true, null),
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-b000-000000000002', now() - interval '10 days',
   'Ganhou 1,2 kg de massa magra. Vai viajar para Recife semana que vem; levar castanhas e whey.', true, null),
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-b000-000000000003', now() - interval '3 days',
   'Glicemia de jejum caiu de 118 para 99. Médico reduziu a dose do remédio. Muito feliz!', true, null),
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-b000-000000000004', now() - interval '6 days',
   'Voltou a tomar café da manhã em 5 de 7 dias. Overnight oats sem glúten funcionou.', true, null);

insert into public.atendimentos (profissional_id, cliente_id, data, resumo, confirmado) values
  ('00000000-0000-4000-a000-00000000000b', '00000000-0000-4000-b000-000000000005', now() - interval '1 day',
   'Atendimento secreto do Bruno.', true);

insert into public.mensagens_sugeridas (profissional_id, cliente_id, tipo, texto) values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-b000-000000000003', 'conquista',
   'Lúcia, que notícia boa! Glicemia em 99 e dose do remédio reduzida, isso é resultado do seu esforço. '
   || 'Manda um abraço pra sua neta, que ajuda nas compras de sábado 💚');

-- ---------------------------------------------------------------------------
-- Acessos: Ana e Bruno "compraram" a plataforma piloto.
-- Carla tem conta e um cliente, mas NÃO tem acesso: não pode ver nada.
-- ---------------------------------------------------------------------------
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values
  ('00000000-0000-4000-a000-00000000000c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'carla.semacesso@example.com', '', now(),
   '{"provider":"email","providers":["email"]}', '{"nome":"Carla Sem Acesso"}', now(), now(), '', '', '', '');

insert into public.clientes (id, profissional_id, nome, consentimento_em)
values ('00000000-0000-4000-b000-000000000006', '00000000-0000-4000-a000-00000000000c', 'Cliente da Carla', now());

insert into public.acessos (profissional_id, plataforma_id, origem)
select p.id, pl.id, 'manual'
  from public.profissionais p, public.plataformas pl
 where p.id in ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000b')
   and pl.slug = 'piloto-nutricao';
