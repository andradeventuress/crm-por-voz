"use server";

import { headers } from "next/headers";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EstadoEntrar = { status: "inicial" | "enviado" | "erro"; mensagem?: string };

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function enviarLinkMagico(
  _anterior: EstadoEntrar,
  formData: FormData,
): Promise<EstadoEntrar> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_VALIDO.test(email)) {
    return { status: "erro", mensagem: "Confira o e-mail digitado." };
  }

  const h = await headers();
  const origem = h.get("origin") ?? `http://${h.get("host")}`;

  const supabase = await criarClienteServidor();
  // shouldCreateUser: false → ninguém cria conta pelo login. Só entra quem
  // já recebeu acesso por ter comprado a plataforma.
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origem}/auth/confirmar`, shouldCreateUser: false },
  });

  // E-mail sem conta: responde igual ao sucesso, para não revelar quem é cliente.
  if (error && (error.code === "otp_disabled" || error.code === "signup_disabled" || error.code === "user_not_found")) {
    return { status: "enviado" };
  }

  if (error) {
    // Não registrar o e-mail no log (LGPD): só o código do erro.
    console.error("falha ao enviar link mágico", error.code ?? error.status);
    if (error.status === 429) {
      return { status: "erro", mensagem: "Muitas tentativas. Espere alguns minutos e tente de novo." };
    }
    return { status: "erro", mensagem: "Não foi possível enviar o link agora. Tente de novo." };
  }

  return { status: "enviado" };
}
