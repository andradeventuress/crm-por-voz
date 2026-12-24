import { describe, expect, it } from "vitest";
import type { Cliente } from "@/modulos/crm/dominio";
import { horaValida } from "@/modulos/crm/extracao";
import { linkWhatsApp, mensagensDoDia, numeroWhatsApp, type EnvioAnterior } from "@/modulos/crm/mensagens";
import { nutricionista } from "@/modulos/crm/profissoes/nutricionista";

// Segunda, 15/03/2027 às 22:30 em São Paulo (já é dia 16 em UTC).
const AGORA = new Date("2027-03-16T01:30:00Z");

function cliente(p: Partial<Cliente>): Cliente {
  return {
    id: "c1",
    nome: "Ana Lima",
    telefone: "11 90000-0001",
    objetivo: null,
    dados: {},
    pontos_de_atencao: [],
    pacote_consultas_total: null,
    pacote_consultas_usadas: 0,
    pacote_inicio: null,
    pacote_fim: null,
    consentimento_em: null,
    ultimo_contato_em: null,
    proximo_contato_em: null,
    proximo_contato_hora: null,
    criado_em: "2027-01-01T12:00:00Z",
    ...p,
  };
}
const tipos = (c: Partial<Cliente>, envios: EnvioAnterior[] = []) =>
  mensagensDoDia([cliente(c)], envios, AGORA, nutricionista).map((m) => m.tipo);

describe("lembretes de consulta", () => {
  it("uma semana antes, um dia antes e no dia, no fuso de São Paulo", () => {
    expect(tipos({ proximo_contato_em: "2027-03-22" })).toEqual(["lembrete_semana"]);
    expect(tipos({ proximo_contato_em: "2027-03-16" })).toEqual(["lembrete_vespera"]);
    expect(tipos({ proximo_contato_em: "2027-03-15" })).toEqual(["lembrete_dia"]);
  });

  it("não avisa fora das janelas", () => {
    expect(tipos({ proximo_contato_em: "2027-03-23" })).toEqual([]);
    expect(tipos({ proximo_contato_em: "2027-03-18" })).toEqual([]);
  });

  it("não repete o enviado, mas o lembrete seguinte ainda aparece", () => {
    const semana: EnvioAnterior = {
      cliente_id: "c1",
      tipo: "lembrete_semana",
      referencia: "2027-03-22",
      enviada_em: "2027-03-15T12:00:00Z",
    };
    expect(tipos({ proximo_contato_em: "2027-03-22" }, [semana])).toEqual([]);
    expect(tipos({ proximo_contato_em: "2027-03-16" }, [{ ...semana, referencia: "2027-03-16" }])).toEqual([
      "lembrete_vespera",
    ]);
    // Consulta remarcada: a data mudou, então lembra de novo.
    expect(tipos({ proximo_contato_em: "2027-03-21" }, [semana])).toEqual(["lembrete_semana"]);
  });

  it("não lembra da consulta que já aconteceu hoje", () => {
    expect(tipos({ proximo_contato_em: "2027-03-15", ultimo_contato_em: "2027-03-15T18:00:00Z" })).toEqual([]);
  });

  it("preenche nome, data e hora, sem sobrar marcador", () => {
    const [m] = mensagensDoDia(
      [cliente({ proximo_contato_em: "2027-03-16", proximo_contato_hora: "14:30:00" })],
      [],
      AGORA,
      nutricionista,
    );
    expect(m.texto).toContain("Oi, Ana!");
    expect(m.texto).toContain("terça-feira, 16/03, às 14h30");
    const [semHora] = mensagensDoDia([cliente({ proximo_contato_em: "2027-03-15" })], [], AGORA, nutricionista);
    expect(semHora.texto).not.toMatch(/[{}]|às/);
  });
});

describe("acompanhamento", () => {
  it("retorno vencido, pós-consulta e cliente sumido", () => {
    expect(tipos({ proximo_contato_em: "2027-03-10", ultimo_contato_em: "2027-02-10T12:00:00Z" })).toEqual(["retorno"]);
    expect(tipos({ ultimo_contato_em: "2027-03-12T12:00:00Z" })).toEqual(["follow_up"]);
    expect(tipos({ ultimo_contato_em: "2027-01-20T12:00:00Z" })).toEqual(["cliente_sumido"]);
    expect(tipos({ ultimo_contato_em: "2027-01-20T12:00:00Z", proximo_contato_em: "2027-04-20" })).toEqual([]);
  });

  it("qualquer mensagem depois do atendimento já conta como acompanhamento", () => {
    const envio: EnvioAnterior = {
      cliente_id: "c1",
      tipo: "conquista",
      referencia: "2027-03-13",
      enviada_em: "2027-03-13T12:00:00Z",
    };
    expect(tipos({ ultimo_contato_em: "2027-03-12T12:00:00Z" }, [envio])).toEqual([]);
    expect(tipos({ ultimo_contato_em: "2027-03-12T12:00:00Z" }, [{ ...envio, cliente_id: "outro" }])).toEqual([
      "follow_up",
    ]);
  });
});

describe("WhatsApp", () => {
  it("normaliza telefones brasileiros e recusa incompletos", () => {
    expect(numeroWhatsApp("(11) 90000-0001")).toBe("5511900000001");
    expect(numeroWhatsApp("+55 11 90000-0001")).toBe("5511900000001");
    expect(numeroWhatsApp("55 11 90000-0001")).toBe("5511900000001");
    expect(numeroWhatsApp("+351 912 345 678")).toBe("351912345678");
    expect(numeroWhatsApp("90000-0001")).toBeNull();
    expect(numeroWhatsApp(null)).toBeNull();
  });

  it("codifica o texto no link", () => {
    expect(linkWhatsApp("11900000001", "Oi & tchau?")).toBe("https://wa.me/5511900000001?text=Oi%20%26%20tchau%3F");
  });
});

it("horaValida aceita só horários reais", () => {
  expect(horaValida("14:30")).toBe("14:30");
  expect(horaValida("14:30:00")).toBe("14:30");
  expect(horaValida("25:00")).toBeNull();
  expect(horaValida("14h")).toBeNull();
});
