// Acesso ao banco do CRM. Tudo passa pelo cliente com a sessão do
// profissional, então o RLS garante que ele só vê o que é dele.
import "server-only";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Atendimento, Cliente } from "./dominio";
import type { EnvioAnterior, TipoMensagem } from "./mensagens";

const COLUNAS_CLIENTE =
  "id, nome, telefone, objetivo, dados, pontos_de_atencao, pacote_consultas_total, pacote_consultas_usadas, " +
  "pacote_inicio, pacote_fim, consentimento_em, ultimo_contato_em, proximo_contato_em, proximo_contato_hora, criado_em";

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

export type EnvioRegistrado = EnvioAnterior & { id: string; texto: string };

const COLUNAS_ENVIO = "id, cliente_id, tipo, referencia, texto, enviada_em";

/** Mensagens que a profissional marcou como enviadas desde uma data. */
export async function listarEnvios(desde: Date): Promise<EnvioRegistrado[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("mensagens_sugeridas")
    .select(COLUNAS_ENVIO)
    .gte("enviada_em", desde.toISOString())
    .order("enviada_em", { ascending: false });
  if (error) throw new Error(`erro ao listar envios (${error.code})`);
  return (data ?? []) as EnvioRegistrado[];
}

export async function listarEnviosDoCliente(clienteId: string): Promise<EnvioRegistrado[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("mensagens_sugeridas")
    .select(COLUNAS_ENVIO)
    .eq("cliente_id", clienteId)
    .not("enviada_em", "is", null)
    .order("enviada_em", { ascending: false })
    .limit(5);
  if (error) throw new Error(`erro ao listar envios (${error.code})`);
  return (data ?? []) as EnvioRegistrado[];
}

export async function registrarEnvio(e: {
  clienteId: string;
  tipo: TipoMensagem;
  referencia: string;
  texto: string;
}): Promise<void> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("mensagens_sugeridas").insert({
    cliente_id: e.clienteId,
    tipo: e.tipo,
    referencia: e.referencia,
    texto: e.texto,
    usada: true,
    enviada_em: new Date().toISOString(),
  });
  if (error) throw new Error(`erro ao registrar envio (${error.code})`);
}

export async function desfazerEnvio(id: string): Promise<void> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("mensagens_sugeridas").delete().eq("id", id);
  if (error) throw new Error(`erro ao desfazer envio (${error.code})`);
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

export type EdicaoCliente = NovoCliente & { proximo_contato_em: string | null; proximo_contato_hora: string | null };

export async function atualizarCliente(id: string, edicao: EdicaoCliente): Promise<void> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("clientes").update(edicao).eq("id", id).select("id");
  if (error) throw new Error(`erro ao atualizar cliente (${error.code})`);
  if (!data?.length) throw new Error("cliente não encontrado");
}

export async function atualizarProfissional(id: string, p: { nome: string; tom_de_voz: string }): Promise<void> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("profissionais").update(p).eq("id", id).select("id");
  if (error) throw new Error(`erro ao atualizar perfil (${error.code})`);
  if (!data?.length) throw new Error("perfil não encontrado");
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
  proximaHora: string | null;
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
    p_proxima_hora: a.proximaHora,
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
