import { describe, expect, it } from "vitest";
import {
  diasDesde,
  formatarCampo,
  formatarData,
  nivelContato,
  situacaoPacote,
  textoDiasSemContato,
} from "@/modulos/crm/dominio";
import { nutricionista } from "@/modulos/crm/profissoes/nutricionista";

// 15/03/2027 10:00 em São Paulo (13:00 UTC)
const AGORA = new Date("2027-03-15T13:00:00Z");

describe("dias sem contato", () => {
  it("null quando nunca houve atendimento", () => {
    expect(diasDesde(null, AGORA)).toBeNull();
    expect(textoDiasSemContato(null)).toBe("Sem atendimento");
  });

  it("conta dias de calendário no fuso de São Paulo", () => {
    // 14/03 23:30 em SP = 15/03 02:30 UTC → foi "ontem" para quem está no Brasil
    expect(diasDesde("2027-03-15T02:30:00Z", AGORA)).toBe(1);
    expect(diasDesde("2027-03-15T11:00:00Z", AGORA)).toBe(0);
    expect(diasDesde("2027-01-29T15:00:00Z", AGORA)).toBe(45);
  });

  it("classifica pelo limite da profissão", () => {
    expect(nivelContato(null, nutricionista)).toBe("sem_contato");
    expect(nivelContato(14, nutricionista)).toBe("em_dia");
    expect(nivelContato(15, nutricionista)).toBe("atencao");
    expect(nivelContato(30, nutricionista)).toBe("sumido");
  });

  it("texto amigável", () => {
    expect(textoDiasSemContato(0)).toBe("Hoje");
    expect(textoDiasSemContato(1)).toBe("Ontem");
    expect(textoDiasSemContato(12)).toBe("12 dias");
  });
});

describe("situação do pacote", () => {
  const base = { pacote_consultas_total: null, pacote_consultas_usadas: 0, pacote_fim: null };

  it("sem pacote → null", () => {
    expect(situacaoPacote(base, AGORA, nutricionista)).toBeNull();
  });

  it("por consultas: alerta na última", () => {
    expect(situacaoPacote({ ...base, pacote_consultas_total: 6, pacote_consultas_usadas: 2 }, AGORA, nutricionista))
      .toEqual({ textos: ["4 de 6 consultas restantes"], alerta: false });
    expect(situacaoPacote({ ...base, pacote_consultas_total: 6, pacote_consultas_usadas: 5 }, AGORA, nutricionista))
      .toEqual({ textos: ["1 de 6 consulta restante"], alerta: true });
    expect(situacaoPacote({ ...base, pacote_consultas_total: 6, pacote_consultas_usadas: 6 }, AGORA, nutricionista)?.alerta)
      .toBe(true);
  });

  it("por período: alerta perto do fim e quando vence", () => {
    expect(situacaoPacote({ ...base, pacote_fim: "2027-06-01" }, AGORA, nutricionista)?.alerta).toBe(false);
    expect(situacaoPacote({ ...base, pacote_fim: "2027-03-25" }, AGORA, nutricionista)).toEqual({
      textos: ["Pacote termina em 10 dias (25/03/2027)"],
      alerta: true,
    });
    expect(situacaoPacote({ ...base, pacote_fim: "2027-03-15" }, AGORA, nutricionista)?.textos).toEqual([
      "Pacote termina hoje",
    ]);
    expect(situacaoPacote({ ...base, pacote_fim: "2027-03-01" }, AGORA, nutricionista)?.textos).toEqual([
      "Pacote venceu em 01/03/2027",
    ]);
  });

  it("os dois tipos juntos: mostra ambos e alerta se qualquer um pedir", () => {
    const s = situacaoPacote(
      { pacote_consultas_total: 12, pacote_consultas_usadas: 2, pacote_fim: "2027-03-20" },
      AGORA,
      nutricionista,
    );
    expect(s?.textos).toHaveLength(2);
    expect(s?.alerta).toBe(true);
  });
});

describe("formatação", () => {
  it("datas no padrão brasileiro", () => {
    expect(formatarData("2027-03-05")).toBe("05/03/2027");
    expect(formatarData("2027-03-15T02:30:00Z")).toBe("14/03/2027");
  });

  it("campos do perfil", () => {
    const peso = nutricionista.camposPerfil.find((c) => c.chave === "peso_kg")!;
    const gordura = nutricionista.camposPerfil.find((c) => c.chave === "percentual_gordura")!;
    const restricoes = nutricionista.camposPerfil.find((c) => c.chave === "restricoes_alimentares")!;
    expect(formatarCampo(peso, 74.25)).toBe("74,3 kg");
    expect(formatarCampo(gordura, 14)).toBe("14%");
    expect(formatarCampo(restricoes, ["lactose", "glúten"])).toBe("lactose, glúten");
    expect(formatarCampo(restricoes, [])).toBeNull();
    expect(formatarCampo(peso, null)).toBeNull();
  });
});
