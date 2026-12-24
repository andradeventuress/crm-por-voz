"use server";

import { redirect } from "next/navigation";
import { obterCliente, registrarAtendimento } from "@/modulos/crm/dados";
import { normalizarExtracao } from "@/modulos/crm/extracao";
import { exigirProfissional } from "@/modulos/crm/sessao";

export type Revisao = {
  transcricao: string;
  resumo: string;
  objetivo: string;
  dados: Record<string, unknown>;
  pontos: string[];
  proximoContato: string;
  proximaHora: string;
  contarPacote: boolean;
  /** O que a IA sugeriu antes da revisão (guardado para auditoria). */
  original: unknown;
};

/** Salva o que a profissional revisou. Nada é salvo sem passar por aqui. */
export async function salvarAtendimentoRevisado(clienteId: string, revisao: Revisao): Promise<{ erro: string }> {
  const { config } = await exigirProfissional();
  const cliente = await obterCliente(clienteId);
  if (!cliente) return { erro: "Cliente não encontrado." };

  // Revalida tudo no servidor: o navegador não é confiável.
  const limpo = normalizarExtracao(
    {
      transcricao: revisao.transcricao,
      resumo: revisao.resumo,
      objetivo: revisao.objetivo,
      dados: revisao.dados,
      novos_pontos_de_atencao: revisao.pontos,
      proximo_contato_em: revisao.proximoContato,
      proximo_contato_hora: revisao.proximaHora,
    },
    config,
  );
  if (!limpo.resumo) return { erro: "Escreva um resumo do atendimento." };
  if (revisao.proximoContato && !limpo.proximo_contato_em) return { erro: "Data do próximo contato inválida." };

  try {
    await registrarAtendimento({
      clienteId: cliente.id,
      transcricao: limpo.transcricao,
      resumo: limpo.resumo,
      extracaoOriginal: normalizarExtracao(revisao.original, config),
      dados: limpo.dados,
      objetivo: limpo.objetivo,
      pontos: limpo.novos_pontos_de_atencao,
      proximoContato: limpo.proximo_contato_em,
      proximaHora: limpo.proximo_contato_hora,
      contarPacote: Boolean(revisao.contarPacote),
    });
  } catch {
    return { erro: "Não foi possível salvar. Tente de novo." };
  }
  redirect(`/clientes/${cliente.id}?salvo=1`);
}
