import { describe, expect, it } from "vitest";
import { dataValida, esquemaExtracao, normalizarExtracao } from "@/modulos/crm/extracao";
import { nutricionista } from "@/modulos/crm/profissoes/nutricionista";

describe("normalizarExtracao", () => {
  it("mantém só campos conhecidos e converte números com vírgula", () => {
    const r = normalizarExtracao(
      {
        transcricao: "  Ela pesou 72,4 quilos.  ",
        resumo: "Pesou 72,4 kg.",
        dados: { peso_kg: "72,4", cintura_cm: 81, campo_inventado: "x", senha: "123" },
      },
      nutricionista,
    );
    expect(r.transcricao).toBe("Ela pesou 72,4 quilos.");
    expect(r.dados).toEqual({ peso_kg: 72.4, cintura_cm: 81 });
  });

  it("descarta números absurdos ou inválidos", () => {
    const r = normalizarExtracao({ dados: { peso_kg: -3, altura_cm: "alto", cintura_cm: 999999 } }, nutricionista);
    expect(r.dados).toEqual({});
  });

  it("limpa listas: separa por vírgula, tira vazios e repetidos", () => {
    const r = normalizarExtracao(
      { dados: { restricoes_alimentares: "lactose, glúten, , Lactose" }, novos_pontos_de_atencao: ["Viaja dia 20", "", "viaja dia 20"] },
      nutricionista,
    );
    expect(r.dados.restricoes_alimentares).toEqual(["lactose", "glúten"]);
    expect(r.novos_pontos_de_atencao).toEqual(["Viaja dia 20"]);
  });

  it("aceita entrada inválida sem quebrar", () => {
    const r = normalizarExtracao(null, nutricionista);
    expect(r).toEqual({
      transcricao: "",
      resumo: "",
      objetivo: null,
      dados: {},
      novos_pontos_de_atencao: [],
      proximo_contato_em: null,
      proximo_contato_hora: null,
    });
  });

  it("corta textos longos demais", () => {
    const r = normalizarExtracao({ resumo: "a".repeat(5000) }, nutricionista);
    expect(r.resumo.length).toBe(1500);
  });
});

describe("dataValida", () => {
  it("aceita só datas reais AAAA-MM-DD", () => {
    expect(dataValida("2026-12-25")).toBe("2026-12-25");
    expect(dataValida("2026-02-30")).toBeNull();
    expect(dataValida("25/12/2026")).toBeNull();
    expect(dataValida(20261225)).toBeNull();
  });
});

describe("esquemaExtracao", () => {
  it("tem um campo para cada dado da profissão", () => {
    const esquema = esquemaExtracao(nutricionista);
    const props = Object.keys(esquema.properties.dados.properties);
    expect(props).toEqual(nutricionista.camposPerfil.map((c) => c.chave));
    expect(esquema.required).toEqual(["transcricao", "resumo"]);
  });
});
