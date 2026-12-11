-- Cria 4 clientes FICTÍCIOS de nutrição para o profissional logado, para
-- testar sem dados reais. Só age se ele ainda não tiver nenhum cliente.
-- Roda com as permissões de quem chama (RLS vale normalmente).
create function public.criar_clientes_exemplo()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  c1 uuid; c2 uuid; c3 uuid; c4 uuid;
begin
  if eu is null then
    raise exception 'não autenticado' using errcode = '42501';
  end if;
  if exists (select 1 from public.clientes where profissional_id = eu) then
    return 0;
  end if;

  insert into public.clientes (nome, telefone, objetivo, dados, pontos_de_atencao,
    pacote_consultas_total, pacote_consultas_usadas, pacote_inicio, pacote_fim, consentimento_em, proximo_contato_em)
  values ('Mariana Costa (exemplo)', '+55 11 90000-0001', 'Perder 6 kg até o casamento da irmã, em março',
    '{"peso_kg": 74.2, "altura_cm": 165, "cintura_cm": 82, "restricoes_alimentares": ["lactose"]}',
    array['Belisca doces à noite quando está ansiosa', 'Trabalha em turnos no hospital'],
    6, 3, current_date - 90, current_date + 90, now() - interval '120 days', current_date - 15)
  returning id into c1;

  insert into public.clientes (nome, telefone, objetivo, dados, pontos_de_atencao,
    pacote_consultas_total, pacote_consultas_usadas, pacote_inicio, pacote_fim, consentimento_em, proximo_contato_em)
  values ('Rafael Souza (exemplo)', '+55 11 90000-0002', 'Ganhar massa magra para voltar a jogar futebol',
    '{"peso_kg": 68.0, "altura_cm": 178, "percentual_gordura": 14}',
    array['Esquece de comer antes do treino', 'Viaja a trabalho toda semana'],
    6, 5, current_date - 150, null, now() - interval '160 days', current_date + 7)
  returning id into c2;

  insert into public.clientes (nome, telefone, objetivo, dados, pontos_de_atencao,
    pacote_consultas_total, pacote_consultas_usadas, pacote_inicio, pacote_fim, consentimento_em, proximo_contato_em)
  values ('Lúcia Ferreira (exemplo)', '+55 11 90000-0003', 'Controlar a glicemia e reduzir a dose do remédio',
    '{"peso_kg": 81.5, "altura_cm": 158, "restricoes_alimentares": ["açúcar refinado"], "condicoes": ["pré-diabetes"]}',
    array['Mora sozinha e cozinha pouco', 'Neta ajuda com as compras aos sábados'],
    null, 0, current_date - 60, current_date + 10, now() - interval '70 days', current_date + 20)
  returning id into c3;

  insert into public.clientes (nome, telefone, objetivo, dados, pontos_de_atencao,
    pacote_consultas_total, pacote_consultas_usadas, pacote_inicio, pacote_fim, consentimento_em, proximo_contato_em)
  values ('Pedro Almeida (exemplo)', '+55 11 90000-0004', 'Melhorar a disposição e parar de pular o café da manhã',
    '{"peso_kg": 90.0, "altura_cm": 182, "restricoes_alimentares": ["glúten"]}',
    array['Rotina corrida com dois filhos pequenos'],
    12, 2, current_date - 20, current_date + 160, now() - interval '25 days', current_date + 12)
  returning id into c4;

  insert into public.atendimentos (cliente_id, data, resumo, confirmado) values
    (c1, now() - interval '90 days', 'Primeira consulta. Objetivo: casamento da irmã em março. Relatou ansiedade e doces à noite.', true),
    (c1, now() - interval '45 days', 'Perdeu 1,8 kg. Plantões noturnos dificultam horários; combinamos lanches prontos.', true),
    (c2, now() - interval '40 days', 'Primeira avaliação. Quer voltar ao futebol de fim de semana; treina 4x por semana.', true),
    (c2, now() - interval '10 days', 'Ganhou 1,2 kg de massa magra. Vai viajar para Recife semana que vem; levar castanhas e whey.', true),
    (c3, now() - interval '30 days', 'Glicemia de jejum em 118. Montamos cardápio simples, fácil de cozinhar para uma pessoa.', true),
    (c3, now() - interval '3 days', 'Glicemia de jejum caiu de 118 para 99. Médico reduziu a dose do remédio. Muito feliz!', true),
    (c4, now() - interval '6 days', 'Voltou a tomar café da manhã em 5 de 7 dias. Overnight oats sem glúten funcionou.', true);

  insert into public.mensagens_sugeridas (cliente_id, tipo, texto) values
    (c3, 'conquista', 'Lúcia, que notícia boa! Glicemia em 99 e dose do remédio reduzida, isso é resultado do seu esforço. '
      || 'Manda um abraço pra sua neta, que ajuda nas compras de sábado 💚');

  return 4;
end;
$$;

revoke execute on function public.criar_clientes_exemplo() from public, anon;
grant execute on function public.criar_clientes_exemplo() to authenticated;
