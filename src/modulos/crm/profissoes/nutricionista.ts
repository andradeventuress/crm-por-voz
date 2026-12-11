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
};
