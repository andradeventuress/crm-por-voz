// O que a IA extrai de um atendimento gravado, e as regras para limpar e
// validar esse resultado. Puro (sem rede, sem banco): fácil de testar e usado
// tanto na resposta da IA quanto no que a profissional revisou.
import type { CampoPerfil, ConfigProfissao } from "./profissoes";

export type ValorCampo = number | string | string[];

export type ExtracaoAtendimento = {
  transcricao: string;
  resumo: string;
  /** Só quando o objetivo foi mencionado no áudio. */
  objetivo: string | null;
  /** Campos do perfil da profissão que foram mencionados (chave → valor). */
  dados: Record<string, ValorCampo>;
  /** Cuidados novos citados no atendimento (alergia, evento, dificuldade...). */
  novos_pontos_de_atencao: string[];
  /** AAAA-MM-DD, quando o retorno/próximo contato foi combinado. */
  proximo_contato_em: string | null;
  /** HH:MM, quando o horário foi combinado. */
  proximo_contato_hora: string | null;
};

const LIMITE = { transcricao: 20_000, resumo: 1_500, objetivo: 500, texto: 300, item: 200, itens: 20 };

/** JSON Schema da resposta, montado a partir dos campos da profissão. */
export function esquemaExtracao(config: ConfigProfissao) {
  const dados: Record<string, object> = {};
  for (const campo of config.camposPerfil) dados[campo.chave] = esquemaCampo(campo);

  return {
    type: "object",
    properties: {
      transcricao: { type: "string", description: "Transcrição literal do áudio, em português do Brasil." },
      resumo: {
        type: "string",
        description: "Resumo do atendimento em 2 a 4 frases, na terceira pessoa, só com o que foi dito.",
      },
      objetivo: { type: "string", description: "Objetivo do cliente, apenas se foi mencionado no áudio." },
      dados: {
        type: "object",
        description: "Somente os campos mencionados no áudio. Omita os que não foram ditos.",
        properties: dados,
      },
      novos_pontos_de_atencao: {
        type: "array",
        items: { type: "string" },
        description: "Cuidados importantes citados: alergias, restrições, eventos, dificuldades. Frases curtas.",
      },
      proximo_contato_em: {
        type: "string",
        description: "Data combinada para retorno ou próximo contato, no formato AAAA-MM-DD. Omita se não foi combinada.",
      },
      proximo_contato_hora: {
        type: "string",
        description: "Horário combinado para essa data, no formato HH:MM (24 horas). Omita se não foi dito.",
      },
    },
    required: ["transcricao", "resumo"],
  };
}

function esquemaCampo(campo: CampoPerfil): object {
  const descricao = campo.tipo === "numero" && campo.unidade ? `${campo.rotulo} em ${campo.unidade}` : campo.rotulo;
  if (campo.tipo === "numero") return { type: "number", description: descricao };
  if (campo.tipo === "lista") return { type: "array", items: { type: "string" }, description: descricao };
  return { type: "string", description: descricao };
}

function texto(valor: unknown, max: number): string | null {
  if (typeof valor !== "string") return null;
  const limpo = valor.trim().slice(0, max);
  return limpo === "" ? null : limpo;
}

function lista(valor: unknown): string[] {
  const itens = Array.isArray(valor) ? valor : typeof valor === "string" ? valor.split(/[\n,;]/) : [];
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const item of itens) {
    const t = texto(item, LIMITE.item);
    if (t && !vistos.has(t.toLowerCase())) {
      vistos.add(t.toLowerCase());
      saida.push(t);
    }
    if (saida.length >= LIMITE.itens) break;
  }
  return saida;
}

function numero(valor: unknown): number | null {
  const n = typeof valor === "number" ? valor : typeof valor === "string" ? Number(valor.replace(",", ".").trim()) : NaN;
  if (!Number.isFinite(n) || n < 0 || n > 10_000) return null;
  return Math.round(n * 100) / 100;
}

/** Aceita só datas reais no formato AAAA-MM-DD. */
export function dataValida(valor: unknown): string | null {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return null;
  const d = new Date(`${valor}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== valor ? null : valor;
}

/** Aceita HH:MM de 00:00 a 23:59 (ignora segundos). */
export function horaValida(valor: unknown): string | null {
  const m = typeof valor === "string" ? valor.trim().match(/^([01]\d|2[0-3]):([0-5]\d)(:\d{2})?$/) : null;
  return m ? `${m[1]}:${m[2]}` : null;
}

/** Limpa e valida o resultado (da IA ou da revisão). Descarta o que não for de um campo conhecido. */
export function normalizarExtracao(bruto: unknown, config: ConfigProfissao): ExtracaoAtendimento {
  const b = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  const dadosBrutos = (b.dados && typeof b.dados === "object" ? b.dados : {}) as Record<string, unknown>;

  const dados: Record<string, ValorCampo> = {};
  for (const campo of config.camposPerfil) {
    const v = dadosBrutos[campo.chave];
    if (v === undefined || v === null) continue;
    if (campo.tipo === "numero") {
      const n = numero(v);
      if (n !== null) dados[campo.chave] = n;
    } else if (campo.tipo === "lista") {
      const l = lista(v);
      if (l.length > 0) dados[campo.chave] = l;
    } else {
      const t = texto(v, LIMITE.texto);
      if (t) dados[campo.chave] = t;
    }
  }

  const proximo = dataValida(b.proximo_contato_em);
  return {
    transcricao: texto(b.transcricao, LIMITE.transcricao) ?? "",
    resumo: texto(b.resumo, LIMITE.resumo) ?? "",
    objetivo: texto(b.objetivo, LIMITE.objetivo),
    dados,
    novos_pontos_de_atencao: lista(b.novos_pontos_de_atencao),
    proximo_contato_em: proximo,
    proximo_contato_hora: proximo ? horaValida(b.proximo_contato_hora) : null,
  };
}
