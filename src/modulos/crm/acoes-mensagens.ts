"use server";

import { refresh } from "next/cache";
import { desfazerEnvio, registrarEnvio } from "./dados";
import { dataValida } from "./extracao";
import { ehTipoMensagem } from "./mensagens";
import { exigirProfissional } from "./sessao";

type Resultado = { erro?: string };

/** Anota que a profissional abriu o WhatsApp com esta mensagem. */
export async function marcarComoEnviada(
  clienteId: string,
  tipo: string,
  referencia: string,
  texto: string,
): Promise<Resultado> {
  await exigirProfissional();
  const limpo = String(texto).trim().slice(0, 2000);
  if (!ehTipoMensagem(tipo) || !dataValida(referencia) || !limpo) return { erro: "Mensagem inválida." };
  try {
    await registrarEnvio({ clienteId, tipo, referencia, texto: limpo });
  } catch {
    return { erro: "O WhatsApp abriu, mas não consegui anotar o envio aqui." };
  }
  refresh();
  return {};
}

export async function desmarcarEnvio(id: string): Promise<Resultado> {
  await exigirProfissional();
  try {
    await desfazerEnvio(id);
  } catch {
    return { erro: "Não consegui desfazer. Tente de novo." };
  }
  refresh();
  return {};
}
