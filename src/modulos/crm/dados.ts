// Acesso ao banco do CRM. Tudo passa pelo cliente com a sessão do
// profissional, então o RLS garante que ele só vê o que é dele.
import "server-only";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Atendimento, Cliente, MensagemSugerida } from "./dominio";

const COLUNAS_CLIENTE =
  "id, nome, telefone, objetivo, dados, pontos_de_atencao, pacote_consultas_total, pacote_consultas_usadas, " +
  "pacote_inicio, pacote_fim, consentimento_em, ultimo_contato_em, proximo_contato_em, criado_em";

function escaparBusca(texto: string): string {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function listarClientes(busca?: string): Promise<Cliente[]> {
  const supabase = await criarClienteServidor();
  let consulta = supabase.from("clientes").select(COLUNAS_CLIENTE).order("nome");
  const termo = busca?.trim();
  if (termo) consulta = consulta.ilike("nome", `%${escaparBusca(termo)}%`);

  const { data, error } = await consulta;
  if (error) throw new Error(`erro ao listar clientes (${error.code})`);
  return (data ?? []) as unknown as Cliente[];
}

export async function obterCliente(id: string): Promise<Cliente | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("clientes").select(COLUNAS_CLIENTE).eq("id", id).maybeSingle();
  if (error) throw new Error(`erro ao buscar cliente (${error.code})`);
  return data as unknown as Cliente | null;
}

export async function listarAtendimentos(clienteId: string): Promise<Atendimento[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("atendimentos")
    .select("id, data, resumo, confirmado")
    .eq("cliente_id", clienteId)
    .order("data", { ascending: false });
  if (error) throw new Error(`erro ao listar atendimentos (${error.code})`);
  return data ?? [];
}

export async function ultimaMensagemSugerida(clienteId: string): Promise<MensagemSugerida | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("mensagens_sugeridas")
    .select("id, tipo, texto, usada, criada_em")
    .eq("cliente_id", clienteId)
    .order("criada_em", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`erro ao buscar mensagem (${error.code})`);
  return data as MensagemSugerida | null;
}

export type NovoCliente = { nome: string; telefone: string | null; objetivo: string | null };

export async function criarCliente(novo: NovoCliente): Promise<string> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("clientes")
    .insert({ ...novo, consentimento_em: new Date().toISOString() })
    .select("id")
    .single();
  if (error) throw new Error(`erro ao criar cliente (${error.code})`);
  return data.id;
}

export type AtendimentoRevisado = {
  clienteId: string;
  transcricao: string;
  resumo: string;
  extracaoOriginal: unknown;
  dados: Record<string, unknown>;
  objetivo: string | null;
  pontos: string[];
  proximoContato: string | null;
  contarPacote: boolean;
};

/** Salva o atendimento revisado e atualiza o perfil, numa única operação no banco. */
export async function registrarAtendimento(a: AtendimentoRevisado): Promise<string> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("registrar_atendimento", {
    p_cliente_id: a.clienteId,
    p_transcricao: a.transcricao,
    p_resumo: a.resumo,
    p_extracao: a.extracaoOriginal,
    p_dados: a.dados,
    p_objetivo: a.objetivo,
    p_pontos: a.pontos,
    p_proximo_contato: a.proximoContato,
    p_contar_pacote: a.contarPacote,
  });
  if (error) throw new Error(`erro ao registrar atendimento (${error.code})`);
  return data as string;
}

/** Cria os 4 clientes fictícios para o profissional logado (só se ele não tiver nenhum). */
export async function criarClientesExemplo(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("criar_clientes_exemplo");
  if (error) throw new Error(`erro ao criar exemplos (${error.code})`);
  return data ?? 0;
}
