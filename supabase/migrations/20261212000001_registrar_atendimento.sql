-- Salva, de uma vez só, um atendimento revisado pela profissional:
-- cria o registro na linha do tempo e atualiza o perfil do cliente.
-- security invoker: roda com as permissões de quem chama, então o RLS vale
-- (cliente de outro profissional ou sem acesso ativo = "não encontrado").
create function public.registrar_atendimento(
  p_cliente_id      uuid,
  p_transcricao     text,
  p_resumo          text,
  p_extracao        jsonb,     -- o que a IA sugeriu, guardado para auditoria
  p_dados           jsonb,     -- campos revisados (mesclados aos existentes)
  p_objetivo        text,      -- valor final revisado
  p_pontos          text[],    -- lista final revisada
  p_proximo_contato date,      -- valor final revisado
  p_contar_pacote   boolean    -- conta como consulta do pacote?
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

revoke execute on function public.registrar_atendimento(uuid, text, text, jsonb, jsonb, text, text[], date, boolean)
  from public, anon;
grant execute on function public.registrar_atendimento(uuid, text, text, jsonb, jsonb, text, text[], date, boolean)
  to authenticated;
