import { nutricionista } from "./nutricionista";
import type { ConfigProfissao } from "./tipos";

const PROFISSOES: Record<string, ConfigProfissao> = { nutricionista };

/** Devolve a configuração da profissão (nutricionista se não reconhecer). */
export function configDaProfissao(id: string | null | undefined): ConfigProfissao {
  return (id && PROFISSOES[id]) || nutricionista;
}

export type { CampoPerfil, ConfigProfissao } from "./tipos";
