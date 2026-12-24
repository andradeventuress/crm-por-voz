// Regras das mensagens para os clientes: quem precisa receber o quê hoje, os
// textos padrão e o link do WhatsApp. Puro (sem banco, sem rede).
import { diaLocal, diasDesde, diasEntreDias, formatarData, type Cliente } from "./dominio";
import type { ConfigProfissao } from "./profissoes";

export const TIPOS_MENSAGEM = [
  "lembrete_semana",
  "lembrete_vespera",
  "lembrete_dia",
  "follow_up",
  "retorno",
  "cliente_sumido",
  "conquista",
] as const;
export type TipoMensagem = (typeof TIPOS_MENSAGEM)[number];

/** Tipos que dependem da ficha do cliente (os lembretes só levam data e hora). */
export const TIPOS_PERSONALIZAVEIS: TipoMensagem[] = ["follow_up", "retorno", "cliente_sumido", "conquista"];

export const ROTULO_TIPO: Record<TipoMensagem, string> = {
  lembrete_semana: "Lembrete: 1 semana",
  lembrete_vespera: "Lembrete: amanhã",
  lembrete_dia: "Lembrete: hoje",
  follow_up: "Acompanhamento",
  retorno: "Remarcar retorno",
  cliente_sumido: "Retomar contato",
  conquista: "Conquista",
};

export function ehTipoMensagem(v: unknown): v is TipoMensagem {
  return TIPOS_MENSAGEM.includes(v as TipoMensagem);
}

export type EnvioAnterior = { cliente_id: string; tipo: TipoMensagem; referencia: string | null; enviada_em: string };

export type MensagemDoDia = {
  clienteId: string;
  nome: string;
  telefone: string | null;
  tipo: TipoMensagem;
  /** Data a que a mensagem se refere: evita sugerir a mesma coisa duas vezes. */
  referencia: string;
  motivo: string;
  texto: string;
};

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? "";
}

/** "14:00:00" → "14h", "14:30:00" → "14h30". */
export function formatarHora(hora: string | null): string | null {
  const m = hora?.match(/^(\d{2}):(\d{2})/);
  if (!m) return null;
  return m[2] === "00" ? `${Number(m[1])}h` : `${Number(m[1])}h${m[2]}`;
}

function dataPorExtenso(dia: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(`${dia}T12:00:00Z`));
}

/** Preenche o texto padrão da profissão com os dados do cliente. */
export function textoPadrao(
  tipo: TipoMensagem,
  cliente: Pick<Cliente, "nome" | "proximo_contato_em" | "proximo_contato_hora">,
  config: ConfigProfissao,
): string {
  const hora = formatarHora(cliente.proximo_contato_hora);
  return config.textosPadrao[tipo]
    .replaceAll("{nome}", primeiroNome(cliente.nome))
    .replaceAll("{data}", cliente.proximo_contato_em ? dataPorExtenso(cliente.proximo_contato_em) : "a data combinada")
    .replaceAll("{hora}", hora ? `, às ${hora}` : "");
}

function sugestaoPara(cliente: Cliente, agora: Date, config: ConfigProfissao) {
  const hoje = diaLocal(agora);
  const consulta = cliente.proximo_contato_em;
  const ultimo = cliente.ultimo_contato_em ? diaLocal(new Date(cliente.ultimo_contato_em)) : null;

  // Consulta marcada que ainda não aconteceu (sem atendimento naquele dia ou depois).
  if (consulta && !(ultimo && ultimo >= consulta)) {
    const faltam = diasEntreDias(hoje, consulta);
    const hora = formatarHora(cliente.proximo_contato_hora);
    const as = hora ? ` às ${hora}` : "";
    if (faltam === 0) return { tipo: "lembrete_dia", referencia: consulta, motivo: `Consulta hoje${as}` } as const;
    if (faltam === 1)
      return { tipo: "lembrete_vespera", referencia: consulta, motivo: `Consulta amanhã${as}` } as const;
    // Janela de 5 a 7 dias: não perde o lembrete se o app ficar um ou dois dias sem abrir.
    if (faltam >= 5 && faltam <= 7) {
      return {
        tipo: "lembrete_semana",
        referencia: consulta,
        motivo: `Consulta em ${faltam} dias, ${formatarData(consulta)}${as}`,
      } as const;
    }
    if (faltam < 0) {
      return {
        tipo: "retorno",
        referencia: consulta,
        motivo: `Retorno previsto para ${formatarData(consulta)}`,
      } as const;
    }
  }

  const dias = diasDesde(cliente.ultimo_contato_em, agora);
  if (dias === null || !ultimo) return null;
  const { de, ate } = config.diasAcompanhamento;
  if (dias >= de && dias <= ate) {
    return { tipo: "follow_up", referencia: ultimo, motivo: `Último atendimento há ${dias} dias` } as const;
  }
  if (dias >= config.diasSumido && !(consulta && consulta >= hoje)) {
    return { tipo: "cliente_sumido", referencia: ultimo, motivo: `${dias} dias sem contato` } as const;
  }
  return null;
}

const ORDEM: TipoMensagem[] = [
  "lembrete_dia",
  "lembrete_vespera",
  "lembrete_semana",
  "retorno",
  "follow_up",
  "cliente_sumido",
  "conquista",
];

/** No máximo uma mensagem por cliente, sem repetir o que já foi enviado. */
export function mensagensDoDia(
  clientes: Cliente[],
  envios: EnvioAnterior[],
  agora: Date,
  config: ConfigProfissao,
): MensagemDoDia[] {
  const saida: MensagemDoDia[] = [];
  for (const c of clientes) {
    const s = sugestaoPara(c, agora, config);
    if (!s) continue;
    const lembrete = s.tipo.startsWith("lembrete_");
    const jaFalou = envios.some(
      (e) =>
        e.cliente_id === c.id &&
        ((e.tipo === s.tipo && e.referencia === s.referencia) ||
          // Acompanhamento e retomada: qualquer mensagem posterior à data de referência já conta.
          (!lembrete && diaLocal(new Date(e.enviada_em)) > s.referencia)),
    );
    if (jaFalou) continue;
    saida.push({ clienteId: c.id, nome: c.nome, telefone: c.telefone, ...s, texto: textoPadrao(s.tipo, c, config) });
  }
  return saida.sort((a, b) => ORDEM.indexOf(a.tipo) - ORDEM.indexOf(b.tipo) || a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Número no formato do WhatsApp (só dígitos, com 55). Null se não parecer um telefone. */
export function numeroWhatsApp(telefone: string | null): string | null {
  if (!telefone) return null;
  const internacional = telefone.trim().startsWith("+");
  const digitos = telefone.replace(/\D/g, "").replace(/^0+/, "");
  if (internacional) return digitos.length >= 10 && digitos.length <= 15 ? digitos : null;
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) return digitos;
  return null;
}

export function linkWhatsApp(telefone: string | null, texto: string): string | null {
  const numero = numeroWhatsApp(telefone);
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}` : null;
}
