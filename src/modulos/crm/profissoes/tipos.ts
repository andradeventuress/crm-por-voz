// Configuração por profissão. Para uma nova profissão, basta criar outro
// arquivo com este formato e registrá-lo em ./index.ts.

import type { TipoMensagem } from "../mensagens";

export type CampoPerfil =
  | { chave: string; rotulo: string; tipo: "numero"; unidade?: string }
  | { chave: string; rotulo: string; tipo: "texto" }
  | { chave: string; rotulo: string; tipo: "lista" };

export type ConfigProfissao = {
  id: string;
  nome: string;
  /** Como chamar quem é atendido ("cliente", "paciente", "aluno"...). */
  termoCliente: { singular: string; plural: string };
  /** Campos específicos guardados em clientes.dados (JSON). */
  camposPerfil: CampoPerfil[];
  /** Dias sem contato a partir dos quais o cliente pede atenção / é considerado sumido. */
  diasAtencao: number;
  diasSumido: number;
  /** Avisar quando faltar até N dias para o fim do pacote por período. */
  diasAvisoFimPacote: number;
  /** Quantos dias depois do atendimento sugerir uma mensagem de acompanhamento. */
  diasAcompanhamento: { de: number; ate: number };
  /** Textos padrão. Aceitam {nome}, {data} e {hora} ({hora} vira ", às 14h" ou some). */
  textosPadrao: Record<TipoMensagem, string>;
};
