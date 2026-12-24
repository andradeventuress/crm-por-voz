-- Lembretes de consulta e registro do que foi enviado pelo WhatsApp.
alter table public.clientes add column proximo_contato_hora time;

alter table public.mensagens_sugeridas
  -- Data a que a mensagem se refere (consulta lembrada, último atendimento...).
  add column referencia date,
  -- Quando a profissional tocou em enviar. O app abre o WhatsApp; não há como
  -- saber se a mensagem foi de fato disparada lá.
  add column enviada_em timestamptz;

alter table public.mensagens_sugeridas drop constraint mensagens_sugeridas_tipo_check;
alter table public.mensagens_sugeridas add constraint mensagens_sugeridas_tipo_check check (
  tipo in ('lembrete_semana', 'lembrete_vespera', 'lembrete_dia',
           'follow_up', 'retorno', 'cliente_sumido', 'conquista'));

create index mensagens_enviadas_idx on public.mensagens_sugeridas (profissional_id, enviada_em desc)
  where enviada_em is not null;

-- registrar_atendimento passa a receber o horário da próxima consulta.
-- O parâmetro novo tem valor padrão: a versão do app já publicada continua funcionando.
drop function public.registrar_atendimento(uuid, text, text, jsonb, jsonb, text, text[], date, boolean);

create function public.registrar_atendimento(
  p_cliente_id      uuid,
  p_transcricao     text,
  p_resumo          text,
  p_extracao        jsonb,
  p_dados           jsonb,
  p_objetivo        text,
  p_pontos          text[],
  p_proximo_contato date,
  p_contar_pacote   boolean,
  p_proxima_hora    time default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_resumo is null or btrim(p_resumo) = '' then
    raise exception 'resumo obrigatório' using errcode = '22023';
  end if;

  update public.clientes
     set dados                   = dados || coalesce(p_dados, '{}'::jsonb),
         objetivo                = nullif(btrim(p_objetivo), ''),
         pontos_de_atencao       = coalesce(p_pontos, '{}'),
         proximo_contato_em      = p_proximo_contato,
         proximo_contato_hora    = case when p_proximo_contato is null then null else p_proxima_hora end,
         pacote_consultas_usadas = pacote_consultas_usadas
           + case when p_contar_pacote and pacote_consultas_total is not null then 1 else 0 end
   where id = p_cliente_id;

  if not found then
    raise exception 'cliente não encontrado' using errcode = 'P0002';
  end if;

  insert into public.atendimentos (cliente_id, transcricao, resumo, extracao_json, confirmado)
  values (p_cliente_id, p_transcricao, btrim(p_resumo), p_extracao, true)
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.registrar_atendimento(uuid, text, text, jsonb, jsonb, text, text[], date, boolean, time)
  from public, anon;
grant execute on function public.registrar_atendimento(uuid, text, text, jsonb, jsonb, text, text[], date, boolean, time)
  to authenticated;
