"use server";

import { atualizarProfissional } from "@/modulos/crm/dados";
import { exigirProfissional } from "@/modulos/crm/sessao";

export type EstadoAjustes = { ok?: boolean; erro?: string };

export async function salvarAjustes(_anterior: EstadoAjustes, formData: FormData): Promise<EstadoAjustes> {
  const { id } = await exigirProfissional();
  const nome = String(formData.get("nome") ?? "")
    .trim()
    .slice(0, 120);
  const tom_de_voz = String(formData.get("tom") ?? "")
    .trim()
    .slice(0, 500);
  try {
    await atualizarProfissional(id, { nome, tom_de_voz });
  } catch {
    return { erro: "Não foi possível salvar. Tente de novo." };
  }
  return { ok: true };
}
