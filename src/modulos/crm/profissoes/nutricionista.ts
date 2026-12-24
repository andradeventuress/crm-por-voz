import type { ConfigProfissao } from "./tipos";

export const nutricionista: ConfigProfissao = {
  id: "nutricionista",
  nome: "Nutricionista",
  termoCliente: { singular: "cliente", plural: "clientes" },
  camposPerfil: [
    { chave: "peso_kg", rotulo: "Peso", tipo: "numero", unidade: "kg" },
    { chave: "altura_cm", rotulo: "Altura", tipo: "numero", unidade: "cm" },
    { chave: "cintura_cm", rotulo: "Cintura", tipo: "numero", unidade: "cm" },
    { chave: "quadril_cm", rotulo: "Quadril", tipo: "numero", unidade: "cm" },
    { chave: "percentual_gordura", rotulo: "Gordura corporal", tipo: "numero", unidade: "%" },
    { chave: "restricoes_alimentares", rotulo: "Restrições alimentares", tipo: "lista" },
    { chave: "condicoes", rotulo: "Condições de saúde", tipo: "lista" },
  ],
  diasAtencao: 15,
  diasSumido: 30,
  diasAvisoFimPacote: 14,
  diasAcompanhamento: { de: 3, ate: 10 },
  textosPadrao: {
    lembrete_semana:
      "Oi, {nome}! Tudo bem? Passando para lembrar da nossa consulta, marcada para {data}{hora}. Esse horário continua bom para você?",
    lembrete_vespera: "Oi, {nome}! Nossa consulta é amanhã, {data}{hora}. Posso confirmar sua presença?",
    lembrete_dia: "Oi, {nome}! Hoje é dia da nossa consulta{hora}. Se precisar de alguma coisa antes, me chama por aqui.",
    follow_up:
      "Oi, {nome}! Como estão sendo os dias desde a nossa última consulta? Se apareceu alguma dúvida ou dificuldade, me conta por aqui.",
    retorno: "Oi, {nome}! Nosso retorno estava previsto para {data} e ainda não nos vimos. Quer que eu te passe alguns horários?",
    cliente_sumido:
      "Oi, {nome}! Faz um tempo que a gente não conversa e lembrei de você. Como estão as coisas? Se quiser retomar, me chama que a gente encontra um horário.",
    conquista: "Oi, {nome}! Passando para te dar os parabéns pela sua evolução. É resultado do seu esforço, continue assim!",
  },
};
