"use server";

import { redirect } from "next/navigation";
import { criarCliente, criarClientesExemplo } from "@/modulos/crm/dados";
import { exigirProfissional } from "@/modulos/crm/sessao";

export async function carregarClientesExemplo() {
  await exigirProfissional();
  await criarClientesExemplo();
  redirect("/clientes");
}

export type EstadoNovoCliente = { erro?: string; valores?: { nome: string; telefone: string; objetivo: string } };

export async function salvarNovoCliente(
  _anterior: EstadoNovoCliente,
  formData: FormData,
): Promise<EstadoNovoCliente> {
  await exigirProfissional();

  const nome = String(formData.get("nome") ?? "").trim();
  const telefone = String(formData.get("telefone") ?? "").trim();
  const objetivo = String(formData.get("objetivo") ?? "").trim();
  const consentiu = formData.get("consentimento") === "sim";
  const valores = { nome, telefone, objetivo };

  if (nome.length < 2) return { erro: "Informe o nome do cliente.", valores };
  if (nome.length > 120 || telefone.length > 30 || objetivo.length > 500) {
    return { erro: "Algum campo ficou longo demais.", valores };
  }
  if (!consentiu) {
    return { erro: "Para cadastrar, confirme que o cliente autorizou o registro dos dados.", valores };
  }

  const id = await criarCliente({ nome, telefone: telefone || null, objetivo: objetivo || null });
  redirect(`/clientes/${id}`);
}
