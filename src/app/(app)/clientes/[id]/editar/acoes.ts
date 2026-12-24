"use server";

import { redirect } from "next/navigation";
import { atualizarCliente } from "@/modulos/crm/dados";
import { dataValida, horaValida } from "@/modulos/crm/extracao";
import { numeroWhatsApp } from "@/modulos/crm/mensagens";
import { exigirProfissional } from "@/modulos/crm/sessao";

export type ValoresCliente = { nome: string; telefone: string; objetivo: string; data: string; hora: string };
export type EstadoEdicao = { erro?: string; valores?: ValoresCliente };

export async function salvarCliente(id: string, _anterior: EstadoEdicao, formData: FormData): Promise<EstadoEdicao> {
  await exigirProfissional();
  const ler = (campo: string) => String(formData.get(campo) ?? "").trim();
  const valores = {
    nome: ler("nome"),
    telefone: ler("telefone"),
    objetivo: ler("objetivo"),
    data: ler("data"),
    hora: ler("hora"),
  };

  if (valores.nome.length < 2) return { erro: "Informe o nome do cliente.", valores };
  if (valores.nome.length > 120 || valores.telefone.length > 30 || valores.objetivo.length > 500) {
    return { erro: "Algum campo ficou longo demais.", valores };
  }
  if (valores.telefone && !numeroWhatsApp(valores.telefone)) {
    return { erro: "Confira o WhatsApp: use DDD e número, como (11) 90000-0000.", valores };
  }
  if (valores.data && !dataValida(valores.data)) return { erro: "Confira a data da próxima consulta.", valores };
  if (valores.hora && !valores.data) return { erro: "Escolha também a data da próxima consulta.", valores };

  try {
    await atualizarCliente(id, {
      nome: valores.nome,
      telefone: valores.telefone || null,
      objetivo: valores.objetivo || null,
      proximo_contato_em: valores.data || null,
      proximo_contato_hora: valores.data ? horaValida(valores.hora) : null,
    });
  } catch {
    return { erro: "Não foi possível salvar. Tente de novo.", valores };
  }
  redirect(`/clientes/${id}`);
}
