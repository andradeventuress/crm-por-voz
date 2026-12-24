// Teste com a IA de verdade. Só roda se houver chave e um áudio FICTÍCIO:
//   GEMINI_API_KEY=... AUDIO_TESTE=caminho/do/audio.wav npx vitest run tests/ia.integracao.test.ts
// Nunca use áudio de paciente real aqui.
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const audio = process.env.AUDIO_TESTE;
const rodar = Boolean(process.env.GEMINI_API_KEY && audio);

describe.skipIf(!rodar)("IA de voz (Gemini, integração)", () => {
  it("transcreve e extrai os campos de um atendimento fictício", { timeout: 60_000 }, async () => {
    const { extrairAtendimentoDoAudio } = await import("@/modulos/ia/gemini");
    const { nutricionista } = await import("@/modulos/crm/profissoes/nutricionista");

    const mimeType = audio!.endsWith(".wav") ? "audio/wav" : audio!.endsWith(".webm") ? "audio/webm" : "audio/mp4";
    const inicio = Date.now();
    const r = await extrairAtendimentoDoAudio(
      { base64: readFileSync(audio!).toString("base64"), mimeType },
      nutricionista,
      { nome: "Mariana (exemplo)", objetivo: null, dados: {}, pontos_de_atencao: [] },
      new Date("2026-12-12T12:00:00-03:00"),
    );
    const segundos = (Date.now() - inicio) / 1000;
    console.log(`IA respondeu em ${segundos.toFixed(1)}s`, JSON.stringify(r, null, 2));

    expect(r.transcricao.length).toBeGreaterThan(50);
    expect(r.resumo.length).toBeGreaterThan(20);
    // Pior caso aceito: 20 s de espera no principal + o reserva.
    expect(segundos).toBeLessThan(35);
  });
});
