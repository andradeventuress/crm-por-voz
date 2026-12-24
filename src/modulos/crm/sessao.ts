// Adaptador de identidade: ÚNICO ponto que sabe como descobrir quem é o
// profissional logado e se ele tem acesso. Quando o CRM entrar nas
// plataformas, troca-se só isto.
import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";
import { configDaProfissao, type ConfigProfissao } from "./profissoes";

export type ProfissionalAtual = {
  id: string;
  nome: string;
  tomDeVoz: string;
  config: ConfigProfissao;
};

type AcessoLinha = {
  status: string;
  valido_ate: string | null;
  plataformas: { profissao: string } | null;
};

/**
 * Profissional logado COM acesso ativo a uma plataforma.
 * Sem login → /entrar. Logado sem acesso ativo → /sem-acesso.
 * (O banco também bloqueia por conta própria: isto é só para mostrar a tela certa.)
 */
export async function exigirProfissional(): Promise<ProfissionalAtual> {
  const resultado = await verificarProfissional();
  if (resultado === "sem_login") redirect("/entrar");
  if (resultado === "sem_acesso") redirect("/sem-acesso");
  return resultado;
}

/** Igual a exigirProfissional, mas sem redirecionar (para rotas de API). */
export async function verificarProfissional(): Promise<ProfissionalAtual | "sem_login" | "sem_acesso"> {
  // Acesso e "hoje" dependem da hora real: nunca pré-renderizar.
  await connection();
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return "sem_login";

  const [{ data: perfil }, { data: acessos }] = await Promise.all([
    supabase.from("profissionais").select("nome, profissao, tom_de_voz").eq("id", id).maybeSingle(),
    supabase.from("acessos").select("status, valido_ate, plataformas(profissao)").eq("profissional_id", id),
  ]);

  const agora = Date.now();
  const ativo = ((acessos ?? []) as unknown as AcessoLinha[]).find(
    (a) => a.status === "ativo" && (!a.valido_ate || Date.parse(a.valido_ate) > agora),
  );
  if (!ativo) return "sem_acesso";

  return {
    id,
    nome: perfil?.nome ?? "",
    tomDeVoz: perfil?.tom_de_voz ?? "",
    config: configDaProfissao(ativo.plataformas?.profissao ?? perfil?.profissao),
  };
}
