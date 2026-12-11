// Regras puras do CRM (sem banco, sem React): fáceis de testar.
import type { CampoPerfil, ConfigProfissao } from "./profissoes";

export type Cliente = {
  id: string;
  nome: string;
  telefone: string | null;
  objetivo: string | null;
  dados: Record<string, unknown>;
  pontos_de_atencao: string[];
  pacote_consultas_total: number | null;
  pacote_consultas_usadas: number;
  pacote_inicio: string | null;
  pacote_fim: string | null;
  consentimento_em: string | null;
  ultimo_contato_em: string | null;
  proximo_contato_em: string | null;
  criado_em: string;
};

export type Atendimento = {
  id: string;
  data: string;
  resumo: string | null;
  confirmado: boolean;
};

export type MensagemSugerida = {
  id: string;
  tipo: "follow_up" | "retorno" | "cliente_sumido" | "conquista";
  texto: string;
  usada: boolean;
  criada_em: string;
};

const FUSO = "America/Sao_Paulo";
const MS_DIA = 86_400_000;

/** Data de calendário (AAAA-MM-DD) no fuso de São Paulo. */
export function diaLocal(data: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(data);
}

function diasEntreDias(deDia: string, ateDia: string): number {
  return Math.round((Date.parse(ateDia) - Date.parse(deDia)) / MS_DIA);
}

/** Dias de calendário desde uma data (null se nunca houve contato). */
export function diasDesde(dataISO: string | null, agora: Date): number | null {
  if (!dataISO) return null;
  return Math.max(0, diasEntreDias(diaLocal(new Date(dataISO)), diaLocal(agora)));
}

export type NivelContato = "em_dia" | "atencao" | "sumido" | "sem_contato";

export function nivelContato(dias: number | null, config: ConfigProfissao): NivelContato {
  if (dias === null) return "sem_contato";
  if (dias >= config.diasSumido) return "sumido";
  if (dias >= config.diasAtencao) return "atencao";
  return "em_dia";
}

export function textoDiasSemContato(dias: number | null): string {
  if (dias === null) return "Sem atendimento";
  if (dias === 0) return "Hoje";
  if (dias === 1) return "Ontem";
  return `${dias} dias`;
}

export type SituacaoPacote = { textos: string[]; alerta: boolean } | null;

/** Resume o pacote: por nº de consultas, por período, ou os dois. */
export function situacaoPacote(
  cliente: Pick<Cliente, "pacote_consultas_total" | "pacote_consultas_usadas" | "pacote_fim">,
  agora: Date,
  config: ConfigProfissao,
): SituacaoPacote {
  const textos: string[] = [];
  let alerta = false;

  if (cliente.pacote_consultas_total) {
    const restantes = cliente.pacote_consultas_total - cliente.pacote_consultas_usadas;
    if (restantes <= 0) {
      textos.push(`Consultas do pacote encerradas (${cliente.pacote_consultas_total} de ${cliente.pacote_consultas_total})`);
      alerta = true;
    } else {
      textos.push(
        `${restantes} de ${cliente.pacote_consultas_total} consulta${restantes === 1 ? "" : "s"} restante${restantes === 1 ? "" : "s"}`,
      );
      if (restantes <= 1) alerta = true;
    }
  }

  if (cliente.pacote_fim) {
    const faltam = diasEntreDias(diaLocal(agora), cliente.pacote_fim);
    if (faltam < 0) {
      textos.push(`Pacote venceu em ${formatarData(cliente.pacote_fim)}`);
      alerta = true;
    } else if (faltam === 0) {
      textos.push("Pacote termina hoje");
      alerta = true;
    } else {
      textos.push(`Pacote termina em ${faltam} dia${faltam === 1 ? "" : "s"} (${formatarData(cliente.pacote_fim)})`);
      if (faltam <= config.diasAvisoFimPacote) alerta = true;
    }
  }

  return textos.length ? { textos, alerta } : null;
}

/** Formata uma data (AAAA-MM-DD ou ISO completo) como dd/mm/aaaa. */
export function formatarData(data: string): string {
  const soDia = /^\d{4}-\d{2}-\d{2}$/.test(data);
  const d = soDia ? new Date(`${data}T12:00:00Z`) : new Date(data);
  return new Intl.DateTimeFormat("pt-BR", { timeZone: soDia ? "UTC" : FUSO }).format(d);
}

/** Valor de um campo do perfil pronto para exibir (null se vazio). */
export function formatarCampo(campo: CampoPerfil, valor: unknown): string | null {
  if (valor === null || valor === undefined || valor === "") return null;
  if (campo.tipo === "lista") {
    const itens = Array.isArray(valor) ? valor.map(String).filter(Boolean) : [String(valor)];
    return itens.length ? itens.join(", ") : null;
  }
  if (campo.tipo === "numero") {
    const n = typeof valor === "number" ? valor : Number(valor);
    if (Number.isNaN(n)) return String(valor);
    const texto = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(n);
    return campo.unidade ? `${texto}${campo.unidade === "%" ? "" : " "}${campo.unidade}` : texto;
  }
  return String(valor);
}

export const ROTULO_TIPO_MENSAGEM: Record<MensagemSugerida["tipo"], string> = {
  follow_up: "Acompanhamento",
  retorno: "Retorno",
  cliente_sumido: "Cliente sumido",
  conquista: "Conquista",
};
